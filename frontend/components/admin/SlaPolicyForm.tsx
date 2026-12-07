"use client";

import { useEffect, useState } from "react";
import { api, Schedule, SlaPolicy } from "@/lib/api";
import Modal from "./Modal";

const PRIORITIES = [
  { key: "urgent", label: "Urgente" },
  { key: "high", label: "Alta" },
  { key: "normal", label: "Normal" },
  { key: "low", label: "Baixa" },
];
const METRICS = [
  { key: "first_reply_time", label: "1ª resposta" },
  { key: "next_reply_time", label: "Próxima resposta" },
  { key: "requester_wait_time", label: "Espera do solicitante" },
  { key: "agent_work_time", label: "Trabalho do agente" },
  { key: "resolution_time", label: "Resolução" },
];

export default function SlaPolicyForm({
  initial,
  onClose,
  onSaved,
}: {
  initial: SlaPolicy | null;
  onClose: () => void;
  onSaved: (p: SlaPolicy) => void;
}) {
  const [title, setTitle] = useState(initial?.title ?? "");
  const [active, setActive] = useState(initial?.active ?? true);
  const [scheduleId, setScheduleId] = useState<string>(initial?.schedule_id ? String(initial.schedule_id) : "");
  const [schedules, setSchedules] = useState<Schedule[]>([]);
  const [metrics, setMetrics] = useState<Record<string, Record<string, string>>>(() => {
    const m: Record<string, Record<string, string>> = {};
    for (const metric of METRICS) {
      m[metric.key] = {};
      for (const p of PRIORITIES) {
        m[metric.key][p.key] = String(initial?.metrics?.[metric.key]?.[p.key] ?? "");
      }
    }
    return m;
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api.schedules().then(setSchedules).catch(() => setSchedules([]));
  }, []);

  const setCell = (metric: string, priority: string, value: string) => {
    setMetrics((prev) => ({ ...prev, [metric]: { ...prev[metric], [priority]: value } }));
  };

  const submit = async () => {
    if (!title.trim()) return;
    setSaving(true);
    try {
      const cleanMetrics: Record<string, Record<string, number>> = {};
      for (const metric of METRICS) {
        for (const p of PRIORITIES) {
          const raw = metrics[metric.key][p.key];
          if (raw.trim() === "") continue;
          const hours = Number(raw);
          if (Number.isNaN(hours)) continue;
          cleanMetrics[p.key] = cleanMetrics[p.key] || {};
          cleanMetrics[p.key][metric.key] = Math.round(hours * 60);
        }
      }
      const payload = {
        title: title.trim(),
        active,
        schedule_id: scheduleId ? Number(scheduleId) : null,
        metrics: cleanMetrics,
      };
      const saved = initial ? await api.updateSlaPolicy(initial.id, payload) : await api.createSlaPolicy(payload);
      onSaved(saved);
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal title={initial ? "Editar política de SLA" : "Nova política de SLA"} onClose={onClose} width="max-w-2xl">
      <label className="mb-1 block text-xs font-semibold text-zdgray-700">Nome</label>
      <input
        autoFocus
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        className="mb-3 w-full rounded border border-zdgray-300 px-2 py-1.5 text-sm"
      />

      <label className="mb-1 block text-xs font-semibold text-zdgray-700">Calendário</label>
      <select
        value={scheduleId}
        onChange={(e) => setScheduleId(e.target.value)}
        className="mb-3 w-full rounded border border-zdgray-300 px-2 py-1.5 text-sm"
      >
        <option value="">Sem calendário (24/7)</option>
        {schedules.map((s) => (
          <option key={s.id} value={s.id}>
            {s.name}
            {s.is_default ? " (padrão)" : ""}
          </option>
        ))}
      </select>

      <label className="mb-4 flex items-center gap-2 text-sm text-zdgray-800">
        <input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} />
        Política ativa
      </label>

      <div className="mb-1 text-xs font-semibold text-zdgray-700">Metas em horas, por prioridade</div>
      <div className="overflow-x-auto rounded border border-zdgray-200">
        <table className="w-full text-sm">
          <thead className="bg-zdgray-50 text-xs text-zdgray-600">
            <tr>
              <th className="px-3 py-2 text-left font-medium">Meta</th>
              {PRIORITIES.map((p) => (
                <th key={p.key} className="px-3 py-2 text-center font-medium">
                  {p.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {METRICS.map((m) => (
              <tr key={m.key} className="border-t border-zdgray-100">
                <td className="px-3 py-2 text-zdgray-700">{m.label}</td>
                {PRIORITIES.map((p) => (
                  <td key={p.key} className="px-2 py-1.5">
                    <input
                      type="number"
                      min={0}
                      step={0.5}
                      value={metrics[m.key][p.key]}
                      onChange={(e) => setCell(m.key, p.key, e.target.value)}
                      placeholder="—"
                      className="w-16 rounded border border-zdgray-300 px-1.5 py-1 text-center text-sm"
                    />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="mt-4 flex justify-end gap-2">
        <button onClick={onClose} className="rounded px-3 py-1.5 text-sm text-zdgray-700 hover:bg-zdgray-100">
          Cancelar
        </button>
        <button
          disabled={saving || !title.trim()}
          onClick={submit}
          className="rounded bg-blue-600 px-3 py-1.5 text-sm font-semibold text-white disabled:opacity-50"
        >
          {saving ? "Salvando…" : initial ? "Salvar" : "Adicionar"}
        </button>
      </div>
    </Modal>
  );
}
