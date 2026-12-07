"use client";

import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import Link from "next/link";
import { Users } from "lucide-react";
import type { Ticket } from "@/lib/api";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

const STATUS_LABEL: Record<string, string> = {
  new: "Novo",
  open: "Aberto",
  pending: "Pendente",
  hold: "Em espera",
  solved: "Resolvido",
  closed: "Fechado",
};
const STATUS_DOT: Record<string, string> = {
  new: "bg-zdgray-400",
  open: "bg-red-500",
  pending: "bg-blue-500",
  hold: "bg-black",
  solved: "bg-emerald-500",
  closed: "bg-zdgray-400",
};

type Member = { id: number; name: string; email: string | null };

export default function TeamTicketsView({
  title,
  membersLabel,
}: {
  title: string;
  membersLabel: string;
}) {
  const { data: session } = useSession();
  const [members, setMembers] = useState<Member[] | null>(null);
  const [tickets, setTickets] = useState<Ticket[] | null>(null);

  useEffect(() => {
    if (!session?.accessToken) return;
    const headers = { Authorization: `Bearer ${session.accessToken}` };
    fetch(`${API_URL}/api/team/members`, { headers })
      .then((r) => r.json())
      .then(setMembers)
      .catch(() => setMembers([]));
    fetch(`${API_URL}/api/team/tickets`, { headers })
      .then((r) => r.json())
      .then(setTickets)
      .catch(() => setTickets([]));
  }, [session?.accessToken]);

  return (
    <div className="px-8 py-6">
      <h1 className="mb-1 text-xl font-semibold text-zdgray-900">{title}</h1>
      <p className="mb-6 text-sm text-zdgray-500">Movimentação de tickets da sua equipe.</p>

      <div className="mb-6 rounded border border-zdgray-200 bg-white p-4">
        <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-zdgray-500">
          <Users size={13} />
          {membersLabel} ({members?.length ?? "…"})
        </div>
        {members && members.length === 0 && <div className="text-sm text-zdgray-400">Ninguém cadastrado sob você ainda.</div>}
        <div className="flex flex-wrap gap-2">
          {members?.map((m) => (
            <span key={m.id} className="rounded-full bg-zdgray-100 px-3 py-1 text-xs text-zdgray-700">
              {m.name}
            </span>
          ))}
        </div>
      </div>

      <div className="overflow-hidden rounded border border-zdgray-200 bg-white">
        <table className="w-full text-sm">
          <thead className="border-b border-zdgray-200 bg-zdgray-50 text-left text-xs font-semibold uppercase tracking-wide text-zdgray-500">
            <tr>
              <th className="px-4 py-2">Ticket</th>
              <th className="px-4 py-2">Status</th>
              <th className="px-4 py-2">Prioridade</th>
              <th className="px-4 py-2">Atualizado</th>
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
                <td className="px-4 py-2 text-zdgray-500">{new Date(t.updated_at).toLocaleString("pt-BR")}</td>
              </tr>
            ))}
            {tickets && tickets.length === 0 && (
              <tr>
                <td colSpan={4} className="px-4 py-6 text-center text-sm text-zdgray-400">
                  Nenhum ticket da sua equipe no momento.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
