import Link from "next/link";
import AdminHeader from "@/components/admin/AdminHeader";

export default function ChannelsPage() {
  return (
    <div>
      <AdminHeader crumbs={["Canais"]} title="Canais" description="Configurações dos canais de atendimento." />
      <div className="grid grid-cols-2 gap-4 px-8 py-6 sm:grid-cols-3">
        <Link
          href="/admin/channels/talk"
          className="rounded border border-zdgray-200 p-4 hover:border-blue-400 hover:shadow-sm"
        >
          <div className="font-semibold text-zdgray-900">Talk</div>
          <div className="mt-1 text-sm text-zdgray-600">Painel de controle do canal de voz.</div>
        </Link>
      </div>
    </div>
  );
}
