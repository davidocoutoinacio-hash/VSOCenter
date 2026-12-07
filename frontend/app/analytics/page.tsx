import { Info } from "lucide-react";
import { api } from "@/lib/api";

export default async function AnalyticsHome() {
  const tickets = await api.tickets().catch(() => []);
  const agents = await api.users({ role: "agent", limit: 500 }).catch(() => []);

  const inQueue = tickets.filter((t) => ["new", "open"].includes(t.status)).length;
  const openLast24 = tickets.filter((t) => {
    const hrs = (Date.now() - new Date(t.created_at).getTime()) / 36e5;
    return hrs <= 24;
  }).length;

  return (
    <div className="px-8 py-8">
      <h1 className="text-2xl text-zdgray-900">Página inicial do monitoramento em tempo real</h1>
      <p className="mt-1 text-zdgray-600">
        Monitore as principais métricas e responda às tendências atuais conforme elas acontecem.
      </p>

      <div className="mt-6 grid grid-cols-3 gap-4">
        {["Tickets recebidos", "Progresso do ticket", "Produtividade do agente"].map((t) => (
          <div key={t} className="flex items-center justify-between rounded border border-zdgray-200 p-4">
            <span className="font-medium text-zdgray-900">{t}</span>
            <button className="rounded border border-blue-500 px-3 py-1 text-sm text-blue-600">Visualizar</button>
          </div>
        ))}
      </div>

      <div className="mt-8 grid grid-cols-3 gap-6">
        <div>
          <h2 className="mb-2 font-semibold text-zdgray-900">Filas</h2>
          <div className="rounded border border-zdgray-200 p-4">
            <div className="flex items-center gap-1 text-sm text-zdgray-600">
              Tickets na fila <Info size={12} />
            </div>
            <div className="mt-2 text-3xl font-semibold text-blue-600">{inQueue}</div>
            <div className="text-xs text-zdgray-500">Total (todos os canais)</div>
          </div>
        </div>
        <div>
          <h2 className="mb-2 font-semibold text-zdgray-900">Tickets</h2>
          <div className="rounded border border-zdgray-200 p-4">
            <div className="flex items-center gap-1 text-sm text-zdgray-600">
              Tickets criados – últimas 24 horas <Info size={12} />
            </div>
            <div className="mt-2 text-3xl font-semibold text-blue-600">{openLast24}</div>
          </div>
        </div>
        <div>
          <h2 className="mb-2 font-semibold text-zdgray-900">Agentes</h2>
          <div className="rounded border border-zdgray-200 p-4">
            <div className="flex items-center gap-1 text-sm text-zdgray-600">
              Agentes importados <Info size={12} />
            </div>
            <div className="mt-2 text-3xl font-semibold text-blue-600">{agents.length}</div>
            <div className="text-xs text-zdgray-500">Sem dados de presença em tempo real nesta fase</div>
          </div>
        </div>
      </div>
    </div>
  );
}
