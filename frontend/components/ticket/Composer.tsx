"use client";

import { useEffect, useRef, useState } from "react";
import {
  ChevronDown,
  Type,
  Smile,
  Paperclip,
  Link2,
  Wand2,
  SquareArrowOutUpRight,
  Bold,
  Italic,
  Underline,
  Highlighter,
  X,
  FileText,
} from "lucide-react";
import { api, AttachmentMeta } from "@/lib/api";
import { useAgent } from "@/lib/session";

const EMOJIS = [
  "😀", "😂", "🙂", "😉", "😍", "🤔", "😅", "😢", "😡", "👍",
  "👎", "🙏", "👏", "🎉", "✅", "❌", "⚠️", "📦", "🚚", "💳",
  "📸", "📎", "⏰", "📌", "❤️", "🔥", "😴", "🤝", "👀", "💡",
];

const AI_MODES: { value: string; label: string }[] = [
  { value: "fix_spelling", label: "Corrigir ortografia" },
  { value: "tone_formal", label: "Tom mais sério" },
  { value: "tone_casual", label: "Tom mais descontraído" },
  { value: "tone_friendly", label: "Tom mais agradável" },
];

function formatSize(bytes: number) {
  if (bytes < 1024) return `${bytes}B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)}KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)}MB`;
}

const HEIGHT_CLASS_TO_PX: Record<string, number> = { "h-24": 96, "h-40": 160 };
const MIN_COMPOSER_HEIGHT = 72;
const MAX_COMPOSER_HEIGHT = 560;

