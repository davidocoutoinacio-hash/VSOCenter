"use client";

import { useEffect, useState } from "react";
import { api, ticketFieldsByZendeskId, TicketField } from "@/lib/api";

export const SYSTEM_FIELD_TYPES = new Set([
  "subject",
  "description",
  "status",
  "priority",
  "group",
  "assignee",
  "tickettype",
  "raw_subject",
]);

export default function CustomFieldsList({
  ticketFormId,
  values,
  onChange,
  missingFieldIds,
}: {
  ticketFormId: number | null;
  values: Record<number, any>;
  onChange: (fieldId: number, value: any) => void;
  missingFieldIds?: Set<number>;
}) {
  const [fields, setFields] = useState<TicketField[]>([]);

  useEffect(() => {
    (async () => {
      if (ticketFormId) {
        try {
          const f = await api.ticketForm(ticketFormId);
          const byId = await ticketFieldsByZendeskId();
          const all = f.ticket_field_ids.map((id) => byId.get(id)).filter(Boolean) as TicketField[];
          setFields(all.filter((field) => !SYSTEM_FIELD_TYPES.has(field.type)));
          return;
        } catch {
        }
      }
      setFields([]);
    })();
  }, [ticketFormId]);

  const valueFor = (fieldId: number) => values[fieldId] ?? "";

  return (
    <div className="divide-y divide-zdgray-100">
      {fields.map((field) => {
        const missing = missingFieldIds?.has(field.id);
        const borderClass = missing ? "border-red-400 bg-red-50" : "border-zdgray-300";
        return (
          <div key={field.id} className="py-2.5">
            <label className="mb-1 block text-xs font-semibold text-zdgray-700">
              {field.title}
              {field.required && <span className="text-zdred"> *</span>}
            </label>
            {field.type === "tagger" && field.custom_field_options?.length > 0 ? (
              <select
                className={`w-full rounded border px-2 py-1.5 text-sm ${borderClass}`}
                value={String(valueFor(field.id) ?? "")}
                onChange={(e) => onChange(field.id, e.target.value)}
              >
                <option value="">—</option>
                {field.custom_field_options.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.name || opt.raw_name || opt.value}
                  </option>
                ))}
              </select>
            ) : field.type === "checkbox" ? (
              <input
                type="checkbox"
                checked={Boolean(valueFor(field.id))}
                onChange={(e) => onChange(field.id, e.target.checked)}
              />
            ) : field.type === "date" ? (
              <input
                type="date"
                className={`w-full rounded border px-2 py-1.5 text-sm ${borderClass}`}
                value={String(valueFor(field.id) ?? "")}
                onChange={(e) => onChange(field.id, e.target.value)}
              />
            ) : field.type === "integer" || field.type === "decimal" ? (
              <input
                type="number"
                className={`w-full rounded border px-2 py-1.5 text-sm ${borderClass}`}
                value={String(valueFor(field.id) ?? "")}
                onChange={(e) => onChange(field.id, e.target.value)}
              />
            ) : (
              <input
                type="text"
                className={`w-full rounded border px-2 py-1.5 text-sm ${borderClass}`}
                value={String(valueFor(field.id) ?? "")}
                onChange={(e) => onChange(field.id, e.target.value)}
              />
            )}
            {missing && <div className="mt-1 text-xs text-red-600">Campo obrigatório para aplicar/enviar.</div>}
          </div>
        );
      })}
    </div>
  );
}
