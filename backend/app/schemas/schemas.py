from __future__ import annotations

from datetime import datetime
from typing import Any, Optional

from pydantic import BaseModel, ConfigDict


class ORMModel(BaseModel):
    model_config = ConfigDict(from_attributes=True)


class BrandOut(ORMModel):
    id: int
    zendesk_id: int
    name: str
    subdomain: Optional[str] = None
    active: bool
    is_default: bool
    ticket_form_ids: list = []


class GroupOut(ORMModel):
    id: int
    zendesk_id: int
    name: str
    description: Optional[str] = None
    is_public: bool
    default: bool
    deleted: bool


class GroupCreate(BaseModel):
    name: str
    description: Optional[str] = None
    is_public: bool = True
    default: bool = False


class GroupUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    is_public: Optional[bool] = None
    default: Optional[bool] = None


class CustomStatusOut(ORMModel):
    id: int
    zendesk_id: int
    status_category: str
    agent_label: str
    end_user_label: Optional[str] = None
    active: bool


class TicketFieldOut(ORMModel):
    id: int
    zendesk_id: int
    type: str
    title: str
    semantic_key: Optional[str] = None
    required: bool
    active: bool
    position: int
    custom_field_options: list = []


class TicketFormOut(ORMModel):
    id: int
    zendesk_id: int
    name: str
    display_name: Optional[str] = None
    end_user_visible: bool
    active: bool
    ticket_field_ids: list = []


class OrganizationOut(ORMModel):
    id: int
    zendesk_id: int
    name: str
    external_id: Optional[str] = None
    tags: list = []
    organization_fields: dict = {}


class UserOut(ORMModel):
    id: int
    zendesk_id: int
    name: str
    email: Optional[str] = None
    role: str
    active: bool
    default_group_id: Optional[int] = None
    tags: list = []


class TagOut(ORMModel):
    name: str
    count: int


class RoutingAttributeOut(ORMModel):
    id: int
    zendesk_id: str
    name: str
    raw: dict = {}


class UserCreate(BaseModel):
    name: str
    email: Optional[str] = None
    role: str = "end-user"
    organization_id: Optional[int] = None
    tags: list[str] = []


class FindOrCreateUserIn(BaseModel):
    name: str
    email: Optional[str] = None
    cpf: Optional[str] = None
    cnpj: Optional[str] = None


class MacroActionOut(ORMModel):
    field: str
    value: Any = None


class MacroOut(ORMModel):
    id: int
    zendesk_id: int
    title: str
    active: bool
    position: int
    description: Optional[str] = None
    restriction: Optional[dict] = None
    actions: list = []
    deadline_text: Optional[str] = None
    deadline_hours: Optional[float] = None
    folder_id: Optional[int] = None


class MacroFolderTreeOut(BaseModel):

    id: Optional[int] = None
    name: str
    count: int
    children: list["MacroFolderTreeOut"] = []
    macros: list[MacroOut] = []


class MacroFolderOut(ORMModel):
    id: int
    name: str
    parent_id: Optional[int] = None
    position: int


class MacroFolderCreate(BaseModel):
    name: str
    parent_id: Optional[int] = None
    position: int = 0


class MacroFolderUpdate(BaseModel):
    name: Optional[str] = None
    parent_id: Optional[int] = None
    position: Optional[int] = None


class UserMacroGrantOut(ORMModel):
    id: int
    user_id: int
    macro_id: int
    granted_by_id: Optional[int] = None
    created_at: datetime


class UserMacroGrantCreate(BaseModel):
    user_id: int
    macro_id: int


class ApplyMacroRequest(BaseModel):
    macro_id: int
    agent_id: Optional[int] = None


class MacroBatchApplyRequest(BaseModel):
    macro_ids: list[int]
    agent_id: Optional[int] = None


class MacroPreviewCommentOut(BaseModel):
    macro_id: int
    macro_title: str
    comment_body: str
    comment_public: bool


class MacroPreviewResponse(BaseModel):
    status: str
    priority: Optional[str] = None
    group_id: Optional[int] = None
    brand_id: Optional[int] = None
    assignee_id: Optional[int] = None
    ticket_form_id: Optional[int] = None
    tags: list[str] = []
    field_values: list[TicketFieldValueIn] = []
    comments: list[MacroPreviewCommentOut] = []


class MacroActionIn(BaseModel):
    field: str
    value: Any = None


class MacroCreate(BaseModel):
    title: str
    active: bool = True
    position: int = 0
    description: Optional[str] = None
    restriction: Optional[dict] = None
    actions: list[MacroActionIn] = []


