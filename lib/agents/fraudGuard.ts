import { logAgent } from "../storage";
import { Item, StoreData } from "../types";

export interface FraudCheckInput {
  store: StoreData;
  matchId: string;
  foundItem: Item;
  claimantName: string;
  answers: string[];
  correctCount: number;
}

/**
 * Fraud Guard (plain code, NO LLM):
 * Flags a claimant if:
 * 1. They fail twice on the same item/match
 * 2. They make more than 3 claims in an hour
 * 3. Their answers match only the public description
 */
export async function runFraudGuard(input: FraudCheckInput): Promise<string[]> {
  const flags: string[] = [];
  const { store, matchId, foundItem, claimantName, answers, correctCount } = input;
  const normalizedClaimant = claimantName.trim().toLowerCase() || "anonymous";

  // 1. Failed twice on the same item/match (ignore draft questions with 0 answers)
  const priorFailedOnItem = store.verifications.filter((v) => {
    if (v.answers.length === 0) return false;
    const m = store.matches.find((mx) => mx.id === v.match_id);
    const sameTarget = v.match_id === matchId || m?.found_id === foundItem.id;
    const sameClaimant = (v.claimant_name ?? "anonymous").trim().toLowerCase() === normalizedClaimant;
    return sameTarget && sameClaimant && v.correct_count < 2;
  }).length;

  const totalFailedOnItem = priorFailedOnItem + (correctCount < 2 ? 1 : 0);
  if (totalFailedOnItem >= 2) {
    const flag = `Repeated failed verification (${totalFailedOnItem} failed attempts on item ${foundItem.id})`;
    flags.push(flag);
    await logAgent("FraudGuard", `FLAG: ${flag} by "${claimantName}".`);
  }

  // 2. More than 3 claims in the last hour
  const oneHourAgo = Date.now() - 3600 * 1000;
  const recentClaimsCount =
    store.verifications.filter((v) => {
      if (v.answers.length === 0) return false;
      const nameMatch = (v.claimant_name ?? "anonymous").trim().toLowerCase() === normalizedClaimant;
      const ts = v.created_at ? new Date(v.created_at).getTime() : 0;
      return nameMatch && ts >= oneHourAgo;
    }).length + 1;

  if (recentClaimsCount > 3) {
    const flag = `High-frequency claiming (${recentClaimsCount} claim attempts within 1 hour by "${claimantName}")`;
    flags.push(flag);
    await logAgent("FraudGuard", `FLAG: ${flag}.`);
  }

  // 3. Answers match ONLY the public description (and failed private check)
  if (correctCount < 2) {
    const publicWords = new Set(
      `${foundItem.title} ${foundItem.color} ${foundItem.brand} ${foundItem.public_description} ${foundItem.zone}`
        .toLowerCase()
        .replace(/[^a-z0-9\s]/g, " ")
        .split(/\s+/)
        .filter((w) => w.length >= 4)
    );

    const answerWords = answers
      .join(" ")
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, " ")
      .split(/\s+/)
      .filter((w) => w.length >= 4);

    if (answerWords.length >= 3) {
      const publicHits = answerWords.filter((w) => publicWords.has(w)).length;
      const publicRatio = publicHits / answerWords.length;
      if (publicHits >= 2 && publicRatio >= 0.45 && correctCount === 0) {
        const flag = `Answers echo public listing details without matching private clues`;
        flags.push(flag);
        await logAgent("FraudGuard", `FLAG: ${flag} on ${foundItem.id}.`);
      }
    }
  }

  if (flags.length === 0) {
    await logAgent("FraudGuard", `Clean check for "${claimantName}" on ${foundItem.id} (0 fraud flags).`);
  }

  return flags;
}
