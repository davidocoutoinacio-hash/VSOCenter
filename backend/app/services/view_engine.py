from __future__ import annotations

from dataclasses import dataclass, field as dc_field
from datetime import datetime, timedelta
from typing import Any

from sqlalchemy.orm import Session

from app.models import Brand, Group, Organization, Schedule, Ticket, TicketForm, User
from app.services.field_map import FIELD_MAP

_REVERSE_FIELD_MAP = {v: k for k, v in FIELD_MAP.items()}


@dataclass
class TriggerContext:

    actor_role: str | None = None
    actor_zendesk_id: int | None = None
    comment_body: str | None = None
    comment_public: bool | None = None

_STATUS_HOURS_FIELDS = {"NEW", "OPEN", "PENDING", "HOLD", "SOLVED", "CLOSED"}
_HOURS_OPERATORS = {
    "greater_than_hours",
    "greater_than_business_hours",
    "less_than_hours",
    "less_than_business_hours",
    "greater_than",
    "greater_than_or_equal",
    "less_than",
    "less_than_or_equal",
}

_DEFAULT_DAY_WINDOWS: dict[int, list[tuple[float, float]]] = {
    d: [(8.0, 18.0)] for d in range(5)
}

_DAY_NAME_TO_WEEKDAY = {
    "monday": 0,
    "tuesday": 1,
    "wednesday": 2,
    "thursday": 3,
    "friday": 4,
    "saturday": 5,
    "sunday": 6,
}


def _intervals_to_day_windows(intervals: list) -> dict[int, list[tuple[float, float]]]:
    windows: dict[int, list[tuple[float, float]]] = {}
    for iv in intervals or []:
        weekday = _DAY_NAME_TO_WEEKDAY.get(str(iv.get("day", "")).lower())
        if weekday is None:
            continue
        start_h = float(iv.get("start_time", 0)) / 60
        end_h = float(iv.get("end_time", 0)) / 60
        windows.setdefault(weekday, []).append((start_h, end_h))
    return windows or _DEFAULT_DAY_WINDOWS


def _business_hours_elapsed(
    start: datetime, end: datetime, day_windows: dict[int, list[tuple[float, float]]] | None = None
) -> float:
    if end <= start:
        return 0.0
    windows = day_windows or _DEFAULT_DAY_WINDOWS
    total = timedelta()
    cursor = start.replace(hour=0, minute=0, second=0, microsecond=0)
    while cursor.date() <= end.date():
        for start_h, end_h in windows.get(cursor.weekday(), []):
            day_start = cursor + timedelta(hours=start_h)
            day_end = cursor + timedelta(hours=end_h)
            window_start = max(day_start, start)
            window_end = min(day_end, end)
            if window_end > window_start:
                total += window_end - window_start
        cursor += timedelta(days=1)
    return total.total_seconds() / 3600

_RELATIONAL_FIELDS = {
    "group_id": Group,
    "brand_id": Brand,
    "assignee_id": User,
    "requester_id": User,
    "submitter_id": User,
    "organization_id": Organization,
    "ticket_form_id": TicketForm,
}


@dataclass
class Resolvers:

    maps: dict[str, dict[int, int]] = dc_field(default_factory=dict)
    day_windows: dict[int, list[tuple[float, float]]] = dc_field(default_factory=lambda: _DEFAULT_DAY_WINDOWS)

    @classmethod
    def build(cls, db: Session) -> "Resolvers":
        maps: dict[str, dict[int, int]] = {}
        for fname, model in _RELATIONAL_FIELDS.items():
            if model not in (Group, Brand, User, Organization, TicketForm):
                continue
            key = model.__tablename__
            if key in maps:
                continue
            rows = db.query(model.id, model.zendesk_id).all()
            maps[key] = {r[0]: r[1] for r in rows}

        default_schedule = db.query(Schedule).filter_by(is_default=True).first()
        day_windows = (
            _intervals_to_day_windows(default_schedule.intervals) if default_schedule else _DEFAULT_DAY_WINDOWS
        )
        return cls(maps=maps, day_windows=day_windows)

    def to_zendesk(self, field: str, local_id) -> Any:
        model = _RELATIONAL_FIELDS.get(field)
        if model is None or local_id is None:
            return local_id
        return self.maps.get(model.__tablename__, {}).get(local_id)


