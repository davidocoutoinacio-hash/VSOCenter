"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";
import { useAgent } from "@/lib/session";
import Composer from "@/components/ticket/Composer";
import TicketPropertiesPanel, { TicketDraft } from "@/components/ticket/TicketPropertiesPanel";
import AppsPanel from "@/components/ticket/AppsPanel";
import StatusSelect, { useStatusOptions } from "@/components/ticket/StatusSelect";
import { ChevronDown, Zap } from "lucide-react";

export default function NewTicketPage() {
  const router = useRouter();
  const { agent } = useAgent();
  const statusOptions = useStatusOptions();

  const [subject, setSubject] = useState("");
  const [description, setDescription] = useState("");
  const [internalNote, setInternalNote] = useState("");
  const [noteMode, setNoteMode] = useState<"public" | "internal">("internal");
  const [draft, setDraft] = useState<TicketDraft>({
    brand_id: null,
    requester_id: null,
    assignee_id: null,
    group_id: null,
    ticket_form_id: null,
    cc: "",
  });
  const [fieldValues, setFieldValues] = useState<Record<number, any>>({});
  const [status, setStatus] = useState("open");
  const [saving, setSaving] = useState(false);
  const [pendingOrderTags, setPendingOrderTags] = useState<string[]>([]);

  const handleSubmit = async () => {
    setSaving(true);
    try {
      const field_values = Object.entries(fieldValues).map(([id, value]) => ({
        ticket_field_id: Number(id),
        value,
      }));
      const created = await api.createTicket({
        subject,
        description,
        status,
        brand_id: draft.brand_id,
        requester_id: draft.requester_id,
        assignee_id: draft.assignee_id ?? agent?.id ?? null,
        group_id: draft.group_id,
        ticket_form_id: draft.ticket_form_id,
        tags: pendingOrderTags,
        field_values,
      });
      if (internalNote.trim()) {
        await api.addComment(created.id, { body: internalNote, public: false, author_id: agent?.id });
      }
      router.push(`/tickets/${created.id}`);
    } finally {
      setSaving(false);
    }
  };

  const label = statusOptions.find((s) => s.status_category === status)?.agent_label || status;

  return (
    <>
      <TicketPropertiesPanel
        draft={draft}
        onChange={(patch) => setDraft((d) => ({ ...d, ...patch }))}
        fieldValues={fieldValues}
        onFieldChange={(id, value) => setFieldValues((v) => ({ ...v, [id]: value }))}
      />

      <div className="flex min-w-0 flex-1 flex-col bg-white">
        <div className="border-b border-zdgray-200 px-4 py-2">
          <input
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            placeholder="Assunto"
            className="w-full text-lg text-zdgray-900 outline-none placeholder:text-zdgray-400"
          />
        </div>

        <textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Descreva a solicitação do cliente…"
          className="min-h-[220px] flex-1 resize-none px-4 py-3 text-sm text-zdgray-900 outline-none"
        />

        <div className="border-t border-zdgray-200">
          <Composer
            value={internalNote}
            onChange={setInternalNote}
            isPublic={noteMode === "public"}
            onModeChange={(pub) => setNoteMode(pub ? "public" : "internal")}
            placeholder="Observação interna (opcional, adicionada junto com a criação)…"
            minHeight="h-24"
          />
        </div>

        <div className="flex items-center justify-between border-t border-zdgray-200 bg-white px-4 py-2">
          <button
            disabled
            title="Disponível depois de criar o ticket"
            className="flex items-center gap-1.5 rounded border border-zdgray-200 px-3 py-1.5 text-sm text-zdgray-400"
          >
            <Zap size={14} />
            Aplicar macro
          </button>
          <div className="flex items-center gap-2">
            <select className="rounded border border-zdgray-300 px-2 py-1.5 text-sm text-zdgray-700" disabled>
              <option>Permanecer no ticket</option>
            </select>
            <StatusSelect value={status} onChange={setStatus} />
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

      <AppsPanel onLinkOrder={(orderId) => setPendingOrderTags((t) => [...t, `pedido:${orderId}`])} />
    </>
  );
}