export default function Composer({
  value,
  onChange,
  isPublic,
  onModeChange,
  placeholder,
  minHeight = "h-40",
  ticketId,
  attachments = [],
  onAttachmentsChange,
}: {
  value: string;
  onChange: (v: string) => void;
  isPublic: boolean;
  onModeChange: (isPublic: boolean) => void;
  placeholder?: string;
  minHeight?: string;
  ticketId?: number;
  attachments?: AttachmentMeta[];
  onAttachmentsChange?: (list: AttachmentMeta[]) => void;
}) {
  const { agent } = useAgent();
  const [modeOpen, setModeOpen] = useState(false);
  const [formatOpen, setFormatOpen] = useState(false);
  const [emojiOpen, setEmojiOpen] = useState(false);
  const [linkOpen, setLinkOpen] = useState(false);
  const [linkUrl, setLinkUrl] = useState("");
  const [aiOpen, setAiOpen] = useState(false);
  const [aiBusy, setAiBusy] = useState(false);
  const [aiMessage, setAiMessage] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [composerHeight, setComposerHeight] = useState(HEIGHT_CLASS_TO_PX[minHeight] || 160);
  const resizingRef = useRef(false);
  const editorRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const savedRangeRef = useRef<Range | null>(null);

  const startResize = (e: React.MouseEvent) => {
    e.preventDefault();
    resizingRef.current = true;
    const startY = e.clientY;
    const startHeight = composerHeight;
    const onMove = (ev: MouseEvent) => {
      if (!resizingRef.current) return;
      const next = startHeight + (startY - ev.clientY);
      setComposerHeight(Math.min(MAX_COMPOSER_HEIGHT, Math.max(MIN_COMPOSER_HEIGHT, next)));
    };
    const onUp = () => {
      resizingRef.current = false;
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onUp);
    };
    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
  };

  useEffect(() => {
    if (editorRef.current && editorRef.current.innerHTML !== value) {
      editorRef.current.innerHTML = value;
    }
  }, [value]);

  const handleInput = () => onChange(editorRef.current?.innerHTML || "");

  const focusEditor = () => editorRef.current?.focus();

  const preventFocusSteal = (e: React.MouseEvent) => e.preventDefault();

  const openLinkPopover = () => {
    const sel = window.getSelection();
    savedRangeRef.current =
      sel && sel.rangeCount > 0 && editorRef.current?.contains(sel.anchorNode) ? sel.getRangeAt(0).cloneRange() : null;
    setLinkOpen((o) => !o);
  };

  const exec = (command: string, arg?: string) => {
    focusEditor();
    document.execCommand(command, false, arg);
    handleInput();
  };

  const insertEmoji = (emoji: string) => {
    focusEditor();
    document.execCommand("insertText", false, emoji);
    handleInput();
    setEmojiOpen(false);
  };

  const applyLink = () => {
    if (!linkUrl.trim()) return;
    focusEditor();
    if (savedRangeRef.current) {
      const sel = window.getSelection();
      sel?.removeAllRanges();
      sel?.addRange(savedRangeRef.current);
    }
    const url = /^https?:\/\//i.test(linkUrl.trim()) ? linkUrl.trim() : `https://${linkUrl.trim()}`;
    const selection = window.getSelection();
    if (!selection || selection.isCollapsed) {
      document.execCommand("insertHTML", false, `<a href="${url}" target="_blank" rel="noopener">${url}</a>`);
    } else {
      document.execCommand("createLink", false, url);
    }
    handleInput();
    setLinkUrl("");
    setLinkOpen(false);
  };

  const handleFiles = async (files: FileList | null) => {
    if (!files || files.length === 0 || !ticketId || !onAttachmentsChange) return;
    setUploading(true);
    try {
      const uploaded: AttachmentMeta[] = [];
      for (const file of Array.from(files)) {
        uploaded.push(await api.uploadAttachment(ticketId, file, agent?.id));
      }
      onAttachmentsChange([...attachments, ...uploaded]);
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const removeAttachment = async (id: number) => {
    if (!onAttachmentsChange) return;
    onAttachmentsChange(attachments.filter((a) => a.id !== id));
    api.deleteAttachment(id).catch(() => {});
  };

  const runAi = async (mode: string) => {
    const text = editorRef.current?.innerText || "";
    if (!text.trim()) return;
    setAiBusy(true);
    setAiMessage(null);
    try {
      const res = await api.aiRewrite(text, mode);
      if (res.available && res.text) {
        onChange(res.text);
      } else {
        setAiMessage(res.message);
      }
    } catch {
      setAiMessage("Não foi possível contatar o recurso de IA.");
    } finally {
      setAiBusy(false);
      setAiOpen(false);
    }
  };

  return (
    <div className={isPublic ? "bg-white" : "bg-[#fdf0d9]"}>
      <div
        onMouseDown={startResize}
        title="Arraste para redimensionar"
        className="group flex h-3 w-full cursor-row-resize items-center justify-center border-b border-zdgray-100"
      >
        <div className="h-1 w-10 rounded-full bg-zdgray-300 group-hover:bg-zdgray-400" />
      </div>
      <div className="relative px-4 pt-2">
        <button
          type="button"
          onClick={() => setModeOpen((o) => !o)}
          className={`flex items-center gap-1 text-sm font-medium ${
            isPublic ? "text-zdgray-700" : "text-zdgray-800"
          }`}
        >
          <SquareArrowOutUpRight size={13} />
          {isPublic ? "Resposta pública" : "Observação interna"}
          <ChevronDown size={13} />
        </button>
        {modeOpen && (
          <div className="absolute left-4 top-7 z-20 w-52 rounded border border-zdgray-200 bg-white py-1 text-sm shadow-lg">
            <button
              className="block w-full px-3 py-1.5 text-left hover:bg-zdgray-50"
              onClick={() => {
                onModeChange(true);
                setModeOpen(false);
              }}
            >
              Resposta pública
            </button>
            <button
              className="block w-full px-3 py-1.5 text-left hover:bg-zdgray-50"
              onClick={() => {
                onModeChange(false);
                setModeOpen(false);
              }}
            >
              Observação interna
            </button>
          </div>
        )}
      </div>

      {formatOpen && (
        <div className="flex items-center gap-1 border-b border-zdgray-100 px-4 py-1.5">
          <button type="button" title="Negrito" onMouseDown={preventFocusSteal} onClick={() => exec("bold")} className="rounded p-1.5 text-zdgray-600 hover:bg-zdgray-100">
            <Bold size={14} />
          </button>
          <button type="button" title="Itálico" onMouseDown={preventFocusSteal} onClick={() => exec("italic")} className="rounded p-1.5 text-zdgray-600 hover:bg-zdgray-100">
            <Italic size={14} />
          </button>
          <button type="button" title="Sublinhado" onMouseDown={preventFocusSteal} onClick={() => exec("underline")} className="rounded p-1.5 text-zdgray-600 hover:bg-zdgray-100">
            <Underline size={14} />
          </button>
          <button
            type="button"
            title="Destacar"
            onMouseDown={preventFocusSteal}
            onClick={() => exec("hiliteColor", "#fff59d")}
            className="rounded p-1.5 text-zdgray-600 hover:bg-zdgray-100"
          >
            <Highlighter size={14} />
          </button>
        </div>
      )}

      <div
        ref={editorRef}
        contentEditable
        onInput={handleInput}
        data-placeholder={placeholder}
        style={{ height: composerHeight }}
        className="w-full overflow-auto whitespace-pre-wrap break-words bg-transparent px-4 py-2 text-sm text-zdgray-900 outline-none empty:before:text-zdgray-400 empty:before:content-[attr(data-placeholder)]"
        suppressContentEditableWarning
      />

      {attachments.length > 0 && (
        <div className="flex flex-wrap gap-1.5 px-4 pb-2">
          {attachments.map((a) => (
            <span
              key={a.id}
              className="flex items-center gap-1.5 rounded border border-zdgray-200 bg-white px-2 py-1 text-xs text-zdgray-700"
            >
              <FileText size={12} className="flex-shrink-0 text-zdgray-400" />
              <a href={api.attachmentUrl(a.id)} target="_blank" rel="noopener" className="max-w-[140px] truncate hover:underline">
                {a.filename}
              </a>
              <span className="text-zdgray-400">{formatSize(a.size_bytes)}</span>
              <button type="button" onClick={() => removeAttachment(a.id)} className="text-zdgray-400 hover:text-red-600">
                <X size={11} />
              </button>
            </span>
          ))}
        </div>
      )}

      {aiMessage && (
        <div className="mx-4 mb-2 rounded border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-xs text-amber-800">
          {aiMessage}
          <button type="button" onClick={() => setAiMessage(null)} className="ml-2 font-medium underline">
            ok
          </button>
        </div>
      )}

      <div className="relative flex items-center gap-3 px-4 pb-3 text-zdgray-500">
        <button type="button" title="Formatar texto" onClick={() => setFormatOpen((o) => !o)} className={formatOpen ? "text-blue-600" : ""}>
          <Type size={15} />
        </button>

        <div className="relative">
          <button type="button" title="Emoji" onMouseDown={preventFocusSteal} onClick={() => setEmojiOpen((o) => !o)}>
            <Smile size={15} />
          </button>
          {emojiOpen && (
            <div className="absolute bottom-6 left-0 z-20 grid w-56 grid-cols-10 gap-1 rounded border border-zdgray-200 bg-white p-2 shadow-lg">
              {EMOJIS.map((e) => (
                <button
                  key={e}
                  type="button"
                  onMouseDown={preventFocusSteal}
                  onClick={() => insertEmoji(e)}
                  className="rounded text-base hover:bg-zdgray-100"
                >
                  {e}
                </button>
              ))}
            </div>
          )}
        </div>

        <button
          type="button"
          title="Anexar arquivo"
          onClick={() => fileInputRef.current?.click()}
          disabled={!ticketId || uploading}
          className="disabled:opacity-40"
        >
          <Paperclip size={15} />
        </button>
        <input
          ref={fileInputRef}
          type="file"
          multiple
          className="hidden"
          onChange={(e) => handleFiles(e.target.files)}
        />

        <div className="relative">
          <button type="button" title="Inserir link" onMouseDown={preventFocusSteal} onClick={openLinkPopover}>
            <Link2 size={15} />
          </button>
          {linkOpen && (
            <div className="absolute bottom-6 left-0 z-20 flex w-64 items-center gap-1 rounded border border-zdgray-200 bg-white p-2 shadow-lg">
              <input
                autoFocus
                value={linkUrl}
                onChange={(e) => setLinkUrl(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && applyLink()}
                placeholder="https://…"
                className="min-w-0 flex-1 rounded border border-zdgray-300 px-2 py-1 text-xs outline-none"
              />
              <button type="button" onClick={applyLink} className="rounded bg-blue-600 px-2 py-1 text-xs font-medium text-white">
                Inserir
              </button>
            </div>
          )}
        </div>

        <div className="relative">
          <button type="button" title="Assistente de escrita" onClick={() => setAiOpen((o) => !o)} disabled={aiBusy}>
            <Wand2 size={15} />
          </button>
          {aiOpen && (
            <div className="absolute bottom-6 left-0 z-20 w-56 rounded border border-zdgray-200 bg-white py-1 text-sm shadow-lg">
              {AI_MODES.map((m) => (
                <button
                  key={m.value}
                  type="button"
                  disabled={aiBusy}
                  onClick={() => runAi(m.value)}
                  className="block w-full px-3 py-1.5 text-left text-zdgray-800 hover:bg-zdgray-50 disabled:opacity-50"
                >
                  {aiBusy ? "Processando…" : m.label}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
