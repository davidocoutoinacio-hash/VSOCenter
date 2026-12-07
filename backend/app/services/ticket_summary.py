from __future__ import annotations

import re
from datetime import datetime

from sqlalchemy.orm import Session

from app.models import AuditLog, Brand, Comment, Group, Ticket, TicketSummary, User

_TAG_RE = re.compile(r"<[^>]+>")


def _strip_html(html: str | None) -> str:
    if not html:
        return ""
    return _TAG_RE.sub(" ", html).replace("&nbsp;", " ").strip()


def _macro_leaf(title: str) -> str:
    return title.split("::")[-1].strip() if "::" in title else title


def _build_summary_text(
    ticket: Ticket,
    assignee: User | None,
    group: Group | None,
    macro_titles: list[str],
    resolution_note: str,
    handle_time_hours: float | None,
) -> str:
    parts = [f"Ticket #{ticket.id}"]
    if group:
        parts.append(f'na fila "{group.name}"')
    parts.append(f"resolvido por {assignee.name if assignee else 'agente não identificado'}")
    if handle_time_hours is not None:
        parts.append(f"em {handle_time_hours:.1f}h")
    headline = " ".join(parts) + "."

    macro_line = ""
    if macro_titles:
        leaves = ", ".join(_macro_leaf(t) for t in macro_titles[:5])
        macro_line = f" {len(macro_titles)} macro(s) aplicada(s): {leaves}."

    note_line = f" Resolução: {resolution_note[:300]}" if resolution_note else " Sem nota pública de resolução registrada."

    return headline + macro_line + note_line


def summarize_resolved_ticket(db: Session, ticket: Ticket) -> TicketSummary:
    requester = db.query(User).filter_by(id=ticket.requester_id).one_or_none() if ticket.requester_id else None
    assignee = db.query(User).filter_by(id=ticket.assignee_id).one_or_none() if ticket.assignee_id else None
    group = db.query(Group).filter_by(id=ticket.group_id).one_or_none() if ticket.group_id else None
    brand = db.query(Brand).filter_by(id=ticket.brand_id).one_or_none() if ticket.brand_id else None

    macro_titles = [
        row.details["macro_title"]
        for row in db.query(AuditLog).filter_by(ticket_id=ticket.id, action="macro.applied").order_by(AuditLog.id).all()
        if row.details.get("macro_title")
    ]

    last_public_comment = (
        db.query(Comment)
        .filter_by(ticket_id=ticket.id, public=True)
        .order_by(Comment.created_at.desc())
        .first()
    )
    resolution_note = _strip_html(last_public_comment.body if last_public_comment else None)
    comment_count = db.query(Comment).filter_by(ticket_id=ticket.id).count()

    resolved_at = datetime.utcnow()
    handle_time_hours = (
        (resolved_at - ticket.created_at).total_seconds() / 3600 if ticket.created_at else None
    )

    summary = db.query(TicketSummary).filter_by(ticket_id=ticket.id).one_or_none()
    if summary is None:
        summary = TicketSummary(ticket_id=ticket.id)
        db.add(summary)

    summary.subject = ticket.subject
    summary.requester_name = requester.name if requester else None
    summary.assignee_name = assignee.name if assignee else None
    summary.group_name = group.name if group else None
    summary.brand_name = brand.name if brand else None
    summary.priority = ticket.priority
    summary.tags = ticket.tags or []
    summary.macro_titles = macro_titles
    summary.resolution_note = resolution_note[:2000] if resolution_note else None
    summary.comment_count = comment_count
    summary.ticket_created_at = ticket.created_at
    summary.resolved_at = resolved_at
    summary.handle_time_hours = handle_time_hours
    summary.resolution_summary = _build_summary_text(ticket, assignee, group, macro_titles, resolution_note, handle_time_hours)
    return summary


def maybe_summarize_resolution(db: Session, ticket: Ticket, status_before: str | None) -> None:
    if status_before == "solved" or ticket.status != "solved":
        return
    db.flush()
    summarize_resolved_ticket(db, ticket)
