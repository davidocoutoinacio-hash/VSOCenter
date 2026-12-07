from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session, joinedload

from app.db.session import get_db
from app.models import Attachment, AuditLog, Brand, Comment, Group, Ticket, TicketField, TicketFieldValue, TicketForm, User
from app.schemas.schemas import (
    CommentCreate,
    CommentOut,
    TicketCreate,
    TicketDetailOut,
    TicketOut,
    TicketUpdate,
)
from app.services.escalation import EscalationLockedError, assert_not_locked
from app.services.macro_engine import set_group, set_status
from app.services.ticket_summary import maybe_summarize_resolution
from app.services.trigger_engine import run_triggers

router = APIRouter()


def _apply_field_values(db: Session, ticket: Ticket, field_values) -> None:
    for fv_in in field_values or []:
        field = db.query(TicketField).filter_by(id=fv_in.ticket_field_id).one_or_none()
        if field is None:
            continue
        fv = (
            db.query(TicketFieldValue)
            .filter_by(ticket_id=ticket.id, ticket_field_id=field.id)
            .one_or_none()
        )
        if fv is None:
            fv = TicketFieldValue(ticket_id=ticket.id, ticket_field_id=field.id)
            db.add(fv)
        fv.value = fv_in.value


@router.get("", response_model=list[TicketOut])
def list_tickets(db: Session = Depends(get_db), limit: int = 100, offset: int = 0):
    return db.query(Ticket).order_by(Ticket.id.desc()).offset(offset).limit(limit).all()


@router.get("/{ticket_id}", response_model=TicketDetailOut)
def get_ticket(ticket_id: int, db: Session = Depends(get_db)):
    ticket = (
        db.query(Ticket)
        .options(joinedload(Ticket.field_values), joinedload(Ticket.comments))
        .filter_by(id=ticket_id)
        .one_or_none()
    )
    if ticket is None:
        raise HTTPException(404, "ticket not found")
    return ticket


@router.post("", response_model=TicketDetailOut, status_code=201)
def create_ticket(payload: TicketCreate, db: Session = Depends(get_db)):
    ticket = Ticket(
        subject=payload.subject,
        description=payload.description,
        status=payload.status,
        priority=payload.priority,
        ticket_form_id=payload.ticket_form_id,
        brand_id=payload.brand_id,
        group_id=payload.group_id,
        assignee_id=payload.assignee_id,
        requester_id=payload.requester_id,
        organization_id=payload.organization_id,
        tags=payload.tags,
    )
    db.add(ticket)
    db.flush()
    _apply_field_values(db, ticket, payload.field_values)
    db.flush()

    requester = db.query(User).filter_by(id=ticket.requester_id).one_or_none() if ticket.requester_id else None
    fired = run_triggers(db, ticket, update_type="Create", actor=requester)
    db.add(AuditLog(ticket_id=ticket.id, action="ticket.create", details={"triggers_fired": fired}))
    maybe_summarize_resolution(db, ticket, payload.status)
    db.commit()
    db.refresh(ticket)
    return ticket


_UPDATE_FIELD_LABEL = {
    "subject": "Assunto",
    "description": "Descrição",
    "priority": "Prioridade",
    "brand_id": "Marca",
    "group_id": "Fila",
    "assignee_id": "Atribuído",
    "requester_id": "Solicitante",
    "ticket_form_id": "Formulário",
    "tags": "Tags",
}
_UPDATE_FIELD_MODEL = {"brand_id": Brand, "group_id": Group, "assignee_id": User, "requester_id": User, "ticket_form_id": TicketForm}


def _describe_update(db: Session, data: dict, new_status: str | None, field_values) -> list[dict]:
    changes = []
    if new_status is not None:
        changes.append({"label": "Status", "value": _STATUS_LABEL.get(new_status, new_status)})
    for k, v in data.items():
        label = _UPDATE_FIELD_LABEL.get(k)
        if label is None:
            continue
        model = _UPDATE_FIELD_MODEL.get(k)
        if model is not None and v is not None:
            row = db.query(model).filter_by(id=v).one_or_none()
            v = getattr(row, "name", None) or getattr(row, "display_name", None) or v if row else v
        changes.append({"label": label, "value": v})
    for fv in field_values or []:
        field = db.query(TicketField).filter_by(id=fv.ticket_field_id).one_or_none()
        changes.append({"label": field.title if field else f"campo {fv.ticket_field_id}", "value": fv.value})
    return changes


