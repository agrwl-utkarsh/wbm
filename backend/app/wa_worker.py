import asyncio
import base64
import os
import random
import time
import traceback
from contextlib import asynccontextmanager
from dataclasses import dataclass, field
from pathlib import Path
from typing import Optional, Dict, Any

from playwright.async_api import async_playwright, TimeoutError as PlaywrightTimeoutError

from app.config import get_settings
from app.database import AsyncSessionLocal, Campaign, CampaignLog, CampaignLogStatus, WhatsAppSession

settings = get_settings()

# In-memory state for concurrency and control
_active_contexts: Dict[int, Any] = {}  # user_id -> playwright context
_campaign_control: Dict[int, Dict[str, bool]] = {}  # campaign_id -> {'paused': bool, 'stopped': bool}
_context_semaphore: Optional[asyncio.Semaphore] = None
# Per-user locks to prevent concurrent persistent context launches
_context_locks: Dict[int, asyncio.Lock] = {}


def _get_semaphore() -> asyncio.Semaphore:
    global _context_semaphore
    if _context_semaphore is None:
        _context_semaphore = asyncio.Semaphore(settings.MAX_CONCURRENT_SESSIONS)
    return _context_semaphore


def _get_user_lock(user_id: int) -> asyncio.Lock:
    """Get or create a per-user lock to prevent concurrent persistent context launches."""
    if user_id not in _context_locks:
        _context_locks[user_id] = asyncio.Lock()
    return _context_locks[user_id]


def _get_semaphore() -> asyncio.Semaphore:
    global _context_semaphore
    if _context_semaphore is None:
        _context_semaphore = asyncio.Semaphore(settings.MAX_CONCURRENT_SESSIONS)
    return _context_semaphore


@dataclass
class WhatsAppContext:
    user_id: int
    context: Any = None
    page: Any = None
    playwright: Any = None
    connected: bool = False
    _stop_qr: bool = False

    async def start(self) -> None:
        session_dir = Path(settings.WA_SESSION_BASE_DIR) / str(self.user_id)
        session_dir.mkdir(parents=True, exist_ok=True)

        print(f"[WhatsApp] Starting Playwright for user {self.user_id}", flush=True)
        self.playwright = await async_playwright().start()
        
        # Clean up any existing context before launching new one
        # (launch_persistent_context will reuse if dir exists, but we ensure clean state)
        print(f"[WhatsApp] Launching persistent context for user {self.user_id} at {session_dir}", flush=True)
        self.context = await self.playwright.chromium.launch_persistent_context(
            user_data_dir=str(session_dir),
            headless=True,
            args=[
                '--no-sandbox',
                '--disable-setuid-sandbox',
                '--disable-dev-shm-usage',
                '--disable-gpu',
                '--disable-extensions',
                '--single-process',
            ],
            timeout=60000,  # 60 second timeout for launch
        )
        self.page = await self.context.new_page()
        print(f"[WhatsApp] Persistent context ready for user {self.user_id}", flush=True)

    async def stop(self) -> None:
        self._stop_qr = True
        try:
            if self.context:
                print(f"[WhatsApp] Closing context for user {self.user_id}", flush=True)
                await self.context.close()
        except Exception as e:
            print(f"[WhatsApp] Error closing context: {e}", flush=True)
        try:
            if self.playwright:
                await self.playwright.stop()
        except Exception as e:
            print(f"[WhatsApp] Error stopping playwright: {e}", flush=True)
        self.context = None
        self.page = None
        self.playwright = None
        self.connected = False

    async def capture_qr(self) -> Optional[str]:
        if not self.page:
            return None
        try:
            canvas = await self.page.query_selector(settings.WA_SELECTOR_QR_CANVAS)
            if canvas:
                png_bytes = await canvas.screenshot()
                return base64.b64encode(png_bytes).decode('utf-8')
        except Exception:
            pass
        return None

    async def wait_for_login(self, timeout: int = None) -> bool:
        timeout = timeout or settings.WA_QR_TIMEOUT_SECONDS * 1000
        try:
            await self.page.wait_for_selector(settings.WA_SELECTOR_CHAT_PANE, timeout=timeout)
            self.connected = True
            return True
        except PlaywrightTimeoutError:
            return False

    async def send_message(self, phone: str, message: str) -> tuple[bool, Optional[str]]:
        if not self.page or not self.connected:
            return False, 'Not connected to WhatsApp Web'

        try:
            encoded_msg = message.replace(' ', '%20').replace('\n', '%0A')
            url = f'https://web.whatsapp.com/send?phone={phone}&text={encoded_msg}'
            await self.page.goto(url, wait_until='domcontentloaded', timeout=settings.WA_CHAT_LOAD_TIMEOUT_SECONDS * 1000)

            await self.page.wait_for_selector(settings.WA_SELECTOR_MESSAGE_INPUT, timeout=settings.WA_CHAT_LOAD_TIMEOUT_SECONDS * 1000)

            await asyncio.sleep(random.uniform(settings.WA_PRE_SEND_DELAY_MIN, settings.WA_PRE_SEND_DELAY_MAX))

            await self.page.keyboard.press('Enter')
            await asyncio.sleep(settings.WA_SEND_CONFIRM_SECONDS)

            return True, None
        except Exception as e:
            return False, str(e)


