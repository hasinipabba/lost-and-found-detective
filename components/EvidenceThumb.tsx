"use client";

import React from "react";

interface EvidenceThumbProps {
  src: string;
  alt: string;
  category: string;
  className?: string;
}

/**
 * Displays an item image with square 2px ink borders and automatic ID-card privacy blur.
 */
export function EvidenceThumb({
  src,
  alt,
  category,
  className = "h-28 w-full",
}: EvidenceThumbProps) {
  const isIdCard = category === "ID card";

  return (
    <div
      className={`relative overflow-hidden border-2 border-[var(--ink)] bg-[var(--ink)] ${className}`}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src || "/items/wallet-black.svg"}
        alt={alt}
        className={`h-full w-full object-cover ${
          isIdCard ? "blur-md scale-110 opacity-75" : ""
        }`}
      />
      {isIdCard && (
        <div className="absolute inset-0 flex items-center justify-center bg-[var(--ink)]/55 p-1.5 text-center">
          <span className="border-2 border-[var(--ink)] bg-[var(--accent)] px-2 py-0.5 font-mono-label font-semibold text-[var(--ink)] whitespace-nowrap">
            ID BLURRED
          </span>
        </div>
      )}
    </div>
  );
}