class MacroUpdate(BaseModel):
    title: Optional[str] = None
    active: Optional[bool] = None
    position: Optional[int] = None
    description: Optional[str] = None
    restriction: Optional[dict] = None
    actions: Optional[list[MacroActionIn]] = None


class ViewOut(ORMModel):
    id: int
    zendesk_id: int
    title: str
    active: bool
    position: int
    conditions: dict = {}
    execution: dict = {}
    restriction: Optional[dict] = None


class ViewCreate(BaseModel):
    title: str
    active: bool = True
    position: int = 0
    conditions: dict = {"all": [], "any": []}
    execution: dict = {}
    restriction: Optional[dict] = None


class ViewUpdate(BaseModel):
    title: Optional[str] = None
    active: Optional[bool] = None
    position: Optional[int] = None
    conditions: Optional[dict] = None
    execution: Optional[dict] = None
    restriction: Optional[dict] = None


class TriggerOut(ORMModel):
    id: int
    zendesk_id: int
    title: str
    active: bool
    position: int
    conditions: dict = {}
    actions: list = []


class TriggerCreate(BaseModel):
    title: str
    active: bool = True
    position: int = 0
    category_id: Optional[int] = None
    conditions: dict = {"all": [], "any": []}
    actions: list[MacroActionIn] = []


class TriggerUpdate(BaseModel):
    title: Optional[str] = None
    active: Optional[bool] = None
    position: Optional[int] = None
    category_id: Optional[int] = None
    conditions: Optional[dict] = None
    actions: Optional[list[MacroActionIn]] = None


class AutomationOut(ORMModel):
    id: int
    zendesk_id: int
    title: str
    active: bool
    position: int
    conditions: dict = {}
    actions: list = []


class AutomationCreate(BaseModel):
    title: str
    active: bool = True
    position: int = 0
    conditions: dict = {"all": [], "any": []}
    actions: list[MacroActionIn] = []


class AutomationUpdate(BaseModel):
    title: Optional[str] = None
    active: Optional[bool] = None
    position: Optional[int] = None
    conditions: Optional[dict] = None
    actions: Optional[list[MacroActionIn]] = None


class TicketFieldValueOut(ORMModel):
    ticket_field_id: int
    value: Any = None


class AttachmentOut(BaseModel):
    id: int
    filename: str
    content_type: Optional[str] = None
    size_bytes: int
    url: str


class CommentOut(ORMModel):
    id: int
    author_id: Optional[int] = None
    body: str
    public: bool
    created_at: datetime
    attachments: list[AttachmentOut] = []


class CommentCreate(BaseModel):
    author_id: Optional[int] = None
    body: str
    public: bool = True
    attachment_ids: list[int] = []


class TicketFieldValueIn(BaseModel):
    ticket_field_id: int
    value: Any = None


class TicketCreate(BaseModel):
    subject: Optional[str] = None
    description: Optional[str] = None
    status: str = "new"
    priority: Optional[str] = None
    ticket_form_id: Optional[int] = None
    brand_id: Optional[int] = None
    group_id: Optional[int] = None
    assignee_id: Optional[int] = None
    requester_id: Optional[int] = None
    organization_id: Optional[int] = None
    tags: list[str] = []
    field_values: list[TicketFieldValueIn] = []


class TicketUpdate(BaseModel):
    agent_id: Optional[int] = None
    subject: Optional[str] = None
    description: Optional[str] = None
    status: Optional[str] = None
    priority: Optional[str] = None
    ticket_form_id: Optional[int] = None
    brand_id: Optional[int] = None
    group_id: Optional[int] = None
    assignee_id: Optional[int] = None
    requester_id: Optional[int] = None
    organization_id: Optional[int] = None
    tags: Optional[list[str]] = None
    field_values: Optional[list[TicketFieldValueIn]] = None


class TicketOut(ORMModel):
    id: int
    zendesk_id: Optional[int] = None
    subject: Optional[str] = None
    description: Optional[str] = None
    status: str
    priority: Optional[str] = None
    ticket_form_id: Optional[int] = None
    brand_id: Optional[int] = None
    group_id: Optional[int] = None
    assignee_id: Optional[int] = None
    requester_id: Optional[int] = None
    organization_id: Optional[int] = None
    tags: list = []
    created_at: datetime
    updated_at: datetime


class TicketDetailOut(TicketOut):
    field_values: list[TicketFieldValueOut] = []
    comments: list[CommentOut] = []


