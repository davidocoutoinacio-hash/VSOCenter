"use client";

import { Pencil, Trash2 } from "lucide-react";
import { Macro } from "@/lib/api";

const STATUS_LABEL: Record<string, string> = {
  new: "Novo",
  open: "Aberto",
  pending: "Pendente",
  hold: "Em espera",
  solved: "Resolvido",
  closed: "Fechado",
};

export default function MacroDocument({
  macro,
  groupNameByZendeskId,
  brandNameByZendeskId,
  fieldTitleByZendeskId,
  onEdit,
  onDelete,
}: {
  macro: Macro;
  groupNameByZendeskId: Map<number, string>;
  brandNameByZendeskId: Map<number, string>;
  fieldTitleByZendeskId: Map<number, string>;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const pathSegments = macro.title.split("::").map((s) => s.trim());
  const commentAction = macro.actions.find((a) => a.field === "comment_value_html");
  const isPublicAction = macro.actions.find((a) => a.field === "comment_mode_is_public");
  const groupAction = macro.actions.find((a) => a.field === "group_id");
  const otherActions = macro.actions.filter(
    (a) => !["comment_value_html", "comment_mode_is_public"].includes(a.field)
  );

  const describeAction = (field: string, value: any): string => {
    if (field === "status") return `Status do ticket → ${STATUS_LABEL[value] || value}`;
    if (field === "group_id") {
      const name = groupNameByZendeskId.get(Number(value));
      return `Encaminhado para a fila/grupo → ${name || `#${value}`}`;
    }
    if (field === "brand_id") return `Marca → ${brandNameByZendeskId.get(Number(value)) || value}`;
    if (field === "assignee_id") return `Atribuído a → ${value === "current_user" ? "o próprio agente" : value}`;
    if (field === "priority") return `Prioridade → ${value}`;
    if (field === "current_tags" || field === "set_tags") return `Adiciona tags → ${value}`;
    if (field === "remove_tags") return `Remove tags → ${value}`;
    if (field.startsWith("custom_fields_")) {
      const fid = Number(field.replace("custom_fields_", ""));
      const title = fieldTitleByZendeskId.get(fid);
      return `${title || `Campo #${fid}`} → ${typeof value === "boolean" ? (value ? "sim" : "não") : value}`;
    }
    return `${field} → ${JSON.stringify(value)}`;
  };

  return (
    <div className="mx-auto max-w-3xl px-8 py-6">
      <div className="mb-3 flex flex-wrap items-center gap-1 text-xs text-zdgray-500">
        {pathSegments.map((seg, i) => (
          <span key={i} className="flex items-center gap-1">
            {i > 0 && <span>/</span>}
            {seg}
          </span>
        ))}
      </div>

      <div className="mb-4 flex items-start justify-between">
        <h1 className="text-xl text-zdgray-900">{pathSegments[pathSegments.length - 1]}</h1>
        <div className="flex items-center gap-2">
          <span
            className={`rounded px-2 py-0.5 text-xs font-medium ${
              macro.active ? "bg-green-100 text-green-700" : "bg-zdgray-100 text-zdgray-500"
            }`}
          >
            {macro.active ? "Ativa" : "Inativa"}
          </span>
          <span className="rounded bg-zdgray-100 px-2 py-0.5 text-xs text-zdgray-600">
            {macro.restriction ? `Restrita: ${groupNameByZendeskId.get(macro.restriction.id) || macro.restriction.type} ` : "Global"}
          </span>
          <button
            onClick={onEdit}
            title="Editar"
            className="flex h-7 w-7 items-center justify-center rounded text-zdgray-500 hover:bg-zdgray-100 hover:text-zdgray-900"
          >
            <Pencil size={14} />
          </button>
          <button
            onClick={onDelete}
            title="Excluir"
            className="flex h-7 w-7 items-center justify-center rounded text-zdgray-500 hover:bg-red-50 hover:text-red-600"
          >
            <Trash2 size={14} />
          </button>
        </div>
      </div>

      {groupAction && (
        <div className="mb-4 rounded border border-blue-200 bg-blue-50 px-3 py-2 text-sm text-blue-800">
          Ao aplicar esta macro, o ticket é encaminhado para a fila{" "}
          <strong>{groupNameByZendeskId.get(Number(groupAction.value)) || `#${groupAction.value}`}</strong>.
        </div>
      )}

      {commentAction && (
        <div className="mb-4">
          <div className="mb-1 text-xs font-semibold uppercase tracking-wide text-zdgray-500">
            Texto de orientação ({isPublicAction?.value === "true" || isPublicAction?.value === true ? "resposta pública" : "observação interna"})
          </div>
          <div
            className="prose prose-sm max-w-none rounded border border-zdgray-200 bg-white p-4"
            dangerouslySetInnerHTML={{ __html: commentAction.value }}
          />
        </div>
      )}

      {otherActions.length > 0 && (
        <div>
          <div className="mb-1 text-xs font-semibold uppercase tracking-wide text-zdgray-500">
            Outras alterações aplicadas
          </div>
          <ul className="space-y-1 rounded border border-zdgray-200 bg-white p-3 text-sm text-zdgray-800">
            {otherActions.map((a, i) => (
              <li key={i}>{describeAction(a.field, a.value)}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
