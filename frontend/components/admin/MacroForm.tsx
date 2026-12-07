"use client";

import { useEffect, useState } from "react";
import { api, Group, Macro } from "@/lib/api";
import { ActionEntry } from "@/lib/actionRows";
import Modal from "./Modal";
import ActionBuilder from "./ActionBuilder";

export default function MacroForm({
  initial,
  defaultPathPrefix,
  onClose,
  onSaved,
}: {
  initial: Macro | null;
  defaultPathPrefix?: string;
  onClose: () => void;
  onSaved: (m: Macro) => void;
}) {
  const [title, setTitle] = useState(initial ? initial.title : defaultPathPrefix ? `${defaultPathPrefix}::` : "");
  const [active, setActive] = useState(initial?.active ?? true);
  const [restrictionGroupId, setRestrictionGroupId] = useState<string>(
    initial?.restriction?.type === "Group" ? String(initial.restriction.id) : ""
  );
  const [actions, setActions] = useState<ActionEntry[]>(initial?.actions ?? []);
  const [groups, setGroups] = useState<Group[]>([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api.groups().then(setGroups).catch(() => setGroups([]));
  }, []);

  const submit = async () => {
    if (!title.trim()) return;
    setSaving(true);
    try {
      const restriction = restrictionGroupId
        ? { type: "Group", id: Number(restrictionGroupId), ids: [Number(restrictionGroupId)] }
        : null;
      const payload = { title: title.trim(), active, restriction, actions };
      const saved = initial ? await api.updateMacro(initial.id, payload) : await api.createMacro(payload);
      onSaved(saved);
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal title={initial ? "Editar macro" : "Adicionar macro"} onClose={onClose} width="max-w-2xl">
      <label className="mb-1 block text-xs font-semibold text-zdgray-700">
        Título (use :: para organizar em pastas — ex: Setor::Subsetor::Nome da macro)
      </label>
      <input
        autoFocus
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        placeholder="Categoria::Subcategoria::Nome da macro"
        className="mb-3 w-full rounded border border-zdgray-300 px-2 py-1.5 text-sm"
      />

      <label className="mb-1 block text-xs font-semibold text-zdgray-700">Restrição</label>
      <select
        value={restrictionGroupId}
        onChange={(e) => setRestrictionGroupId(e.target.value)}
        className="mb-3 w-full rounded border border-zdgray-300 px-2 py-1.5 text-sm"
      >
        <option value="">Global (todos os agentes)</option>
        {groups.map((g) => (
          <option key={g.id} value={g.zendesk_id}>
            Restrita ao grupo: {g.name}
          </option>
        ))}
      </select>

      <label className="mb-2 flex items-center gap-2 text-sm text-zdgray-800">
        <input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} />
        Macro ativa
      </label>

      <div className="mt-3 border-t border-zdgray-100 pt-3">
        <label className="mb-1 block text-xs font-semibold text-zdgray-700">Ações ao aplicar</label>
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
