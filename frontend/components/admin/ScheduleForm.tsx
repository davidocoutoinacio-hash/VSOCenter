"use client";

import { useState } from "react";
import { api, Schedule } from "@/lib/api";
import Modal from "./Modal";

const DAYS = [
  { key: "monday", label: "Segunda" },
  { key: "tuesday", label: "Terça" },
  { key: "wednesday", label: "Quarta" },
  { key: "thursday", label: "Quinta" },
  { key: "friday", label: "Sexta" },
  { key: "saturday", label: "Sábado" },
  { key: "sunday", label: "Domingo" },
];

function minutesToTime(min: number) {
  const h = Math.floor(min / 60)
    .toString()
    .padStart(2, "0");
  const m = (min % 60).toString().padStart(2, "0");
  return `${h}:${m}`;
}
function timeToMinutes(t: string) {
  const [h, m] = t.split(":").map(Number);
  return h * 60 + m;
}

export default function ScheduleForm({
  initial,
  onClose,
  onSaved,
}: {
  initial: Schedule | null;
  onClose: () => void;
  onSaved: (s: Schedule) => void;
}) {
  const [name, setName] = useState(initial?.name ?? "");
  const [timeZone, setTimeZone] = useState(initial?.time_zone ?? "America/Sao_Paulo");
  const [isDefault, setIsDefault] = useState(initial?.is_default ?? false);
  const [dayEnabled, setDayEnabled] = useState<Record<string, boolean>>(() => {
    const map: Record<string, boolean> = {};
    for (const d of DAYS) map[d.key] = (initial?.intervals || []).some((iv) => iv.day === d.key);
    return map;
  });
  const [dayTimes, setDayTimes] = useState<Record<string, { start: string; end: string }>>(() => {
    const map: Record<string, { start: string; end: string }> = {};
    for (const d of DAYS) {
      const iv = (initial?.intervals || []).find((iv) => iv.day === d.key);
      map[d.key] = { start: iv ? minutesToTime(iv.start_time) : "08:00", end: iv ? minutesToTime(iv.end_time) : "18:00" };
    }
    return map;
  });
  const [saving, setSaving] = useState(false);

  const submit = async () => {
    if (!name.trim()) return;
    setSaving(true);
    try {
      const intervals = DAYS.filter((d) => dayEnabled[d.key]).map((d) => ({
        day: d.key,
        start_time: timeToMinutes(dayTimes[d.key].start),
        end_time: timeToMinutes(dayTimes[d.key].end),
      }));
      const payload = { name: name.trim(), time_zone: timeZone, is_default: isDefault, intervals };
      const saved = initial ? await api.updateSchedule(initial.id, payload) : await api.createSchedule(payload);
      onSaved(saved);
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal title={initial ? "Editar horário" : "Novo horário de expediente"} onClose={onClose} width="max-w-lg">
      <label className="mb-1 block text-xs font-semibold text-zdgray-700">Nome</label>
      <input
        autoFocus
        value={name}
        onChange={(e) => setName(e.target.value)}
        placeholder="Horário Padrão"
        className="mb-3 w-full rounded border border-zdgray-300 px-2 py-1.5 text-sm"
      />

      <label className="mb-1 block text-xs font-semibold text-zdgray-700">Fuso horário</label>
      <input
        value={timeZone}
        onChange={(e) => setTimeZone(e.target.value)}
        className="mb-3 w-full rounded border border-zdgray-300 px-2 py-1.5 text-sm"
      />

      <label className="mb-3 flex items-center gap-2 text-sm text-zdgray-800">
        <input type="checkbox" checked={isDefault} onChange={(e) => setIsDefault(e.target.checked)} />
        Usar como horário padrão (alimenta o cálculo de SLA/automações)
      </label>

      <div className="mb-1 text-xs font-semibold text-zdgray-700">Dias e horários</div>
      <div className="space-y-1.5">
        {DAYS.map((d) => (
          <div key={d.key} className="flex items-center gap-2">
            <label className="flex w-24 flex-shrink-0 items-center gap-1.5 text-sm text-zdgray-800">
              <input
                type="checkbox"
                checked={dayEnabled[d.key]}
                onChange={(e) => setDayEnabled((p) => ({ ...p, [d.key]: e.target.checked }))}
              />
              {d.label}
            </label>
            <input
              type="time"
              disabled={!dayEnabled[d.key]}
              value={dayTimes[d.key].start}
              onChange={(e) => setDayTimes((p) => ({ ...p, [d.key]: { ...p[d.key], start: e.target.value } }))}
              className="rounded border border-zdgray-300 px-2 py-1 text-sm disabled:bg-zdgray-50 disabled:text-zdgray-400"
            />
            <span className="text-zdgray-400">até</span>
            <input
              type="time"
              disabled={!dayEnabled[d.key]}
              value={dayTimes[d.key].end}
              onChange={(e) => setDayTimes((p) => ({ ...p, [d.key]: { ...p[d.key], end: e.target.value } }))}
              className="rounded border border-zdgray-300 px-2 py-1 text-sm disabled:bg-zdgray-50 disabled:text-zdgray-400"
            />
          </div>
        ))}
      </div>

      <div className="mt-4 flex justify-end gap-2">
        <button onClick={onClose} className="rounded px-3 py-1.5 text-sm text-zdgray-700 hover:bg-zdgray-100">
          Cancelar
        </button>
        <button
          disabled={saving || !name.trim()}
          onClick={submit}
          className="rounded bg-blue-600 px-3 py-1.5 text-sm font-semibold text-white disabled:opacity-50"
        >
          {saving ? "Salvando…" : initial ? "Salvar" : "Adicionar"}
        </button>
      </div>
    </Modal>
  );
}