async def get_or_create_context(user_id: int) -> WhatsAppContext:
    # Acquire per-user lock to prevent concurrent persistent context launches
    user_lock = _get_user_lock(user_id)
    async with user_lock:
        if user_id in _active_contexts:
            ctx = _active_contexts[user_id]
            if ctx.connected:
                return ctx
            else:
                print(f"[WhatsApp] Cleaning up stale context for user {user_id}", flush=True)
                await ctx.stop()
                del _active_contexts[user_id]

        sem = _get_semaphore()
        await sem.acquire()

        ctx = WhatsAppContext(user_id=user_id)
        _active_contexts[user_id] = ctx

        try:
            await ctx.start()
        except Exception:
            sem.release()
            del _active_contexts[user_id]
            raise

        return ctx


async def release_context(user_id: int) -> None:
    if user_id in _active_contexts:
        ctx = _active_contexts[user_id]
        await ctx.stop()
        del _active_contexts[user_id]
        _get_semaphore().release()


async def stream_qr_code(user_id: int, websocket, max_frames: int = 60) -> bool:
    # Immediately send status on connect
    try:
        await websocket.send_json({'type': 'status', 'data': 'Starting browser...'})
    except Exception as e:
        print(f"[WhatsApp] Failed to send initial status: {e}", flush=True)

    print(f"[WhatsApp] stream_qr_code started for user {user_id}", flush=True)
    ctx = None
    try:
        ctx = await get_or_create_context(user_id)

        async with AsyncSessionLocal() as db:
            from sqlalchemy import select
            result = await db.execute(select(WhatsAppSession).where(WhatsAppSession.owner_id == user_id))
            session = result.scalar_one_or_none()
            if not session:
                from app.database import WhatsAppSession as WSession
                session = WSession(owner_id=user_id, session_path=str(Path(settings.WA_SESSION_BASE_DIR) / str(user_id)))
                db.add(session)
                await db.commit()

        await websocket.send_json({'type': 'status', 'data': 'Browser started, waiting for QR...'})

        for frame in range(max_frames):
            if ctx._stop_qr:
                print(f"[WhatsApp] QR stream stopped by user {user_id}", flush=True)
                break

            try:
                qr_b64 = await ctx.capture_qr()
                if qr_b64:
                    await websocket.send_json({'type': 'qr', 'data': qr_b64})
                else:
                    await websocket.send_json({'type': 'qr', 'data': None})
            except Exception as e:
                print(f"[WhatsApp] Error capturing QR: {e}", flush=True)

            await asyncio.sleep(2)

            try:
                if ctx.connected or await ctx.wait_for_login(timeout=1000):
                    ctx.connected = True
                    async with AsyncSessionLocal() as db:
                        from sqlalchemy import select, update
                        await db.execute(
                            update(WhatsAppSession)
                            .where(WhatsAppSession.owner_id == user_id)
                            .values(is_connected=True, last_connected_at=asyncio.get_event_loop().time())
                        )
                        await db.commit()
                    await websocket.send_json({'type': 'connected', 'data': True})
                    print(f"[WhatsApp] User {user_id} connected successfully", flush=True)
                    return True
            except Exception as e:
                print(f"[WhatsApp] Error checking login: {e}", flush=True)

        await websocket.send_json({'type': 'error', 'data': 'QR timeout or cancelled'})
        return False

    except Exception as e:
        error_msg = f"{type(e).__name__}: {str(e)}"
        print(f"[WhatsApp] ERROR in stream_qr_code for user {user_id}: {error_msg}", flush=True)
        traceback.print_exc()
        try:
            await websocket.send_json({'type': 'error', 'data': error_msg})
        except Exception:
            pass
        return False

    finally:
        # Cleanup on any error or early exit
        pass


