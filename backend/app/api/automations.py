from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.models import Automation
from app.schemas.schemas import AutomationCreate, AutomationOut, AutomationUpdate
from app.services.automation_engine import run_automations

router = APIRouter()


@router.get("", response_model=list[AutomationOut])
def list_automations(db: Session = Depends(get_db), active_only: bool = True):
    q = db.query(Automation)
    if active_only:
        q = q.filter(Automation.active.is_(True))
    return q.order_by(Automation.position).all()


@router.get("/{automation_id}", response_model=AutomationOut)
def get_automation(automation_id: int, db: Session = Depends(get_db)):
    automation = db.query(Automation).filter_by(id=automation_id).one_or_none()
    if automation is None:
        raise HTTPException(404, "automation not found")
    return automation


@router.post("", response_model=AutomationOut, status_code=201)
def create_automation(payload: AutomationCreate, db: Session = Depends(get_db)):
    automation = Automation(
        title=payload.title,
        active=payload.active,
        position=payload.position,
        conditions=payload.conditions,
        actions=[a.model_dump() for a in payload.actions],
        zendesk_id=0,
    )
    db.add(automation)
    db.flush()
    automation.zendesk_id = 9_000_000_000_000 + automation.id
    db.commit()
    db.refresh(automation)
    return automation


@router.patch("/{automation_id}", response_model=AutomationOut)
def update_automation(automation_id: int, payload: AutomationUpdate, db: Session = Depends(get_db)):
    automation = db.query(Automation).filter_by(id=automation_id).one_or_none()
    if automation is None:
        raise HTTPException(404, "automation not found")
    data = payload.model_dump(exclude_unset=True, exclude={"actions"})
    for k, v in data.items():
        setattr(automation, k, v)
    if payload.actions is not None:
        automation.actions = [a.model_dump() for a in payload.actions]
    db.commit()
    db.refresh(automation)
    return automation


@router.delete("/{automation_id}", status_code=204)
def delete_automation(automation_id: int, db: Session = Depends(get_db)):
    automation = db.query(Automation).filter_by(id=automation_id).one_or_none()
    if automation is None:
        raise HTTPException(404, "automation not found")
    db.delete(automation)
    db.commit()


@router.post("/run")
def run_automations_now(db: Session = Depends(get_db)):
    return run_automations(db)
