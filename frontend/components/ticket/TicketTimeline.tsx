"use client";

import { useEffect, useState } from "react";
import { Wand2, PlusCircle, RefreshCw, ArrowRight, ChevronRight } from "lucide-react";
import { api, TimelineEvent } from "@/lib/api";

const ACTION_LABEL: Record<string, string> = {
  "ticket.create": "Ticket criado",
  "ticket.update": "Ticket atualizado",
  "macro.applied": "Macro aplicada",
  "ticket.auto_reopen": "Reaberto automaticamente (cliente respondeu)",
};

const ACTION_ICON: Record<string, any> = {
  "ticket.create": PlusCircle,
  "ticket.update": RefreshCw,
  "macro.applied": Wand2,
  "ticket.auto_reopen": RefreshCw,
};

function formatValue(v: any): string {
  if (Array.isArray(v)) return v.join(", ");
  if (v === null || v === undefined || v === "") return "—";
  return String(v);
}

function EventRow({ event }: { event: TimelineEvent }) {
  const [open, setOpen] = useState(false);
  const Icon = ACTION_ICON[event.action] || RefreshCw;
  const macroLeaf = event.macro_title
    ? event.macro_title.includes("::")
      ? event.macro_title.split("::").slice(-1)[0].trim()
      : event.macro_title
    : null;
  const hasDetail = event.changes.length > 0;

  return (
    <div className="border-b border-zdgray-100">
      <button
        type="button"
        onClick={() => hasDetail && setOpen((o) => !o)}
        className={`flex w-full items-start gap-3 py-3 text-left ${hasDetail ? "cursor-pointer hover:bg-zdgray-50" : "cursor-default"}`}
      >
        <div className="mt-0.5 flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full bg-zdgray-100 text-zdgray-500">
          <Icon size={13} />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-medium text-zdgray-900">
              {ACTION_LABEL[event.action] || event.action}
              {macroLeaf && <span className="font-normal text-zdgray-600"> — {macroLeaf}</span>}
            </span>
            <span className="flex-shrink-0 text-xs text-zdgray-400">
              {new Date(event.created_at).toLocaleString("pt-BR")}
            </span>
          </div>
          <div className="mt-0.5 flex items-center gap-1.5 text-xs text-zdgray-500">
            <span>por {event.actor_name}</span>
            {event.status_change && (
              <span className="flex items-center gap-1">
                · <span className="rounded bg-zdgray-100 px-1 py-0.5">{event.status_change.from_label}</span>
                <ArrowRight size={10} />
                <span className="rounded bg-blue-100 px-1 py-0.5 text-blue-800">{event.status_change.to_label}</span>
              </span>
            )}
            {event.group_change && (event.group_change.from || event.group_change.to) && (
              <span className="flex items-center gap-1">
                · fila <span className="rounded bg-zdgray-100 px-1 py-0.5">{event.group_change.from || "—"}</span>
                <ArrowRight size={10} />
                <span className="rounded bg-emerald-100 px-1 py-0.5 text-emerald-800">{event.group_change.to || "—"}</span>
              </span>
            )}
          </div>
          {hasDetail && (
            <div className="mt-1 flex items-center gap-1 text-xs text-blue-600">
              <ChevronRight size={11} className={`transition-transform ${open ? "rotate-90" : ""}`} />
              {open ? "ocultar detalhes" : `ver todas as alterações (${event.changes.length})`}
            </div>
          )}
        </div>
      </button>
      {open && hasDetail && (
        <div className="ml-9 mb-3 space-y-1 rounded border border-zdgray-100 bg-zdgray-50 p-2.5">
          {event.changes.map((c, i) => (
            <div key={i} className="flex items-start justify-between gap-3 text-xs">
              <span className="flex-shrink-0 text-zdgray-500">{c.label}</span>
              <span className="text-right text-zdgray-800">{formatValue(c.value)}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default function TicketTimeline({ ticketId }: { ticketId: number }) {
  const [events, setEvents] = useState<TimelineEvent[] | null>(null);

  useEffect(() => {
    api
      .ticketTimeline(ticketId)
      .then(setEvents)
      .catch(() => setEvents([]));
  }, [ticketId]);

  if (events === null) {
    return <div className="flex-1 px-6 py-4 text-sm text-zdgray-500">Carregando linha do tempo…</div>;
  }

  return (
    <div className="flex-1 space-y-1 overflow-y-auto px-6 py-4">
      <div className="mb-2 text-xs font-semibold uppercase tracking-wide text-zdgray-500">
        Linha do tempo — macros e mudanças de status
      </div>
      {events.length === 0 && (
        <div className="py-6 text-center text-sm text-zdgray-500">Nenhum evento registrado ainda.</div>
      )}
      {events.map((e) => (
        <EventRow key={e.id} event={e} />
      ))}
    </div>
  );
}
