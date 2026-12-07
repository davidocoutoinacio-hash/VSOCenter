import asyncio
import logging
import os

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import text

from app.api import (
    activity,
    ai,
    analytics,
    attachments,
    auth,
    automations,
    help_center,
    macros,
    orders,
    reference,
    sla,
    team,
    tickets,
    triggers,
    views,
)
from app.db.base import Base
from app.db.session import SessionLocal, engine
from app.services.automation_engine import run_automations

logging.basicConfig(level=logging.INFO, format="%(levelname)s:%(name)s:%(message)s")
logger = logging.getLogger("vsocenter.automations")

app = FastAPI(title="VSO Center API", version="0.1.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

AUTOMATION_INTERVAL_SECONDS = int(os.environ.get("AUTOMATION_INTERVAL_SECONDS", "60"))


async def _automation_loop():
    while True:
        await asyncio.sleep(AUTOMATION_INTERVAL_SECONDS)
        db = SessionLocal()
        try:
            result = run_automations(db)
            if result["actions_applied"]:
                logger.info("automation pass: %s", result)
        except Exception:
            logger.exception("automation pass failed")
        finally:
            db.close()


@app.on_event("startup")
def on_startup():
    import app.models  # noqa: F401  registers models on Base.metadata

    Base.metadata.create_all(bind=engine)

    with engine.begin() as conn:
        conn.execute(
            text("ALTER TABLE tickets ADD COLUMN IF NOT EXISTS status_updated_at TIMESTAMP")
        )
        conn.execute(
            text("UPDATE tickets SET status_updated_at = updated_at WHERE status_updated_at IS NULL")
        )
        conn.execute(text("ALTER TABLE tickets ADD COLUMN IF NOT EXISTS via_id INTEGER"))
        conn.execute(text("ALTER TABLE users ADD COLUMN IF NOT EXISTS staff_role VARCHAR(30)"))
        conn.execute(text("ALTER TABLE users ADD COLUMN IF NOT EXISTS reports_to_id INTEGER REFERENCES users(id)"))
        conn.execute(text("ALTER TABLE users ADD COLUMN IF NOT EXISTS password_hash VARCHAR(255)"))
        conn.execute(text("ALTER TABLE users ADD COLUMN IF NOT EXISTS must_change_password BOOLEAN DEFAULT false"))
        conn.execute(text("ALTER TABLE users ADD COLUMN IF NOT EXISTS avatar_url VARCHAR(500)"))
        conn.execute(text("ALTER TABLE users ADD COLUMN IF NOT EXISTS last_login_at TIMESTAMP"))
        conn.execute(text("ALTER TABLE tickets ADD COLUMN IF NOT EXISTS routed_at TIMESTAMP"))
        conn.execute(text("CREATE INDEX IF NOT EXISTS ix_tickets_routed_at ON tickets (routed_at)"))
        conn.execute(text("ALTER TABLE macros ADD COLUMN IF NOT EXISTS deadline_text VARCHAR(255)"))
        conn.execute(text("ALTER TABLE macros ADD COLUMN IF NOT EXISTS deadline_hours FLOAT"))
        conn.execute(
            text("ALTER TABLE macros ADD COLUMN IF NOT EXISTS folder_id INTEGER REFERENCES macro_folders(id)")
        )
        conn.execute(text("CREATE INDEX IF NOT EXISTS ix_tickets_status ON tickets (status)"))
        conn.execute(text("CREATE INDEX IF NOT EXISTS ix_tickets_group_id ON tickets (group_id)"))
        conn.execute(text("CREATE INDEX IF NOT EXISTS ix_tickets_assignee_id ON tickets (assignee_id)"))
        conn.execute(text("CREATE INDEX IF NOT EXISTS ix_tickets_created_at ON tickets (created_at)"))

    asyncio.create_task(_automation_loop())


@app.get("/health")
def health():
    return {"status": "ok"}


app.include_router(reference.router, prefix="/api", tags=["reference"])
app.include_router(activity.router, prefix="/api", tags=["activity"])
app.include_router(tickets.router, prefix="/api/tickets", tags=["tickets"])
app.include_router(macros.router, prefix="/api/macros", tags=["macros"])
app.include_router(views.router, prefix="/api/views", tags=["views"])
app.include_router(triggers.router, prefix="/api/triggers", tags=["triggers"])
app.include_router(automations.router, prefix="/api/automations", tags=["automations"])
app.include_router(orders.router, prefix="/api", tags=["orders"])
app.include_router(help_center.router, prefix="/api", tags=["help_center"])
app.include_router(sla.router, prefix="/api", tags=["sla"])
app.include_router(attachments.router, prefix="/api/attachments", tags=["attachments"])
app.include_router(ai.router, prefix="/api/ai", tags=["ai"])
app.include_router(auth.router, prefix="/api/auth", tags=["auth"])
app.include_router(team.router, prefix="/api/team", tags=["team"])
app.include_router(analytics.router, prefix="/api/analytics", tags=["analytics"])
