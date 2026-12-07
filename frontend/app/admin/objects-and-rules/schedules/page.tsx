"use client";

import { useEffect, useState } from "react";
import { Plus, Pencil, Trash2 } from "lucide-react";
import { api, Schedule } from "@/lib/api";
import AdminHeader from "@/components/admin/AdminHeader";
import ScheduleForm from "@/components/admin/ScheduleForm";

const DAY_LABEL: Record<string, string> = {
  monday: "Seg",
  tuesday: "Ter",
  wednesday: "Qua",
  thursday: "Qui",
  friday: "Sex",
  saturday: "Sáb",
  sunday: "Dom",
};

function fmt(min: number) {
  return `${Math.floor(min / 60)
    .toString()
    .padStart(2, "0")}:${(min % 60).toString().padStart(2, "0")}`;
}

export default function SchedulesPage() {
  const [schedules, setSchedules] = useState<Schedule[]>([]);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Schedule | null>(null);

  const load = () => api.schedules().then(setSchedules).catch(() => setSchedules([]));
  useEffect(() => {
    load();
  }, []);

  const handleDelete = async (s: Schedule) => {
    if (!confirm(`Excluir o horário "${s.name}"?`)) return;
    await api.deleteSchedule(s.id);
    load();
  };

  return (
    <div>
      {formOpen && (
        <ScheduleForm initial={editing} onClose={() => setFormOpen(false)} onSaved={load} />
      )}
      <AdminHeader
        crumbs={["Objetos e regras", "Horários de expediente"]}
        title="Horários de expediente"
        description="Calendários de horário comercial. O horário marcado como padrão alimenta o cálculo de SLA e automações (condições como 'X horas úteis em Pendente')."
        action={
          <button
            onClick={() => {
              setEditing(null);
              setFormOpen(true);
            }}
            className="flex items-center gap-1.5 rounded bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
          >
            <Plus size={14} />
            Novo horário
          </button>
        }
      />
      <div className="px-8 py-4">
        {schedules.length === 0 && (
          <div className="rounded border border-amber-200 bg-amber-50 px-3 py-2.5 text-sm text-amber-800">
            Nenhum horário configurado ainda. Até que um horário seja criado e marcado como padrão, o motor
            de automações usa um horário genérico (Seg-Sex, 08:00-18:00).
          </div>
        )}
        <div className="space-y-3">
          {schedules.map((s) => (
            <div key={s.id} className="rounded border border-zdgray-200 p-4">
              <div className="mb-2 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-zdgray-900">{s.name}</span>
                  {s.is_default && (
                    <span className="rounded bg-blue-100 px-1.5 py-0.5 text-xs font-medium text-blue-700">
                      Padrão
                    </span>
                  )}
                  <span className="text-xs text-zdgray-500">{s.time_zone}</span>
                </div>
                <div className="flex items-center gap-3">
                  <button
                    onClick={() => {
                      setEditing(s);
                      setFormOpen(true);
                    }}
                    className="text-zdgray-500 hover:text-zdgray-900"
                  >
                    <Pencil size={14} />
                  </button>
                  <button onClick={() => handleDelete(s)} className="text-zdgray-500 hover:text-red-600">
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
              <div className="flex flex-wrap gap-2 text-xs text-zdgray-600">
                {s.intervals.length === 0 && <span className="text-zdgray-400">Sem dias configurados.</span>}
                {s.intervals.map((iv, i) => (
                  <span key={i} className="rounded bg-zdgray-100 px-2 py-1">
                    {DAY_LABEL[iv.day] || iv.day} {fmt(iv.start_time)}–{fmt(iv.end_time)}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
