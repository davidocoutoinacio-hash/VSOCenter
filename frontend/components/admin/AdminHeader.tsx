import Link from "next/link";
import { ChevronRight } from "lucide-react";

export default function AdminHeader({
  crumbs,
  title,
  description,
  action,
}: {
  crumbs: string[];
  title: React.ReactNode;
  description?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="border-b border-zdgray-100 px-8 pb-4 pt-6">
      <div className="mb-2 flex items-center gap-1 text-xs text-zdgray-500">
        {crumbs.map((c, i) => (
          <span key={c} className="flex items-center gap-1">
            {i > 0 && <ChevronRight size={11} />}
            {c}
          </span>
        ))}
      </div>
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl text-zdgray-900">{title}</h1>
          {description && <p className="mt-1 max-w-2xl text-sm text-zdgray-600">{description}</p>}
        </div>
        {action}
      </div>
    </div>
  );
}
