import os

from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

DATABASE_URL = os.environ.get(
    "DATABASE_URL",
    "postgresql+psycopg://vsocenter:vsocenter@localhost:5432/vsocenter",
)

engine = create_engine(
    DATABASE_URL, pool_pre_ping=True, future=True, pool_size=20, max_overflow=40
)
SessionLocal = sessionmaker(bind=engine, autoflush=False, autocommit=False, future=True)


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