@router.patch("/{ticket_id}", response_model=TicketDetailOut)
def update_ticket(ticket_id: int, payload: TicketUpdate, db: Session = Depends(get_db)):
    ticket = db.query(Ticket).filter_by(id=ticket_id).one_or_none()
    if ticket is None:
        raise HTTPException(404, "ticket not found")

    agent = db.query(User).filter_by(id=payload.agent_id).one_or_none() if payload.agent_id else None
    try:
        assert_not_locked(db, ticket, agent)
    except EscalationLockedError as e:
        raise HTTPException(403, str(e))

    status_before, group_before = ticket.status, ticket.group_id
    data = payload.model_dump(exclude_unset=True, exclude={"field_values", "agent_id"})
    new_status = data.pop("status", None)
    changes = _describe_update(db, data, new_status, payload.field_values)
    group_id_provided = "group_id" in data
    new_group_id = data.pop("group_id", None)
    for k, v in data.items():
        setattr(ticket, k, v)
    if group_id_provided:
        set_group(ticket, new_group_id)
    if new_status is not None:
        set_status(ticket, new_status)
    if payload.field_values is not None:
        _apply_field_values(db, ticket, payload.field_values)

    db.flush()
    fired = run_triggers(db, ticket, update_type="Change")
    db.add(
        AuditLog(
            ticket_id=ticket.id,
            action="ticket.update",
            details={
                "triggers_fired": fired,
                "status_before": status_before,
                "status_after": ticket.status,
                "group_before_id": group_before,
                "group_after_id": ticket.group_id,
                "changes": changes,
            },
        )
    )
    maybe_summarize_resolution(db, ticket, status_before)
    db.commit()
    db.refresh(ticket)
    return ticket


@router.post("/{ticket_id}/comments", response_model=CommentOut, status_code=201)
def add_comment(ticket_id: int, payload: CommentCreate, db: Session = Depends(get_db)):
    ticket = db.query(Ticket).filter_by(id=ticket_id).one_or_none()
    if ticket is None:
        raise HTTPException(404, "ticket not found")
    status_before = ticket.status
    comment = Comment(
        ticket_id=ticket.id,
        author_id=payload.author_id,
        body=payload.body,
        html_body=payload.body,
        public=payload.public,
    )
    db.add(comment)
    db.flush()

    if payload.attachment_ids:
        (
            db.query(Attachment)
            .filter(Attachment.id.in_(payload.attachment_ids), Attachment.ticket_id == ticket.id)
            .update({Attachment.comment_id: comment.id}, synchronize_session=False)
        )

    reopened = False
    if (
        payload.public
        and ticket.requester_id is not None
        and payload.author_id == ticket.requester_id
        and ticket.status == "pending"
    ):
        set_status(ticket, "open")
        reopened = True

    db.flush()

    if reopened:
        db.add(
            AuditLog(
                ticket_id=ticket.id,
                action="ticket.auto_reopen",
                details={"reason": "requester_replied_while_pending"},
            )
        )

    author = db.query(User).filter_by(id=payload.author_id).one_or_none() if payload.author_id else None
    fired = run_triggers(db, ticket, update_type="Change", actor=author, comment=comment)
    db.add(AuditLog(ticket_id=ticket.id, action="ticket.comment_added", details={"triggers_fired": fired}))

    maybe_summarize_resolution(db, ticket, status_before)
    db.commit()
    db.refresh(comment)
    return comment


_STATUS_LABEL = {
    "new": "Novo",
    "open": "Aberto",
    "pending": "Pendente",
    "hold": "Em espera",
    "solved": "Resolvido",
    "closed": "Fechado",
}

_TIMELINE_ACTIONS = {"ticket.create", "ticket.update", "macro.applied", "ticket.auto_reopen"}


@router.get("/{ticket_id}/timeline")
def ticket_timeline(ticket_id: int, db: Session = Depends(get_db)):
    ticket = db.query(Ticket).filter_by(id=ticket_id).one_or_none()
    if ticket is None:
        raise HTTPException(404, "ticket not found")
    logs = (
        db.query(AuditLog)
        .filter_by(ticket_id=ticket_id)
        .order_by(AuditLog.created_at.asc(), AuditLog.id.asc())
        .all()
    )
    logs = [l for l in logs if l.action in _TIMELINE_ACTIONS]

    actor_ids = {l.actor_id for l in logs if l.actor_id}
    actors = {u.id: u.name for u in db.query(User).filter(User.id.in_(actor_ids)).all()} if actor_ids else {}
    group_ids = {v for l in logs for v in (l.details.get("group_before_id"), l.details.get("group_after_id")) if v}
    groups = {g.id: g.name for g in db.query(Group).filter(Group.id.in_(group_ids)).all()} if group_ids else {}

    events = []
    for l in logs:
        d = l.details or {}
        status_change = None
        if d.get("status_before") and d.get("status_after") and d["status_before"] != d["status_after"]:
            status_change = {
                "from": d["status_before"],
                "from_label": _STATUS_LABEL.get(d["status_before"], d["status_before"]),
                "to": d["status_after"],
                "to_label": _STATUS_LABEL.get(d["status_after"], d["status_after"]),
            }
        group_change = None
        if d.get("group_before_id") != d.get("group_after_id"):
            group_change = {
                "from": groups.get(d.get("group_before_id")),
                "to": groups.get(d.get("group_after_id")),
            }
        events.append(
            {
                "id": l.id,
                "action": l.action,
                "actor_id": l.actor_id,
                "actor_name": actors.get(l.actor_id) if l.actor_id else "Sistema",
                "macro_title": d.get("macro_title"),
                "status_change": status_change,
                "group_change": group_change,
                "changes": d.get("changes", []),
                "created_at": l.created_at,
            }
        )
    return events
