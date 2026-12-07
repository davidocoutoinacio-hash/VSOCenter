import AdminHeader from "@/components/admin/AdminHeader";
import { api } from "@/lib/api";

const STATS = [
  ["Total de chamadas na fila", "0"],
  ["Retornos de chamada na fila", "0"],
  ["Retornos de chamada do widget na fila", "0"],
  ["Agentes online", "0"],
  ["Tempo médio de espera", "00:00"],
  ["Tempo de espera mais longo", "00:00"],
];

export default async function TalkPage() {
  const agents = await api.users({ role: "agent", limit: 500 }).catch(() => []);
  const groups = await api.groups().catch(() => []);

  return (
    <div>
      <AdminHeader
        crumbs={["Canais", "Talk e e-mail", "Talk"]}
        title="Talk Enterprise"
        description={`${agents.length} agentes do Talk · 0 de ${agents.length} agentes do Talk ativados.`}
      />
      <div className="px-8 py-4">
        <div className="mb-4 border-b border-zdgray-200 pb-1 text-sm font-medium text-blue-600">
          Painel de controle
        </div>

        <div className="mb-2 text-sm font-semibold text-zdgray-900">Atividade da fila atual</div>
        <div className="mb-6 grid grid-cols-3 gap-px overflow-hidden rounded border border-zdgray-200 bg-zdgray-200 sm:grid-cols-6">
          {STATS.map(([label, value]) => (
            <div key={label} className="bg-white p-3 text-center">
              <div className="text-xs text-zdgray-500">{label}</div>
              <div className="mt-2 text-xl font-semibold text-zdgray-900">{value}</div>
            </div>
          ))}
        </div>

        <div className="mb-2 flex items-center justify-between">
          <div className="text-sm font-semibold text-zdgray-900">
            Atividade dos agentes <span className="font-normal text-zdgray-500">Todos os grupos ({groups.length})</span>
          </div>
        </div>
        <div className="overflow-hidden rounded border border-zdgray-200">
          <table className="w-full text-sm">
            <thead className="bg-zdgray-50 text-left text-xs uppercase text-zdgray-500">
              <tr>
                <th className="px-3 py-2">Agente</th>
                <th className="px-3 py-2">Status</th>
                <th className="px-3 py-2">Tempo total online</th>
                <th className="px-3 py-2">Tempo total disponível</th>
                <th className="px-3 py-2">Tempo total de conversa</th>
                <th className="px-3 py-2">Chamadas aceitas</th>
              </tr>
            </thead>
            <tbody>
              {agents.slice(0, 25).map((a) => (
                <tr key={a.id} className="border-t border-zdgray-100 hover:bg-zdgray-50">
                  <td className="px-3 py-2 font-medium text-blue-600">{a.name}</td>
                  <td className="px-3 py-2 text-zdgray-600">
                    <span className="mr-1.5 inline-block h-2 w-2 rounded-full bg-zdgray-300" />
                    Offline
                  </td>
                  <td className="px-3 py-2 text-zdgray-600">00:00:00</td>
                  <td className="px-3 py-2 text-zdgray-600">00:00:00</td>
                  <td className="px-3 py-2 text-zdgray-600">00:00:00</td>
                  <td className="px-3 py-2 text-zdgray-600">0</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-xs text-zdgray-500">
          Sem provedor de telefonia conectado — todos os agentes aparecem Offline com contadores
          zerados.
        </p>
      </div>
    </div>
  );
}
