"use client";

import { FileText } from "lucide-react";
import { api, TicketDetail } from "@/lib/api";

function formatSize(bytes: number) {
  if (bytes < 1024) return `${bytes}B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)}KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)}MB`;
}

export default function CommentThread({ ticket }: { ticket: TicketDetail }) {
  return (
    <div className="flex-1 space-y-4 overflow-y-auto px-6 py-4">
      <div className="rounded border border-zdgray-200 bg-white p-4">
        <div className="mb-1 text-xs text-zdgray-700">Descrição</div>
        <div className="whitespace-pre-wrap text-sm text-zdgray-900">
          {ticket.description || "(sem descrição)"}
        </div>
      </div>
      {ticket.comments.map((c) => (
        <div
          key={c.id}
          className={`rounded border p-4 ${
            c.public ? "border-zdgray-200 bg-white" : "border-yellow-200 bg-yellow-50"
          }`}
        >
          <div className="mb-1 flex items-center justify-between text-xs text-zdgray-700">
            <span>{c.public ? "Resposta pública" : "Nota interna"}</span>
            <span>{new Date(c.created_at).toLocaleString("pt-BR")}</span>
          </div>
          <div
            className="prose prose-sm max-w-none text-sm text-zdgray-900"
            dangerouslySetInnerHTML={{ __html: c.body }}
          />
          {c.attachments && c.attachments.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-1.5 border-t border-zdgray-100 pt-2">
              {c.attachments.map((a) => (
                <a
                  key={a.id}
                  href={api.attachmentUrl(a.id)}
                  target="_blank"
                  rel="noopener"
                  className="flex items-center gap-1.5 rounded border border-zdgray-200 bg-zdgray-50 px-2 py-1 text-xs text-zdgray-700 hover:bg-zdgray-100"
                >
                  <FileText size={12} className="flex-shrink-0 text-zdgray-400" />
                  <span className="max-w-[160px] truncate">{a.filename}</span>
                  <span className="text-zdgray-400">{formatSize(a.size_bytes)}</span>
                </a>
              ))}
            </div>
          )}
        </div>
      ))}
      {ticket.comments.length === 0 && (
        <div className="text-center text-sm text-zdgray-700">Sem comentários ainda.</div>
      )}
    </div>
  );
}
