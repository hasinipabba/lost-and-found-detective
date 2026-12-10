import { callLLM, hasGeminiKey } from "../llm";
import { logAgent } from "../storage";
import { ITEM_CATEGORIES } from "../zones";
import { ItemCategory } from "../types";

export interface VisionExtraction {
  category: ItemCategory;
  title: string;
  color: string;
  brand: string;
  public_description: string;
  private_details: string[];
  contains_personal_info: boolean;
  confidence: number;
  used_fallback?: boolean;
}

/**
 * Redacts phone numbers, emails, and numeric IDs from public descriptions.
 */
function scrubPersonalInfo(text: string): { cleaned: string; foundPii: boolean } {
  let foundPii = false;
  let cleaned = text;

  const patterns: RegExp[] = [
    /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi, // email
    /\b(?:\+?\d[\d\s-]{7,}\d)\b/g, // phone or long ID numbers
    /\b(?:ID|Roll|Reg|Student)\s*(?:No|Number|#|:)?\s*[A-Z0-9-]{4,}\b/gi,
  ];

  for (const re of patterns) {
    if (re.test(cleaned)) {
      foundPii = true;
      cleaned = cleaned.replace(re, "[REDACTED]");
    }
  }
  return { cleaned, foundPii };
}

function inferCategoryFromText(text: string, hint?: string): ItemCategory {
  const haystack = `${hint ?? ""} ${text}`.toLowerCase();
  if (/(id card|badge|lanyard|student card|smart card)/.test(haystack)) return "ID card";
  if (/(wallet|purse|bifold|cardholder)/.test(haystack)) return "wallet";
  if (/(phone|iphone|samsung|galaxy|pixel|android|smartphone)/.test(haystack)) return "phone";
  if (/(earbud|airpod|headphone|pods|jbl|sony wf)/.test(haystack)) return "earbuds";
  if (/(bottle|flask|hydro|milton|cello|thermos)/.test(haystack)) return "water bottle";
  if (/(charger|adapter|cable|power brick|usb-c|anker|magsafe)/.test(haystack)) return "charger";
  if (/(key|keys|keychain|fob|keyring)/.test(haystack)) return "keys";
  if (/(backpack|bag|rucksack|jansport|wildcraft)/.test(haystack)) return "backpack";
  return "wallet";
}

function inferColorFromText(text: string): string {
  const colors = [
    "navy blue",
    "olive green",
    "dark blue",
    "tan brown",
    "navy",
    "black",
    "white",
    "silver",
    "blue",
    "red",
    "green",
    "brown",
    "gray",
    "grey",
    "yellow",
    "pink",
  ];
  const primaryClause = (text.split(/[.;\n]+/)[0] || text).toLowerCase();
  for (const c of colors) {
    if (primaryClause.includes(c)) return c;
  }
  const fullLower = text.toLowerCase();
  for (const c of colors) {
    if (fullLower.includes(c)) return c;
  }
  return "dark";
}

function inferBrandFromText(text: string): string {
  const brands = [
    "Apple",
    "Samsung",
    "Sony",
    "JBL",
    "Hydro Flask",
    "Milton",
    "Cello",
    "JanSport",
    "Wildcraft",
    "Anker",
    "Fossil",
    "Tommy Hilfiger",
    "Honda",
    "Godrej",
    "Nike",
    "Woodland",
  ];
  const lower = text.toLowerCase();
  for (const b of brands) {
    if (lower.includes(b.toLowerCase())) return b;
  }
  return "Unbranded";
}

function fallbackVisionExtract(description: string, categoryHint?: string): VisionExtraction {
  const category = inferCategoryFromText(description, categoryHint);
  const color = inferColorFromText(description);
  const brand = inferBrandFromText(description);
  const { cleaned, foundPii } = scrubPersonalInfo(description || `${color} ${category}`);
  const containsPersonalInfo = foundPii || category === "ID card";

  const sentences = cleaned
    .split(/[.;\n]+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 4);

  const privateDetails: string[] = [];
  if (sentences.length > 1) {
    // Clauses after the first sentence hold specific distinguishing clues — seal them!
    for (const s of sentences.slice(1, 5)) {
      privateDetails.push(s);
    }
  }
  while (privateDetails.length < 3) {
    const defaults = [
      `Distinctive wear mark or scuff on the ${category}`,
      `Specific item or tag kept inside/attached to the ${color} ${category}`,
      `Unique sticker, label, or clasp detail on the ${category}`,
    ];
    privateDetails.push(defaults[privateDetails.length]);
  }

  const titleBrand = brand !== "Unbranded" ? `${brand} ` : "";
  const title = `${color.charAt(0).toUpperCase() + color.slice(1)} ${titleBrand}${category}`;

  // Public description keeps only the first general sentence (never exposing sealed clue sentences)
  const firstClause = sentences[0] ?? `${title} reported on campus.`;
  const safePublic =
    sentences.length > 1
      ? `${firstClause}.`
      : `${title} reported on campus (distinguishing clues sealed for ownership verification).`;

  return {
    category,
    title,
    color,
    brand,
    public_description: safePublic,
    private_details: privateDetails.slice(0, 5),
    contains_personal_info: containsPersonalInfo,
    confidence: 0.72,
    used_fallback: true,
  };
}

/**
 * Vision Agent: analyzes uploaded image + optional description text to extract structured item metadata
 * while protecting personal information and separating public vs private verification clues.
 */
export async function runVisionAgent(input: {
  description?: string;
  imageBase64?: string;
  categoryHint?: string;
}): Promise<VisionExtraction> {
  const desc = (input.description ?? "").trim();
  await logAgent(
    "Vision",
    `Inspecting submission (${input.imageBase64 ? "photo + text" : "text-only"}) to extract evidence fields.`
  );

  if (!hasGeminiKey()) {
    const fallback = fallbackVisionExtract(desc, input.categoryHint);
    await logAgent(
      "Vision",
      `GEMINI_API_KEY absent; used deterministic fallback extractor -> ${fallback.category} (${fallback.title}).`
    );
    return fallback;
  }

  const systemPrompt = `You are the Vision Agent for a campus Lost & Found Detective system.
Analyze the provided image (if any) and text description.
Return strictly valid JSON with exact keys:
{
  "category": one of ${JSON.stringify(ITEM_CATEGORIES)},
  "title": short concise 3-6 word item title without personal names,
  "color": primary color(s),
  "brand": brand name or "Unbranded" if not visible/stated,
  "public_description": 1-2 sentence public description ONLY listing clearly visible general traits. NEVER put names, phone numbers, emails, or ID numbers in public_description,
  "private_details": array of 3 to 5 small, specific details ONLY visible closely or known to the true owner (e.g. stickers, scratches, inside contents, keychain charms, marks). Only list details actually visible in the image or explicitly stated in the user text,
  "contains_personal_info": boolean (true if ID card, name, student number, card number, or personal info is visible/mentioned),
  "confidence": number between 0 and 1
}`;

  const userPrompt = `User description: ${desc || "(none provided)"}\nCategory hint: ${input.categoryHint || "(none)"}`;

  try {
    const parsed = await callLLM<Partial<VisionExtraction>>(
      systemPrompt,
      userPrompt,
      input.imageBase64
    );

    const validCategory = ITEM_CATEGORIES.includes(parsed.category as ItemCategory)
      ? (parsed.category as ItemCategory)
      : inferCategoryFromText(desc, input.categoryHint);

    const { cleaned, foundPii } = scrubPersonalInfo(
      parsed.public_description || desc || `${parsed.color ?? ""} ${validCategory}`.trim()
    );

    const privateList = Array.isArray(parsed.private_details)
      ? parsed.private_details.map(String).filter(Boolean).slice(0, 5)
      : [];

    const result: VisionExtraction = {
      category: validCategory,
      title: (parsed.title || `${parsed.color || ""} ${validCategory}`).trim(),
      color: (parsed.color || inferColorFromText(desc)).trim(),
      brand: (parsed.brand || inferBrandFromText(desc)).trim(),
      public_description: cleaned,
      private_details:
        privateList.length >= 3
          ? privateList
          : fallbackVisionExtract(desc, validCategory).private_details,
      contains_personal_info: Boolean(parsed.contains_personal_info) || foundPii || validCategory === "ID card",
      confidence: typeof parsed.confidence === "number" ? Math.min(1, Math.max(0, parsed.confidence)) : 0.85,
      used_fallback: false,
    };

    await logAgent(
      "Vision",
      `Extracted ${result.category}: "${result.title}" (brand: ${result.brand}, color: ${result.color}, PII=${result.contains_personal_info}, conf=${Math.round(result.confidence * 100)}%).`
    );
    return result;
  } catch (error) {
    const fallback = fallbackVisionExtract(desc, input.categoryHint);
    await logAgent(
      "Vision",
      `Gemini call failed (${error instanceof Error ? error.message : "error"}); fell back to local extractor -> "${fallback.title}".`
    );
    return fallback;
  }
}
