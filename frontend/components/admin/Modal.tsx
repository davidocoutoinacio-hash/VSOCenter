"use client";

import { X } from "lucide-react";

export default function Modal({
  title,
  onClose,
  children,
  width = "max-w-md",
}: {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
  width?: string;
}) {
  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/30 p-4">
      <div className={`w-full ${width} max-h-[85vh] overflow-y-auto rounded bg-white shadow-xl`}>
        <div className="sticky top-0 flex items-center justify-between border-b border-zdgray-200 bg-white px-5 py-3">
          <h3 className="text-base font-semibold text-zdgray-900">{title}</h3>
          <button onClick={onClose} className="text-zdgray-400 hover:text-zdgray-700">
            <X size={18} />
          </button>
        </div>
        <div className="px-5 py-4">{children}</div>
      </div>
    </div>
  );
}
