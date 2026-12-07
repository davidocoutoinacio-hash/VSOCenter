from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.models import Trigger
from app.schemas.schemas import TriggerCreate, TriggerOut, TriggerUpdate

router = APIRouter()


@router.get("", response_model=list[TriggerOut])
def list_triggers(db: Session = Depends(get_db), active_only: bool = True):
    q = db.query(Trigger)
    if active_only:
        q = q.filter(Trigger.active.is_(True))
    return q.order_by(Trigger.position).all()


@router.get("/{trigger_id}", response_model=TriggerOut)
def get_trigger(trigger_id: int, db: Session = Depends(get_db)):
    trigger = db.query(Trigger).filter_by(id=trigger_id).one_or_none()
    if trigger is None:
        raise HTTPException(404, "trigger not found")
    return trigger


@router.post("", response_model=TriggerOut, status_code=201)
def create_trigger(payload: TriggerCreate, db: Session = Depends(get_db)):
    trigger = Trigger(
        title=payload.title,
        active=payload.active,
        position=payload.position,
        category_id=payload.category_id,
        conditions=payload.conditions,
        actions=[a.model_dump() for a in payload.actions],
        zendesk_id=0,
    )
    db.add(trigger)
    db.flush()
    trigger.zendesk_id = 9_000_000_000_000 + trigger.id
    db.commit()
    db.refresh(trigger)
    return trigger


@router.patch("/{trigger_id}", response_model=TriggerOut)
def update_trigger(trigger_id: int, payload: TriggerUpdate, db: Session = Depends(get_db)):
    trigger = db.query(Trigger).filter_by(id=trigger_id).one_or_none()
    if trigger is None:
        raise HTTPException(404, "trigger not found")
    data = payload.model_dump(exclude_unset=True, exclude={"actions"})
    for k, v in data.items():
        setattr(trigger, k, v)
    if payload.actions is not None:
        trigger.actions = [a.model_dump() for a in payload.actions]
    db.commit()
    db.refresh(trigger)
    return trigger


@router.delete("/{trigger_id}", status_code=204)
def delete_trigger(trigger_id: int, db: Session = Depends(get_db)):
    trigger = db.query(Trigger).filter_by(id=trigger_id).one_or_none()
    if trigger is None:
        raise HTTPException(404, "trigger not found")
    db.delete(trigger)
    db.commit()
