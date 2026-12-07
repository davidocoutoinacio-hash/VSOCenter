"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ImageIcon, LayoutGrid, BarChart3, Database } from "lucide-react";
import VSOMark from "@/components/sidebar/VSOMark";
import ProductSwitcher from "@/components/sidebar/ProductSwitcher";

const RAIL = [
  { href: "/analytics", icon: ImageIcon },
  { href: "/analytics/dashboards", icon: LayoutGrid },
  { href: "/analytics/reports", icon: BarChart3 },
  { href: "/analytics/datasets", icon: Database },
];

export default function AnalyticsLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  return (
    <div className="flex h-full flex-col">
      <header className="flex h-12 flex-shrink-0 items-center justify-between border-b border-zdgray-200 bg-zdgray-50 px-3">
        <div className="flex items-center gap-3">
          <VSOMark className="h-9 w-9" />
          <ProductSwitcher label="Análise" />
        </div>
        <div className="flex items-center gap-3">
          <input
            placeholder="Análises de pesquisa"
            className="w-72 rounded border border-zdgray-300 px-3 py-1.5 text-sm outline-none"
          />
          <Link href="/dashboard" className="text-sm font-medium text-blue-600 hover:underline">
            ← Voltar ao Suporte
          </Link>
          <div className="h-7 w-7 rounded-full bg-gradient-to-br from-zdgray-400 to-zdgray-600" />
        </div>
      </header>
      <div className="flex min-h-0 flex-1">
        <nav className="flex w-14 flex-shrink-0 flex-col items-center gap-2 border-r border-zdgray-200 bg-zdgray-50 py-3">
          {RAIL.map((item) => {
            const active = pathname === item.href;
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex h-10 w-10 items-center justify-center rounded-xl ${
                  active ? "bg-zdred text-white" : "text-zdgray-600 hover:bg-zdgray-200"
                }`}
              >
                <Icon size={18} />
              </Link>
            );
          })}
        </nav>
        <main className="min-w-0 flex-1 overflow-y-auto bg-white">{children}</main>
      </div>
    </div>
  );
}
