import { Search } from "lucide-react";

const BUILTIN_DATASETS = ["Support: Tickets", "Support: SLAs", "Support: Backlog history", "Support: Updates history"];

export default function DatasetsPage() {
  return (
    <div className="flex h-full">
      <aside className="w-56 flex-shrink-0 border-r border-zdgray-100 px-4 py-4">
        <div className="mb-2 text-lg font-semibold text-zdgray-900">Conjuntos de dados</div>
        <div className="rounded bg-zdred px-2 py-1.5 text-sm text-white">Todos os conjuntos de dados</div>
        <div className="px-2 py-1.5 text-sm text-zdgray-600">Meus conjuntos de dados</div>
      </aside>
      <main className="min-w-0 flex-1 overflow-y-auto px-6 py-4">
        <h1 className="mb-1 text-xl text-zdgray-900">Todos os conjuntos de dados</h1>
        <p className="mb-4 max-w-2xl text-sm text-zdgray-600">
          Conjuntos de dados são coleções de dados da sua conta do Zendesk usados para criar relatórios.
        </p>
        <div className="relative mb-4 max-w-md">
          <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-zdgray-400" />
          <input
            placeholder="Pesquisar"
            className="w-full rounded border border-zdgray-300 py-2 pl-9 pr-3 text-sm outline-none"
          />
        </div>
        <div className="overflow-hidden rounded border border-zdgray-200">
          <table className="w-full text-sm">
            <thead className="bg-zdgray-50 text-left text-xs uppercase text-zdgray-500">
              <tr>
                <th className="px-3 py-2">Nome</th>
                <th className="px-3 py-2">Status</th>
                <th className="px-3 py-2">Criado por</th>
              </tr>
            </thead>
            <tbody>
              {BUILTIN_DATASETS.map((d) => (
                <tr key={d} className="border-t border-zdgray-100">
                  <td className="px-3 py-2 text-zdgray-900">{d} [default]</td>
                  <td className="px-3 py-2">
                    <span className="rounded bg-zdgray-100 px-1.5 py-0.5 text-xs text-zdgray-600">Padrão</span>
                  </td>
                  <td className="px-3 py-2 text-zdgray-600">SYSTEM</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-xs text-zdgray-500">
          Conjuntos de dados padrão.
        </p>
      </main>
    </div>
  );
}
