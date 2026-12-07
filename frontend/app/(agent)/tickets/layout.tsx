import TicketTabs from "@/components/ticket/TicketTabs";

export default function TicketsLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-w-0 flex-1 flex-col">
      <TicketTabs />
      <div className="flex min-h-0 flex-1">{children}</div>
    </div>
  );
}
