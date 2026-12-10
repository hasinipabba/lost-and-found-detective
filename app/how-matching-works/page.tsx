"use client";

import React, { useMemo, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { CategoryIcon } from "@/components/Icons";
import { AnimatedBar, SectionReveal, TickingNumber } from "@/components/MotionPrimitives";

const DEMO_SLIDER_ITEMS = [
  {
    id: "F-07",
    title: "BLACK TOMMY BIFOLD WALLET",
    place: "LIBRARY",
    textBase: 36,
    catPts: 25,
    idealHours: 3,
    idealKm: 0.2,
  },
  {
    id: "F-19",
    title: "TAN FOSSIL SLIM CARDHOLDER",
    place: "PARKING",
    textBase: 28,
    catPts: 25,
    idealHours: 14,
    idealKm: 1.4,
  },
  {
    id: "F-22",
    title: "MATTE BLACK ZIPPER POUCH",
    place: "CANTEEN",
    textBase: 24,
    catPts: 25,
    idealHours: 22,
    idealKm: 0.8,
  },
  {
    id: "F-01",
    title: "NAVY HYDRO FLASK BOTTLE",
    place: "LIBRARY",
    textBase: 14,
    catPts: 0, // category mismatch baseline
    idealHours: 3,
    idealKm: 0.1,
  },
  {
    id: "F-08",
    title: "BLACK SAMSUNG GALAXY PHONE",
    place: "HOSTEL GATE",
    textBase: 18,
    catPts: 0,
    idealHours: 40,
    idealKm: 4.5,
  },
];

const WEIGHT_CARDS = [
  {
    title: "ID CARD",
    icon: "ID CARDS",
    rows: [
      { label: "Text", pct: 25 },
      { label: "Category", pct: 35 },
      { label: "Location", pct: 20 },
      { label: "Time", pct: 20 },
    ],
  },
  {
    title: "WALLET",
    icon: "WALLETS",
    rows: [
      { label: "Text", pct: 35 },
      { label: "Category", pct: 25 },
      { label: "Location", pct: 20 },
      { label: "Time", pct: 20 },
    ],
  },
  {
    title: "PHONE",
    icon: "PHONES",
    rows: [
      { label: "Text", pct: 35 },
      { label: "Category", pct: 25 },
      { label: "Location", pct: 20 },
      { label: "Time", pct: 20 },
    ],
  },
  {
    title: "KEYS",
    icon: "KEYS",
    rows: [
      { label: "Text", pct: 30 },
      { label: "Category", pct: 25 },
      { label: "Location", pct: 25 },
      { label: "Time", pct: 20 },
    ],
  },
];

const METHOD_STEPS = [
  {
    num: 1,
    title: "FILTER BY RADIUS & TIME WINDOW",
    body: "Open found items outside the plausible time gap or far across town drop down first so obvious mismatches never crowd the top.",
  },
  {
    num: 2,
    title: "SCORE PUBLIC TRAITS SEPARATELY",
    body: "Vision Agent extracts colour, brand, and public form while keeping hidden owner clues sealed away from the public matcher.",
  },
  {
    num: 3,
    title: "WEIGHT BY CATEGORY PROFILE",
    body: "Text, category, location, and time combine into a 0–100 total—and every single point is visible in the match breakdown.",
  },
  {
    num: 4,
    title: "ENFORCE HARD BASELINES",
    body: "If the category disagrees, the score drops to zero. High colour overlap alone can never push a phone into a wallet slot.",
  },
  {
    num: 5,
    title: "CONFIRM WITH OWNER-ONLY QUIZ",
    body: "Scores only rank leads. Claiming requires passing 2 of 3 private-clue questions without triggering FraudGuard.",
  },
];

export default function HowMatchingWorksPage() {
  const prefersReduced = useReducedMotion();
  const [hours, setHours] = useState(4);
  const [distanceKm, setDistanceKm] = useState(1.0);

  const ranked = useMemo(() => {
    return DEMO_SLIDER_ITEMS.map((item) => {
      if (item.catPts === 0) {
        return { ...item, score: 0, note: "Category mismatch baseline -> 0" };
      }
      const hourDiff = Math.abs(hours - item.idealHours);
      const timePts = Math.max(0, Math.round(15 * Math.max(0, 1 - hourDiff / 48)));
      const kmDiff = Math.abs(distanceKm - item.idealKm);
      const locPts = Math.max(0, Math.round(20 * Math.max(0, 1 - kmDiff / 6)));
      const total = Math.min(100, item.textBase + item.catPts + locPts + timePts);
      return {
        ...item,
        score: total,
        note: `Loc +${locPts} · Time +${timePts} · Text +${item.textBase}`,
      };
    }).sort((a, b) => b.score - a.score);
  }, [hours, distanceKm]);

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 py-10 space-y-14">
      {/* Page Title */}
      <div className="border-b-[3px] border-[var(--ink)] pb-6 space-y-3">
        <div className="font-mono-label text-[var(--ink)]/75">
          SCORING ARCHITECTURE
        </div>
        <h1 className="font-display hero-shadow text-5xl sm:text-7xl lg:text-8xl leading-[0.88] text-[var(--ink)]">
          GOOD FOR A WALLET, IN NUMBERS.
        </h1>
        <p className="max-w-2xl text-base sm:text-lg font-medium text-[var(--ink)]/85">
          Detective turns a fuzzy description into a ranking you can check. Here is
          exactly what happens between you moving the slider and the list updating.
        </p>
      </div>

      {/* Interactive Sliders + Live Ranked List */}
      <section className="border-2 border-[var(--ink)] bg-[var(--paper)] hard-shadow">
        <div className="bg-[var(--ink)] text-[var(--paper)] px-5 py-3 border-b-2 border-[var(--ink)] font-mono-label">
          LIVE WEIGHT SIMULATOR · DRAG TO RE-RANK
        </div>

        <div className="grid md:grid-cols-2 gap-6 p-5 sm:p-6 border-b-2 border-[var(--ink)]">
          <div className="space-y-2">
            <div className="flex items-center justify-between font-mono-label font-semibold">
              <label htmlFor="hours-slider">
                HOURS BETWEEN LOSS AND FOUND: 0–72
              </label>
              <span className="bg-[var(--accent)] border border-[var(--ink)] px-2 py-0.5 tabular-nums">
                {hours}H
              </span>
            </div>
            <input
              id="hours-slider"
              type="range"
              min={0}
              max={72}
              step={1}
              value={hours}
              onChange={(e) => setHours(Number(e.target.value))}
              className="w-full accent-[var(--ink)] cursor-pointer"
            />
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between font-mono-label font-semibold">
              <label htmlFor="distance-slider">
                DISTANCE APART: 0–10 KM
              </label>
              <span className="bg-[var(--accent)] border border-[var(--ink)] px-2 py-0.5 tabular-nums">
                {distanceKm.toFixed(1)} KM
              </span>
            </div>
            <input
              id="distance-slider"
              type="range"
              min={0}
              max={10}
              step={0.5}
              value={distanceKm}
              onChange={(e) => setDistanceKm(Number(e.target.value))}
              className="w-full accent-[var(--ink)] cursor-pointer"
            />
          </div>
        </div>

        <div className="divide-y-2 divide-[var(--ink)]">
          {ranked.map((item, idx) => (
            <motion.div
              key={item.id}
              layout={!prefersReduced}
              transition={
                prefersReduced
                  ? { duration: 0 }
                  : { duration: 0.4, ease: [0.22, 1, 0.36, 1] }
              }
              className={`grid grid-cols-12 items-center gap-3 px-4 sm:px-5 py-3.5 ${
                idx === 0 ? "bg-[var(--accent)]/25" : "bg-[var(--paper)]"
              }`}
            >
              <div className="col-span-2 sm:col-span-1">
                <span className="inline-flex h-8 w-8 items-center justify-center border-2 border-[var(--ink)] bg-[var(--paper)] font-display text-2xl leading-none">
                  {idx + 1}
                </span>
              </div>
              <div className="col-span-10 sm:col-span-5 min-w-0">
                <div className="font-display text-2xl leading-none truncate">
                  {item.title}
                </div>
                <div className="font-mono-label text-[11px] text-[var(--ink)]/70 mt-1">
                  {item.place} · {item.note}
                </div>
              </div>
              <div className="col-span-12 sm:col-span-6 flex items-center gap-3">
                <div className="flex-1 h-3.5 border-2 border-[var(--ink)] bg-[var(--paper)] overflow-hidden">
                  <motion.div
                    className="h-full bg-[var(--ink)]"
                    initial={false}
                    animate={{ width: `${item.score}%` }}
                    transition={
                      prefersReduced
                        ? { duration: 0 }
                        : { duration: 0.5, ease: [0.22, 1, 0.36, 1] }
                    }
                  />
                </div>
                <div className="w-12 text-right font-display text-3xl leading-none">
                  <TickingNumber value={item.score} />
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Weight Cards for ID CARD, WALLET, PHONE, KEYS */}
      <SectionReveal className="space-y-5">
        <h2 className="font-display text-4xl sm:text-5xl leading-none text-[var(--ink)]">
          CATEGORY WEIGHT PROFILES
        </h2>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {WEIGHT_CARDS.map((card) => (
            <article
              key={card.title}
              className="border-2 border-[var(--ink)] bg-[var(--paper)] flex flex-col justify-between hard-shadow"
            >
              <div className="p-4 space-y-4">
                <div className="flex items-center justify-between border-b-2 border-[var(--ink)] pb-2.5">
                  <h3 className="font-display text-3xl leading-none">
                    {card.title}
                  </h3>
                  <CategoryIcon category={card.icon} className="w-5 h-5" />
                </div>

                <div className="space-y-2.5">
                  {card.rows.map((row, idx) => (
                    <div key={row.label} className="space-y-1">
                      <div className="flex justify-between font-mono-label text-[11px]">
                        <span>{row.label}</span>
                        <span className="tabular-nums font-semibold">
                          {row.pct}%
                        </span>
                      </div>
                      <AnimatedBar percent={row.pct} index={idx} heightClass="h-2.5" />
                    </div>
                  ))}
                </div>
              </div>

              <div className="border-t-2 border-[var(--ink)] bg-[var(--accent)] px-4 py-2 font-mono-label text-[11px] font-semibold text-[var(--ink)]">
                BASELINE: CATEGORY MUST MATCH
              </div>
            </article>
          ))}
        </div>
      </SectionReveal>

      {/* Numbered List 1-5 */}
      <SectionReveal className="space-y-5 border-t-[3px] border-[var(--ink)] pt-10">
        <h2 className="font-display text-4xl sm:text-5xl leading-none text-[var(--ink)]">
          FIVE STEPS FROM REPORT TO HANDOVER
        </h2>
        <div className="border-2 border-[var(--ink)] divide-y-2 divide-[var(--ink)] bg-[var(--paper)] hard-shadow">
          {METHOD_STEPS.map((st) => (
            <div key={st.num} className="p-5 flex items-start gap-4">
              <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center border-2 border-[var(--ink)] bg-[var(--accent)] font-display text-2xl leading-none text-[var(--ink)]">
                {st.num}
              </span>
              <div className="space-y-1">
                <h3 className="font-display text-2xl sm:text-3xl leading-none">
                  {st.title}
                </h3>
                <p className="text-sm text-[var(--ink)]/85 leading-relaxed">
                  {st.body}
                </p>
              </div>
            </div>
          ))}
        </div>
      </SectionReveal>
    </div>
  );
}
