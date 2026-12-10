"use client";

import React from "react";
import Link from "next/link";

interface SiteFooterProps {
  onOpenLog: () => void;
}

export function SiteFooter({ onOpenLog }: SiteFooterProps) {
  return (
    <footer className="mt-16 border-t-[3px] border-[var(--ink)] bg-[var(--paper)]">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 py-10 space-y-10">
        {/* Mono Link Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-6 border-b-2 border-[var(--ink)] pb-8">
          <div className="space-y-2">
            <div className="font-mono-label font-semibold text-[var(--ink)]">
              NAVIGATE
            </div>
            <ul className="space-y-1.5 font-mono-label text-[var(--ink)]/80">
              <li>
                <Link href="/" className="hover:underline">
                  HOME
                </Link>
              </li>
              <li>
                <Link href="/found" className="hover:underline">
                  FOUND ITEMS
                </Link>
              </li>
              <li>
                <Link href="/lost" className="hover:underline">
                  LOST ITEMS
                </Link>
              </li>
              <li>
                <Link href="/matches" className="hover:underline">
                  ALL MATCHES
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-2">
            <div className="font-mono-label font-semibold text-[var(--ink)]">
              ACTIONS
            </div>
            <ul className="space-y-1.5 font-mono-label text-[var(--ink)]/80">
              <li>
                <Link href="/help-me-find-it" className="hover:underline">
                  HELP ME FIND IT (7-STEP)
                </Link>
              </li>
              <li>
                <Link href="/report?type=lost" className="hover:underline">
                  DIRECT LOST FORM
                </Link>
              </li>
              <li>
                <Link href="/report?type=found" className="hover:underline">
                  DIRECT FOUND FORM
                </Link>
              </li>
              <li>
                <Link href="/my-reports" className="hover:underline">
                  MY REPORTS
                </Link>
              </li>
              <li>
                <Link href="/login" className="hover:underline">
                  ACCOUNT LOGIN
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-2">
            <div className="font-mono-label font-semibold text-[var(--ink)]">
              ENGINE
            </div>
            <ul className="space-y-1.5 font-mono-label text-[var(--ink)]/80">
              <li>
                <Link href="/how-matching-works" className="hover:underline">
                  HOW MATCHING WORKS
                </Link>
              </li>
              <li>
                <Link href="/insights" className="hover:underline">
                  HOTSPOT MAP
                </Link>
              </li>
              <li>
                <Link href="/logs" className="hover:underline">
                  AGENT LOG PAGE
                </Link>
              </li>
              <li>
                <button type="button" onClick={onOpenLog} className="hover:underline uppercase">
                  OPEN LIVE DRAWER
                </button>
              </li>
            </ul>
          </div>

          <div className="space-y-2">
            <div className="font-mono-label font-semibold text-[var(--ink)]">
              SAFEGUARDS
            </div>
            <ul className="space-y-1.5 font-mono-label text-[var(--ink)]/75">
              <li>BLURRED ID CARDS</li>
              <li>SEALED PRIVATE CLUES</li>
              <li>OWNER-ONLY QUIZ</li>
              <li>6-CHAR PICKUP CODES</li>
            </ul>
          </div>
        </div>

        {/* Giant Outlined Wordmark */}
        <div className="overflow-hidden select-none">
          <div className="font-display wordmark-outline text-[17vw] sm:text-[120px] md:text-[156px] leading-[0.82] tracking-tight text-center">
            DETECTIVE
          </div>
        </div>

        {/* Mono Disclaimer Line */}
        <div className="border-t-2 border-[var(--ink)] pt-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 font-mono-label text-[var(--ink)]/75">
          <span>
            LOST &amp; FOUND DETECTIVE · CAMPUS LIFE, PUBLIC SPACES &amp; EVENTS
          </span>
          <span>CAMPUS HELP DESK PICKUP · ZERO PHONE NUMBERS SHARED</span>
        </div>
      </div>
    </footer>
  );
}
