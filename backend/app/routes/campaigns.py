import csv
import io
from typing import Optional, List
from fastapi import APIRouter, Depends, HTTPException, Query, BackgroundTasks
from fastapi.responses import StreamingResponse
from sqlalchemy import select, func, update, or_
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db, Campaign, CampaignLog, CampaignStatus, CampaignLogStatus, Contact, User
from app.auth import get_current_user
from app.wa_worker import run_campaign, pause_campaign, resume_campaign, stop_campaign, retry_failed_campaign

router = APIRouter(prefix='/api/campaigns', tags=['campaigns'])


@router.post('')
async def create_campaign(
    name: str,
    message_template: str,
    contact_ids: Optional[List[int]] = None,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    if contact_ids:
        result = await db.execute(
            select(Contact).where(Contact.id.in_(contact_ids), Contact.owner_id == current_user.id)
        )
        contacts = result.scalars().all()
    else:
        result = await db.execute(select(Contact).where(Contact.owner_id == current_user.id))
        contacts = result.scalars().all()

    if not contacts:
        raise HTTPException(status_code=400, detail='No contacts selected')

    campaign = Campaign(
        name=name,
        message_template=message_template,
        status=CampaignStatus.DRAFT,
        total_contacts=len(contacts),
        owner_id=current_user.id,
    )
    db.add(campaign)
    await db.flush()

    logs = []
    for contact in contacts:
        extra = {}
        if contact.extra_data:
            import json
            extra = json.loads(contact.extra_data)

        logs.append(CampaignLog(
            campaign_id=campaign.id,
            contact_id=contact.id,
            name=contact.name,
            phone=contact.phone,
            status=CampaignLogStatus.PENDING,
        ))

    db.add_all(logs)
    await db.commit()
    await db.refresh(campaign)

    return {
        'id': campaign.id,
        'name': campaign.name,
        'message_template': campaign.message_template,
        'status': campaign.status,
        'total_contacts': campaign.total_contacts,
        'sent_count': campaign.sent_count,
        'failed_count': campaign.failed_count,
    }


@router.get('')
async def list_campaigns(
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    status: Optional[str] = Query(None),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    stmt = select(Campaign).where(Campaign.owner_id == current_user.id)

    if status:
        stmt = stmt.where(Campaign.status == status)

    total_result = await db.execute(select(func.count()).select_from(stmt.subquery()))
    total = total_result.scalar()

    stmt = stmt.order_by(Campaign.created_at.desc()).offset((page - 1) * page_size).limit(page_size)
    result = await db.execute(stmt)
    campaigns = result.scalars().all()

    return {
        'items': [
            {
                'id': c.id,
                'name': c.name,
                'message_template': c.message_template,
                'status': c.status,
                'total_contacts': c.total_contacts,
                'sent_count': c.sent_count,
                'failed_count': c.failed_count,
                'current_contact_index': c.current_contact_index,
                'error_message': c.error_message,
                'created_at': c.created_at.isoformat() if c.created_at else None,
                'updated_at': c.updated_at.isoformat() if c.updated_at else None,
            }
            for c in campaigns
        ],
        'total': total,
        'page': page,
        'page_size': page_size,
        'total_pages': (total + page_size - 1) // page_size,
    }


@router.get('/{campaign_id}')
async def get_campaign(
    campaign_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    result = await db.execute(
        select(Campaign).where(Campaign.id == campaign_id, Campaign.owner_id == current_user.id)
    )
    campaign = result.scalar_one_or_none()
    if not campaign:
        raise HTTPException(status_code=404, detail='Campaign not found')

    return {
        'id': campaign.id,
        'name': campaign.name,
        'message_template': campaign.message_template,
        'status': campaign.status,
        'total_contacts': campaign.total_contacts,
        'sent_count': campaign.sent_count,
        'failed_count': campaign.failed_count,
        'current_contact_index': campaign.current_contact_index,
        'error_message': campaign.error_message,
        'created_at': campaign.created_at.isoformat() if campaign.created_at else None,
        'updated_at': campaign.updated_at.isoformat() if campaign.updated_at else None,
    }


@router.post('/{campaign_id}/start')
async def start_campaign(
    campaign_id: int,
    background_tasks: BackgroundTasks,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    result = await db.execute(
        select(Campaign).where(Campaign.id == campaign_id, Campaign.owner_id == current_user.id)
    )
    campaign = result.scalar_one_or_none()
    if not campaign:
        raise HTTPException(status_code=404, detail='Campaign not found')

    if campaign.status in (CampaignStatus.RUNNING, CampaignStatus.PAUSED):
        raise HTTPException(status_code=400, detail='Campaign already running or paused')

    background_tasks.add_task(run_campaign, campaign_id, current_user.id, None)
    return {'started': True, 'campaign_id': campaign_id}


@router.post('/{campaign_id}/pause')
async def pause_campaign_endpoint(
    campaign_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    result = await db.execute(
        select(Campaign).where(Campaign.id == campaign_id, Campaign.owner_id == current_user.id)
    )
    campaign = result.scalar_one_or_none()
    if not campaign:
        raise HTTPException(status_code=404, detail='Campaign not found')

    if campaign.status != CampaignStatus.RUNNING:
        raise HTTPException(status_code=400, detail='Campaign not running')

    pause_campaign(campaign_id)

    await db.execute(
        update(Campaign).where(Campaign.id == campaign_id).values(status=CampaignStatus.PAUSED)
    )
    await db.commit()
    return {'paused': True}


@router.post('/{campaign_id}/resume')
async def resume_campaign_endpoint(
    campaign_id: int,
    background_tasks: BackgroundTasks,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    result = await db.execute(
        select(Campaign).where(Campaign.id == campaign_id, Campaign.owner_id == current_user.id)
    )
    campaign = result.scalar_one_or_none()
    if not campaign:
        raise HTTPException(status_code=404, detail='Campaign not found')

    if campaign.status != CampaignStatus.PAUSED:
        raise HTTPException(status_code=400, detail='Campaign not paused')

    resume_campaign(campaign_id)

    await db.execute(
        update(Campaign).where(Campaign.id == campaign_id).values(status=CampaignStatus.RUNNING)
    )
    await db.commit()

    background_tasks.add_task(run_campaign, campaign_id, current_user.id, None)
    return {'resumed': True}


@router.post('/{campaign_id}/retry-failed')
async def retry_failed_endpoint(
    campaign_id: int,
    background_tasks: BackgroundTasks,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    result = await db.execute(
        select(Campaign).where(Campaign.id == campaign_id, Campaign.owner_id == current_user.id)
    )
    campaign = result.scalar_one_or_none()
    if not campaign:
        raise HTTPException(status_code=404, detail='Campaign not found')

    if campaign.status == CampaignStatus.RUNNING:
        raise HTTPException(status_code=400, detail='Campaign is running')

    background_tasks.add_task(retry_failed_campaign, campaign_id, current_user.id, None)
    return {'retry_started': True}


@router.post('/{campaign_id}/stop')
async def stop_campaign_endpoint(
    campaign_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    result = await db.execute(
        select(Campaign).where(Campaign.id == campaign_id, Campaign.owner_id == current_user.id)
    )
    campaign = result.scalar_one_or_none()
    if not campaign:
        raise HTTPException(status_code=404, detail='Campaign not found')

    stop_campaign(campaign_id)
    return {'stopped': True}


@router.get('/{campaign_id}/logs')
async def get_campaign_logs(
    campaign_id: int,
    page: int = Query(1, ge=1),
    page_size: int = Query(100, ge=1, le=500),
    status: Optional[str] = Query(None),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    campaign_result = await db.execute(
        select(Campaign).where(Campaign.id == campaign_id, Campaign.owner_id == current_user.id)
    )
    if not campaign_result.scalar_one_or_none():
        raise HTTPException(status_code=404, detail='Campaign not found')

    stmt = select(CampaignLog).where(CampaignLog.campaign_id == campaign_id)

    if status:
        stmt = stmt.where(CampaignLog.status == status)

    total_result = await db.execute(select(func.count()).select_from(stmt.subquery()))
    total = total_result.scalar()

    stmt = stmt.order_by(CampaignLog.id).offset((page - 1) * page_size).limit(page_size)
    result = await db.execute(stmt)
    logs = result.scalars().all()

    return {
        'items': [
            {
                'id': l.id,
                'contact_id': l.contact_id,
                'name': l.name,
                'phone': l.phone,
                'status': l.status,
                'error_message': l.error_message,
                'sent_at': l.sent_at.isoformat() if l.sent_at else None,
            }
            for l in logs
        ],
        'total': total,
        'page': page,
        'page_size': page_size,
        'total_pages': (total + page_size - 1) // page_size,
    }


@router.get('/{campaign_id}/export')
async def export_campaign_logs(
    campaign_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    campaign_result = await db.execute(
        select(Campaign).where(Campaign.id == campaign_id, Campaign.owner_id == current_user.id)
    )
    if not campaign_result.scalar_one_or_none():
        raise HTTPException(status_code=404, detail='Campaign not found')

    result = await db.execute(
        select(CampaignLog).where(CampaignLog.campaign_id == campaign_id).order_by(CampaignLog.id)
    )
    logs = result.scalars().all()

    def generate():
        output = io.StringIO()
        writer = csv.writer(output)
        writer.writerow(['ID', 'Name', 'Phone', 'Status', 'Error', 'Sent At'])
        yield output.getvalue()
        output.seek(0)
        output.truncate(0)

        for log in logs:
            writer.writerow([
                log.id,
                log.name,
                log.phone,
                log.status,
                log.error_message or '',
                log.sent_at.isoformat() if log.sent_at else '',
            ])
            yield output.getvalue()
            output.seek(0)
            output.truncate(0)

    return StreamingResponse(
        generate(),
        media_type='text/csv',
        headers={'Content-Disposition': f'attachment; filename=campaign_{campaign_id}_logs.csv'}
    )
