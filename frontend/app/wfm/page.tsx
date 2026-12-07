import { ChevronDown } from "lucide-react";
import { api } from "@/lib/api";

export default async function WfmActivityPage() {
  const [groups, agents] = await Promise.all([
    api.groups().catch(() => []),
    api.users({ role: "agent", limit: 500 }).catch(() => []),
  ]);

  const byGroup = groups
    .map((g) => ({ group: g, agents: agents.filter((a) => a.default_group_id === g.zendesk_id) }))
    .filter((g) => g.agents.length > 0)
    .slice(0, 15);

  return (
    <div className="flex h-full">
      <aside className="w-72 flex-shrink-0 border-r border-zdgray-200 px-4 py-4">
        <div className="mb-3 text-lg font-semibold text-zdgray-900">Monitoramento</div>
        <div className="rounded bg-zdred px-3 py-2 text-sm font-medium text-white">Atividade do agente</div>
        <div className="mt-1 px-3 py-2 text-sm text-zdgray-600">Status do agente</div>
        <div className="px-3 py-2 text-sm text-zdgray-600">Presença do agente</div>
        <div className="px-3 py-2 text-sm text-zdgray-600">Painéis de desempenho</div>
      </aside>

      <main className="min-w-0 flex-1 overflow-y-auto px-6 py-4">
        <h1 className="mb-4 text-lg text-zdgray-900">Atividade do agente</h1>
        <div className="mb-3 flex items-center gap-1 text-sm font-semibold text-zdgray-900">
          Por grupo
          <ChevronDown size={14} />
          <span className="ml-1 rounded-full bg-blue-600 px-1.5 text-xs text-white">{byGroup.length}</span>
        </div>
        <div className="max-w-md space-y-3">
          {byGroup.map(({ group, agents: gAgents }) => (
            <div key={group.id} className="rounded border border-zdgray-200 p-3">
              <div className="mb-1 font-medium text-zdgray-900">{group.name}</div>
              <ul className="space-y-1">
                {gAgents.slice(0, 8).map((a) => (
                  <li key={a.id} className="flex items-center gap-2 pl-3 text-sm text-zdgray-700">
                    <span className="h-5 w-5 rounded-full bg-zdgray-300" />
                    {a.name}
                  </li>
                ))}
              </ul>
            </div>
          ))}
          {byGroup.length === 0 && (
            <div className="text-sm text-zdgray-500">
              Nenhum agente com grupo padrão correspondente a um grupo importado.
            </div>
          )}
        </div>
        <p className="mt-6 max-w-md text-xs text-zdgray-500">
          A linha do tempo de presença/atividade minuto a minuto depende de eventos de login em tempo
          real que não existem no export estático do Zendesk — apenas a árvore real de grupos/agentes
          acima está implementada nesta fase.
        </p>
      </main>
    </div>
  );
}
