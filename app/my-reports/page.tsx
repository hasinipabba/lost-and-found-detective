"use client";

import React, { useEffect, useState } from "react";
import { readLocalIdList } from "@/lib/clientCache";
import Link from "next/link";
import { EvidenceThumb } from "@/components/EvidenceThumb";
import { ArrowRightIcon } from "@/components/Icons";
import { SkeletonBlock } from "@/components/MotionPrimitives";
import { formatPublicPlace, formatShortTime, sanitizePublicCopy } from "@/lib/places";
import { Item, Match } from "@/lib/types";

type PublicItem = Omit<Item, "private_details">;

export default function MyReportsPage() {
  const [items, setItems] = useState<PublicItem[]>([]);
  const [ownItems, setOwnItems] = useState<PublicItem[]>([]);
  const [matches, setMatches] = useState<Match[]>([]);
  const [needsSignIn, setNeedsSignIn] = useState(false);
  const [recentIds, setRecentIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    fetch("/api/items?mine=1", { cache: "no-store" })
      .then(async (response) => {
        if (!active) return;
        if (response.status === 401) { setNeedsSignIn(true); return; }
        if (!response.ok) return;
        const data = await response.json();
        if (active) { setOwnItems(data.items ?? []); setMatches(data.matches ?? []); }
      })
      .catch(() => {})
      .finally(() => { if (active) setLoading(false); });
    fetch("/api/items", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => {
        if (!active) return;
        setItems(d.items ?? []);
        setRecentIds(readLocalIdList("lfd_recent_viewed"));
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const itemById = new Map(items.map((i) => [i.id, i]));
  const openMine = ownItems;
  const recentlyViewed = recentIds
    .map((id) => itemById.get(id))
    .filter((x): x is PublicItem => Boolean(x));

  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6 py-10 space-y-10">
      <div className="border-b-[3px] border-[var(--ink)] pb-5 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div className="font-mono-label text-[var(--ink)]/75">
            ACCOUNT REPORTS
          </div>
          <h1 className="font-display hero-shadow text-5xl sm:text-7xl leading-[0.88] text-[var(--ink)] mt-1">
            YOUR REPORTS.
          </h1>
        </div>
        <Link
          href="/help-me-find-it"
          className="hard-press inline-flex items-center gap-2 border-2 border-[var(--ink)] bg-[var(--accent)] px-4 py-2.5 font-mono-label font-semibold text-[var(--ink)]"
        >
          <span>NEW REPORT</span>
          <ArrowRightIcon className="w-4 h-4" />
        </Link>
      </div>

      {/* OPEN Section */}
      <section className="space-y-4">
        <h2 className="font-display text-3xl sm:text-4xl leading-none text-[var(--ink)]">
          OPEN
        </h2>

        {loading ? (
          <SkeletonBlock className="h-28 w-full" />
        ) : needsSignIn ? (
          <Link href="/login" className="underline">Sign in to view your reports and match alerts</Link>
        ) : openMine.length === 0 ? (
          <div className="border-2 border-dashed border-[var(--ink)] bg-[var(--paper)] p-8 text-center space-y-4">
            <p className="text-sm font-medium text-[var(--ink)]/80">
              Nothing here yet. Report an item and it will wait for you here.
            </p>
            <Link
              href="/help-me-find-it"
              className="hard-press inline-flex items-center gap-2 border-2 border-[var(--ink)] bg-[var(--accent)] px-4 py-2 font-mono-label font-semibold text-[var(--ink)]"
            >
              <span>REPORT AN ITEM</span>
              <ArrowRightIcon className="w-4 h-4" />
            </Link>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            {openMine.map((item) => (
              <div
                key={item.id}
                className="border-2 border-[var(--ink)] bg-[var(--paper)] p-4 flex gap-4 hard-shadow"
              >
                <EvidenceThumb
                  src={item.image_url}
                  alt={item.title}
                  category={item.category}
                  className="h-24 w-24 shrink-0"
                />
                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="font-mono-label text-[var(--ink)]/70">
                    {item.type.toUpperCase()} · {item.id} · {item.status.toUpperCase()}
                  </div>
                  <div className="font-display text-2xl leading-none truncate">
                    {sanitizePublicCopy(item.title)}
                  </div>
                  <div className="font-mono-label text-[var(--ink)]/75">
                    {formatPublicPlace(item.zone)} · {formatShortTime(item.timestamp)}
                  </div>
                  {item.matching_status === "unavailable" && <p className="text-sm">Report saved. Match suggestions are temporarily unavailable.</p>}
                  {matches.filter((match) => match.lost_id === item.id && match.status !== "rejected").map((match) => (
                    <Link key={match.id} href={"/verify/" + encodeURIComponent(match.id)} className="block underline">
                      {match.status === "verified" ? "View pickup pass" : "Review possible match " + match.found_id}
                    </Link>
                  ))}
                  <Link
                    href={`/matches?from=${encodeURIComponent(item.id)}`}
                    className="inline-block font-mono-label font-semibold underline pt-1"
                  >
                    VIEW LEADS →
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* RECENTLY VIEWED Section */}
      <section className="space-y-4 border-t-[3px] border-[var(--ink)] pt-8">
        <h2 className="font-display text-3xl sm:text-4xl leading-none text-[var(--ink)]">
          RECENTLY VIEWED
        </h2>

        {recentlyViewed.length === 0 ? (
          <div className="border-2 border-dashed border-[var(--ink)] bg-[var(--paper)] p-8 text-center">
            <p className="text-sm font-medium text-[var(--ink)]/80">
              Nothing here yet. Report an item and it will wait for you here.
            </p>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            {recentlyViewed.map((item) => (
              <div
                key={item.id}
                className="border-2 border-[var(--ink)] bg-[var(--paper)] p-4 flex gap-4"
              >
                <EvidenceThumb
                  src={item.image_url}
                  alt={item.title}
                  category={item.category}
                  className="h-20 w-24 shrink-0"
                />
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="font-mono-label text-[var(--ink)]/70">
                    {item.id}
                  </div>
                  <div className="font-display text-2xl leading-none truncate">
                    {sanitizePublicCopy(item.title)}
                  </div>
                  <div className="font-mono-label text-[var(--ink)]/70">
                    {formatPublicPlace(item.zone)}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
