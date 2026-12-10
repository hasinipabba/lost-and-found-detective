"use client";

import React, { useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useInView, useReducedMotion } from "framer-motion";
import { ArrowRightIcon, CategoryIcon, CheckIcon, PulseIcon, SearchIcon } from "./Icons";
import { AnimatedBar, CountUpNumber, SectionReveal } from "./MotionPrimitives";

const STEP_1_CANDIDATES = [
  { id: "F-07", label: "BLACK WALLET · LIBRARY", inside: true },
  { id: "F-01", label: "NAVY FLASK · LIBRARY", inside: true },
  { id: "F-04", label: "APPLE CHARGER · MAIN BLOCK", inside: true },
  { id: "F-02", label: "SONY EARBUDS · MAIN BLOCK", inside: true },
  { id: "F-08", label: "BLACK PHONE · PARKING", inside: true },
  { id: "F-03", label: "GREEN BAG · SPORTS GROUND", inside: false },
  { id: "F-05", label: "HONDA KEYS · PARKING", inside: false },
  { id: "F-06", label: "ID BADGE · HOSTEL GATE", inside: false },
  { id: "F-09", label: "VISITOR ID · CANTEEN", inside: false },
  { id: "F-10", label: "BLACK BOTTLE · MAIN BLOCK", inside: false },
  { id: "F-11", label: "LOCKER KEY · SPORTS GROUND", inside: false },
  { id: "F-12", label: "JBL BUDS · HOSTEL GATE", inside: false },
];

const STEP_2_ATTRIBUTES = [
  { label: "Category", sub: "WALLET · BIFOLD", val: 100 },
  { label: "Color", sub: "MATTE BLACK LEATHER", val: 90 },
  { label: "Brand", sub: "TOMMY HILFIGER", val: 75 },
  { label: "Shape", sub: "SLIM TWO-FOLD", val: 80 },
  { label: "Condition", sub: "LIGHT CORNER WEAR", val: 70 },
  { label: "Marks", sub: "SILVER COIN ZIPPER", val: 60 },
  { label: "Confidence", sub: "VISION EXTRACTION", val: 85 },
];

const STEP_3_WEIGHTS = [
  { label: "TEXT", weight: "40%", pts: 31.2, pct: 78 },
  { label: "CATEGORY", weight: "25%", pts: 25.0, pct: 100 },
  { label: "LOCATION", weight: "20%", pts: 20.0, pct: 100 },
  { label: "TIME", weight: "15%", pts: 12.0, pct: 80 },
];

const STEP_4_RANKED = [
  { rank: 1, label: "BLACK BIFOLD WALLET #F-07", score: 88, verified: true },
  { rank: 2, label: "TAN SLIM CARDHOLDER #F-19", score: 61, verified: false },
  { rank: 3, label: "BLACK NYLON POUCH #F-22", score: 44, verified: false },
];

const HOW_STEPS = [
  {
    num: 1,
    title: "FILTER TO THE RIGHT PLACE AND TIME",
    body: "Everything outside the radius and time window is set aside. 5 items are left to compete.",
  },
  {
    num: 2,
    title: "TURN PHOTOS INTO DETAILS",
    body: "Vision Agent extracts structured traits, scrubs personal IDs, and seals hidden clues away from public listings.",
  },
  {
    num: 3,
    title: "WEIGHT THE EVIDENCE",
    body: "Every candidate is scored transparently across text, category, proximity, and recovery window—no black-box guesses.",
  },
  {
    num: 4,
    title: "RANK, VERIFY, RETURN",
    body: "The top lead faces a 3-question owner-only quiz. Pass 2 of 3 without triggering FraudGuard and receive a 6-character pickup code.",
  },
];

