"use client";

import React, { Suspense, useState, useRef } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowRightIcon, CheckIcon } from "@/components/Icons";
import { formatPublicPlace, sanitizePublicCopy } from "@/lib/places";
import { prependLocalId } from "@/lib/clientCache";
import { CAMPUS_ZONES, ITEM_CATEGORIES } from "@/lib/zones";
import { CampusZone, ItemType, Match } from "@/lib/types";

interface VisionResult {
  category: string;
  title: string;
  color: string;
  brand: string;
  public_description: string;
  contains_personal_info: boolean;
  confidence: number;
  private_clue_count: number;
}

function defaultLocalDateTime(): string {
  const now = new Date();
  now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
  return now.toISOString().slice(0, 16);
}

function DirectReportContent() {
  const searchParams = useSearchParams();
  const urlType: ItemType = searchParams.get("type") === "found" ? "found" : "lost";
  const [selectedType, setSelectedType] = useState<ItemType | null>(null);
  const type: ItemType = selectedType ?? urlType;

  const [description, setDescription] = useState("");
  const [zone, setZone] = useState<CampusZone>("Library");
  const [categoryHint, setCategoryHint] = useState("");
  const [timestamp, setTimestamp] = useState(defaultLocalDateTime);
  const [reporterName, setReporterName] = useState("");
  const [imageBase64, setImageBase64] = useState("");
  const submissionKey = useRef<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [savedNotice, setSavedNotice] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [vision, setVision] = useState<VisionResult | null>(null);
  const [matches, setMatches] = useState<Match[]>([]);
  const [createdId, setCreatedId] = useState<string | null>(null);

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") setImageBase64(reader.result);
    };
    reader.readAsDataURL(file);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!description.trim() && !imageBase64) {
      setError("ENTER A DESCRIPTION OR ATTACH A PHOTO.");
      return;
    }

    setSubmitting(true);
    setError(null);
    setSavedNotice("");
    setVision(null);
    setMatches([]);

    try {
      submissionKey.current ??= crypto.randomUUID();
      const res = await fetch("/api/report", {
        method: "POST",
        headers: { "Content-Type": "application/json", "Idempotency-Key": submissionKey.current },
        body: JSON.stringify({
          type,
          description,
          imageBase64: imageBase64 || undefined,
          categoryHint: categoryHint || undefined,
          zone,
          timestamp: timestamp ? new Date(timestamp).toISOString() : new Date().toISOString(),
          reporter_name: reporterName || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Report submission failed");
      submissionKey.current = null;

      if (data.matching_status === "unavailable") setSavedNotice("Report saved. Match suggestions are temporarily unavailable.");
      setVision(data.vision);
      setMatches(data.matches ?? []);
      setCreatedId(data.item?.id ?? null);

      if (data.item?.id) {
        prependLocalId("lfd_my_reports", data.item.id);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to submit report");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 py-10 space-y-8">
      <div className="border-b-[3px] border-[var(--ink)] pb-5 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div className="font-mono-label text-[var(--ink)]/75">
            DIRECT INTAKE DESK
          </div>
          <h1 className="font-display hero-shadow text-5xl sm:text-7xl leading-[0.88] text-[var(--ink)] mt-1">
            JUST TYPE IT.
          </h1>
        </div>
        <Link
          href="/help-me-find-it"
          className="font-mono-label font-semibold underline text-[var(--ink)]"
        >
          PREFER THE 7-STEP QUIZ? →
        </Link>
      </div>

      <div className="grid gap-8 lg:grid-cols-12 items-start">
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-7 border-2 border-[var(--ink)] bg-[var(--paper)] p-6 space-y-5 hard-shadow"
        >
          <div className="grid grid-cols-2 border-2 border-[var(--ink)]">
            {(["lost", "found"] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setSelectedType(t)}
                className={`py-2.5 font-mono-label font-semibold ${
                  type === t
                    ? "bg-[var(--accent)] text-[var(--ink)]"
                    : "bg-[var(--paper)] text-[var(--ink)]/75"
                } ${t === "lost" ? "border-r-2 border-[var(--ink)]" : ""}`}
              >
                I {t.toUpperCase()} AN ITEM
              </button>
            ))}
          </div>

          <label className="block cursor-pointer focus-within:outline focus-within:outline-2 border-2 border-dashed border-[var(--ink)] p-4 text-center hover:bg-[var(--accent)]/20">
            <div className="font-mono-label font-semibold">
              {imageBase64 ? "PHOTO LOADED · CLICK TO REPLACE" : "ATTACH PHOTO (OPTIONAL)"}
            </div>
            <input
              type="file"
              accept="image/*"
              onChange={handleFileChange}
              className="sr-only"
            />
          </label>

          <div>
            <label htmlFor="desc" className="block font-mono-label mb-1.5">
              PLAIN SENTENCE &amp; SECRET MARKS
            </label>
            <textarea
              id="desc"
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="e.g. Lost my black Tommy Hilfiger wallet near Library reading tables. Has a silver coin zipper, 200-rupee note, and a metro card with orange sticker."
              className="w-full border-2 border-[var(--ink)] bg-[var(--paper)] px-3.5 py-2.5 text-sm text-[var(--ink)] placeholder:text-[var(--ink)]/45 focus:outline-none focus:bg-[var(--accent)]/15"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="place-sel" className="block font-mono-label mb-1.5">
                CAMPUS ZONE
              </label>
              <select
                id="place-sel"
                value={zone}
                onChange={(e) => setZone(e.target.value as CampusZone)}
                className="w-full border-2 border-[var(--ink)] bg-[var(--paper)] px-3 py-2.5 text-sm text-[var(--ink)]"
              >
                {CAMPUS_ZONES.map((z) => (
                  <option key={z} value={z}>
                    {formatPublicPlace(z)}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="cat-sel" className="block font-mono-label mb-1.5">
                CATEGORY (OPTIONAL)
              </label>
              <select
                id="cat-sel"
                value={categoryHint}
                onChange={(e) => setCategoryHint(e.target.value)}
                className="w-full border-2 border-[var(--ink)] bg-[var(--paper)] px-3 py-2.5 text-sm text-[var(--ink)]"
              >
                <option value="">Auto-detect via Vision</option>
                {ITEM_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="time-in" className="block font-mono-label mb-1.5">
                APPROXIMATE TIME
              </label>
              <input
                id="time-in"
                type="datetime-local"
                value={timestamp}
                onChange={(e) => setTimestamp(e.target.value)}
                className="w-full border-2 border-[var(--ink)] bg-[var(--paper)] px-3 py-2 text-sm text-[var(--ink)]"
              />
            </div>
            <div>
              <label htmlFor="name-in" className="block font-mono-label mb-1.5">
                YOUR NAME (PRIVATE)
              </label>
              <input
                id="name-in"
                type="text"
                value={reporterName}
                onChange={(e) => setReporterName(e.target.value)}
                placeholder="Optional"
                className="w-full border-2 border-[var(--ink)] bg-[var(--paper)] px-3 py-2 text-sm text-[var(--ink)]"
              />
            </div>
          </div>

          <p role="status">{savedNotice}</p>
          {error && (
            <div className="border-2 border-[var(--ink)] bg-[var(--danger)] px-4 py-2.5 font-mono-label text-white">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="hard-press w-full flex items-center justify-between border-2 border-[var(--ink)] bg-[var(--accent)] px-5 py-3.5 text-[var(--ink)] disabled:opacity-60"
          >
            <span className="font-display text-3xl leading-none">
              {submitting ? "ANALYZING..." : "EXTRACT & MATCH"}
            </span>
            <ArrowRightIcon className="w-5 h-5" />
          </button>
        </form>

        <aside className="lg:col-span-5 border-2 border-[var(--ink)] bg-[var(--paper)] hard-shadow">
          <div className="bg-[var(--ink)] text-[var(--paper)] px-5 py-3 border-b-2 border-[var(--ink)] flex items-center justify-between font-mono-label">
            <span>VISION AGENT OUTPUT</span>
            <span className="text-[var(--accent)]">
              {submitting ? "SCANNING" : vision ? "EXTRACTED" : "STANDBY"}
            </span>
          </div>

          <div className="p-5">
            {!vision ? (
              <div className="border-2 border-dashed border-[var(--ink)] p-8 text-center font-mono-label text-[var(--ink)]/70">
                SUBMIT A SENTENCE OR PHOTO TO SEE REDACTED FIELDS AND SEALED CLUE COUNT.
              </div>
            ) : (
              <div className="space-y-4">
                <div className="flex items-center justify-between font-mono-label">
                  <span>CASE {createdId}</span>
                  <span className="bg-[var(--green)] border border-[var(--ink)] px-2 py-0.5 font-semibold">
                    {Math.round(vision.confidence * 100)}% CONF
                  </span>
                </div>

                <div className="grid grid-cols-3 border-2 border-[var(--ink)] divide-x-2 divide-[var(--ink)] text-xs">
                  <div className="p-2.5">
                    <div className="font-mono-label text-[10px]">CATEGORY</div>
                    <div className="font-bold mt-0.5 uppercase">{vision.category}</div>
                  </div>
                  <div className="p-2.5">
                    <div className="font-mono-label text-[10px]">COLOR</div>
                    <div className="font-bold mt-0.5 uppercase">{vision.color}</div>
                  </div>
                  <div className="p-2.5">
                    <div className="font-mono-label text-[10px]">BRAND</div>
                    <div className="font-bold mt-0.5 uppercase">{vision.brand}</div>
                  </div>
                </div>

                <div className="border-2 border-[var(--ink)] p-3.5 space-y-1">
                  <div className="font-mono-label text-[10px] text-[var(--ink)]/70">
                    PUBLIC LISTING (PII SCRUBBED)
                  </div>
                  <div className="font-display text-2xl leading-none">
                    {sanitizePublicCopy(vision.title)}
                  </div>
                  <p className="text-xs text-[var(--ink)]/85">
                    {sanitizePublicCopy(vision.public_description)}
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  <span className="inline-flex items-center gap-1 border border-[var(--ink)] bg-[var(--green)] px-2.5 py-1 font-mono-label font-semibold">
                    <CheckIcon className="w-3.5 h-3.5" />
                    {vision.private_clue_count} PRIVATE CLUES SEALED
                  </span>
                  {vision.contains_personal_info && (
                    <span className="border border-[var(--ink)] bg-[var(--accent)] px-2.5 py-1 font-mono-label font-semibold">
                      PII PROTECTED
                    </span>
                  )}
                </div>

                <Link
                  href={`/matches?from=${encodeURIComponent(createdId ?? "")}`}
                  className="hard-press w-full flex items-center justify-between border-2 border-[var(--ink)] bg-[var(--accent)] px-4 py-3 font-mono-label font-semibold text-[var(--ink)]"
                >
                  <span>VIEW {matches.length} CANDIDATE MATCHES</span>
                  <ArrowRightIcon className="w-4 h-4" />
                </Link>
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}

export default function ReportPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-6xl px-4 py-10">
          <div className="skeleton-shimmer h-64 w-full border-2 border-[var(--ink)]/20" />
        </div>
      }
    >
      <DirectReportContent />
    </Suspense>
  );
}
