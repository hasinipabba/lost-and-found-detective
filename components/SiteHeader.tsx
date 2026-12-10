"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion, useReducedMotion } from "framer-motion";
import { AccountIcon, CrosshairLogo, PulseIcon, SearchIcon } from "./Icons";

const NAV_CELLS = [
  { href: "/", label: "HOME" },
  { href: "/found", label: "FOUND" },
  { href: "/lost", label: "LOST" },
  { href: "/help-me-find-it", label: "HELP ME FIND IT" },
  { href: "/my-reports", label: "MY REPORTS" },
  { href: "/how-matching-works", label: "HOW MATCHING WORKS" },
];

interface SiteHeaderProps {
  logCount: number;
  onOpenLog: () => void;
}

export function SiteHeader({ logCount, onOpenLog }: SiteHeaderProps) {
  const pathname = usePathname();
  const prefersReduced = useReducedMotion();
  const [signedInEmail, setSignedInEmail] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function refreshAuth() {
      try {
        const res = await fetch("/api/auth", { cache: "no-store" });
        const data = (await res.json()) as { user?: { email?: string } | null };
        if (active) setSignedInEmail(data.user?.email ?? null);
      } catch {}
    }
    refreshAuth();
    window.addEventListener("lfd-auth-change", refreshAuth);
    return () => {
      active = false;
      window.removeEventListener("lfd-auth-change", refreshAuth);
    };
  }, []);

  function isCellActive(href: string): boolean {
    if (href === "/") return pathname === "/";
    return pathname.startsWith(href);
  }

  return (
    <header className="sticky top-0 z-40 bg-[var(--paper)] border-b-[3px] border-[var(--ink)]">
      {/* Row 1: Logo + Wordmark on left; boxed square cells + solid accent REPORT on right */}
      <div className="flex items-stretch justify-between border-b-2 border-[var(--ink)]">
        <Link
          href="/"
          className="group flex items-center gap-3 px-4 sm:px-6 py-3 hover:bg-[var(--accent)]/20 transition-colors shrink-0"
        >
          <CrosshairLogo
            size={28}
            className="transition-transform duration-300 group-hover:rotate-90"
          />
          <span className="font-display text-3xl sm:text-4xl tracking-tight text-[var(--ink)] leading-none">
            DETECTIVE
          </span>
        </Link>

        <div className="flex items-stretch border-l-2 border-[var(--ink)] shrink-0">
          <Link
            href="/matches"
            title="Search Matches"
            aria-label="Search Matches"
            className="flex items-center justify-center w-12 sm:w-14 border-r-2 border-[var(--ink)] text-[var(--ink)] hover:bg-[var(--accent)]/35 transition-colors"
          >
            <SearchIcon className="w-5 h-5" />
          </Link>

          <Link
            href="/login"
            title={signedInEmail ? `Signed in as ${signedInEmail}` : "Sign In / Account"}
            aria-label="Account Login"
            className="relative flex items-center justify-center w-12 sm:w-14 border-r-2 border-[var(--ink)] text-[var(--ink)] hover:bg-[var(--accent)]/35 transition-colors"
          >
            <AccountIcon className="w-5 h-5" />
            {signedInEmail && (
              <span
                className="absolute top-2 right-2 h-2.5 w-2.5 border border-[var(--ink)] bg-[var(--green)]"
                aria-hidden="true"
              />
            )}
          </Link>

          <button
            type="button"
            onClick={onOpenLog}
            title="Open Agent Activity Log"
            aria-label="Open Agent Activity Log"
            className="flex items-center justify-center gap-1.5 px-3 sm:px-4 border-r-2 border-[var(--ink)] text-[var(--ink)] hover:bg-[var(--accent)]/35 transition-colors"
          >
            <PulseIcon className="w-4 h-4" />
            <span className="hidden sm:inline font-mono-label">LOG</span>
            {logCount > 0 && (
              <span className="bg-[var(--ink)] text-[var(--paper)] px-1.5 py-0.5 font-mono text-[10px] tabular-nums leading-none">
                {logCount}
              </span>
            )}
          </button>

          <Link
            href="/help-me-find-it"
            className="flex items-center justify-center bg-[var(--accent)] text-[var(--ink)] px-4 sm:px-6 font-display text-xl sm:text-2xl tracking-wide hover:bg-[var(--ink)] hover:text-[var(--paper)] transition-colors"
          >
            REPORT
          </Link>
        </div>
      </div>

      {/* Row 2: Horizontally scrollable boxed nav cells with sliding 200ms underline */}
      <nav
        aria-label="Primary navigation"
        className="flex items-stretch overflow-x-auto bg-[var(--paper)]"
      >
        {NAV_CELLS.map((cell) => {
          const active = isCellActive(cell.href);
          return (
            <Link
              key={cell.href}
              href={cell.href}
              className={`relative shrink-0 border-r-2 border-[var(--ink)] px-4 sm:px-5 py-2.5 font-mono-label whitespace-nowrap transition-colors ${
                active
                  ? "bg-[var(--accent)]/25 font-semibold text-[var(--ink)]"
                  : "text-[var(--ink)]/80 hover:bg-[var(--ink)]/5 hover:text-[var(--ink)]"
              }`}
            >
              {cell.label}
              {active && (
                <motion.div
                  layoutId="nav-underline"
                  className="absolute bottom-0 left-0 right-0 h-1 bg-[var(--ink)]"
                  transition={prefersReduced ? { duration: 0 } : { duration: 0.2, ease: "easeOut" }}
                />
              )}
            </Link>
          );
        })}
      </nav>
    </header>
  );
}
