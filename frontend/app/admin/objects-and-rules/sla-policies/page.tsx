"use client";

import { useEffect, useState } from "react";
import { Plus, Pencil, Trash2 } from "lucide-react";
import { api, SlaPolicy } from "@/lib/api";
import AdminHeader from "@/components/admin/AdminHeader";
import SlaPolicyForm from "@/components/admin/SlaPolicyForm";

const METRIC_LABEL: Record<string, string> = {
  first_reply_time: "1ª resposta",
  next_reply_time: "Próxima resposta",
  requester_wait_time: "Espera do solicitante",
  agent_work_time: "Trabalho do agente",
  resolution_time: "Resolução",
};

export default function SlaPoliciesPage() {
  const [policies, setPolicies] = useState<SlaPolicy[]>([]);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<SlaPolicy | null>(null);

  const load = () => api.slaPolicies().then(setPolicies).catch(() => setPolicies([]));
  useEffect(() => {
    load();
  }, []);

  const handleDelete = async (p: SlaPolicy) => {
    if (!confirm(`Excluir a política "${p.title}"?`)) return;
    await api.deleteSlaPolicy(p.id);
    load();
  };

  return (
    <div>
      {formOpen && (
        <SlaPolicyForm initial={editing} onClose={() => setFormOpen(false)} onSaved={load} />
      )}
      <AdminHeader
        crumbs={["Objetos e regras", "Políticas de SLA"]}
        title="Políticas de SLA"
        description="Metas de tempo por prioridade."
        action={
          <button
            onClick={() => {
              setEditing(null);
              setFormOpen(true);
            }}
            className="flex items-center gap-1.5 rounded bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
          >
            <Plus size={14} />
            Nova política
          </button>
        }
      />
      <div className="px-8 py-4">
        {policies.length === 0 && (
          <div className="rounded border border-amber-200 bg-amber-50 px-3 py-2.5 text-sm text-amber-800">
            Nenhuma política de SLA cadastrada ainda.
          </div>
        )}
        <div className="space-y-3">
          {policies.map((p) => (
            <div key={p.id} className="rounded border border-zdgray-200 p-4">
              <div className="mb-2 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-zdgray-900">{p.title}</span>
                  <span
                    className={`rounded px-1.5 py-0.5 text-xs font-medium ${
                      p.active ? "bg-green-100 text-green-700" : "bg-zdgray-100 text-zdgray-500"
                    }`}
                  >
                    {p.active ? "Ativa" : "Inativa"}
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <button
                    onClick={() => {
                      setEditing(p);
                      setFormOpen(true);
                    }}
                    className="text-zdgray-500 hover:text-zdgray-900"
                  >
                    <Pencil size={14} />
                  </button>
                  <button onClick={() => handleDelete(p)} className="text-zdgray-500 hover:text-red-600">
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
              {Object.keys(p.metrics).length === 0 ? (
                <div className="text-xs text-zdgray-400">Sem metas definidas.</div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="text-xs">
                    <thead>
                      <tr className="text-zdgray-500">
                        <th className="pr-3 text-left font-medium">Prioridade</th>
                        {Object.keys(METRIC_LABEL).map((m) => (
                          <th key={m} className="px-3 text-left font-medium">
                            {METRIC_LABEL[m]}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {Object.entries(p.metrics).map(([priority, m]) => (
                        <tr key={priority} className="border-t border-zdgray-100">
                          <td className="pr-3 py-1 font-medium text-zdgray-800">{priority}</td>
                          {Object.keys(METRIC_LABEL).map((mk) => (
                            <td key={mk} className="px-3 py-1 text-zdgray-600">
                              {m[mk] != null ? `${(m[mk] / 60).toFixed(1)}h` : "—"}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
