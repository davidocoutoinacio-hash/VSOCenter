from __future__ import annotations

from collections import Counter
from datetime import datetime, timedelta

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.core.deps import require_role
from app.core.security import StaffRole
from app.db.session import get_db
from app.models import Ticket, TicketSummary, User
from app.schemas.schemas import (
    AnalyticsStatsOut,
    EscalatedCaseOut,
    StatusBreakdownOut,
    TicketSummaryOut,
    TicketsOpenedOut,
)
from app.services.escalation import ESCALATED_GROUP_IDS

router = APIRouter()

_SCOPE = Depends(
    require_role(StaffRole.supervisor, StaffRole.coordenador, StaffRole.gerente_operacao, StaffRole.analista)
)
_VALID_PERIODS = {"day", "week", "month", "year"}


@router.get("/resolved-summaries", response_model=list[TicketSummaryOut])
def resolved_summaries(
    limit: int = 50,
    offset: int = 0,
    db: Session = Depends(get_db),
    _user: User = _SCOPE,
):
    return (
        db.query(TicketSummary)
        .order_by(TicketSummary.resolved_at.desc())
        .offset(offset)
        .limit(min(limit, 200))
        .all()
    )


@router.get("/stats", response_model=AnalyticsStatsOut)
def stats(db: Session = Depends(get_db), _user: User = _SCOPE):
    now = datetime.utcnow()
    today_start = now.replace(hour=0, minute=0, second=0, microsecond=0)
    week_start = today_start - timedelta(days=today_start.weekday())

    all_summaries = db.query(TicketSummary).all()
    resolved_total = len(all_summaries)
    resolved_today = sum(1 for s in all_summaries if s.resolved_at >= today_start)
    resolved_this_week = sum(1 for s in all_summaries if s.resolved_at >= week_start)

    handle_times = [s.handle_time_hours for s in all_summaries if s.handle_time_hours is not None]
    avg_handle_time = sum(handle_times) / len(handle_times) if handle_times else None

    group_counts = Counter(s.group_name for s in all_summaries if s.group_name)
    top_groups = [{"name": name, "count": n} for name, n in group_counts.most_common(8)]

    macro_counts: Counter = Counter()
    for s in all_summaries:
        for title in s.macro_titles or []:
            leaf = title.split("::")[-1].strip() if "::" in title else title
            macro_counts[leaf] += 1
    top_macros = [{"name": name, "count": n} for name, n in macro_counts.most_common(8)]

    tag_counts: Counter = Counter()
    for s in all_summaries:
        for tag in s.tags or []:
            tag_counts[tag] += 1
    top_tags = [{"name": name, "count": n} for name, n in tag_counts.most_common(10)]

    since = today_start - timedelta(days=13)
    daily_rows = (
        db.query(func.date(TicketSummary.resolved_at), func.count())
        .filter(TicketSummary.resolved_at >= since)
        .group_by(func.date(TicketSummary.resolved_at))
        .all()
    )
    daily_map = {str(d): c for d, c in daily_rows}
    resolved_per_day = []
    for i in range(14):
        day = (since + timedelta(days=i)).date()
        resolved_per_day.append({"date": str(day), "count": daily_map.get(str(day), 0)})

    return AnalyticsStatsOut(
        resolved_total=resolved_total,
        resolved_today=resolved_today,
        resolved_this_week=resolved_this_week,
        avg_handle_time_hours=avg_handle_time,
        top_groups=top_groups,
        top_macros=top_macros,
        top_tags=top_tags,
        resolved_per_day=resolved_per_day,
    )


@router.get("/tickets-opened", response_model=TicketsOpenedOut)
def tickets_opened(
    period: str = "day",
    group_id: int | None = None,
    db: Session = Depends(get_db),
    _user: User = _SCOPE,
):
    if period not in _VALID_PERIODS:
        raise HTTPException(400, f"period inválido - use um de {sorted(_VALID_PERIODS)}")
    bucket = func.date_trunc(period, Ticket.created_at)
    q = db.query(bucket, func.count()).group_by(bucket)
    if group_id is not None:
        q = q.filter(Ticket.group_id == group_id)
    rows = q.order_by(bucket).all()
    series = [{"period": bucket.date().isoformat() if bucket else None, "count": count} for bucket, count in rows]
    return TicketsOpenedOut(period=period, series=series)


@router.get("/status-breakdown", response_model=StatusBreakdownOut)
def status_breakdown(
    group_id: int | None = None,
    db: Session = Depends(get_db),
    _user: User = _SCOPE,
):
    q = db.query(Ticket.status, func.count()).group_by(Ticket.status)
    if group_id is not None:
        q = q.filter(Ticket.group_id == group_id)
    rows = q.all()
    return StatusBreakdownOut(breakdown=[{"status": status, "count": count} for status, count in rows])


@router.get("/escalated-cases", response_model=list[EscalatedCaseOut])
def escalated_cases(
    limit: int = 100,
    offset: int = 0,
    db: Session = Depends(get_db),
    _user: User = _SCOPE,
):
    return (
        db.query(Ticket)
        .filter(Ticket.group_id.in_(ESCALATED_GROUP_IDS))
        .order_by(Ticket.updated_at.desc())
        .offset(offset)
        .limit(min(limit, 200))
        .all()
    )
