from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.core.deps import require_role
from app.core.security import StaffRole
from app.db.session import get_db
from app.models import Macro, Team, TeamMembership, TeamSupervisor, Ticket, User, UserMacroGrant
from app.schemas.schemas import StaffUserOut, TicketOut, UserMacroGrantCreate, UserMacroGrantOut

router = APIRouter()


def _team_ids_supervised_by(db: Session, supervisor_id: int) -> list[int]:
    return [row.team_id for row in db.query(TeamSupervisor).filter_by(user_id=supervisor_id).all()]


def _atendentes_in_teams(db: Session, team_ids: list[int]) -> list[User]:
    if not team_ids:
        return []
    member_ids = {
        row.user_id for row in db.query(TeamMembership).filter(TeamMembership.team_id.in_(team_ids)).all()
    }
    if not member_ids:
        return []
    return db.query(User).filter(User.id.in_(member_ids), User.active.is_(True)).order_by(User.name).all()


def _direct_reports(db: Session, user: User) -> list[User]:
    if user.staff_role == StaffRole.supervisor.value:
        return _atendentes_in_teams(db, _team_ids_supervised_by(db, user.id))
    return db.query(User).filter_by(reports_to_id=user.id, active=True).order_by(User.name).all()


def _assert_atendente_in_supervisor_scope(db: Session, supervisor: User, atendente_id: int) -> None:
    team_ids = _team_ids_supervised_by(db, supervisor.id)
    in_scope = (
        db.query(TeamMembership)
        .filter(TeamMembership.team_id.in_(team_ids), TeamMembership.user_id == atendente_id)
        .first()
        is not None
    )
    if not in_scope:
        raise HTTPException(403, "Este atendente não está em nenhum time que você supervisiona")


@router.get("/members", response_model=list[StaffUserOut])
def team_members(
    user: User = Depends(require_role(StaffRole.supervisor, StaffRole.coordenador)),
    db: Session = Depends(get_db),
):
    return _direct_reports(db, user)


@router.get("/tickets", response_model=list[TicketOut])
def team_tickets(
    user: User = Depends(require_role(StaffRole.supervisor, StaffRole.coordenador)),
    db: Session = Depends(get_db),
):
    if user.staff_role == StaffRole.supervisor.value:
        atendente_ids = [u.id for u in _direct_reports(db, user)]
    elif user.staff_role == StaffRole.coordenador.value:
        supervisor_ids = [u.id for u in _direct_reports(db, user)]
        team_ids = [tid for sid in supervisor_ids for tid in _team_ids_supervised_by(db, sid)]
        atendente_ids = [u.id for u in _atendentes_in_teams(db, team_ids)]
    else:
        atendente_ids = []

    if not atendente_ids:
        return []
    return (
        db.query(Ticket)
        .filter(Ticket.assignee_id.in_(atendente_ids))
        .order_by(Ticket.updated_at.desc())
        .limit(200)
        .all()
    )


@router.get("/macro-grants", response_model=list[UserMacroGrantOut])
def list_macro_grants(
    user_id: int,
    supervisor: User = Depends(require_role(StaffRole.supervisor)),
    db: Session = Depends(get_db),
):
    _assert_atendente_in_supervisor_scope(db, supervisor, user_id)
    return db.query(UserMacroGrant).filter_by(user_id=user_id).all()


@router.post("/macro-grants", response_model=UserMacroGrantOut, status_code=201)
def create_macro_grant(
    payload: UserMacroGrantCreate,
    supervisor: User = Depends(require_role(StaffRole.supervisor)),
    db: Session = Depends(get_db),
):
    _assert_atendente_in_supervisor_scope(db, supervisor, payload.user_id)
    macro = db.query(Macro).filter_by(id=payload.macro_id).one_or_none()
    if macro is None:
        raise HTTPException(404, "macro not found")
    existing = db.query(UserMacroGrant).filter_by(user_id=payload.user_id, macro_id=payload.macro_id).one_or_none()
    if existing:
        return existing
    grant = UserMacroGrant(user_id=payload.user_id, macro_id=payload.macro_id, granted_by_id=supervisor.id)
    db.add(grant)
    db.commit()
    db.refresh(grant)
    return grant


@router.delete("/macro-grants/{grant_id}", status_code=204)
def delete_macro_grant(
    grant_id: int,
    supervisor: User = Depends(require_role(StaffRole.supervisor)),
    db: Session = Depends(get_db),
):
    grant = db.query(UserMacroGrant).filter_by(id=grant_id).one_or_none()
    if grant is None:
        raise HTTPException(404, "grant not found")
    _assert_atendente_in_supervisor_scope(db, supervisor, grant.user_id)
    db.delete(grant)
    db.commit()
