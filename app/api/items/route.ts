import { redactPrivateClues } from "@/lib/reportPrivacy";
import { readSessionCookie } from "@/lib/session";
import { NextRequest, NextResponse } from "next/server";
import { readStore } from "@/lib/storage";

/**
 * GET /api/items
 * Returns public listings and the signed-in owner’s match suggestions.
 */
export async function GET(request: NextRequest) {
  try {
    const store = await readStore();
    const { searchParams } = new URL(request.url);
    const user = searchParams.get("public") === "1" ? null : readSessionCookie(request);
    const mine = searchParams.get("mine") === "1";
    if (mine && !user) return NextResponse.json({ error: "Sign in to view your reports." }, { status: 401 });
    const ownIds = new Set(user ? store.items.filter((item) => item.owner_id === user.id).map((item) => item.id) : []);
    const matches = store.matches.filter((match) => ownIds.has(match.lost_id));
    const typeFilter = searchParams.get("type");

    // Privacy: strip private_details and reporter_name from public listings
    const publicItems = store.items
      .filter((item) => (!mine || ownIds.has(item.id)) && (!typeFilter || item.type === typeFilter))
      .map(({ private_details: _privateDetails, reporter_name: _reporterName, owner_id: _owner, matching_status: _matchingStatus, image_url, ...rest }) => {
        void _reporterName;
        void _owner;
        return { ...rest, ...(ownIds.has(rest.id) && _matchingStatus ? { matching_status: _matchingStatus } : {}), ...redactPrivateClues(rest, _privateDetails), image_url: /^\/items\/[a-z-]+\.svg$/.test(image_url) ? image_url : "" };
      });

    return NextResponse.json({
      items: publicItems,
      matches,
      jev_decisions: Object.fromEntries(Object.entries(store.jev_decisions ?? {}).filter(([id]) => ownIds.has(id))),
      counts: {
        total: store.items.length,
        lost: store.items.filter((i) => i.type === "lost").length,
        found: store.items.filter((i) => i.type === "found").length,
        matched: store.matches.length,
        verified: store.matches.filter((m) => m.status === "verified").length,
      },
    }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to load items", details: String(error) },
      { status: 500 }
    );
  }
}
