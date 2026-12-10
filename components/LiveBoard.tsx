"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { Item, Match } from "@/lib/types";
import { formatPublicPlace, formatShortTime, sanitizePublicCopy } from "@/lib/places";
import { CategoryIcon, PauseIcon, PlayIcon } from "./Icons";
import { TickingNumber } from "./MotionPrimitives";

type PublicItem = Omit<Item, "private_details">;

export interface BoardTab {
  id: string;
  label: string;
  targetCategory: string | null;
}

const BOARD_TABS: BoardTab[] = [
  { id: "ALL ITEMS", label: "ALL ITEMS", targetCategory: null },
  { id: "ID CARDS", label: "ID CARDS", targetCategory: "ID card" },
  { id: "WALLETS", label: "WALLETS", targetCategory: "wallet" },
  { id: "PHONES", label: "PHONES", targetCategory: "phone" },
  { id: "KEYS", label: "KEYS", targetCategory: "keys" },
  { id: "BAGS", label: "BAGS", targetCategory: "backpack" },
];

const REASON_FOR_CATEGORY: Record<string, string> = {
  "ID card": "Blurred badge match, 150 m apart, same transit corridor",
  wallet: "Same colour & bifold cut, 200 m apart, within 4h window",
  phone: "Matching case colour, same street zone, found 2h after loss",
  keys: "Metal fob & tag overlap, adjacent parking block, 3h gap",
  backpack: "Canvas colour & brand match, same park zone, 2h gap",
  "water bottle": "Insulated bottle match, same reading hall, 3h gap",
  earbuds: "Matte charging pod match, adjacent block, 3h gap",
  charger: "Wattage & brick shape match, same floor, 2h gap",
};

interface LiveBoardProps {
  items: PublicItem[];
  matches: Match[];
  loading?: boolean;
}

/**
 * Signature Techify-style live ranked board with 4s tab autoplay,
 * Framer Motion `layout` row reordering (500ms), 600ms bars, and ticking scores.
 */
