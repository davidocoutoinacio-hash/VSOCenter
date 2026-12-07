import type { ApiMacroFolderTree } from "./macroTree";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

export class ApiError extends Error {
  status: number;
  detail: string;
  constructor(status: number, detail: string) {
    super(detail);
    this.status = status;
    this.detail = detail;
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_URL}${path}`, {
    ...init,
    cache: "no-store",
    headers: { "Content-Type": "application/json", ...(init?.headers || {}) },
  });
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    let detail = text;
    try {
      const parsed = JSON.parse(text);
      if (typeof parsed?.detail === "string") detail = parsed.detail;
    } catch {
    }
    throw new ApiError(res.status, detail || `${res.status}`);
  }
  if (res.status === 204) return undefined as T;
  return res.json();
}

export type AttachmentMeta = {
  id: number;
  filename: string;
  content_type: string | null;
  size_bytes: number;
  url: string;
};

export type View = {
  id: number;
  zendesk_id: number;
  title: string;
  active: boolean;
  position: number;
  conditions: any;
  execution: any;
  restriction: any;
};

export type Ticket = {
  id: number;
  zendesk_id: number | null;
  subject: string | null;
  description: string | null;
  status: string;
  priority: string | null;
  ticket_form_id: number | null;
  brand_id: number | null;
  group_id: number | null;
  assignee_id: number | null;
  requester_id: number | null;
  organization_id: number | null;
  tags: string[];
  created_at: string;
  updated_at: string;
};

export type TicketDetail = Ticket & {
  field_values: { ticket_field_id: number; value: any }[];
  comments: {
    id: number;
    author_id: number | null;
    body: string;
    public: boolean;
    created_at: string;
    attachments: AttachmentMeta[];
  }[];
};

export type Macro = {
  id: number;
  zendesk_id: number;
  title: string;
  active: boolean;
  position: number;
  description: string | null;
  restriction: any;
  actions: { field: string; value: any }[];
  deadline_text?: string | null;
  deadline_hours?: number | null;
};

export type TimelineChange = { label: string; value: any };

export type TimelineEvent = {
  id: number;
  action: string;
  actor_id: number | null;
  actor_name: string;
  macro_title: string | null;
  status_change: { from: string; from_label: string; to: string; to_label: string } | null;
  group_change: { from: string | null; to: string | null } | null;
  changes: TimelineChange[];
  created_at: string;
};

export type MacroPreviewResult = {
  status: string;
  priority: string | null;
  group_id: number | null;
  brand_id: number | null;
  assignee_id: number | null;
  ticket_form_id: number | null;
  tags: string[];
  field_values: { ticket_field_id: number; value: any }[];
  comments: { macro_id: number; macro_title: string; comment_body: string; comment_public: boolean }[];
};

export type Trigger = {
  id: number;
  zendesk_id: number;
  title: string;
  active: boolean;
  position: number;
  conditions: any;
  actions: any[];
};

export type Automation = {
  id: number;
  zendesk_id: number;
  title: string;
  active: boolean;
  position: number;
  conditions: any;
  actions: any[];
};

export type Group = {
  id: number;
  zendesk_id: number;
  name: string;
  description: string | null;
  is_public: boolean;
  default: boolean;
  deleted: boolean;
};

export type TicketField = {
  id: number;
  zendesk_id: number;
  type: string;
  title: string;
  semantic_key: string | null;
  required: boolean;
  active: boolean;
  position: number;
  custom_field_options: { name?: string; value?: string; raw_name?: string }[];
};

export type TicketForm = {
  id: number;
  zendesk_id: number;
  name: string;
  display_name: string | null;
  end_user_visible: boolean;
  active: boolean;
  ticket_field_ids: number[];
};

export type CustomStatus = {
  id: number;
  zendesk_id: number;
  status_category: string;
  agent_label: string;
  end_user_label: string | null;
  active: boolean;
};

export const api = {
  views: () => request<View[]>("/api/views?active_only=false"),
  view: (id: number) => request<View>(`/api/views/${id}`),
  viewTickets: (id: number) => request<Ticket[]>(`/api/views/${id}/tickets`),
  viewCounts: () => request<Record<string, number>>("/api/views/counts/bulk?active_only=false"),

  tickets: () => request<Ticket[]>("/api/tickets"),
  ticket: (id: number) => request<TicketDetail>(`/api/tickets/${id}`),
  createTicket: (payload: any) =>
    request<TicketDetail>("/api/tickets", { method: "POST", body: JSON.stringify(payload) }),
  updateTicket: (id: number, payload: any) =>
    request<TicketDetail>(`/api/tickets/${id}`, { method: "PATCH", body: JSON.stringify(payload) }),
  ticketTimeline: (id: number) => request<TimelineEvent[]>(`/api/tickets/${id}/timeline`),
  addComment: (id: number, payload: any) =>
    request(`/api/tickets/${id}/comments`, { method: "POST", body: JSON.stringify(payload) }),

  uploadAttachment: async (ticketId: number, file: File, agentId?: number) => {
    const form = new FormData();
    form.append("file", file);
    const qs = agentId != null ? `&agent_id=${agentId}` : "";
    const res = await fetch(`${API_URL}/api/attachments/upload?ticket_id=${ticketId}${qs}`, {
      method: "POST",
      body: form,
    });
    if (!res.ok) throw new Error(`upload failed: ${res.status}`);
    return res.json() as Promise<AttachmentMeta>;
  },
  attachmentUrl: (id: number) => `${API_URL}/api/attachments/${id}/file`,
  deleteAttachment: (id: number) => request<void>(`/api/attachments/${id}`, { method: "DELETE" }),

  aiRewrite: (text: string, mode: string) =>
    request<{ available: boolean; text: string | null; message: string }>("/api/ai/rewrite", {
      method: "POST",
      body: JSON.stringify({ text, mode }),
    }),

  macros: (activeOnly = false, agentId?: number, ticketId?: number) =>
    request<Macro[]>(
      `/api/macros?active_only=${activeOnly}${agentId != null ? `&agent_id=${agentId}` : ""}${
        ticketId != null ? `&ticket_id=${ticketId}` : ""
      }`
    ),
  macro: (id: number) => request<Macro>(`/api/macros/${id}`),
  macroTree: (activeOnly = false) =>
    request<ApiMacroFolderTree>(`/api/macros/tree?active_only=${activeOnly}`),
  applyMacro: (ticketId: number, macroId: number, agentId?: number) =>
    request<TicketDetail>(`/api/macros/apply/${ticketId}`, {
      method: "POST",
      body: JSON.stringify({ macro_id: macroId, agent_id: agentId }),
    }),
  previewMacros: (ticketId: number, macroIds: number[], agentId?: number) =>
    request<MacroPreviewResult>(`/api/macros/preview/${ticketId}`, {
      method: "POST",
      body: JSON.stringify({ macro_ids: macroIds, agent_id: agentId }),
    }),
  applyMacrosBatch: (ticketId: number, macroIds: number[], agentId?: number) =>
    request<TicketDetail>(`/api/macros/apply-batch/${ticketId}`, {
      method: "POST",
      body: JSON.stringify({ macro_ids: macroIds, agent_id: agentId }),
    }),
  createMacro: (payload: Partial<Macro>) =>
    request<Macro>("/api/macros", { method: "POST", body: JSON.stringify(payload) }),
  updateMacro: (id: number, payload: Partial<Macro>) =>
    request<Macro>(`/api/macros/${id}`, { method: "PATCH", body: JSON.stringify(payload) }),
  deleteMacro: (id: number) => request<void>(`/api/macros/${id}`, { method: "DELETE" }),

  triggers: (activeOnly = false) => request<Trigger[]>(`/api/triggers?active_only=${activeOnly}`),
  trigger: (id: number) => request<Trigger>(`/api/triggers/${id}`),
  createTrigger: (payload: Partial<Trigger>) =>
    request<Trigger>("/api/triggers", { method: "POST", body: JSON.stringify(payload) }),
  updateTrigger: (id: number, payload: Partial<Trigger>) =>
    request<Trigger>(`/api/triggers/${id}`, { method: "PATCH", body: JSON.stringify(payload) }),
  deleteTrigger: (id: number) => request<void>(`/api/triggers/${id}`, { method: "DELETE" }),

  automations: (activeOnly = false) => request<Automation[]>(`/api/automations?active_only=${activeOnly}`),
  automation: (id: number) => request<Automation>(`/api/automations/${id}`),
  createAutomation: (payload: Partial<Automation>) =>
    request<Automation>("/api/automations", { method: "POST", body: JSON.stringify(payload) }),
  updateAutomation: (id: number, payload: Partial<Automation>) =>
    request<Automation>(`/api/automations/${id}`, { method: "PATCH", body: JSON.stringify(payload) }),
  deleteAutomation: (id: number) => request<void>(`/api/automations/${id}`, { method: "DELETE" }),
  runAutomationsNow: () => request<any>("/api/automations/run", { method: "POST" }),

  createView: (payload: Partial<View>) =>
    request<View>("/api/views", { method: "POST", body: JSON.stringify(payload) }),
  updateView: (id: number, payload: Partial<View>) =>
    request<View>(`/api/views/${id}`, { method: "PATCH", body: JSON.stringify(payload) }),
  deleteView: (id: number) => request<void>(`/api/views/${id}`, { method: "DELETE" }),

  groups: (includeDeleted = false) =>
    request<Group[]>(`/api/groups${includeDeleted ? "?include_deleted=true" : ""}`),
  groupQueue: (groupId: number) => request<Ticket[]>(`/api/groups/${groupId}/queue`),
  createGroup: (payload: { name: string; description?: string; is_public?: boolean; default?: boolean }) =>
    request<Group>("/api/groups", { method: "POST", body: JSON.stringify(payload) }),
  updateGroup: (id: number, payload: Partial<{ name: string; description: string; is_public: boolean; default: boolean }>) =>
    request<Group>(`/api/groups/${id}`, { method: "PATCH", body: JSON.stringify(payload) }),
  deleteGroup: (id: number) => request<void>(`/api/groups/${id}`, { method: "DELETE" }),
  brands: () => request<any[]>("/api/brands"),
  ticketFields: () => request<TicketField[]>("/api/ticket-fields"),
  ticketField: (id: number) => request<TicketField>(`/api/ticket-fields/${id}`),
  ticketForms: () => request<TicketForm[]>("/api/ticket-forms"),
  ticketForm: (id: number) => request<TicketForm>(`/api/ticket-forms/${id}`),
  customStatuses: () => request<CustomStatus[]>("/api/custom-statuses"),
  users: (params?: { role?: string; search?: string; limit?: number; offset?: number }) => {
    const qs = new URLSearchParams();
    if (params?.role) qs.set("role", params.role);
    if (params?.search) qs.set("search", params.search);
    if (params?.limit) qs.set("limit", String(params.limit));
    if (params?.offset) qs.set("offset", String(params.offset));
    const suffix = qs.toString() ? `?${qs.toString()}` : "";
    return request<User[]>(`/api/users${suffix}`);
  },
  usersCount: (params?: { role?: string; search?: string }) => {
    const qs = new URLSearchParams();
    if (params?.role) qs.set("role", params.role);
    if (params?.search) qs.set("search", params.search);
    const suffix = qs.toString() ? `?${qs.toString()}` : "";
    return request<{ count: number }>(`/api/users/count${suffix}`);
  },
  organizations: () => request<any[]>("/api/organizations"),
  routingAttributes: () => request<{ id: number; zendesk_id: string; name: string; raw: any }[]>(
    "/api/routing-attributes"
  ),
  createUser: (payload: { name: string; email?: string; role?: string; tags?: string[] }) =>
    request<User>("/api/users", { method: "POST", body: JSON.stringify(payload) }),

  recentActivity: (limit = 10) => request<ActivityItem[]>(`/api/activity/recent?limit=${limit}`),
  ticketStats: (agentId?: number, groupId?: number) => {
    const qs = new URLSearchParams();
    if (agentId) qs.set("agent_id", String(agentId));
    if (groupId) qs.set("group_id", String(groupId));
    return request<{ mine_open: number; open_in_group: number; solved_by_me: number }>(
      `/api/tickets/stats?${qs.toString()}`
    );
  },

  findOrCreateUser: (payload: { name: string; email?: string | null; cpf?: string | null; cnpj?: string | null }) =>
    request<User>("/api/users/find-or-create", { method: "POST", body: JSON.stringify(payload) }),

  searchOrders: (q: string) =>
    request<CustomerLookup>(`/api/orders/search?q=${encodeURIComponent(q)}`),

  helpCenterCategories: () => request<HelpCenterCategory[]>("/api/help-center/categories"),
  helpCenterSections: (categoryId?: number) =>
    request<HelpCenterSection[]>(
      `/api/help-center/sections${categoryId ? `?category_id=${categoryId}` : ""}`
    ),
  helpCenterArticles: (params?: { sectionId?: number; search?: string }) => {
    const qs = new URLSearchParams();
    if (params?.sectionId) qs.set("section_id", String(params.sectionId));
    if (params?.search) qs.set("search", params.search);
    const suffix = qs.toString() ? `?${qs.toString()}` : "";
    return request<HelpCenterArticleListItem[]>(`/api/help-center/articles${suffix}`);
  },
  helpCenterArticle: (id: number) => request<HelpCenterArticle>(`/api/help-center/articles/${id}`),

  schedules: () => request<Schedule[]>("/api/schedules"),
  createSchedule: (payload: Partial<Schedule>) =>
    request<Schedule>("/api/schedules", { method: "POST", body: JSON.stringify(payload) }),
  updateSchedule: (id: number, payload: Partial<Schedule>) =>
    request<Schedule>(`/api/schedules/${id}`, { method: "PATCH", body: JSON.stringify(payload) }),
  deleteSchedule: (id: number) => request<void>(`/api/schedules/${id}`, { method: "DELETE" }),

  slaPolicies: () => request<SlaPolicy[]>("/api/sla-policies"),
  createSlaPolicy: (payload: Partial<SlaPolicy>) =>
    request<SlaPolicy>("/api/sla-policies", { method: "POST", body: JSON.stringify(payload) }),
  updateSlaPolicy: (id: number, payload: Partial<SlaPolicy>) =>
    request<SlaPolicy>(`/api/sla-policies/${id}`, { method: "PATCH", body: JSON.stringify(payload) }),
  deleteSlaPolicy: (id: number) => request<void>(`/api/sla-policies/${id}`, { method: "DELETE" }),
};

let _ticketFieldsByZendeskId: Promise<Map<number, TicketField>> | null = null;
export function ticketFieldsByZendeskId(): Promise<Map<number, TicketField>> {
  if (!_ticketFieldsByZendeskId) {
    _ticketFieldsByZendeskId = api.ticketFields().then((fields) => new Map(fields.map((f) => [f.zendesk_id, f])));
  }
  return _ticketFieldsByZendeskId;
}

export type User = {
  id: number;
  zendesk_id: number;
  name: string;
  email: string | null;
  role: string;
  active: boolean;
  default_group_id: number | null;
  tags: string[];
};

export type ActivityItem = {
  comment_id: number;
  ticket_id: number;
  ticket_subject: string | null;
  author_id: number | null;
  author_name: string;
  public: boolean;
  created_at: string;
};

export type Order = {
  order_id: string;
  order_type: "online" | "loja" | "site" | "marketplace" | string;
  channel: string;
  status: string;
  purchased_at: string;
  total: number;
};

export type CustomerInfo = {
  name: string;
  email: string | null;
  cpf: string | null;
  cnpj: string | null;
};

export type CustomerLookup = {
  query: string;
  query_type: "cpf" | "cnpj" | "email" | "order_number" | "unknown";
  customer: CustomerInfo | null;
  orders: Order[];
};

export type HelpCenterCategory = {
  id: number;
  zendesk_id: number;
  name: string;
  description: string | null;
  position: number;
  locale: string | null;
};

export type HelpCenterSection = {
  id: number;
  zendesk_id: number;
  category_id: number | null;
  name: string;
  description: string | null;
  position: number;
  locale: string | null;
};

export type HelpCenterArticleListItem = {
  id: number;
  zendesk_id: number;
  section_id: number | null;
  title: string;
  position: number;
  draft: boolean;
  promoted: boolean;
  vote_sum: number;
  vote_count: number;
  updated_at: string;
};

export type HelpCenterArticle = HelpCenterArticleListItem & {
  author_id: number | null;
  body: string | null;
  locale: string | null;
};

export type Schedule = {
  id: number;
  zendesk_id: number;
  name: string;
  time_zone: string;
  is_default: boolean;
  intervals: { day: string; start_time: number; end_time: number }[];
  holidays: any[];
};

export type SlaPolicy = {
  id: number;
  zendesk_id: number;
  title: string;
  position: number;
  active: boolean;
  filter_conditions: any;
  schedule_id: number | null;
  metrics: Record<string, Record<string, number>>;
};
