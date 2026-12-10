"use client";

import React, { useEffect, useRef, useState } from "react";
import { motion, useInView, useReducedMotion } from "framer-motion";

/**
 * Counts up from 0 to `value` in 900ms (easeOutCubic) once when scrolled into view.
 * Instant when prefers-reduced-motion is enabled.
 */
export function CountUpNumber({
  value,
  decimals = 0,
  prefix = "",
  suffix = "",
  className = "",
}: {
  value: number;
  decimals?: number;
  prefix?: string;
  suffix?: string;
  className?: string;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, margin: "-20px" });
  const prefersReduced = useReducedMotion();
  const [display, setDisplay] = useState<number>(value);

  useEffect(() => {
    if (prefersReduced || !inView) return;

    const startVal = 0;
    const duration = 900;
    const startTime = performance.now();
    let rafId = 0;

    function tick(now: number) {
      const elapsed = now - startTime;
      const t = Math.min(1, elapsed / duration);
      // easeOutCubic
      const eased = 1 - Math.pow(1 - t, 3);
      setDisplay(startVal + (value - startVal) * eased);
      if (t < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        setDisplay(value);
      }
    }

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [inView, value, prefersReduced]);

  const effective = prefersReduced ? value : display;
  const formatted =
    decimals > 0 ? effective.toFixed(decimals) : Math.round(effective).toString();

  return (
    <span ref={ref} className={`tabular-nums ${className}`}>
      {prefix}
      {formatted}
      {suffix}
    </span>
  );
}

/**
 * Animated number that smoothly ticks from previous value to new value (for live board / sliders).
 */
export function TickingNumber({
  value,
  decimals = 0,
  className = "",
}: {
  value: number;
  decimals?: number;
  className?: string;
}) {
  const prefersReduced = useReducedMotion();
  const prevRef = useRef(value);
  const [display, setDisplay] = useState(value);

  useEffect(() => {
    if (prefersReduced) {
      prevRef.current = value;
      return;
    }
    const from = prevRef.current;
    const to = value;
    if (from === to) return;

    const duration = 500;
    const startTime = performance.now();
    let raf = 0;

    function step(now: number) {
      const t = Math.min(1, (now - startTime) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      setDisplay(from + (to - from) * eased);
      if (t < 1) {
        raf = requestAnimationFrame(step);
      } else {
        prevRef.current = to;
        setDisplay(to);
      }
    }

    raf = requestAnimationFrame(step);
    return () => {
      cancelAnimationFrame(raf);
      prevRef.current = to;
    };
  }, [value, prefersReduced]);

  const effective = prefersReduced ? value : display;
  return (
    <span className={`tabular-nums ${className}`}>
      {decimals > 0 ? effective.toFixed(decimals) : Math.round(effective)}
    </span>
  );
}

/**
 * Ink-filled horizontal bar growing from 0 to target percentage in 600ms, staggered 60ms per row.
 */
export function AnimatedBar({
  percent,
  index = 0,
  heightClass = "h-3",
  fillColor = "var(--ink)",
}: {
  percent: number;
  index?: number;
  heightClass?: string;
  fillColor?: string;
}) {
  const prefersReduced = useReducedMotion();
  const clamped = Math.max(0, Math.min(100, percent));

  return (
    <div
      className={`w-full border-2 border-[var(--ink)] bg-[var(--paper)] overflow-hidden ${heightClass}`}
    >
      <motion.div
        className="h-full"
        style={{ backgroundColor: fillColor }}
        initial={prefersReduced ? { width: `${clamped}%` } : { width: "0%" }}
        whileInView={{ width: `${clamped}%` }}
        viewport={{ once: true, amount: "some" }}
        transition={
          prefersReduced
            ? { duration: 0 }
            : {
                duration: 0.6,
                delay: index * 0.06,
                ease: [0.22, 1, 0.36, 1],
              }
        }
      />
    </div>
  );
}

/**
 * Standard 16px upward fade reveal (400ms), once, respecting prefers-reduced-motion.
 */
export function SectionReveal({
  children,
  className = "",
  delay = 0,
}: {
  children: React.ReactNode;
  className?: string;
  delay?: number;
}) {
  const prefersReduced = useReducedMotion();

  if (prefersReduced) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: "some" }}
      transition={{ duration: 0.4, delay, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  );
}

/**
 * 1.2s shimmer skeleton block at 8% ink opacity.
 */
export function SkeletonBlock({ className = "h-12 w-full" }: { className?: string }) {
  return <div className={`skeleton-shimmer border-2 border-[var(--ink)]/20 ${className}`} />;
}
