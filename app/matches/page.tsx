"use client";

import React, { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { EvidenceThumb } from "@/components/EvidenceThumb";
import { ArrowRightIcon, CheckIcon } from "@/components/Icons";
import { AnimatedBar, SkeletonBlock, TickingNumber } from "@/components/MotionPrimitives";
import { formatPublicPlace, formatShortTime, sanitizePublicCopy } from "@/lib/places";
import { Item, JevDecision, Match, MatchStatus } from "@/lib/types";

type PublicItem = Omit<Item, "private_details">;

interface BoardData {
  items: PublicItem[];
  matches: Match[];
  jev_decisions?: Record<string, JevDecision>;
}

function MatchesContent() {
  const searchParams = useSearchParams();
  const fromReportId = searchParams.get("from");

  const [board, setBoard] = useState<BoardData>({
    items: [],
    matches: [],
    jev_decisions: {},
  });
  const [statusFilter, setStatusFilter] = useState<"all" | MatchStatus>("all");
  const [loading, setLoading] = useState(true);
  const [scanning, setScanning] = useState(false);
  const [runningDemo, setRunningDemo] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const loadBoard = useCallback(async () => {
    try {
      const res = await fetch("/api/items", { cache: "no-store" });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = (await res.json()) as BoardData;
      setBoard({
        items: json.items ?? [],
        matches: json.matches ?? [],
        jev_decisions: json.jev_decisions ?? {},
      });
      setNotice(null);
    } catch {
      setNotice("Match suggestions unavailable.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetch("/api/items", { cache: "no-store" })
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json() as Promise<BoardData>;
      })
      .then((json) => {
        if (!active) return;
        setBoard({
          items: json.items ?? [],
          matches: json.matches ?? [],
          jev_decisions: json.jev_decisions ?? {},
        });
        setNotice(null);
      })
      .catch(() => {
        if (active) setNotice("Match suggestions unavailable.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  async function handleScanAll() {
    setScanning(true);
    setNotice(null);
    try {
      const res = await fetch("/api/match", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      await loadBoard();
    } catch {
      setNotice("Match suggestions unavailable.");
    } finally {
      setScanning(false);
    }
  }

  async function handleRunDemo() {
    setRunningDemo(true);
    setNotice(null);
    try {
      const res = await fetch("/api/demo", { method: "POST" });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      await loadBoard();
    } catch {
      setNotice("DEMO RUN FAILED.");
    } finally {
      setRunningDemo(false);
    }
  }

  const itemById = new Map(board.items.map((i) => [i.id, i]));
  const activeJevDecision = fromReportId
    ? board.jev_decisions?.[fromReportId]
    : Object.values(board.jev_decisions ?? {}).sort((a, b) =>
        b.updated_at.localeCompare(a.updated_at)
      )[0];

  const filteredMatches = board.matches
    .filter((m) => (statusFilter === "all" ? true : m.status === statusFilter))
    .filter((m) => (fromReportId ? m.lost_id === fromReportId || m.found_id === fromReportId : true))
    .sort((a, b) => {
      if (a.jev_status === "possible_match" && b.jev_status !== "possible_match") return -1;
      if (b.jev_status === "possible_match" && a.jev_status !== "possible_match") return 1;
      return b.score - a.score;
    });

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 py-10 space-y-8">
      {/* Header */}
      <div className="border-b-[3px] border-[var(--ink)] pb-6 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-2">
          <div className="font-mono-label text-[var(--ink)]/75">
            RANKED EVIDENCE LEADS · JEV DECISION ASSIST
          </div>
          <h1 className="font-display hero-shadow text-5xl sm:text-7xl leading-[0.88] text-[var(--ink)]">
            MATCHES BOARD.
          </h1>
          <p className="text-sm sm:text-base font-medium text-[var(--ink)]/85 max-w-xl">
            Shortlisted candidates are evaluated by TypeSafe Jev. Ownership review is always required before approving any claim or marking an item returned.
          </p>
        </div>

        <div className="flex flex-wrap gap-3 shrink-0">
          <button
            type="button"
            onClick={handleScanAll}
            disabled={scanning}
            className="hard-press border-2 border-[var(--ink)] bg-[var(--accent)] px-4 py-2.5 font-mono-label font-semibold text-[var(--ink)] disabled:opacity-60"
          >
            {scanning ? "SCANNING..." : "SCAN OPEN CASES"}
          </button>
          <button
            type="button"
            onClick={handleRunDemo}
            disabled={runningDemo}
            className="hard-press border-2 border-[var(--ink)] bg-[var(--paper)] px-4 py-2.5 font-mono-label font-semibold text-[var(--ink)] disabled:opacity-60"
          >
            {runningDemo ? "RUNNING DEMO..." : "RUN WALLET DEMO"}
          </button>
          <Link
            href="/found"
            className="hard-press border-2 border-[var(--ink)] bg-[var(--paper)] px-4 py-2.5 font-mono-label font-semibold text-[var(--ink)]"
          >
            SEARCH FOUND ITEMS
          </Link>
        </div>
      </div>

      {/* Jev Decision Status Banner */}
      {activeJevDecision && activeJevDecision.status !== "skipped" && (
        <div
          className={`border-2 border-[var(--ink)] px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
            activeJevDecision.status === "possible_match"
              ? "bg-[var(--accent)]/35"
              : "bg-[var(--paper)]"
          }`}
        >
          <div className="space-y-1">
            <div className="font-mono-label font-semibold text-[var(--ink)]">
              {activeJevDecision.status === "possible_match"
                ? "Possible match"
                : activeJevDecision.status === "no_clear_match"
                  ? "No clear match"
                  : "Match suggestions unavailable."}
            </div>
            <p className="text-xs text-[var(--ink)]/80">
              {activeJevDecision.status === "possible_match" &&
              activeJevDecision.suggested_found_id
                ? `Jev suggested found report ${activeJevDecision.suggested_found_id} from ${activeJevDecision.shortlisted_ids.length} shortlisted candidates. Open the found report or verify ownership below.`
                : activeJevDecision.status === "no_clear_match"
                  ? `Jev reviewed ${activeJevDecision.shortlisted_ids.length} shortlisted candidate(s) and found conflicting or insufficient evidence. Browse the full found board below.`
                  : "Regular found-item search and manual verification remain fully available."}
            </p>
          </div>

          <div className="flex flex-wrap gap-2 shrink-0">
            {activeJevDecision.suggested_found_id && (
              <Link
                href={`/found?highlight=${encodeURIComponent(activeJevDecision.suggested_found_id)}`}
                className="border-2 border-[var(--ink)] bg-[var(--paper)] px-3 py-1.5 font-mono-label font-semibold text-[var(--ink)] hover:bg-[var(--accent)]"
              >
                OPEN FOUND REPORT →
              </Link>
            )}
            <Link
              href="/found"
              className="border-2 border-[var(--ink)] bg-[var(--paper)] px-3 py-1.5 font-mono-label font-semibold text-[var(--ink)] hover:bg-[var(--accent)]"
            >
              BROWSE FOUND BOARD →
            </Link>
          </div>
        </div>
      )}

      {fromReportId && (
        <div className="border-2 border-[var(--ink)] bg-[var(--paper)] px-4 py-3 flex items-center justify-between gap-3">
          <span className="font-mono-label font-semibold text-[var(--ink)]">
            SHOWING LEADS FOR YOUR REPORT {fromReportId}
          </span>
          <Link
            href="/matches"
            className="font-mono-label font-semibold underline text-[var(--ink)]"
          >
            SHOW ALL MATCHES →
          </Link>
        </div>
      )}

      {/* Status Filter Strip */}
      <div className="flex flex-wrap items-stretch border-2 border-[var(--ink)] w-fit bg-[var(--paper)]">
        {(["all", "suggested", "verifying", "verified", "rejected"] as const).map(
          (st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`border-r-2 last:border-r-0 border-[var(--ink)] px-4 py-2 font-mono-label font-semibold transition-colors ${
                statusFilter === st
                  ? "bg-[var(--ink)] text-[var(--paper)]"
                  : "bg-[var(--paper)] text-[var(--ink)] hover:bg-[var(--accent)]/25"
              }`}
            >
              {st.toUpperCase()}
            </button>
          )
        )}
      </div>

      {notice && (
        <div className="border-2 border-[var(--ink)] bg-[var(--accent)]/40 px-4 py-3 flex items-center justify-between gap-3">
          <span className="font-mono-label font-semibold text-[var(--ink)]">
            {notice}
          </span>
          <Link href="/found" className="font-mono-label underline font-semibold">
            SEARCH FOUND ITEMS →
          </Link>
        </div>
      )}

      {loading ? (
        <div className="space-y-4">
          <SkeletonBlock className="h-32 w-full" />
          <SkeletonBlock className="h-32 w-full" />
          <SkeletonBlock className="h-32 w-full" />
        </div>
      ) : filteredMatches.length === 0 ? (
        <div className="border-2 border-dashed border-[var(--ink)] bg-[var(--paper)] p-10 text-center space-y-5">
          <div className="font-display text-4xl sm:text-5xl text-[var(--ink)]">
            {activeJevDecision?.status === "no_clear_match"
              ? "NO CLEAR MATCH"
              : "NO MATCHES RIGHT NOW"}
          </div>
          <p className="text-sm font-medium text-[var(--ink)]/75 max-w-md mx-auto">
            Browse all open found items directly, run a board scan, or file a new report.
          </p>
          <div className="flex flex-wrap justify-center gap-4">
            <Link
              href="/found"
              className="hard-press inline-flex items-center gap-2 border-2 border-[var(--ink)] bg-[var(--accent)] px-5 py-3 font-mono-label font-semibold text-[var(--ink)]"
            >
              <span>SEARCH FOUND ITEMS</span>
              <ArrowRightIcon className="w-4 h-4" />
            </Link>
            <Link
              href="/help-me-find-it"
              className="hard-press inline-flex items-center gap-2 border-2 border-[var(--ink)] bg-[var(--paper)] px-5 py-3 font-mono-label font-semibold text-[var(--ink)]"
            >
              <span>REPORT AN ITEM</span>
              <ArrowRightIcon className="w-4 h-4" />
            </Link>
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          {filteredMatches.map((match, idx) => {
            const lost = itemById.get(match.lost_id);
            const found = itemById.get(match.found_id);
            if (!lost || !found) return null;

            const isFirst = idx === 0;
            const isVerified = match.status === "verified";
            const isRejected = match.status === "rejected";
            const isPossibleMatch = match.jev_status === "possible_match";

            return (
              <article
                key={match.id}
                className={`border-2 border-[var(--ink)] hard-shadow ${
                  isFirst ? "bg-[var(--accent)]/15" : "bg-[var(--paper)]"
                }`}
              >
                {/* Top Ranked Bar */}
                <div className="flex flex-wrap items-center justify-between gap-4 border-b-2 border-[var(--ink)] px-4 sm:px-5 py-3.5">
                  <div className="flex items-center gap-3">
                    <span
                      className={`inline-flex h-10 w-10 items-center justify-center border-2 border-[var(--ink)] font-display text-2xl leading-none ${
                        isFirst
                          ? "bg-[var(--accent)] text-[var(--ink)]"
                          : "bg-[var(--paper)] text-[var(--ink)]"
                      }`}
                    >
                      {idx + 1}
                    </span>

                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono-label text-[var(--ink)]/75">
                          {match.id}
                        </span>
                        {isPossibleMatch && !isVerified && !isRejected && (
                          <span className="inline-block border-2 border-[var(--ink)] bg-[var(--accent)] px-2 py-0.5 font-mono-label font-semibold text-[var(--ink)]">
                            Possible match
                          </span>
                        )}
                        {isVerified && (
                          <span className="inline-flex items-center gap-1 border border-[var(--ink)] bg-[var(--green)] px-2 py-0.5 font-mono-label font-semibold text-[var(--ink)]">
                            <CheckIcon className="w-3.5 h-3.5" />
                            VERIFIED
                          </span>
                        )}
                        {isRejected && (
                          <span className="inline-block border border-[var(--ink)] bg-[var(--danger)] px-2 py-0.5 font-mono-label font-semibold text-white">
                            REJECTED
                          </span>
                        )}
                        {!isVerified && !isRejected && !isPossibleMatch && (
                          <span className="inline-block border border-[var(--ink)] bg-[var(--paper)] px-2 py-0.5 font-mono-label text-[var(--ink)]">
                            {match.status.toUpperCase()}
                          </span>
                        )}
                      </div>
                      <h2 className="font-display text-2xl sm:text-3xl leading-none text-[var(--ink)] mt-1">
                        {lost.category.toUpperCase()} · {lost.brand.toUpperCase()} /{" "}
                        {found.brand.toUpperCase()}
                      </h2>
                    </div>
                  </div>

                  {/* Score + Open Found Report + Verify CTA */}
                  <div className="flex flex-wrap items-center gap-3">
                    <div className="w-24 hidden sm:block">
                      <AnimatedBar percent={match.score} index={idx} />
                    </div>
                    <div className="border-2 border-[var(--ink)] bg-[var(--ink)] text-[var(--paper)] px-3 py-1.5 font-display text-3xl leading-none">
                      <TickingNumber value={match.score} />
                    </div>
                    <Link
                      href={`/found?highlight=${encodeURIComponent(found.id)}`}
                      className="border-2 border-[var(--ink)] bg-[var(--paper)] px-3 py-2 font-mono-label font-semibold text-[var(--ink)] hover:bg-[var(--accent)]/30"
                    >
                      OPEN FOUND REPORT
                    </Link>
                    <Link
                      href={`/verify/${encodeURIComponent(match.id)}`}
                      className={`hard-press inline-flex items-center gap-2 border-2 border-[var(--ink)] px-4 py-2 font-mono-label font-semibold ${
                        isVerified
                          ? "bg-[var(--green)] text-[var(--ink)]"
                          : "bg-[var(--accent)] text-[var(--ink)]"
                      }`}
                    >
                      <span>{isVerified ? "VIEW PICKUP CODE" : "INSPECT & VERIFY"}</span>
                      <ArrowRightIcon className="w-4 h-4" />
                    </Link>
                  </div>
                </div>

                {/* Side by Side Lost & Found */}
                <div className="grid md:grid-cols-2 divide-y-2 md:divide-y-0 md:divide-x-2 divide-[var(--ink)]">
                  {[
                    { tag: "LOST REPORT", item: lost },
                    { tag: "FOUND ITEM", item: found },
                  ].map(({ tag, item }) => (
                    <div key={item.id} className="p-4 sm:p-5 flex gap-4 bg-[var(--paper)]">
                      <EvidenceThumb
                        src={item.image_url}
                        alt={item.title}
                        category={item.category}
                        className="h-24 w-28 shrink-0"
                      />
                      <div className="min-w-0 flex-1 space-y-1.5">
                        <div className="font-mono-label text-[var(--ink)]/70">
                          {tag} · {item.id}
                        </div>
                        <h3 className="font-display text-2xl leading-none text-[var(--ink)] truncate">
                          {sanitizePublicCopy(item.title)}
                        </h3>
                        <p className="text-xs text-[var(--ink)]/85 line-clamp-2 leading-relaxed">
                          {sanitizePublicCopy(item.public_description)}
                        </p>
                        <div className="font-mono-label text-[var(--ink)]/75 pt-1">
                          {formatPublicPlace(item.zone)} · {formatShortTime(item.timestamp)}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Reasons Chips + Muted Doubts */}
                <div className="border-t-2 border-[var(--ink)] bg-[var(--paper)] px-4 sm:px-5 py-3.5 space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono-label text-[var(--ink)]/70 mr-1">
                      REASONS:
                    </span>
                    {match.reasons.map((r, rIdx) => (
                      <span
                        key={rIdx}
                        className="border border-[var(--ink)] bg-[var(--paper)] px-2.5 py-0.5 font-mono-label text-[11px] text-[var(--ink)]"
                      >
                        {sanitizePublicCopy(r)}
                      </span>
                    ))}
                  </div>
                  {match.doubts.length > 0 && (
                    <div className="text-xs text-[var(--ink)]/65">
                      <span className="font-mono-label mr-1.5">DOUBTS:</span>
                      {match.doubts.map(sanitizePublicCopy).join(" · ")}
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default function MatchesPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-6xl px-4 py-10 space-y-4">
          <SkeletonBlock className="h-32 w-full" />
          <SkeletonBlock className="h-32 w-full" />
        </div>
      }
    >
      <MatchesContent />
    </Suspense>
  );
}