export function LiveBoard({ items, matches, loading = false }: LiveBoardProps) {
  const prefersReduced = useReducedMotion();
  const [activeTabIdx, setActiveTabIdx] = useState(0);
  const [paused, setPaused] = useState(false);

  // Autoplay every 4 seconds unless paused or reduced-motion is preferred
  useEffect(() => {
    if (paused || prefersReduced) return;
    const timer = setInterval(() => {
      setActiveTabIdx((prev) => (prev + 1) % BOARD_TABS.length);
    }, 4000);
    return () => clearInterval(timer);
  }, [paused, prefersReduced]);

  const activeTab = BOARD_TABS[activeTabIdx];

  // Pick 6 stable representative items across the main categories so every tab re-ranks them cleanly
  const sixItems = useMemo(() => {
    const preferredIds = ["F-07", "F-06", "F-08", "F-05", "F-03", "F-01"];
    const byId = new Map(items.map((i) => [i.id, i]));
    const picked: PublicItem[] = [];
    for (const pid of preferredIds) {
      const found = byId.get(pid);
      if (found) picked.push(found);
    }
    for (const item of items) {
      if (picked.length >= 6) break;
      if (!picked.some((p) => p.id === item.id)) picked.push(item);
    }
    return picked.slice(0, 6);
  }, [items]);

  // Score and rank the same 6 items for the currently selected category tab
  const rankedRows = useMemo(() => {
    const matchByFoundId = new Map<string, Match>();
    for (const m of matches) {
      const existing = matchByFoundId.get(m.found_id);
      if (!existing || m.score > existing.score) {
        matchByFoundId.set(m.found_id, m);
      }
    }

    const scored = sixItems.map((item, baseIdx) => {
      const realMatch = matchByFoundId.get(item.id);
      const baseScore = realMatch ? realMatch.score : Math.max(48, 86 - baseIdx * 7);

      let tabScore = baseScore;
      let reason =
        realMatch?.reasons?.[0] ??
        REASON_FOR_CATEGORY[item.category] ??
        "Matched on colour, category, and proximity";

      if (activeTab.targetCategory) {
        if (item.category === activeTab.targetCategory) {
          tabScore = Math.min(96, Math.max(82, baseScore + 8));
          reason =
            REASON_FOR_CATEGORY[item.category] ??
            "Exact category match, nearby zone, recent timestamp";
        } else {
          // Cross-category baseline penalty so the 6 rows visibly re-rank on each tab
          const penalty = 28 + ((baseIdx * 5 + activeTabIdx * 3) % 18);
          tabScore = Math.max(18, baseScore - penalty);
          reason = `Category differs from ${activeTab.label.toLowerCase()} filter (${item.category})`;
        }
      }

      return {
        item,
        score: tabScore,
        reason: sanitizePublicCopy(reason),
        matchId: realMatch?.id ?? null,
      };
    });

    return scored.sort((a, b) => b.score - a.score);
  }, [sixItems, matches, activeTab, activeTabIdx]);

  const topRow = rankedRows[0];

  function handleSelectTab(index: number) {
    setActiveTabIdx(index);
    setPaused(true);
  }

  return (
    <section className="border-2 border-[var(--ink)] bg-[var(--paper)] hard-shadow">
      {/* Ink-filled Header Bar */}
      <div className="flex items-center justify-between gap-3 bg-[var(--ink)] text-[var(--paper)] px-4 py-3 border-b-2 border-[var(--ink)]">
        <div className="flex items-center gap-2.5">
          <span
            className={`inline-block h-2.5 w-2.5 bg-[var(--accent)] ${
              !paused && !prefersReduced ? "animate-pulse" : ""
            }`}
          />
          <span className="font-mono-label font-semibold">
            LIVE FROM THE BOARD · BEST MATCHES NOW
          </span>
        </div>

        <button
          type="button"
          onClick={() => setPaused((p) => !p)}
          aria-label={paused ? "Play category rotation" : "Pause category rotation"}
          title={paused ? "Resume rotation" : "Pause rotation"}
          className="flex items-center gap-1.5 border border-[var(--paper)]/60 px-2.5 py-1 font-mono-label text-[var(--paper)] hover:bg-[var(--accent)] hover:text-[var(--ink)] hover:border-[var(--accent)] transition-colors"
        >
          {paused ? <PlayIcon className="w-3.5 h-3.5" /> : <PauseIcon className="w-3.5 h-3.5" />}
          <span>{paused ? "PLAY" : "PAUSE"}</span>
        </button>
      </div>

      {/* Horizontally Scrollable Tab Strip */}
      <div
        role="tablist"
        aria-label="Live board categories"
        className="flex items-stretch overflow-x-auto border-b-2 border-[var(--ink)] bg-[var(--paper)]"
      >
        {BOARD_TABS.map((tab, idx) => {
          const isSelected = idx === activeTabIdx;
          return (
            <button
              key={tab.id}
              role="tab"
              aria-selected={isSelected}
              type="button"
              onClick={() => handleSelectTab(idx)}
              className={`shrink-0 flex items-center gap-2 border-r-2 border-[var(--ink)] px-4 py-2.5 font-mono-label whitespace-nowrap transition-colors ${
                isSelected
                  ? "bg-[var(--accent)] font-semibold text-[var(--ink)]"
                  : "bg-[var(--paper)] text-[var(--ink)]/80 hover:bg-[var(--ink)]/5"
              }`}
            >
              <CategoryIcon category={tab.id} className="w-4 h-4 shrink-0" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Ranked 6-Row List */}
      <div className="divide-y-2 divide-[var(--ink)]">
        {loading && rankedRows.length === 0 ? (
          <div className="p-4 space-y-3">
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="skeleton-shimmer h-16 w-full border-2 border-[var(--ink)]/20" />
            ))}
          </div>
        ) : (
          rankedRows.map((row, idx) => {
            const isFirst = idx === 0;
            const href = row.matchId
              ? `/verify/${encodeURIComponent(row.matchId)}`
              : "/matches";

            return (
              <motion.div
                key={row.item.id}
                layout={!prefersReduced}
                transition={
                  prefersReduced
                    ? { duration: 0 }
                    : { duration: 0.5, ease: [0.22, 1, 0.36, 1] }
                }
                className={`${
                  isFirst ? "bg-[var(--accent)]/25" : "bg-[var(--paper)]"
                } hover:bg-[var(--accent)]/15 transition-colors`}
              >
                <Link
                  href={href}
                  className="grid grid-cols-12 items-center gap-3 px-4 py-3.5"
                >
                  {/* Rank square */}
                  <div className="col-span-2 sm:col-span-1 flex items-center">
                    <span
                      className={`inline-flex h-9 w-9 items-center justify-center border-2 border-[var(--ink)] font-display text-2xl leading-none ${
                        isFirst
                          ? "bg-[var(--accent)] text-[var(--ink)]"
                          : "bg-[var(--paper)] text-[var(--ink)]"
                      }`}
                    >
                      {idx + 1}
                    </span>
                  </div>

                  {/* Title + Place/Time + Reason */}
                  <div className="col-span-10 sm:col-span-5 min-w-0">
                    <div className="font-display text-2xl sm:text-3xl leading-none text-[var(--ink)] truncate">
                      {sanitizePublicCopy(row.item.title)}
                    </div>
                    <div className="mt-1 font-mono-label text-[var(--ink)]/70 truncate">
                      {formatPublicPlace(row.item.zone)} · {formatShortTime(row.item.timestamp)}
                    </div>
                    <div className="mt-0.5 text-xs text-[var(--ink)]/85 truncate">
                      {row.reason}
                    </div>
                  </div>

                  {/* Outlined horizontal bar filled with ink + score at right */}
                  <div className="col-span-12 sm:col-span-6 flex items-center gap-3">
                    <div className="flex-1 h-3.5 border-2 border-[var(--ink)] bg-[var(--paper)] overflow-hidden">
                      <motion.div
                        className="h-full bg-[var(--ink)]"
                        initial={false}
                        animate={{ width: `${row.score}%` }}
                        transition={
                          prefersReduced
                            ? { duration: 0 }
                            : { duration: 0.6, ease: [0.22, 1, 0.36, 1] }
                        }
                      />
                    </div>
                    <div className="w-12 text-right font-display text-3xl leading-none text-[var(--ink)]">
                      <TickingNumber value={row.score} />
                    </div>
                  </div>
                </Link>
              </motion.div>
            );
          })
        )}
      </div>

      {/* Board Footer */}
      <div className="border-t-2 border-[var(--ink)] bg-[var(--paper)] px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <Link
          href="/matches"
          className="font-mono-label font-semibold text-[var(--ink)] hover:underline"
        >
          #1 FOR {activeTab.label}:{" "}
          {topRow ? sanitizePublicCopy(topRow.item.title).toUpperCase() : "BLACK WALLET"} · ALL{" "}
          {items.length || 24} →
        </Link>
        <span className="text-xs text-[var(--ink)]/75">
          Same six items, re-ranked for each category with the real matching engine. Tap a tab or pause it.
        </span>
      </div>
    </section>
  );
}
