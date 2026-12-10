"use client";

import React, { useEffect, useState } from "react";
import { AnimatedBar } from "@/components/MotionPrimitives";
import { formatPublicPlace } from "@/lib/places";
import { CAMPUS_ZONES, ITEM_CATEGORIES } from "@/lib/zones";
import { CampusZone, Item } from "@/lib/types";

type PublicItem = Omit<Item, "private_details">;

const TIME_BUCKETS = [
  { key: "morning", label: "MORNING", range: "06–12", check: (h: number) => h >= 6 && h < 12 },
  { key: "afternoon", label: "AFTERNOON", range: "12–17", check: (h: number) => h >= 12 && h < 17 },
  { key: "evening", label: "EVENING", range: "17–21", check: (h: number) => h >= 17 && h < 21 },
  { key: "night", label: "NIGHT", range: "21–06", check: (h: number) => h >= 21 || h < 6 },
] as const;

export default function InsightsPage() {
  const [items, setItems] = useState<PublicItem[]>([]);
  const [scope, setScope] = useState<"lost" | "all">("lost");

  useEffect(() => {
    fetch("/api/items", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => setItems(d.items ?? []))
      .catch(() => {});
  }, []);

  const scoped = items.filter((i) => (scope === "lost" ? i.type === "lost" : true));

  const matrix: Record<CampusZone, Record<string, number>> = {
    Library: { morning: 0, afternoon: 0, evening: 0, night: 0 },
    Canteen: { morning: 0, afternoon: 0, evening: 0, night: 0 },
    "Main Block": { morning: 0, afternoon: 0, evening: 0, night: 0 },
    Parking: { morning: 0, afternoon: 0, evening: 0, night: 0 },
    "Sports Ground": { morning: 0, afternoon: 0, evening: 0, night: 0 },
    "Hostel Gate": { morning: 0, afternoon: 0, evening: 0, night: 0 },
  };

  let maxCell = 1;
  for (const item of scoped) {
    const d = new Date(item.timestamp);
    const hour = Number.isNaN(d.getTime()) ? 12 : d.getHours();
    const bucket = TIME_BUCKETS.find((b) => b.check(hour))?.key ?? "afternoon";
    if (matrix[item.zone]) {
      matrix[item.zone][bucket] += 1;
      if (matrix[item.zone][bucket] > maxCell) maxCell = matrix[item.zone][bucket];
    }
  }

  const categoryCounts = ITEM_CATEGORIES.map((cat) => ({
    category: cat,
    count: scoped.filter((i) => i.category === cat).length,
  })).sort((a, b) => b.count - a.count);

  const maxCat = Math.max(1, ...categoryCounts.map((c) => c.count));

  function cellBg(count: number): string {
    if (count === 0) return "bg-[var(--paper)] text-[var(--ink)]/40";
    const ratio = count / maxCell;
    if (ratio >= 0.75) return "bg-[var(--ink)] text-[var(--paper)]";
    if (ratio >= 0.4) return "bg-[var(--accent)] text-[var(--ink)]";
    return "bg-[var(--accent)]/40 text-[var(--ink)]";
  }

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 py-10 space-y-10">
      <div className="border-b-[3px] border-[var(--ink)] pb-5 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div className="font-mono-label text-[var(--ink)]/75">
            PLACE &amp; TIME PATTERNS
          </div>
          <h1 className="font-display hero-shadow text-5xl sm:text-7xl leading-[0.88] text-[var(--ink)] mt-1">
            HOTSPOT MAP.
          </h1>
        </div>

        <div className="flex border-2 border-[var(--ink)] w-fit bg-[var(--paper)]">
          <button
            type="button"
            onClick={() => setScope("lost")}
            className={`border-r-2 border-[var(--ink)] px-3.5 py-2 font-mono-label font-semibold ${
              scope === "lost"
                ? "bg-[var(--ink)] text-[var(--paper)]"
                : "text-[var(--ink)]"
            }`}
          >
            LOST ONLY
          </button>
          <button
            type="button"
            onClick={() => setScope("all")}
            className={`px-3.5 py-2 font-mono-label font-semibold ${
              scope === "all"
                ? "bg-[var(--ink)] text-[var(--paper)]"
                : "text-[var(--ink)]"
            }`}
          >
            ALL REPORTS
          </button>
        </div>
      </div>

      {/* Zone x Time Matrix */}
      <section className="border-2 border-[var(--ink)] bg-[var(--paper)] hard-shadow overflow-x-auto">
        <div className="bg-[var(--ink)] text-[var(--paper)] px-5 py-3 border-b-2 border-[var(--ink)] font-mono-label">
          CAMPUS ZONE × TIME-OF-DAY MATRIX
        </div>
        <div className="p-5 min-w-[540px] space-y-2.5">
          <div className="grid grid-cols-5 gap-3 pb-2 border-b-2 border-[var(--ink)] font-mono-label">
            <div>CAMPUS ZONE</div>
            {TIME_BUCKETS.map((b) => (
              <div key={b.key} className="text-center">
                {b.label} ({b.range})
              </div>
            ))}
          </div>

          {CAMPUS_ZONES.map((zone) => (
            <div key={zone} className="grid grid-cols-5 gap-3 items-center">
              <div className="font-display text-2xl leading-none text-[var(--ink)]">
                {formatPublicPlace(zone)}
              </div>
              {TIME_BUCKETS.map((b) => {
                const count = matrix[zone][b.key];
                return (
                  <div
                    key={b.key}
                    className={`border-2 border-[var(--ink)] py-2.5 text-center font-display text-3xl leading-none tabular-nums ${cellBg(
                      count
                    )}`}
                  >
                    {count}
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </section>

      {/* Category Frequency */}
      <section className="border-2 border-[var(--ink)] bg-[var(--paper)] p-5 sm:p-6 space-y-4 hard-shadow">
        <div className="font-mono-label font-semibold text-[var(--ink)]">
          CATEGORY BREAKDOWN
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          {categoryCounts.map((row, idx) => (
            <div key={row.category} className="space-y-1.5">
              <div className="flex justify-between font-mono-label">
                <span>{row.category.toUpperCase()}</span>
                <span className="tabular-nums font-semibold">{row.count}</span>
              </div>
              <AnimatedBar
                percent={Math.round((row.count / maxCat) * 100)}
                index={idx}
                heightClass="h-3"
              />
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
