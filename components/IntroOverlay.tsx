"use client";

import React, { useEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { AnimatedDetectiveLogo } from "./AnimatedDetectiveLogo";

interface IntroOverlayProps {
  onCurtainLift?: () => void;
}

const SESSION_KEY = "lfd_intro_seen_v1";

/**
 * Full-screen two-layer curtain intro overlay (z-50).
 * Shows once per browser session, respects prefers-reduced-motion,
 * and allows Esc / click anywhere / SKIP INTRO -> to jump straight to the curtain lift.
 */
export function IntroOverlay({ onCurtainLift }: IntroOverlayProps) {
  const prefersReduced = useReducedMotion();
  const [phase, setPhase] = useState<"checking" | "hold" | "curtain" | "done">("checking");

  useEffect(() => {
    const id = requestAnimationFrame(() => {
      if (prefersReduced) {
        setPhase("done");
        onCurtainLift?.();
        return;
      }

      let alreadySeen = false;
      try {
        alreadySeen = sessionStorage.getItem(SESSION_KEY) === "1";
      } catch {
        alreadySeen = false;
      }

      if (alreadySeen) {
        setPhase("done");
        onCurtainLift?.();
        return;
      }

      setPhase("hold");
      try {
        sessionStorage.setItem(SESSION_KEY, "1");
      } catch {}
    });
    return () => cancelAnimationFrame(id);
  }, [prefersReduced, onCurtainLift]);

  const dialogRef = useRef<HTMLDialogElement>(null);
  const isOpen = phase === "hold" || phase === "curtain";

  useEffect(() => {
    if (!isOpen) return;
    const dialog = dialogRef.current;
    if (!dialog) return;
    dialog.showModal();
    dialog.querySelector("button")?.focus({ preventScroll: true });
    return () => dialog.close();
  }, [isOpen]);

  // Lock body scroll while intro plays
  useEffect(() => {
    if (phase === "hold" || phase === "curtain") {
      const prevOverflow = document.body.style.overflow;
      document.body.style.overflow = "hidden";
      return () => {
        document.body.style.overflow = prevOverflow;
      };
    }
  }, [phase]);

  // Auto-advance hold (2.4s) -> curtain -> done (~3.2s total)
  useEffect(() => {
    if (phase !== "hold") return;
    const holdTimer = setTimeout(() => {
      setPhase("curtain");
      onCurtainLift?.();
    }, 2400);

    return () => clearTimeout(holdTimer);
  }, [phase, onCurtainLift]);

  useEffect(() => {
    if (phase !== "curtain") return;
    const endTimer = setTimeout(() => {
      setPhase("done");
    }, 820);
    return () => clearTimeout(endTimer);
  }, [phase]);

  if (phase === "checking" || phase === "done") return null;

  const isLifting = phase === "curtain";

  function skipToCurtain() {
    if (phase === "hold") {
      setPhase("curtain");
      onCurtainLift?.();
    }
  }

  return (
    <dialog
      ref={dialogRef}
      className="fixed inset-0 m-0 h-full w-full max-h-none max-w-none overflow-hidden bg-transparent p-0 cursor-pointer select-none"
      onClick={skipToCurtain}
      onCancel={(event) => {
        event.preventDefault();
        skipToCurtain();
      }}
      aria-label="Detective intro screen"
    >
      {/* Layer 2: Yellow accent panel stacked beneath ink screen, lifts 120ms later */}
      <motion.div
        className="absolute inset-0 bg-[var(--accent)]"
        initial={{ y: "0%" }}
        animate={{ y: isLifting ? "-100%" : "0%" }}
        transition={{
          duration: 0.6,
          delay: isLifting ? 0.12 : 0,
          ease: [0.76, 0, 0.24, 1],
        }}
      />

      {/* Layer 1: Solid --ink deep green screen */}
      <motion.div
        className="absolute inset-0 bg-[var(--ink)] text-[var(--paper)] flex flex-col justify-end p-6"
        initial={{ y: "0%" }}
        animate={{ y: isLifting ? "-100%" : "0%" }}
        transition={{
          duration: 0.6,
          ease: [0.76, 0, 0.24, 1],
        }}
      >
        {/* Center the wordmark independently of the footer. */}
        <div className="pointer-events-none absolute inset-0 grid place-items-center">
          <AnimatedDetectiveLogo visible={true} size="intro" />
        </div>

        {/* Bottom row: PRINTING YOUR PROOF + growing 2px bar on left; SKIP INTRO -> on right */}
        <div className="flex items-end justify-between gap-6">
          <div className="flex-1 max-w-xs space-y-2">
            <div className="font-mono-label text-[var(--paper)]/60">
              PRINTING YOUR PROOF
            </div>
            <div className="w-full h-[2px] bg-[var(--paper)]/20 overflow-hidden">
              <motion.div
                className="h-full bg-[var(--accent)]"
                initial={{ width: "0%" }}
                animate={{ width: "100%" }}
                transition={{ duration: 2.35, ease: "linear" }}
              />
            </div>
          </div>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              skipToCurtain();
            }}
            className="font-mono-label text-[var(--paper)] hover:text-[var(--accent)] transition-colors shrink-0"
          >
            SKIP INTRO →
          </button>
        </div>
      </motion.div>
    </dialog>
  );
}
