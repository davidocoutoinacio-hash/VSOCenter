from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.models import (
    Brand,
    CustomStatus,
    Group,
    Organization,
    RoutingAttribute,
    Tag,
    Ticket,
    TicketField,
    TicketForm,
    User,
)
from app.schemas.schemas import (
    BrandOut,
    CustomStatusOut,
    FindOrCreateUserIn,
    GroupCreate,
    GroupOut,
    GroupUpdate,
    OrganizationOut,
    RoutingAttributeOut,
    TagOut,
    TicketFieldOut,
    TicketFormOut,
    TicketOut,
    UserCreate,
    UserOut,
)

_OPEN_STATUSES = ("new", "open", "pending", "hold")

router = APIRouter()


@router.get("/brands", response_model=list[BrandOut])
def list_brands(db: Session = Depends(get_db)):
    return db.query(Brand).order_by(Brand.name).all()


@router.get("/groups", response_model=list[GroupOut])
def list_groups(db: Session = Depends(get_db), include_deleted: bool = False):
    q = db.query(Group)
    if not include_deleted:
        q = q.filter(Group.deleted.is_(False))
    return q.order_by(Group.name).all()


@router.post("/groups", response_model=GroupOut, status_code=201)
def create_group(payload: GroupCreate, db: Session = Depends(get_db)):
    group = Group(
        name=payload.name,
        description=payload.description,
        is_public=payload.is_public,
        default=payload.default,
        zendesk_id=0,
    )
    db.add(group)
    db.flush()
    group.zendesk_id = 9_000_000_000_000 + group.id
    db.commit()
    db.refresh(group)
    return group


@router.patch("/groups/{group_id}", response_model=GroupOut)
def update_group(group_id: int, payload: GroupUpdate, db: Session = Depends(get_db)):
    group = db.query(Group).filter_by(id=group_id).one_or_none()
    if group is None:
        raise HTTPException(404, "group not found")
    for k, v in payload.model_dump(exclude_unset=True).items():
        setattr(group, k, v)
    db.commit()
    db.refresh(group)
    return group


@router.delete("/groups/{group_id}", status_code=204)
def delete_group(group_id: int, db: Session = Depends(get_db)):
    group = db.query(Group).filter_by(id=group_id).one_or_none()
    if group is None:
        raise HTTPException(404, "group not found")
    group.deleted = True
    db.commit()


@router.get("/groups/{group_id}/queue", response_model=list[TicketOut])
def group_queue(group_id: int, db: Session = Depends(get_db)):
    group = db.query(Group).filter_by(id=group_id).one_or_none()
    if group is None:
        raise HTTPException(404, "group not found")
    return (
        db.query(Ticket)
        .filter(Ticket.group_id == group_id, Ticket.status.in_(_OPEN_STATUSES))
        .order_by(Ticket.routed_at.desc().nullslast(), Ticket.created_at.desc())
        .all()
    )


@router.get("/custom-statuses", response_model=list[CustomStatusOut])
def list_custom_statuses(db: Session = Depends(get_db)):
    return db.query(CustomStatus).all()


@router.get("/ticket-fields", response_model=list[TicketFieldOut])
def list_ticket_fields(db: Session = Depends(get_db)):
    return db.query(TicketField).order_by(TicketField.position).all()


@router.get("/ticket-fields/{field_id}", response_model=TicketFieldOut)
def get_ticket_field(field_id: int, db: Session = Depends(get_db)):
    field = db.query(TicketField).filter_by(zendesk_id=field_id).one_or_none()
    if field is None:
        from fastapi import HTTPException

        raise HTTPException(404, "ticket field not found")
    return field


@router.get("/ticket-forms", response_model=list[TicketFormOut])
def list_ticket_forms(db: Session = Depends(get_db)):
    return db.query(TicketForm).order_by(TicketForm.position).all()


@router.get("/ticket-forms/{form_id}", response_model=TicketFormOut)
def get_ticket_form(form_id: int, db: Session = Depends(get_db)):
    form = db.query(TicketForm).filter_by(id=form_id).one_or_none()
    if form is None:
        from fastapi import HTTPException

        raise HTTPException(404, "ticket form not found")
    return form


@router.get("/organizations", response_model=list[OrganizationOut])
def list_organizations(db: Session = Depends(get_db), limit: int = 100, offset: int = 0):
    return db.query(Organization).order_by(Organization.name).offset(offset).limit(limit).all()


@router.get("/users", response_model=list[UserOut])
def list_users(
    db: Session = Depends(get_db),
    role: str | None = None,
    search: str | None = None,
    limit: int = 200,
    offset: int = 0,
):
    q = db.query(User)
    if role:
        q = q.filter(User.role == role)
    if search:
        like = f"%{search}%"
        q = q.filter((User.name.ilike(like)) | (User.email.ilike(like)))
    return q.order_by(User.name).offset(offset).limit(limit).all()


@router.get("/users/count")
def count_users(db: Session = Depends(get_db), role: str | None = None, search: str | None = None):
    q = db.query(User)
    if role:
        q = q.filter(User.role == role)
    if search:
        like = f"%{search}%"
        q = q.filter((User.name.ilike(like)) | (User.email.ilike(like)))
    return {"count": q.count()}


@router.post("/users", response_model=UserOut, status_code=201)
def create_user(payload: UserCreate, db: Session = Depends(get_db)):
    user = User(
        name=payload.name,
        email=payload.email,
        role=payload.role,
        organization_id=payload.organization_id,
        tags=payload.tags,
        zendesk_id=0,
    )
    db.add(user)
    db.flush()
    user.zendesk_id = 9_000_000_000_000 + user.id
    db.commit()
    db.refresh(user)
    return user


@router.post("/users/find-or-create", response_model=UserOut)
def find_or_create_user(payload: FindOrCreateUserIn, db: Session = Depends(get_db)):
    existing = db.query(User).filter_by(email=payload.email).one_or_none() if payload.email else None
    if existing is not None:
        return existing
    user_fields: dict = {}
    if payload.cpf:
        user_fields["cpf"] = payload.cpf
    if payload.cnpj:
        user_fields["cnpj"] = payload.cnpj
    user = User(
        name=payload.name,
        email=payload.email,
        role="end-user",
        user_fields=user_fields,
        zendesk_id=0,
    )
    db.add(user)
    db.flush()
    user.zendesk_id = 9_000_000_000_000 + user.id
    db.commit()
    db.refresh(user)
    return user


@router.get("/routing-attributes", response_model=list[RoutingAttributeOut])
def list_routing_attributes(db: Session = Depends(get_db)):
    return db.query(RoutingAttribute).all()


@router.get("/tags", response_model=list[TagOut])
def list_tags(db: Session = Depends(get_db), search: str | None = None, limit: int = 100):
    q = db.query(Tag)
    if search:
        q = q.filter(Tag.name.ilike(f"%{search}%"))
    return q.order_by(Tag.count.desc()).limit(limit).all()
