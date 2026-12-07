from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.models import Schedule, SlaPolicy
from app.schemas.schemas import (
    ScheduleCreate,
    ScheduleOut,
    ScheduleUpdate,
    SlaPolicyCreate,
    SlaPolicyOut,
    SlaPolicyUpdate,
)

router = APIRouter()


@router.get("/schedules", response_model=list[ScheduleOut])
def list_schedules(db: Session = Depends(get_db)):
    return db.query(Schedule).order_by(Schedule.name).all()


@router.post("/schedules", response_model=ScheduleOut, status_code=201)
def create_schedule(payload: ScheduleCreate, db: Session = Depends(get_db)):
    schedule = Schedule(**payload.model_dump(), zendesk_id=0)
    db.add(schedule)
    db.flush()
    schedule.zendesk_id = 9_000_000_000_000 + schedule.id
    db.commit()
    db.refresh(schedule)
    return schedule


@router.patch("/schedules/{schedule_id}", response_model=ScheduleOut)
def update_schedule(schedule_id: int, payload: ScheduleUpdate, db: Session = Depends(get_db)):
    schedule = db.query(Schedule).filter_by(id=schedule_id).one_or_none()
    if schedule is None:
        raise HTTPException(404, "schedule not found")
    for k, v in payload.model_dump(exclude_unset=True).items():
        setattr(schedule, k, v)
    db.commit()
    db.refresh(schedule)
    return schedule


@router.delete("/schedules/{schedule_id}", status_code=204)
def delete_schedule(schedule_id: int, db: Session = Depends(get_db)):
    schedule = db.query(Schedule).filter_by(id=schedule_id).one_or_none()
    if schedule is None:
        raise HTTPException(404, "schedule not found")
    db.delete(schedule)
    db.commit()


@router.get("/sla-policies", response_model=list[SlaPolicyOut])
def list_sla_policies(db: Session = Depends(get_db)):
    return db.query(SlaPolicy).order_by(SlaPolicy.position).all()


@router.post("/sla-policies", response_model=SlaPolicyOut, status_code=201)
def create_sla_policy(payload: SlaPolicyCreate, db: Session = Depends(get_db)):
    policy = SlaPolicy(**payload.model_dump(), zendesk_id=0)
    db.add(policy)
    db.flush()
    policy.zendesk_id = 9_000_000_000_000 + policy.id
    db.commit()
    db.refresh(policy)
    return policy


@router.patch("/sla-policies/{policy_id}", response_model=SlaPolicyOut)
def update_sla_policy(policy_id: int, payload: SlaPolicyUpdate, db: Session = Depends(get_db)):
    policy = db.query(SlaPolicy).filter_by(id=policy_id).one_or_none()
    if policy is None:
        raise HTTPException(404, "sla policy not found")
    for k, v in payload.model_dump(exclude_unset=True).items():
        setattr(policy, k, v)
    db.commit()
    db.refresh(policy)
    return policy


@router.delete("/sla-policies/{policy_id}", status_code=204)
def delete_sla_policy(policy_id: int, db: Session = Depends(get_db)):
    policy = db.query(SlaPolicy).filter_by(id=policy_id).one_or_none()
    if policy is None:
        raise HTTPException(404, "sla policy not found")
    db.delete(policy)
    db.commit()
