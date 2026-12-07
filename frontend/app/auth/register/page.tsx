"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Loader2, CheckCircle2, Circle } from "lucide-react";
import AuthShell from "@/components/auth/AuthShell";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

type Supervisor = { id: number; name: string };

function passwordChecks(pw: string) {
  return {
    length: pw.length >= 8,
    upper: /[A-Z]/.test(pw),
    digit: /[0-9]/.test(pw),
  };
}

export default function RegisterPage() {
  const router = useRouter();
  const [supervisors, setSupervisors] = useState<Supervisor[]>([]);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [supervisorId, setSupervisorId] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch(`${API_URL}/api/auth/supervisors`)
      .then((r) => r.json())
      .then(setSupervisors)
      .catch(() => setSupervisors([]));
  }, []);

  const checks = passwordChecks(password);
  const passwordValid = checks.length && checks.upper && checks.digit;
  const confirmValid = confirm.length > 0 && confirm === password;

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!passwordValid) {
      setError("A senha não atende aos requisitos.");
      return;
    }
    if (!confirmValid) {
      setError("As senhas não coincidem.");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch(`${API_URL}/api/auth/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password, supervisor_id: Number(supervisorId) }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.detail || "Não foi possível criar a conta.");
      }
      router.push("/auth/login?registered=1");
    } catch (err: any) {
      setError(err.message || "Não foi possível criar a conta.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell title="Criar conta" subtitle="Cadastro de atendente">
      <form onSubmit={onSubmit}>
        <div className="mb-3">
          <label className="mb-1 block text-xs font-semibold text-zdred">Nome completo</label>
          <input
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full rounded-lg border border-zdgray-300 px-3 py-2 text-sm outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/20"
          />
        </div>
        <div className="mb-3">
          <label className="mb-1 block text-xs font-semibold text-zdred">E-mail</label>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full rounded-lg border border-zdgray-300 px-3 py-2 text-sm outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/20"
          />
        </div>
        <div className="mb-3">
          <label className="mb-1 block text-xs font-semibold text-zdred">Supervisor</label>
          <select
            required
            value={supervisorId}
            onChange={(e) => setSupervisorId(e.target.value)}
            className="w-full rounded-lg border border-zdgray-300 px-3 py-2 text-sm outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/20"
          >
            <option value="">Selecione…</option>
            {supervisors.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
          {supervisors.length === 0 && (
            <div className="mt-1 text-xs text-zdgray-400">Nenhum supervisor cadastrado ainda — peça a um admin para criar um.</div>
          )}
        </div>
        <div className="mb-3">
          <label className="mb-1 block text-xs font-semibold text-zdred">Senha</label>
          <input
            type="password"
            required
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
          <label className="mb-1 block text-xs font-semibold text-zdred">Confirmar senha</label>
          <input
            type="password"
            required
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            className={`w-full rounded-lg border px-3 py-2 text-sm outline-none focus:ring-2 ${
              confirm && !confirmValid ? "border-red-400 focus:ring-red-100" : "border-zdgray-300 focus:border-[#2563EB] focus:ring-[#2563EB]/20"
            }`}
          />
        </div>
        {error && <div className="mb-4 rounded border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">{error}</div>}
        <button
          type="submit"
          disabled={loading}
          className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#2563EB] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#1D4ED8] disabled:opacity-50"
        >
          {loading && <Loader2 size={15} className="animate-spin" />}
          {loading ? "Criando conta…" : "Criar conta"}
        </button>
        <p className="mt-4 text-center text-sm text-zdgray-500">
          Já tem conta?{" "}
          <Link href="/auth/login" className="font-medium text-[#2563EB] hover:underline">
            Entrar
          </Link>
        </p>
      </form>
    </AuthShell>
  );
}
