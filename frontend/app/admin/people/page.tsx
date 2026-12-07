import AdminHeader from "@/components/admin/AdminHeader";
import { api } from "@/lib/api";

function initials(name: string) {
  return name.split(" ").filter(Boolean).slice(0, 2).map((p) => p[0]?.toUpperCase()).join("");
}

export default async function PeoplePage() {
  const [agents, groups] = await Promise.all([
    api.users({ role: "agent", limit: 500 }).catch(() => []),
    api.groups().catch(() => []),
  ]);
  const groupByZendeskId = new Map(groups.map((g) => [g.zendesk_id, g.name]));

  return (
    <div>
      <AdminHeader
        crumbs={["Pessoas", "Equipe", "Membros da equipe"]}
        title={
          <span className="flex items-center gap-2">
            Membros da equipe
            <span className="rounded bg-zdgray-100 px-2 py-0.5 text-xs font-medium text-zdgray-600">
              Somente leitura
            </span>
          </span>
        }
        description="Encontre e gerencie membros da equipe, de agentes a administradores."
      />
      <div className="px-8 py-4">
        <div className="mb-3 max-w-md">
          <input
            placeholder="Pesquisar membros da equipe"
            className="w-full rounded border border-zdgray-300 px-3 py-2 text-sm outline-none"
          />
        </div>
        <div className="mb-3 text-sm text-zdgray-600">
          {agents.length} membros da equipe importados (export original tem ~1.563 no total — ver Known Gaps)
        </div>
        <div className="overflow-hidden rounded border border-zdgray-200">
          <table className="w-full text-sm">
            <thead className="bg-zdgray-50 text-left text-xs uppercase text-zdgray-500">
              <tr>
                <th className="px-3 py-2">Membro da equipe</th>
                <th className="px-3 py-2">Grupo</th>
                <th className="px-3 py-2">Ativo</th>
              </tr>
            </thead>
            <tbody>
              {agents.map((a) => (
                <tr key={a.id} className="border-t border-zdgray-100 hover:bg-zdgray-50">
                  <td className="px-3 py-2">
                    <div className="flex items-center gap-2">
                      <span className="flex h-8 w-8 items-center justify-center rounded-full bg-zdgray-700 text-xs text-white">
                        {initials(a.name)}
                      </span>
                      <div>
                        <div className="font-medium text-blue-600">{a.name}</div>
                        <div className="text-xs text-zdgray-500">{a.email || "—"}</div>
                      </div>
                    </div>
                  </td>
                  <td className="px-3 py-2 text-zdgray-600">
                    {(a.default_group_id && groupByZendeskId.get(a.default_group_id)) || "—"}
                  </td>
                  <td className="px-3 py-2 text-zdgray-600">{a.active ? "Sim" : "Não"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
