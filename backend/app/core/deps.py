from __future__ import annotations

from fastapi import Depends, HTTPException, Request
from sqlalchemy.orm import Session

from app.core.security import StaffRole, decode_access_token
from app.db.session import get_db
from app.models import User


def _bearer_token(request: Request) -> str | None:
    auth = request.headers.get("Authorization", "")
    if not auth.startswith("Bearer "):
        return None
    return auth[len("Bearer "):]


def get_current_user(request: Request, db: Session = Depends(get_db)) -> User:
    token = _bearer_token(request)
    if not token:
        raise HTTPException(401, "not authenticated")
    payload = decode_access_token(token)
    if not payload:
        raise HTTPException(401, "invalid or expired token")
    user = db.query(User).filter_by(id=int(payload["sub"])).one_or_none()
    if user is None or not user.active or not user.staff_role:
        raise HTTPException(401, "account not found or inactive")
    return user


def get_current_user_optional(request: Request, db: Session = Depends(get_db)) -> User | None:
    token = _bearer_token(request)
    if not token:
        return None
    payload = decode_access_token(token)
    if not payload:
        return None
    return db.query(User).filter_by(id=int(payload["sub"])).one_or_none()


def require_role(*roles: StaffRole):
    allowed = {r.value for r in roles} | {StaffRole.admin.value}

    def _check(user: User = Depends(get_current_user)) -> User:
        if user.staff_role not in allowed:
            raise HTTPException(403, "insufficient permissions for this resource")
        return user

    return _check
