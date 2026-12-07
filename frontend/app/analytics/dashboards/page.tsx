"use client";

import { useEffect, useState } from "react";
import { Share2, Maximize2 } from "lucide-react";
import { api } from "@/lib/api";

const TABS = [
  "Tickets na fila padrão",
  "Tickets na fila personalizada",
  "Tempos de espera na fila padrão",
  "Tempos de espera na fila personalizada",
  "Disponibilidade do agente",
  "Tickets recebidos por marca",
  "Tickets recebidos por grupo",
];

export default function DashboardsPage() {
  const [tab, setTab] = useState(TABS[0]);
  const [emailCount, setEmailCount] = useState(0);

  useEffect(() => {
    api.tickets().then((all) => setEmailCount(all.length)).catch(() => {});
  }, []);

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between border-b border-zdgray-100 px-6 py-3">
        <div className="text-sm text-zdgray-500">Tickets recebidos</div>
        <div className="flex items-center gap-3">
          <button className="flex items-center gap-1 text-sm font-medium text-blue-600 hover:underline">
            <Share2 size={14} />
            Compartilhar
          </button>
          <Maximize2 size={15} className="text-zdgray-400" />
        </div>
      </div>
      <div className="flex min-h-0 flex-1">
        <aside className="w-56 flex-shrink-0 border-r border-zdgray-100 px-4 py-4">
          <div className="mb-2 text-sm font-semibold text-zdgray-900">Abas</div>
          <ul className="space-y-0.5">
            {TABS.map((t) => (
              <li key={t}>
                <button
                  onClick={() => setTab(t)}
                  className={`block w-full rounded px-2 py-1.5 text-left text-sm ${
                    tab === t ? "bg-blue-50 font-medium text-blue-700" : "text-zdgray-700 hover:bg-zdgray-50"
                  }`}
                >
                  {t}
                </button>
              </li>
            ))}
          </ul>
        </aside>
        <main className="min-w-0 flex-1 overflow-y-auto px-6 py-4">
          <h1 className="mb-4 text-xl text-zdgray-900">{tab}</h1>
          <div className="max-w-xs rounded border border-zdgray-200 p-4">
            <div className="text-sm text-zdgray-500">Total (todos os canais, snapshot atual)</div>
            <div className="mt-2 text-3xl font-semibold text-blue-600">{emailCount}</div>
          </div>
          <p className="mt-4 max-w-lg text-xs text-zdgray-500">
            Gráficos de série histórica ainda não estão implementados. Apenas o total atual, calculado a
            partir dos tickets no banco, é exibido.
          </p>
        </main>
      </div>
    </div>
  );
}
