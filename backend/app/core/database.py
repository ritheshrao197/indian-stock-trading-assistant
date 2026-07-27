from sqlalchemy import create_engine, text
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker, Session
from typing import Generator
import redis
from app.core.config import settings

engine = create_engine(
    settings.DATABASE_URL,
    pool_size=20,
    max_overflow=40,
    pool_pre_ping=True,
    pool_recycle=3600
)

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()

# Redis client
redis_client = redis.Redis.from_url(
    settings.REDIS_URL,
    decode_responses=True,
    socket_connect_timeout=5,
    socket_timeout=5,
    retry_on_timeout=True
)

def get_db() -> Generator[Session, None, None]:
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

def init_db():
    """Initialize database with tables"""
    Base.metadata.create_all(bind=engine)
    
    # Create indexes for performance
    with engine.connect() as conn:
        conn.execute(text("""
            CREATE INDEX IF NOT EXISTS idx_stock_analyses_symbol_date 
            ON stock_analyses (symbol, analysis_date DESC);
        """))
        conn.execute(text("""
            CREATE INDEX IF NOT EXISTS idx_stock_analyses_symbol 
            ON stock_analyses (symbol);
        """))
        conn.execute(text("""
            CREATE INDEX IF NOT EXISTS idx_watchlists_user_id 
            ON watchlists (user_id);
        """))
        conn.commit()