function StepObserverBlock({
  step,
  activeStep,
  onEnter,
}: {
  step: (typeof HOW_STEPS)[number];
  activeStep: number;
  onEnter: (n: number) => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { margin: "-35% 0px -35% 0px" });

  React.useEffect(() => {
    if (inView) onEnter(step.num);
  }, [inView, step.num, onEnter]);

  const isActive = activeStep === step.num;

  return (
    <div ref={ref}>
      <button
        type="button"
        onClick={() => onEnter(step.num)}
        aria-pressed={isActive}
        className={`w-full text-left cursor-pointer border-l-[4px] border-[var(--ink)] pl-5 py-3 transition-colors ${
          isActive ? "bg-[var(--accent)]/15" : "hover:bg-[var(--ink)]/5"
        }`}
      >
        <div className="flex items-center gap-3 mb-2">
          <span className="inline-flex h-8 w-8 items-center justify-center border-2 border-[var(--ink)] bg-[var(--accent)] font-display text-2xl leading-none text-[var(--ink)]">
            {step.num}
          </span>
          <span className="font-mono-label text-[var(--ink)]/70">
            STEP {step.num} OF 4
          </span>
        </div>
        <h3 className="font-display text-3xl sm:text-4xl leading-[0.92] text-[var(--ink)]">
          {step.title}
        </h3>
        <p className="mt-2 text-sm sm:text-base text-[var(--ink)]/85 leading-relaxed">
          {step.body}
        </p>
      </button>
    </div>
  );
}

/**
 * Sticky interactive 4-step walkthrough ("HOW A MATCH GETS MADE").
 */
