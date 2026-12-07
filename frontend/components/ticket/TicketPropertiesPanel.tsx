"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Copy } from "lucide-react";
import { api, TicketForm, Group } from "@/lib/api";
import UserPicker from "./UserPicker";
import CustomFieldsList from "./CustomFieldsList";
import { useAgent } from "@/lib/session";

export type TicketDraft = {
  brand_id: number | null;
  requester_id: number | null;
  assignee_id: number | null;
  group_id: number | null;
  ticket_form_id: number | null;
  cc: string;
};

export default function TicketPropertiesPanel({
  draft,
  onChange,
  fieldValues,
  onFieldChange,
  ticketStatus,
  groupLocked = false,
  missingFieldIds,
}: {
  draft: TicketDraft;
  onChange: (patch: Partial<TicketDraft>) => void;
  fieldValues: Record<number, any>;
  onFieldChange: (fieldId: number, value: any) => void;
  ticketStatus?: string;
  groupLocked?: boolean;
  missingFieldIds?: Set<number>;
}) {
  const { agent } = useAgent();
  const [brands, setBrands] = useState<{ id: number; name: string }[]>([]);
  const [forms, setForms] = useState<TicketForm[]>([]);
  const [groups, setGroups] = useState<Group[]>([]);
  const [ccOpen, setCcOpen] = useState(false);

  useEffect(() => {
    api.brands().then(setBrands).catch(() => setBrands([]));
    api.ticketForms().then(setForms).catch(() => setForms([]));
    api.groups().then(setGroups).catch(() => setGroups([]));
  }, []);

  const needsAccept =
    agent && draft.assignee_id !== agent.id && (ticketStatus === "new" || draft.assignee_id == null);
  const myGroup = groups.find((g) => g.id === draft.group_id);

  return (
    <div className="w-80 flex-shrink-0 overflow-y-auto border-r border-zdgray-200 bg-white px-4 py-4">
      <div className="mb-3">
        <label className="mb-1 block text-xs font-semibold text-zdgray-700">Marca</label>
        <div className="flex gap-1">
          <select
            className="w-full rounded border border-zdgray-300 px-2 py-1.5 text-sm"
            value={draft.brand_id ?? ""}
            onChange={(e) => onChange({ brand_id: e.target.value ? Number(e.target.value) : null })}
          >
            <option value="">—</option>
            {brands.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
          <button
            type="button"
            title="Copiar link"
            className="flex items-center justify-center rounded border border-zdgray-300 px-2 text-zdgray-500 hover:bg-zdgray-50"
          >
            <Copy size={14} />
          </button>
        </div>
      </div>

      <div className="mb-3">
        <label className="mb-1 block text-xs font-semibold text-zdgray-700">Solicitante</label>
        <UserPicker value={draft.requester_id} onChange={(id) => onChange({ requester_id: id })} />
      </div>

      <div className="mb-3">
        <div className="mb-1 flex items-center justify-between">
          <label className="text-xs font-semibold text-zdgray-700">Atribuído*</label>
          {needsAccept && (
            <button
              type="button"
              onClick={() => agent && onChange({ assignee_id: agent.id })}
              className="text-xs font-medium text-blue-600 hover:underline"
            >
              aceitar
            </button>
          )}
        </div>
        <UserPicker
          role="agent"
          value={draft.assignee_id}
          onChange={(id) => onChange({ assignee_id: id })}
          placeholder="-"
        />
      </div>

      <div className="mb-3">
        <div className="mb-1 flex items-center justify-between">
          <label className="text-xs font-semibold text-zdgray-700">Grupo</label>
          {myGroup && (
            <Link href={`/fila/${myGroup.id}`} className="text-xs font-medium text-blue-600 hover:underline">
              ver fila
            </Link>
          )}
        </div>
        <select
          className="w-full rounded border border-zdgray-300 px-2 py-1.5 text-sm disabled:cursor-not-allowed disabled:bg-zdgray-50 disabled:text-zdgray-400"
          value={draft.group_id ?? ""}
          disabled={groupLocked}
          title={groupLocked ? "Ticket já roteado por macro — só supervisão pode mudar o setor agora" : undefined}
          onChange={(e) => onChange({ group_id: e.target.value ? Number(e.target.value) : null })}
        >
          <option value="">—</option>
          {groups.map((g) => (
            <option key={g.id} value={g.id}>
              {g.name}
            </option>
          ))}
        </select>
      </div>

      <div className="mb-3">
        <div className="mb-1 flex items-center justify-between">
          <label className="text-xs font-semibold text-zdgray-700">CCs</label>
          <button
            type="button"
            onClick={() => setCcOpen((o) => !o)}
            className="text-xs font-medium text-blue-600 hover:underline"
          >
            colocar-me na cópia
          </button>
        </div>
        <input
          type="text"
          value={draft.cc}
          onChange={(e) => onChange({ cc: e.target.value })}
          placeholder="Adicionar e-mail…"
          className="w-full rounded border border-zdgray-300 px-2 py-1.5 text-sm"
        />
      </div>

      <div className="mb-3">
        <label className="mb-1 block text-xs font-semibold text-zdgray-700">Compartilhando</label>
        <select className="w-full rounded border border-zdgray-300 px-2 py-1.5 text-sm text-zdgray-400" disabled>
          <option>-</option>
        </select>
      </div>

      <div className="mb-1 mt-4 border-t border-zdgray-200 pt-3">
        <label className="mb-1 block text-xs font-semibold text-zdgray-700">Formulário</label>
        <select
          className="w-full rounded border border-zdgray-300 px-2 py-1.5 text-sm"
          value={draft.ticket_form_id ?? ""}
          onChange={(e) => onChange({ ticket_form_id: e.target.value ? Number(e.target.value) : null })}
        >
          <option value="">—</option>
          {forms.map((f) => (
            <option key={f.id} value={f.id}>
              {f.display_name || f.name}
            </option>
          ))}
        </select>
      </div>

      <CustomFieldsList
        ticketFormId={draft.ticket_form_id}
        values={fieldValues}
        onChange={onFieldChange}
        missingFieldIds={missingFieldIds}
      />
    </div>
  );
}
