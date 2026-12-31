from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Query
from sqlalchemy import select, func, or_
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db, Contact, User
from app.auth import get_current_user
from app.contacts import parse_contacts_file
from app.config import get_settings

settings = get_settings()

router = APIRouter(prefix='/api/contacts', tags=['contacts'])


@router.post('/upload')
async def upload_contacts(
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    if file.size and file.size > settings.MAX_UPLOAD_SIZE_MB * 1024 * 1024:
        raise HTTPException(status_code=413, detail=f'File too large (max {settings.MAX_UPLOAD_SIZE_MB}MB)')

    contacts_data = await parse_contacts_file(file)

    inserted = 0
    skipped = 0
    for c in contacts_data:
        result = await db.execute(
            select(Contact).where(Contact.owner_id == current_user.id, Contact.phone == c['phone'])
        )
        if result.scalar_one_or_none():
            skipped += 1
            continue

        contact = Contact(
            name=c['name'],
            phone=c['phone'],
            extra_data=c['extra_data'],
            owner_id=current_user.id,
        )
        db.add(contact)
        inserted += 1

    await db.commit()
    return {'inserted': inserted, 'skipped': skipped, 'total_in_file': len(contacts_data)}


@router.get('')
async def list_contacts(
    page: int = Query(1, ge=1),
    page_size: int = Query(50, ge=1, le=200),
    search: Optional[str] = Query(None),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    stmt = select(Contact).where(Contact.owner_id == current_user.id)

    if search:
        stmt = stmt.where(or_(
            Contact.name.ilike(f'%{search}%'),
            Contact.phone.ilike(f'%{search}%')
        ))

    total_result = await db.execute(select(func.count()).select_from(stmt.subquery()))
    total = total_result.scalar()

    stmt = stmt.order_by(Contact.created_at.desc()).offset((page - 1) * page_size).limit(page_size)
    result = await db.execute(stmt)
    contacts = result.scalars().all()

    return {
        'items': [
            {
                'id': c.id,
                'name': c.name,
                'phone': c.phone,
                'extra_data': c.extra_data,
                'created_at': c.created_at.isoformat() if c.created_at else None,
            }
            for c in contacts
        ],
        'total': total,
        'page': page,
        'page_size': page_size,
        'total_pages': (total + page_size - 1) // page_size,
    }


@router.delete('/{contact_id}')
async def delete_contact(
    contact_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    result = await db.execute(
        select(Contact).where(Contact.id == contact_id, Contact.owner_id == current_user.id)
    )
    contact = result.scalar_one_or_none()
    if not contact:
        raise HTTPException(status_code=404, detail='Contact not found')

    await db.delete(contact)
    await db.commit()
    return {'deleted': True}
