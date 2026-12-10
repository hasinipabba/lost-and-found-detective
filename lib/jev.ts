import { formatPublicPlace, formatShortTime, sanitizePublicCopy } from "./places";
import { Item, JevDecision } from "./types";

const TYPESAFE_ENDPOINT = "https://api.typesafe.ai/v1/systemone";
const TYPESAFE_MODEL = "jev-latest";

const DECISION_INSTRUCTIONS =
  "Pick the candidate with the strongest evidence that it is the same item. Distinctive details such as damage, markings, brand, or accessories carry more weight than a shared color or category. Choose no_clear_match when the details conflict, the evidence is weak, or two candidates are equally plausible.";

interface SystemOneChoiceAnswer {
  type?: string;
  choice?: string;
  confidence?: number;
  probabilities?: Record<string, number>;
}

interface SystemOneResponse {
  model?: string;
  answers?: {
    best_match?: SystemOneChoiceAnswer;
  };
}

/**
 * Sanitizes an item for Jev so NO reporter names, contact details,
 * or private ownership clues ever leave the server.
 */
function buildPublicItemPayload(item: Item) {
  return {
    category: item.category,
    title: sanitizePublicCopy(item.title),
    color: item.color,
    brand: item.brand,
    description: sanitizePublicCopy(item.public_description),
    approximate_place: formatPublicPlace(item.zone),
    approximate_time: formatShortTime(item.timestamp),
  };
}

/**
 * Calls TypeSafe AI's Jev System One Choice primitive on the server.
 * Never exposes JEV_API_KEY to the browser or logs.
 */
export async function decideBestMatchWithJev(
  lostItem: Item,
  shortlist: Item[]
): Promise<JevDecision> {
  const now = new Date().toISOString();
  const shortlistedIds = shortlist.map((s) => s.id);

  // Requirement 2: If there are no candidates, skip the Jev call.
  if (shortlist.length === 0) {
    return {
      lost_id: lostItem.id,
      status: "skipped",
      label: "No candidates to evaluate",
      shortlisted_ids: [],
      updated_at: now,
    };
  }

  const apiKey = process.env.JEV_API_KEY?.trim();
  if (!apiKey) {
    return {
      lost_id: lostItem.id,
      status: "unavailable",
      label: "Match suggestions unavailable.",
      shortlisted_ids: shortlistedIds,
      updated_at: now,
    };
  }

  const capped = shortlist.slice(0, 3);
  const candidatesMap: Record<string, ReturnType<typeof buildPublicItemPayload>> = {};
  const criteria: Record<string, string> = {};
  const choiceToFoundId = new Map<string, string>();

  capped.forEach((found, idx) => {
    const key = `candidate_${idx + 1}`;
    const payload = buildPublicItemPayload(found);
    candidatesMap[key] = payload;
    choiceToFoundId.set(key, found.id);
    criteria[key] = `${payload.title} (${payload.color}, ${payload.brand}) near ${payload.approximate_place}: ${payload.description}`;
  });

  criteria.no_clear_match =
    "Details conflict, evidence is weak, or two candidates are equally plausible.";

  try {
    const response = await fetch(TYPESAFE_ENDPOINT, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      signal: AbortSignal.timeout(12000),
      body: JSON.stringify({
        model: TYPESAFE_MODEL,
        state: {
          lost_item: buildPublicItemPayload(lostItem),
          found_candidates: candidatesMap,
        },
        questions: {
          best_match: {
            type: "choice",
            instructions: DECISION_INSTRUCTIONS,
            criteria,
          },
        },
      }),
    });

    if (!response.ok) {
      return {
        lost_id: lostItem.id,
        status: "unavailable",
        label: "Match suggestions unavailable.",
        shortlisted_ids: shortlistedIds,
        updated_at: now,
      };
    }

    const data = (await response.json()) as SystemOneResponse;
    const answer = data?.answers?.best_match;

    // Validate response shape & returned choice strictly on the server
    if (!answer || answer.type !== "choice" || typeof answer.choice !== "string") {
      return {
        lost_id: lostItem.id,
        status: "unavailable",
        label: "Match suggestions unavailable.",
        shortlisted_ids: shortlistedIds,
        updated_at: now,
      };
    }

    const validChoices = new Set([...choiceToFoundId.keys(), "no_clear_match"]);
    if (!validChoices.has(answer.choice)) {
      return {
        lost_id: lostItem.id,
        status: "unavailable",
        label: "Match suggestions unavailable.",
        shortlisted_ids: shortlistedIds,
        updated_at: now,
      };
    }

    const confidence =
      typeof answer.confidence === "number" ? answer.confidence : undefined;

    if (answer.choice === "no_clear_match") {
      return {
        lost_id: lostItem.id,
        status: "no_clear_match",
        label: "No clear match",
        confidence,
        shortlisted_ids: shortlistedIds,
        updated_at: now,
      };
    }

    const mappedFoundId = choiceToFoundId.get(answer.choice);
    if (!mappedFoundId) {
      return {
        lost_id: lostItem.id,
        status: "unavailable",
        label: "Match suggestions unavailable.",
        shortlisted_ids: shortlistedIds,
        updated_at: now,
      };
    }

    return {
      lost_id: lostItem.id,
      status: "possible_match",
      label: "Possible match",
      suggested_found_id: mappedFoundId,
      confidence,
      shortlisted_ids: shortlistedIds,
      updated_at: now,
    };
  } catch {
    return {
      lost_id: lostItem.id,
      status: "unavailable",
      label: "Match suggestions unavailable.",
      shortlisted_ids: shortlistedIds,
      updated_at: now,
    };
  }
}
