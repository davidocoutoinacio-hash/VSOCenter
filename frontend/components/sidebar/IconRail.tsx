"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useSession } from "next-auth/react";
import { Home, Inbox, Users, Search, Play, History, BookOpen, UsersRound, BarChart3 } from "lucide-react";
import SearchFlyout from "./SearchFlyout";

const NAV = [
  { href: "/dashboard", label: "Início", icon: Home },
  { href: "/views", label: "Tickets", icon: Inbox },
  { href: "/customers", label: "Clientes", icon: Users },
  { href: "/knowledge", label: "Central de Ajuda", icon: BookOpen },
];

const ROLE_NAV: Record<string, { href: string; label: string; icon: any }> = {
  supervisor: { href: "/supervisor", label: "Minha equipe", icon: UsersRound },
  coordenador: { href: "/coordenador", label: "Minha coordenação", icon: UsersRound },
  analista: { href: "/analista", label: "Dashboard do analista", icon: BarChart3 },
  gerente_operacao: { href: "/analista", label: "Dashboard do analista", icon: BarChart3 },
};

export default function IconRail() {
  const pathname = usePathname();
  const { data: session } = useSession();
  const inTicketWorkflow = pathname?.startsWith("/tickets/");
  const [searchOpen, setSearchOpen] = useState(false);
  const searchRef = useRef<HTMLDivElement>(null);
  const roleNav = ROLE_NAV[session?.staffRole || ""];

  useEffect(() => {
    function onClick(e: MouseEvent) {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) setSearchOpen(false);
    }
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  return (
    <nav className="flex w-14 flex-shrink-0 flex-col items-center gap-3 border-r border-zdgray-200 bg-zdgray-50 py-3">
      <div className="mb-1 h-9 w-9" />

      {NAV.map((item) => {
        const active = pathname === item.href || pathname?.startsWith(item.href + "/");
        const Icon = item.icon;
        return (
          <Link
            key={item.href}
            href={item.href}
            title={item.label}
            className={`flex h-10 w-10 items-center justify-center rounded-xl transition-colors ${
              active
                ? "bg-zdred text-white"
                : "text-zdgray-600 hover:bg-zdgray-200 hover:text-zdgray-900"
            }`}
          >
            <Icon size={19} strokeWidth={2} />
          </Link>
        );
      })}

      {roleNav && (
        <Link
          href={roleNav.href}
          title={roleNav.label}
          className={`flex h-10 w-10 items-center justify-center rounded-xl transition-colors ${
            pathname === roleNav.href || pathname?.startsWith(roleNav.href + "/")
              ? "bg-zdred text-white"
              : "text-zdgray-600 hover:bg-zdgray-200 hover:text-zdgray-900"
          }`}
        >
          <roleNav.icon size={19} strokeWidth={2} />
        </Link>
      )}

      <div className="my-1 h-px w-6 bg-zdgray-200" />

      <div ref={searchRef} className="relative">
        <button
          title="Buscar"
          onClick={() => setSearchOpen((o) => !o)}
          className="flex h-10 w-10 items-center justify-center rounded-xl text-zdgray-900 hover:bg-zdgray-200"
        >
          <Search size={20} strokeWidth={2} />
        </button>
        {searchOpen && <SearchFlyout align="left" onClose={() => setSearchOpen(false)} />}
      </div>

      <button
        title="Ir para próximo ticket"
        className={`flex h-10 w-10 items-center justify-center rounded-xl ${
          inTicketWorkflow ? "text-emerald-500" : "text-zdgray-500 hover:bg-zdgray-200"
        }`}
      >
        <Play size={18} fill="currentColor" strokeWidth={0} />
      </button>

      <button
        title="Visualizados recentemente"
        className="flex h-10 w-10 items-center justify-center rounded-xl text-zdgray-500 hover:bg-zdgray-200"
      >
        <History size={16} />
      </button>

      <div className="mt-auto flex h-9 w-9 items-center justify-center rounded-lg bg-blue-600 text-white">
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none">
          <rect x="3" y="3" width="18" height="18" rx="3" fill="currentColor" opacity="0.001" />
          <path d="M4 6h11v9H4z" stroke="white" strokeWidth="1.4" fill="none" />
          <path d="M8 10h13v9H8z" fill="white" opacity="0.9" />
        </svg>
      </div>
    </nav>
  );
}
