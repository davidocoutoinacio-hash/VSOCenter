"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ChevronDown } from "lucide-react";

const PRODUCTS = [
  { href: "/dashboard", label: "Suporte" },
  { href: "/analytics", label: "Análise" },
  { href: "/wfm", label: "Gerenciamento da força de trabalho" },
  { href: "/admin", label: "Central de administração" },
];

export default function ProductSwitcher({ label }: { label: string }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function onClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen((o) => !o)}
        className="flex items-center gap-1 text-sm font-medium text-zdgray-900 hover:text-zdgray-700"
      >
        {label}
        <ChevronDown size={14} />
      </button>
      {open && (
        <div className="absolute left-0 top-8 z-30 w-64 rounded border border-zdgray-200 bg-white py-1 text-sm shadow-lg">
          {PRODUCTS.map((p) => (
            <Link
              key={p.href}
              href={p.href}
              onClick={() => setOpen(false)}
              className={`block px-3 py-1.5 hover:bg-zdgray-50 ${
                p.label === label ? "font-semibold text-zdred" : "text-zdgray-800"
              }`}
            >
              {p.label}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
