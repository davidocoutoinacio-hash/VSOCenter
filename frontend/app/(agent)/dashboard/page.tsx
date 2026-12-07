"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Inbox as InboxIcon, Copy, PackageCheck } from "lucide-react";
import { api, Ticket, ActivityItem } from "@/lib/api";
import { useAgent } from "@/lib/session";

const STATUS_LABEL: Record<string, string> = {
  new: "Novo",
  open: "Aberto",
  pending: "Pendente",
  hold: "Em espera",
  solved: "Resolvido",
  closed: "Fechado",
};

const STATUS_SWATCH: Record<string, string> = {
  new: "bg-amber-500",
  open: "bg-zdred",
  pending: "bg-yellow-500",
  hold: "bg-zdgray-900",
  solved: "bg-zdgray-400",
  closed: "bg-zdgray-400",
};

function timeAgo(iso: string) {
  const diffMs = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return "agora mesmo";
  if (mins < 60) return `${mins} min atrás`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h atrás`;
  const days = Math.floor(hours / 24);
  return `${days}d atrás`;
}

export default function DashboardPage() {
  const { agent } = useAgent();
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [stats, setStats] = useState({ mine_open: 0, open_in_group: 0, solved_by_me: 0 });
  const [activity, setActivity] = useState<ActivityItem[]>([]);
  const [section, setSection] = useState<"mine" | "cc" | "done">("mine");

  useEffect(() => {
    api.tickets().then(setTickets).catch(() => setTickets([]));
    api.recentActivity(8).then(setActivity).catch(() => setActivity([]));
  }, []);

  useEffect(() => {
    if (agent) {
      api.ticketStats(agent.id, agent.default_group_id ?? undefined).then(setStats).catch(() => {});
    }
  }, [agent]);

  const mine = tickets.filter(
    (t) => t.assignee_id === agent?.id && ["new", "open", "pending", "hold"].includes(t.status)
  );
  const done = tickets.filter(
    (t) => t.assignee_id === agent?.id && ["solved", "closed"].includes(t.status)
  );
  const list = section === "mine" ? mine : section === "done" ? done : [];

  return (
    <div className="flex min-w-0 flex-1">
      <aside className="w-60 flex-shrink-0 border-r border-zdgray-200 bg-white px-4 py-5">
        <h1 className="mb-4 text-xl text-zdgray-900">Página inicial</h1>

        <div className="mb-4">
          <div className="mb-1 text-xs font-semibold uppercase tracking-wide text-zdgray-500">
            Seu trabalho
          </div>
          <button
            onClick={() => setSection("mine")}
            className={`flex w-full items-center gap-2 rounded px-2 py-1.5 text-left text-sm ${
              section === "mine" ? "bg-zdred text-white" : "text-zdgray-800 hover:bg-zdgray-50"
            }`}
          >
            <InboxIcon size={15} />
            Tickets
          </button>
        </div>

        <div className="mb-4">
          <div className="mb-1 text-xs font-semibold uppercase tracking-wide text-zdgray-500">
            Trabalho compartilhado
          </div>
          <button
            onClick={() => setSection("cc")}
            className={`flex w-full items-center gap-2 rounded px-2 py-1.5 text-left text-sm ${
              section === "cc" ? "bg-zdred text-white" : "text-zdgray-800 hover:bg-zdgray-50"
            }`}
          >
            <Copy size={15} />
            Em cópia (CC)
          </button>
        </div>

        <div>
          <div className="mb-1 text-xs font-semibold uppercase tracking-wide text-zdgray-500">
            Trabalho concluído
          </div>
          <button
            onClick={() => setSection("done")}
            className={`flex w-full items-center gap-2 rounded px-2 py-1.5 text-left text-sm ${
              section === "done" ? "bg-zdred text-white" : "text-zdgray-800 hover:bg-zdgray-50"
            }`}
          >
            <PackageCheck size={15} />
            Últimos 30 dias
          </button>
        </div>
      </aside>

      <main className="min-w-0 flex-1 overflow-y-auto bg-white px-8 py-5">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg text-zdgray-900">
            {section === "done" ? `${list.length}+ concluídos` : `${list.length}+ tickets`}
          </h2>
        </div>

        <div className="divide-y divide-zdgray-100 border-t border-zdgray-100">
          {list.map((t) => (
            <Link
              key={t.id}
              href={`/tickets/${t.id}`}
              className="flex gap-3 py-3 hover:bg-zdgray-50"
            >
              <div className="mt-0.5 h-8 w-8 flex-shrink-0 rounded-full bg-gradient-to-br from-zdgray-400 to-zdgray-600" />
              <div className="min-w-0 flex-1">
                <div className="truncate text-sm font-semibold text-zdgray-900">
                  {t.subject || "."}
                </div>
                <div className="mt-0.5 flex items-center gap-1.5 text-sm">
                  <span className={`h-2.5 w-2.5 flex-shrink-0 rounded-sm ${STATUS_SWATCH[t.status] || "bg-zdgray-400"}`} />
                  <span className="flex-shrink-0 font-medium text-zdgray-700">
                    {STATUS_LABEL[t.status] || t.status}
                  </span>
                  <span className="truncate text-zdgray-600">{t.description || "."}</span>
                </div>
                <div className="mt-0.5 text-xs text-zdgray-500">
                  {timeAgo(t.updated_at)} | #{t.id}
                </div>
              </div>
            </Link>
          ))}
          {list.length === 0 && section === "cc" && (
            <div className="flex flex-col items-center py-20 text-center">
              <svg width="90" height="90" viewBox="0 0 90 90" fill="none" className="mb-4 text-zdgray-300">
                <circle cx="45" cy="30" r="14" stroke="currentColor" strokeWidth="2" />
                <path d="M20 78c0-14 11-25 25-25s25 11 25 25" stroke="currentColor" strokeWidth="2" />
                <rect x="30" y="55" width="30" height="18" rx="2" stroke="currentColor" strokeWidth="2" />
              </svg>
              <div className="text-base font-medium text-zdgray-800">Sem trabalho em cópia (CC)</div>
              <div className="mt-1 text-sm text-zdgray-500">O seu trabalho em cópia (CC) aparecerá aqui.</div>
            </div>
          )}
          {list.length === 0 && section !== "cc" && (
            <div className="py-10 text-center text-sm text-zdgray-500">Nenhum ticket aqui.</div>
          )}
        </div>
      </main>

      <aside className="w-72 flex-shrink-0 space-y-4 border-l border-zdgray-200 bg-white p-4">
        <div className="rounded border border-zdgray-200 p-3">
          <div className="text-sm font-semibold text-zdgray-900">Estatísticas do ticket</div>
          <div className="text-xs text-zdgray-500">Esta semana</div>
          <div className="mt-3 flex gap-6">
            <div>
              <div className="text-xl font-semibold text-zdgray-900">0</div>
              <div className="text-xs text-zdgray-500">Bom</div>
            </div>
            <div>
              <div className="text-xl font-semibold text-zdgray-900">0</div>
              <div className="text-xs text-zdgray-500">Ruim</div>
            </div>
            <div>
              <div className="text-xl font-semibold text-zdgray-900">{stats.solved_by_me}</div>
              <div className="text-xs text-zdgray-500">Resolvido</div>
            </div>
          </div>
        </div>

        <div className="rounded border border-zdgray-200 p-3">
          <div className="text-sm font-semibold text-zdgray-900">Estatísticas de satisfação</div>
          <div className="text-xs text-zdgray-500">60 dias</div>
          <div className="mt-3 flex gap-6">
            <div>
              <div className="text-xl font-semibold text-zdgray-900">–</div>
              <div className="text-xs text-zdgray-500">Você</div>
            </div>
            <div>
              <div className="text-xl font-semibold text-zdgray-900">–</div>
              <div className="text-xs text-zdgray-500">Central de suporte</div>
            </div>
          </div>
        </div>

        <div className="rounded border border-zdgray-200 p-3">
          <div className="text-sm font-semibold text-zdgray-900">Tickets abertos</div>
          <div className="mt-2 text-2xl font-semibold text-zdgray-900">{stats.open_in_group}</div>
          <div className="text-xs text-zdgray-500">Seus grupos</div>
        </div>

        <div className="rounded border border-zdgray-200 p-3">
          <div className="mb-2 text-sm font-semibold text-zdgray-900">Atualizações</div>
          <div className="space-y-3">
            {activity.map((a) => (
              <div key={a.comment_id} className="text-xs">
                <Link href={`/tickets/${a.ticket_id}`} className="font-semibold text-blue-600 hover:underline">
                  {a.author_name}
                </Link>{" "}
                <span className="text-zdgray-700">
                  {a.public ? "comentou em" : "adicionou nota interna em"}{" "}
                </span>
                <Link href={`/tickets/${a.ticket_id}`} className="text-zdgray-900 hover:underline">
                  {a.ticket_subject || `#${a.ticket_id}`}
                </Link>
                <div className="mt-0.5 text-zdgray-400">{timeAgo(a.created_at)}</div>
              </div>
            ))}
            {activity.length === 0 && (
              <div className="text-xs text-zdgray-500">Sem atividade recente.</div>
            )}
          </div>
        </div>
      </aside>
    </div>
  );
}
