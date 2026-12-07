"use client";

import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import Link from "next/link";
import { ChevronRight, Clock, CheckCircle2, TrendingUp, Wand2, AlertTriangle } from "lucide-react";
import { api, Group } from "@/lib/api";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

const STATUS_LABEL: Record<string, string> = {
  new: "Novo",
  open: "Aberto",
  pending: "Pendente",
  hold: "Em espera",
  solved: "Resolvido",
  closed: "Fechado",
};

const PERIOD_LABEL: Record<string, string> = { day: "Dia", week: "Semana", month: "Mês", year: "Ano" };

type TicketsOpened = { period: string; series: { period: string; count: number }[] };
type StatusBreakdown = { breakdown: { status: string; count: number }[] };
type EscalatedCase = {
  id: number;
  subject: string | null;
  status: string;
  group_id: number | null;
  assignee_id: number | null;
  created_at: string;
  updated_at: string;
};

type Stats = {
  resolved_total: number;
  resolved_today: number;
  resolved_this_week: number;
  avg_handle_time_hours: number | null;
  top_groups: { name: string; count: number }[];
  top_macros: { name: string; count: number }[];
  top_tags: { name: string; count: number }[];
  resolved_per_day: { date: string; count: number }[];
};

type Summary = {
  id: number;
  ticket_id: number;
  subject: string | null;
  requester_name: string | null;
  assignee_name: string | null;
  group_name: string | null;
  priority: string | null;
  tags: string[];
  macro_titles: string[];
  resolution_note: string | null;
  resolution_summary: string;
  comment_count: number;
  handle_time_hours: number | null;
  resolved_at: string;
};

function StatCard({ label, value, icon: Icon }: { label: string; value: string | number; icon: any }) {
  return (
    <div className="rounded border border-zdgray-200 bg-white p-4">
      <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-zdgray-500">
        <Icon size={13} />
        {label}
      </div>
      <div className="mt-1 text-2xl font-semibold text-zdgray-900">{value}</div>
    </div>
  );
}

