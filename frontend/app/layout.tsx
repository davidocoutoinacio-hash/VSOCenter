import type { Metadata } from "next";
import "./globals.css";
import { AgentProvider } from "@/lib/session";
import SessionProviderClient from "@/components/auth/SessionProviderClient";

export const metadata: Metadata = {
  title: "VSO Center",
  description: "VSO Center — plataforma de atendimento e análise de dados",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body>
        <div className="flex min-h-screen">
          <div className="w-1.5 flex-shrink-0" style={{ background: "#0052ff" }} />
          <div className="min-w-0 flex-1">
            <SessionProviderClient>
              <AgentProvider>{children}</AgentProvider>
            </SessionProviderClient>
          </div>
          <div className="w-1.5 flex-shrink-0" style={{ background: "#0052ff" }} />
        </div>
      </body>
    </html>
  );
}
