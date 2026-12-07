import TopNav from "@/components/sidebar/TopNav";
import IconRail from "@/components/sidebar/IconRail";

export default function AgentLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex h-full flex-col">
      <TopNav />
      <div className="flex min-h-0 flex-1">
        <IconRail />
        {children}
      </div>
    </div>
  );
}
