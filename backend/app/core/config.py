from pydantic_settings import BaseSettings
from typing import Optional

class Settings(BaseSettings):
    PROJECT_NAME: str = "AI Trading Assistant"
    API_V1_STR: str = "/api/v1"
    
    # Database
    DATABASE_URL: str = "postgresql://postgres:postgres@localhost:5432/trading_db"
    
    # Redis
    REDIS_URL: str = "redis://localhost:6379/0"
    
    # yfinance / NSE settings
    NSE_MARKET_TIMEZONE: str = "Asia/Kolkata"
    
    # Security
    SECRET_KEY: str = "supersecretkeychangeinprod"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24 * 8  # 8 days
    
    class Config:
        env_file = ".env"
        case_sensitive = True

settings = Settings()
