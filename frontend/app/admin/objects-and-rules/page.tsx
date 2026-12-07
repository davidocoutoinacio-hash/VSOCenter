import Link from "next/link";
import AdminHeader from "@/components/admin/AdminHeader";

const CARDS = [
  { href: "/admin/macros", title: "Macros", desc: "Ações predefinidas aplicadas manualmente pelos agentes." },
  { href: "/admin/triggers", title: "Triggers", desc: "Ações automáticas ao criar ou atualizar um ticket." },
  { href: "/admin/automations", title: "Automações", desc: "Ações disparadas por tempo decorrido, reavaliadas periodicamente contra todos os tickets abertos." },
  { href: "/admin/objects-and-rules/routing/capacity-rules", title: "Regras de capacidade", desc: "Encaminhamento omnichannel por capacidade do agente." },
  { href: "/admin/objects-and-rules/sla-policies", title: "Políticas de SLA", desc: "Metas de tempo de resposta e resolução por prioridade." },
  { href: "/admin/objects-and-rules/schedules", title: "Horários de expediente", desc: "Calendários de horário comercial usados por SLA e automações." },
];

export default function ObjectsAndRulesHome() {
  return (
    <div>
      <AdminHeader crumbs={["Objetos e regras"]} title="Objetos e regras" />
      <div className="grid grid-cols-2 gap-4 px-8 py-6 sm:grid-cols-3">
        {CARDS.map((c) => (
          <Link
            key={c.href}
            href={c.href}
            className="rounded border border-zdgray-200 p-4 hover:border-blue-400 hover:shadow-sm"
          >
            <div className="font-semibold text-zdgray-900">{c.title}</div>
            <div className="mt-1 text-sm text-zdgray-600">{c.desc}</div>
          </Link>
        ))}
      </div>
    </div>
  );
}
