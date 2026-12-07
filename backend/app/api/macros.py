from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.models import AuditLog, Brand, Group, Macro, MacroFolder, Ticket, TicketField, TicketFieldValue, TicketForm, User
from app.schemas.schemas import (
    ApplyMacroRequest,
    MacroBatchApplyRequest,
    MacroCreate,
    MacroFolderCreate,
    MacroFolderOut,
    MacroFolderTreeOut,
    MacroFolderUpdate,
    MacroOut,
    MacroPreviewCommentOut,
    MacroPreviewResponse,
    MacroUpdate,
    TicketDetailOut,
)
from app.services.escalation import EscalationLockedError, assert_not_locked
from app.services.macro_engine import (
    MacroRestrictedError,
    agent_can_use_macro,
    apply_actions,
    apply_macro,
    ticket_group_zendesk_id,
)
from app.services.ticket_summary import maybe_summarize_resolution

router = APIRouter()


@router.get("", response_model=list[MacroOut])
def list_macros(
    db: Session = Depends(get_db),
    agent_id: int | None = None,
    active_only: bool = True,
    ticket_id: int | None = None,
):
    q = db.query(Macro)
    if active_only:
        q = q.filter(Macro.active.is_(True))
    macros = q.order_by(Macro.position).all()
    if agent_id is not None:
        agent = db.query(User).filter_by(id=agent_id).one_or_none()
        extra_group_ids: set[int] = set()
        if ticket_id is not None:
            ticket = db.query(Ticket).filter_by(id=ticket_id).one_or_none()
            if ticket is not None and ticket.group_id is not None:
                group = db.query(Group).filter_by(id=ticket.group_id).one_or_none()
                if group is not None:
                    extra_group_ids.add(group.zendesk_id)
        macros = [m for m in macros if agent_can_use_macro(db, m, agent, extra_group_ids)]
    return macros


def _build_folder_tree(
    folder_id: int | None,
    name: str,
    children_map: dict[int | None, list[MacroFolder]],
    macros_by_folder: dict[int | None, list[Macro]],
) -> MacroFolderTreeOut:
    children = [
        _build_folder_tree(f.id, f.name, children_map, macros_by_folder)
        for f in children_map.get(folder_id, [])
    ]
    own_macros = macros_by_folder.get(folder_id, [])
    count = len(own_macros) + sum(c.count for c in children)
    return MacroFolderTreeOut(id=folder_id, name=name, count=count, children=children, macros=own_macros)


@router.get("/tree", response_model=MacroFolderTreeOut)
def macro_tree(db: Session = Depends(get_db), active_only: bool = True):
    folders = db.query(MacroFolder).order_by(MacroFolder.position, MacroFolder.name).all()
    q = db.query(Macro)
    if active_only:
        q = q.filter(Macro.active.is_(True))
    macros = q.order_by(Macro.position).all()

    children_map: dict[int | None, list[MacroFolder]] = {}
    for f in folders:
        children_map.setdefault(f.parent_id, []).append(f)
    macros_by_folder: dict[int | None, list[Macro]] = {}
    for m in macros:
        macros_by_folder.setdefault(m.folder_id, []).append(m)

    return _build_folder_tree(None, "Macros", children_map, macros_by_folder)


@router.get("/folders", response_model=list[MacroFolderOut])
def list_macro_folders(db: Session = Depends(get_db)):
    return db.query(MacroFolder).order_by(MacroFolder.position, MacroFolder.name).all()


@router.post("/folders", response_model=MacroFolderOut, status_code=201)
def create_macro_folder(payload: MacroFolderCreate, db: Session = Depends(get_db)):
    folder = MacroFolder(name=payload.name, parent_id=payload.parent_id, position=payload.position)
    db.add(folder)
    db.commit()
    db.refresh(folder)
    return folder


@router.patch("/folders/{folder_id}", response_model=MacroFolderOut)
def update_macro_folder(folder_id: int, payload: MacroFolderUpdate, db: Session = Depends(get_db)):
    folder = db.query(MacroFolder).filter_by(id=folder_id).one_or_none()
    if folder is None:
        raise HTTPException(404, "folder not found")
    for k, v in payload.model_dump(exclude_unset=True).items():
        setattr(folder, k, v)
    db.commit()
    db.refresh(folder)
    return folder


