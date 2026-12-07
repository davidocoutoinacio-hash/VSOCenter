"use client";

import { useRef, useState } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Camera, Loader2 } from "lucide-react";
import Avatar from "@/components/ui/Avatar";
import { useAgent } from "@/lib/session";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

const STAFF_ROLE_LABEL: Record<string, string> = {
  atendente: "Atendente",
  supervisor: "Supervisor",
  coordenador: "Coordenador(a)",
  gerente_operacao: "Gerente de Operação",
  analista: "Analista de Dados",
  admin: "Administrador",
};

export default function PerfilPage() {
  const { data: session, update } = useSession();
  const { agent } = useAgent();
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [avatarUrl, setAvatarUrl] = useState(session?.user?.avatarUrl || null);

  const avatarSrc = avatarUrl ? `${API_URL}${avatarUrl}` : null;

  const handleUpload = async (file: File) => {
    setUploading(true);
    try {
      const form = new FormData();
      form.append("file", file);
      const res = await fetch(`${API_URL}/api/auth/avatar`, {
        method: "POST",
        headers: { Authorization: `Bearer ${session?.accessToken}` },
        body: form,
      });
      if (res.ok) {
        const data = await res.json();
        setAvatarUrl(data.avatar_url);
        await update();
      }
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  return (
    <div className="mx-auto max-w-2xl px-6 py-10">
      <button
        onClick={() => router.push("/dashboard")}
        className="mb-6 flex items-center gap-1.5 text-sm text-zdgray-500 hover:text-zdgray-900"
      >
        <ArrowLeft size={14} />
        Voltar
      </button>

      <div className="rounded-lg border border-zdgray-200 bg-white p-6">
        <div className="flex items-center gap-4">
          <div className="relative">
            <Avatar name={agent?.name || session?.user?.name || "?"} url={avatarSrc} size="lg" />
            <button
              onClick={() => fileRef.current?.click()}
              disabled={uploading}
              title="Trocar foto"
              className="absolute -bottom-1 -right-1 flex h-7 w-7 items-center justify-center rounded-full border-2 border-white bg-zdgray-900 text-white hover:opacity-90"
            >
              {uploading ? <Loader2 size={12} className="animate-spin" /> : <Camera size={12} />}
            </button>
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => e.target.files?.[0] && handleUpload(e.target.files[0])}
            />
          </div>
          <div>
            <div className="text-xl font-semibold text-zdgray-900">{agent?.name || session?.user?.name}</div>
            <div className="text-sm text-zdgray-500">{session?.user?.email}</div>
            <span className="mt-1 inline-block rounded-full bg-[#2563EB]/10 px-2.5 py-0.5 text-xs font-semibold text-[#2563EB]">
              {STAFF_ROLE_LABEL[session?.staffRole || ""] || session?.staffRole}
            </span>
          </div>
        </div>

        <div className="mt-8 grid grid-cols-2 gap-4 border-t border-zdgray-100 pt-6 text-sm">
          <div>
            <div className="text-xs font-semibold uppercase tracking-wide text-zdgray-400">Grupo padrão</div>
            <div className="mt-1 text-zdgray-800">{agent?.default_group_id ? `Zendesk #${agent.default_group_id}` : "—"}</div>
          </div>
          <div>
            <div className="text-xs font-semibold uppercase tracking-wide text-zdgray-400">Conta ativa</div>
            <div className="mt-1 text-zdgray-800">{agent?.active === false ? "Não" : "Sim"}</div>
          </div>
        </div>

        <div className="mt-6 border-t border-zdgray-100 pt-6">
          <a href="/auth/change-password" className="text-sm font-medium text-[#2563EB] hover:underline">
            Alterar senha
          </a>
        </div>
      </div>
    </div>
  );
}
