"use client";

import { useEffect, useState } from "react";
import { X, Eye, Wand2, Clock } from "lucide-react";
import { api, Macro, Group } from "@/lib/api";

const STATUS_LABEL: Record<string, string> = {
  new: "Novo",
  open: "Aberto",
  pending: "Pendente",
  hold: "Em espera",
  solved: "Resolvido",
  closed: "Fechado",
};

export default function MacroGuidanceModal({
  macro,
  onClose,
  onApply,
}: {
  macro: Macro;
  onClose: () => void;
  onApply?: (macro: Macro) => void;
}) {
  const [groups, setGroups] = useState<Group[]>([]);
  const [applying, setApplying] = useState(false);

  useEffect(() => {
    api.groups().then(setGroups).catch(() => setGroups([]));
  }, []);

  const groupNameByZendeskId = new Map(groups.map((g) => [g.zendesk_id, g.name]));
  const commentAction = macro.actions.find((a) => a.field === "comment_value_html");
  const isPublicAction = macro.actions.find((a) => a.field === "comment_mode_is_public");
  const groupAction = macro.actions.find((a) => a.field === "group_id");
  const statusAction = macro.actions.find((a) => a.field === "status");
  const leaf = macro.title.includes("::") ? macro.title.split("::").slice(-1)[0].trim() : macro.title;
  const path = macro.title.includes("::") ? macro.title.split("::").slice(0, -1).join(" / ") : null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4" onClick={onClose}>
      <div
        className="max-h-[85vh] w-full max-w-lg overflow-y-auto rounded-lg bg-white shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 flex items-start justify-between gap-3 border-b border-zdgray-200 bg-white px-5 py-3">
          <div className="min-w-0">
            {path && <div className="truncate text-xs text-zdgray-400">{path}</div>}
            <div className="flex items-center gap-1.5 text-base font-semibold text-zdgray-900">
              <Eye size={14} className="flex-shrink-0 text-zdgray-400" />
              {leaf}
            </div>
          </div>
          <button onClick={onClose} className="flex-shrink-0 text-zdgray-400 hover:text-zdgray-700">
            <X size={18} />
          </button>
        </div>

        <div className="px-5 py-4">
          {macro.deadline_text && (
            <div className="mb-4 flex items-center gap-1.5 rounded border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800">
              <Clock size={14} className="flex-shrink-0" />
              Prazo (FCR): <strong>{macro.deadline_text}</strong>
            </div>
          )}
          {(groupAction || statusAction) && (
            <div className="mb-4 space-y-1 rounded border border-blue-200 bg-blue-50 px-3 py-2 text-sm text-blue-800">
              {statusAction && (
                <div>
                  Status ao aplicar → <strong>{STATUS_LABEL[statusAction.value] || statusAction.value}</strong>
                </div>
              )}
              {groupAction && (
                <div>
                  Encaminha para a fila →{" "}
                  <strong>{groupNameByZendeskId.get(Number(groupAction.value)) || `#${groupAction.value}`}</strong>
                </div>
              )}
            </div>
          )}

          {commentAction ? (
            <div>
              <div className="mb-1 text-xs font-semibold uppercase tracking-wide text-zdgray-500">
                Orientação (
                {isPublicAction?.value === "true" || isPublicAction?.value === true
                  ? "resposta pública"
                  : "observação interna"}
                )
              </div>
              <div
                className="prose prose-sm max-w-none rounded border border-zdgray-200 bg-zdgray-50 p-4"
                dangerouslySetInnerHTML={{ __html: commentAction.value }}
              />
            </div>
          ) : (
            <div className="text-sm text-zdgray-500">Esta macro não tem texto de orientação.</div>
          )}
        </div>

        <div className="sticky bottom-0 flex justify-end gap-2 border-t border-zdgray-100 bg-white px-5 py-3">
          <button onClick={onClose} className="rounded px-3 py-1.5 text-sm text-zdgray-700 hover:bg-zdgray-100">
            Fechar
          </button>
          {onApply && (
            <button
              disabled={applying}
              onClick={async () => {
                setApplying(true);
                try {
                  await onApply(macro);
                  onClose();
                } finally {
                  setApplying(false);
                }
              }}
              className="flex items-center gap-1.5 rounded bg-blue-600 px-3 py-1.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
            >
              <Wand2 size={13} />
              {applying ? "Aplicando…" : "Selecionar esta macro"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
