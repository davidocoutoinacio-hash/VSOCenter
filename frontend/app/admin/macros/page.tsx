"use client";

import { useEffect, useMemo, useState } from "react";
import { Search, Plus } from "lucide-react";
import { api, Macro } from "@/lib/api";
import { buildMacroTree, treeNodeFromApi, MacroTreeNode } from "@/lib/macroTree";
import MacroTree from "@/components/admin/MacroTree";
import MacroDocument from "@/components/admin/MacroDocument";
import MacroForm from "@/components/admin/MacroForm";

export default function AdminMacrosPage() {
  const [macros, setMacros] = useState<Macro[]>([]);
  const [groups, setGroups] = useState<{ zendesk_id: number; name: string }[]>([]);
  const [brands, setBrands] = useState<{ zendesk_id: number; name: string }[]>([]);
  const [fields, setFields] = useState<{ zendesk_id: number; title: string }[]>([]);
  const [selected, setSelected] = useState<Macro | null>(null);
  const [query, setQuery] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [editingMacro, setEditingMacro] = useState<Macro | null>(null);
  const [persistedTree, setPersistedTree] = useState<MacroTreeNode | null>(null);

  const loadMacros = () => api.macros(false).then(setMacros).catch(() => setMacros([]));
  const loadTree = () => api.macroTree(false).then((t) => setPersistedTree(treeNodeFromApi(t))).catch(() => setPersistedTree(null));

  useEffect(() => {
    loadMacros();
    loadTree();
    api.groups().then(setGroups).catch(() => setGroups([]));
    api.brands().then(setBrands).catch(() => setBrands([]));
    api.ticketFields().then(setFields).catch(() => setFields([]));
  }, []);

  const groupNameByZendeskId = useMemo(() => new Map(groups.map((g) => [g.zendesk_id, g.name])), [groups]);
  const brandNameByZendeskId = useMemo(() => new Map(brands.map((b) => [b.zendesk_id, b.name])), [brands]);
  const fieldTitleByZendeskId = useMemo(() => new Map(fields.map((f) => [f.zendesk_id, f.title])), [fields]);

  const filteredMacros = useMemo(() => {
    if (!query.trim()) return macros;
    const q = query.toLowerCase();
    return macros.filter((m) => m.title.toLowerCase().includes(q));
  }, [macros, query]);

  const searchedTree = useMemo(() => buildMacroTree(filteredMacros), [filteredMacros]);
  const tree = query.trim() ? searchedTree : persistedTree ?? searchedTree;

  const defaultPathPrefix = selected ? selected.title.split("::").slice(0, -1).join("::") : "";

  const handleDelete = async (m: Macro) => {
    if (!confirm(`Excluir a macro "${m.title}"?`)) return;
    await api.deleteMacro(m.id);
    setSelected(null);
    loadMacros();
    loadTree();
  };

  return (
    <div className="flex h-full">
      {formOpen && (
        <MacroForm
          initial={editingMacro}
          defaultPathPrefix={editingMacro ? undefined : defaultPathPrefix}
          onClose={() => setFormOpen(false)}
          onSaved={(saved) => {
            loadMacros();
            loadTree();
            setSelected(saved);
          }}
        />
      )}
      <aside className="flex w-96 flex-shrink-0 flex-col border-r border-zdgray-100">
        <div className="border-b border-zdgray-100 px-4 py-3">
          <div className="mb-2 flex items-center justify-between">
            <h1 className="text-lg font-semibold text-zdgray-900">Macros</h1>
            <div className="flex items-center gap-2">
              <span className="text-xs text-zdgray-500">{macros.length}</span>
              <button
                onClick={() => {
                  setEditingMacro(null);
                  setFormOpen(true);
                }}
                title="Adicionar macro"
                className="flex h-6 w-6 items-center justify-center rounded bg-blue-600 text-white hover:bg-blue-700"
              >
                <Plus size={13} />
              </button>
            </div>
          </div>
          <div className="relative">
            <Search size={13} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-zdgray-400" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Pesquisar macros…"
              className="w-full rounded border border-zdgray-300 py-1.5 pl-7 pr-2 text-sm outline-none"
            />
          </div>
        </div>
        <div className="flex-1 overflow-y-auto">
          <MacroTree root={tree} selectedId={selected?.id ?? null} onSelect={setSelected} />
          {macros.length > 0 && filteredMacros.length === 0 && (
            <div className="px-4 py-6 text-center text-sm text-zdgray-500">Nenhuma macro encontrada.</div>
          )}
        </div>
      </aside>

      <main className="min-w-0 flex-1 overflow-y-auto bg-white">
        {selected ? (
          <MacroDocument
            macro={selected}
            groupNameByZendeskId={groupNameByZendeskId}
            brandNameByZendeskId={brandNameByZendeskId}
            fieldTitleByZendeskId={fieldTitleByZendeskId}
            onEdit={() => {
              setEditingMacro(selected);
              setFormOpen(true);
            }}
            onDelete={() => handleDelete(selected)}
          />
        ) : (
          <div className="flex h-full items-center justify-center text-center text-sm text-zdgray-500">
            <div>
              <div className="mb-1 text-base font-medium text-zdgray-700">Selecione uma macro</div>
              As pastas seguem a estrutura real do título de cada macro (setor :: subsetor :: motivo :: …).
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
