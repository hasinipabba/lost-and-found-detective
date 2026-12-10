import { CampusZone, ItemCategory } from "./types";

export const CAMPUS_ZONES: CampusZone[] = [
  "Library",
  "Canteen",
  "Main Block",
  "Parking",
  "Sports Ground",
  "Hostel Gate",
];

export const ITEM_CATEGORIES: ItemCategory[] = [
  "ID card",
  "wallet",
  "phone",
  "earbuds",
  "water bottle",
  "charger",
  "keys",
  "backpack",
];

/**
 * Campus adjacency graph: zones within a short walk of each other.
 * Used by the Matcher Agent for location closeness scoring.
 */
export const ZONE_ADJACENCY: Record<CampusZone, CampusZone[]> = {
  Library: ["Main Block", "Canteen"],
  Canteen: ["Library", "Main Block", "Hostel Gate"],
  "Main Block": ["Library", "Canteen", "Parking", "Sports Ground"],
  Parking: ["Main Block", "Sports Ground"],
  "Sports Ground": ["Main Block", "Parking", "Hostel Gate"],
  "Hostel Gate": ["Canteen", "Sports Ground"],
};

export function areZonesAdjacent(a: CampusZone, b: CampusZone): boolean {
  if (a === b) return false;
  return ZONE_ADJACENCY[a]?.includes(b) ?? false;
}
