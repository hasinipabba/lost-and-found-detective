"use client";

import React from "react";
import { CountUpNumber, SectionReveal } from "./MotionPrimitives";

interface StatsGridProps {
  reportedCount: number;
  matchesCount: number;
  returnedCount: number;
}

/**
 * 2x2 grid of ink-bordered cells with Big Shoulders Display numbers counting up over 900ms.
 */
export function StatsGrid({
  reportedCount,
  matchesCount,
  returnedCount,
}: StatsGridProps) {
  const cells = [
    { value: reportedCount, label: "ITEMS REPORTED" },
    { value: matchesCount, label: "MATCHES MADE" },
    { value: returnedCount, label: "RETURNED" },
    { value: 0, label: "PHONE NUMBERS SHARED" },
  ];

  return (
    <SectionReveal>
      <div className="grid grid-cols-2 border-2 border-[var(--ink)] bg-[var(--paper)] hard-shadow">
        {cells.map((cell, idx) => {
          const borderClasses = [
            idx % 2 === 0 ? "border-r-2 border-[var(--ink)]" : "",
            idx < 2 ? "border-b-2 border-[var(--ink)]" : "",
          ].join(" ");

          return (
            <div
              key={cell.label}
              className={`p-6 sm:p-8 flex flex-col justify-between gap-2 ${borderClasses}`}
            >
              <div className="font-display text-6xl sm:text-7xl md:text-8xl leading-none text-[var(--ink)]">
                <CountUpNumber value={cell.value} />
              </div>
              <div className="font-mono-label text-[var(--ink)]/80">
                {cell.label}
              </div>
            </div>
          );
        })}
      </div>
    </SectionReveal>
  );
}
