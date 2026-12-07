import json
import os
import sys
from pathlib import Path

BACKEND_DIR = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(BACKEND_DIR))

DATA_DIR = BACKEND_DIR.parent / "data" / "zendesk_export"

from app.db.session import SessionLocal, engine  # noqa: E402
from app.db.base import Base  # noqa: E402
import app.models  # noqa: E402,F401  (registers all models on Base.metadata)


def load_envelope(filename: str, key: str) -> list:
    path = DATA_DIR / filename
    with open(path, "r", encoding="utf-8") as f:
        data = json.load(f)
    return data.get(key, [])


def load_many(filenames: list[str], key: str) -> list:
    items = []
    for fn in filenames:
        items.extend(load_envelope(fn, key))
    return items


def create_all_tables():
    Base.metadata.create_all(bind=engine)


def get_session():
    return SessionLocal()
