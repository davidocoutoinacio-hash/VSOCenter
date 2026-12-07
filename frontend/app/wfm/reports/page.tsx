"use client";

import { useState } from "react";
import { ChevronDown, Folder, FileText, Plus } from "lucide-react";

const TEMPLATES = ["Visualização pausa - Timeline", "Controle de Tickets"];

export default function WfmReportsPage() {
  const [selected, setSelected] = useState<string | null>(null);

  return (
    <div className="flex h-full">
      <aside className="w-72 flex-shrink-0 border-r border-zdgray-100 px-4 py-4">
        <div className="mb-2 flex items-center justify-between">
          <div className="text-lg font-semibold text-zdgray-900">Relatórios</div>
          <Plus size={16} className="text-zdgray-500" />
        </div>
        <div className="flex items-center gap-1 py-1 text-sm text-zdgray-700">
          <ChevronDown size={13} />
          <Folder size={14} className="text-zdgray-400" />
          Modelos de relatórios personalizados
        </div>
        <ul className="ml-5">
          {TEMPLATES.map((t) => (
            <li key={t}>
              <button
                onClick={() => setSelected(t)}
                className={`flex w-full items-center gap-1.5 rounded px-1 py-1 text-left text-sm ${
                  selected === t ? "bg-zdgray-100 text-zdgray-900" : "text-zdgray-700 hover:bg-zdgray-50"
                }`}
              >
                <FileText size={13} className="text-zdgray-400" />
                {t}
              </button>
            </li>
          ))}
        </ul>
      </aside>
      <main className="flex min-w-0 flex-1 items-center justify-center">
        {selected ? (
          <div className="text-center">
            <div className="text-base font-medium text-zdgray-900">{selected}</div>
            <p className="mt-1 max-w-sm text-sm text-zdgray-500">
              Sem dados de pausa/atividade históricos no export para gerar este relatório.
            </p>
          </div>
        ) : (
          <div className="text-center">
            <div className="text-base font-medium text-zdgray-900">Selecione os modelos</div>
            <p className="mt-1 text-sm text-zdgray-500">Selecione um modelo para ajustar as configurações e gerar seu relatório</p>
          </div>
        )}
      </main>
    </div>
  );
}
