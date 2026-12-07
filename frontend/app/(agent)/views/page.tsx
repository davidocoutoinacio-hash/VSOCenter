import { redirect } from "next/navigation";
import { api } from "@/lib/api";

export default async function ViewsIndexPage() {
  const views = await api.views().catch(() => []);
  if (views.length > 0) {
    redirect(`/views/${views[0].id}`);
  }
  return (
    <div className="p-6 text-zdgray-700">
      Nenhuma view encontrada. Rode os scripts de importação (
      <code>backend/scripts/run_all_imports.py</code>) primeiro.
    </div>
  );
}
