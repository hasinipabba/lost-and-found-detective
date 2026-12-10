import { timingSafeEqual } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { readSessionCookie } from "@/lib/session";
import { updateStore } from "@/lib/storage";

export async function POST(request: NextRequest) {
  const user = readSessionCookie(request);
  const staff = new Set(process.env.LFD_STAFF_USER_IDS?.split(",").map((id) => id.trim()));
  if (!user || user.provider !== "supabase" || !staff.has(user.id)) {
    return NextResponse.json({ error: "Help desk staff access required." }, { status: 403 });
  }
  const body = await request.json().catch(() => null);
  if (!body || typeof body.match_id !== "string" || typeof body.code !== "string" || !/^[A-Z2-9]{6}$/.test(body.code)) {
    return NextResponse.json({ error: "Provide a match ID and six-character pickup code." }, { status: 400 });
  }
  const result = await updateStore((store) => {
    const match = store.matches.find((entry) => entry.id === body.match_id && entry.status === "verified");
    const pass = match && store.verifications.find((entry) => entry.match_id === match.id && entry.pickup_code);
    if (!pass?.pickup_code || pass.pickup_code.length !== 6 ||
        !timingSafeEqual(Buffer.from(pass.pickup_code), Buffer.from(body.code))) return null;
    if (pass.redeemed_at) return { error: "Pickup was already recorded." };
    if (!pass.pickup_expires_at || !(Date.parse(pass.pickup_expires_at) > Date.now())) return { error: "Pickup pass expired." };
    pass.redeemed_at = new Date().toISOString();
    pass.redeemed_by = user.id;
    return { redeemed_at: pass.redeemed_at };
  });
  if (!result) return NextResponse.json({ error: "Pickup pass not found." }, { status: 404 });
  return NextResponse.json(result, { status: "error" in result ? 409 : 200 });
}
