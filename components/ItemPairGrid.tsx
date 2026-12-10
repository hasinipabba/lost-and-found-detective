"use client";

import React from "react";
import { EvidenceThumb } from "@/components/EvidenceThumb";
import { formatPublicPlace, formatShortTime, sanitizePublicCopy } from "@/lib/places";
import { Item } from "@/lib/types";

export type PublicItem = Omit<Item, "private_details" | "reporter_name">;

interface ItemPairGridProps {
  lostItem: PublicItem;
  foundItem: PublicItem;
  foundLabel?: string;
  className?: string;
}

/**
 * Shared side-by-side Lost vs Found card grid used in Matches and Verify pages.
 */
export function ItemPairGrid({
  lostItem,
  foundItem,
  foundLabel = "FOUND ITEM",
  className = "",
}: ItemPairGridProps) {
  const pairs = [
    { tag: "LOST REPORT", item: lostItem },
    { tag: foundLabel, item: foundItem },
  ];

  return (
    <div
      className={`grid md:grid-cols-2 divide-y-2 md:divide-y-0 md:divide-x-2 divide-[var(--ink)] ${className}`}
    >
      {pairs.map(({ tag, item }) => (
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
  );
}
