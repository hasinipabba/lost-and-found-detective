"use client";

import React from "react";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowRightIcon } from "@/components/Icons";

interface QuizOptionRowProps {
  label: string;
  onClick: () => void;
  index: number;
  selected?: boolean;
  flashing?: boolean;
}

/**
 * Full-width animated choice row used across quiz steps.
 */
export function QuizOptionRow({
  label,
  onClick,
  index,
  selected = false,
  flashing = false,
}: QuizOptionRowProps) {
  const prefersReduced = useReducedMotion();

  return (
    <motion.button
      type="button"
      onClick={onClick}
      initial={prefersReduced ? false : { opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={
        prefersReduced ? { duration: 0 } : { duration: 0.25, delay: index * 0.05 }
      }
      className={`w-full flex items-center justify-between border-2 border-[var(--ink)] px-5 py-3.5 text-left transition-colors ${
        flashing || selected
          ? "bg-[var(--accent)] text-[var(--ink)]"
          : "bg-[var(--paper)] text-[var(--ink)] hover:bg-[var(--accent)]/30"
      }`}
    >
      <span className="font-display text-2xl sm:text-3xl leading-none">
        {label}
      </span>
      <ArrowRightIcon className="w-5 h-5 shrink-0" />
    </motion.button>
  );
}

interface PillSelectorProps {
  options: string[];
  isSelected: (option: string) => boolean;
  onSelect: (option: string) => void;
  variant?: "ink" | "accent";
}

/**
 * Reusable chip selector group to avoid repeating button list markup.
 */
export function PillSelector({
  options,
  isSelected,
  onSelect,
  variant = "ink",
}: PillSelectorProps) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {options.map((opt) => {
        const active = isSelected(opt);
        const activeCls =
          variant === "accent"
            ? "bg-[var(--accent)] text-[var(--ink)] font-semibold"
            : "bg-[var(--ink)] text-[var(--paper)]";
        return (
          <button
            key={opt}
            type="button"
            onClick={() => onSelect(opt)}
            aria-pressed={active}
            className={`border border-[var(--ink)] px-2.5 py-1 font-mono-label text-[11px] transition-colors ${
              active ? activeCls : "bg-[var(--paper)] text-[var(--ink)] hover:bg-[var(--accent)]/30"
            }`}
          >
            {opt}
          </button>
        );
      })}
    </div>
  );
}
