"use client";

import { useState } from "react";
import { Eye, RefreshCw, Pin, ChevronUp, ChevronDown, Search, ChevronRight, UserCircle2 } from "lucide-react";
import { api, CustomerLookup, CustomerInfo } from "@/lib/api";

const PLACEHOLDER = "CPF, CNPJ, e-mail ou número do pedido";

const QUERY_TYPE_LABEL: Record<string, string> = {
  cpf: "CPF",
  cnpj: "CNPJ",
  email: "E-mail",
  order_number: "Nº do pedido",
  unknown: "—",
};
const ORDER_TYPE_LABEL: Record<string, string> = {
  online: "Pedido Online",
  loja: "Pedido Loja",
  site: "Pedido Site",
  marketplace: "Marketplace",
};

export default function AppsPanel({
  onLinkOrder,
}: {
  onLinkOrder: (orderId: string, customer: CustomerInfo | null) => void;
}) {
  const [collapsed, setCollapsed] = useState(false);
  const [query, setQuery] = useState("");
  const [orderResult, setOrderResult] = useState<CustomerLookup | null>(null);
  const [linked, setLinked] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);

  const search = async () => {
    if (query.trim().length < 3) return;
    setLoading(true);
    setError(false);
    try {
      setOrderResult(await api.searchOrders(query.trim()));
    } catch {
      setError(true);
      setOrderResult(null);
    } finally {
      setLoading(false);
    }
  };

  return (
    <aside className="w-80 flex-shrink-0 overflow-y-auto border-l border-zdgray-200 bg-white">
      <div className="flex items-center justify-between border-b border-zdgray-200 px-4 py-2.5">
        <span className="text-sm font-semibold text-zdgray-900">Aplicativos</span>
        <div className="flex items-center gap-2 text-zdgray-500">
          <Eye size={14} />
          <RefreshCw size={14} />
        </div>
      </div>

      <div className="border-b border-zdgray-200 p-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="flex h-5 w-5 items-center justify-center rounded bg-emerald-500 text-white">
              <ChevronRight size={13} />
            </span>
            <span className="text-sm font-semibold text-zdgray-900">Busca de pedidos</span>
          </div>
          <div className="flex items-center gap-2 text-zdgray-400">
            <Pin size={13} />
            <button onClick={() => setCollapsed((c) => !c)}>
              {collapsed ? <ChevronDown size={14} /> : <ChevronUp size={14} />}
            </button>
          </div>
        </div>

        {!collapsed && (
          <div className="mt-3">
            <div className="mt-3 rounded bg-blue-50 p-3">
              <div className="mb-2 text-sm font-semibold text-zdgray-900">Buscar</div>
              <div className="mb-2 text-xs text-zdgray-600">{PLACEHOLDER}</div>
              <div className="flex gap-1">
                <input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && search()}
                  placeholder="Digite para buscar…"
                  className="flex-1 rounded border border-zdgray-300 bg-white px-2 py-1.5 text-sm outline-none"
                />
                <button
                  onClick={search}
                  className="flex items-center justify-center rounded border border-zdgray-300 bg-white px-2 text-zdgray-600 hover:bg-zdgray-50"
                >
                  <Search size={14} />
                </button>
              </div>

              {loading && <div className="mt-2 text-xs text-zdgray-500">Buscando…</div>}
              {error && <div className="mt-2 text-xs text-red-600">Busca indisponível no momento.</div>}

              {orderResult && (
                <div className="mt-3 space-y-3">
                  <div className="rounded border border-zdgray-200 bg-white p-2">
                    <div className="mb-1 text-[10px] font-semibold uppercase tracking-wide text-zdgray-400">
                      Identificado como {QUERY_TYPE_LABEL[orderResult.query_type] || orderResult.query_type}
                    </div>
                    {orderResult.customer ? (
                      <div className="flex items-start gap-2">
                        <UserCircle2 size={26} className="mt-0.5 flex-shrink-0 text-zdgray-400" />
                        <div className="min-w-0 text-xs">
                          <div className="truncate font-semibold text-zdgray-900">{orderResult.customer.name}</div>
                          {orderResult.customer.email && (
                            <div className="truncate text-zdgray-600">{orderResult.customer.email}</div>
                          )}
                          {orderResult.customer.cpf && <div className="text-zdgray-500">CPF: {orderResult.customer.cpf}</div>}
                          {orderResult.customer.cnpj && <div className="text-zdgray-500">CNPJ: {orderResult.customer.cnpj}</div>}
                        </div>
                      </div>
                    ) : (
                      <div className="text-xs text-zdgray-500">Nenhum cliente encontrado.</div>
                    )}
                  </div>

                  {orderResult.orders.length === 0 && <div className="text-xs text-zdgray-500">Nenhum pedido encontrado.</div>}
                  {orderResult.orders.length > 1 && (
                    <div className="text-[11px] text-zdgray-500">
                      {orderResult.orders.length} pedidos vinculados — selecione um ou mais para esta tratativa.
                    </div>
                  )}
                  {orderResult.orders.map((o) => (
                    <div key={o.order_id} className="rounded border border-zdgray-200 bg-white p-2 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-zdgray-900">#{o.order_id}</span>
                        <span className="rounded bg-zdgray-100 px-1.5 py-0.5 text-[10px] text-zdgray-600">
                          {ORDER_TYPE_LABEL[o.order_type] || o.order_type}
                        </span>
                      </div>
                      <div className="mt-1 flex items-center justify-between text-zdgray-600">
                        <span>{o.status}</span>
                        <span>{new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(o.total)}</span>
                      </div>
                      <div className="mt-1 text-zdgray-400">{new Date(o.purchased_at).toLocaleDateString("pt-BR")}</div>
                      <button
                        disabled={linked.has(o.order_id)}
                        onClick={() => {
                          onLinkOrder(o.order_id, orderResult.customer);
                          setLinked((s) => new Set(s).add(o.order_id));
                        }}
                        className="mt-1.5 w-full rounded border border-emerald-600 py-1 text-emerald-700 hover:bg-emerald-50 disabled:border-zdgray-300 disabled:text-zdgray-400"
                      >
                        {linked.has(o.order_id) ? "Vinculado ao ticket" : "Vincular ao ticket"}
                      </button>
                    </div>
                  ))}
                </div>
              )}

            </div>
          </div>
        )}
      </div>
    </aside>
  );
}
