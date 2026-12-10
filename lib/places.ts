import { CampusZone } from "./types";

/**
 * Campus-aligned place labels matching the 6 core campus zones.
 */
export const PUBLIC_PLACE_LABEL: Record<CampusZone, string> = {
  Library: "Library",
  Canteen: "Canteen",
  "Main Block": "Main Block",
  Parking: "Parking",
  "Sports Ground": "Sports Ground",
  "Hostel Gate": "Hostel Gate",
};

export function formatPublicPlace(zone: string): string {
  return PUBLIC_PLACE_LABEL[zone as CampusZone] ?? zone;
}

/**
 * Formats an ISO timestamp into compact clock text for the live board.
 */
export function formatShortTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "RECENT";
  return d.toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
}

/**
 * Preserves authentic campus terminology while trimming extra whitespace.
 */
export function sanitizePublicCopy(text: string): string {
  return text.trim();
}
