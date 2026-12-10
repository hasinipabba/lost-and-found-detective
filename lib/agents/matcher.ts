import { decideBestMatchWithJev } from "../jev";
import { callLLM, hasGeminiKey } from "../llm";
import { scorePair, ScoreBreakdown } from "../scoring";
import { logAgent, updateStore } from "../storage";
import { Item, JevDecision, Match } from "../types";

export { scorePair };

function buildFallbackExplanation(
  lost: Item,
  found: Item,
  breakdown: ScoreBreakdown
): { reasons: string[]; doubts: string[] } {
  const reasons: string[] = [];
  const doubts: string[] = [];

  reasons.push(`Matching category: ${lost.category}`);

  if (lost.color.toLowerCase() === found.color.toLowerCase()) {
    reasons.push(`Same color reported (${found.color})`);
  } else {
    doubts.push(`Color wording differs (${lost.color} vs ${found.color})`);
  }

  if (
    lost.brand.toLowerCase() !== "unknown" &&
    lost.brand.toLowerCase() === found.brand.toLowerCase()
  ) {
    reasons.push(`Matching brand: ${found.brand}`);
  } else if (lost.brand !== found.brand) {
    doubts.push(`Brand mismatch or unconfirmed (${lost.brand} vs ${found.brand})`);
  }

  if (breakdown.locationScore === 20) {
    reasons.push(`Same campus zone: ${lost.zone}`);
  } else if (breakdown.locationScore === 10) {
    reasons.push(`Adjacent campus zones (${lost.zone} / ${found.zone})`);
    if (doubts.length < 2) doubts.push(`Found in neighboring zone (${found.zone}) rather than ${lost.zone}`);
  } else {
    if (doubts.length < 2) doubts.push(`Different zones (${lost.zone} vs ${found.zone})`);
  }

  if (breakdown.timeScore >= 12 && reasons.length < 4) {
    reasons.push(`Found ~${Math.max(1, Math.round(breakdown.hoursDiff))}h after loss`);
  } else if (breakdown.timeScore === 0 && doubts.length < 2) {
    doubts.push("Timestamp gap outside expected recovery window");
  }

  if (doubts.length === 0) {
    doubts.push("Ownership still requires private detail verification");
  }

  return {
    reasons: reasons.slice(0, 4),
    doubts: doubts.slice(0, 2),
  };
}

async function explainMatchWithLLM(
  lost: Item,
  found: Item,
  breakdown: ScoreBreakdown
): Promise<{ reasons: string[]; doubts: string[] }> {
  if (!hasGeminiKey()) {
    return buildFallbackExplanation(lost, found, breakdown);
  }

  const systemPrompt = `You are the Matcher Agent for a campus Lost & Found Detective system.
Compare a lost item report and a found item submission using ONLY their public fields.
Be honest and analytical — do NOT inflate or invent certainty.
Return strictly valid JSON:
{
  "reasons": array of 1 to 4 concise concrete matching reasons (max 4, short phrases),
  "doubts": array of 1 to 2 honest doubts or differences (max 2, short phrases)
}`;

  const userPrompt = JSON.stringify({
    score: breakdown.total,
    lost: {
      title: lost.title,
      category: lost.category,
      color: lost.color,
      brand: lost.brand,
      zone: lost.zone,
      timestamp: lost.timestamp,
      public_description: lost.public_description,
    },
    found: {
      title: found.title,
      category: found.category,
      color: found.color,
      brand: found.brand,
      zone: found.zone,
      timestamp: found.timestamp,
      public_description: found.public_description,
    },
  });

  try {
    const res = await callLLM<{ reasons?: string[]; doubts?: string[] }>(
      systemPrompt,
      userPrompt
    );
    const reasons = Array.isArray(res.reasons)
      ? res.reasons.map(String).filter(Boolean).slice(0, 4)
      : [];
    const doubts = Array.isArray(res.doubts)
      ? res.doubts.map(String).filter(Boolean).slice(0, 2)
      : [];

    if (reasons.length === 0) {
      return buildFallbackExplanation(lost, found, breakdown);
    }
    return {
      reasons,
      doubts: doubts.length > 0 ? doubts : ["Requires private detail quiz to confirm"],
    };
  } catch {
    return buildFallbackExplanation(lost, found, breakdown);
  }
}

