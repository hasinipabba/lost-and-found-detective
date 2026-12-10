"use client";

import React, { useEffect, useState } from "react";
import { SkeletonBlock } from "@/components/MotionPrimitives";
import { formatShortTime } from "@/lib/places";
import { AgentLog, AgentName } from "@/lib/types";

const AGENT_FILTERS: Array<"ALL" | AgentName> = [
  "ALL",
  "Vision",
  "Matcher",
  "Verifier",
  "FraudGuard",
  "Notifier",
];

export default function LogsPage() {
  const [logs, setLogs] = useState<AgentLog[]>([]);
  const [filter, setFilter] = useState<"ALL" | AgentName>("ALL");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const res = await fetch("/api/log", { cache: "no-store" });
        if (!res.ok) return;
        const data = (await res.json()) as { logs?: AgentLog[] };
        if (active && Array.isArray(data.logs)) {
          setLogs(data.logs);
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    const timer = setInterval(load, 2000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, []);

  const visibleLogs = logs.filter((l) => (filter === "ALL" ? true : l.agent === filter));

  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6 py-10 space-y-6">
      <div className="border-b-[3px] border-[var(--ink)] pb-5 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div className="font-mono-label text-[var(--ink)]/75">
            LIVE STREAM · POLLING EVERY 2 SECONDS
          </div>
          <h1 className="font-display hero-shadow text-5xl sm:text-7xl leading-[0.88] text-[var(--ink)] mt-1">
            AGENT LOG.
          </h1>
        </div>
        <span className="font-mono-label font-semibold text-[var(--ink)]">
          {visibleLogs.length} ENTRIES
        </span>
      </div>

      {/* Filter Tabs */}
      <div className="flex flex-wrap border-2 border-[var(--ink)] w-fit bg-[var(--paper)]">
        {AGENT_FILTERS.map((ag) => (
          <button
            key={ag}
            type="button"
            onClick={() => setFilter(ag)}
            className={`border-r-2 last:border-r-0 border-[var(--ink)] px-3.5 py-2 font-mono-label font-semibold ${
              filter === ag
                ? "bg-[var(--ink)] text-[var(--paper)]"
                : "bg-[var(--paper)] text-[var(--ink)] hover:bg-[var(--accent)]/25"
            }`}
          >
            {ag.toUpperCase()}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="space-y-3">
          <SkeletonBlock className="h-14 w-full" />
          <SkeletonBlock className="h-14 w-full" />
          <SkeletonBlock className="h-14 w-full" />
        </div>
      ) : visibleLogs.length === 0 ? (
        <div className="border-2 border-dashed border-[var(--ink)] p-8 text-center font-mono-label">
          NO LOGS RECORDED FOR THIS FILTER YET.
        </div>
      ) : (
        <div className="border-2 border-[var(--ink)] divide-y-2 divide-[var(--ink)] bg-[var(--paper)] hard-shadow">
          {visibleLogs.map((entry) => {
            const isFraudFlag =
              entry.agent === "FraudGuard" && entry.message.includes("FLAG");
            return (
              <div
                key={entry.id}
                className={`px-4 py-3 flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4 ${
                  isFraudFlag ? "bg-[var(--danger)] text-white" : "bg-[var(--paper)] text-[var(--ink)]"
                }`}
              >
                <span
                  className={`font-mono text-xs tabular-nums shrink-0 ${
                    isFraudFlag ? "text-white/90" : "text-[var(--ink)]/65"
                  }`}
                >
                  {formatShortTime(entry.timestamp)}
                </span>
                <span
                  className={`inline-block w-fit border border-[var(--ink)] px-2 py-0.5 font-mono-label font-semibold shrink-0 ${
                    isFraudFlag
                      ? "bg-white text-[var(--danger)] border-white"
                      : "bg-[var(--accent)] text-[var(--ink)]"
                  }`}
                >
                  {entry.agent.toUpperCase()}
                </span>
                <span className="text-sm font-medium leading-snug">
                  {entry.message}
                </span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
