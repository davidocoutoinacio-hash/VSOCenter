"use client";

import { useEffect, useState } from "react";
import { AlertTriangle, Search, UserCircle2 } from "lucide-react";
import { api, User } from "@/lib/api";

const PAGE_SIZE = 25;

function AddCustomerModal({ onClose, onCreated }: { onClose: () => void; onCreated: (u: User) => void }) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [saving, setSaving] = useState(false);

  const submit = async () => {
    if (!name.trim()) return;
    setSaving(true);
    try {
      const created = await api.createUser({ name: name.trim(), email: email.trim() || undefined, role: "end-user" });
      onCreated(created);
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/30">
      <div className="w-96 rounded bg-white p-5 shadow-xl">
        <h3 className="mb-3 text-lg font-semibold text-zdgray-900">Adicionar cliente</h3>
        <label className="mb-1 block text-xs font-semibold text-zdgray-700">Nome</label>
        <input
          autoFocus
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="mb-3 w-full rounded border border-zdgray-300 px-2 py-1.5 text-sm"
        />
        <label className="mb-1 block text-xs font-semibold text-zdgray-700">E-mail</label>
        <input
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="mb-4 w-full rounded border border-zdgray-300 px-2 py-1.5 text-sm"
        />
        <div className="flex justify-end gap-2">
          <button onClick={onClose} className="rounded px-3 py-1.5 text-sm text-zdgray-700 hover:bg-zdgray-100">
            Cancelar
          </button>
          <button
            disabled={saving || !name.trim()}
            onClick={submit}
            className="rounded bg-zdgray-900 px-3 py-1.5 text-sm font-semibold text-white disabled:opacity-50"
          >
            {saving ? "Salvando…" : "Adicionar"}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function CustomersPage() {
  const [list, setList] = useState<"all" | "suspended">("all");
  const [query, setQuery] = useState("");
  const [users, setUsers] = useState<User[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [showAdd, setShowAdd] = useState(false);

  const load = () => {
    api
      .users({ role: "end-user", search: query || undefined, limit: PAGE_SIZE, offset: (page - 1) * PAGE_SIZE })
      .then(setUsers)
      .catch(() => setUsers([]));
    api
      .usersCount({ role: "end-user", search: query || undefined })
      .then((r) => setTotal(r.count))
      .catch(() => setTotal(0));
  };

  useEffect(load, [query, page]);

  return (
    <div className="flex min-w-0 flex-1">
      {showAdd && (
        <AddCustomerModal onClose={() => setShowAdd(false)} onCreated={() => load()} />
      )}
      <aside className="w-60 flex-shrink-0 border-r border-zdgray-200 bg-white px-4 py-5">
        <h1 className="mb-4 text-sm font-semibold text-zdgray-900">Listas de clientes</h1>
        <button
          onClick={() => setList("all")}
          className={`mb-1 block w-full rounded px-2 py-1.5 text-left text-sm ${
            list === "all" ? "bg-zdgray-100 font-semibold text-zdgray-900" : "text-zdgray-700 hover:bg-zdgray-50"
          }`}
        >
          Todos os clientes
        </button>
        <button
          onClick={() => setList("suspended")}
          className={`block w-full rounded px-2 py-1.5 text-left text-sm ${
            list === "suspended" ? "bg-zdgray-100 font-semibold text-zdgray-900" : "text-zdgray-700 hover:bg-zdgray-50"
          }`}
        >
          Usuários suspensos
        </button>
      </aside>

      <main className="min-w-0 flex-1 overflow-y-auto bg-white px-8 py-6">
        <div className="mb-4 flex items-start justify-between">
          <div>
            <h2 className="text-2xl text-zdgray-900">{list === "all" ? "Clientes" : "Usuários suspensos"}</h2>
            <p className="mt-1 text-sm text-zdgray-600">
              {list === "all"
                ? "Adicione, pesquise e gerencie seus clientes (usuários finais) em um só lugar."
                : "Lista de usuários suspensos de entrar em contato com sua empresa."}
            </p>
          </div>
          {list === "all" && (
            <button
              onClick={() => setShowAdd(true)}
              className="rounded bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
            >
              Adicionar cliente
            </button>
          )}
        </div>

        {list === "all" && (
          <div className="relative mb-3 max-w-md">
            <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-zdgray-400" />
            <input
              value={query}
              onChange={(e) => {
                setPage(1);
                setQuery(e.target.value);
              }}
              placeholder="Pesquisar clientes"
              className="w-full rounded border border-zdgray-300 py-2 pl-9 pr-3 text-sm outline-none focus:border-blue-500"
            />
          </div>
        )}

        {list === "all" && (
          <div className="mb-2 text-sm text-zdgray-600">{total.toLocaleString("pt-BR")} clientes</div>
        )}

        {list === "all" ? (
          <table className="w-full text-sm">
            <thead className="border-b border-zdgray-200 text-left text-xs text-zdgray-500">
              <tr>
                <th className="py-2 font-semibold">Nome</th>
                <th className="py-2 font-semibold">E-mail</th>
                <th className="py-2 font-semibold">Tags</th>
                <th className="py-2 font-semibold">Fuso horário</th>
                <th className="py-2 font-semibold">Data da última atualização</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id} className="border-b border-zdgray-100 hover:bg-zdgray-50">
                  <td className="py-2.5">
                    <span className="flex items-center gap-2">
                      <UserCircle2 size={22} className="text-zdgray-400" />
                      <span className="font-medium text-blue-600">{u.name}</span>
                    </span>
                  </td>
                  <td className="py-2.5 text-zdgray-700">{u.email || "—"}</td>
                  <td className="py-2.5">
                    {u.tags.slice(0, 2).map((t) => (
                      <span key={t} className="mr-1 rounded bg-zdgray-100 px-1.5 py-0.5 text-xs text-zdgray-600">
                        {t}
                      </span>
                    ))}
                  </td>
                  <td className="py-2.5 text-zdgray-700">(GMT-03:00) Brasília</td>
                  <td className="py-2.5 text-zdgray-700">—</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <table className="w-full text-sm">
            <thead className="border-b border-zdgray-200 text-left text-xs text-zdgray-500">
              <tr>
                <th className="py-2 font-semibold">Nome</th>
                <th className="py-2 font-semibold">E-mail</th>
                <th className="py-2 font-semibold">Canais</th>
                <th className="py-2 font-semibold">Motivo</th>
                <th className="py-2 font-semibold">Comentários adicionais</th>
                <th className="py-2 font-semibold">Suspenso por</th>
                <th className="py-2 font-semibold">Data suspensa</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td colSpan={7} className="py-10 text-center text-zdgray-500">
                  Nenhum usuário suspenso.
                </td>
              </tr>
            </tbody>
          </table>
        )}

        {list === "all" && users.length === 0 && (
          <div className="flex items-start gap-2 rounded border border-amber-200 bg-amber-50 px-3 py-2.5 text-sm text-amber-800">
            <AlertTriangle size={16} className="mt-0.5 flex-shrink-0" />
            <span>
              Nenhum cliente importado ainda. A exportação do Zendesk incluída neste projeto trouxe
              apenas os ~200 agentes (a base de clientes finais tem ~33 milhões de registros e não faz
              parte do export). Use &quot;Adicionar cliente&quot; para cadastrar clientes reais aqui.
            </span>
          </div>
        )}

        {total > PAGE_SIZE && (
          <div className="mt-4 flex items-center justify-end gap-2 text-sm">
            <button
              disabled={page <= 1}
              onClick={() => setPage((p) => p - 1)}
              className="rounded border border-zdgray-300 px-2 py-1 disabled:opacity-40"
            >
              Anterior
            </button>
            <span className="text-zdgray-600">
              Página {page} de {Math.ceil(total / PAGE_SIZE)}
            </span>
            <button
              disabled={page >= Math.ceil(total / PAGE_SIZE)}
              onClick={() => setPage((p) => p + 1)}
              className="rounded border border-zdgray-300 px-2 py-1 disabled:opacity-40"
            >
              Próxima
            </button>
          </div>
        )}
      </main>
    </div>
  );
}
