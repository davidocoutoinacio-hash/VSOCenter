"use client";

import { useState } from "react";
import { ChevronRight, ChevronDown, Folder, FileText, Eye } from "lucide-react";
import { Macro } from "@/lib/api";
import { MacroTreeNode } from "@/lib/macroTree";

function NodeRow({
  node,
  depth,
  selectedId,
  onSelect,
  onPreview,
}: {
  node: MacroTreeNode;
  depth: number;
  selectedId: number | null;
  onSelect: (m: Macro) => void;
  onPreview?: (m: Macro) => void;
}) {
  const [open, setOpen] = useState(depth < 1);
  const childNodes = [...node.children.values()].sort((a, b) => a.segment.localeCompare(b.segment));
  const hasChildren = childNodes.length > 0 || node.macros.length > 0;

  if (!hasChildren) return null;

  return (
    <div>
      <button
        onClick={() => setOpen((o) => !o)}
        style={{ paddingLeft: 8 + depth * 14 }}
        className="flex w-full items-center gap-1.5 py-1 pr-2 text-left text-sm text-zdgray-800 hover:bg-zdgray-50"
      >
        {open ? <ChevronDown size={13} className="flex-shrink-0 text-zdgray-400" /> : <ChevronRight size={13} className="flex-shrink-0 text-zdgray-400" />}
        <Folder size={14} className="flex-shrink-0 text-zdgray-400" />
        <span className="min-w-0 flex-1 truncate">{node.segment || "Macros"}</span>
        <span className="flex-shrink-0 text-xs text-zdgray-400">{node.count}</span>
      </button>
      {open && (
        <div>
          {childNodes.map((child) => (
            <NodeRow key={child.segment} node={child} depth={depth + 1} selectedId={selectedId} onSelect={onSelect} onPreview={onPreview} />
          ))}
          {node.macros.map((m) => (
            <div
              key={m.id}
              style={{ paddingLeft: 8 + (depth + 1) * 14 }}
              className={`group flex w-full items-center gap-1.5 py-1 pr-2 text-sm ${
                selectedId === m.id ? "bg-blue-50 font-medium text-blue-700" : "text-zdgray-700 hover:bg-zdgray-50"
              }`}
            >
              <button onClick={() => onSelect(m)} className="flex min-w-0 flex-1 items-center gap-1.5 text-left">
                <FileText size={13} className="flex-shrink-0 text-zdgray-400" />
                <span className="min-w-0 flex-1 truncate">
                  {m.title.includes("::") ? m.title.split("::").slice(-1)[0].trim() : m.title}
                </span>
                {!m.active && <span className="flex-shrink-0 text-xs text-zdgray-400">inativa</span>}
              </button>
              {onPreview && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onPreview(m);
                  }}
                  title="Ver orientação da macro"
                  className="flex-shrink-0 text-zdgray-300 opacity-0 hover:text-zdgray-600 group-hover:opacity-100"
                >
                  <Eye size={14} />
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default function MacroTree({
  root,
  selectedId,
  onSelect,
  onPreview,
}: {
  root: MacroTreeNode;
  selectedId: number | null;
  onSelect: (m: Macro) => void;
  onPreview?: (m: Macro) => void;
}) {
  const topNodes = [...root.children.values()].sort((a, b) => a.segment.localeCompare(b.segment));
  return (
    <div className="py-2">
      {topNodes.map((node) => (
        <NodeRow key={node.segment} node={node} depth={0} selectedId={selectedId} onSelect={onSelect} onPreview={onPreview} />
      ))}
      {root.macros.map((m) => (
        <div
          key={m.id}
          className={`group flex w-full items-center gap-1.5 px-2 py-1 text-sm ${
            selectedId === m.id ? "bg-blue-50 font-medium text-blue-700" : "text-zdgray-700 hover:bg-zdgray-50"
          }`}
        >
          <button onClick={() => onSelect(m)} className="flex min-w-0 flex-1 items-center gap-1.5 text-left">
            <FileText size={13} className="flex-shrink-0 text-zdgray-400" />
            <span className="min-w-0 flex-1 truncate">{m.title}</span>
          </button>
          {onPreview && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                onPreview(m);
              }}
              title="Ver orientação da macro"
              className="flex-shrink-0 text-zdgray-300 opacity-0 hover:text-zdgray-600 group-hover:opacity-100"
            >
              <Eye size={14} />
            </button>
          )}
        </div>
      ))}
    </div>
  );
}
