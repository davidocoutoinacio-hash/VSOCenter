import { Search, Sparkles } from "lucide-react";

export default function ReportsPage() {
  return (
    <div className="flex h-full">
      <aside className="w-56 flex-shrink-0 border-r border-zdgray-100 px-4 py-4">
        <div className="mb-2 text-lg font-semibold text-zdgray-900">Relatórios</div>
        <div className="rounded bg-zdred px-2 py-1.5 text-sm text-white">Todos os relatórios</div>
        <div className="px-2 py-1.5 text-sm text-zdgray-600">Favoritos</div>
        <div className="px-2 py-1.5 text-sm text-zdgray-600">Meus relatórios</div>
        <div className="px-2 py-1.5 text-sm text-zdgray-600">Atualizado recentemente</div>
      </aside>
      <main className="min-w-0 flex-1 overflow-y-auto px-6 py-4">
        <div className="mb-3 flex items-center justify-between">
          <h1 className="text-xl text-zdgray-900">Todos os relatórios</h1>
          <div className="flex gap-2">
            <button className="flex items-center gap-1 rounded border border-zdgray-300 px-3 py-1.5 text-sm text-zdgray-700">
              <Sparkles size={14} />
              Relatório rápido
            </button>
            <button className="rounded bg-blue-600 px-3 py-1.5 text-sm font-semibold text-white">Criar relatório</button>
          </div>
        </div>
        <div className="relative mb-4 max-w-md">
          <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-zdgray-400" />
          <input
            placeholder="Pesquisar"
            className="w-full rounded border border-zdgray-300 py-2 pl-9 pr-3 text-sm outline-none"
          />
        </div>
        <div className="rounded border border-amber-200 bg-amber-50 px-3 py-2.5 text-sm text-amber-800">
          Nenhum relatório disponível.
        </div>
      </main>
    </div>
  );
}
