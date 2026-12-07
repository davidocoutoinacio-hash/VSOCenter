from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session, joinedload

from app.db.session import get_db
from app.models import Comment, Ticket, User

router = APIRouter()


@router.get("/activity/recent")
def recent_activity(db: Session = Depends(get_db), limit: int = 10):
    comments = (
        db.query(Comment)
        .options(joinedload(Comment.ticket))
        .order_by(Comment.created_at.desc())
        .limit(limit)
        .all()
    )
    author_ids = {c.author_id for c in comments if c.author_id}
    authors = {u.id: u.name for u in db.query(User).filter(User.id.in_(author_ids)).all()} if author_ids else {}
    out = []
    for c in comments:
        ticket = c.ticket
        out.append(
            {
                "comment_id": c.id,
                "ticket_id": c.ticket_id,
                "ticket_subject": ticket.subject if ticket else None,
                "author_id": c.author_id,
                "author_name": authors.get(c.author_id, "Sistema"),
                "public": c.public,
                "created_at": c.created_at,
            }
        )
    return out


@router.get("/tickets/stats")
def ticket_stats(db: Session = Depends(get_db), agent_id: int | None = None, group_id: int | None = None):
    q = db.query(Ticket)
    mine = q.filter(Ticket.assignee_id == agent_id).count() if agent_id else 0
    open_in_group = (
        db.query(Ticket)
        .filter(Ticket.group_id == group_id, Ticket.status.in_(["new", "open"]))
        .count()
        if group_id
        else db.query(Ticket).filter(Ticket.status.in_(["new", "open"])).count()
    )
    solved_by_me = (
        db.query(Ticket)
        .filter(Ticket.assignee_id == agent_id, Ticket.status.in_(["solved", "closed"]))
        .count()
        if agent_id
        else 0
    )
    return {"mine_open": mine, "open_in_group": open_in_group, "solved_by_me": solved_by_me}
