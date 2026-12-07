"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { ChevronDown, ChevronUp, RefreshCw, PanelLeftClose, ExternalLink, Target, Hourglass, Inbox } from "lucide-react";
import { api, Group, View } from "@/lib/api";
import { useAgent } from "@/lib/session";

function groupTitle(title: string): { group: string; label: string } {
  const idx = title.indexOf("::");
  if (idx === -1) return { group: "", label: title.trim() };
  return { group: title.slice(0, idx).trim() || "Outras Views", label: title.slice(idx + 2).trim() };
}

function iconFor(label: string) {
  const l = label.toLowerCase();
  if (l.includes("pendente") || l.includes("espera")) return Hourglass;
  if (l.includes("aberto") || l.includes("meu")) return Target;
  return Inbox;
}

export default function ViewsSidebar() {
  const pathname = usePathname();
  const activeViewId = pathname?.startsWith("/views/") ? Number(pathname.split("/")[2]) : undefined;

  const { agent } = useAgent();
  const [views, setViews] = useState<View[]>([]);
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [collapsed, setCollapsed] = useState(false);
  const [closedGroups, setClosedGroups] = useState<Set<string>>(new Set());
  const [allGroups, setAllGroups] = useState<Group[]>([]);

  useEffect(() => {
    api.views().then(setViews).catch(() => setViews([]));
    api.viewCounts().then(setCounts).catch(() => setCounts({}));
    api.groups().then(setAllGroups).catch(() => setAllGroups([]));
  }, []);

  const myGroup = allGroups.find((g) => g.zendesk_id === agent?.default_group_id);

  const grouped = new Map<string, { view: View; count: number }[]>();
  const ungrouped: { view: View; count: number }[] = [];
  views.forEach((v) => {
    const { group } = groupTitle(v.title);
    const entry = { view: v, count: counts[String(v.id)] ?? 0 };
    if (!group) ungrouped.push(entry);
    else {
      if (!grouped.has(group)) grouped.set(group, []);
      grouped.get(group)!.push(entry);
    }
  });

  const toggleGroup = (g: string) => {
    setClosedGroups((prev) => {
      const next = new Set(prev);
      if (next.has(g)) next.delete(g);
      else next.add(g);
      return next;
    });
  };

  if (collapsed) {
    return (
      <div className="flex w-6 flex-shrink-0 items-start justify-center border-r border-zdgray-200 bg-white pt-3">
        <button onClick={() => setCollapsed(false)} title="Expandir" className="text-zdgray-500 hover:text-zdgray-900">
          <ChevronDown size={14} className="-rotate-90" />
        </button>
      </div>
    );
  }

  return (
    <aside className="flex w-72 flex-shrink-0 flex-col overflow-y-auto border-r border-zdgray-200 bg-white text-sm">
      <div className="flex items-center justify-between px-4 pb-2 pt-4">
        <h2 className="text-lg font-semibold text-zdgray-900">Visualizações</h2>
        <div className="flex items-center gap-2 text-zdgray-500">
          <button
            title="Atualizar"
            onClick={() => api.viewCounts().then(setCounts)}
            className="hover:text-zdgray-900"
          >
            <RefreshCw size={14} />
          </button>
          <button title="Recolher" onClick={() => setCollapsed(true)} className="hover:text-zdgray-900">
            <PanelLeftClose size={15} />
          </button>
        </div>
      </div>

      {myGroup && (
        <div className="border-b border-zdgray-100 px-4 pb-2">
          <Link
            href={`/fila/${myGroup.id}`}
            className={`flex items-center gap-2 rounded px-2 py-1.5 hover:bg-zdgray-50 ${
              pathname === `/fila/${myGroup.id}` ? "bg-zdgray-100 font-semibold text-zdgray-900" : "text-zdgray-800"
            }`}
          >
            <Inbox size={14} className="text-zdgray-400" />
            <span className="min-w-0 flex-1 truncate">Fila do meu setor — {myGroup.name}</span>
          </Link>
        </div>
      )}

      <div className="flex-1 pb-2">
        {[...grouped.entries()].map(([group, items]) => {
          const isClosed = closedGroups.has(group);
          const total = items.reduce((s, i) => s + i.count, 0);
          return (
            <div key={group}>
              <button
                onClick={() => toggleGroup(group)}
                className="flex w-full items-center justify-between px-4 py-1.5 text-left font-semibold text-zdgray-900 hover:bg-zdgray-50"
              >
                <span className="flex items-center gap-1">
                  {isClosed ? <ChevronUp size={13} className="rotate-180" /> : <ChevronDown size={13} />}
                  {group}
                </span>
                <span className="text-zdgray-500">{total}</span>
              </button>
              {!isClosed && (
                <ul>
                  {items.map(({ view, count }) => {
                    const label = groupTitle(view.title).label;
                    const Icon = iconFor(label);
                    const active = activeViewId === view.id;
                    return (
                      <li key={view.id}>
                        <Link
                          href={`/views/${view.id}`}
                          className={`flex items-center gap-2 px-4 py-1.5 pl-8 hover:bg-zdgray-50 ${
                            active ? "bg-zdgray-100 font-semibold text-zdgray-900" : "text-zdgray-800"
                          }`}
                        >
                          <Icon size={14} className={active ? "text-zdred" : "text-zdgray-400"} />
                          <span className="min-w-0 flex-1 truncate">{label}</span>
                          <span className="text-xs text-zdgray-500">{count}</span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          );
        })}

        {ungrouped.length > 0 && (
          <div className="mt-1 border-t border-zdgray-100 pt-1">
            <ul>
              {ungrouped.map(({ view, count }) => {
                const active = activeViewId === view.id;
                return (
                  <li key={view.id}>
                    <Link
                      href={`/views/${view.id}`}
                      className={`flex items-center justify-between px-4 py-1.5 hover:bg-zdgray-50 ${
                        active ? "bg-zdgray-100 font-semibold text-zdgray-900" : "text-zdgray-800"
                      }`}
                    >
                      <span className="min-w-0 flex-1 truncate">{groupTitle(view.title).label}</span>
                      <span className="text-xs text-zdgray-500">{count}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </div>

      <div className="border-t border-zdgray-100 px-4 py-3 text-sm">
        <a href="#" className="font-medium text-zdred hover:underline">
          Tickets suspensos
        </a>
        <div className="mt-2">
          <Link href="/admin/views" className="flex items-center gap-1 text-zdgray-600 hover:text-zdgray-900 hover:underline">
            Gerenciar visualizações
            <ExternalLink size={12} />
          </Link>
        </div>
      </div>
    </aside>
  );
}
