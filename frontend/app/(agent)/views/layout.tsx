import ViewsSidebar from "@/components/sidebar/ViewsSidebar";

export default function ViewsLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-w-0 flex-1">
      <ViewsSidebar />
      <main className="min-w-0 flex-1 overflow-y-auto bg-white">{children}</main>
    </div>
  );
}
