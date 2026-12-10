"use client";

import React from "react";
import { Item } from "@/lib/types";
import { formatPublicPlace, sanitizePublicCopy } from "@/lib/places";

type PublicItem = Omit<Item, "private_details">;

/**
 * Full-width solid ink ticker scrolling left in a 40s linear loop, pausing on hover.
 */
export function TickerBand({ items }: { items: PublicItem[] }) {
  const chips =
    items.length > 0
      ? items.slice(0, 12).map((item) => ({
          id: item.id,
          label: `${sanitizePublicCopy(item.title).toUpperCase()} · ${formatPublicPlace(item.zone).toUpperCase()}`,
        }))
      : [
          { id: "1", label: "BLACK BIFOLD WALLET · CENTRAL LIBRARY" },
          { id: "2", label: "NAVY INSULATED BOTTLE · CENTRAL LIBRARY" },
          { id: "3", label: "SONY WIRELESS EARBUDS · CORNER CAFÉ" },
          { id: "4", label: "MOTORCYCLE KEYS · NORTH GARAGE" },
        ];

  const loopChips = [...chips, ...chips];

  return (
    <div className="ticker-wrap w-full overflow-hidden bg-[var(--ink)] text-[var(--paper)] border-y-[3px] border-[var(--ink)] py-3">
      <div className="ticker-track items-center">
        {loopChips.map((chip, idx) => (
          <div key={`${chip.id}-${idx}`} className="flex items-center shrink-0">
            <span className="font-mono-label whitespace-nowrap px-4">
              {chip.label}
            </span>
            <span
              className="inline-block w-2.5 h-2.5 bg-[var(--accent)] shrink-0"
              aria-hidden="true"
            />
          </div>
        ))}
      </div>
    </div>
  );
}
