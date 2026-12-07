"use client";

import { useEffect, useMemo, useState } from "react";
import { api, Macro } from "@/lib/api";
import { buildMacroTree } from "@/lib/macroTree";
import { useAgent } from "@/lib/session";
import MacroTree from "@/components/admin/MacroTree";
import MacroGuidanceModal from "./MacroGuidanceModal";

export default function MacroPicker({
  ticketId,
  onApply,
}: {
  ticketId?: number;
  onApply: (macroId: number, macroTitle: string) => Promise<void> | void;
}) {
  const { agent } = useAgent();
  const [macros, setMacros] = useState<Macro[]>([]);
  const [showAll, setShowAll] = useState(false);
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [applying, setApplying] = useState(false);
  const [previewMacro, setPreviewMacro] = useState<Macro | null>(null);
  const [confirmMacro, setConfirmMacro] = useState<Macro | null>(null);

  useEffect(() => {
    if (!agent) return;
    setShowAll(false);
    api
      .macros(true, agent.id, ticketId)
      .then(setMacros)
      .catch(() => setMacros([]));
  }, [agent, ticketId]);

  const loadAll = () => {
    setShowAll(true);
    api
      .macros(true)
      .then(setMacros)
      .catch(() => setMacros([]));
  };

  const filtered = useMemo(() => {
    if (!query.trim()) return macros;
    const q = query.toLowerCase();
    return macros.filter((m) => m.title.toLowerCase().includes(q));
  }, [macros, query]);

  const tree = useMemo(() => buildMacroTree(filtered), [filtered]);

  const apply = async (m: Macro) => {
    setApplying(true);
    try {
      await onApply(m.id, m.title);
      setOpen(false);
      setQuery("");
    } finally {
      setApplying(false);
    }
  };

  return (
    <div className="relative">
      <button
        className="rounded border border-zdgray-200 px-3 py-1.5 text-sm text-zdgray-900 hover:bg-zdgray-50"
        onClick={() => setOpen((o) => !o)}
      >
Selecionar macro ▾
      </button>
      {open && (
        <div className="absolute bottom-full right-0 z-10 mb-1 w-96 rounded border border-zdgray-200 bg-white shadow-lg">
          <input
            autoFocus
            placeholder="Buscar macro…"
            className="w-full border-b border-zdgray-200 px-3 py-2 text-sm outline-none"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <div className={`max-h-80 overflow-y-auto ${applying ? "pointer-events-none opacity-50" : ""}`}>
            <MacroTree root={tree} selectedId={null} onSelect={setConfirmMacro} onPreview={setPreviewMacro} />
            {macros.length > 0 && filtered.length === 0 && (
              <div className="px-3 py-4 text-center text-sm text-zdgray-700">Nenhuma macro encontrada.</div>
            )}
            {macros.length === 0 && (
              <div className="px-3 py-4 text-center text-sm text-zdgray-700">
                {agent ? "Nenhuma macro disponível para o grupo deste agente/ticket." : "Carregando…"}
              </div>
            )}
          </div>
          {!showAll && (
            <button
              onClick={loadAll}
              className="w-full border-t border-zdgray-200 px-3 py-2 text-left text-xs text-blue-600 hover:bg-zdgray-50"
            >
              Restrito ao grupo do agente/ticket — ver todas as macros
            </button>
          )}
        </div>
      )}
      {previewMacro && (
        <MacroGuidanceModal macro={previewMacro} onClose={() => setPreviewMacro(null)} onApply={apply} />
      )}
      {confirmMacro && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4"
          onClick={() => setConfirmMacro(null)}
        >
          <div className="w-full max-w-sm rounded-lg bg-white p-5 shadow-xl" onClick={(e) => e.stopPropagation()}>
            <div className="mb-4 text-sm text-zdgray-900">
              Deseja aplicar a macro{" "}
              <span className="font-semibold">
                "
                {confirmMacro.title.includes("::")
                  ? confirmMacro.title.split("::").slice(-1)[0].trim()
                  : confirmMacro.title}
                "
              </span>
              ?
            </div>
            <div className="flex justify-end gap-2">
              <button
                onClick={() => setConfirmMacro(null)}
                className="rounded px-3 py-1.5 text-sm text-zdgray-700 hover:bg-zdgray-100"
              >
                Cancelar
              </button>
              <button
                disabled={applying}
                onClick={async () => {
                  const m = confirmMacro;
                  setConfirmMacro(null);
                  await apply(m);
                }}
                className="rounded bg-blue-600 px-3 py-1.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
              >
                Confirmar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
