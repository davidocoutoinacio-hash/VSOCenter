from __future__ import annotations

import os
import uuid

from fastapi import APIRouter, Depends, HTTPException, UploadFile
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.models import Attachment, Ticket
from app.schemas.schemas import AttachmentOut

router = APIRouter()

UPLOAD_ROOT = os.environ.get("ATTACHMENT_UPLOAD_ROOT", os.path.join(os.path.dirname(__file__), "..", "..", "uploads"))
MAX_UPLOAD_BYTES = 25 * 1024 * 1024


def _attachment_url(attachment_id: int) -> str:
    return f"/api/attachments/{attachment_id}/file"


def _to_out(a: Attachment) -> AttachmentOut:
    return AttachmentOut(
        id=a.id,
        filename=a.filename,
        content_type=a.content_type,
        size_bytes=a.size_bytes,
        url=_attachment_url(a.id),
    )


@router.post("/upload", response_model=AttachmentOut, status_code=201)
def upload_attachment(
    ticket_id: int, file: UploadFile, agent_id: int | None = None, db: Session = Depends(get_db)
):
    ticket = db.query(Ticket).filter_by(id=ticket_id).one_or_none()
    if ticket is None:
        raise HTTPException(404, "ticket not found")

    contents = file.file.read()
    if len(contents) > MAX_UPLOAD_BYTES:
        raise HTTPException(413, f"file exceeds {MAX_UPLOAD_BYTES // (1024 * 1024)}MB limit")

    ticket_dir = os.path.join(UPLOAD_ROOT, str(ticket_id))
    os.makedirs(ticket_dir, exist_ok=True)
    safe_name = os.path.basename(file.filename or "arquivo")
    disk_name = f"{uuid.uuid4().hex}-{safe_name}"
    disk_path = os.path.join(ticket_dir, disk_name)
    with open(disk_path, "wb") as f:
        f.write(contents)

    attachment = Attachment(
        ticket_id=ticket_id,
        comment_id=None,
        filename=safe_name,
        content_type=file.content_type,
        size_bytes=len(contents),
        storage_path=disk_path,
        uploaded_by_id=agent_id,
    )
    db.add(attachment)
    db.commit()
    db.refresh(attachment)
    return _to_out(attachment)


@router.get("/{attachment_id}/file")
def download_attachment(attachment_id: int, db: Session = Depends(get_db)):
    attachment = db.query(Attachment).filter_by(id=attachment_id).one_or_none()
    if attachment is None or not os.path.exists(attachment.storage_path):
        raise HTTPException(404, "attachment not found")
    return FileResponse(
        attachment.storage_path,
        media_type=attachment.content_type or "application/octet-stream",
        filename=attachment.filename,
    )


@router.delete("/{attachment_id}", status_code=204)
def delete_attachment(attachment_id: int, db: Session = Depends(get_db)):
    attachment = db.query(Attachment).filter_by(id=attachment_id).one_or_none()
    if attachment is None:
        raise HTTPException(404, "attachment not found")
    if os.path.exists(attachment.storage_path):
        os.remove(attachment.storage_path)
    db.delete(attachment)
    db.commit()
