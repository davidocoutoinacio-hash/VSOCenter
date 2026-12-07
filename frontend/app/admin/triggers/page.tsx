"use client";

import { useEffect, useMemo, useState } from "react";
import { Search, Plus, Pencil, Trash2 } from "lucide-react";
import { api, Trigger, Group } from "@/lib/api";
import AdminHeader from "@/components/admin/AdminHeader";
import TriggerForm from "@/components/admin/TriggerForm";

const STATUS_LABEL: Record<string, string> = {
  new: "Novo",
  open: "Aberto",
  pending: "Pendente",
  hold: "Em espera",
  solved: "Resolvido",
  closed: "Fechado",
};

function fieldLabel(field: string) {
  const map: Record<string, string> = {
    status: "Status",
    priority: "Prioridade",
    group_id: "Grupo",
    brand_id: "Marca",
    assignee_id: "Atribuído",
    requester_id: "Solicitante",
    tags: "Tags",
    subject: "Assunto",
    role: "Autor da atualização",
    requester_role: "Função do solicitante",
    comment_includes_word: "Comentário contém",
    comment_is_public: "Comentário é público",
  };
  return map[field] || field;
}

const ROLE_VALUE_LABEL: Record<string, string> = {
  end_user: "Cliente (end user)",
  agent: "Agente",
  admin: "Administrador",
};

