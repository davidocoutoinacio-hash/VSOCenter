"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Plus, Pencil, Trash2 } from "lucide-react";
import { api, Group, View } from "@/lib/api";
import AdminHeader from "@/components/admin/AdminHeader";
import ViewForm from "@/components/admin/ViewForm";

function availableFor(restriction: any, groupNameByZendeskId: Map<number, string>) {
  if (!restriction) return "Todos os agentes";
  if (restriction.type !== "Group" || !Array.isArray(restriction.ids)) return restriction.type;
  const names = restriction.ids.map((id: number) => groupNameByZendeskId.get(id)).filter(Boolean);
  if (names.length === 0) return `${restriction.ids.length} grupos`;
  if (names.length <= 2) return names.join(", ");
  return `${names.slice(0, 2).join(", ")}, +${names.length - 2}`;
}

export default function AdminViewsPage() {
  const [views, setViews] = useState<View[]>([]);
  const [groups, setGroups] = useState<Group[]>([]);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<View | null>(null);

  const load = () => api.views().then(setViews).catch(() => setViews([]));
  useEffect(() => {
    load();
    api.groups().then(setGroups).catch(() => setGroups([]));
  }, []);

  const groupNameByZendeskId = useMemo(() => new Map(groups.map((g) => [g.zendesk_id, g.name])), [groups]);

  const handleDelete = async (v: View) => {
    if (!confirm(`Excluir a visualização "${v.title}"?`)) return;
    await api.deleteView(v.id);
    load();
  };

  return (
    <div>
      {formOpen && (
        <ViewForm
          initial={editing}
          onClose={() => setFormOpen(false)}
          onSaved={load}
        />
      )}
      <AdminHeader
        crumbs={["Espaços de trabalho", "Ferramentas de agente", "Visualizações"]}
        title="Visualizações"
        description="As visualizações são uma maneira de organizar seus tickets agrupando-os em listas com base em critérios específicos."
        action={
          <button
            onClick={() => {
              setEditing(null);
              setFormOpen(true);
            }}
            className="flex items-center gap-1.5 rounded bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
          >
            <Plus size={14} />
            Criar visualização
          </button>
        }
      />
      <div className="px-8 py-4">
        <div className="mb-3 text-sm text-zdgray-600">{views.length} visualizações</div>
        <div className="overflow-hidden rounded border border-zdgray-200">
          <table className="w-full text-sm">
            <thead className="bg-zdgray-50 text-left text-xs uppercase text-zdgray-500">
              <tr>
                <th className="px-3 py-2">Nome</th>
                <th className="px-3 py-2">Status</th>
                <th className="px-3 py-2">Disponível para</th>
                <th className="px-3 py-2"></th>
              </tr>
            </thead>
            <tbody>
              {views.map((v) => (
                <tr key={v.id} className="border-t border-zdgray-100 hover:bg-zdgray-50">
                  <td className="px-3 py-2 font-medium text-blue-600">{v.title}</td>
                  <td className="px-3 py-2">
                    <span
                      className={`rounded px-1.5 py-0.5 text-xs font-medium text-white ${
                        v.active ? "bg-green-600" : "bg-zdgray-400"
                      }`}
                    >
                      {v.active ? "Ativo" : "Inativo"}
                    </span>
                  </td>
                  <td className="max-w-xs truncate px-3 py-2 text-zdgray-600">
                    {availableFor(v.restriction, groupNameByZendeskId)}
                  </td>
                  <td className="px-3 py-2">
                    <div className="flex items-center gap-3">
                      <Link href={`/views/${v.id}`} className="text-blue-600 hover:underline">
                        Abrir na fila →
                      </Link>
                      <button
                        onClick={() => {
                          setEditing(v);
                          setFormOpen(true);
                        }}
                        className="text-zdgray-500 hover:text-zdgray-900"
                        title="Editar"
                      >
                        <Pencil size={14} />
                      </button>
                      <button
                        onClick={() => handleDelete(v)}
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
