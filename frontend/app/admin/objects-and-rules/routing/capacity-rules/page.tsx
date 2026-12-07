"use client";

import { useEffect, useState } from "react";
import AdminHeader from "@/components/admin/AdminHeader";
import { api } from "@/lib/api";

export default function CapacityRulesPage() {
  const [attrs, setAttrs] = useState<{ id: number; zendesk_id: string; name: string }[]>([]);

  useEffect(() => {
    api.routingAttributes().then(setAttrs).catch(() => setAttrs([]));
  }, []);

  return (
    <div>
      <AdminHeader
        crumbs={["Objetos e regras", "Encaminhamento omnichannel", "Regras de capacidade"]}
        title="Regras de capacidade"
        description="Equilibre a carga de trabalho da sua equipe definindo as capacidades de trabalho com atribuição automática. Os agentes sempre podem ultrapassar a capacidade definida."
        action={
          <button className="rounded bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700">
            Adicionar regra de capacidade
          </button>
        }
      />
      <div className="px-8 py-4">
        <div className="mb-4 rounded border border-amber-200 bg-amber-50 px-3 py-2.5 text-sm text-amber-800">
          A interface de regras de capacidade ainda não está implementada. Abaixo estão os atributos de
          roteamento cadastrados.
        </div>
        <div className="mb-2 text-sm font-semibold text-zdgray-700">Atributos de roteamento importados</div>
        <div className="overflow-hidden rounded border border-zdgray-200">
          <table className="w-full text-sm">
            <thead className="bg-zdgray-50 text-left text-xs uppercase text-zdgray-500">
              <tr>
                <th className="px-3 py-2">ID</th>
                <th className="px-3 py-2">Nome</th>
              </tr>
            </thead>
            <tbody>
              {attrs.map((a) => (
                <tr key={a.id} className="border-t border-zdgray-100">
                  <td className="px-3 py-2 text-zdgray-500">{a.zendesk_id}</td>
                  <td className="px-3 py-2 text-zdgray-900">{a.name}</td>
                </tr>
              ))}
              {attrs.length === 0 && (
                <tr>
                  <td colSpan={2} className="px-3 py-6 text-center text-zdgray-500">
                    Carregando…
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
