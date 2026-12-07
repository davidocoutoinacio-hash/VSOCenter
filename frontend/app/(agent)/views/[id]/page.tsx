"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { api, Ticket, View } from "@/lib/api";
import { Target, SlidersHorizontal, ChevronDown, Play, ArrowUpDown } from "lucide-react";

const STATUS_LABEL: Record<string, string> = {
  new: "Novo",
  open: "Aberto",
  pending: "Pendente",
  hold: "Em espera",
  solved: "Resolvido",
  closed: "Fechado",
};

const STATUS_PILL_COLOR: Record<string, string> = {
  new: "bg-amber-500",
  open: "bg-zdred",
  pending: "bg-yellow-500",
  hold: "bg-zdgray-900",
  solved: "bg-green-600",
  closed: "bg-zdgray-500",
};

function cellValue(ticket: Ticket, col: { id: string | number }) {
  switch (col.id) {
    case "ticket_id":
      return `#${ticket.id}`;
    case "custom_status_id":
      return (
        <span
          className={`inline-block rounded px-2 py-0.5 text-xs font-semibold text-white ${
            STATUS_PILL_COLOR[ticket.status] || "bg-zdgray-500"
          }`}
        >
          {STATUS_LABEL[ticket.status] || ticket.status}
        </span>
      );
    case "updated":
      return new Date(ticket.updated_at).toLocaleDateString("pt-BR", { day: "2-digit", month: "short" });
    case "created":
      return new Date(ticket.created_at).toLocaleDateString("pt-BR", { day: "2-digit", month: "short" });
    case "subject":
      return ticket.subject || ".";
    case "sla_next_breach_at":
      return "—";
    case "requester":
      return ticket.requester_id ?? "—";
    case "assignee":
      return ticket.assignee_id ?? "—";
    default:
      return "—";
  }
}

const PAGE_SIZE = 50;

export default function ViewDetailPage() {
  const params = useParams<{ id: string }>();
  const id = Number(params.id);
  const [view, setView] = useState<View | null>(null);
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [page, setPage] = useState(1);

  useEffect(() => {
    setPage(1);
    api.view(id).then(setView);
    api.viewTickets(id).then(setTickets);
  }, [id]);

  if (!view) return <div className="p-6 text-zdgray-700">Carregando…</div>;

  const columns: { id: string | number; title: string }[] = view.execution?.columns?.length
    ? view.execution.columns
    : [
        { id: "ticket_id", title: "ID" },
        { id: "custom_status_id", title: "Status do ticket" },
        { id: "updated", title: "Atualizado" },
        { id: "subject", title: "Assunto" },
        { id: "requester", title: "Solicitante" },
      ];

  const totalPages = Math.max(1, Math.ceil(tickets.length / PAGE_SIZE));
  const pageTickets = tickets.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  return (
    <div className="flex h-full flex-col bg-white">
      <div className="border-b border-zdgray-200 px-6 pb-3 pt-5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Target size={20} className="text-zdred" />
            <h1 className="text-xl text-zdgray-900">{view.title.includes("::") ? view.title.split("::")[1].trim() : view.title}</h1>
          </div>
          <div className="flex items-center gap-4">
            <button className="flex items-center gap-1 rounded border border-blue-600 px-3 py-1 text-sm font-medium text-blue-600 hover:bg-blue-50">
              Ações
              <ChevronDown size={14} />
            </button>
            <button className="flex items-center gap-1 text-sm font-medium text-blue-600 hover:underline">
              <Play size={14} fill="currentColor" />
              Play
            </button>
          </div>
        </div>
        <button className="mt-3 flex items-center gap-1.5 rounded border border-zdgray-300 px-2.5 py-1 text-xs font-medium text-zdgray-700 hover:bg-zdgray-50">
          <SlidersHorizontal size={13} />
          Filtrar
        </button>
        <div className="mt-3 text-xs text-zdgray-600">
          {tickets.length} tickets (Página {page} de {totalPages})
        </div>
      </div>

      <div className="flex-1 overflow-auto">
        <table className="w-full whitespace-nowrap text-sm">
          <thead className="sticky top-0 z-10 border-b border-zdgray-200 bg-white text-left text-xs text-zdgray-600">
            <tr>
              <th className="w-10 px-3 py-2">
                <input type="checkbox" />
              </th>
              {columns.map((c) => (
                <th key={String(c.id)} className="px-3 py-2 font-semibold">
                  <span className="flex items-center gap-1">
                    {c.title}
                    <ArrowUpDown size={11} className="text-zdgray-400" />
                  </span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {pageTickets.map((t) => (
              <tr key={t.id} className="border-b border-zdgray-100 hover:bg-zdgray-50">
                <td className="px-3 py-2">
                  <input type="checkbox" />
                </td>
                {columns.map((c) => (
                  <td key={String(c.id)} className="px-3 py-2 text-zdgray-800">
                    {c.id === "ticket_id" ? (
                      <Link href={`/tickets/${t.id}?from_view=${id}`} className="text-blue-600 hover:underline">
                        {cellValue(t, c)}
                      </Link>
                    ) : c.id === "subject" ? (
                      <Link href={`/tickets/${t.id}?from_view=${id}`} className="text-zdgray-900 hover:underline">
                        {cellValue(t, c)}
                      </Link>
                    ) : (
                      cellValue(t, c)
                    )}
                  </td>
                ))}
              </tr>
            ))}
            {pageTickets.length === 0 && (
              <tr>
                <td colSpan={columns.length + 1} className="px-3 py-10 text-center text-zdgray-500">
                  Nenhum ticket corresponde a esta view.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {totalPages > 1 && (
        <div className="flex items-center justify-end gap-2 border-t border-zdgray-200 px-6 py-2 text-sm">
          <button
            disabled={page <= 1}
            onClick={() => setPage((p) => p - 1)}
            className="rounded border border-zdgray-300 px-2 py-1 disabled:opacity-40"
          >
            Anterior
          </button>
          <span className="text-zdgray-600">
            {page} / {totalPages}
          </span>
          <button
            disabled={page >= totalPages}
            onClick={() => setPage((p) => p + 1)}
            className="rounded border border-zdgray-300 px-2 py-1 disabled:opacity-40"
          >
            Próxima
          </button>
        </div>
      )}
    </div>
  );
}
