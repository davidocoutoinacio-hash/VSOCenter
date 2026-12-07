"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useSession, signOut } from "next-auth/react";
import { ChevronRight, Plus, Search, Bell, Calendar, Check, Headphones, Settings, LogOut, KeyRound } from "lucide-react";
import VSOMark from "./VSOMark";
import ProductSwitcher from "./ProductSwitcher";
import SearchFlyout from "./SearchFlyout";
import NotificationsFlyout from "./NotificationsFlyout";
import WfmClockFlyout from "./WfmClockFlyout";
import Avatar from "@/components/ui/Avatar";
import { useAgent } from "@/lib/session";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

const STATUSES = [
  { key: "online", label: "Online", color: "bg-emerald-500" },
  { key: "away", label: "Ausente", color: "bg-orange-500" },
  { key: "transfers_only", label: "Apenas transferências", color: "bg-blue-500" },
  { key: "offline", label: "Offline", color: "bg-zdgray-300" },
];

const STAFF_ROLE_LABEL: Record<string, string> = {
  atendente: "Atendente",
  supervisor: "Supervisor",
  coordenador: "Coordenador(a)",
  gerente_operacao: "Gerente de Operação",
  analista: "Analista de Dados",
  admin: "Administrador",
};

type FlyoutKey = "add" | "search" | "notifications" | "wfm" | "profile" | null;

export default function TopNav() {
  const { agent } = useAgent();
  const { data: session } = useSession();
  const router = useRouter();
  const [openFlyout, setOpenFlyout] = useState<FlyoutKey>(null);
  const [status, setStatus] = useState("online");
  const rootRef = useRef<HTMLElement>(null);

  useEffect(() => {
    function onClick(e: MouseEvent) {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpenFlyout(null);
      }
    }
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  const toggle = (key: FlyoutKey) => setOpenFlyout((cur) => (cur === key ? null : key));

  const avatarSrc = session?.user?.avatarUrl ? `${API_URL}${session.user.avatarUrl}` : undefined;

  return (
    <header ref={rootRef} className="flex h-12 flex-shrink-0 items-center justify-between border-b border-zdgray-200 bg-zdgray-50 px-3">
      <div className="flex items-center gap-4">
        <VSOMark className="h-9 w-9" showLabel labelClassName="text-sm hidden lg:inline" />
        <ProductSwitcher label="Suporte" />
        <div className="relative">
          <button
            onClick={() => toggle("add")}
            className="flex items-center gap-1 text-sm text-zdgray-700 hover:text-zdgray-900"
          >
            <Plus size={13} />
            Adicionar
          </button>
          {openFlyout === "add" && (
            <div className="absolute left-0 top-8 z-30 w-56 rounded border border-zdgray-200 bg-white py-1 text-sm shadow-lg">
              <Link
                href="/tickets/new"
                onClick={() => setOpenFlyout(null)}
                className="flex items-center gap-2 px-3 py-1.5 text-zdgray-800 hover:bg-zdgray-50"
              >
                <Headphones size={14} className="text-zdgray-400" />
                Ticket
              </Link>
            </div>
          )}
        </div>
      </div>
      <div className="flex items-center gap-4 text-zdgray-700">
        <div className="relative">
          <button aria-label="buscar" onClick={() => toggle("search")} className="hover:text-zdgray-900">
            <Search size={17} />
          </button>
          {openFlyout === "search" && <SearchFlyout onClose={() => setOpenFlyout(null)} />}
        </div>
        <div className="relative">
          <button aria-label="notificacoes" onClick={() => toggle("notifications")} className="hover:text-zdgray-900">
            <Bell size={17} />
          </button>
          {openFlyout === "notifications" && <NotificationsFlyout />}
        </div>
        <div className="relative">
          <button aria-label="calendario" onClick={() => toggle("wfm")} className="hover:text-zdgray-900">
            <Calendar size={17} />
          </button>
          {openFlyout === "wfm" && <WfmClockFlyout onClose={() => setOpenFlyout(null)} />}
        </div>
        <div className="relative">
          <button onClick={() => toggle("profile")} title={agent?.name || session?.user?.name || "Perfil"} className="relative flex">
            <Avatar name={agent?.name || session?.user?.name || "?"} url={avatarSrc} size="sm" />
            <span
              className={`absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-white ${
                STATUSES.find((s) => s.key === status)?.color
              }`}
            />
          </button>
          {openFlyout === "profile" && (
            <div className="absolute right-0 top-9 z-30 w-64 rounded-xl border border-zdgray-200 bg-white py-1 text-sm shadow-xl">
              <div className="flex items-center gap-3 border-b border-zdgray-100 px-3 py-3">
                <Avatar name={agent?.name || session?.user?.name || "?"} url={avatarSrc} size="md" />
                <div className="min-w-0">
                  <div className="truncate font-semibold text-zdgray-900">{agent?.name || session?.user?.name}</div>
                  <div className="truncate text-xs text-zdgray-500">
                    {STAFF_ROLE_LABEL[session?.staffRole || ""] || session?.staffRole}
                  </div>
                </div>
              </div>

              <div className="py-1">
                {STATUSES.map((s) => (
                  <button
                    key={s.key}
                    onClick={() => {
                      setStatus(s.key);
                      setOpenFlyout(null);
                    }}
                    className="flex w-full items-center gap-2 px-3 py-1.5 text-left hover:bg-zdgray-50"
                  >
                    <span className={`h-2.5 w-2.5 rounded-full ${s.color}`} />
                    {s.label}
                    {status === s.key && <Check size={13} className="ml-auto text-zdgray-500" />}
                  </button>
                ))}
              </div>

              <div className="border-t border-zdgray-100 py-1">
                <Link
                  href="/perfil"
                  onClick={() => setOpenFlyout(null)}
                  className="flex w-full items-center gap-2 px-3 py-1.5 text-left text-zdgray-800 hover:bg-zdgray-50"
                >
                  <Settings size={14} className="text-zdgray-400" />
                  Meu perfil
                </Link>
                <button
                  onClick={() => {
                    setOpenFlyout(null);
                    router.push("/auth/change-password");
                  }}
                  className="flex w-full items-center gap-2 px-3 py-1.5 text-left text-zdgray-800 hover:bg-zdgray-50"
                >
                  <KeyRound size={14} className="text-zdgray-400" />
                  Alterar senha
                </button>
              </div>
              <div className="border-t border-zdgray-100 py-1">
                <button
                  onClick={() => signOut({ callbackUrl: "/auth/login" })}
                  className="flex w-full items-center gap-2 px-3 py-1.5 text-left text-red-600 hover:bg-red-50"
                >
                  <LogOut size={14} />
                  Sair
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
