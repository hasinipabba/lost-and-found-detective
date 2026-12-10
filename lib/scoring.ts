import { Item } from "./types";
import { areZonesAdjacent } from "./zones";

export interface ScoreBreakdown {
  total: number;
  categoryScore: number;
  textScore: number;
  locationScore: number;
  timeScore: number;
  hoursDiff: number;
}

const STOP_WORDS = new Set([
  "the",
  "and",
  "with",
  "near",
  "from",
  "that",
  "this",
  "left",
  "found",
  "lost",
  "item",
  "card",
  "inside",
  "small",
  "black",
  "campus",
  "between",
  "beside",
]);

function tokenize(text: string): Set<string> {
  return new Set(
    text
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, " ")
      .split(/\s+/)
      .filter((w) => w.length >= 2 && !STOP_WORDS.has(w))
  );
}

/**
 * Shared deterministic scoring (40 text / 25 category / 20 location / 15 time).
 * Safe for both server agents and client UI score-breakdown views.
 */
export function scorePair(
  lost: Omit<Item, "private_details" | "reporter_name">,
  found: Omit<Item, "private_details" | "reporter_name">
): ScoreBreakdown {
  if (lost.category !== found.category) {
    return {
      total: 0,
      categoryScore: 0,
      textScore: 0,
      locationScore: 0,
      timeScore: 0,
      hoursDiff: 0,
    };
  }

  const categoryScore = 25;

  const lostTokens = tokenize(
    `${lost.title} ${lost.public_description} ${lost.color} ${lost.brand}`
  );
  const foundTokens = tokenize(
    `${found.title} ${found.public_description} ${found.color} ${found.brand}`
  );

  let overlap = 0;
  for (const t of lostTokens) {
    if (foundTokens.has(t)) overlap++;
  }
  const unionSize = new Set([...lostTokens, ...foundTokens]).size || 1;
  const jaccard = overlap / unionSize;

  const colorMatch =
    lost.color.toLowerCase() === found.color.toLowerCase() ||
    lost.color.toLowerCase().includes(found.color.toLowerCase()) ||
    found.color.toLowerCase().includes(lost.color.toLowerCase())
      ? 1
      : 0;

  const brandKnown =
    lost.brand.toLowerCase() !== "unknown" &&
    lost.brand.toLowerCase() !== "unbranded" &&
    found.brand.toLowerCase() !== "unknown" &&
    found.brand.toLowerCase() !== "unbranded";

  const brandMatch =
    brandKnown &&
    (lost.brand.toLowerCase() === found.brand.toLowerCase() ||
      lost.brand.toLowerCase().includes(found.brand.toLowerCase()) ||
      found.brand.toLowerCase().includes(lost.brand.toLowerCase()))
      ? 1
      : 0;

  const lexicalPart = Math.min(20, Math.round(jaccard * 52));
  const textScore = Math.min(40, lexicalPart + colorMatch * 10 + brandMatch * 10);

  let locationScore = 0;
  if (lost.zone === found.zone) {
    locationScore = 20;
  } else if (areZonesAdjacent(lost.zone, found.zone)) {
    locationScore = 10;
  }

  const lostMs = new Date(lost.timestamp).getTime();
  const foundMs = new Date(found.timestamp).getTime();
  const hoursDiff = (foundMs - lostMs) / (1000 * 3600);

  let timeScore = 0;
  if (hoursDiff >= 0 && hoursDiff <= 24) {
    timeScore = 15;
  } else if (hoursDiff > 24 && hoursDiff <= 120) {
    timeScore = Math.max(1, Math.round(15 * (1 - (hoursDiff - 24) / 96)));
  } else if (hoursDiff < 0 && hoursDiff >= -3) {
    timeScore = 8;
  }

  return {
    total: Math.min(100, categoryScore + textScore + locationScore + timeScore),
    categoryScore,
    textScore,
    locationScore,
    timeScore,
    hoursDiff,
  };
}
