"use client";

import React from "react";
import { motion, useReducedMotion } from "framer-motion";
import { CrosshairLogo } from "./Icons";

const LETTERS = "DETECTIVE".split("");

interface AnimatedDetectiveLogoProps {
  visible?: boolean;
  size?: "hero" | "intro";
}

/**
 * Crosshair + letter-by-letter staggered DETECTIVE wordmark animation.
 * Honours prefers-reduced-motion.
 */
export function AnimatedDetectiveLogo({
  visible = true,
  size = "hero",
}: AnimatedDetectiveLogoProps) {
  const prefersReduced = useReducedMotion();
  const isIntro = size === "intro";

  return (
    <div className={isIntro ? "inline-flex items-center gap-3.5 select-none" : "flex flex-col items-center gap-2 select-none"}>
      <motion.div
        initial={prefersReduced ? false : { scale: 0.65, rotate: -45, opacity: 0 }}
        animate={
          visible || prefersReduced
            ? { scale: 1, rotate: 0, opacity: 1 }
            : { scale: 0.65, rotate: -45, opacity: 0 }
        }
        transition={
          prefersReduced
            ? { duration: 0 }
            : { duration: 0.45, ease: [0.22, 1, 0.36, 1] }
        }
        className="shrink-0"
      >
        <CrosshairLogo
          size={isIntro ? 34 : 36}
          lineColor={isIntro ? "var(--paper)" : "var(--ink)"}
          dotColor="var(--accent)"
          className={prefersReduced ? "" : "intro-crosshair-spin"}
        />
      </motion.div>

      <div
        className={`flex items-baseline font-display leading-none overflow-hidden ${
          isIntro
            ? "text-4xl sm:text-5xl text-[var(--paper)]"
            : "text-5xl sm:text-6xl text-[var(--ink)] hero-shadow"
        }`}
        aria-label="DETECTIVE"
      >
        {LETTERS.map((char, idx) => (
          <motion.span
            key={`${char}-${idx}`}
            className="inline-block"
            initial={prefersReduced ? false : { y: "100%", opacity: 0 }}
            animate={
              visible || prefersReduced
                ? { y: "0%", opacity: 1 }
                : { y: "100%", opacity: 0 }
            }
            transition={
              prefersReduced
                ? { duration: 0 }
                : {
                    duration: 0.36,
                    delay: idx * 0.045,
                    ease: [0.22, 1, 0.36, 1],
                  }
            }
          >
            {char}
          </motion.span>
        ))}
      </div>

      {!isIntro && (
        <motion.span
          className="hidden sm:inline-block border-2 border-[var(--ink)] bg-[var(--accent)] px-2 py-0.5 font-mono-label font-semibold text-[var(--ink)]"
          initial={prefersReduced ? false : { opacity: 0, y: 8 }}
          animate={
            visible || prefersReduced
              ? { opacity: 1, y: 0 }
              : { opacity: 0, x: -8 }
          }
          transition={
            prefersReduced
              ? { duration: 0 }
              : { duration: 0.3, delay: 0.52, ease: [0.22, 1, 0.36, 1] }
          }
        >
          CASE ENGINE
        </motion.span>
      )}
    </div>
  );
}
