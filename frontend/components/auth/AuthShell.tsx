import VSOMark from "@/components/sidebar/VSOMark";

export default function AuthShell({
  children,
  title,
  subtitle,
}: {
  children: React.ReactNode;
  title: string;
  subtitle: string;
}) {
  return (
    <div
      className="flex min-h-full items-center justify-center p-4"
      style={{
        background:
          "radial-gradient(ellipse 900px 600px at 15% 10%, rgba(37,99,235,0.08), transparent), radial-gradient(ellipse 900px 600px at 85% 90%, rgba(124,58,237,0.06), transparent), #FAFBFC",
      }}
    >
      <div className="w-full max-w-md">
        <div className="overflow-hidden rounded-lg bg-white shadow-lg">
          <div className="flex items-center gap-3 border-b border-zdgray-200 px-6 py-6">
            <VSOMark className="h-20 w-20" showLabel labelClassName="text-2xl" />
          </div>
          <div className="px-6 py-8">
            <p className="mb-1 text-sm text-zdgray-500">{subtitle}</p>
            <h1 className="mb-6 text-2xl font-bold text-zdred">{title}</h1>
            {children}
          </div>
        </div>
        <p className="mt-6 text-center text-xs text-zdgray-400">
          © {new Date().getFullYear()} VSO Development. Todos os direitos reservados.
        </p>
      </div>
    </div>
  );
}