async def run_campaign(campaign_id: int, user_id: int, websocket=None) -> None:
    _campaign_control[campaign_id] = {'paused': False, 'stopped': False}

    async with AsyncSessionLocal() as db:
        from sqlalchemy import select
        result = await db.execute(select(Campaign).where(Campaign.id == campaign_id, Campaign.owner_id == user_id))
        campaign = result.scalar_one_or_none()
        if not campaign:
            if websocket:
                await websocket.send_json({'type': 'error', 'data': 'Campaign not found'})
            return

        campaign.status = 'running'
        await db.commit()

    ctx = await get_or_create_context(user_id)
    if not ctx.connected:
        if not await stream_qr_code(user_id, websocket if websocket else type('obj', (object,), {'send_json': lambda self, x: None})()):
            await _finish_campaign(campaign_id, user_id, 'failed', 'WhatsApp not connected')
            return

    async with AsyncSessionLocal() as db:
        from sqlalchemy import select
        result = await db.execute(
            select(CampaignLog)
            .where(CampaignLog.campaign_id == campaign_id, CampaignLog.status == CampaignLogStatus.PENDING)
            .order_by(CampaignLog.id)
        )
        logs = result.scalars().all()

    total = len(logs)
    sent = 0
    failed = 0

    for idx, log in enumerate(logs):
        control = _campaign_control.get(campaign_id, {})
        if control.get('stopped'):
            break
        while control.get('paused'):
            await asyncio.sleep(1)
            control = _campaign_control.get(campaign_id, {})
            if control.get('stopped'):
                break

        extra = {}
        if log.contact_id:
            async with AsyncSessionLocal() as db:
                from sqlalchemy import select
                from app.database import Contact
                result = await db.execute(select(Contact).where(Contact.id == log.contact_id))
                contact = result.scalar_one_or_none()
                if contact and contact.extra_data:
                    import json
                    extra = json.loads(contact.extra_data)

        message = campaign.message_template.replace('{name}', log.name)
        for k, v in extra.items():
            message = message.replace(f'{{{k}}}', str(v))

        success, error = await ctx.send_message(log.phone, message)

        async with AsyncSessionLocal() as db:
            from sqlalchemy import select, update
            from datetime import datetime, timezone

            if success:
                log.status = CampaignLogStatus.SENT
                log.sent_at = datetime.now(timezone.utc)
                sent += 1
            else:
                log.status = CampaignLogStatus.FAILED
                log.error_message = error
                failed += 1

            await db.execute(
                update(Campaign)
                .where(Campaign.id == campaign_id)
                .values(sent_count=sent, failed_count=failed, current_contact_index=idx + 1)
            )
            await db.commit()

        if websocket:
            await websocket.send_json({
                'type': 'progress',
                'data': {
                    'sent': sent,
                    'failed': failed,
                    'pending': total - sent - failed,
                    'current_contact': {'name': log.name, 'phone': log.phone},
                    'current_index': idx + 1,
                    'total': total,
                }
            })

        if idx < total - 1 and not control.get('stopped'):
            delay = random.uniform(settings.WA_INTER_MESSAGE_DELAY_MIN, settings.WA_INTER_MESSAGE_DELAY_MAX)
            await asyncio.sleep(delay)

    final_status = 'stopped' if _campaign_control.get(campaign_id, {}).get('stopped') else ('completed' if failed == 0 else 'completed')
    await _finish_campaign(campaign_id, user_id, final_status)


async def _finish_campaign(campaign_id: int, user_id: int, status: str, error_msg: str = None) -> None:
    async with AsyncSessionLocal() as db:
        from sqlalchemy import select, update
        await db.execute(
            update(Campaign)
            .where(Campaign.id == campaign_id, Campaign.owner_id == user_id)
            .values(status=status, error_message=error_msg)
        )
        await db.commit()

    if campaign_id in _campaign_control:
        del _campaign_control[campaign_id]


def pause_campaign(campaign_id: int) -> None:
    if campaign_id in _campaign_control:
        _campaign_control[campaign_id]['paused'] = True


def resume_campaign(campaign_id: int) -> None:
    if campaign_id in _campaign_control:
        _campaign_control[campaign_id]['paused'] = False


def stop_campaign(campaign_id: int) -> None:
    if campaign_id in _campaign_control:
        _campaign_control[campaign_id]['stopped'] = True
        _campaign_control[campaign_id]['paused'] = False


async def retry_failed_campaign(campaign_id: int, user_id: int, websocket=None) -> None:
    async with AsyncSessionLocal() as db:
        from sqlalchemy import select, update
        from app.database import Campaign, CampaignLog, CampaignLogStatus

        result = await db.execute(select(Campaign).where(Campaign.id == campaign_id, Campaign.owner_id == user_id))
        campaign = result.scalar_one_or_none()
        if not campaign:
            return

        await db.execute(
            update(CampaignLog)
            .where(CampaignLog.campaign_id == campaign_id, CampaignLog.status == CampaignLogStatus.FAILED)
            .values(status=CampaignLogStatus.PENDING, error_message=None)
        )
        await db.execute(
            update(Campaign)
            .where(Campaign.id == campaign_id)
            .values(failed_count=0)
        )
        await db.commit()

    await run_campaign(campaign_id, user_id, websocket)