function TopList({ title, items }: { title: string; items: { name: string; count: number }[] }) {
  const max = Math.max(1, ...items.map((i) => i.count));
  return (
    <div className="rounded border border-zdgray-200 bg-white p-4">
      <div className="mb-3 text-xs font-semibold uppercase tracking-wide text-zdgray-500">{title}</div>
      {items.length === 0 && <div className="text-sm text-zdgray-400">Sem dados ainda.</div>}
      <div className="space-y-2">
        {items.map((i) => (
          <div key={i.name} className="text-sm">
            <div className="mb-0.5 flex items-center justify-between">
              <span className="truncate text-zdgray-700">{i.name}</span>
              <span className="ml-2 flex-shrink-0 text-zdgray-400">{i.count}</span>
            </div>
            <div className="h-1.5 rounded-full bg-zdgray-100">
              <div className="h-1.5 rounded-full bg-[#2563EB]" style={{ width: `${(i.count / max) * 100}%` }} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function SummaryRow({ s }: { s: Summary }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="border-b border-zdgray-100 last:border-0">
      <button onClick={() => setOpen((o) => !o)} className="flex w-full items-start justify-between gap-3 px-4 py-3 text-left hover:bg-zdgray-50">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <ChevronRight size={12} className={`flex-shrink-0 text-zdgray-400 transition-transform ${open ? "rotate-90" : ""}`} />
            <span className="truncate text-sm font-medium text-zdgray-900">
              #{s.ticket_id} {s.subject || "(sem assunto)"}
            </span>
          </div>
          <div className="ml-5 mt-0.5 text-xs text-zdgray-500">
            {s.assignee_name || "sem atendente"} · {s.group_name || "sem fila"}
            {s.handle_time_hours != null && ` · ${s.handle_time_hours.toFixed(1)}h`}
          </div>
        </div>
        <span className="flex-shrink-0 text-xs text-zdgray-400">{new Date(s.resolved_at).toLocaleString("pt-BR")}</span>
      </button>
      {open && (
        <div className="mx-4 mb-3 space-y-2 rounded border border-zdgray-100 bg-zdgray-50 p-3 text-xs text-zdgray-700">
          <p>{s.resolution_summary}</p>
          {s.macro_titles.length > 0 && (
            <div className="flex items-center gap-1.5">
              <Wand2 size={11} className="text-zdgray-400" />
              {s.macro_titles.map((t) => (t.includes("::") ? t.split("::").slice(-1)[0].trim() : t)).join(", ")}
            </div>
          )}
          {s.tags.length > 0 && <div className="text-zdgray-500">tags: {s.tags.join(", ")}</div>}
          <Link href={`/tickets/${s.ticket_id}`} className="inline-block font-medium text-[#2563EB] hover:underline">
            abrir ticket →
          </Link>
        </div>
      )}
    </div>
  );
}

export default function AnalystDashboard() {
  const { data: session } = useSession();
  const [stats, setStats] = useState<Stats | null>(null);
  const [summaries, setSummaries] = useState<Summary[] | null>(null);
  const [groups, setGroups] = useState<Group[]>([]);
  const [period, setPeriod] = useState<"day" | "week" | "month" | "year">("day");
  const [groupFilter, setGroupFilter] = useState<number | "">("");
  const [opened, setOpened] = useState<TicketsOpened | null>(null);
  const [statusBreakdown, setStatusBreakdown] = useState<StatusBreakdown | null>(null);
  const [escalated, setEscalated] = useState<EscalatedCase[] | null>(null);

  useEffect(() => {
    if (!session?.accessToken) return;
    const headers = { Authorization: `Bearer ${session.accessToken}` };
    fetch(`${API_URL}/api/analytics/stats`, { headers }).then((r) => r.json()).then(setStats).catch(() => setStats(null));
    fetch(`${API_URL}/api/analytics/resolved-summaries?limit=30`, { headers })
      .then((r) => r.json())
      .then(setSummaries)
      .catch(() => setSummaries([]));
    fetch(`${API_URL}/api/analytics/escalated-cases`, { headers })
      .then((r) => r.json())
      .then(setEscalated)
      .catch(() => setEscalated([]));
    api.groups().then(setGroups).catch(() => setGroups([]));
  }, [session?.accessToken]);

  useEffect(() => {
    if (!session?.accessToken) return;
    const headers = { Authorization: `Bearer ${session.accessToken}` };
    const groupQs = groupFilter !== "" ? `&group_id=${groupFilter}` : "";
    fetch(`${API_URL}/api/analytics/tickets-opened?period=${period}${groupQs}`, { headers })
      .then((r) => r.json())
      .then(setOpened)
      .catch(() => setOpened(null));
    fetch(`${API_URL}/api/analytics/status-breakdown?${groupFilter !== "" ? `group_id=${groupFilter}` : ""}`, { headers })
      .then((r) => r.json())
      .then(setStatusBreakdown)
      .catch(() => setStatusBreakdown(null));
  }, [session?.accessToken, period, groupFilter]);

  const groupNameById = new Map(groups.map((g) => [g.id, g.name]));
  const maxDay = Math.max(1, ...(stats?.resolved_per_day.map((d) => d.count) || [1]));
  const maxOpened = Math.max(1, ...(opened?.series.map((d) => d.count) || [1]));

  return (
    <div className="px-8 py-6">
      <h1 className="mb-1 text-xl font-semibold text-zdgray-900">Dashboard do analista</h1>
      <p className="mb-6 text-sm text-zdgray-500">
        Resumo extrativo (não gerado por IA) de todo ticket resolvido — assunto, fila, macros aplicadas, nota de
        resolução e tempo de atendimento.
      </p>

      <div className="mb-6 grid grid-cols-4 gap-4">
        <StatCard label="Resolvidos (total)" value={stats?.resolved_total ?? "…"} icon={CheckCircle2} />
        <StatCard label="Resolvidos hoje" value={stats?.resolved_today ?? "…"} icon={CheckCircle2} />
        <StatCard label="Resolvidos na semana" value={stats?.resolved_this_week ?? "…"} icon={TrendingUp} />
        <StatCard
          label="Tempo médio de atendimento"
          value={stats?.avg_handle_time_hours != null ? `${stats.avg_handle_time_hours.toFixed(1)}h` : "—"}
          icon={Clock}
        />
      </div>

      <div className="mb-3 flex items-center gap-3">
        <div className="flex overflow-hidden rounded border border-zdgray-200">
          {(["day", "week", "month", "year"] as const).map((p) => (
            <button
              key={p}
              onClick={() => setPeriod(p)}
              className={`px-3 py-1.5 text-xs font-medium ${
                period === p ? "bg-blue-600 text-white" : "bg-white text-zdgray-700 hover:bg-zdgray-50"
              }`}
            >
              {PERIOD_LABEL[p]}
            </button>
          ))}
        </div>
        <select
          value={groupFilter}
          onChange={(e) => setGroupFilter(e.target.value ? Number(e.target.value) : "")}
          className="rounded border border-zdgray-300 px-2 py-1.5 text-xs"
        >
          <option value="">Todos os setores</option>
          {groups.map((g) => (
            <option key={g.id} value={g.id}>
              {g.name}
            </option>
          ))}
        </select>
      </div>

      <div className="mb-6 grid grid-cols-3 gap-4">
        {statusBreakdown?.breakdown.map((s) => (
          <StatCard key={s.status} label={STATUS_LABEL[s.status] || s.status} value={s.count} icon={AlertTriangle} />
        ))}
        {statusBreakdown && statusBreakdown.breakdown.length === 0 && (
          <div className="col-span-3 text-sm text-zdgray-400">Sem tickets para este filtro.</div>
        )}
      </div>

      <div className="mb-6 rounded border border-zdgray-200 bg-white p-4">
        <div className="mb-3 text-xs font-semibold uppercase tracking-wide text-zdgray-500">
          Tickets abertos por {PERIOD_LABEL[period].toLowerCase()}
        </div>
        <div className="flex h-24 items-end gap-1.5">
          {opened?.series.map((d) => (
            <div key={d.period} className="group relative flex-1">
              <div
                className="rounded-t bg-emerald-500/70 transition-colors group-hover:bg-emerald-500"
                style={{ height: `${Math.max(4, (d.count / maxOpened) * 90)}px` }}
                title={`${d.period}: ${d.count}`}
              />
              <div className="mt-1 text-center text-[9px] text-zdgray-400">{d.period?.slice(5)}</div>
            </div>
          ))}
          {opened && opened.series.length === 0 && <div className="text-sm text-zdgray-400">Sem dados.</div>}
        </div>
      </div>

      <div className="mb-6 rounded border border-zdgray-200 bg-white p-4">
        <div className="mb-3 text-xs font-semibold uppercase tracking-wide text-zdgray-500">Resolvidos por dia (14 dias)</div>
        <div className="flex h-24 items-end gap-1.5">
          {stats?.resolved_per_day.map((d) => (
            <div key={d.date} className="group relative flex-1">
              <div
                className="rounded-t bg-[#2563EB]/70 transition-colors group-hover:bg-[#2563EB]"
                style={{ height: `${Math.max(4, (d.count / maxDay) * 90)}px` }}
              />
              <div className="mt-1 text-center text-[9px] text-zdgray-400">{d.date.slice(8)}</div>
            </div>
          ))}
        </div>
      </div>

      <div className="mb-6 grid grid-cols-3 gap-4">
        <TopList title="Filas com mais resoluções" items={stats?.top_groups || []} />
        <TopList title="Macros mais usadas" items={stats?.top_macros || []} />
        <TopList title="Tags mais frequentes" items={stats?.top_tags || []} />
      </div>

      <div className="rounded border border-zdgray-200 bg-white">
        <div className="border-b border-zdgray-100 px-4 py-3 text-xs font-semibold uppercase tracking-wide text-zdgray-500">
          Tickets resolvidos recentemente
        </div>
        {summaries && summaries.length === 0 && (
          <div className="px-4 py-8 text-center text-sm text-zdgray-400">Nenhum ticket resolvido ainda.</div>
        )}
        {summaries?.map((s) => (
          <SummaryRow key={s.id} s={s} />
        ))}
      </div>

      <div className="mt-6 rounded border border-zdgray-200 bg-white">
        <div className="flex items-center gap-1.5 border-b border-zdgray-100 px-4 py-3 text-xs font-semibold uppercase tracking-wide text-zdgray-500">
          <AlertTriangle size={13} />
          Casos escalados
        </div>
        {escalated && escalated.length === 0 && (
          <div className="px-4 py-8 text-center text-sm text-zdgray-400">Nenhum caso escalado no momento.</div>
        )}
        {escalated && escalated.length > 0 && (
          <table className="w-full text-sm">
            <thead className="text-left text-xs text-zdgray-500">
              <tr>
                <th className="px-4 py-2 font-semibold">Ticket</th>
                <th className="px-4 py-2 font-semibold">Status</th>
                <th className="px-4 py-2 font-semibold">Setor</th>
                <th className="px-4 py-2 font-semibold">Atualizado</th>
              </tr>
            </thead>
            <tbody>
              {escalated.map((t) => (
                <tr key={t.id} className="border-t border-zdgray-100 hover:bg-zdgray-50">
                  <td className="px-4 py-2">
                    <Link href={`/tickets/${t.id}`} className="text-blue-600 hover:underline">
                      #{t.id} {t.subject || "(sem assunto)"}
                    </Link>
                  </td>
                  <td className="px-4 py-2 text-zdgray-700">{STATUS_LABEL[t.status] || t.status}</td>
                  <td className="px-4 py-2 text-zdgray-700">{t.group_id ? groupNameById.get(t.group_id) || `#${t.group_id}` : "—"}</td>
                  <td className="px-4 py-2 text-zdgray-500">{new Date(t.updated_at).toLocaleString("pt-BR")}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
