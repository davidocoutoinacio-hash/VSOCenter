"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronDown, UserCircle2 } from "lucide-react";
import { api, User } from "@/lib/api";

export default function UserPicker({
  value,
  onChange,
  role,
  placeholder = "—",
}: {
  value: number | null;
  onChange: (id: number | null) => void;
  role?: string;
  placeholder?: string;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<User[]>([]);
  const [selected, setSelected] = useState<User | null>(null);
  const boxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!value) {
      setSelected(null);
      return;
    }
    api
      .users({ role, limit: 200 })
      .then((list) => setSelected(list.find((u) => u.id === value) || null))
      .catch(() => {});
  }, [value]);

  useEffect(() => {
    if (!open) return;
    const t = setTimeout(() => {
      api
        .users({ role, search: query || undefined, limit: 20 })
        .then(setResults)
        .catch(() => setResults([]));
    }, 200);
    return () => clearTimeout(t);
  }, [query, open, role]);

  useEffect(() => {
    function onClick(e: MouseEvent) {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  return (
    <div ref={boxRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="flex w-full items-center justify-between rounded border border-zdgray-300 px-2 py-1.5 text-left text-sm hover:border-zdgray-400"
      >
        <span className="flex min-w-0 items-center gap-1.5">
          <UserCircle2 size={16} className="flex-shrink-0 text-zdgray-400" />
          <span className="truncate text-zdgray-900">{selected ? selected.name : placeholder}</span>
        </span>
        <ChevronDown size={14} className="flex-shrink-0 text-zdgray-500" />
      </button>
      {open && (
        <div className="absolute left-0 top-full z-20 mt-1 w-72 rounded border border-zdgray-200 bg-white shadow-lg">
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar por nome ou e-mail…"
            className="w-full border-b border-zdgray-200 px-3 py-2 text-sm outline-none"
          />
          <div className="max-h-64 overflow-y-auto">
            <button
              className="block w-full px-3 py-1.5 text-left text-sm text-zdgray-500 hover:bg-zdgray-50"
              onClick={() => {
                onChange(null);
                setSelected(null);
                setOpen(false);
              }}
            >
              — Nenhum —
            </button>
            {results.map((u) => (
              <button
                key={u.id}
                className="block w-full truncate px-3 py-1.5 text-left text-sm hover:bg-zdgray-50"
                onClick={() => {
                  onChange(u.id);
                  setSelected(u);
                  setOpen(false);
                }}
              >
                {u.name} <span className="text-zdgray-400">{u.email || ""}</span>
              </button>
            ))}
            {results.length === 0 && (
              <div className="px-3 py-3 text-center text-xs text-zdgray-500">Nenhum resultado.</div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
