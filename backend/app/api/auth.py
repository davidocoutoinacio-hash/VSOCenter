from __future__ import annotations

import os
import uuid
from datetime import datetime, timedelta

from fastapi import APIRouter, Depends, HTTPException, UploadFile
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session

from app.core.deps import get_current_user, require_role
from app.core.security import (
    StaffRole,
    create_access_token,
    generate_reset_token,
    hash_password,
    verify_password,
)
from app.db.session import get_db
from app.models import PasswordResetToken, Team, TeamMembership, TeamSupervisor, User
from app.schemas.schemas import (
    ChangePasswordRequest,
    CreateStaffRequest,
    ForgotPasswordRequest,
    LoginRequest,
    LoginResponse,
    RegisterRequest,
    ResetPasswordRequest,
    StaffUserOut,
)
from app.services.email_sender import get_email_sender, reset_password_email_html

router = APIRouter()

FRONTEND_URL = os.environ.get("FRONTEND_URL", "http://localhost:3000")
AVATAR_UPLOAD_ROOT = os.environ.get(
    "AVATAR_UPLOAD_ROOT", os.path.join(os.path.dirname(__file__), "..", "..", "uploads", "avatars")
)
MAX_AVATAR_BYTES = 2 * 1024 * 1024


def _find_or_create_staff(
    db: Session, name: str, email: str, password: str, staff_role: str, reports_to_id: int | None
) -> User:
    existing = db.query(User).filter_by(email=email).one_or_none()
    if existing is not None:
        if existing.password_hash:
            raise HTTPException(409, "e-mail já cadastrado")
        existing.staff_role = staff_role
        existing.reports_to_id = reports_to_id
        existing.password_hash = hash_password(password)
        existing.name = name or existing.name
        return existing
    user = User(
        name=name,
        email=email,
        role="agent",
        staff_role=staff_role,
        reports_to_id=reports_to_id,
        password_hash=hash_password(password),
        zendesk_id=0,
    )
    db.add(user)
    db.flush()
    user.zendesk_id = 9_000_000_000_000 + user.id
    return user


def _ensure_team_for_supervisor(db: Session, supervisor: User) -> Team:
    link = db.query(TeamSupervisor).filter_by(user_id=supervisor.id).first()
    if link is not None:
        return db.query(Team).filter_by(id=link.team_id).one()
    team = Team(name=f"Time de {supervisor.name}")
    db.add(team)
    db.flush()
    db.add(TeamSupervisor(team_id=team.id, user_id=supervisor.id))
    return team


def _ensure_team_membership(db: Session, atendente: User, team: Team) -> None:
    existing = db.query(TeamMembership).filter_by(user_id=atendente.id).one_or_none()
    if existing is None:
        db.add(TeamMembership(team_id=team.id, user_id=atendente.id))
    elif existing.team_id != team.id:
        existing.team_id = team.id


@router.post("/login", response_model=LoginResponse)
def login(payload: LoginRequest, db: Session = Depends(get_db)):
    user = db.query(User).filter_by(email=payload.email).one_or_none()
    if user is None or not user.password_hash or not user.staff_role:
        raise HTTPException(401, "e-mail ou senha inválidos")
    if not verify_password(payload.password, user.password_hash):
        raise HTTPException(401, "e-mail ou senha inválidos")
    if not user.active:
        raise HTTPException(403, "conta desativada")
    user.last_login_at = datetime.utcnow()
    db.commit()
    db.refresh(user)
    token = create_access_token(user.id, user.staff_role)
    return LoginResponse(access_token=token, user=user)


@router.post("/register", response_model=StaffUserOut, status_code=201)
def register(payload: RegisterRequest, db: Session = Depends(get_db)):
    supervisor = db.query(User).filter_by(id=payload.supervisor_id, staff_role=StaffRole.supervisor.value).one_or_none()
    if supervisor is None:
        raise HTTPException(400, "supervisor inválido")
    user = _find_or_create_staff(
        db, payload.name, payload.email, payload.password, StaffRole.atendente.value, supervisor.id
    )
    db.flush()
    team = _ensure_team_for_supervisor(db, supervisor)
    _ensure_team_membership(db, user, team)
    db.commit()
    db.refresh(user)
    return user


