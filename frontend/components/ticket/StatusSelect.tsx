"use client";

import { useEffect, useState } from "react";
import { api, CustomStatus } from "@/lib/api";

const FALLBACK: { status_category: string; agent_label: string }[] = [
  { status_category: "new", agent_label: "Novo" },
  { status_category: "open", agent_label: "Aberto" },
  { status_category: "pending", agent_label: "Pendente" },
  { status_category: "hold", agent_label: "Em espera" },
  { status_category: "solved", agent_label: "Resolvido" },
];

export function useStatusOptions() {
  const [options, setOptions] = useState(FALLBACK);
  useEffect(() => {
    api
      .customStatuses()
      .then((list: CustomStatus[]) => {
        const active = list.filter((s) => s.active);
        if (active.length === 0) return;
        const seen = new Set<string>();
        const opts = active
          .filter((s) => (seen.has(s.status_category) ? false : (seen.add(s.status_category), true)))
          .map((s) => ({ status_category: s.status_category, agent_label: s.agent_label }));
        setOptions(opts);
      })
      .catch(() => {});
  }, []);
  return options;
}

const STATUS_COLOR_STYLE: Record<string, string> = {
  open: "bg-red-500 text-white border-red-500",
  hold: "bg-black text-white border-black",
  pending: "bg-blue-600 text-white border-blue-600",
  solved: "bg-zdgray-400 text-black border-zdgray-400",
  closed: "bg-zdgray-400 text-black border-zdgray-400",
};

export default function StatusSelect({
  value,
  onChange,
}: {
  value: string;
  onChange: (v: string) => void;
}) {
  const options = useStatusOptions().filter((s) => s.status_category !== "new" || value === "new");
  return (
    <select
      className={`w-[104px] flex-shrink-0 rounded border px-2 py-1.5 text-xs font-medium ${
        STATUS_COLOR_STYLE[value] || "border-zdgray-300 bg-white text-zdgray-900"
      }`}
      value={value}
      onChange={(e) => onChange(e.target.value)}
    >
      {options.map((s) => (
        <option key={s.status_category} value={s.status_category}>
          {s.agent_label}
        </option>
      ))}
    </select>
  );
}
