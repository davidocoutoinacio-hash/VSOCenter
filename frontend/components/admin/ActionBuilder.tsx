"use client";

import { useEffect, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { api, Group, User } from "@/lib/api";
import { ActionEntry, ActionRow, actionsToRows, newActionRow, rowsToActions } from "@/lib/actionRows";

const STATUS_OPTIONS = [
  { value: "new", label: "Novo" },
  { value: "open", label: "Aberto" },
  { value: "pending", label: "Pendente" },
  { value: "hold", label: "Em espera" },
  { value: "solved", label: "Resolvido" },
  { value: "closed", label: "Fechado" },
];
const PRIORITY_OPTIONS = ["low", "normal", "high", "urgent"];
const KIND_LABEL: Record<ActionRow["kind"], string> = {
  comment: "Comentário (público/interno)",
  status: "Definir status",
  group_id: "Encaminhar para fila/grupo",
  brand_id: "Definir marca",
  assignee_id: "Definir atribuído",
  priority: "Definir prioridade",
  current_tags: "Adicionar tags",
  custom: "Campo personalizado (avançado)",
};

export default function ActionBuilder({
  actions,
  onChange,
}: {
  actions: ActionEntry[];
  onChange: (actions: ActionEntry[]) => void;
}) {
  const [rows, setRows] = useState<ActionRow[]>(() => actionsToRows(actions));
  const [groups, setGroups] = useState<Group[]>([]);
  const [brands, setBrands] = useState<{ zendesk_id: number; name: string }[]>([]);
  const [agents, setAgents] = useState<User[]>([]);

  useEffect(() => {
    api.groups().then(setGroups).catch(() => setGroups([]));
    api.brands().then(setBrands).catch(() => setBrands([]));
    api.users({ role: "agent", limit: 300 }).then(setAgents).catch(() => setAgents([]));
  }, []);

  const commit = (next: ActionRow[]) => {
    setRows(next);
    onChange(rowsToActions(next));
  };

  const updateRow = (id: string, patch: Partial<ActionRow>) => {
    commit(rows.map((r) => (r.id === id ? ({ ...r, ...patch } as ActionRow) : r)));
  };

  const removeRow = (id: string) => commit(rows.filter((r) => r.id !== id));

  const addRow = (kind: ActionRow["kind"]) => commit([...rows, newActionRow(kind)]);

  return (
    <div>
      <div className="space-y-2">
        {rows.map((row) => (
          <div key={row.id} className="rounded border border-zdgray-200 p-2.5">
            <div className="mb-1.5 flex items-center justify-between">
              <span className="text-xs font-semibold text-zdgray-600">{KIND_LABEL[row.kind]}</span>
              <button onClick={() => removeRow(row.id)} className="text-zdgray-400 hover:text-red-600">
                <Trash2 size={13} />
              </button>
            </div>

            {row.kind === "comment" && (
              <div>
                <textarea
                  value={row.text}
                  onChange={(e) => updateRow(row.id, { text: e.target.value })}
                  rows={3}
                  placeholder="Texto de orientação / resposta…"
                  className="mb-2 w-full rounded border border-zdgray-300 px-2 py-1.5 text-sm"
                />
                <label className="flex items-center gap-2 text-xs text-zdgray-700">
                  <input
                    type="checkbox"
                    checked={row.isPublic}
                    onChange={(e) => updateRow(row.id, { isPublic: e.target.checked })}
                  />
                  Resposta pública (desmarcado = observação interna)
                </label>
              </div>
            )}

            {row.kind === "status" && (
              <select
                value={row.value}
                onChange={(e) => updateRow(row.id, { value: e.target.value })}
                className="w-full rounded border border-zdgray-300 px-2 py-1.5 text-sm"
              >
                <option value="">—</option>
                {STATUS_OPTIONS.map((s) => (
                  <option key={s.value} value={s.value}>
                    {s.label}
                  </option>
                ))}
              </select>
            )}

            {row.kind === "group_id" && (
              <select
                value={row.value}
                onChange={(e) => updateRow(row.id, { value: e.target.value })}
                className="w-full rounded border border-zdgray-300 px-2 py-1.5 text-sm"
              >
                <option value="">—</option>
                {groups.map((g) => (
                  <option key={g.id} value={g.zendesk_id}>
                    {g.name}
                  </option>
                ))}
              </select>
            )}

            {row.kind === "brand_id" && (
              <select
                value={row.value}
                onChange={(e) => updateRow(row.id, { value: e.target.value })}
                className="w-full rounded border border-zdgray-300 px-2 py-1.5 text-sm"
              >
                <option value="">—</option>
                {brands.map((b) => (
                  <option key={b.zendesk_id} value={b.zendesk_id}>
                    {b.name}
                  </option>
                ))}
              </select>
            )}

            {row.kind === "assignee_id" && (
              <select
                value={row.value}
                onChange={(e) => updateRow(row.id, { value: e.target.value })}
                className="w-full rounded border border-zdgray-300 px-2 py-1.5 text-sm"
              >
                <option value="">—</option>
                <option value="current_user">O próprio agente (quem aplicar)</option>
                {agents.map((a) => (
                  <option key={a.id} value={a.zendesk_id}>
                    {a.name}
                  </option>
                ))}
              </select>
            )}

            {row.kind === "priority" && (
              <select
                value={row.value}
                onChange={(e) => updateRow(row.id, { value: e.target.value })}
                className="w-full rounded border border-zdgray-300 px-2 py-1.5 text-sm"
              >
                <option value="">—</option>
                {PRIORITY_OPTIONS.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            )}

            {row.kind === "current_tags" && (
              <input
                value={row.value}
                onChange={(e) => updateRow(row.id, { value: e.target.value })}
                placeholder="tag_um tag_dois…"
                className="w-full rounded border border-zdgray-300 px-2 py-1.5 text-sm"
              />
            )}

            {row.kind === "custom" && (
              <div className="flex gap-2">
                <input
                  value={row.field}
                  onChange={(e) => updateRow(row.id, { field: e.target.value })}
                  placeholder="nome do campo (ex: custom_fields_123456)"
                  className="w-1/2 rounded border border-zdgray-300 px-2 py-1.5 text-sm"
                />
                <input
                  value={row.value}
                  onChange={(e) => updateRow(row.id, { value: e.target.value })}
                  placeholder="valor"
                  className="w-1/2 rounded border border-zdgray-300 px-2 py-1.5 text-sm"
                />
              </div>
            )}
          </div>
        ))}
      </div>

      <div className="mt-2 flex flex-wrap gap-1.5">
        {(Object.keys(KIND_LABEL) as ActionRow["kind"][]).map((kind) => (
          <button
            key={kind}
            type="button"
            onClick={() => addRow(kind)}
            className="flex items-center gap-1 rounded border border-zdgray-300 px-2 py-1 text-xs text-zdgray-700 hover:bg-zdgray-50"
          >
            <Plus size={11} />
            {KIND_LABEL[kind]}
          </button>
        ))}
      </div>
    </div>
  );
}