def _ticket_custom_value(ticket: Ticket, zendesk_field_id: int) -> Any:
    for fv in ticket.field_values:
        tf = fv.ticket_field
        if tf is not None and tf.zendesk_id == zendesk_field_id:
            return fv.value
    return None


def _resolve_custom_field_id(field: str) -> int | None:
    if field.startswith("custom_fields_"):
        try:
            return int(field.split("_")[-1])
        except ValueError:
            return None
    return None


def _get_ticket_value(ticket: Ticket, field: str, resolvers: Resolvers | None) -> Any:
    if field in _RELATIONAL_FIELDS:
        local_val = {
            "group_id": ticket.group_id,
            "brand_id": ticket.brand_id,
            "assignee_id": ticket.assignee_id,
            "requester_id": ticket.requester_id,
            "submitter_id": ticket.requester_id,
            "organization_id": ticket.organization_id,
            "ticket_form_id": ticket.ticket_form_id,
        }[field]
        if resolvers is not None:
            return resolvers.to_zendesk(field, local_val)
        return local_val

    builtin = {
        "status": ticket.status,
        "priority": ticket.priority,
        "subject": ticket.subject,
        "description": ticket.description,
        "tags": ticket.tags,
        "current_tags": ticket.tags,
        "via_id": ticket.via_id,
        "current_via_id": ticket.via_id,
    }
    if field in builtin:
        return builtin[field]

    zid = _resolve_custom_field_id(field)
    if zid is not None:
        return _ticket_custom_value(ticket, zid)
    return None


def _coerce_number(v):
    try:
        return float(v)
    except (TypeError, ValueError):
        return None


_ROLE_TOKENS = {"end_user", "agent", "admin"}


def _eval_role_condition(context: "TriggerContext | None", operator: str, expected) -> bool:
    if context is None or context.actor_role is None:
        return False
    expected_str = str(expected)
    if expected_str in _ROLE_TOKENS:
        actual, exp = context.actor_role, expected_str
    else:
        actual, exp = context.actor_zendesk_id, _coerce_number(expected)
        if actual is None or exp is None:
            return False
        actual, exp = float(actual), exp
    if operator == "is_not":
        return actual != exp
    return actual == exp


def _eval_comment_text_condition(context: "TriggerContext | None", operator: str, expected) -> bool:
    if context is None or context.comment_body is None:
        return False
    present = str(expected).lower() in context.comment_body.lower()
    return not present if operator in ("is_not", "not_includes") else present


def _eval_comment_public_condition(context: "TriggerContext | None", operator: str, expected) -> bool:
    if context is None or context.comment_public is None:
        return False
    expected_str = str(expected).lower()
    if expected_str == "not_relevant":
        return True
    expected_bool = expected_str in ("true", "requester_can_see_comment")
    actual = context.comment_public
    return actual != expected_bool if operator == "is_not" else actual == expected_bool


