"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { EvidenceThumb } from "@/components/EvidenceThumb";
import { ArrowRightIcon, CheckIcon } from "@/components/Icons";
import { AnimatedBar, CountUpNumber, SkeletonBlock } from "@/components/MotionPrimitives";
import { QuestionStep } from "@/components/QuestionStep";
import { formatPublicPlace, formatShortTime, sanitizePublicCopy } from "@/lib/places";
import { scorePair } from "@/lib/scoring";
import { Item, Match } from "@/lib/types";

type PublicItem = Omit<Item, "private_details" | "reporter_name">;

interface VerifyResult {
  verified: boolean;
  correct_count: number;
  summary: string;
  flags: string[];
  notification: {
    pickup_code: string;
    pickup_location: string;
    time_window: string;
    message: string;
  } | null;
}

export default function VerifyMatchPage() {
  const params = useParams<{ matchId: string }>();
  const matchId = decodeURIComponent(params.matchId);

  const [match, setMatch] = useState<Match | null>(null);
  const [lostItem, setLostItem] = useState<PublicItem | null>(null);
  const [foundItem, setFoundItem] = useState<PublicItem | null>(null);
  const [questions, setQuestions] = useState<string[]>([]);
  const [answers, setAnswers] = useState<string[]>(["", "", ""]);
  const [step, setStep] = useState<number>(0);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<VerifyResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const initRef = useRef<string | null>(null);

  useEffect(() => {
    if (initRef.current === matchId) return;
    initRef.current = matchId;

    async function init() {
      try {
        const itemsRes = await fetch("/api/items", { cache: "no-store" });
        if (!itemsRes.ok) throw new Error("Failed to load match");
        const board = (await itemsRes.json()) as {
          items: PublicItem[];
          matches: Match[];
        };

        const m = board.matches.find((mx) => mx.id === matchId) ?? null;
        setMatch(m);

        if (m) {
          const l = board.items.find((i) => i.id === m.lost_id) ?? null;
          const f = board.items.find((i) => i.id === m.found_id) ?? null;
          setLostItem(l);
          setFoundItem(f);

        }

        const qRes = await fetch("/api/verify", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ match_id: matchId }),
        });
        const qData = await qRes.json();
        if (!qRes.ok) throw new Error(qData.error || "Could not load verification quiz");
        if (qData.step === "result") setResult(qData);
        else setQuestions(qData.questions ?? []);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load verification.");
      } finally {
        setLoading(false);
      }
    }

    init();
  }, [matchId]);

  async function submitVerification() {
    if (submitting) return;
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          match_id: matchId,
          answers,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Verification failed");
      setResult({
        verified: data.verified,
        correct_count: data.correct_count,
        summary: data.summary,
        flags: data.flags ?? [],
        notification: data.notification
          ? {
              ...data.notification,
              pickup_location: sanitizePublicCopy(data.notification.pickup_location),
              message: sanitizePublicCopy(data.notification.message),
            }
          : null,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Verification error");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleRetry() {
    setSubmitting(true);
    setError(null);
    try {
      const response = await fetch("/api/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ match_id: matchId }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not restart the challenge.");
      if (data.step === "result") {
        setResult(data);
        return;
      }
      setQuestions(data.questions);
      setResult(null);
      setAnswers(["", "", ""]);
      setStep(0);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not restart the challenge.");
    } finally {
      setSubmitting(false);
    }
  }

  const breakdown =
    lostItem && foundItem ? scorePair(lostItem, foundItem) : null;

  const breakdownRows = breakdown
    ? [
        { label: "TEXT", weight: 40, pts: breakdown.textScore, pct: (breakdown.textScore / 40) * 100 },
        { label: "CATEGORY", weight: 25, pts: breakdown.categoryScore, pct: (breakdown.categoryScore / 25) * 100 },
        { label: "LOCATION", weight: 20, pts: breakdown.locationScore, pct: (breakdown.locationScore / 20) * 100 },
        { label: "TIME", weight: 15, pts: breakdown.timeScore, pct: (breakdown.timeScore / 15) * 100 },
      ]
    : [];

  return (
    <div className="mx-auto max-w-4xl px-4 sm:px-6 py-10 space-y-8">
      <div className="flex items-center justify-between border-b-2 border-[var(--ink)] pb-3">
        <Link href="/matches" className="font-mono-label font-semibold hover:underline">
          ← ALL MATCHES
        </Link>
        <span className="font-mono-label text-[var(--ink)]/75">{matchId}</span>
      </div>

      {/* Match Detail Header */}
      {match && lostItem && foundItem && (
        <section className="border-2 border-[var(--ink)] bg-[var(--paper)] hard-shadow">
          <div className="flex flex-wrap items-center justify-between gap-4 bg-[var(--ink)] text-[var(--paper)] px-5 py-3.5 border-b-2 border-[var(--ink)]">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono-label text-[var(--accent)]">
                  MATCH DETAIL · {foundItem.category.toUpperCase()}
                </span>
                {match.jev_status === "possible_match" && (
                  <span className="border border-[var(--ink)] bg-[var(--accent)] px-2 py-0.5 font-mono-label font-semibold text-[var(--ink)]">
                    Possible match
                  </span>
                )}
              </div>
              <h1 className="font-display text-3xl sm:text-4xl leading-none mt-1">
                {sanitizePublicCopy(foundItem.title)}
              </h1>
              <div className="mt-1 font-mono-label text-[11px] text-[var(--paper)]/75">
                OWNER CLAIM REVIEW REQUIRED BEFORE APPROVAL ·{" "}
                <Link
                  href={`/found?highlight=${encodeURIComponent(foundItem.id)}`}
                  className="underline text-[var(--accent)]"
                >
                  OPEN FOUND REPORT →
                </Link>
              </div>
            </div>
            <div className="border-2 border-[var(--ink)] bg-[var(--accent)] text-[var(--ink)] px-4 py-2 text-center">
              <div className="font-mono-label text-[10px]">MATCH SCORE</div>
              <div className="font-display text-4xl leading-none">
                <CountUpNumber value={match.score} />
              </div>
            </div>
          </div>

          {/* Side by side Lost & Found */}
          <div className="grid md:grid-cols-2 divide-y-2 md:divide-y-0 md:divide-x-2 divide-[var(--ink)] border-b-2 border-[var(--ink)]">
            {[
              { tag: "LOST REPORT", item: lostItem },
              { tag: "FOUND EVIDENCE", item: foundItem },
            ].map(({ tag, item }) => (
              <div key={item.id} className="p-4 flex gap-4">
                <EvidenceThumb
                  src={item.image_url}
                  alt={item.title}
                  category={item.category}
                  className="h-24 w-28 shrink-0"
                />
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="font-mono-label text-[var(--ink)]/70">
                    {tag} · {item.id}
                  </div>
                  <div className="font-display text-2xl leading-none text-[var(--ink)] truncate">
                    {sanitizePublicCopy(item.title)}
                  </div>
                  <p className="text-xs text-[var(--ink)]/85 line-clamp-2">
                    {sanitizePublicCopy(item.public_description)}
                  </p>
                  <div className="font-mono-label text-[var(--ink)]/70">
                    {formatPublicPlace(item.zone)} · {formatShortTime(item.timestamp)}
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Score Breakdown Rows: TEXT 40, CATEGORY 25, LOCATION 20, TIME 15 */}
          <div className="p-5 space-y-4 border-b-2 border-[var(--ink)]">
            <div className="font-mono-label font-semibold text-[var(--ink)]">
              SCORE BREAKDOWN (WEIGHTED POINTS)
            </div>
            <div className="space-y-2.5">
              {breakdownRows.map((row, idx) => (
                <div key={row.label} className="grid grid-cols-12 items-center gap-3">
                  <div className="col-span-4 sm:col-span-3 font-mono-label text-[var(--ink)]">
                    {row.label} ({row.weight})
                  </div>
                  <div className="col-span-6 sm:col-span-7">
                    <AnimatedBar percent={row.pct} index={idx} heightClass="h-3" />
                  </div>
                  <div className="col-span-2 text-right font-mono-label font-semibold tabular-nums">
                    +{row.pts}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Reasons + Doubts */}
          <div className="p-5 space-y-2 bg-[var(--paper)]">
            <div className="flex flex-wrap gap-2">
              {match.reasons.map((r, i) => (
                <span
                  key={i}
                  className="border border-[var(--ink)] px-2.5 py-0.5 font-mono-label text-[11px]"
                >
                  {sanitizePublicCopy(r)}
                </span>
              ))}
            </div>
            {match.doubts.length > 0 && (
              <p className="text-xs text-[var(--ink)]/70">
                <span className="font-mono-label mr-1.5">DOUBTS:</span>
                {match.doubts.map(sanitizePublicCopy).join(" · ")}
              </p>
            )}
          </div>
        </section>
      )}

      {result?.verified && (
        <p role="status">Match ID {matchId}. {result.summary}</p>
      )}

      {error && (
        <div className="border-2 border-[var(--ink)] bg-[var(--danger)] px-4 py-3 font-mono-label text-white">
          {error}
        </div>
      )}

      {/* Owner-Only Quiz or Result */}
      {loading ? (
        <div className="border-2 border-[var(--ink)] p-6 space-y-4 bg-[var(--paper)]">
          <SkeletonBlock className="h-6 w-1/3" />
          <SkeletonBlock className="h-16 w-full" />
          <SkeletonBlock className="h-24 w-full" />
        </div>
      ) : result ? (
        <section className="space-y-4">
          {/* Fraud Flags in --danger with white text */}
          {result.flags.length > 0 && (
            <div className="border-2 border-[var(--ink)] bg-[var(--danger)] text-white p-5 space-y-2">
              <div className="font-display text-3xl leading-none">
                FRAUD FLAG TRIGGERED
              </div>
              <ul className="list-disc list-inside space-y-1 text-sm font-medium">
                {result.flags.map((flag, i) => (
                  <li key={i}>{flag}</li>
                ))}
              </ul>
            </div>
          )}

          {result.verified && result.notification ? (
            <div className="border-2 border-[var(--ink)] bg-[var(--green)] text-[var(--ink)] p-6 sm:p-8 space-y-5 hard-shadow">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <span className="border-2 border-[var(--ink)] bg-[var(--paper)] p-2">
                    <CheckIcon className="w-6 h-6 text-[var(--ink)]" />
                  </span>
                  <div>
                    <div className="font-mono-label font-semibold">
                      {result.correct_count}/3 PRIVATE CLUES MATCHED
                    </div>
                    <h2 className="font-display text-4xl sm:text-5xl leading-none mt-0.5">
                      VERIFIED
                    </h2>
                  </div>
                </div>

                <div className="border-2 border-[var(--ink)] bg-[var(--paper)] px-5 py-3 text-center">
                  <div className="font-mono-label text-[10px]">PICKUP CODE</div>
                  <div className="font-mono text-3xl font-bold tracking-[0.22em] tabular-nums">
                    {result.notification.pickup_code}
                  </div>
                </div>
              </div>

              <p className="text-sm sm:text-base font-medium leading-relaxed">
                {result.notification.message}
              </p>

              <div className="border-t-2 border-[var(--ink)] pt-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 font-mono-label">
                <span>{result.notification.pickup_location}</span>
                <span>{result.notification.time_window}</span>
              </div>
            </div>
          ) : result.verified ? null : (
            <div className="border-2 border-[var(--ink)] bg-[var(--danger)] text-white p-6 sm:p-8 space-y-4">
              <div className="font-mono-label">
                {result.correct_count}/3 PRIVATE CLUES MATCHED · AT LEAST 2 REQUIRED
              </div>
              <h2 className="font-display text-4xl sm:text-5xl leading-none">
                REJECTED
              </h2>
              <p className="text-sm sm:text-base font-medium">
                {result.summary}
              </p>
              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => void handleRetry()}
                  disabled={submitting}
                  className="hard-press border-2 border-[var(--ink)] bg-[var(--paper)] px-4 py-2 font-mono-label font-semibold text-[var(--ink)]"
                >
                  TRY QUIZ AGAIN →
                </button>
              </div>
            </div>
          )}
        </section>
      ) : (
        <section className="border-2 border-[var(--ink)] bg-[var(--paper)] p-6 sm:p-8 hard-shadow space-y-6">
          <div className="font-mono-label text-[var(--ink)]/75">
            OWNER-ONLY VERIFICATION QUIZ · PRIVATE CLUES NEVER SHOWN PUBLICLY
          </div>

          <QuestionStep
            stepKey={`verify-${step}`}
            current={step + 1}
            total={3}
            question={
              questions[step] ?? "Describe a private detail only the true owner knows."
            }
            onBack={step > 0 ? () => setStep((s) => Math.max(0, s - 1)) : undefined}
          >
            <div className="space-y-4">
              <textarea
                rows={3}
                aria-label={questions[step]}
                maxLength={1000}
                value={answers[step] ?? ""}
                onChange={(e) => {
                  const next = [...answers];
                  next[step] = e.target.value;
                  setAnswers(next);
                }}
                placeholder="Type your answer (paraphrases and minor typos are accepted)..."
                className="w-full border-2 border-[var(--ink)] bg-[var(--paper)] px-4 py-3 text-sm text-[var(--ink)] placeholder:text-[var(--ink)]/45 focus:outline-none focus:bg-[var(--accent)]/15"
              />

              <div className="flex justify-end pt-2">
                {step < 2 ? (
                  <button
                    key="verify-next-btn"
                    type="button"
                    onClick={() => setStep((s) => Math.min(2, s + 1))}
                    className="hard-press inline-flex items-center gap-2 border-2 border-[var(--ink)] bg-[var(--accent)] px-6 py-3 font-mono-label font-semibold text-[var(--ink)]"
                  >
                    <span>NEXT QUESTION</span>
                    <ArrowRightIcon className="w-4 h-4" />
                  </button>
                ) : (
                  <button
                    key="verify-submit-btn"
                    type="button"
                    onClick={() => void submitVerification()}
                    disabled={submitting || answers.some((answer) => !answer.trim())}
                    className="hard-press inline-flex items-center gap-2 border-2 border-[var(--ink)] bg-[var(--accent)] px-6 py-3 font-mono-label font-semibold text-[var(--ink)] disabled:opacity-60"
                  >
                    <span>
                      {submitting ? "JUDGING ANSWERS..." : "SUBMIT VERIFICATION"}
                    </span>
                    <ArrowRightIcon className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          </QuestionStep>
        </section>
      )}
    </div>
  );
}
