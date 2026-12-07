"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { History, Search as SearchIcon, FileText } from "lucide-react";
import { api, Ticket, User } from "@/lib/api";

const TABS = ["Tickets", "Artigos", "Usuários", "Organizações", "Conversas paralelas"];
const RECENT_KEY = "vsocenter_recent_searches";
const TICKET_TABS_KEY = "vsocenter_ticket_tabs";

export default function SearchFlyout({
  onClose,
  align = "right",
}: {
  onClose: () => void;
  align?: "right" | "left";
}) {
  const [tab, setTab] = useState("Tickets");
  const [query, setQuery] = useState("");
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [recentViews, setRecentViews] = useState<{ id: string; label: string }[]>([]);
  const [recentSearches, setRecentSearches] = useState<string[]>([]);

  useEffect(() => {
    setRecentViews(JSON.parse(localStorage.getItem(TICKET_TABS_KEY) || "[]"));
    setRecentSearches(JSON.parse(localStorage.getItem(RECENT_KEY) || "[]"));
  }, []);

  useEffect(() => {
    if (query.trim().length < 2) {
      setTickets([]);
      setUsers([]);
      return;
    }
    const t = setTimeout(() => {
      if (tab === "Tickets") {
        api.tickets().then((all) => {
          const q = query.toLowerCase();
          setTickets(
            all.filter((tk) => String(tk.id).includes(q) || (tk.subject || "").toLowerCase().includes(q)).slice(0, 8)
          );
        });
      } else if (tab === "Usuários") {
        api.users({ search: query, limit: 8 }).then(setUsers).catch(() => setUsers([]));
      }
    }, 200);
    return () => clearTimeout(t);
  }, [query, tab]);

  const commitSearch = () => {
    if (!query.trim()) return;
    const next = [query.trim(), ...recentSearches.filter((s) => s !== query.trim())].slice(0, 5);
    localStorage.setItem(RECENT_KEY, JSON.stringify(next));
    setRecentSearches(next);
  };

  return (
    <div
      className={`absolute z-30 w-[420px] rounded border border-zdgray-200 bg-white shadow-xl ${
        align === "right" ? "right-0 top-9" : "left-full top-0 ml-2"
      }`}
    >
      <div className="flex items-center gap-2 border-b border-zdgray-200 px-3 py-2">
        <SearchIcon size={15} className="text-zdgray-400" />
        <input
          autoFocus
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && commitSearch()}
          placeholder="Pesquisar suporte"
          className="flex-1 text-sm outline-none"
        />
      </div>
      <div className="flex gap-4 border-b border-zdgray-100 px-3 pt-2 text-xs font-medium text-zdgray-500">
        {TABS.map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`pb-2 ${tab === t ? "border-b-2 border-zdred text-zdgray-900" : "hover:text-zdgray-700"}`}
          >
            {t}
          </button>
        ))}
      </div>
      <div className="max-h-80 overflow-y-auto px-3 py-2 text-sm">
        {query.trim().length >= 2 ? (
          <>
            {tab === "Tickets" &&
              tickets.map((t) => (
                <Link
                  key={t.id}
                  href={`/tickets/${t.id}`}
                  onClick={onClose}
                  className="flex items-center gap-2 rounded px-1 py-1.5 hover:bg-zdgray-50"
                >
                  <FileText size={13} className="flex-shrink-0 text-zdgray-400" />
                  <span className="truncate">{t.subject || "(sem assunto)"}</span>
                  <span className="ml-auto flex-shrink-0 text-xs text-zdgray-400">#{t.id}</span>
                </Link>
              ))}
            {tab === "Tickets" && tickets.length === 0 && (
              <div className="py-4 text-center text-xs text-zdgray-500">Nenhum ticket encontrado.</div>
            )}
            {tab === "Usuários" &&
              users.map((u) => (
                <div key={u.id} className="flex items-center gap-2 rounded px-1 py-1.5 hover:bg-zdgray-50">
                  <span className="truncate">{u.name}</span>
                  <span className="ml-auto flex-shrink-0 text-xs text-zdgray-400">{u.email}</span>
                </div>
              ))}
            {tab === "Usuários" && users.length === 0 && (
              <div className="py-4 text-center text-xs text-zdgray-500">Nenhum usuário encontrado.</div>
            )}
            {!["Tickets", "Usuários"].includes(tab) && (
              <div className="py-4 text-center text-xs text-zdgray-500">Sem integração configurada.</div>
            )}
          </>
        ) : (
          <>
            <div className="mb-1 text-xs font-semibold text-zdgray-500">Visualizações recentes</div>
            {recentViews.length === 0 && <div className="mb-3 text-xs text-zdgray-400">Nada visto recentemente.</div>}
            {recentViews.map((v) => (
              <Link
                key={v.id}
                href={`/tickets/${v.id}`}
                onClick={onClose}
                className="flex items-center gap-2 rounded px-1 py-1.5 hover:bg-zdgray-50"
              >
                <FileText size={13} className="flex-shrink-0 text-zdgray-400" />
                <span className="truncate">{v.label}</span>
              </Link>
            ))}
            <div className="mb-1 mt-3 text-xs font-semibold text-zdgray-500">Pesquisas recentes</div>
            {recentSearches.length === 0 && <div className="text-xs text-zdgray-400">Nenhuma pesquisa recente.</div>}
            {recentSearches.map((s) => (
              <button
                key={s}
                onClick={() => setQuery(s)}
                className="flex w-full items-center gap-2 rounded px-1 py-1.5 text-left hover:bg-zdgray-50"
              >
                <History size={13} className="flex-shrink-0 text-zdgray-400" />
                <span className="truncate">{s}</span>
              </button>
            ))}
          </>
        )}
      </div>
    </div>
  );
}
