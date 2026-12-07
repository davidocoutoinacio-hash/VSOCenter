import { History } from "lucide-react";

export default function NotificationsFlyout() {
  return (
    <div className="absolute right-0 top-9 z-30 w-96 rounded border border-zdgray-200 bg-white shadow-xl">
      <div className="flex items-center justify-between border-b border-zdgray-200 px-4 py-3">
        <span className="text-lg font-semibold text-zdgray-900">Notificações</span>
        <History size={16} className="text-zdgray-400" />
      </div>
      <div className="px-4 py-16 text-center text-sm text-zdgray-500">
        Nenhuma notificação nos últimos 30 dias.
      </div>
    </div>
  );
}
