from contextlib import asynccontextmanager
from typing import AsyncGenerator

from sqlalchemy import (
    Column, Integer, String, Text, DateTime, Boolean, ForeignKey, Enum as SQLEnum, Index
)
from sqlalchemy.ext.asyncio import (
    AsyncSession, async_sessionmaker, create_async_engine
)
from sqlalchemy.orm import DeclarativeBase, relationship, declared_attr
from sqlalchemy.sql import func
import enum

from app.config import get_settings

settings = get_settings()

# Convert sqlite:// to sqlite+aiosqlite:// for async
db_url = settings.DATABASE_URL
if db_url.startswith('sqlite://'):
    db_url = db_url.replace('sqlite://', 'sqlite+aiosqlite://', 1)

engine = create_async_engine(
    db_url,
    echo=settings.DEBUG,
    pool_pre_ping=True,
    connect_args={'check_same_thread': False} if 'sqlite' in db_url else {}
)

AsyncSessionLocal = async_sessionmaker(
    engine,
    class_=AsyncSession,
    expire_on_commit=False,
    autoflush=False,
)


class Base(DeclarativeBase):
    @declared_attr.directive
    def __tablename__(cls) -> str:
        return cls.__name__.lower()

    id = Column(Integer, primary_key=True, index=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())


class CampaignStatus(str, enum.Enum):
    DRAFT = 'draft'
    RUNNING = 'running'
    PAUSED = 'paused'
    COMPLETED = 'completed'
    STOPPED = 'stopped'
    FAILED = 'failed'


class CampaignLogStatus(str, enum.Enum):
    PENDING = 'pending'
    SENT = 'sent'
    FAILED = 'failed'
    SKIPPED = 'skipped'


class User(Base):
    __tablename__ = 'users'

    email = Column(String(255), unique=True, index=True, nullable=False)
    hashed_password = Column(String(255), nullable=False)
    full_name = Column(String(255), nullable=True)
    is_active = Column(Boolean, default=True)
    is_superuser = Column(Boolean, default=False)

    # Relationships
    contacts = relationship('Contact', back_populates='owner', cascade='all, delete-orphan')
    campaigns = relationship('Campaign', back_populates='owner', cascade='all, delete-orphan')
    whatsapp_sessions = relationship('WhatsAppSession', back_populates='owner', cascade='all, delete-orphan')


class Contact(Base):
    __tablename__ = 'contacts'

    name = Column(String(255), nullable=False)
    phone = Column(String(50), nullable=False, index=True)
    extra_data = Column(Text, nullable=True)  # JSON string for additional columns

    owner_id = Column(Integer, ForeignKey('users.id', ondelete='CASCADE'), nullable=False, index=True)

    owner = relationship('User', back_populates='contacts')
    campaign_logs = relationship('CampaignLog', back_populates='contact', cascade='all, delete-orphan')

    __table_args__ = (
        Index('ix_contacts_owner_phone', 'owner_id', 'phone', unique=True),
    )


class Campaign(Base):
    __tablename__ = 'campaigns'

    name = Column(String(255), nullable=False)
    message_template = Column(Text, nullable=False)
    status = Column(SQLEnum(CampaignStatus), default=CampaignStatus.DRAFT, nullable=False, index=True)
    total_contacts = Column(Integer, default=0)
    sent_count = Column(Integer, default=0)
    failed_count = Column(Integer, default=0)
    current_contact_index = Column(Integer, default=0)
    error_message = Column(Text, nullable=True)
    scheduled_at = Column(DateTime(timezone=True), nullable=True)  # For future scheduling

    owner_id = Column(Integer, ForeignKey('users.id', ondelete='CASCADE'), nullable=False, index=True)

    owner = relationship('User', back_populates='campaigns')
    logs = relationship('CampaignLog', back_populates='campaign', cascade='all, delete-orphan')


class CampaignLog(Base):
    __tablename__ = 'campaign_logs'

    campaign_id = Column(Integer, ForeignKey('campaigns.id', ondelete='CASCADE'), nullable=False, index=True)
    contact_id = Column(Integer, ForeignKey('contacts.id', ondelete='SET NULL'), nullable=True, index=True)
    status = Column(SQLEnum(CampaignLogStatus), default=CampaignLogStatus.PENDING, nullable=False)
    phone = Column(String(50), nullable=False)  # Denormalized for reporting
    name = Column(String(255), nullable=False)  # Denormalized for reporting
    error_message = Column(Text, nullable=True)
    sent_at = Column(DateTime(timezone=True), nullable=True)

    campaign = relationship('Campaign', back_populates='logs')
    contact = relationship('Contact', back_populates='campaign_logs')


class WhatsAppSession(Base):
    __tablename__ = 'whatsapp_sessions'

    session_path = Column(String(500), nullable=False, unique=True)
    is_connected = Column(Boolean, default=False)
    last_qr_code = Column(Text, nullable=True)  # Base64 PNG
    last_connected_at = Column(DateTime(timezone=True), nullable=True)
    browser_user_agent = Column(String(500), nullable=True)

    owner_id = Column(Integer, ForeignKey('users.id', ondelete='CASCADE'), nullable=False, unique=True, index=True)

    owner = relationship('User', back_populates='whatsapp_sessions')


async def get_db() -> AsyncGenerator[AsyncSession, None]:
    async with AsyncSessionLocal() as session:
        try:
            yield session
        finally:
            await session.close()


@asynccontextmanager
async def get_db_context() -> AsyncGenerator[AsyncSession, None]:
    async with AsyncSessionLocal() as session:
        try:
            yield session
            await session.commit()
        except Exception:
            await session.rollback()
            raise
        finally:
            await session.close()


async def init_db() -> None:
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)


async def close_db() -> None:
    await engine.dispose()