@router.delete("/folders/{folder_id}", status_code=204)
def delete_macro_folder(folder_id: int, db: Session = Depends(get_db)):
    folder = db.query(MacroFolder).filter_by(id=folder_id).one_or_none()
    if folder is None:
        raise HTTPException(404, "folder not found")
    db.query(MacroFolder).filter_by(parent_id=folder_id).update({"parent_id": folder.parent_id})
    db.query(Macro).filter_by(folder_id=folder_id).update({"folder_id": folder.parent_id})
    db.delete(folder)
    db.commit()


@router.get("/{macro_id}", response_model=MacroOut)
def get_macro(macro_id: int, db: Session = Depends(get_db)):
    macro = db.query(Macro).filter_by(id=macro_id).one_or_none()
    if macro is None:
        raise HTTPException(404, "macro not found")
    return macro


@router.post("", response_model=MacroOut, status_code=201)
def create_macro(payload: MacroCreate, db: Session = Depends(get_db)):
    macro = Macro(
        title=payload.title,
        active=payload.active,
        position=payload.position,
        description=payload.description,
        restriction=payload.restriction,
        actions=[a.model_dump() for a in payload.actions],
        zendesk_id=0,
    )
    db.add(macro)
    db.flush()
    macro.zendesk_id = 9_000_000_000_000 + macro.id
    db.commit()
    db.refresh(macro)
    return macro


@router.patch("/{macro_id}", response_model=MacroOut)
def update_macro(macro_id: int, payload: MacroUpdate, db: Session = Depends(get_db)):
    macro = db.query(Macro).filter_by(id=macro_id).one_or_none()
    if macro is None:
        raise HTTPException(404, "macro not found")
    data = payload.model_dump(exclude_unset=True, exclude={"actions"})
    for k, v in data.items():
        setattr(macro, k, v)
    if payload.actions is not None:
        macro.actions = [a.model_dump() for a in payload.actions]
    db.commit()
    db.refresh(macro)
    return macro


@router.delete("/{macro_id}", status_code=204)
def delete_macro(macro_id: int, db: Session = Depends(get_db)):
    macro = db.query(Macro).filter_by(id=macro_id).one_or_none()
    if macro is None:
        raise HTTPException(404, "macro not found")
    db.delete(macro)
    db.commit()


@router.post("/apply/{ticket_id}", response_model=TicketDetailOut)
def apply_macro_to_ticket(ticket_id: int, payload: ApplyMacroRequest, db: Session = Depends(get_db)):
    ticket = db.query(Ticket).filter_by(id=ticket_id).one_or_none()
    if ticket is None:
        raise HTTPException(404, "ticket not found")
    macro = db.query(Macro).filter_by(id=payload.macro_id).one_or_none()
    if macro is None:
        raise HTTPException(404, "macro not found")
    agent = db.query(User).filter_by(id=payload.agent_id).one_or_none() if payload.agent_id else None
    try:
        assert_not_locked(db, ticket, agent)
    except EscalationLockedError as e:
        raise HTTPException(403, str(e))
    status_before = ticket.status
    try:
        apply_macro(db, ticket, macro, agent)
    except MacroRestrictedError as e:
        raise HTTPException(403, str(e))
    maybe_summarize_resolution(db, ticket, status_before)
    db.commit()
    db.refresh(ticket)
    return ticket


@router.post("/preview/{ticket_id}", response_model=MacroPreviewResponse)
def preview_macros(ticket_id: int, payload: MacroBatchApplyRequest, db: Session = Depends(get_db)):
    ticket = db.query(Ticket).filter_by(id=ticket_id).one_or_none()
    if ticket is None:
        raise HTTPException(404, "ticket not found")
    agent = db.query(User).filter_by(id=payload.agent_id).one_or_none() if payload.agent_id else None
    zid = ticket_group_zendesk_id(db, ticket)
    extra_group_ids = {zid} if zid is not None else set()
    try:
        comments: list[MacroPreviewCommentOut] = []
        for macro_id in payload.macro_ids:
            macro = db.query(Macro).filter_by(id=macro_id).one_or_none()
            if macro is None:
                continue
            if not agent_can_use_macro(db, macro, agent, extra_group_ids):
                raise HTTPException(403, f"Agent not permitted to use macro {macro.id}")
            comment_body, comment_public = apply_actions(db, ticket, macro.actions or [])
            db.flush()
            if comment_body:
                comments.append(
                    MacroPreviewCommentOut(
                        macro_id=macro.id, macro_title=macro.title, comment_body=comment_body, comment_public=comment_public
                    )
                )
        field_rows = db.query(TicketFieldValue).filter_by(ticket_id=ticket.id).all()
        return MacroPreviewResponse(
            status=ticket.status,
            priority=ticket.priority,
            group_id=ticket.group_id,
            brand_id=ticket.brand_id,
            assignee_id=ticket.assignee_id,
            ticket_form_id=ticket.ticket_form_id,
            tags=ticket.tags or [],
            field_values=[{"ticket_field_id": r.ticket_field_id, "value": r.value} for r in field_rows],
            comments=comments,
        )
    finally:
        db.rollback()