export function HowAMatchGetsMadeSection() {
  const [activeStep, setActiveStep] = useState(1);
  const prefersReduced = useReducedMotion();

  return (
    <section className="mx-auto max-w-6xl px-4 sm:px-6 py-12 space-y-8 border-t-[3px] border-[var(--ink)]">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b-[3px] border-[var(--ink)] pb-6">
        <h2 className="font-display hero-shadow text-5xl sm:text-7xl leading-[0.88] text-[var(--ink)]">
          <span className="block">HOW A</span>
          <span className="block">MATCH GETS</span>
          <span className="block">MADE</span>
        </h2>
        <Link
          href="/how-matching-works"
          className="font-mono-label font-semibold text-[var(--ink)] hover:underline shrink-0"
        >
          FULL METHOD →
        </Link>
      </div>

      <p className="text-base sm:text-lg font-medium text-[var(--ink)]/90">
        A real campus report, scrolled one step at a time: a black wallet lost near the Library.
      </p>

      {/* Mobile quick step buttons */}
      <div className="flex lg:hidden border-2 border-[var(--ink)] w-fit">
        {[1, 2, 3, 4].map((n) => (
          <button
            key={n}
            type="button"
            onClick={() => setActiveStep(n)}
            className={`border-r-2 last:border-r-0 border-[var(--ink)] px-3.5 py-1.5 font-mono-label font-semibold ${
              activeStep === n
                ? "bg-[var(--accent)] text-[var(--ink)]"
                : "bg-[var(--paper)] text-[var(--ink)]"
            }`}
          >
            STEP {n}
          </button>
        ))}
      </div>

      <div className="grid gap-8 lg:grid-cols-12 items-start">
        {/* Left: 4 narrative steps */}
        <div className="lg:col-span-5 space-y-8">
          {HOW_STEPS.map((st) => (
            <StepObserverBlock
              key={st.num}
              step={st}
              activeStep={activeStep}
              onEnter={setActiveStep}
            />
          ))}
        </div>

        {/* Right: Sticky Inspector Panel cross-fading in 250ms */}
        <div className="lg:col-span-7 lg:sticky lg:top-32">
          <div className="border-2 border-[var(--ink)] bg-[var(--paper)] hard-shadow">
            <div className="flex items-center justify-between bg-[var(--ink)] text-[var(--paper)] px-4 py-3 border-b-2 border-[var(--ink)]">
              <span className="font-mono-label">
                BLACK WALLET · LIBRARY
              </span>
              <span className="font-mono-label font-semibold text-[var(--accent)]">
                STEP {activeStep}/4
              </span>
            </div>

            <div className="p-5 min-h-[340px]">
              <AnimatePresence mode="wait">
                {activeStep === 1 && (
                  <motion.div
                    key="panel-1"
                    initial={prefersReduced ? false : { opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={prefersReduced ? undefined : { opacity: 0 }}
                    transition={{ duration: prefersReduced ? 0 : 0.25 }}
                    className="space-y-4"
                  >
                    <div className="border-2 border-dashed border-[var(--ink)] px-3 py-2 font-mono-label text-[var(--ink)] flex items-center justify-between">
                      <span>RADIUS: 2 KM · WINDOW: 24H</span>
                      <span>5 OF 12 REMAIN</span>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                      {STEP_1_CANDIDATES.map((chip) => (
                        <motion.div
                          key={chip.id}
                          initial={false}
                          animate={
                            prefersReduced
                              ? { opacity: chip.inside ? 1 : 0.3 }
                              : {
                                  opacity: chip.inside ? 1 : 0.3,
                                  x: chip.inside ? 0 : 8,
                                }
                          }
                          transition={{ duration: 0.35 }}
                          className={`border-2 border-[var(--ink)] px-2.5 py-2 font-mono-label text-[10px] ${
                            chip.inside
                              ? "bg-[var(--accent)]/35 font-semibold"
                              : "bg-[var(--paper)] line-through"
                          }`}
                        >
                          {chip.label}
                        </motion.div>
                      ))}
                    </div>
                  </motion.div>
                )}

                {activeStep === 2 && (
                  <motion.div
                    key="panel-2"
                    initial={prefersReduced ? false : { opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={prefersReduced ? undefined : { opacity: 0 }}
                    transition={{ duration: prefersReduced ? 0 : 0.25 }}
                    className="space-y-3"
                  >
                    <div className="font-mono-label font-semibold text-[var(--ink)] border-b-2 border-[var(--ink)] pb-2">
                      FOUND WALLET #F-07
                    </div>
                    <div className="space-y-2">
                      {STEP_2_ATTRIBUTES.map((attr, idx) => (
                        <div key={attr.label} className="grid grid-cols-12 items-center gap-2">
                          <div className="col-span-5">
                            <div className="text-xs font-bold text-[var(--ink)]">
                              {attr.label}
                            </div>
                            <div className="font-mono text-[10px] text-[var(--ink)]/65">
                              {attr.sub}
                            </div>
                          </div>
                          <div className="col-span-5">
                            <AnimatedBar percent={attr.val} index={idx} heightClass="h-2.5" />
                          </div>
                          <div className="col-span-2 text-right font-mono text-xs font-bold tabular-nums">
                            {attr.val}
                          </div>
                        </div>
                      ))}
                    </div>
                  </motion.div>
                )}

                {activeStep === 3 && (
                  <motion.div
                    key="panel-3"
                    initial={prefersReduced ? false : { opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={prefersReduced ? undefined : { opacity: 0 }}
                    transition={{ duration: prefersReduced ? 0 : 0.25 }}
                    className="space-y-4"
                  >
                    <div className="space-y-3">
                      {STEP_3_WEIGHTS.map((w, idx) => (
                        <div key={w.label} className="grid grid-cols-12 items-center gap-2">
                          <div className="col-span-4 font-mono-label text-[var(--ink)]">
                            {w.label} × {w.weight}
                          </div>
                          <div className="col-span-5">
                            <AnimatedBar percent={w.pct} index={idx} heightClass="h-3" />
                          </div>
                          <div className="col-span-3 text-right font-mono text-sm font-bold tabular-nums">
                            +<CountUpNumber value={w.pts} decimals={1} />
                          </div>
                        </div>
                      ))}
                    </div>

                    <div className="border-2 border-[var(--ink)] bg-[var(--accent)] px-5 py-4 flex items-center justify-between">
                      <span className="font-display text-3xl text-[var(--ink)]">
                        MATCH SCORE
                      </span>
                      <span className="font-display text-5xl leading-none text-[var(--ink)]">
                        <CountUpNumber value={88} />
                      </span>
                    </div>
                  </motion.div>
                )}

                {activeStep === 4 && (
                  <motion.div
                    key="panel-4"
                    initial={prefersReduced ? false : { opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={prefersReduced ? undefined : { opacity: 0 }}
                    transition={{ duration: prefersReduced ? 0 : 0.25 }}
                    className="space-y-4"
                  >
                    <div className="border-2 border-[var(--ink)] divide-y-2 divide-[var(--ink)]">
                      {STEP_4_RANKED.map((row) => (
                        <div
                          key={row.rank}
                          className={`px-3.5 py-3 flex items-center justify-between gap-2 ${
                            row.verified ? "bg-[var(--accent)]/25" : "bg-[var(--paper)]"
                          }`}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span className="inline-flex h-7 w-7 items-center justify-center border-2 border-[var(--ink)] bg-[var(--paper)] font-display text-xl leading-none">
                              {row.rank}
                            </span>
                            <span className="font-display text-xl sm:text-2xl leading-none truncate">
                              {row.label}
                            </span>
                            {row.verified && (
                              <span className="inline-flex items-center gap-1 border border-[var(--ink)] bg-[var(--green)] px-2 py-0.5 font-mono-label font-semibold text-[var(--ink)]">
                                <CheckIcon className="w-3 h-3" />
                                VERIFIED
                              </span>
                            )}
                          </div>
                          <span className="font-display text-3xl leading-none tabular-nums">
                            {row.score}
                          </span>
                        </div>
                      ))}
                    </div>

                    <div className="border-2 border-[var(--ink)] bg-[var(--green)] px-4 py-3 flex items-center justify-between">
                      <span className="font-mono-label font-semibold text-[var(--ink)]">
                        OWNER CLEARED · HANDOVER READY
                      </span>
                      <span className="border-2 border-[var(--ink)] bg-[var(--paper)] px-3 py-1 font-mono text-sm font-bold tracking-widest text-[var(--ink)]">
                        PICKUP CODE A7K2QX
                      </span>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

const FEATURE_CARDS = [
  {
    title: "JUST TYPE IT",
    desc: "Drop a plain sentence or photo. Vision Agent extracts traits and strips phone numbers or IDs automatically.",
    cta: "TRY A SENTENCE →",
    href: "/report",
    icon: "WALLETS",
  },
  {
    title: "COMPARE SIDE BY SIDE",
    desc: "Inspect lost reports next to found items with explicit reasons and honest doubts spelled out.",
    cta: "OPEN MATCHES →",
    href: "/matches",
    icon: "PHONES",
  },
  {
    title: "OWNER-ONLY QUIZ",
    desc: "Three private-clue questions block guessers while accepting honest paraphrases from the true owner.",
    cta: "TRY VERIFICATION →",
    href: "/matches",
    icon: "KEYS",
  },
  {
    title: "PICKUP CODES",
    desc: "Verified students & owners get a 6-character Campus Help Desk pickup code—zero phone numbers shared.",
    cta: "RUN WALLET DEMO →",
    href: "/matches",
    icon: "OTHER",
  },
  {
    title: "PRIVACY BLUR",
    desc: "Student ID cards and badges blur automatically in public grids, and private clues never leave Verifier.",
    cta: "VIEW FOUND BOARD →",
    href: "/found",
    icon: "ID CARDS",
  },
  {
    title: "HOTSPOT MAP",
    desc: "See where and when items go missing across Library, Canteen, Main Block, Parking, Sports Ground & Hostel Gate.",
    cta: "OPEN HOTSPOT MAP →",
    href: "/insights",
    icon: "BAGS",
  },
];

/**
 * "EVERYTHING ELSE IT DOES" stacked 6 cards + "BEST MATCH OF THE DAY" + Lost/Found big cards.
 */
export function LandingLowerSections() {
  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 pb-8 space-y-14">
      {/* 8. EVERYTHING ELSE IT DOES */}
      <SectionReveal className="space-y-6 border-t-[3px] border-[var(--ink)] pt-12">
        <div className="border-b-2 border-[var(--ink)] pb-4 flex items-end justify-between">
          <h2 className="font-display hero-shadow text-5xl sm:text-6xl leading-[0.9] text-[var(--ink)]">
            EVERYTHING ELSE IT DOES
          </h2>
          <PulseIcon className="w-6 h-6 text-[var(--ink)]" />
        </div>

        <div className="grid gap-5 md:grid-cols-2">
          {FEATURE_CARDS.map((card) => (
            <article
              key={card.title}
              className="border-2 border-[var(--ink)] bg-[var(--paper)] flex flex-col justify-between hard-shadow"
            >
              <div className="p-5 space-y-3">
                <div className="inline-flex border-2 border-[var(--accent)] bg-[var(--paper)] p-2">
                  <CategoryIcon category={card.icon} className="w-5 h-5 text-[var(--ink)]" />
                </div>
                <h3 className="font-display text-3xl leading-none text-[var(--ink)]">
                  {card.title}
                </h3>
                <p className="text-sm text-[var(--ink)]/85 leading-relaxed line-clamp-2">
                  {card.desc}
                </p>
              </div>
              <div className="border-t-2 border-[var(--ink)] px-5 py-3 flex items-center justify-between bg-[var(--paper)]">
                <Link
                  href={card.href}
                  className="font-mono-label font-semibold text-[var(--ink)] hover:underline"
                >
                  {card.cta}
                </Link>
              </div>
            </article>
          ))}
        </div>
      </SectionReveal>

      {/* 9. BEST MATCH OF THE DAY */}
      <SectionReveal className="border-2 border-[var(--ink)] bg-[var(--paper)] hard-shadow">
        <div className="bg-[var(--ink)] text-[var(--paper)] px-5 py-3 border-b-2 border-[var(--ink)] font-mono-label">
          BEST MATCH OF THE DAY
        </div>
        <div className="p-6 sm:p-8 space-y-6">
          <div className="grid grid-cols-2 gap-4 max-w-md">
            <div className="border-2 border-[var(--ink)] bg-[var(--ink)] text-[var(--paper)] p-4">
              <div className="font-mono-label text-[var(--paper)]/80">MATCH</div>
              <div className="font-display text-6xl leading-none mt-1">
                <CountUpNumber value={88} />
              </div>
            </div>
            <div className="border-2 border-[var(--ink)] bg-[var(--accent)] text-[var(--ink)] p-4">
              <div className="font-mono-label">CONFIDENCE</div>
              <div className="font-display text-6xl leading-none mt-1">
                <CountUpNumber value={74} />
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <h3 className="font-display text-3xl sm:text-4xl leading-none text-[var(--ink)]">
              BLACK TOMMY HILFIGER BIFOLD WALLET · LIBRARY
            </h3>
            <div className="font-mono-label text-[var(--ink)]/75">
              CATEGORY: WALLET · SAME ZONE · GAP: 3 HOURS · PICKUP: CAMPUS HELP DESK
            </div>
          </div>

          <div className="border-l-[3px] border-[var(--ink)] pl-4 space-y-1">
            <div className="font-mono-label font-semibold text-[var(--ink)]">
              HOW IT WAS MATCHED
            </div>
            <p className="text-sm text-[var(--ink)]/85 max-w-2xl leading-relaxed">
              Both reports matched on wallet category, matte black leather texture, brand imprint, and the Library reading hall within a 3-hour recovery window.
            </p>
          </div>

          <div className="border-t-2 border-[var(--ink)] pt-4">
            <Link
              href="/how-matching-works"
              className="font-mono-label font-semibold text-[var(--ink)] hover:underline"
            >
              SEE WHY IT SCORES 88 →
            </Link>
          </div>
        </div>
      </SectionReveal>

      {/* 10. TWO BIG CATEGORY CARDS: LOST ITEMS / FOUND ITEMS */}
      <SectionReveal className="grid gap-6 md:grid-cols-2">
        {[
          {
            title: "LOST ITEMS",
            href: "/lost",
            bg: "bg-[var(--accent)]",
            cats: "ID CARDS · WALLETS · PHONES · EARBUDS · KEYS · BAGS",
          },
          {
            title: "FOUND ITEMS",
            href: "/found",
            bg: "bg-[var(--paper)]",
            cats: "ID CARDS · WALLETS · PHONES · CHARGERS · KEYS · BAGS",
          },
        ].map((box) => (
          <Link
            key={box.title}
            href={box.href}
            className={`hard-press border-2 border-[var(--ink)] ${box.bg} text-[var(--ink)] flex flex-col justify-between min-h-[220px]`}
          >
            <div className="p-6 space-y-4">
              <div className="flex items-start justify-between gap-3">
                <span className="font-mono-label text-[var(--ink)]/80">
                  {box.cats}
                </span>
                <SearchIcon className="w-6 h-6 shrink-0" />
              </div>
              <div className="font-display text-6xl sm:text-7xl leading-[0.88]">
                {box.title}
              </div>
            </div>
            <div className="border-t-2 border-[var(--ink)] px-6 py-3 flex items-center justify-between font-mono-label font-semibold">
              <span>START SEARCHING →</span>
              <ArrowRightIcon className="w-4 h-4" />
            </div>
          </Link>
        ))}
      </SectionReveal>
    </div>
  );
}
