"use client";

import { useState } from "react";
import { api, Automation } from "@/lib/api";
import { ActionEntry } from "@/lib/actionRows";
import Modal from "./Modal";
import ActionBuilder from "./ActionBuilder";
import ConditionBuilder, { Conditions, HOURS_FIELD_OPTIONS } from "./ConditionBuilder";

function normalizeConditions(raw: any): Conditions {
  const norm = (list: any[]) =>
    (list || []).map((c) => ({ field: c.field ?? "", operator: c.operator ?? "is", value: String(c.value ?? "") }));
  return { all: norm(raw?.all), any: norm(raw?.any) };
}

export default function AutomationForm({
  initial,
  onClose,
  onSaved,
}: {
  initial: Automation | null;
  onClose: () => void;
  onSaved: (a: Automation) => void;
}) {
  const [title, setTitle] = useState(initial?.title ?? "");
  const [active, setActive] = useState(initial?.active ?? true);
  const [conditions, setConditions] = useState<Conditions>(normalizeConditions(initial?.conditions));
  const [actions, setActions] = useState<ActionEntry[]>(initial?.actions ?? []);
  const [saving, setSaving] = useState(false);

  const submit = async () => {
    if (!title.trim()) return;
    setSaving(true);
    try {
      const payload = { title: title.trim(), active, conditions, actions };
      const saved = initial ? await api.updateAutomation(initial.id, payload) : await api.createAutomation(payload);
      onSaved(saved);
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal title={initial ? "Editar automação" : "Adicionar automação"} onClose={onClose} width="max-w-2xl">
      <label className="mb-1 block text-xs font-semibold text-zdgray-700">Título</label>
      <input
        autoFocus
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        className="mb-3 w-full rounded border border-zdgray-300 px-2 py-1.5 text-sm"
      />

      <label className="mb-4 flex items-center gap-2 text-sm text-zdgray-800">
        <input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} />
        Automação ativa
      </label>

      <div className="mb-4 rounded border border-blue-100 bg-blue-50 px-3 py-2 text-xs text-blue-800">
        Diferente de triggers, automações rodam periodicamente contra todos os tickets não fechados — use os campos
        &quot;Horas desde: …&quot; para condições de tempo decorrido (o equivalente a SLA), em vez de um evento
        único.
      </div>

      <div className="mb-4 border-t border-zdgray-100 pt-3">
        <div className="mb-1 text-xs font-semibold text-zdgray-700">Condições</div>
        <ConditionBuilder conditions={conditions} onChange={setConditions} extraFieldOptions={HOURS_FIELD_OPTIONS} />
      </div>

      <div className="border-t border-zdgray-100 pt-3">
        <label className="mb-1 block text-xs font-semibold text-zdgray-700">Ações ao disparar</label>
        <ActionBuilder actions={actions} onChange={setActions} />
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
          {saving ? "Salvando…" : initial ? "Salvar" : "Adicionar"}
        </button>
      </div>
    </Modal>
  );
}