class HelpCenterCategoryOut(ORMModel):
    id: int
    zendesk_id: int
    name: str
    description: Optional[str] = None
    position: int
    locale: Optional[str] = None


class HelpCenterSectionOut(ORMModel):
    id: int
    zendesk_id: int
    category_id: Optional[int] = None
    name: str
    description: Optional[str] = None
    position: int
    locale: Optional[str] = None


class HelpCenterArticleOut(ORMModel):
    id: int
    zendesk_id: int
    section_id: Optional[int] = None
    author_id: Optional[int] = None
    title: str
    body: Optional[str] = None
    position: int
    draft: bool
    promoted: bool
    vote_sum: int
    vote_count: int
    locale: Optional[str] = None
    updated_at: datetime


class HelpCenterArticleListItem(ORMModel):
    id: int
    zendesk_id: int
    section_id: Optional[int] = None
    title: str
    position: int
    draft: bool
    promoted: bool
    vote_sum: int
    vote_count: int
    updated_at: datetime


class ScheduleOut(ORMModel):
    id: int
    zendesk_id: int
    name: str
    time_zone: str
    is_default: bool
    intervals: list = []
    holidays: list = []


class ScheduleCreate(BaseModel):
    name: str
    time_zone: str = "America/Sao_Paulo"
    is_default: bool = False
    intervals: list = []
    holidays: list = []


class ScheduleUpdate(BaseModel):
    name: Optional[str] = None
    time_zone: Optional[str] = None
    is_default: Optional[bool] = None
    intervals: Optional[list] = None
    holidays: Optional[list] = None


class SlaPolicyOut(ORMModel):
    id: int
    zendesk_id: int
    title: str
    position: int
    active: bool
    filter_conditions: dict = {}
    schedule_id: Optional[int] = None
    metrics: dict = {}


class SlaPolicyCreate(BaseModel):
    title: str
    position: int = 0
    active: bool = True
    filter_conditions: dict = {"all": [], "any": []}
    schedule_id: Optional[int] = None
    metrics: dict = {}


class SlaPolicyUpdate(BaseModel):
    title: Optional[str] = None
    position: Optional[int] = None
    active: Optional[bool] = None
    filter_conditions: Optional[dict] = None
    schedule_id: Optional[int] = None
    metrics: Optional[dict] = None


class StaffUserOut(BaseModel):
    id: int
    name: str
    email: Optional[str] = None
    staff_role: Optional[str] = None
    reports_to_id: Optional[int] = None
    avatar_url: Optional[str] = None
    must_change_password: bool = False
    model_config = ConfigDict(from_attributes=True)


class LoginRequest(BaseModel):
    email: str
    password: str


class LoginResponse(BaseModel):
    access_token: str
    user: StaffUserOut


class RegisterRequest(BaseModel):
    name: str
    email: str
    password: str
    supervisor_id: int


class ChangePasswordRequest(BaseModel):
    current_password: str
    new_password: str


class ForgotPasswordRequest(BaseModel):
    email: str


class ResetPasswordRequest(BaseModel):
    token: str
    new_password: str


class CreateStaffRequest(BaseModel):
    name: str
    email: str
    password: str
    staff_role: str
    reports_to_id: Optional[int] = None


class TicketSummaryOut(BaseModel):
    id: int
    ticket_id: int
    subject: Optional[str] = None
    requester_name: Optional[str] = None
    assignee_name: Optional[str] = None
    group_name: Optional[str] = None
    brand_name: Optional[str] = None
    priority: Optional[str] = None
    tags: list[str] = []
    macro_titles: list[str] = []
    resolution_note: Optional[str] = None
    resolution_summary: str
    comment_count: int
    handle_time_hours: Optional[float] = None
    resolved_at: datetime
    model_config = ConfigDict(from_attributes=True)


class AnalyticsStatsOut(BaseModel):
    resolved_total: int
    resolved_today: int
    resolved_this_week: int
    avg_handle_time_hours: Optional[float] = None
    top_groups: list[dict]
    top_macros: list[dict]
    top_tags: list[dict]
    resolved_per_day: list[dict]


class TicketsOpenedOut(BaseModel):
    period: str
    series: list[dict]


class StatusBreakdownOut(BaseModel):
    breakdown: list[dict]


class EscalatedCaseOut(ORMModel):
    id: int
    subject: Optional[str] = None
    status: str
    group_id: Optional[int] = None
    assignee_id: Optional[int] = None
    created_at: datetime
    updated_at: datetime