@router.get("/me", response_model=StaffUserOut)
def me(user: User = Depends(get_current_user)):
    return user


@router.patch("/change-password")
def change_password(payload: ChangePasswordRequest, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    if not user.password_hash or not verify_password(payload.current_password, user.password_hash):
        raise HTTPException(400, "senha atual incorreta")
    user.password_hash = hash_password(payload.new_password)
    user.must_change_password = False
    db.commit()
    return {"message": "senha alterada com sucesso"}


@router.post("/forgot-password")
def forgot_password(payload: ForgotPasswordRequest, db: Session = Depends(get_db)):
    user = db.query(User).filter_by(email=payload.email).one_or_none()
    generic_response = {"message": "Se este e-mail estiver cadastrado, um link de redefinição foi enviado."}
    if user is None or not user.staff_role:
        return generic_response
    token = generate_reset_token()
    db.add(PasswordResetToken(user_id=user.id, token=token, expires_at=datetime.utcnow() + timedelta(hours=1)))
    db.commit()
    reset_url = f"{FRONTEND_URL}/auth/reset-password?token={token}"
    get_email_sender().send(
        to=user.email,
        subject="Super Center — Redefinição de senha",
        html_body=reset_password_email_html(user.name, reset_url),
    )
    return generic_response


@router.post("/reset-password")
def reset_password(payload: ResetPasswordRequest, db: Session = Depends(get_db)):
    reset = db.query(PasswordResetToken).filter_by(token=payload.token).one_or_none()
    if reset is None or reset.used_at is not None or reset.expires_at < datetime.utcnow():
        raise HTTPException(400, "link de redefinição inválido ou expirado")
    user = db.query(User).filter_by(id=reset.user_id).one_or_none()
    if user is None:
        raise HTTPException(400, "link de redefinição inválido")
    user.password_hash = hash_password(payload.new_password)
    user.must_change_password = False
    reset.used_at = datetime.utcnow()
    db.commit()
    return {"message": "senha redefinida com sucesso"}


@router.get("/supervisors", response_model=list[StaffUserOut])
def list_supervisors(db: Session = Depends(get_db)):
    return db.query(User).filter_by(staff_role=StaffRole.supervisor.value, active=True).order_by(User.name).all()


@router.post("/staff", response_model=StaffUserOut, status_code=201)
def create_staff(
    payload: CreateStaffRequest,
    db: Session = Depends(get_db),
    _admin: User = Depends(require_role(StaffRole.admin)),
):
    if payload.staff_role not in {r.value for r in StaffRole}:
        raise HTTPException(400, "staff_role inválido")
    user = _find_or_create_staff(
        db, payload.name, payload.email, payload.password, payload.staff_role, payload.reports_to_id
    )
    db.flush()
    if payload.staff_role == StaffRole.atendente.value and payload.reports_to_id is not None:
        supervisor = db.query(User).filter_by(id=payload.reports_to_id, staff_role=StaffRole.supervisor.value).one_or_none()
        if supervisor is not None:
            team = _ensure_team_for_supervisor(db, supervisor)
            _ensure_team_membership(db, user, team)
    db.commit()
    db.refresh(user)
    return user


@router.post("/avatar", response_model=StaffUserOut)
def upload_avatar(file: UploadFile, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    contents = file.file.read()
    if len(contents) > MAX_AVATAR_BYTES:
        raise HTTPException(413, f"arquivo maior que {MAX_AVATAR_BYTES // (1024 * 1024)}MB")
    os.makedirs(AVATAR_UPLOAD_ROOT, exist_ok=True)
    ext = os.path.splitext(file.filename or "")[1] or ".jpg"
    disk_name = f"{user.id}-{uuid.uuid4().hex}{ext}"
    with open(os.path.join(AVATAR_UPLOAD_ROOT, disk_name), "wb") as f:
        f.write(contents)
    user.avatar_url = f"/api/auth/avatar/file/{disk_name}"
    db.commit()
    db.refresh(user)
    return user


@router.get("/avatar/file/{filename}")
def get_avatar_file(filename: str):
    path = os.path.join(AVATAR_UPLOAD_ROOT, filename)
    if not os.path.exists(path):
        raise HTTPException(404, "avatar not found")
    return FileResponse(path)
