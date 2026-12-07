"use client";

import Link from "next/link";
import { useParams, usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Plus, X, Headphones } from "lucide-react";

type Tab = { id: string; label: string };
const STORAGE_KEY = "vsocenter_ticket_tabs";

export default function TicketTabs() {
  const pathname = usePathname();
  const params = useParams<{ id?: string }>();
  const router = useRouter();
  const [tabs, setTabs] = useState<Tab[]>([]);

  const isNew = pathname === "/tickets/new";
  const activeId = isNew ? "new" : params?.id;

  useEffect(() => {
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]") as Tab[];
    setTabs(stored);
  }, []);

  useEffect(() => {
    if (!activeId || activeId === "new") return;
    if (tabs.some((t) => t.id === activeId)) return;
    const next = [...tabs, { id: activeId, label: `Ticket #${activeId}` }];
    setTabs(next);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  }, [activeId]);

  const closeTab = (id: string) => {
    const next = tabs.filter((t) => t.id !== id);
    setTabs(next);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    if (activeId === id) {
      router.push(next.length ? `/tickets/${next[next.length - 1].id}` : "/dashboard");
    }
  };

  return (
    <div className="flex h-10 flex-shrink-0 items-center gap-1 border-b border-zdgray-200 bg-zdgray-100 px-2">
      {tabs.map((t) => (
        <div
          key={t.id}
          className={`group flex h-8 max-w-[160px] items-center gap-1.5 rounded-t px-3 text-sm ${
            activeId === t.id ? "bg-white text-zdgray-900" : "bg-transparent text-zdgray-600 hover:bg-zdgray-200"
          }`}
        >
          <Headphones size={12} className="flex-shrink-0" />
          <Link href={`/tickets/${t.id}`} className="min-w-0 flex-1 truncate">
            {t.label}
          </Link>
          <button
            onClick={(e) => {
              e.preventDefault();
              closeTab(t.id);
            }}
            className="flex-shrink-0 opacity-0 group-hover:opacity-100"
          >
            <X size={12} />
          </button>
        </div>
      ))}
      {isNew && (
        <div className="flex h-8 items-center gap-1.5 rounded-t bg-white px-3 text-sm text-zdgray-900">
          <Headphones size={12} />
          Novo ticket
        </div>
      )}
      <Link
        href="/tickets/new"
        className="flex h-7 w-7 flex-shrink-0 items-center justify-center rounded text-zdgray-500 hover:bg-zdgray-200"
        title="Novo ticket"
      >
        <Plus size={15} />
      </Link>
    </div>
  );
}
