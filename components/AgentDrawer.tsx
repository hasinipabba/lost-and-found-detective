"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AgentLog, AgentName } from "@/lib/types";
import { formatShortTime } from "@/lib/places";

interface AgentDrawerProps {
  open: boolean;
  onClose: () => void;
  onCountChange?: (count: number) => void;
}

const AGENT_BADGE: Record<AgentName, string> = {
  Vision: "bg-[var(--accent)] text-[var(--ink)] border-[var(--ink)]",
  Matcher: "bg-[var(--ink)] text-[var(--paper)] border-[var(--ink)]",
  Verifier: "bg-[var(--paper)] text-[var(--ink)] border-[var(--ink)]",
  FraudGuard: "bg-[var(--danger)] text-white border-[var(--ink)]",
  Notifier: "bg-[var(--green)] text-[var(--ink)] border-[var(--ink)]",
  System: "bg-[var(--paper)] text-[var(--ink)]/75 border-[var(--ink)]",
};

/**
 * Side drawer polling /api/log every 2 seconds.
 * FRAUDGUARD lines strictly use --danger (#E63946) with white text.
 */
export function AgentDrawer({ open, onClose, onCountChange }: AgentDrawerProps) {
  const [logs, setLogs] = useState<AgentLog[]>([]);
  const [error, setError] = useState<string | null>(null);
  const drawerRef = useRef<HTMLElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    let active = true;

    async function fetchLogs() {
      try {
        const res = await fetch("/api/log", { cache: "no-store" });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = (await res.json()) as { logs?: AgentLog[] };
        if (active && Array.isArray(data.logs)) {
          setLogs(data.logs);
          setError(null);
          onCountChange?.(data.logs.length);
        }
      } catch {
        if (active) setError("Reconnecting to agent stream...");
      }
    }

    fetchLogs();
    const timer = setInterval(fetchLogs, 2000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [open, onCountChange]);

  useEffect(() => {
    if (!open) return;
    const opener = document.activeElement;
    closeButtonRef.current?.focus();
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
      if (e.key !== "Tab") return;
      const controls = drawerRef.current?.querySelectorAll<HTMLElement>("button:not([disabled]), a[href]");
      if (!controls?.length) return;
      const first = controls[0];
      const last = controls[controls.length - 1];
      if (!drawerRef.current?.contains(document.activeElement) || document.activeElement === (e.shiftKey ? first : last)) {
        e.preventDefault();
        (e.shiftKey ? last : first).focus();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      if (opener instanceof HTMLElement) opener.focus();
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <button
        type="button"
        aria-hidden="true"
        tabIndex={-1}
        onClick={onClose}
        className="fixed inset-0 bg-[var(--ink)]/45"
      />

      <aside
        ref={drawerRef}
        role="dialog"
        aria-modal="true"
        aria-label="Agent Activity Log"
        className="relative z-10 flex h-full w-full max-w-md flex-col border-l-[3px] border-[var(--ink)] bg-[var(--paper)]"
      >
        <div className="flex items-center justify-between bg-[var(--ink)] text-[var(--paper)] px-5 py-4 border-b-2 border-[var(--ink)]">
          <div>
            <div className="font-mono-label text-[var(--accent)]">
              LIVE TELEMETRY · 2S POLL
            </div>
            <h2 className="font-display text-2xl tracking-wide mt-0.5">
              AGENT ACTIVITY LOG
            </h2>
          </div>

          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            className="border-2 border-[var(--paper)] px-3 py-1 font-mono-label text-[var(--paper)] hover:bg-[var(--accent)] hover:text-[var(--ink)] hover:border-[var(--accent)] transition-colors"
          >
            CLOSE
          </button>
        </div>

        <div className="flex items-center justify-between border-b-2 border-[var(--ink)] px-5 py-2.5 bg-[var(--paper)]">
          <span className="font-mono-label text-[var(--ink)]/75">
            {logs.length} EVENTS RECORDED
          </span>
          <Link
            href="/logs"
            onClick={onClose}
            className="font-mono-label font-semibold text-[var(--ink)] underline"
          >
            FULL LOG PAGE →
          </Link>
        </div>

        {error && (
          <div className="border-b-2 border-[var(--ink)] bg-[var(--accent)]/40 px-5 py-2 font-mono-label text-[var(--ink)]">
            {error}
          </div>
        )}

        <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
          {logs.length === 0 ? (
            <div className="border-2 border-dashed border-[var(--ink)] p-8 text-center font-mono-label">
              NO AGENT EVENTS YET.
            </div>
          ) : (
            logs.map((entry) => {
              const isFraudFlag =
                entry.agent === "FraudGuard" && entry.message.includes("FLAG");
              return (
                <div
                  key={entry.id}
                  className={`border-2 border-[var(--ink)] p-3 ${
                    isFraudFlag
                      ? "bg-[var(--danger)] text-white"
                      : "bg-[var(--paper)] text-[var(--ink)]"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <span
                      className={`inline-block border px-2 py-0.5 font-mono-label font-semibold ${
                        isFraudFlag
                          ? "bg-white text-[var(--danger)] border-white"
                          : AGENT_BADGE[entry.agent] ?? AGENT_BADGE.System
                      }`}
                    >
                      {entry.agent.toUpperCase()}
                    </span>
                    <span
                      className={`font-mono text-[11px] tabular-nums ${
                        isFraudFlag ? "text-white/90" : "text-[var(--ink)]/65"
                      }`}
                    >
                      {formatShortTime(entry.timestamp)}
                    </span>
                  </div>
                  <p className="text-xs leading-relaxed font-medium">
                    {entry.message}
                  </p>
                </div>
              );
            })
          )}
        </div>
      </aside>
    </div>
  );
}
