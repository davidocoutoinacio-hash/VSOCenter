from __future__ import annotations

import enum
import os
import secrets
from datetime import datetime, timedelta, timezone

import jwt
from passlib.context import CryptContext

_pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

SECRET_KEY = os.environ.get("JWT_SECRET_KEY", "dev-insecure-secret-change-me")
ALGORITHM = "HS256"
ACCESS_TOKEN_TTL_HOURS = 8


class StaffRole(str, enum.Enum):

    atendente = "atendente"
    supervisor = "supervisor"
    coordenador = "coordenador"
    gerente_operacao = "gerente_operacao"
    analista = "analista"
    admin = "admin"


ANALYTICS_ROLES = {StaffRole.admin, StaffRole.analista, StaffRole.gerente_operacao, StaffRole.coordenador}

ADMIN_ROLES = {StaffRole.admin}


def hash_password(password: str) -> str:
    return _pwd_context.hash(password)


def verify_password(plain: str, hashed: str) -> bool:
    return _pwd_context.verify(plain, hashed)


def create_access_token(user_id: int, staff_role: str) -> str:
    expire = datetime.now(timezone.utc) + timedelta(hours=ACCESS_TOKEN_TTL_HOURS)
    payload = {"sub": str(user_id), "staff_role": staff_role, "exp": expire}
    return jwt.encode(payload, SECRET_KEY, algorithm=ALGORITHM)


def decode_access_token(token: str) -> dict | None:
    try:
        return jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
    except jwt.PyJWTError:
        return None


def generate_reset_token() -> str:
    return secrets.token_urlsafe(32)
