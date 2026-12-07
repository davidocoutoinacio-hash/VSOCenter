import AdminHeader from "@/components/admin/AdminHeader";

export default function AppsPage() {
  return (
    <div>
      <AdminHeader
        crumbs={["Apps e integrações"]}
        title="Apps e integrações"
        description="Aplicativos instalados na barra lateral do ticket, como a busca de pedidos."
      />
      <div className="px-8 py-6">
        <div className="flex items-center gap-3 rounded border border-zdgray-200 p-4">
          <span className="flex h-8 w-8 items-center justify-center rounded bg-emerald-500 text-white">▶</span>
          <div>
            <div className="font-semibold text-zdgray-900">Busca de pedidos</div>
            <div className="text-sm text-zdgray-600">Consulta de pedidos exibida na barra direita do ticket.</div>
          </div>
        </div>
      </div>
    </div>
  );
}
