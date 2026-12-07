const STATUS_STYLES: Record<string, string> = {
  new: "bg-amber-500",
  open: "bg-zdred",
  pending: "bg-yellow-500",
  hold: "bg-zdgray-900",
  solved: "bg-green-600",
  closed: "bg-zdgray-500",
};

const STATUS_LABELS: Record<string, string> = {
  new: "Novo",
  open: "Aberto",
  pending: "Pendente",
  hold: "Em espera",
  solved: "Resolvido",
  closed: "Fechado",
};

export default function StatusPill({ status }: { status: string | null }) {
  const key = (status || "new").toLowerCase();
  return (
    <span className={`status-pill ${STATUS_STYLES[key] || "bg-zdgray-700"}`}>
      {STATUS_LABELS[key] || status}
    </span>
  );
}
