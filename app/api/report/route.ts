import { createHash, randomUUID } from "node:crypto";
import { redactClueText, redactPrivateClues } from "@/lib/reportPrivacy";
import { readSessionCookie } from "@/lib/session";
import { NextRequest, NextResponse } from "next/server";
import { runMatcherWithJev } from "@/lib/agents/matcher";
import { runVisionAgent } from "@/lib/agents/vision";
import { logAgent, readStore, updateStore } from "@/lib/storage";
import { CampusZone, Item, ItemCategory, ItemType, JevDecision, Match } from "@/lib/types";
import { CAMPUS_ZONES } from "@/lib/zones";

const MAX_IMAGE_BASE64_LENGTH = 2_800_000; // ~2MB binary image limit
const MAX_REPORT_BYTES = 2_900_000;
const ALLOWED_IMAGE_DATA_URL = /^data:image\/(?:png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$/i;

function defaultImageForCategory(category: ItemCategory): string {
  const map: Record<ItemCategory, string> = {
    "ID card": "/items/id-card-blue.svg",
    wallet: "/items/wallet-black.svg",
    phone: "/items/phone-blue.svg",
    earbuds: "/items/earbuds-black.svg",
    "water bottle": "/items/bottle-navy.svg",
    charger: "/items/charger-white.svg",
    keys: "/items/keys-red.svg",
    backpack: "/items/backpack-olive.svg",
  };
  return map[category] ?? "/items/wallet-black.svg";
}

/**
 * POST /api/report
 * Runs Vision Agent on image + description, saves the item, and auto-runs Matcher Agent.
 */
export async function POST(request: NextRequest) {
  try {
    const owner = readSessionCookie(request);
    if (!owner) return NextResponse.json({ error: "Sign in to file a report." }, { status: 401 });
    const reader = request.body?.getReader();
    if (!reader) return NextResponse.json({ error: "Report body is required." }, { status: 400 });
    const chunks: Uint8Array[] = [];
    let bytes = 0;
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      bytes += value.length;
      if (bytes > MAX_REPORT_BYTES) {
        await reader.cancel().catch(() => {});
        return NextResponse.json({ error: "Report upload is too large." }, { status: 413 });
      }
      chunks.push(value);
    }
    let input: unknown;
    try { input = JSON.parse(Buffer.concat(chunks).toString("utf8")); }
    catch { return NextResponse.json({ error: "Invalid report JSON." }, { status: 400 }); }

    const body = input as {
      type?: ItemType;
      description?: string;
      imageBase64?: string;
      categoryHint?: string;
      zone?: CampusZone;
      timestamp?: string;
      reporter_name?: string;
      private_details?: string[];
    };

    if (!body || (body.type !== "lost" && body.type !== "found") ||
        (body.description !== undefined && (typeof body.description !== "string" || body.description.length > 5000)) ||
        (body.imageBase64 !== undefined && typeof body.imageBase64 !== "string") ||
        (!body.description?.trim() && !body.imageBase64) ||
        !CAMPUS_ZONES.includes(body.zone as CampusZone) ||
        (body.timestamp !== undefined && (typeof body.timestamp !== "string" || !Number.isFinite(Date.parse(body.timestamp)))) ||
        (body.categoryHint !== undefined && typeof body.categoryHint !== "string") ||
        (body.reporter_name !== undefined && (typeof body.reporter_name !== "string" || body.reporter_name.length > 120)) ||
        (body.private_details !== undefined && (!Array.isArray(body.private_details) || body.private_details.length > 10 ||
          body.private_details.some((clue) => typeof clue !== "string" || !clue.trim() || clue.length > 500)))) {
      return NextResponse.json({ error: "Check the report fields and provide a description or photo." }, { status: 400 });
    }

    const type: ItemType = body.type === "found" ? "found" : "lost";
    const zone = body.zone as CampusZone;

    if (body.imageBase64) {
      if (body.imageBase64.length > MAX_IMAGE_BASE64_LENGTH) {
        return NextResponse.json(
          { error: "Image upload too large (maximum 2 MB allowed)." },
          { status: 413 }
        );
      }
      if (!ALLOWED_IMAGE_DATA_URL.test(body.imageBase64.trim())) {
        return NextResponse.json(
          { error: "Unsupported image format. Upload PNG, JPG, WEBP, or GIF." },
          { status: 400 }
        );
      }
    }


    const requestKey = request.headers.get("Idempotency-Key");
    if (requestKey && !/^[a-z0-9-]{16,80}$/i.test(requestKey)) {
      return NextResponse.json({ error: "Invalid idempotency key." }, { status: 400 });
    }
    const identifier = requestKey
      ? createHash("sha256").update(JSON.stringify([owner.id, type, requestKey])).digest("hex").slice(0, 32)
      : randomUUID();
    const id = (type === "lost" ? "L-" : "F-") + identifier;
    const existing = requestKey ? (await readStore()).items.find((item) => item.id === id && item.owner_id === owner.id) : undefined;
    if (existing) return savedReport(existing, 200);


    // Vision Agent extracts structured metadata + sealed private clues
    const vision = await runVisionAgent({
      description: body.description && redactClueText(body.description, body.private_details ?? []),
      imageBase64: body.imageBase64,
      categoryHint: body.categoryHint,
    });

    const privateDetails = body.private_details?.length ? body.private_details : vision.private_details;
    const newItem: Item = {
      id,
      type,
      category: vision.category,
      ...redactPrivateClues(vision, privateDetails),
      private_details: privateDetails,
      zone,
      timestamp: body.timestamp || new Date().toISOString(),
      image_url: defaultImageForCategory(vision.category),
      status: "open",
      reporter_name: body.reporter_name?.trim() || "Campus Student",
      owner_id: owner.id,
      matching_status: "pending",
    };


    const persisted = await updateStore((store) => {
      const saved = store.items.find((item) => item.id === id && item.owner_id === owner.id);
      if (saved) return saved;
      store.items.unshift(newItem);
      return null;
    });
    if (persisted) return savedReport(persisted, 200);


    let createdMatches: Match[] = [];
    let jevDecision: JevDecision | null = null;
    let matchingStatus: NonNullable<Item["matching_status"]> = "complete";
    try {
      await logAgent("System", "Filed case " + newItem.id + ".");
      const store = await readStore();

      if (type === "lost") {
        const openFound = store.items.filter((i) => i.type === "found" && i.status === "open");
        const result = await runMatcherWithJev(newItem, openFound);
        createdMatches = result.matches;
        jevDecision = result.jevDecision;
      } else {
        // Also check newly found item against open lost items
        const openLost = store.items.filter((i) => i.type === "lost" && i.status === "open");
        for (const lostItem of openLost) {
          const result = await runMatcherWithJev(lostItem, [newItem]);
          createdMatches.push(...result.matches);
        }
      }


      await updateStore((s) => {
        const saved = s.items.find((item) => item.id === newItem.id);
        if (saved) saved.matching_status = "complete";
        for (const m of createdMatches) {
          const exists = s.matches.some(
            (existing) => existing.lost_id === m.lost_id && existing.found_id === m.found_id
          );
          if (!exists) {
            s.matches.unshift(m);
          }
        }
      });
    } catch {
      matchingStatus = "unavailable";
      await updateStore((store) => {
        const saved = store.items.find((item) => item.id === newItem.id);
        if (saved?.matching_status === "pending") saved.matching_status = "unavailable";
      }).catch(() => {});
      createdMatches = [];
      jevDecision = null;
    }


    return savedReport(newItem, 201, { vision, createdMatches, jevDecision, matchingStatus });
  } catch {
    return NextResponse.json({ error: "Failed to process report." }, { status: 500 });
  }
}

function savedReport(item: Item, status: number, match?: {
  vision: Awaited<ReturnType<typeof runVisionAgent>>;
  createdMatches: Match[];
  jevDecision: JevDecision | null;
  matchingStatus: NonNullable<Item["matching_status"]>;
}) {
  const { private_details, reporter_name, owner_id, ...publicItem } = item;
  void reporter_name;
  void owner_id;
  return NextResponse.json(
    {
      item: publicItem,
      vision: {
        category: item.category,
        title: item.title,
        color: item.color,
        brand: item.brand,
        public_description: item.public_description,
        contains_personal_info: match?.vision.contains_personal_info,
        confidence: match?.vision.confidence ?? 0,
        private_clue_count: private_details.length,
        used_fallback: Boolean(match?.vision.used_fallback),
      },
      matches: item.type === "lost" ? match?.createdMatches ?? [] : [],
      jev_decision: match?.jevDecision ?? null,
      matching_status: match?.matchingStatus ?? item.matching_status ?? "complete",
    },
    { status }
  );
}
