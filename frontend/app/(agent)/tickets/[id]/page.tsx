"use client";

import { useEffect, useRef, useState } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { useSession } from "next-auth/react";
import { api, ApiError, TicketDetail, Group, AttachmentMeta, CustomerInfo, ticketFieldsByZendeskId } from "@/lib/api";
import { useAgent } from "@/lib/session";
import CommentThread from "@/components/ticket/CommentThread";
import TicketTimeline from "@/components/ticket/TicketTimeline";
import Composer from "@/components/ticket/Composer";
import TicketPropertiesPanel, { TicketDraft } from "@/components/ticket/TicketPropertiesPanel";
import AppsPanel from "@/components/ticket/AppsPanel";
import MacroPicker from "@/components/macros/MacroPicker";
import { SYSTEM_FIELD_TYPES } from "@/components/ticket/CustomFieldsList";

const PRIVILEGED_ROLES = new Set(["admin", "supervisor", "coordenador", "gerente_operacao"]);
import StatusSelect, { useStatusOptions } from "@/components/ticket/StatusSelect";
import { ChevronDown, CheckCircle2, X, Clock, MessageSquare } from "lucide-react";

export default function TicketDetailPage() {
  const params = useParams<{ id: string }>();
  const searchParams = useSearchParams();
  const fromView = searchParams.get("from_view");
  const router = useRouter();
  const ticketId = Number(params.id);
  const { agent } = useAgent();
  const { data: session } = useSession();

  const [ticket, setTicket] = useState<TicketDetail | null>(null);
  const [draft, setDraft] = useState<TicketDraft | null>(null);
  const [fieldValues, setFieldValues] = useState<Record<number, any>>({});
  const [reply, setReply] = useState("");
  const [replyPublic, setReplyPublic] = useState(false);
  const [submitStatus, setSubmitStatus] = useState("open");
  const [saving, setSaving] = useState(false);
  const [subjectDraft, setSubjectDraft] = useState("");
  const [savingSubject, setSavingSubject] = useState(false);
  const [attachments, setAttachments] = useState<AttachmentMeta[]>([]);
  const [showTimeline, setShowTimeline] = useState(false);
  const [afterSubmit, setAfterSubmit] = useState<"stay" | "next">(fromView ? "next" : "stay");
  const [groups, setGroups] = useState<Group[]>([]);
  const [routedNotice, setRoutedNotice] = useState<string | null>(null);
  const [stagedMacros, setStagedMacros] = useState<{ id: number; title: string }[]>([]);
  const [previewing, setPreviewing] = useState(false);
  const [macroError, setMacroError] = useState<string | null>(null);
  const [missingFieldIds, setMissingFieldIds] = useState<Set<number>>(new Set());
  const lastAutoReplyRef = useRef("");
  const statusOptions = useStatusOptions();

  useEffect(() => {
    api.groups().then(setGroups).catch(() => setGroups([]));
  }, []);

  const load = async () => {
    const t = await api.ticket(ticketId);
    setTicket(t);
    setSubmitStatus(t.status || "open");
    setSubjectDraft(t.subject || "");
    setDraft({
      brand_id: t.brand_id,
      requester_id: t.requester_id,
      assignee_id: t.assignee_id,
      group_id: t.group_id,
      ticket_form_id: t.ticket_form_id,
      cc: "",
    });
    const fv: Record<number, any> = {};
    t.field_values.forEach((v) => (fv[v.ticket_field_id] = v.value));
    setFieldValues(fv);
  };

  useEffect(() => {
    load();
  }, [ticketId]);

  if (!ticket || !draft) {
    return <div className="flex-1 p-6 text-zdgray-700">Carregando ticket…</div>;
  }

  const runPreview = async (macros: { id: number; title: string }[]) => {
    if (!ticket) return;
    if (macros.length === 0) {
      setDraft({
        brand_id: ticket.brand_id,
        requester_id: ticket.requester_id,
        assignee_id: ticket.assignee_id,
        group_id: ticket.group_id,
        ticket_form_id: ticket.ticket_form_id,
        cc: draft?.cc || "",
      });
      setSubmitStatus(ticket.status || "open");
      const fv: Record<number, any> = {};
      ticket.field_values.forEach((v) => (fv[v.ticket_field_id] = v.value));
      setFieldValues(fv);
      if (reply === lastAutoReplyRef.current) setReply("");
      lastAutoReplyRef.current = "";
      return;
    }
    setPreviewing(true);
    try {
      const result = await api.previewMacros(ticket.id, macros.map((m) => m.id), agent?.id);
      setSubmitStatus(result.status);
      setDraft((d) =>
        d
          ? {
              ...d,
              brand_id: result.brand_id,
              assignee_id: result.assignee_id,
              group_id: result.group_id,
              ticket_form_id: result.ticket_form_id,
            }
          : d
      );
      const fv: Record<number, any> = {};
      result.field_values.forEach((v) => (fv[v.ticket_field_id] = v.value));
      setFieldValues((prev) => ({ ...prev, ...fv }));

      const autoText = result.comments.map((c) => c.comment_body).join("<br><br>");
      if (autoText) {
        if (reply === lastAutoReplyRef.current) setReply(autoText);
        lastAutoReplyRef.current = autoText;
        const lastComment = result.comments[result.comments.length - 1];
        if (lastComment) setReplyPublic(lastComment.comment_public);
      }
    } finally {
      setPreviewing(false);
    }
  };

  const handleStageMacro = async (macroId: number, macroTitle: string) => {
    if (stagedMacros.some((m) => m.id === macroId)) return;
    setMacroError(null);
    const next = [...stagedMacros, { id: macroId, title: macroTitle }];
    setStagedMacros(next);
    try {
      await runPreview(next);
    } catch (err) {
      setStagedMacros(stagedMacros);
      await runPreview(stagedMacros).catch(() => {});
      setMacroError(
        err instanceof ApiError && err.status === 403
          ? `"${macroTitle}" não pode ser aplicada: fora do grupo permitido para este agente/ticket.`
          : `Não foi possível aplicar "${macroTitle}": ${err instanceof ApiError ? err.detail : "erro inesperado"}.`
      );
    }
  };

  const handleUnstageMacro = async (macroId: number) => {
    setMacroError(null);
    const next = stagedMacros.filter((m) => m.id !== macroId);
    setStagedMacros(next);
    await runPreview(next).catch(() => {});
  };

  const handleSubmit = async () => {
    setSaving(true);
    setMacroError(null);
    setMissingFieldIds(new Set());
    try {
      if (draft.ticket_form_id) {
        const form = await api.ticketForm(draft.ticket_form_id);
        const byId = await ticketFieldsByZendeskId();
        const formFields = form.ticket_field_ids.map((id) => byId.get(id)).filter(Boolean) as {
          id: number;
          title: string;
          required: boolean;
          type: string;
        }[];
        const missing = formFields.filter(
          (f) => f.required && !SYSTEM_FIELD_TYPES.has(f.type) && !fieldValues[f.id] && fieldValues[f.id] !== 0
        );
        if (missing.length > 0) {
          setMissingFieldIds(new Set(missing.map((f) => f.id)));
          setMacroError(`Preencha os campos obrigatórios antes de enviar: ${missing.map((f) => f.title).join(", ")}.`);
          setSaving(false);
          return;
        }
      }
      if (stagedMacros.length > 0) {
        await api.applyMacrosBatch(ticket.id, stagedMacros.map((m) => m.id), agent?.id);
      }
      const field_values = Object.entries(fieldValues).map(([id, value]) => ({
        ticket_field_id: Number(id),
        value,
      }));
      await api.updateTicket(ticket.id, {
        agent_id: agent?.id,
        status: submitStatus,
        brand_id: draft.brand_id,
        requester_id: draft.requester_id,
        assignee_id: draft.assignee_id,
        group_id: draft.group_id,
        ticket_form_id: draft.ticket_form_id,
        field_values,
      });
      const replyText = reply.replace(/<[^>]*>/g, "").trim();
      if (replyText || attachments.length > 0) {
        await api.addComment(ticket.id, {
          body: reply,
          public: replyPublic,
          author_id: agent?.id,
          attachment_ids: attachments.map((a) => a.id),
        });
        setReply("");
        setAttachments([]);
        setReplyPublic(false);
      }
      if (stagedMacros.length > 0) {
        const groupName = groups.find((g) => g.id === draft.group_id)?.name;
        const label = statusOptions.find((s) => s.status_category === submitStatus)?.agent_label || submitStatus;
        setRoutedNotice(
          `${stagedMacros.length > 1 ? `${stagedMacros.length} macros aplicadas` : `Macro "${stagedMacros[0].title}" aplicada`} — status: ${label}${
            groupName ? ` · encaminhado para a fila ${groupName}` : ""
          }.`
        );
      }
      setStagedMacros([]);
      lastAutoReplyRef.current = "";
      if (afterSubmit === "next") {
        router.push(fromView ? `/views/${fromView}` : "/dashboard");
      } else {
        await load();
      }
    } catch (err) {
      setMacroError(
        err instanceof ApiError ? `Não foi possível enviar: ${err.detail}.` : "Não foi possível enviar. Tente novamente."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleSaveSubject = async () => {
    const trimmed = subjectDraft.trim();
    if (trimmed === (ticket.subject || "")) return;
    setSavingSubject(true);
    try {
      const updated = await api.updateTicket(ticket.id, { agent_id: agent?.id, subject: trimmed });
      setTicket(updated);
    } finally {
      setSavingSubject(false);
    }
  };

  const handleLinkOrder = async (orderId: string, customer: CustomerInfo | null) => {
    const tags = Array.from(new Set([...(ticket.tags || []), `pedido:${orderId}`]));
    let requester_id = draft.requester_id;
    if (customer?.email) {
      const user = await api.findOrCreateUser({
        name: customer.name,
        email: customer.email,
        cpf: customer.cpf,
        cnpj: customer.cnpj,
      });
      requester_id = user.id;
    }
    await api.updateTicket(ticket.id, { agent_id: agent?.id, tags, requester_id });
    setDraft((d) => (d ? { ...d, requester_id } : d));
    await load();
  };

  const label = statusOptions.find((s) => s.status_category === submitStatus)?.agent_label || submitStatus;
  const isPrivileged = !!session?.staffRole && PRIVILEGED_ROLES.has(session.staffRole);
  const groupLocked = ticket.status !== "new" && !isPrivileged;

  return (
    <>
      <TicketPropertiesPanel
        draft={draft}
        ticketStatus={ticket.status}
        groupLocked={groupLocked}
        missingFieldIds={missingFieldIds}
        onChange={(patch) => setDraft((d) => (d ? { ...d, ...patch } : d))}
        fieldValues={fieldValues}
        onFieldChange={(id, value) => setFieldValues((v) => ({ ...v, [id]: value }))}
      />

      <div className="flex min-w-0 flex-1 flex-col bg-white">
        <div className="border-b border-zdgray-200 px-6 py-3">
          <div className="flex items-center gap-2 text-xs text-zdgray-500">
            <span>Ticket #{ticket.id}</span>
            {savingSubject && <span className="text-zdgray-400">salvando…</span>}
          </div>
          <div className="flex items-center gap-2">
            <input
              value={subjectDraft}
              onChange={(e) => setSubjectDraft(e.target.value)}
              onBlur={handleSaveSubject}
              onKeyDown={(e) => {
                if (e.key === "Enter") (e.target as HTMLInputElement).blur();
              }}
              placeholder="(sem assunto)"
              className="w-full min-w-0 flex-1 rounded border border-transparent bg-transparent text-sm font-semibold text-zdgray-900 outline-none hover:border-zdgray-200 focus:border-blue-400 focus:bg-white"
            />
            <button
              type="button"
              title={showTimeline ? "Ver conversa" : "Ver linha do tempo (macros e mudanças de status)"}
              onClick={() => setShowTimeline((v) => !v)}
              className={`flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full ${
                showTimeline ? "bg-blue-100 text-blue-700" : "text-zdgray-400 hover:bg-zdgray-100 hover:text-zdgray-700"
              }`}
            >
              {showTimeline ? <MessageSquare size={16} /> : <Clock size={16} />}
            </button>
          </div>
        </div>

        {routedNotice && (
          <div className="flex items-start justify-between gap-2 border-b border-emerald-200 bg-emerald-50 px-6 py-2 text-sm text-emerald-800">
            <span className="flex items-start gap-2">
              <CheckCircle2 size={16} className="mt-0.5 flex-shrink-0" />
              {routedNotice}
            </span>
            <button onClick={() => setRoutedNotice(null)} className="flex-shrink-0 text-emerald-600 hover:text-emerald-900">
              <X size={14} />
            </button>
          </div>
        )}

        {macroError && (
          <div className="flex items-start justify-between gap-2 border-b border-red-200 bg-red-50 px-6 py-2 text-sm text-red-800">
            <span>{macroError}</span>
            <button onClick={() => setMacroError(null)} className="flex-shrink-0 text-red-600 hover:text-red-900">
              <X size={14} />
            </button>
          </div>
        )}

        {showTimeline ? <TicketTimeline ticketId={ticket.id} /> : <CommentThread ticket={ticket} />}

        {stagedMacros.length > 0 && (
          <div className="border-t border-blue-200 bg-blue-50 px-6 py-2">
            <div className="mb-1 text-xs font-semibold text-blue-800">
              {previewing ? "Recalculando prévia…" : "Macros selecionadas — só serão aplicadas ao Enviar"}
            </div>
            <div className="flex flex-wrap gap-1.5">
              {stagedMacros.map((m) => (
                <span
                  key={m.id}
                  className="flex items-center gap-1.5 rounded-full border border-blue-300 bg-white px-2.5 py-1 text-xs text-blue-800"
                >
                  {m.title.includes("::") ? m.title.split("::").slice(-1)[0].trim() : m.title}
                  <button onClick={() => handleUnstageMacro(m.id)} className="text-blue-400 hover:text-red-600">
                    <X size={11} />
                  </button>
                </span>
              ))}
            </div>
          </div>
        )}

        <div className="border-t border-zdgray-200">
          <Composer
            value={reply}
            onChange={setReply}
            isPublic={replyPublic}
            onModeChange={setReplyPublic}
            placeholder={replyPublic ? "Escreva uma resposta pública…" : "Escreva uma nota interna…"}
            ticketId={ticket.id}
            attachments={attachments}
            onAttachmentsChange={setAttachments}
          />
        </div>

        <div className="flex items-center justify-between border-t border-zdgray-200 bg-white px-4 py-2">
          <MacroPicker ticketId={ticketId} onApply={handleStageMacro} />
          <div className="flex items-center gap-2">
            <select
              value={afterSubmit}
              onChange={(e) => setAfterSubmit(e.target.value as "stay" | "next")}
              className="rounded border border-zdgray-300 px-2 py-1.5 text-sm text-zdgray-700"
            >
              <option value="stay">Permanecer no ticket</option>
              <option value="next">Ir para próxima visualização</option>
            </select>
            <StatusSelect value={submitStatus} onChange={setSubmitStatus} />
            <button
              disabled={saving}
              onClick={handleSubmit}
              className="flex items-center gap-1 rounded bg-zdgray-900 px-4 py-1.5 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-50"
            >
              {saving ? "Enviando…" : `Enviar como ${label}`}
              <ChevronDown size={14} />
            </button>
          </div>
        </div>
      </div>

      <AppsPanel onLinkOrder={handleLinkOrder} />
    </>
  );
}
