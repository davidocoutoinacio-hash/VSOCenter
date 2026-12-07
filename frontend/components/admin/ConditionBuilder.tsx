"use client";

import { useEffect, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { api, Group } from "@/lib/api";

export type Condition = { field: string; operator: string; value: string };
export type Conditions = { all: Condition[]; any: Condition[] };

const FIELD_OPTIONS = [
  { value: "status", label: "Status" },
  { value: "priority", label: "Prioridade" },
  { value: "group_id", label: "Grupo" },
  { value: "brand_id", label: "Marca" },
  { value: "assignee_id", label: "Atribuído" },
  { value: "requester_id", label: "Solicitante" },
  { value: "tags", label: "Tags" },
  { value: "subject", label: "Assunto" },
  { value: "custom", label: "Campo personalizado (avançado)" },
];

const OPERATORS = [
  { value: "is", label: "é" },
  { value: "is_not", label: "não é" },
  { value: "includes", label: "inclui" },
  { value: "not_includes", label: "não inclui" },
  { value: "greater_than", label: "maior que" },
  { value: "less_than", label: "menor que" },
];

export const HOURS_FIELD_OPTIONS = [
  { value: "NEW", label: "Horas desde: Novo" },
  { value: "OPEN", label: "Horas desde: Aberto" },
  { value: "PENDING", label: "Horas desde: Pendente" },
  { value: "HOLD", label: "Horas desde: Em espera" },
  { value: "SOLVED", label: "Horas desde: Resolvido" },
  { value: "CLOSED", label: "Horas desde: Fechado" },
];

export const HOURS_OPERATORS = [
  { value: "greater_than_business_hours", label: "maior que (horas úteis)" },
  { value: "less_than_business_hours", label: "menor que (horas úteis)" },
  { value: "greater_than_hours", label: "maior que (horas corridas)" },
  { value: "less_than_hours", label: "menor que (horas corridas)" },
];

export const TRIGGER_EVENT_FIELD_OPTIONS = [
  { value: "role", label: "Autor da atualização (função)" },
  { value: "comment_includes_word", label: "Comentário contém a palavra" },
  { value: "comment_is_public", label: "Comentário é público" },
];

const ROLE_OPTIONS = [
  { value: "end_user", label: "Cliente (end user)" },
  { value: "agent", label: "Agente" },
  { value: "admin", label: "Administrador" },
];

const COMMENT_PUBLIC_OPTIONS = [
  { value: "true", label: "Sim, público" },
  { value: "false", label: "Não, nota interna" },
];

const STATUS_OPTIONS = [
  { value: "new", label: "Novo" },
  { value: "open", label: "Aberto" },
  { value: "pending", label: "Pendente" },
  { value: "hold", label: "Em espera" },
  { value: "solved", label: "Resolvido" },
  { value: "closed", label: "Fechado" },
];
const PRIORITY_OPTIONS = ["low", "normal", "high", "urgent"];

function RoleValueInput({
  value,
  onChange,
  cls,
}: {
  value: string;
  onChange: (v: string) => void;
  cls: string;
}) {
  const initiallySpecific = value !== "" && !ROLE_OPTIONS.some((r) => r.value === value);
  const [specificMode, setSpecificMode] = useState(initiallySpecific);
  return (
    <div className="space-y-1">
      <select
        value={specificMode ? "__specific__" : value}
        onChange={(e) => {
          if (e.target.value === "__specific__") {
            setSpecificMode(true);
            onChange("");
          } else {
            setSpecificMode(false);
            onChange(e.target.value);
          }
        }}
        className={cls}
      >
        <option value="">—</option>
        {ROLE_OPTIONS.map((r) => (
          <option key={r.value} value={r.value}>
            {r.label}
          </option>
        ))}
        <option value="__specific__">Agente específico (ID numérico)…</option>
      </select>
      {specificMode && (
        <input
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="ID numérico do agente (Zendesk)"
          className={cls}
        />
      )}
    </div>
  );
}

function ValueInput({
  field,
  value,
  onChange,
  groups,
  brands,
  isHoursField,
}: {
  field: string;
  value: string;
  onChange: (v: string) => void;
  groups: Group[];
  brands: { zendesk_id: number; name: string }[];
  isHoursField?: boolean;
}) {
  const cls = "w-full rounded border border-zdgray-300 px-2 py-1.5 text-sm";
  if (isHoursField) {
    return (
      <input
        type="number"
        min={0}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={cls}
        placeholder="quantidade de horas"
      />
    );
  }
  if (field === "status") {
    return (
      <select value={value} onChange={(e) => onChange(e.target.value)} className={cls}>
        <option value="">—</option>
        {STATUS_OPTIONS.map((s) => (
          <option key={s.value} value={s.value}>
            {s.label}
          </option>
        ))}
      </select>
    );
  }
  if (field === "role" || field === "requester_role") {
    return <RoleValueInput value={value} onChange={onChange} cls={cls} />;
  }
  if (field === "comment_is_public") {
    return (
      <select value={value} onChange={(e) => onChange(e.target.value)} className={cls}>
        <option value="">—</option>
        {COMMENT_PUBLIC_OPTIONS.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    );
  }
  if (field === "comment_includes_word" || field === "comment_includes_phrase") {
    return (
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={cls}
        placeholder="palavra ou trecho do comentário"
      />
    );
  }
  if (field === "priority") {
    return (
      <select value={value} onChange={(e) => onChange(e.target.value)} className={cls}>
        <option value="">—</option>
        {PRIORITY_OPTIONS.map((p) => (
          <option key={p} value={p}>
            {p}
          </option>
        ))}
      </select>
    );
  }
  if (field === "group_id") {
    return (
      <select value={value} onChange={(e) => onChange(e.target.value)} className={cls}>
        <option value="">—</option>
        {groups.map((g) => (
          <option key={g.id} value={g.zendesk_id}>
            {g.name}
          </option>
        ))}
      </select>
    );
  }
  if (field === "brand_id") {
    return (
      <select value={value} onChange={(e) => onChange(e.target.value)} className={cls}>
        <option value="">—</option>
        {brands.map((b) => (
          <option key={b.zendesk_id} value={b.zendesk_id}>
            {b.name}
          </option>
        ))}
      </select>
    );
  }
  return <input value={value} onChange={(e) => onChange(e.target.value)} className={cls} placeholder="valor" />;
}

function ConditionRow({
  cond,
  onChange,
  onRemove,
  groups,
  brands,
  extraFieldOptions,
}: {
  cond: Condition;
  onChange: (c: Condition) => void;
  onRemove: () => void;
  groups: Group[];
  brands: { zendesk_id: number; name: string }[];
  extraFieldOptions: { value: string; label: string }[];
}) {
  const fieldOptions = [...FIELD_OPTIONS, ...extraFieldOptions];
  const isCustom = !fieldOptions.some((f) => f.value === cond.field) && cond.field !== "";
  const isHoursField = HOURS_FIELD_OPTIONS.some((f) => f.value === cond.field);
  const operators = isHoursField ? HOURS_OPERATORS : OPERATORS;
  return (
    <div className="flex items-start gap-2">
      <select
        value={isCustom ? "custom" : cond.field}
        onChange={(e) => {
          const field = e.target.value === "custom" ? "" : e.target.value;
          const willBeHours = HOURS_FIELD_OPTIONS.some((f) => f.value === field);
          onChange({ ...cond, field, operator: willBeHours ? HOURS_OPERATORS[0].value : cond.operator });
        }}
        className="w-40 flex-shrink-0 rounded border border-zdgray-300 px-2 py-1.5 text-sm"
      >
        <option value="">Selecione…</option>
        {fieldOptions.map((f) => (
          <option key={f.value} value={f.value}>
            {f.label}
          </option>
        ))}
      </select>
      <select
        value={cond.operator}
        onChange={(e) => onChange({ ...cond, operator: e.target.value })}
        className="w-44 flex-shrink-0 rounded border border-zdgray-300 px-2 py-1.5 text-sm"
      >
        {operators.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      {isCustom || cond.field === "" ? (
        <input
          value={cond.field}
          onChange={(e) => onChange({ ...cond, field: e.target.value })}
          placeholder="ex: custom_fields_123456"
          className="w-40 flex-shrink-0 rounded border border-zdgray-300 px-2 py-1.5 text-sm"
        />
      ) : null}
      <div className="min-w-0 flex-1">
        <ValueInput
          field={cond.field}
          value={cond.value}
          onChange={(v) => onChange({ ...cond, value: v })}
          groups={groups}
          brands={brands}
          isHoursField={isHoursField}
        />
      </div>
      <button onClick={onRemove} className="flex-shrink-0 text-zdgray-400 hover:text-red-600">
        <Trash2 size={14} />
      </button>
    </div>
  );
}

function ConditionGroup({
  label,
  hint,
  rows,
  onChange,
  groups,
  brands,
  extraFieldOptions,
}: {
  label: string;
  hint: string;
  rows: Condition[];
  onChange: (rows: Condition[]) => void;
  groups: Group[];
  brands: { zendesk_id: number; name: string }[];
  extraFieldOptions: { value: string; label: string }[];
}) {
  return (
    <div className="mb-4">
      <div className="mb-1 text-xs font-semibold text-zdgray-700">{label}</div>
      <div className="mb-2 text-xs text-zdgray-500">{hint}</div>
      <div className="space-y-2">
        {rows.map((cond, i) => (
          <ConditionRow
            key={i}
            cond={cond}
            groups={groups}
            brands={brands}
            extraFieldOptions={extraFieldOptions}
            onChange={(c) => onChange(rows.map((r, j) => (j === i ? c : r)))}
            onRemove={() => onChange(rows.filter((_, j) => j !== i))}
          />
        ))}
      </div>
      <button
        type="button"
        onClick={() => onChange([...rows, { field: "status", operator: "is", value: "" }])}
        className="mt-2 flex items-center gap-1 rounded border border-zdgray-300 px-2 py-1 text-xs text-zdgray-700 hover:bg-zdgray-50"
      >
        <Plus size={11} />
        Adicionar condição
      </button>
    </div>
  );
}

export default function ConditionBuilder({
  conditions,
  onChange,
  extraFieldOptions = [],
}: {
  conditions: Conditions;
  onChange: (c: Conditions) => void;
  extraFieldOptions?: { value: string; label: string }[];
}) {
  const [groups, setGroups] = useState<Group[]>([]);
  const [brands, setBrands] = useState<{ zendesk_id: number; name: string }[]>([]);

  useEffect(() => {
    api.groups().then(setGroups).catch(() => setGroups([]));
    api.brands().then(setBrands).catch(() => setBrands([]));
  }, []);

  return (
    <div>
      <ConditionGroup
        label="Atender a TODAS estas condições"
        hint="(AND — todas precisam ser verdadeiras)"
        rows={conditions.all}
        onChange={(all) => onChange({ ...conditions, all })}
        groups={groups}
        brands={brands}
        extraFieldOptions={extraFieldOptions}
      />
      <ConditionGroup
        label="Atender a QUALQUER uma destas condições"
        hint="(OR — pelo menos uma precisa ser verdadeira, se houver alguma)"
        rows={conditions.any}
        onChange={(any) => onChange({ ...conditions, any })}
        groups={groups}
        brands={brands}
        extraFieldOptions={extraFieldOptions}
      />
    </div>
  );
}
