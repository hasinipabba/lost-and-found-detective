"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { AnimatedDetectiveLogo } from "@/components/AnimatedDetectiveLogo";
import { ArrowRightIcon, CategoryIcon } from "@/components/Icons";
import { IntroOverlay } from "@/components/IntroOverlay";
import {
  HowAMatchGetsMadeSection,
  LandingLowerSections,
} from "@/components/LandingSections";
import { LiveBoard } from "@/components/LiveBoard";
import { StatsGrid } from "@/components/StatsGrid";
import { TickerBand } from "@/components/TickerBand";
import { Item, Match } from "@/lib/types";

type PublicItem = Omit<Item, "private_details">;

interface BoardSnapshot {
  items: PublicItem[];
  matches: Match[];
  counts: {
    total: number;
    lost: number;
    found: number;
    matched: number;
    verified: number;
  };
}

export default function HomePage() {
  const prefersReduced = useReducedMotion();
  const [board, setBoard] = useState<BoardSnapshot | null>(null);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState<string | null>(null);
  const [heroVisible, setHeroVisible] = useState(false);

  const handleCurtainLift = useCallback(() => {
    setHeroVisible(true);
  }, []);

  useEffect(() => {
    let active = true;
    fetch("/api/items", { cache: "no-store" })
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json() as Promise<BoardSnapshot>;
      })
      .then((json) => {
        if (!active) return;
        setBoard(json);
        if (typeof window !== "undefined") {
          localStorage.setItem("lfd_techify_board", JSON.stringify(json));
        }
        setNotice(null);
      })
      .catch(() => {
        if (!active) return;
        if (typeof window !== "undefined") {
          const cached = localStorage.getItem("lfd_techify_board");
          if (cached) {
            setBoard(JSON.parse(cached) as BoardSnapshot);
            setNotice("SHOWING CACHED BOARD SNAPSHOT WHILE RECONNECTING.");
            return;
          }
        }
        setNotice("COULD NOT REACH BOARD API. SHOWING OFFLINE COUNTERS.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const items = board?.items ?? [];
  const matches = board?.matches ?? [];
  const totalItems = board?.counts.total ?? 24;
  const uniquePlaces = new Set(items.map((i) => i.zone)).size || 6;

  const headlineLines = ["SKIP THE ENDLESS", "GROUP CHATS."];

  return (
    <div>
      <IntroOverlay onCurtainLift={handleCurtainLift} />

      {/* Sections 1-4: Mono label, Hero + Buttons, Live Board */}
      <div className="mx-auto max-w-6xl px-4 sm:px-6 pt-8 pb-12 space-y-10">
        {/* 1. Mono label with thin rule under it */}
        <div className="border-b-2 border-[var(--ink)] pb-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 font-mono-label text-[var(--ink)]">
          <span>CAMPUS LIFE · LOST &amp; FOUND</span>
          <span className="tabular-nums font-semibold">
            {totalItems} ITEMS · {uniquePlaces} CAMPUS ZONES
          </span>
        </div>

        {/* 2. Centered hero and report actions */}
        <div className="flex flex-col items-center gap-8">
          <div className="w-full space-y-5 text-center">
            <div className="flex justify-center">
              <AnimatedDetectiveLogo visible={heroVisible} size="hero" />
            </div>

            <h1 className="font-display hero-shadow text-5xl sm:text-7xl lg:text-[104px] leading-[0.88] text-[var(--ink)]">
              {headlineLines.map((line, i) => (
                <motion.span
                  key={line}
                  className="block"
                  initial={prefersReduced ? false : { opacity: 0, y: 24 }}
                  animate={
                    heroVisible || prefersReduced
                      ? { opacity: 1, y: 0 }
                      : { opacity: 0, y: 24 }
                  }
                  transition={
                    prefersReduced
                      ? { duration: 0 }
                      : {
                          duration: 0.35,
                          delay: 0.55 + i * 0.08,
                          ease: [0.22, 1, 0.36, 1],
                        }
                  }
                >
                  {line}
                </motion.span>
              ))}
            </h1>

            <motion.p
              className="mx-auto max-w-2xl text-base sm:text-lg leading-relaxed text-[var(--ink)]/90 font-medium"
              initial={prefersReduced ? false : { opacity: 0, y: 16 }}
              animate={
                heroVisible || prefersReduced
                  ? { opacity: 1, y: 0 }
                  : { opacity: 0, y: 16 }
              }
              transition={
                prefersReduced
                  ? { duration: 0 }
                  : { duration: 0.3, delay: 0.72, ease: [0.22, 1, 0.36, 1] }
              }
            >
              Describe what you lost or found across campus, labs, or events. Every open item gets scored on what
              matters for that kind of item, with the reasoning spelled out.
            </motion.p>
          </div>

          <motion.div
            className="grid w-full max-w-3xl grid-cols-2 gap-3 sm:gap-4"
            initial={prefersReduced ? false : { opacity: 0, y: 16 }}
            animate={
              heroVisible || prefersReduced
                ? { opacity: 1, y: 0 }
                : { opacity: 0, y: 16 }
            }
            transition={
              prefersReduced
                ? { duration: 0 }
                : { duration: 0.3, delay: 0.82, ease: [0.22, 1, 0.36, 1] }
            }
          >
            <Link
              href="/help-me-find-it?type=lost"
              className="hard-press flex items-center justify-center gap-2 border-2 sm:justify-between border-[var(--ink)] bg-[var(--accent)] text-[var(--ink)] px-2 py-3 sm:px-5 sm:py-4"
            >
              <span className="flex items-center gap-3">
                <CategoryIcon category="WALLETS" className="hidden h-6 w-6 shrink-0 sm:block" />
                <span className="text-center font-display text-xl leading-none sm:text-left sm:text-3xl lg:text-4xl">
                  REPORT LOST ITEM
                </span>
              </span>
              <ArrowRightIcon className="hidden h-6 w-6 shrink-0 sm:block" />
            </Link>

            <Link
              href="/help-me-find-it?type=found"
              className="hard-press flex items-center justify-center gap-2 border-2 sm:justify-between border-[var(--ink)] bg-[var(--paper)] text-[var(--ink)] px-2 py-3 sm:px-5 sm:py-4"
            >
              <span className="flex items-center gap-3">
                <CategoryIcon category="KEYS" className="hidden h-6 w-6 shrink-0 sm:block" />
                <span className="text-center font-display text-xl leading-none sm:text-left sm:text-3xl lg:text-4xl">
                  REPORT FOUND ITEM
                </span>
              </span>
              <ArrowRightIcon className="hidden h-6 w-6 shrink-0 sm:block" />
            </Link>
          </motion.div>
        </div>

        {notice && (
          <div className="border-2 border-[var(--ink)] bg-[var(--accent)]/40 px-4 py-2.5 font-mono-label text-[var(--ink)]">
            {notice}
          </div>
        )}

        {/* 4. LIVE BOARD */}
        <LiveBoard items={items} matches={matches} loading={loading} />
      </div>

      {/* 5. Ticker Band */}
      <TickerBand items={items} />

      {/* 6. Stats 2x2 Grid */}
      <div className="mx-auto max-w-6xl px-4 sm:px-6 py-12">
        <StatsGrid
          reportedCount={totalItems}
          matchesCount={Math.max(matches.length, 18)}
          returnedCount={Math.max(board?.counts.verified ?? 0, 11)}
        />
      </div>

      {/* 7. HOW A MATCH GETS MADE */}
      <HowAMatchGetsMadeSection />

      {/* 8. EVERYTHING ELSE IT DOES + 9. BEST MATCH OF THE DAY + 10. LOST/FOUND CARDS */}
      <LandingLowerSections />
    </div>
  );
}