export default function AdminTriggersPage() {
  const [triggers, setTriggers] = useState<Trigger[]>([]);
  const [groups, setGroups] = useState<Group[]>([]);
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<Trigger | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Trigger | null>(null);

  const load = () => api.triggers(false).then(setTriggers).catch(() => setTriggers([]));
  useEffect(() => {
    load();
    api.groups().then(setGroups).catch(() => setGroups([]));
  }, []);

  const groupNameByZendeskId = useMemo(() => new Map(groups.map((g) => [g.zendesk_id, g.name])), [groups]);

  const filtered = useMemo(() => {
    if (!query.trim()) return triggers;
    const q = query.toLowerCase();
    return triggers.filter((t) => t.title.toLowerCase().includes(q));
  }, [triggers, query]);

  const handleDelete = async (t: Trigger) => {
    if (!confirm(`Excluir o trigger "${t.title}"?`)) return;
    await api.deleteTrigger(t.id);
    setSelected(null);
    load();
  };

  const describeCondition = (c: any) =>
    `${fieldLabel(c.field)} ${c.operator === "is" ? "é" : c.operator === "is_not" ? "não é" : c.operator} ${
      c.field === "status"
        ? STATUS_LABEL[c.value] || c.value
        : c.field === "group_id"
        ? groupNameByZendeskId.get(Number(c.value)) || c.value
        : c.field === "role" || c.field === "requester_role"
        ? ROLE_VALUE_LABEL[c.value] || `agente #${c.value}`
        : c.field === "comment_is_public"
        ? c.value === "true"
          ? "sim"
          : c.value === "false"
          ? "não"
          : c.value
        : c.value
    }`;

  const describeAction = (a: any) => {
    if (a.field === "comment_value_html") return "Adiciona comentário";
    if (a.field === "comment_mode_is_public") return null;
    if (a.field === "group_id") return `Encaminha para a fila ${groupNameByZendeskId.get(Number(a.value)) || a.value}`;
    if (a.field === "status") return `Status → ${STATUS_LABEL[a.value] || a.value}`;
    return `${fieldLabel(a.field)} → ${a.value}`;
  };

  return (
    <div>
      {formOpen && (
        <TriggerForm
          initial={editing}
          onClose={() => setFormOpen(false)}
          onSaved={(saved) => {
            load();
            setSelected(saved);
          }}
        />
      )}
      <AdminHeader
        crumbs={["Objetos e regras", "Regras de negócios", "Triggers"]}
        title="Triggers"
        description="Triggers executam ações automaticamente com base em eventos de criação ou atualização de tickets."
        action={
          <button
            onClick={() => {
              setEditing(null);
              setFormOpen(true);
            }}
            className="flex items-center gap-1.5 rounded bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
          >
            <Plus size={14} />
            Adicionar trigger
          </button>
        }
      />
      <div className="flex" style={{ height: "calc(100vh - 190px)" }}>
        <aside className="w-96 flex-shrink-0 overflow-y-auto border-r border-zdgray-100">
          <div className="border-b border-zdgray-100 px-4 py-3">
            <div className="relative">
              <Search size={13} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-zdgray-400" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Pesquisar triggers…"
                className="w-full rounded border border-zdgray-300 py-1.5 pl-7 pr-2 text-sm outline-none"
              />
            </div>
            <div className="mt-2 text-xs text-zdgray-500">{filtered.length} triggers</div>
          </div>
          {filtered.map((t) => (
            <button
              key={t.id}
              onClick={() => setSelected(t)}
              className={`flex w-full items-center justify-between border-b border-zdgray-50 px-4 py-2 text-left text-sm ${
                selected?.id === t.id ? "bg-blue-50" : "hover:bg-zdgray-50"
              }`}
            >
              <span className="min-w-0 flex-1 truncate">{t.title}</span>
              {!t.active && <span className="ml-2 flex-shrink-0 text-xs text-zdgray-400">inativo</span>}
            </button>
          ))}
        </aside>

        <main className="min-w-0 flex-1 overflow-y-auto bg-white px-8 py-6">
          {selected ? (
            <div className="max-w-2xl">
              <div className="mb-4 flex items-start justify-between">
                <h1 className="text-xl text-zdgray-900">{selected.title}</h1>
                <div className="flex items-center gap-2">
                  <span
                    className={`rounded px-2 py-0.5 text-xs font-medium ${
                      selected.active ? "bg-green-100 text-green-700" : "bg-zdgray-100 text-zdgray-500"
                    }`}
                  >
                    {selected.active ? "Ativo" : "Inativo"}
                  </span>
                  <button
                    onClick={() => {
                      setEditing(selected);
                      setFormOpen(true);
                    }}
                    className="flex h-7 w-7 items-center justify-center rounded text-zdgray-500 hover:bg-zdgray-100 hover:text-zdgray-900"
                  >
                    <Pencil size={14} />
                  </button>
                  <button
                    onClick={() => handleDelete(selected)}
                    className="flex h-7 w-7 items-center justify-center rounded text-zdgray-500 hover:bg-red-50 hover:text-red-600"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>

              <div className="mb-4">
                <div className="mb-1 text-xs font-semibold uppercase tracking-wide text-zdgray-500">
                  Dispara quando (todas)
                </div>
                <ul className="space-y-1 rounded border border-zdgray-200 bg-white p-3 text-sm text-zdgray-800">
                  {(selected.conditions?.all || []).map((c: any, i: number) => (
                    <li key={i}>{describeCondition(c)}</li>
                  ))}
                  {(selected.conditions?.all || []).length === 0 && <li className="text-zdgray-400">—</li>}
                </ul>
              </div>

              {(selected.conditions?.any || []).length > 0 && (
                <div className="mb-4">
                  <div className="mb-1 text-xs font-semibold uppercase tracking-wide text-zdgray-500">
                    Ou qualquer uma destas
                  </div>
                  <ul className="space-y-1 rounded border border-zdgray-200 bg-white p-3 text-sm text-zdgray-800">
                    {selected.conditions.any.map((c: any, i: number) => (
                      <li key={i}>{describeCondition(c)}</li>
                    ))}
                  </ul>
                </div>
              )}

              <div>
                <div className="mb-1 text-xs font-semibold uppercase tracking-wide text-zdgray-500">Ações</div>
                <ul className="space-y-1 rounded border border-zdgray-200 bg-white p-3 text-sm text-zdgray-800">
                  {selected.actions.map(describeAction).filter(Boolean).map((d, i) => (
                    <li key={i}>{d}</li>
                  ))}
                  {selected.actions.length === 0 && <li className="text-zdgray-400">—</li>}
                </ul>
              </div>
            </div>
          ) : (
            <div className="flex h-full items-center justify-center text-sm text-zdgray-500">
              Selecione um trigger para ver os detalhes.
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
