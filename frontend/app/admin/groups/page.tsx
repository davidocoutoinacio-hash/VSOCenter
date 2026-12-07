"use client";

import { useEffect, useState } from "react";
import { Pencil, Trash2 } from "lucide-react";
import { api, Group } from "@/lib/api";
import AdminHeader from "@/components/admin/AdminHeader";
import Modal from "@/components/admin/Modal";

function GroupForm({
  initial,
  onClose,
  onSaved,
}: {
  initial: Group | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [name, setName] = useState(initial?.name ?? "");
  const [description, setDescription] = useState(initial?.description ?? "");
  const [isPublic, setIsPublic] = useState(initial?.is_public ?? true);
  const [isDefault, setIsDefault] = useState(initial?.default ?? false);
  const [saving, setSaving] = useState(false);

  const submit = async () => {
    if (!name.trim()) return;
    setSaving(true);
    try {
      if (initial) {
        await api.updateGroup(initial.id, { name, description, is_public: isPublic, default: isDefault });
      } else {
        await api.createGroup({ name, description, is_public: isPublic, default: isDefault });
      }
      onSaved();
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal title={initial ? "Editar grupo" : "Adicionar grupo"} onClose={onClose}>
      <label className="mb-1 block text-xs font-semibold text-zdgray-700">Nome</label>
      <input
        autoFocus
        value={name}
        onChange={(e) => setName(e.target.value)}
        className="mb-3 w-full rounded border border-zdgray-300 px-2 py-1.5 text-sm"
      />
      <label className="mb-1 block text-xs font-semibold text-zdgray-700">Descrição</label>
      <textarea
        value={description}
        onChange={(e) => setDescription(e.target.value)}
        rows={2}
        className="mb-3 w-full rounded border border-zdgray-300 px-2 py-1.5 text-sm"
      />
      <label className="mb-2 flex items-center gap-2 text-sm text-zdgray-800">
        <input type="checkbox" checked={isPublic} onChange={(e) => setIsPublic(e.target.checked)} />
        Grupo público (visível a todos os agentes)
      </label>
      <label className="mb-4 flex items-center gap-2 text-sm text-zdgray-800">
        <input type="checkbox" checked={isDefault} onChange={(e) => setIsDefault(e.target.checked)} />
        Grupo padrão
      </label>
      <div className="flex justify-end gap-2">
        <button onClick={onClose} className="rounded px-3 py-1.5 text-sm text-zdgray-700 hover:bg-zdgray-100">
          Cancelar
        </button>
        <button
          disabled={saving || !name.trim()}
          onClick={submit}
          className="rounded bg-blue-600 px-3 py-1.5 text-sm font-semibold text-white disabled:opacity-50"
        >
          {saving ? "Salvando…" : initial ? "Salvar" : "Adicionar"}
        </button>
      </div>
    </Modal>
  );
}

export default function AdminGroupsPage() {
  const [groups, setGroups] = useState<Group[]>([]);
  const [editing, setEditing] = useState<Group | null>(null);
  const [showForm, setShowForm] = useState(false);

  const load = () => api.groups().then(setGroups).catch(() => setGroups([]));
  useEffect(() => {
    load();
  }, []);

  const handleDelete = async (g: Group) => {
    if (!confirm(`Excluir o grupo "${g.name}"?`)) return;
    await api.deleteGroup(g.id);
    load();
  };

  return (
    <div>
      {showForm && (
        <GroupForm
          initial={editing}
          onClose={() => {
            setShowForm(false);
            setEditing(null);
          }}
          onSaved={load}
        />
      )}
      <AdminHeader
        crumbs={["Pessoas", "Equipe", "Grupos"]}
        title="Grupos"
        description="Grupos organizam os agentes em equipes de atendimento, usadas por triggers, views e macros para roteamento."
        action={
          <button
            onClick={() => {
              setEditing(null);
              setShowForm(true);
            }}
            className="rounded bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
          >
            Adicionar grupo
          </button>
        }
      />
      <div className="px-8 py-4">
        <div className="mb-3 text-sm text-zdgray-600">{groups.length} grupos</div>
        <div className="overflow-hidden rounded border border-zdgray-200">
          <table className="w-full text-sm">
            <thead className="bg-zdgray-50 text-left text-xs uppercase text-zdgray-500">
              <tr>
                <th className="px-3 py-2">Nome</th>
                <th className="px-3 py-2">Público</th>
                <th className="px-3 py-2">Padrão</th>
                <th className="px-3 py-2"></th>
              </tr>
            </thead>
            <tbody>
              {groups.map((g) => (
                <tr key={g.id} className="border-t border-zdgray-100 hover:bg-zdgray-50">
                  <td className="px-3 py-2 font-medium text-blue-600">{g.name}</td>
                  <td className="px-3 py-2 text-zdgray-600">{g.is_public ? "Sim" : "Não"}</td>
                  <td className="px-3 py-2 text-zdgray-600">{g.default ? "Sim" : "Não"}</td>
                  <td className="px-3 py-2">
                    <div className="flex items-center gap-3">
                      <button
                        onClick={() => {
                          setEditing(g);
                          setShowForm(true);
                        }}
                        className="text-zdgray-500 hover:text-zdgray-900"
                        title="Editar"
                      >
                        <Pencil size={14} />
                      </button>
                      <button
                        onClick={() => handleDelete(g)}
                        className="text-zdgray-500 hover:text-red-600"
                        title="Excluir"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
