import React from "react";

interface IconProps {
  className?: string;
}

/**
 * 28px crosshair brand mark: ink/paper lines with --accent center dot.
 */
export function CrosshairLogo({
  size = 28,
  lineColor = "var(--ink)",
  dotColor = "var(--accent)",
  className = "",
}: {
  size?: number;
  lineColor?: string;
  dotColor?: string;
  className?: string;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 28 28"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <circle cx="14" cy="14" r="9.5" stroke={lineColor} strokeWidth="2" />
      <line x1="14" y1="1" x2="14" y2="7" stroke={lineColor} strokeWidth="2" />
      <line x1="14" y1="21" x2="14" y2="27" stroke={lineColor} strokeWidth="2" />
      <line x1="1" y1="14" x2="7" y2="14" stroke={lineColor} strokeWidth="2" />
      <line x1="21" y1="14" x2="27" y2="14" stroke={lineColor} strokeWidth="2" />
      <circle cx="14" cy="14" r="3" fill={dotColor} />
    </svg>
  );
}

export function SearchIcon({ className = "w-4 h-4" }: IconProps) {
  return (
    <svg viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
      <circle cx="8.5" cy="8.5" r="5.5" stroke="currentColor" strokeWidth="2" />
      <line x1="12.5" y1="12.5" x2="17.5" y2="17.5" stroke="currentColor" strokeWidth="2" />
    </svg>
  );
}

export function AccountIcon({ className = "w-4 h-4" }: IconProps) {
  return (
    <svg viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
      <circle cx="10" cy="6.5" r="3.2" stroke="currentColor" strokeWidth="2" />
      <path d="M3.5 17.5C3.5 14 6.4 12 10 12C13.6 12 16.5 14 16.5 17.5" stroke="currentColor" strokeWidth="2" />
    </svg>
  );
}

export function PulseIcon({ className = "w-4 h-4" }: IconProps) {
  return (
    <svg viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
      <polyline points="1,10 5,10 7.5,4 12,16 14.5,10 19,10" stroke="currentColor" strokeWidth="2" />
    </svg>
  );
}

export function ArrowRightIcon({ className = "w-4 h-4" }: IconProps) {
  return (
    <svg viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
      <line x1="3" y1="10" x2="16" y2="10" stroke="currentColor" strokeWidth="2" />
      <polyline points="11,5 16,10 11,15" stroke="currentColor" strokeWidth="2" />
    </svg>
  );
}

export function PauseIcon({ className = "w-4 h-4" }: IconProps) {
  return (
    <svg viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
      <rect x="4.5" y="3.5" width="3.5" height="13" fill="currentColor" />
      <rect x="12" y="3.5" width="3.5" height="13" fill="currentColor" />
    </svg>
  );
}

export function PlayIcon({ className = "w-4 h-4" }: IconProps) {
  return (
    <svg viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
      <polygon points="5,3 17,10 5,17" fill="currentColor" />
    </svg>
  );
}

export function CheckIcon({ className = "w-5 h-5" }: IconProps) {
  return (
    <svg viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
      <polyline points="3.5,10.5 8,15 16.5,5.5" stroke="currentColor" strokeWidth="2.5" />
    </svg>
  );
}

export function CategoryIcon({
  category,
  className = "w-4 h-4",
}: {
  category: string;
  className?: string;
}) {
  switch (category) {
    case "ID card":
    case "ID CARDS":
      return (
        <svg viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
          <rect x="2" y="4" width="16" height="12" stroke="currentColor" strokeWidth="2" />
          <circle cx="6.5" cy="9.5" r="1.8" stroke="currentColor" strokeWidth="1.6" />
          <line x1="10.5" y1="8.5" x2="15.5" y2="8.5" stroke="currentColor" strokeWidth="1.8" />
          <line x1="10.5" y1="12" x2="14.5" y2="12" stroke="currentColor" strokeWidth="1.8" />
        </svg>
      );
    case "wallet":
    case "WALLETS":
      return (
        <svg viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
          <rect x="2" y="4.5" width="16" height="11" stroke="currentColor" strokeWidth="2" />
          <rect x="12" y="8" width="6" height="4" stroke="currentColor" strokeWidth="1.8" />
        </svg>
      );
    case "phone":
    case "PHONES":
      return (
        <svg viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
          <rect x="5.5" y="2" width="9" height="16" stroke="currentColor" strokeWidth="2" />
          <line x1="8.5" y1="15" x2="11.5" y2="15" stroke="currentColor" strokeWidth="2" />
        </svg>
      );
    case "keys":
    case "KEYS":
      return (
        <svg viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
          <circle cx="6.5" cy="10" r="3.5" stroke="currentColor" strokeWidth="2" />
          <line x1="10" y1="10" x2="18" y2="10" stroke="currentColor" strokeWidth="2" />
          <line x1="15" y1="10" x2="15" y2="13.5" stroke="currentColor" strokeWidth="2" />
          <line x1="17.5" y1="10" x2="17.5" y2="13" stroke="currentColor" strokeWidth="2" />
        </svg>
      );
    case "backpack":
    case "BAGS":
      return (
        <svg viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
          <path d="M7 5V3.5C7 2.7 7.7 2 8.5 2H11.5C12.3 2 13 2.7 13 3.5V5" stroke="currentColor" strokeWidth="2" />
          <rect x="4" y="5" width="12" height="13" stroke="currentColor" strokeWidth="2" />
          <rect x="6.5" y="10.5" width="7" height="4.5" stroke="currentColor" strokeWidth="1.6" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
          <rect x="3" y="3" width="6" height="6" stroke="currentColor" strokeWidth="2" />
          <rect x="11" y="3" width="6" height="6" stroke="currentColor" strokeWidth="2" />
          <rect x="3" y="11" width="6" height="6" stroke="currentColor" strokeWidth="2" />
          <rect x="11" y="11" width="6" height="6" stroke="currentColor" strokeWidth="2" />
        </svg>
      );
  }
}
