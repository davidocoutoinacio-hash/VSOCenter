from __future__ import annotations

from datetime import datetime

from sqlalchemy.orm import Session

from app.core.security import StaffRole
from app.models import Brand, Comment, Group, Macro, Ticket, TicketField, TicketFieldValue, TicketForm, User, UserMacroGrant


class MacroRestrictedError(Exception):
    pass


def _resolve_local_id(db: Session, model, zendesk_id_value) -> int | None:
    if zendesk_id_value in (None, ""):
        return None
    try:
        zid = int(zendesk_id_value)
    except (TypeError, ValueError):
        return None
    row = db.query(model).filter_by(zendesk_id=zid).one_or_none()
    return row.id if row else None


def agent_can_use_macro(
    db: Session, macro: Macro, agent: User | None, extra_group_zendesk_ids: set[int] | None = None
) -> bool:
    restriction = macro.restriction
    if not restriction:
        return True
    if agent is None:
        return False
    if agent.staff_role == StaffRole.admin.value:
        return True
    if restriction.get("type") == "Group":
        ids = restriction.get("ids") or ([restriction["id"]] if restriction.get("id") else [])
        candidate_ids = {agent.default_group_id} | (extra_group_zendesk_ids or set())
        if candidate_ids & set(ids):
            return True
        return db.query(UserMacroGrant).filter_by(user_id=agent.id, macro_id=macro.id).first() is not None
    return True


def _set_custom_field(db: Session, ticket: Ticket, zendesk_field_id: int, value) -> None:
    field = db.query(TicketField).filter_by(zendesk_id=zendesk_field_id).one_or_none()
    if field is None:
        return
    fv = (
        db.query(TicketFieldValue)
        .filter_by(ticket_id=ticket.id, ticket_field_id=field.id)
        .one_or_none()
    )
    if fv is None:
        fv = TicketFieldValue(ticket_id=ticket.id, ticket_field_id=field.id)
        db.add(fv)
    fv.value = value


def set_status(ticket: Ticket, value: str | None) -> None:
    if not value or value == "new" or ticket.status == value:
        return
    ticket.status = value
    ticket.status_updated_at = datetime.utcnow()


def set_group(ticket: Ticket, group_id: int | None) -> None:
    if group_id == ticket.group_id:
        return
    ticket.group_id = group_id
    ticket.routed_at = datetime.utcnow()


def _truthy(value) -> bool:
    return value is True or str(value).lower() == "true"


def apply_actions(db: Session, ticket: Ticket, actions: list[dict]) -> tuple[str | None, bool]:
    comment_body: str | None = None
    comment_public = True

    for action in actions or []:
        field = action.get("field", "")
        value = action.get("value")

        if field == "comment_value_html":
            comment_body = value
        elif field == "comment_mode_is_public":
            comment_public = _truthy(value)
        elif field == "status":
            set_status(ticket, value)
        elif field == "priority":
            ticket.priority = value
        elif field == "group_id":
            set_group(ticket, _resolve_local_id(db, Group, value))
        elif field == "assignee_id":
            ticket.assignee_id = _resolve_local_id(db, User, value)
        elif field == "brand_id":
            ticket.brand_id = _resolve_local_id(db, Brand, value)
        elif field == "ticket_form_id":
            ticket.ticket_form_id = _resolve_local_id(db, TicketForm, value)
        elif field in ("current_tags", "set_tags"):
            tags = value if isinstance(value, list) else str(value).split()
            existing = set(ticket.tags or [])
            ticket.tags = sorted(existing.union(tags))
        elif field == "remove_tags":
            tags = value if isinstance(value, list) else str(value).split()
            existing = set(ticket.tags or [])
            ticket.tags = sorted(existing.difference(tags))
        elif field.startswith("custom_fields_"):
            zid = int(field.split("_")[-1])
            _set_custom_field(db, ticket, zid, value)

    return comment_body, comment_public


def ticket_group_zendesk_id(db: Session, ticket: Ticket) -> int | None:
    if ticket.group_id is None:
        return None
    group = db.query(Group).filter_by(id=ticket.group_id).one_or_none()
    return group.zendesk_id if group else None


def apply_macro(
    db: Session,
    ticket: Ticket,
    macro: Macro,
    agent: User | None = None,
    post_comment: bool = True,
    extra_group_ids: set[int] | None = None,
) -> Ticket:
    if extra_group_ids is None:
        zid = ticket_group_zendesk_id(db, ticket)
        extra_group_ids = {zid} if zid is not None else set()
    if not agent_can_use_macro(db, macro, agent, extra_group_ids):
        raise MacroRestrictedError(f"Agent not permitted to use macro {macro.id}")

    comment_body, comment_public = apply_actions(db, ticket, macro.actions or [])

    if comment_body and post_comment:
        db.add(
            Comment(
                ticket_id=ticket.id,
                author_id=agent.id if agent else None,
                body=comment_body,
                html_body=comment_body,
                public=comment_public,
            )
        )

    db.flush()
    return ticket
