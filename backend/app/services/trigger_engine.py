from __future__ import annotations

from sqlalchemy.orm import Session

from app.models import Comment, Ticket, Trigger, User
from app.services.macro_engine import apply_actions
from app.services.view_engine import Resolvers, TriggerContext, matches_view

_ROLE_TO_CONDITION_TOKEN = {"end-user": "end_user", "agent": "agent", "admin": "admin"}


def _actor_context(db: Session, actor: User | None, comment: Comment | None) -> TriggerContext | None:
    if actor is None:
        return None
    return TriggerContext(
        actor_role=_ROLE_TO_CONDITION_TOKEN.get(actor.role, actor.role),
        actor_zendesk_id=actor.zendesk_id,
        comment_body=comment.body if comment else None,
        comment_public=comment.public if comment else None,
    )


def run_triggers(
    db: Session, ticket: Ticket, update_type: str = "Create", actor: User | None = None, comment: Comment | None = None
) -> list[int]:
    fired: list[int] = []
    triggers = (
        db.query(Trigger)
        .filter(Trigger.active.is_(True))
        .order_by(Trigger.position.asc())
        .all()
    )
    resolvers = Resolvers.build(db)
    context = _actor_context(db, actor, comment)
    for trigger in triggers:
        conditions = trigger.conditions or {}
        conditions = _inject_update_type(conditions, update_type)
        if matches_view(ticket, conditions, resolvers, context):
            comment_body, comment_public = apply_actions(db, ticket, trigger.actions or [])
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
            fired.append(trigger.zendesk_id)
    db.flush()
    return fired


def _inject_update_type(conditions: dict, update_type: str) -> dict:
    def _strip_and_check(conds: list[dict]) -> tuple[list[dict], bool]:
        kept = []
        ok = True
        for c in conds:
            if c.get("field") == "update_type":
                if str(c.get("value")) != update_type:
                    ok = False
            else:
                kept.append(c)
        return kept, ok

    all_conds, all_ok = _strip_and_check(conditions.get("all", []) or [])
    if not all_ok:
        return {"all": [{"field": "__never__", "operator": "is", "value": "__never__"}], "any": []}
    return {"all": all_conds, "any": conditions.get("any", []) or []}
