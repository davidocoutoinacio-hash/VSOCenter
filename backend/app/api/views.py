from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.models import View
from app.schemas.schemas import TicketOut, ViewCreate, ViewOut, ViewUpdate
from app.services.view_engine import count_views, evaluate_view

router = APIRouter()


@router.get("", response_model=list[ViewOut])
def list_views(db: Session = Depends(get_db), active_only: bool = True):
    q = db.query(View)
    if active_only:
        q = q.filter(View.active.is_(True))
    return q.order_by(View.position).all()


@router.get("/counts/bulk")
def get_view_counts(db: Session = Depends(get_db), active_only: bool = True):
    q = db.query(View)
    if active_only:
        q = q.filter(View.active.is_(True))
    views = q.order_by(View.position).all()
    return count_views(db, views)


@router.get("/{view_id}", response_model=ViewOut)
def get_view(view_id: int, db: Session = Depends(get_db)):
    view = db.query(View).filter_by(id=view_id).one_or_none()
    if view is None:
        raise HTTPException(404, "view not found")
    return view


@router.get("/{view_id}/tickets", response_model=list[TicketOut])
def get_view_tickets(view_id: int, db: Session = Depends(get_db)):
    view = db.query(View).filter_by(id=view_id).one_or_none()
    if view is None:
        raise HTTPException(404, "view not found")
    return evaluate_view(db, view.conditions, view.execution)


DEFAULT_COLUMNS = [
    {"id": "ticket_id", "title": "ID"},
    {"id": "custom_status_id", "title": "Status do ticket"},
    {"id": "updated", "title": "Atualizado"},
    {"id": "subject", "title": "Assunto"},
    {"id": "requester", "title": "Solicitante"},
    {"id": "assignee", "title": "Atribuído"},
]


@router.post("", response_model=ViewOut, status_code=201)
def create_view(payload: ViewCreate, db: Session = Depends(get_db)):
    execution = payload.execution or {}
    execution.setdefault("columns", DEFAULT_COLUMNS)
    execution.setdefault("group_by", None)
    execution.setdefault("sort_by", "updated")
    execution.setdefault("sort_order", "desc")
    view = View(
        title=payload.title,
        active=payload.active,
        position=payload.position,
        conditions=payload.conditions,
        execution=execution,
        restriction=payload.restriction,
        zendesk_id=0,
    )
    db.add(view)
    db.flush()
    view.zendesk_id = 9_000_000_000_000 + view.id
    db.commit()
    db.refresh(view)
    return view


@router.patch("/{view_id}", response_model=ViewOut)
def update_view(view_id: int, payload: ViewUpdate, db: Session = Depends(get_db)):
    view = db.query(View).filter_by(id=view_id).one_or_none()
    if view is None:
        raise HTTPException(404, "view not found")
    for k, v in payload.model_dump(exclude_unset=True).items():
        setattr(view, k, v)
    db.commit()
    db.refresh(view)
    return view


@router.delete("/{view_id}", status_code=204)
def delete_view(view_id: int, db: Session = Depends(get_db)):
    view = db.query(View).filter_by(id=view_id).one_or_none()
    if view is None:
        raise HTTPException(404, "view not found")
    db.delete(view)
    db.commit()
