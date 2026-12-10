"use client";

import React, { useCallback } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";

interface QuestionStepProps {
  stepKey: string | number;
  current: number;
  total: number;
  question: string;
  subtitle?: string;
  onBack?: () => void;
  children: React.ReactNode;
}

/**
 * Shared step-by-step question frame used by both the 7-step "Help Me Find It" quiz
 * and the n/3 owner-only verification quiz.
 * Animates progress bar over 400ms; outgoing step fades up 8px (150ms), incoming enters from 12px below (350ms).
 */
export function QuestionStep({
  stepKey,
  current,
  total,
  question,
  subtitle,
  onBack,
  children,
}: QuestionStepProps) {
  const prefersReduced = useReducedMotion();
  const focusNewQuestion = useCallback((heading: HTMLHeadingElement | null) => {
    if (heading && current > 1) heading.focus();
  }, [current]);
  const pct = Math.max(0, Math.min(100, (current / total) * 100));

  return (
    <div className="space-y-8">
      {/* Progress Bar + Mono Counter n/total */}
      <div className="flex items-center gap-4">
        <div className="flex-1 h-4 border-2 border-[var(--ink)] bg-[var(--paper)] overflow-hidden">
          <motion.div
            className="h-full bg-[var(--accent)] border-r-2 border-[var(--ink)]"
            initial={false}
            animate={{ width: `${pct}%` }}
            transition={
              prefersReduced
                ? { duration: 0 }
                : { duration: 0.4, ease: [0.22, 1, 0.36, 1] }
            }
          />
        </div>
        <span className="font-mono-label font-semibold tabular-nums text-[var(--ink)] shrink-0">
          {current}/{total}
        </span>
      </div>

      {/* Animated Question Stage */}
      <AnimatePresence mode="wait">
        <motion.div
          key={stepKey}
          initial={prefersReduced ? false : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={prefersReduced ? undefined : { opacity: 0, y: -8 }}
          transition={
            prefersReduced
              ? { duration: 0 }
              : { duration: 0.28, ease: [0.22, 1, 0.36, 1] }
          }
          className="space-y-6"
        >
          <div className="space-y-2">
            <h2 tabIndex={-1} ref={focusNewQuestion} className="font-display text-4xl sm:text-6xl leading-[0.9] text-[var(--ink)]">
              {question}
            </h2>
            {subtitle && (
              <p className="text-sm sm:text-base text-[var(--ink)]/80 font-medium">
                {subtitle}
              </p>
            )}
          </div>

          <div>{children}</div>
        </motion.div>
      </AnimatePresence>

      {onBack && (
        <div className="pt-2">
          <button
            type="button"
            onClick={onBack}
            className="font-mono-label font-semibold text-[var(--ink)] hover:underline"
          >
            ← BACK
          </button>
        </div>
      )}
    </div>
  );
}
