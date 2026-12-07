from __future__ import annotations

from sqlalchemy.orm import Session

from app.models import AuditLog, Automation, Comment, Ticket
from app.services.macro_engine import apply_actions
from app.services.ticket_summary import maybe_summarize_resolution
from app.services.view_engine import Resolvers, matches_view


def run_automations(db: Session) -> dict:
    automations = (
        db.query(Automation)
        .filter(Automation.active.is_(True))
        .order_by(Automation.position.asc())
        .all()
    )
    tickets = db.query(Ticket).filter(Ticket.status != "closed").all()
    resolvers = Resolvers.build(db)

    applied = 0
    for ticket in tickets:
        status_before = ticket.status
        for automation in automations:
            if not matches_view(ticket, automation.conditions or {}, resolvers):
                continue
            comment_body, comment_public = apply_actions(db, ticket, automation.actions or [])
            if comment_body:
                db.add(
                    Comment(
                        ticket_id=ticket.id,
                        author_id=None,
                        body=comment_body,
                        html_body=comment_body,
                        public=comment_public,
                    )
                )
            db.add(
                AuditLog(
                    ticket_id=ticket.id,
                    action="automation.run",
                    details={"automation_id": automation.zendesk_id, "title": automation.title},
                )
            )
            applied += 1
        maybe_summarize_resolution(db, ticket, status_before)

    db.commit()
    return {
        "automations_evaluated": len(automations),
        "tickets_scanned": len(tickets),
        "actions_applied": applied,
    }
