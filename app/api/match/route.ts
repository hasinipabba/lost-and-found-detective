import { readSessionCookie } from "@/lib/session";
import { NextRequest, NextResponse } from "next/server";
import { runMatcherAgent } from "@/lib/agents/matcher";
import { logAgent, readStore, updateStore } from "@/lib/storage";
import { Match } from "@/lib/types";

/**
 * POST /api/match
 * Runs Matcher Agent for a specific lost_id, or scans all open lost items.
 */
export async function POST(request: NextRequest) {
  try {
    const user = readSessionCookie(request);
    if (!user) return NextResponse.json({ error: "Sign in to check your reports for matches." }, { status: 401 });
    const body = (await request.json().catch(() => ({}))) as { lost_id?: string };
    const store = await readStore();
    const openFound = store.items.filter((i) => i.type === "found" && i.status === "open");

    const ownLost = store.items.filter((item) => item.type === "lost" && item.owner_id === user.id);
    const targetLost = ownLost.filter((item) => item.status === "open" && (!body.lost_id || item.id === body.lost_id));
    const ownIds = new Set(ownLost.map((item) => item.id));

    if (targetLost.length === 0) {
      return NextResponse.json(
        { error: "No matching open lost item found" },
        { status: 404 }
      );
    }

    const newMatches: Match[] = [];
    for (const lostItem of targetLost) {
      // Skip if this lost item already has matches unless explicitly targeted
      const alreadyMatched = store.matches.some((m) => m.lost_id === lostItem.id);
      if (!body.lost_id && alreadyMatched) continue;

      const candidates = await runMatcherAgent(lostItem, openFound);
      newMatches.push(...candidates);
    }

    if (newMatches.length > 0) {
      await updateStore((s) => {
        for (const m of newMatches) {
          const idx = s.matches.findIndex(
            (ex) => ex.lost_id === m.lost_id && ex.found_id === m.found_id
          );
          if (idx === -1) {
            s.matches.unshift(m);
          } else {
            s.matches[idx] = {
              ...s.matches[idx],
              score: m.score,
              reasons: m.reasons,
              doubts: m.doubts,
              jev_status: m.jev_status,
              jev_confidence: m.jev_confidence,
            };
          }
        }
      });
    } else if (!body.lost_id) {
      await logAgent("Matcher", "Case board scan complete; all open lost items already evaluated.");
    }

    const updated = await readStore();
    return NextResponse.json({
      created_count: newMatches.length,
      jev_decisions: Object.fromEntries(Object.entries(updated.jev_decisions ?? {}).filter(([id]) => ownIds.has(id))),
      matches: updated.matches.filter((match) => ownIds.has(match.lost_id) && (!body.lost_id || match.lost_id === body.lost_id)),
    });
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to run Matcher Agent", details: String(error) },
      { status: 500 }
    );
  }
}