/**
 * Matcher Agent: shortlists up to 3 open found items using category, location, date & text,
 * invokes TypeSafe AI Jev Choice decision on the shortlist (skipping if 0 candidates),
 * and generates investigative reasons & doubts.
 */
export async function runMatcherWithJev(
  lostItem: Item,
  openFoundItems: Item[]
): Promise<{ matches: Match[]; jevDecision: JevDecision }> {
  await logAgent(
    "Matcher",
    `Scoring ${openFoundItems.length} open found items against ${lostItem.id} ("${lostItem.title}", zone: ${lostItem.zone}).`
  );

  const scored = openFoundItems
    .filter((f) => f.type === "found" && f.status === "open")
    .map((found) => ({
      found,
      breakdown: scorePair(lostItem, found),
    }))
    .filter((entry) => entry.breakdown.total > 0)
    .sort((a, b) => b.breakdown.total - a.breakdown.total)
    .slice(0, 3);

  if (scored.length === 0) {
    await logAgent("Matcher", `No category-matching open found items detected for ${lostItem.id}. Skipping Jev call.`);
    const skipped = await decideBestMatchWithJev(lostItem, []);
    await updateStore((s) => {
      s.jev_decisions = s.jev_decisions ?? {};
      s.jev_decisions[lostItem.id] = skipped;
    });
    return { matches: [], jevDecision: skipped };
  }

  await logAgent(
    "Matcher",
    `Shortlisted ${scored.length} candidate(s) for ${lostItem.id}: ${scored
      .map((s) => `${s.found.id} (${s.breakdown.total}%)`)
      .join(", ")}. Calling Jev decision API...`
  );

  const [jevDecision, explanations] = await Promise.all([
    decideBestMatchWithJev(
      lostItem,
      scored.map((s) => s.found)
    ),
    Promise.all(
      scored.map((candidate) =>
        explainMatchWithLLM(lostItem, candidate.found, candidate.breakdown)
      )
    ),
  ]);

  await updateStore((s) => {
    s.jev_decisions = s.jev_decisions ?? {};
    s.jev_decisions[lostItem.id] = jevDecision;
  });

  if (jevDecision.status === "possible_match") {
    await logAgent(
      "Matcher",
      `Jev decision for ${lostItem.id}: Possible match -> ${jevDecision.suggested_found_id} (confidence ${Math.round((jevDecision.confidence ?? 0) * 100)}%).`
    );
  } else if (jevDecision.status === "no_clear_match") {
    await logAgent(
      "Matcher",
      `Jev decision for ${lostItem.id}: No clear match across ${scored.length} shortlisted candidates.`
    );
  } else {
    await logAgent(
      "Matcher",
      `Jev match suggestion unavailable for ${lostItem.id}; keeping shortlisted matches and found-item search active.`
    );
  }

  const matches: Match[] = scored.map((candidate, idx) => {
    const { reasons, doubts } = explanations[idx];

    const isJevPick =
      jevDecision.status === "possible_match" &&
      jevDecision.suggested_found_id === candidate.found.id;

    return {
      id: `M-${lostItem.id}-${candidate.found.id}`,
      lost_id: lostItem.id,
      found_id: candidate.found.id,
      score: candidate.breakdown.total,
      reasons,
      doubts,
      status: "suggested",
      jev_status: isJevPick ? "possible_match" : "not_selected",
      jev_confidence: isJevPick ? jevDecision.confidence : undefined,
      created_at: new Date().toISOString(),
    };
  });

  // Place Jev's "Possible match" first when picked
  matches.sort((a, b) => {
    if (a.jev_status === "possible_match" && b.jev_status !== "possible_match") return -1;
    if (b.jev_status === "possible_match" && a.jev_status !== "possible_match") return 1;
    return b.score - a.score;
  });

  await logAgent(
    "Matcher",
    `Created ${matches.length} candidate match card(s) for ${lostItem.id}; top score ${matches[0].score}%.`
  );

  return { matches, jevDecision };
}

export async function runMatcherAgent(
  lostItem: Item,
  openFoundItems: Item[]
): Promise<Match[]> {
  const { matches } = await runMatcherWithJev(lostItem, openFoundItems);
  return matches;
}
