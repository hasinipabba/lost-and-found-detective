import { randomUUID } from "node:crypto";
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
    const body = JSON.parse(Buffer.concat(chunks).toString("utf8")) as {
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

    const id = `${type === "lost" ? "L" : "F"}-${randomUUID()}`;

    // 1. Vision Agent extracts structured metadata + sealed private clues
    const vision = await runVisionAgent({
      description: body.description,
      imageBase64: body.imageBase64,
      categoryHint: body.categoryHint,
    });

    const newItem: Item = {
      id,
      type,
      category: vision.category,
      title: vision.title,
      color: vision.color,
      brand: vision.brand,
      public_description: vision.public_description,
      private_details:
        Array.isArray(body.private_details) && body.private_details.length > 0
          ? body.private_details
          : vision.private_details,
      zone,
      timestamp: body.timestamp || new Date().toISOString(),
      image_url: defaultImageForCategory(vision.category),
      status: "open",
      reporter_name: body.reporter_name?.trim() || "Campus Student",
      owner_id: owner.id,
    };

    await updateStore((store) => {
      store.items.unshift(newItem);
    });

    await logAgent(
      "System",
      `Filed ${type.toUpperCase()} case ${newItem.id} ("${newItem.title}") at ${newItem.zone}.`
    );

    // 2. Run Matcher Agent + TypeSafe Jev Decision automatically
    const store = await readStore();
    let createdMatches: Match[] = [];
    let jevDecision: JevDecision | null = null;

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

    if (createdMatches.length > 0) {
      await updateStore((s) => {
        for (const m of createdMatches) {
          const exists = s.matches.some(
            (existing) => existing.lost_id === m.lost_id && existing.found_id === m.found_id
          );
          if (!exists) {
            s.matches.unshift(m);
          }
        }
      });
    }

    // Privacy: strip raw private_details and reporter_name from public API response
    const {
      private_details: _privateDetails,
      reporter_name: _reporterName,
      owner_id: _owner,
      image_url: _image,
      ...publicItem
    } = newItem;
    void _privateDetails;
    void _reporterName;
    void _owner;
    void _image;

    return NextResponse.json(
      {
        item: { ...publicItem, image_url: defaultImageForCategory(newItem.category) },
        vision: {
          category: vision.category,
          title: vision.title,
          color: vision.color,
          brand: vision.brand,
          public_description: vision.public_description,
          contains_personal_info: vision.contains_personal_info,
          confidence: vision.confidence,
          private_clue_count: newItem.private_details.length,
          used_fallback: Boolean(vision.used_fallback),
        },
        matches: type === "lost" ? createdMatches : [],
        jev_decision: jevDecision,
      },
      { status: 201 }
    );
  } catch {
    return NextResponse.json(
      { error: "Failed to process report." },
      { status: 400 }
    );
  }
}