_STATUS_LABEL = {"new": "Novo", "open": "Aberto", "pending": "Pendente", "hold": "Em espera", "solved": "Resolvido", "closed": "Fechado"}
_ACTION_FIELD_LABEL = {
    "priority": "Prioridade",
    "group_id": "Fila",
    "brand_id": "Marca",
    "assignee_id": "Atribuído",
    "ticket_form_id": "Formulário",
}


def _describe_actions(db: Session, actions: list[dict]) -> list[dict]:
    changes = []
    for action in actions or []:
        field = action.get("field", "")
        value = action.get("value")
        if field in ("comment_value_html", "comment_mode_is_public") or field.startswith("notification_"):
            continue
        if field == "status":
            changes.append({"label": "Status", "value": _STATUS_LABEL.get(value, value)})
        elif field == "group_id":
            group = db.query(Group).filter_by(zendesk_id=int(value)).one_or_none() if value else None
            changes.append({"label": "Fila", "value": group.name if group else value})
        elif field == "brand_id":
            brand = db.query(Brand).filter_by(zendesk_id=int(value)).one_or_none() if value else None
            changes.append({"label": "Marca", "value": brand.name if brand else value})
        elif field == "assignee_id":
            user = db.query(User).filter_by(zendesk_id=int(value)).one_or_none() if value else None
            changes.append({"label": "Atribuído", "value": user.name if user else value})
        elif field == "ticket_form_id":
            form = db.query(TicketForm).filter_by(zendesk_id=int(value)).one_or_none() if value else None
            changes.append({"label": "Formulário", "value": (form.display_name or form.name) if form else value})
        elif field in ("current_tags", "set_tags"):
            changes.append({"label": "Tags adicionadas", "value": value if isinstance(value, list) else str(value)})
        elif field == "remove_tags":
            changes.append({"label": "Tags removidas", "value": value if isinstance(value, list) else str(value)})
        elif field.startswith("custom_fields_"):
            zid = int(field.split("_")[-1])
            tf = db.query(TicketField).filter_by(zendesk_id=zid).one_or_none()
            changes.append({"label": tf.title if tf else field, "value": value})
        elif field in _ACTION_FIELD_LABEL:
            changes.append({"label": _ACTION_FIELD_LABEL[field], "value": value})
    return changes


@router.post("/apply-batch/{ticket_id}", response_model=TicketDetailOut)
def apply_macros_batch(ticket_id: int, payload: MacroBatchApplyRequest, db: Session = Depends(get_db)):
    ticket = db.query(Ticket).filter_by(id=ticket_id).one_or_none()
    if ticket is None:
        raise HTTPException(404, "ticket not found")
    agent = db.query(User).filter_by(id=payload.agent_id).one_or_none() if payload.agent_id else None
    try:
        assert_not_locked(db, ticket, agent)
    except EscalationLockedError as e:
        raise HTTPException(403, str(e))

    zid = ticket_group_zendesk_id(db, ticket)
    extra_group_ids = {zid} if zid is not None else set()
    status_before_batch = ticket.status
    for macro_id in payload.macro_ids:
        macro = db.query(Macro).filter_by(id=macro_id).one_or_none()
        if macro is None:
            continue
        status_before, group_before = ticket.status, ticket.group_id
        try:
            apply_macro(db, ticket, macro, agent, post_comment=False, extra_group_ids=extra_group_ids)
        except MacroRestrictedError as e:
            raise HTTPException(403, str(e))
        db.add(
            AuditLog(
                ticket_id=ticket.id,
                actor_id=agent.id if agent else None,
                action="macro.applied",
                details={
                    "macro_id": macro.id,
                    "macro_title": macro.title,
                    "status_before": status_before,
                    "status_after": ticket.status,
                    "group_before_id": group_before,
                    "group_after_id": ticket.group_id,
                    "changes": _describe_actions(db, macro.actions or []),
                },
            )
        )
    maybe_summarize_resolution(db, ticket, status_before_batch)
    db.commit()
    db.refresh(ticket)
    return ticket
