"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { Loader2, CheckCircle2, Circle } from "lucide-react";
import AuthShell from "@/components/auth/AuthShell";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

function passwordChecks(pw: string) {
  return { length: pw.length >= 8, upper: /[A-Z]/.test(pw), digit: /[0-9]/.test(pw) };
}

function ResetForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get("token") || "";
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const checks = passwordChecks(password);
  const passwordValid = checks.length && checks.upper && checks.digit;
  const confirmValid = confirm.length > 0 && confirm === password;

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!token) {
      setError("Link de redefinição inválido — solicite um novo.");
      return;
    }
    if (!passwordValid || !confirmValid) {
      setError("Confira os requisitos da senha e a confirmação.");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch(`${API_URL}/api/auth/reset-password`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, new_password: password }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.detail || "Link inválido ou expirado.");
      }
      setDone(true);
      setTimeout(() => router.push("/auth/login"), 2000);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  if (done) {
    return (
      <div className="flex flex-col items-center py-4 text-center">
        <CheckCircle2 size={40} className="mb-3 text-emerald-500" />
        <p className="text-sm text-zdgray-600">Senha redefinida! Levando você ao login…</p>
      </div>
    );
  }

  if (!token) {
    return (
      <div className="text-sm text-zdgray-600">
        Este link está incompleto ou inválido.{" "}
        <Link href="/auth/forgot-password" className="font-medium text-[#2563EB] hover:underline">
          Solicitar um novo
        </Link>
        .
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit}>
      <div className="mb-3">
        <label className="mb-1 block text-xs font-semibold text-zdred">Nova senha</label>
        <input
          type="password"
          required
          autoFocus
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="w-full rounded-lg border border-zdgray-300 px-3 py-2 text-sm outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/20"
        />
        <div className="mt-1.5 space-y-0.5 text-xs text-zdgray-500">
          {[
            [checks.length, "Pelo menos 8 caracteres"],
            [checks.upper, "Uma letra maiúscula"],
            [checks.digit, "Um número"],
          ].map(([ok, label]: any) => (
            <div key={label} className={`flex items-center gap-1.5 ${ok ? "text-emerald-600" : ""}`}>
              {ok ? <CheckCircle2 size={12} /> : <Circle size={12} />}
              {label}
            </div>
          ))}
        </div>
      </div>
      <div className="mb-4">
        <label className="mb-1 block text-xs font-semibold text-zdred">Confirmar nova senha</label>
        <input
          type="password"
          required
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
          className="w-full rounded-lg border border-zdgray-300 px-3 py-2 text-sm outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/20"
        />
      </div>
      {error && <div className="mb-4 rounded border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">{error}</div>}
      <button
        type="submit"
        disabled={loading}
        className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#2563EB] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#1D4ED8] disabled:opacity-50"
      >
        {loading && <Loader2 size={15} className="animate-spin" />}
        {loading ? "Salvando…" : "Redefinir senha"}
      </button>
    </form>
  );
}

export default function ResetPasswordPage() {
  return (
    <AuthShell title="Redefinir senha" subtitle="Escolha uma nova senha">
      <Suspense fallback={null}>
        <ResetForm />
      </Suspense>
    </AuthShell>
  );
}
