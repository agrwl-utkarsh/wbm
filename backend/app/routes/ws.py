import asyncio
from typing import Optional
from fastapi import APIRouter, WebSocket, WebSocketDisconnect, Query, Depends
from sqlalchemy import select, update
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import AsyncSessionLocal, Campaign, WhatsAppSession
from app.auth import get_current_user_id
from app.wa_worker import stream_qr_code, run_campaign, get_or_create_context, release_context

router = APIRouter(prefix='/ws', tags=['websocket'])


async def get_user_from_token(token: str) -> Optional[int]:
    return await get_current_user_id(token)


@router.websocket('/whatsapp/qr')
async def websocket_qr(
    websocket: WebSocket,
    token: str = Query(...)
):
    await websocket.accept()

    user_id = await get_user_from_token(token)
    if not user_id:
        await websocket.send_json({'type': 'error', 'data': 'Invalid token'})
        await websocket.close(code=4001)
        return

    try:
        connected = await stream_qr_code(user_id, websocket)
        if not connected:
            await websocket.send_json({'type': 'error', 'data': 'Failed to connect to WhatsApp'})
    except WebSocketDisconnect:
        pass
    except Exception as e:
        await websocket.send_json({'type': 'error', 'data': str(e)})
    finally:
        await release_context(user_id)
        try:
            await websocket.close()
        except Exception:
            pass


@router.websocket('/campaign/{campaign_id}')
async def websocket_campaign(
    websocket: WebSocket,
    campaign_id: int,
    token: str = Query(...)
):
    await websocket.accept()

    user_id = await get_user_from_token(token)
    if not user_id:
        await websocket.send_json({'type': 'error', 'data': 'Invalid token'})
        await websocket.close(code=4001)
        return

    async with AsyncSessionLocal() as db:
        result = await db.execute(
            select(Campaign).where(Campaign.id == campaign_id, Campaign.owner_id == user_id)
        )
        campaign = result.scalar_one_or_none()
        if not campaign:
            await websocket.send_json({'type': 'error', 'data': 'Campaign not found'})
            await websocket.close(code=4004)
            return

    try:
        await run_campaign(campaign_id, user_id, websocket)
    except WebSocketDisconnect:
        pass
    except Exception as e:
        await websocket.send_json({'type': 'error', 'data': str(e)})
    finally:
        try:
            await websocket.close()
        except Exception:
            pass
