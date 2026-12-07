from __future__ import annotations

import os

from fastapi import APIRouter
from pydantic import BaseModel

router = APIRouter()

_MODE_LABEL = {
    "fix_spelling": "corrigir ortografia",
    "tone_formal": "tom mais sério",
    "tone_casual": "tom mais descontraído",
    "tone_friendly": "tom mais agradável",
}


class RewriteRequest(BaseModel):
    text: str
    mode: str


class RewriteResponse(BaseModel):
    available: bool
    text: str | None = None
    message: str


@router.post("/rewrite", response_model=RewriteResponse)
def rewrite(payload: RewriteRequest):
    if not os.environ.get("AI_REWRITE_PROVIDER"):
        return RewriteResponse(
            available=False,
            text=None,
            message=(
                f"Recurso de IA ({_MODE_LABEL.get(payload.mode, payload.mode)}) não está configurado nesta "
                "instância. Nenhum provedor de IA foi conectado - isso exige uma decisão de custo/fornecedor "
                "fora do escopo deste projeto."
            ),
        )
    return RewriteResponse(available=False, text=None, message="Provedor configurado mas não implementado.")