def _eval_condition(
    ticket: Ticket, cond: dict, resolvers: Resolvers | None, context: "TriggerContext | None" = None
) -> bool:
    field = cond.get("field", "")
    operator = cond.get("operator", "is")
    expected = cond.get("value")

    if field in ("role", "requester_role"):
        return _eval_role_condition(context, operator, expected)
    if field in ("comment_includes_word", "comment_includes_phrase"):
        return _eval_comment_text_condition(context, operator, expected)
    if field == "comment_is_public":
        return _eval_comment_public_condition(context, operator, expected)

    if field.upper() in _STATUS_HOURS_FIELDS and operator in _HOURS_OPERATORS:
        since = ticket.status_updated_at or ticket.created_at
        if since is None:
            return False
        now = datetime.utcnow()
        elapsed = (
            _business_hours_elapsed(since, now, resolvers.day_windows if resolvers else None)
            if "business_hours" in operator
            else (now - since).total_seconds() / 3600
        )
        e = _coerce_number(expected)
        if e is None:
            return False
        is_less = operator.startswith("less_than")
        is_or_equal = operator.endswith("or_equal")
        if is_less:
            return elapsed <= e if is_or_equal else elapsed < e
        return elapsed >= e if is_or_equal else elapsed > e

    actual = _get_ticket_value(ticket, field, resolvers)

    if operator == "present":
        if isinstance(actual, (list, str)):
            return len(actual) > 0
        return actual is not None
    if operator == "not_present":
        if isinstance(actual, (list, str)):
            return len(actual) == 0
        return actual is None
    if operator == "is":
        if isinstance(actual, list):
            return expected in actual
        if actual is None:
            return expected in (None, "")
        return str(actual) == str(expected)
    if operator == "is_not":
        if isinstance(actual, list):
            return expected not in actual
        if actual is None:
            return expected not in (None, "")
        return str(actual) != str(expected)
    if operator in ("includes", "value_in_list"):
        if isinstance(actual, list):
            return expected in actual
        return expected == actual
    if operator == "not_includes":
        if isinstance(actual, list):
            return expected not in actual
        return expected != actual
    if operator in ("greater_than", "greater_than_or_equal"):
        a, e = _coerce_number(actual), _coerce_number(expected)
        if a is None or e is None:
            return False
        return a >= e if operator == "greater_than_or_equal" else a > e
    if operator in ("less_than", "less_than_or_equal"):
        a, e = _coerce_number(actual), _coerce_number(expected)
        if a is None or e is None:
            return False
        return a <= e if operator == "less_than_or_equal" else a < e
    if operator in (
        "greater_than_business_hours",
        "less_than_business_hours",
        "less_than_hours",
        "greater_than_hours",
    ):
        return False

    return False


def matches_view(
    ticket: Ticket, conditions: dict, resolvers: Resolvers | None = None, context: "TriggerContext | None" = None
) -> bool:
    all_conds = conditions.get("all", []) or []
    any_conds = conditions.get("any", []) or []

    if not all(_eval_condition(ticket, c, resolvers, context) for c in all_conds):
        return False
    if any_conds and not any(_eval_condition(ticket, c, resolvers, context) for c in any_conds):
        return False
    return True


def count_views(db: Session, views: list) -> dict[int, int]:
    resolvers = Resolvers.build(db)
    tickets = db.query(Ticket).all()
    counts: dict[int, int] = {}
    for view in views:
        counts[view.id] = sum(1 for t in tickets if matches_view(t, view.conditions or {}, resolvers))
    return counts


def evaluate_view(db: Session, view_conditions: dict, execution: dict | None = None) -> list[Ticket]:
    resolvers = Resolvers.build(db)
    tickets = db.query(Ticket).all()
    matched = [t for t in tickets if matches_view(t, view_conditions, resolvers)]

    execution = execution or {}
    sort_by = execution.get("sort_by")
    sort_order = (execution.get("sort_order") or "asc").lower()

    def sort_key(t: Ticket):
        if sort_by == "updated":
            return t.updated_at or datetime.min.replace(tzinfo=None)
        if sort_by == "created":
            return t.created_at or datetime.min.replace(tzinfo=None)
        if sort_by == "priority":
            order = {"urgent": 0, "high": 1, "normal": 2, "low": 3}
            return order.get(t.priority, 4)
        return t.id

    if sort_by:
        matched.sort(key=sort_key, reverse=(sort_order == "desc"))

    return matched
