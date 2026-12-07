"use client";

import { useEffect, useMemo, useState } from "react";
import { Search, Plus, Pencil, Trash2, PlayCircle } from "lucide-react";
import { api, Automation, Group } from "@/lib/api";
import AdminHeader from "@/components/admin/AdminHeader";
import AutomationForm from "@/components/admin/AutomationForm";

const STATUS_LABEL: Record<string, string> = {
  new: "Novo",
  open: "Aberto",
  pending: "Pendente",
  hold: "Em espera",
  solved: "Resolvido",
  closed: "Fechado",
};

const HOURS_FIELD_LABEL: Record<string, string> = {
  NEW: "Novo",
  OPEN: "Aberto",
  PENDING: "Pendente",
  HOLD: "Em espera",
  SOLVED: "Resolvido",
  CLOSED: "Fechado",
};

const HOURS_OPERATOR_LABEL: Record<string, string> = {
  greater_than_business_hours: "horas úteis desde",
  less_than_business_hours: "horas úteis desde (menos de)",
  greater_than_hours: "horas corridas desde",
  less_than_hours: "horas corridas desde (menos de)",
  greater_than: "horas desde",
  less_than: "horas desde (menos de)",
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
  };
  return map[field] || field;
}

export default function AdminAutomationsPage() {
  const [automations, setAutomations] = useState<Automation[]>([]);
  const [groups, setGroups] = useState<Group[]>([]);
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<Automation | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Automation | null>(null);
  const [running, setRunning] = useState(false);
  const [runResult, setRunResult] = useState<string | null>(null);

  const load = () => api.automations(false).then(setAutomations).catch(() => setAutomations([]));
  useEffect(() => {
    load();
    api.groups().then(setGroups).catch(() => setGroups([]));
  }, []);

  const groupNameByZendeskId = useMemo(() => new Map(groups.map((g) => [g.zendesk_id, g.name])), [groups]);

  const filtered = useMemo(() => {
    if (!query.trim()) return automations;
    const q = query.toLowerCase();
    return automations.filter((a) => a.title.toLowerCase().includes(q));
  }, [automations, query]);

  const handleDelete = async (a: Automation) => {
    if (!confirm(`Excluir a automação "${a.title}"?`)) return;
    await api.deleteAutomation(a.id);
    setSelected(null);
    load();
  };

  const handleRunNow = async () => {
    setRunning(true);
    setRunResult(null);
    try {
      const result = await api.runAutomationsNow();
      setRunResult(
        `Executado: ${result.actions_applied ?? 0} ação(ões) aplicada(s) — ${result.automations_evaluated ?? 0} automações avaliadas contra ${result.tickets_scanned ?? 0} tickets.`
      );
    } catch {
      setRunResult("Falha ao executar.");
    } finally {
      setRunning(false);
    }
  };

  const describeCondition = (c: any) => {
    if (HOURS_FIELD_LABEL[c.field]) {
      return `${HOURS_OPERATOR_LABEL[c.operator] || c.operator} "${HOURS_FIELD_LABEL[c.field]}" há mais de ${c.value}h`;
    }
    return `${fieldLabel(c.field)} ${c.operator === "is" ? "é" : c.operator === "is_not" ? "não é" : c.operator} ${
      c.field === "status" ? STATUS_LABEL[c.value] || c.value : c.field === "group_id" ? groupNameByZendeskId.get(Number(c.value)) || c.value : c.value
    }`;
  };

  const describeAction = (a: any) => {
    if (a.field === "comment_value_html") return "Adiciona comentário";
    if (a.field === "comment_mode_is_public") return null;
    if (a.field?.startsWith("notification_")) return "Envia notificação (sem canal real configurado ainda)";
    if (a.field === "group_id") return `Encaminha para a fila ${groupNameByZendeskId.get(Number(a.value)) || a.value}`;
    if (a.field === "status") return `Status → ${STATUS_LABEL[a.value] || a.value}`;
    return `${fieldLabel(a.field)} → ${a.value}`;
  };

  return (
    <div>
      {formOpen && (
        <AutomationForm
          initial={editing}
          onClose={() => setFormOpen(false)}
          onSaved={(saved) => {
            load();
            setSelected(saved);
          }}
        />
      )}
      <AdminHeader
        crumbs={["Objetos e regras", "Regras de negócios", "Automações"]}
        title="Automações"
        description="Automações reavaliam todos os tickets não fechados periodicamente e disparam ações quando um tempo decorrido é atingido (o equivalente a metas de SLA)."
        action={
          <div className="flex items-center gap-2">
            <button
              onClick={handleRunNow}
              disabled={running}
              className="flex items-center gap-1.5 rounded border border-zdgray-300 px-3 py-2 text-sm font-medium text-zdgray-700 hover:bg-zdgray-50 disabled:opacity-50"
            >
              <PlayCircle size={14} />
              {running ? "Executando…" : "Executar agora"}
            </button>
            <button
              onClick={() => {
                setEditing(null);
                setFormOpen(true);
              }}
              className="flex items-center gap-1.5 rounded bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
            >
              <Plus size={14} />
              Adicionar automação
            </button>
          </div>
        }
      />
      {runResult && (
        <div className="mx-8 mt-3 rounded border border-blue-200 bg-blue-50 px-3 py-2 text-sm text-blue-800">
          {runResult}
        </div>
      )}
      <div className="flex" style={{ height: "calc(100vh - 190px)" }}>
        <aside className="w-96 flex-shrink-0 overflow-y-auto border-r border-zdgray-100">
          <div className="border-b border-zdgray-100 px-4 py-3">
            <div className="relative">
              <Search size={13} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-zdgray-400" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Pesquisar automações…"
                className="w-full rounded border border-zdgray-300 py-1.5 pl-7 pr-2 text-sm outline-none"
              />
            </div>
            <div className="mt-2 text-xs text-zdgray-500">{filtered.length} automações</div>
          </div>
          {filtered.map((a) => (
            <button
              key={a.id}
              onClick={() => setSelected(a)}
              className={`flex w-full items-center justify-between border-b border-zdgray-50 px-4 py-2 text-left text-sm ${
                selected?.id === a.id ? "bg-blue-50" : "hover:bg-zdgray-50"
              }`}
            >
              <span className="min-w-0 flex-1 truncate">{a.title}</span>
              {!a.active && <span className="ml-2 flex-shrink-0 text-xs text-zdgray-400">inativa</span>}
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
                    {selected.active ? "Ativa" : "Inativa"}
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
              Selecione uma automação para ver os detalhes.
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
