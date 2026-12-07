"use client";

import { useEffect, useMemo, useState } from "react";
import { useSession } from "next-auth/react";
import { Search, Check, Plus } from "lucide-react";
import type { Macro } from "@/lib/api";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

type Member = { id: number; name: string; email: string | null };
type Grant = { id: number; user_id: number; macro_id: number };

export default function TeamMacroGrants() {
  const { data: session } = useSession();
  const [members, setMembers] = useState<Member[]>([]);
  const [selectedMember, setSelectedMember] = useState<number | null>(null);
  const [allMacros, setAllMacros] = useState<Macro[]>([]);
  const [grants, setGrants] = useState<Grant[]>([]);
  const [query, setQuery] = useState("");

  const headers = session?.accessToken ? { Authorization: `Bearer ${session.accessToken}` } : undefined;

  useEffect(() => {
    if (!headers) return;
    fetch(`${API_URL}/api/team/members`, { headers })
      .then((r) => r.json())
      .then(setMembers)
      .catch(() => setMembers([]));
    fetch(`${API_URL}/api/macros?active_only=true`)
      .then((r) => r.json())
      .then(setAllMacros)
      .catch(() => setAllMacros([]));
  }, [session?.accessToken]);

  useEffect(() => {
    if (!headers || selectedMember == null) {
      setGrants([]);
      return;
    }
    fetch(`${API_URL}/api/team/macro-grants?user_id=${selectedMember}`, { headers })
      .then((r) => r.json())
      .then(setGrants)
      .catch(() => setGrants([]));
  }, [selectedMember, session?.accessToken]);

  const grantedIds = useMemo(() => new Set(grants.map((g) => g.macro_id)), [grants]);
  const filtered = useMemo(() => {
    const base = query.trim()
      ? allMacros.filter((m) => m.title.toLowerCase().includes(query.trim().toLowerCase()))
      : allMacros;
    return base.slice(0, 300);
  }, [allMacros, query]);

  async function toggle(macro: Macro) {
    if (!headers || selectedMember == null) return;
    const existing = grants.find((g) => g.macro_id === macro.id);
    if (existing) {
      await fetch(`${API_URL}/api/team/macro-grants/${existing.id}`, { method: "DELETE", headers });
      setGrants((g) => g.filter((x) => x.id !== existing.id));
    } else {
      const res = await fetch(`${API_URL}/api/team/macro-grants`, {
        method: "POST",
        headers: { ...headers, "Content-Type": "application/json" },
        body: JSON.stringify({ user_id: selectedMember, macro_id: macro.id }),
      });
      if (res.ok) {
        const created = await res.json();
        setGrants((g) => [...g, created]);
      }
    }
  }

  return (
    <div className="px-8 py-6">
      <h2 className="mb-1 text-lg font-semibold text-zdgray-900">Macros do time</h2>
      <p className="mb-4 text-sm text-zdgray-500">
        Libere macros específicas para um atendente do seu time, além do que o grupo padrão dele já permite.
      </p>
      <div className="flex gap-6">
        <div className="w-56 flex-shrink-0">
          <div className="mb-2 text-xs font-semibold uppercase tracking-wide text-zdgray-500">Atendente</div>
          <ul className="overflow-hidden rounded border border-zdgray-200 bg-white">
            {members.map((m) => (
              <li key={m.id}>
                <button
                  onClick={() => setSelectedMember(m.id)}
                  className={`block w-full px-3 py-2 text-left text-sm hover:bg-zdgray-50 ${
                    selectedMember === m.id ? "bg-blue-50 font-semibold text-blue-700" : "text-zdgray-800"
                  }`}
                >
                  {m.name}
                </button>
              </li>
            ))}
            {members.length === 0 && (
              <li className="px-3 py-3 text-sm text-zdgray-400">Nenhum atendente no seu time.</li>
            )}
          </ul>
        </div>
        <div className="min-w-0 flex-1">
          {selectedMember == null ? (
            <div className="text-sm text-zdgray-400">Selecione um atendente para gerenciar as macros liberadas.</div>
          ) : (
            <>
              <div className="relative mb-2">
                <Search size={14} className="absolute left-2.5 top-2.5 text-zdgray-400" />
                <input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Buscar macro…"
                  className="w-full rounded border border-zdgray-300 py-1.5 pl-8 pr-3 text-sm"
                />
              </div>
              <div className="mb-3 text-xs text-zdgray-500">
                {grantedIds.size} macro(s) liberada(s) individualmente para este atendente.
              </div>
              <div className="max-h-96 overflow-y-auto rounded border border-zdgray-200 bg-white">
                {filtered.map((m) => {
                  const granted = grantedIds.has(m.id);
                  return (
                    <div
                      key={m.id}
                      className="flex items-center justify-between gap-2 border-b border-zdgray-100 px-3 py-1.5 text-sm last:border-0"
                    >
                      <span className="min-w-0 flex-1 truncate text-zdgray-800">{m.title}</span>
                      <button
                        onClick={() => toggle(m)}
                        className={`flex flex-shrink-0 items-center gap-1 rounded px-2 py-1 text-xs font-medium ${
                          granted
                            ? "bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                            : "border border-zdgray-300 text-zdgray-600 hover:bg-zdgray-50"
                        }`}
                      >
                        {granted ? (
                          <>
                            <Check size={12} /> Liberada
                          </>
                        ) : (
                          <>
                            <Plus size={12} /> Liberar
                          </>
                        )}
                      </button>
                    </div>
                  );
                })}
                {filtered.length === 0 && (
                  <div className="px-3 py-6 text-center text-sm text-zdgray-400">Nenhuma macro encontrada.</div>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
