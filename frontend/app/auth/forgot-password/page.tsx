"use client";

import { useState } from "react";
import Link from "next/link";
import { Loader2, CheckCircle2 } from "lucide-react";
import AuthShell from "@/components/auth/AuthShell";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await fetch(`${API_URL}/api/auth/forgot-password`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
    } finally {
      setLoading(false);
      setSent(true);
    }
  };

  if (sent) {
    return (
      <AuthShell title="E-mail enviado!" subtitle="Recuperação de senha">
        <div className="flex flex-col items-center py-4 text-center">
          <CheckCircle2 size={40} className="mb-3 text-emerald-500" />
          <p className="text-sm text-zdgray-600">
            Se <strong>{email}</strong> estiver cadastrado, você vai receber um link para redefinir sua senha em
            instantes.
          </p>
          <button onClick={() => setSent(false)} className="mt-4 text-sm font-medium text-[#2563EB] hover:underline">
            tentar outro e-mail
          </button>
        </div>
      </AuthShell>
    );
  }

  return (
    <AuthShell title="Esqueceu sua senha?" subtitle="Recuperação de senha">
      <form onSubmit={onSubmit}>
        <div className="mb-4">
          <label className="mb-1 block text-xs font-semibold text-zdred">E-mail</label>
          <input
            type="email"
            required
            autoFocus
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full rounded-lg border border-zdgray-300 px-3 py-2 text-sm outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/20"
          />
        </div>
        <button
          type="submit"
          disabled={loading}
          className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#2563EB] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#1D4ED8] disabled:opacity-50"
        >
          {loading && <Loader2 size={15} className="animate-spin" />}
          {loading ? "Enviando…" : "Enviar link de redefinição"}
        </button>
        <p className="mt-4 text-center text-sm text-zdgray-500">
          <Link href="/auth/login" className="font-medium text-[#2563EB] hover:underline">
            Voltar ao login
          </Link>
        </p>
      </form>
    </AuthShell>
  );
}
