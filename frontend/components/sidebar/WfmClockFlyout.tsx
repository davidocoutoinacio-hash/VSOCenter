"use client";

import { useEffect, useState } from "react";
import { X, Calendar, Pause, Play, Square } from "lucide-react";

const START_KEY = "vsocenter_wfm_clock_start";
const PAUSED_ACCUM_KEY = "vsocenter_wfm_clock_paused_accum_ms";
const PAUSED_SINCE_KEY = "vsocenter_wfm_clock_paused_since";

function formatElapsed(ms: number) {
  const totalSec = Math.floor(Math.max(ms, 0) / 1000);
  const h = String(Math.floor(totalSec / 3600)).padStart(2, "0");
  const m = String(Math.floor((totalSec % 3600) / 60)).padStart(2, "0");
  const s = String(totalSec % 60).padStart(2, "0");
  return `${h}:${m}:${s}`;
}

export default function WfmClockFlyout({ onClose }: { onClose: () => void }) {
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [pausedAccumMs, setPausedAccumMs] = useState(0);
  const [pausedSince, setPausedSince] = useState<number | null>(null);
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    const stored = localStorage.getItem(START_KEY);
    if (stored) setStartedAt(Number(stored));
    const accum = localStorage.getItem(PAUSED_ACCUM_KEY);
    if (accum) setPausedAccumMs(Number(accum));
    const since = localStorage.getItem(PAUSED_SINCE_KEY);
    if (since) setPausedSince(Number(since));
    const iv = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(iv);
  }, []);

  const start = () => {
    const t = Date.now();
    localStorage.setItem(START_KEY, String(t));
    localStorage.removeItem(PAUSED_ACCUM_KEY);
    localStorage.removeItem(PAUSED_SINCE_KEY);
    setStartedAt(t);
    setPausedAccumMs(0);
    setPausedSince(null);
  };

  const pause = () => {
    const t = Date.now();
    localStorage.setItem(PAUSED_SINCE_KEY, String(t));
    setPausedSince(t);
  };

  const resume = () => {
    if (pausedSince == null) return;
    const extra = Date.now() - pausedSince;
    const total = pausedAccumMs + extra;
    localStorage.setItem(PAUSED_ACCUM_KEY, String(total));
    localStorage.removeItem(PAUSED_SINCE_KEY);
    setPausedAccumMs(total);
    setPausedSince(null);
  };

  const stop = () => {
    localStorage.removeItem(START_KEY);
    localStorage.removeItem(PAUSED_ACCUM_KEY);
    localStorage.removeItem(PAUSED_SINCE_KEY);
    setStartedAt(null);
    setPausedAccumMs(0);
    setPausedSince(null);
  };

  const isPaused = startedAt != null && pausedSince != null;
  const elapsedMs = startedAt == null ? 0 : (pausedSince ?? now) - startedAt - pausedAccumMs;

  return (
    <div className="absolute right-0 top-9 z-30 w-80 rounded border border-zdgray-200 bg-white shadow-xl">
      <div className="flex items-center justify-between border-b border-zdgray-200 px-4 py-3">
        <span className="flex items-center gap-2 font-semibold text-zdgray-900">
          <Calendar size={16} />
          Zendesk Workforce Management
        </span>
        <button onClick={onClose} className="text-zdgray-400 hover:text-zdgray-700">
          <X size={16} />
        </button>
      </div>
      <div className="flex justify-end gap-2 px-4 py-3">
        {!startedAt && (
          <button onClick={start} className="rounded bg-blue-600 px-3 py-1.5 text-sm font-semibold text-white hover:bg-blue-700">
            Iniciar dia
          </button>
        )}
        {startedAt && !isPaused && (
          <>
            <button
              onClick={pause}
              className="flex items-center gap-1.5 rounded border border-zdgray-200 px-3 py-1.5 text-sm font-semibold text-zdgray-800 hover:bg-zdgray-50"
            >
              <Pause size={13} />
              Pausar
            </button>
            <button
              onClick={stop}
              className="flex items-center gap-1.5 rounded bg-red-600 px-3 py-1.5 text-sm font-semibold text-white hover:bg-red-700"
            >
              <Square size={13} />
              Finalizar dia
            </button>
          </>
        )}
        {startedAt && isPaused && (
          <>
            <button
              onClick={resume}
              className="flex items-center gap-1.5 rounded bg-blue-600 px-3 py-1.5 text-sm font-semibold text-white hover:bg-blue-700"
            >
              <Play size={13} />
              Retomar
            </button>
            <button
              onClick={stop}
              className="flex items-center gap-1.5 rounded bg-red-600 px-3 py-1.5 text-sm font-semibold text-white hover:bg-red-700"
            >
              <Square size={13} />
              Finalizar dia
            </button>
          </>
        )}
      </div>
      <div className="flex flex-col items-center py-8">
        <div className="text-3xl font-semibold text-zdgray-900">{formatElapsed(elapsedMs)}</div>
        <div className="mt-1 text-sm text-zdgray-500">
          {!startedAt ? "Sem atividade" : isPaused ? "Pausado" : "Em atividade"}
        </div>
      </div>
    </div>
  );
}
