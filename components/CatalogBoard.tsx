"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { EvidenceThumb } from "@/components/EvidenceThumb";
import { ArrowRightIcon } from "@/components/Icons";
import { SkeletonBlock } from "@/components/MotionPrimitives";
import { formatPublicPlace, formatShortTime, sanitizePublicCopy } from "@/lib/places";
import { ITEM_CATEGORIES } from "@/lib/zones";
import { Item } from "@/lib/types";

type PublicItem = Omit<Item, "private_details">;

function CatalogBoardInner({ itemType }: { itemType: "found" | "lost" }) {
  const searchParams = useSearchParams();
  const highlightId = searchParams.get("highlight");

  const [items, setItems] = useState<PublicItem[]>([]);
  const [categoryFilter, setCategoryFilter] = useState<string>("ALL");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`/api/items?type=${itemType}`, { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => setItems(d.items ?? []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [itemType]);

  function rememberViewed(id: string) {
    if (typeof window === "undefined") return;
    try {
      const prev = JSON.parse(localStorage.getItem("lfd_recent_viewed") || "[]") as string[];
      localStorage.setItem(
        "lfd_recent_viewed",
        JSON.stringify([id, ...prev.filter((x) => x !== id)].slice(0, 8))
      );
    } catch {}
  }

  const q = searchQuery.trim().toLowerCase();
  const filtered = items
    .filter((i) => (categoryFilter === "ALL" ? true : i.category === categoryFilter))
    .filter((i) => {
      if (!q) return true;
      return `${i.id} ${i.title} ${i.brand} ${i.color} ${i.public_description} ${formatPublicPlace(i.zone)}`
        .toLowerCase()
        .includes(q);
    })
    .sort((a, b) => {
      if (highlightId && a.id === highlightId) return -1;
      if (highlightId && b.id === highlightId) return 1;
      return 0;
    });

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 py-10 space-y-8">
      <div className="border-b-[3px] border-[var(--ink)] pb-5 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div className="font-mono-label text-[var(--ink)]/75">
            PUBLIC {itemType.toUpperCase()} BOARD · ID CARDS BLURRED AUTOMATICALLY
          </div>
          <h1 className="font-display hero-shadow text-5xl sm:text-7xl leading-[0.88] text-[var(--ink)] mt-1">
            {itemType === "found" ? "FOUND ITEMS." : "LOST ITEMS."}
          </h1>
        </div>

        <Link
          href={`/help-me-find-it?type=${itemType}`}
          className="hard-press inline-flex items-center gap-2 border-2 border-[var(--ink)] bg-[var(--accent)] px-4 py-2.5 font-mono-label font-semibold text-[var(--ink)] shrink-0"
        >
          <span>REPORT {itemType.toUpperCase()}</span>
          <ArrowRightIcon className="w-4 h-4" />
        </Link>
      </div>

      {/* Search + Category Filter Strip */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row gap-3">
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={`Search ${itemType} items by description, brand, colour, or place...`}
            aria-label={`Search ${itemType} items`}
            className="flex-1 border-2 border-[var(--ink)] bg-[var(--paper)] px-4 py-2.5 text-sm text-[var(--ink)] placeholder:text-[var(--ink)]/45 focus:outline-none focus:bg-[var(--accent)]/15"
          />
          {highlightId && (
            <Link
              href={`/${itemType}`}
              className="border-2 border-[var(--ink)] bg-[var(--accent)] px-4 py-2.5 font-mono-label font-semibold text-[var(--ink)] flex items-center justify-center"
            >
              CLEAR HIGHLIGHT ({highlightId})
            </Link>
          )}
        </div>

        <div className="flex flex-wrap border-2 border-[var(--ink)] w-fit bg-[var(--paper)]">
          <button
            type="button"
            onClick={() => setCategoryFilter("ALL")}
            className={`border-r-2 border-[var(--ink)] px-3 py-1.5 font-mono-label font-semibold ${
              categoryFilter === "ALL"
                ? "bg-[var(--ink)] text-[var(--paper)]"
                : "hover:bg-[var(--accent)]/25"
            }`}
          >
            ALL
          </button>
          {ITEM_CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={`border-r-2 last:border-r-0 border-[var(--ink)] px-3 py-1.5 font-mono-label font-semibold ${
                categoryFilter === cat
                  ? "bg-[var(--ink)] text-[var(--paper)]"
                  : "hover:bg-[var(--accent)]/25"
              }`}
            >
              {cat.toUpperCase()}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2, 3, 4, 5].map((n) => (
            <SkeletonBlock key={n} className="h-64 w-full" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="border-2 border-dashed border-[var(--ink)] p-10 text-center font-mono-label">
          NO {itemType.toUpperCase()} ITEMS MATCH THIS SEARCH.
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((item) => {
            const isHighlighted = highlightId === item.id;
            return (
              <article
                key={item.id}
                className={`border-2 border-[var(--ink)] flex flex-col justify-between hard-shadow ${
                  isHighlighted ? "bg-[var(--accent)]/25" : "bg-[var(--paper)]"
                }`}
              >
                <div className="p-4 space-y-3">
                  {isHighlighted && (
                    <div className="border border-[var(--ink)] bg-[var(--accent)] px-2.5 py-1 font-mono-label font-semibold text-[var(--ink)]">
                      SELECTED FOUND REPORT · OWNER CLAIM CHECK REQUIRED
                    </div>
                  )}
                  <EvidenceThumb
                    src={item.image_url}
                    alt={item.title}
                    category={item.category}
                    className="h-36 w-full"
                  />
                  <div className="flex items-center justify-between font-mono-label text-[11px]">
                    <span className="border border-[var(--ink)] bg-[var(--accent)]/40 px-2 py-0.5 font-semibold">
                      {item.id} · {item.category.toUpperCase()}
                    </span>
                    <span
                      className={
                        item.status === "claimed"
                          ? "bg-[var(--green)] border border-[var(--ink)] px-2 py-0.5 font-semibold"
                          : "text-[var(--ink)]/70"
                      }
                    >
                      {item.status.toUpperCase()}
                    </span>
                  </div>
                  <h2 className="font-display text-3xl leading-none text-[var(--ink)]">
                    {sanitizePublicCopy(item.title)}
                  </h2>
                  <p className="text-xs text-[var(--ink)]/85 leading-relaxed line-clamp-2">
                    {sanitizePublicCopy(item.public_description)}
                  </p>
                </div>

                <div className="border-t-2 border-[var(--ink)] px-4 py-2.5 flex items-center justify-between font-mono-label text-[11px]">
                  <span>
                    {formatPublicPlace(item.zone)} · {formatShortTime(item.timestamp)}
                  </span>
                  <Link
                    href="/matches"
                    onClick={() => rememberViewed(item.id)}
                    className="font-semibold underline"
                  >
                    MATCHES →
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function CatalogBoard({ itemType }: { itemType: "found" | "lost" }) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-6xl px-4 py-10">
          <SkeletonBlock className="h-64 w-full" />
        </div>
      }
    >
      <CatalogBoardInner itemType={itemType} />
    </Suspense>
  );
}
