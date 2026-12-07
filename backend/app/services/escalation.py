from __future__ import annotations

import os

from sqlalchemy.orm import Session

from app.models import Team, TeamMembership, Ticket, User


class EscalationLockedError(Exception):

    pass


ESCALATED_GROUP_IDS: set[int] = {int(i) for i in os.getenv("ESCALATED_GROUP_IDS", "").split(",") if i.strip()}
RESTRICTED_TEAM_MARKER = os.getenv("RESTRICTED_TEAM_MARKER", "").strip()


def ticket_is_escalated(ticket: Ticket) -> bool:
    return ticket.group_id in ESCALATED_GROUP_IDS


def agent_is_restricted(db: Session, agent: User | None) -> bool:
    if agent is None or not RESTRICTED_TEAM_MARKER:
        return False
    team_ids = [m.team_id for m in db.query(TeamMembership).filter_by(user_id=agent.id).all()]
    if not team_ids:
        return False
    return (
        db.query(Team)
        .filter(Team.id.in_(team_ids), Team.name.ilike(f"%{RESTRICTED_TEAM_MARKER}%"))
        .first()
        is not None
    )


def assert_not_locked(db: Session, ticket: Ticket, agent: User | None) -> None:
    if ticket_is_escalated(ticket) and agent_is_restricted(db, agent):
        raise EscalationLockedError(
            "Este ticket está com um setor especialista e não pode ser editado pelo seu time."
        )
