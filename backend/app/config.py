from functools import lru_cache
from pydantic_settings import BaseSettings
from pydantic import Field


class Settings(BaseSettings):
    # App
    APP_NAME: str = 'WBM Web'
    APP_VERSION: str = '1.0.0'
    DEBUG: bool = Field(default=False, alias='DEBUG')

    # Database
    DATABASE_URL: str = Field(
        default='sqlite+aiosqlite:///./wbm.db',
        alias='DATABASE_URL'
    )

    # Auth
    JWT_SECRET_KEY: str = Field(
        default='change-me-in-production-use-strong-secret',
        alias='JWT_SECRET_KEY'
    )
    JWT_ALGORITHM: str = 'HS256'
    JWT_ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24 * 7  # 7 days

    # Password hashing
    BCRYPT_ROUNDS: int = 12

    # CORS
    CORS_ORIGINS: list[str] = Field(
        default_factory=lambda: ['http://localhost:5173', 'http://127.0.0.1:5173'],
        alias='CORS_ORIGINS'
    )

    # WhatsApp Web Selectors (externalized from legacy code)
    WA_SELECTOR_CHAT_PANE: str = '#pane-side'
    WA_SELECTOR_MESSAGE_INPUT: str = "footer div[contenteditable='true']"
    WA_SELECTOR_SEND_BUTTON: str = "button[data-testid='compose-btn-send']"
    WA_SELECTOR_QR_CANVAS: str = "canvas[aria-label='Scan me!']"
    WA_SELECTOR_LOGGED_IN_INDICATOR: str = "div[data-testid='chat-list']"

    # WhatsApp Web Timing (from legacy code)
    WA_QR_TIMEOUT_SECONDS: int = 120
    WA_CHAT_LOAD_TIMEOUT_SECONDS: int = 20
    WA_SEND_CONFIRM_SECONDS: float = 1.5
    WA_PRE_SEND_DELAY_MIN: float = 1.5
    WA_PRE_SEND_DELAY_MAX: float = 3.0
    WA_INTER_MESSAGE_DELAY_MIN: float = 8.0
    WA_INTER_MESSAGE_DELAY_MAX: float = 14.0

    # Concurrency limit
    MAX_CONCURRENT_SESSIONS: int = Field(default=3, alias='MAX_CONCURRENT_SESSIONS')

    # Session storage
    WA_SESSION_BASE_DIR: str = Field(
        default='./wa_sessions',
        alias='WA_SESSION_BASE_DIR'
    )

    # File upload
    MAX_UPLOAD_SIZE_MB: int = 5

    class Config:
        env_file = '.env'
        env_file_encoding = 'utf-8'
        case_sensitive = True
        extra = 'ignore'


@lru_cache
def get_settings() -> Settings:
    return Settings()
