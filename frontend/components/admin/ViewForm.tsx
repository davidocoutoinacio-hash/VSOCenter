"use client";

import { useEffect, useState } from "react";
import { api, Group, View } from "@/lib/api";
import Modal from "./Modal";
import ConditionBuilder, { Conditions } from "./ConditionBuilder";

const AVAILABLE_COLUMNS = [
  { id: "ticket_id", title: "ID" },
  { id: "custom_status_id", title: "Status do ticket" },
  { id: "subject", title: "Assunto" },
  { id: "requester", title: "Solicitante" },
  { id: "assignee", title: "Atribuído" },
  { id: "created", title: "Data da solicitação" },
  { id: "updated", title: "Atualizado" },
  { id: "sla_next_breach_at", title: "SLA" },
];

function normalizeConditions(raw: any): Conditions {
  const norm = (list: any[]) =>
    (list || []).map((c) => ({ field: c.field ?? "", operator: c.operator ?? "is", value: String(c.value ?? "") }));
  return { all: norm(raw?.all), any: norm(raw?.any) };
}

export default function ViewForm({
  initial,
  onClose,
  onSaved,
}: {
  initial: View | null;
  onClose: () => void;
  onSaved: (v: View) => void;
}) {
  const [title, setTitle] = useState(initial?.title ?? "");
  const [active, setActive] = useState(initial?.active ?? true);
  const [restrictionGroupId, setRestrictionGroupId] = useState<string>(
    initial?.restriction?.type === "Group" ? String(initial.restriction.id) : ""
  );
  const [conditions, setConditions] = useState<Conditions>(normalizeConditions(initial?.conditions));
  const [columns, setColumns] = useState<Set<string>>(
    new Set(
      initial?.execution?.columns?.length
        ? initial.execution.columns.map((c: any) => String(c.id))
        : ["ticket_id", "custom_status_id", "updated", "subject", "requester"]
    )
  );
  const [groups, setGroups] = useState<Group[]>([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api.groups().then(setGroups).catch(() => setGroups([]));
  }, []);

  const toggleColumn = (id: string) => {
    setColumns((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const submit = async () => {
    if (!title.trim()) return;
    setSaving(true);
    try {
      const restriction = restrictionGroupId
        ? { type: "Group", id: Number(restrictionGroupId), ids: [Number(restrictionGroupId)] }
        : null;
      const execution = {
        ...(initial?.execution || {}),
        columns: AVAILABLE_COLUMNS.filter((c) => columns.has(c.id)),
      };
      const payload = { title: title.trim(), active, restriction, conditions, execution };
      const saved = initial ? await api.updateView(initial.id, payload) : await api.createView(payload);
      onSaved(saved);
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal title={initial ? "Editar visualização" : "Criar visualização"} onClose={onClose} width="max-w-2xl">
      <label className="mb-1 block text-xs font-semibold text-zdgray-700">
        Título (use :: para agrupar — ex: Atendimento e-mail::Pendente)
      </label>
      <input
        autoFocus
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        className="mb-3 w-full rounded border border-zdgray-300 px-2 py-1.5 text-sm"
      />

      <label className="mb-1 block text-xs font-semibold text-zdgray-700">Disponível para</label>
      <select
        value={restrictionGroupId}
        onChange={(e) => setRestrictionGroupId(e.target.value)}
        className="mb-3 w-full rounded border border-zdgray-300 px-2 py-1.5 text-sm"
      >
        <option value="">Todos os agentes</option>
        {groups.map((g) => (
          <option key={g.id} value={g.zendesk_id}>
            Grupo: {g.name}
          </option>
        ))}
      </select>

      <label className="mb-4 flex items-center gap-2 text-sm text-zdgray-800">
        <input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} />
        Visualização ativa
      </label>

      <div className="mb-4 border-t border-zdgray-100 pt-3">
        <div className="mb-1 text-xs font-semibold text-zdgray-700">Condições — quais tickets aparecem aqui</div>
        <ConditionBuilder conditions={conditions} onChange={setConditions} />
      </div>

      <div className="border-t border-zdgray-100 pt-3">
        <div className="mb-2 text-xs font-semibold text-zdgray-700">Colunas da tabela</div>
        <div className="flex flex-wrap gap-2">
          {AVAILABLE_COLUMNS.map((c) => (
            <label
              key={c.id}
              className={`flex items-center gap-1.5 rounded border px-2 py-1 text-xs ${
                columns.has(c.id) ? "border-blue-400 bg-blue-50 text-blue-700" : "border-zdgray-300 text-zdgray-700"
              }`}
            >
              <input type="checkbox" checked={columns.has(c.id)} onChange={() => toggleColumn(c.id)} className="hidden" />
              {c.title}
            </label>
          ))}
        </div>
      </div>

      <div className="mt-4 flex justify-end gap-2">
        <button onClick={onClose} className="rounded px-3 py-1.5 text-sm text-zdgray-700 hover:bg-zdgray-100">
          Cancelar
        </button>
        <button
          disabled={saving || !title.trim()}
          onClick={submit}
          className="rounded bg-blue-600 px-3 py-1.5 text-sm font-semibold text-white disabled:opacity-50"
        >
          {saving ? "Salvando…" : initial ? "Salvar" : "Criar"}
        </button>
      </div>
    </Modal>
  );
}
