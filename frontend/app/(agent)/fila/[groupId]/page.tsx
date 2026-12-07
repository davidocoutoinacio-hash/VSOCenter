"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { api, Group, Ticket } from "@/lib/api";
import { Inbox } from "lucide-react";

const STATUS_LABEL: Record<string, string> = {
  new: "Novo",
  open: "Aberto",
  pending: "Pendente",
  hold: "Em espera",
};
const STATUS_DOT: Record<string, string> = {
  new: "bg-zdgray-400",
  open: "bg-red-500",
  pending: "bg-blue-500",
  hold: "bg-black",
};

export default function SectorQueuePage() {
  const params = useParams<{ groupId: string }>();
  const groupId = Number(params.groupId);
  const [group, setGroup] = useState<Group | null>(null);
  const [tickets, setTickets] = useState<Ticket[] | null>(null);

  useEffect(() => {
    setTickets(null);
    api
      .groups()
      .then((all) => setGroup(all.find((g) => g.id === groupId) || null))
      .catch(() => setGroup(null));
    api
      .groupQueue(groupId)
      .then(setTickets)
      .catch(() => setTickets([]));
  }, [groupId]);

  return (
    <div className="px-8 py-6">
      <div className="mb-1 flex items-center gap-2">
        <Inbox size={18} className="text-zdgray-500" />
        <h1 className="text-xl font-semibold text-zdgray-900">Fila do setor — {group?.name ?? "…"}</h1>
      </div>
      <p className="mb-6 text-sm text-zdgray-500">
        Tickets abertos atribuídos a este setor, mais recentemente roteados primeiro. Fila própria do sistema —
        independente das views importadas do Zendesk.
      </p>

      <div className="overflow-hidden rounded border border-zdgray-200 bg-white">
        <table className="w-full text-sm">
          <thead className="border-b border-zdgray-200 bg-zdgray-50 text-left text-xs font-semibold uppercase tracking-wide text-zdgray-500">
            <tr>
              <th className="px-4 py-2">Ticket</th>
              <th className="px-4 py-2">Status</th>
              <th className="px-4 py-2">Prioridade</th>
              <th className="px-4 py-2">Atribuído</th>
              <th className="px-4 py-2">Roteado em</th>
            </tr>
          </thead>
          <tbody>
            {tickets?.map((t) => (
              <tr key={t.id} className="border-b border-zdgray-100 last:border-0 hover:bg-zdgray-50">
                <td className="px-4 py-2">
                  <Link href={`/tickets/${t.id}`} className="text-zdgray-900 hover:underline">
                    #{t.id} {t.subject || "(sem assunto)"}
                  </Link>
                </td>
                <td className="px-4 py-2">
                  <span className="flex items-center gap-1.5">
                    <span className={`h-2 w-2 rounded-full ${STATUS_DOT[t.status] || "bg-zdgray-300"}`} />
                    {STATUS_LABEL[t.status] || t.status}
                  </span>
                </td>
                <td className="px-4 py-2 text-zdgray-600">{t.priority || "—"}</td>
                <td className="px-4 py-2 text-zdgray-600">{t.assignee_id ?? "—"}</td>
                <td className="px-4 py-2 text-zdgray-500">{new Date(t.updated_at).toLocaleString("pt-BR")}</td>
              </tr>
            ))}
            {tickets && tickets.length === 0 && (
              <tr>
                <td colSpan={5} className="px-4 py-6 text-center text-sm text-zdgray-400">
                  Nenhum ticket em aberto na fila deste setor no momento.
                </td>
              </tr>
            )}
            {tickets === null && (
              <tr>
                <td colSpan={5} className="px-4 py-6 text-center text-sm text-zdgray-400">
                  Carregando…
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
