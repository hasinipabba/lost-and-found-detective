import { logAgent } from "../storage";
import { Item } from "../types";

/**
 * Generates a non-revealing verification question from a private detail clue.
 */
function fallbackQuestionForDetail(
  detail: string,
  index: number,
  category: string,
  used: Set<string>
): string {
  const lower = detail.toLowerCase();
  const candidates: string[] = [];

  if (/(coin|zipper|compartment|slot|pocket)/.test(lower)) {
    candidates.push(`Describe any inner compartment, zipper, or hidden pocket inside the ${category}.`);
  }
  if (/(rupee|bill|cash|note|money|currency)/.test(lower)) {
    candidates.push(`Is there any folded cash, note, or receipt inside the ${category}? Mention the approximate detail.`);
  }
  if (/(transit|metro|bus|gym|membership|card|pass)/.test(lower)) {
    candidates.push(`Name any specific card, transit pass, or membership card kept inside the ${category}.`);
  }
  if (/(sticker|decal|pin|charm|logo|patch|smiley)/.test(lower)) {
    candidates.push("Describe any sticker, pin, decal, or charm on the item and where it is located.");
  }
  if (/(scratch|dent|crack|scuff|bent|chipped|rust|crooked|loose)/.test(lower)) {
    candidates.push("Describe any specific physical wear, dent, crack, or damage on the item.");
  }
  if (/(initial|written|marker|pencil|sharpie|name|number|stamped|engraved|serial)/.test(lower)) {
    candidates.push("Are there any handwritten initials, numbers, or markings on it? If so, what do they say?");
  }
  if (/(wallpaper|lock screen)/.test(lower)) {
    candidates.push("What image or photo is shown on the lock screen wallpaper?");
  }
  if (/(strap|cord|tie|band|tape|bumper|cap|tip|lanyard)/.test(lower)) {
    candidates.push("Describe any custom strap, cable tie, tape, replacement part, or accessory attached to it.");
  }

  candidates.push(
    `What distinguishing mark or personal customization would only the owner of this ${category} know?`,
    `Describe one hidden or secondary detail inside/underneath this ${category}.`,
    `Mention one minor flaw, tag, or accessory associated with this ${category}.`
  );

  for (const q of candidates) {
    if (!used.has(q)) {
      used.add(q);
      return q;
    }
  }
  return candidates[index % candidates.length];
}

/**
 * Task A: Generates 3 ownership verification questions from private_details
 * without revealing answers or relying on public_description.
 */
export async function generateVerificationQuestions(foundItem: Item): Promise<string[]> {
  await logAgent(
    "Verifier",
    `Task A: Drafting 3 ownership challenge questions for ${foundItem.id} using ${foundItem.private_details.length} private clues.`
  );

  const clues =
    foundItem.private_details.length > 0
      ? foundItem.private_details.slice(0, 3)
      : [
          `Specific wear or mark on ${foundItem.category}`,
          `Unique attachment or accessory on ${foundItem.category}`,
          `Distinctive hidden content or marking`,
        ];

  const used = new Set<string>();
  return clues.map((clue, idx) => fallbackQuestionForDetail(clue, idx, foundItem.category, used));
}

function normalizeTokens(text: string): string[] {
  const stop = new Set([
    "the",
    "and",
    "with",
    "near",
    "inside",
    "there",
    "small",
    "one",
    "has",
    "have",
    "its",
    "on",
    "in",
    "at",
    "to",
    "of",
    "a",
    "an",
    "is",
  ]);
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length >= 2 && !stop.has(w));
}

function fuzzyWordMatch(a: string, b: string): boolean {
  if (a === b) return true;
  if (a.length >= 4 && b.length >= 4 && (a.startsWith(b.slice(0, 4)) || b.startsWith(a.slice(0, 4)))) {
    return true;
  }
  // Simple Levenshtein <= 1 for short typos (length >= 4)
  if (Math.abs(a.length - b.length) > 1 || a.length < 4) return false;
  let diffs = 0;
  let i = 0;
  let j = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) {
      i++;
      j++;
    } else {
      diffs++;
      if (diffs > 1) return false;
      if (a.length > b.length) i++;
      else if (b.length > a.length) j++;
      else {
        i++;
        j++;
      }
    }
  }
  return true;
}

function fallbackJudgeAnswers(
  privateDetails: string[],
  answers: string[]
): { correct_count: number; per_question: boolean[]; summary: string } {
  const perQuestion = answers.map((answer, index) => {
    const answerTokens = new Set(normalizeTokens(answer));
    const clueTokens = new Set(normalizeTokens(privateDetails[index] ?? ""));
    if (clueTokens.size === 0) return false;
    const remaining = [...answerTokens];
    let hits = 0;
    for (const clueToken of clueTokens) {
      const matchIndex = remaining.findIndex((token) => fuzzyWordMatch(token, clueToken));
      if (matchIndex === -1) continue;
      remaining.splice(matchIndex, 1);
      hits++;
    }
    return hits >= Math.min(clueTokens.size, Math.max(2, Math.ceil(clueTokens.size / 2)));
  });

  const correctCount = perQuestion.filter(Boolean).length;
  return {
    correct_count: correctCount,
    per_question: perQuestion,
    summary:
      correctCount >= 2
        ? `Ownership confirmed (${correctCount}/3 private clues matched).`
        : `Insufficient match (${correctCount}/3 private clues matched; at least 2 required).`,
  };
}

export interface VerificationJudgement {
  correct_count: number;
  passed: boolean;
  summary: string;
}

/**
 * Task B: Judges the claimant's 3 answers against private_details.
 * Accepts paraphrases and minor spelling differences. Verified needs >= 2 of 3.
 * Never reveals the correct answers.
 */
export async function judgeVerificationAnswers(
  foundItem: Item,
  questions: string[],
  answers: string[]
): Promise<VerificationJudgement> {
  await logAgent(
    "Verifier",
    `Task B: Evaluating ${answers.length} claimant answers against private evidence for ${foundItem.id}.`
  );

  if (questions.length !== answers.length) {
    return { correct_count: 0, passed: false, summary: "Incomplete challenge." };
  }
  const result = fallbackJudgeAnswers(foundItem.private_details, answers);
  return { correct_count: result.correct_count, passed: result.correct_count >= 2, summary: result.summary };
}
