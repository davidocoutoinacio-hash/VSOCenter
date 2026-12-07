"use client";

import { useState } from "react";
import TeamTicketsView from "@/components/team/TeamTicketsView";
import TeamMacroGrants from "@/components/team/TeamMacroGrants";

const TABS = [
  { key: "tickets", label: "Movimentação" },
  { key: "macros", label: "Macros do time" },
] as const;

export default function SupervisorPage() {
  const [tab, setTab] = useState<(typeof TABS)[number]["key"]>("tickets");

  return (
    <div>
      <div className="flex gap-1 border-b border-zdgray-200 px-8 pt-4">
        {TABS.map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={`border-b-2 px-3 py-2 text-sm font-medium ${
              tab === t.key
                ? "border-blue-600 text-blue-700"
                : "border-transparent text-zdgray-600 hover:text-zdgray-900"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>
      {tab === "tickets" && <TeamTicketsView title="Minha equipe" membersLabel="Atendentes liderados" />}
      {tab === "macros" && <TeamMacroGrants />}
    </div>
  );
}
