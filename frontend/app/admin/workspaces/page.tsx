import Link from "next/link";
import AdminHeader from "@/components/admin/AdminHeader";

const CARDS = [
  { href: "/admin/views", title: "Visualizações", desc: "Listas de tickets agrupadas por critérios específicos." },
  { href: "/admin/groups", title: "Grupos", desc: "Equipes de agentes usadas no roteamento de tickets." },
];

export default function WorkspacesHome() {
  return (
    <div>
      <AdminHeader crumbs={["Espaços de trabalho"]} title="Espaços de trabalho" />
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
