import assert from "node:assert/strict";
import test from "node:test";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const { scorePair } = require("../.test-dist/lib/scoring.js");
const { runFraudGuard } = require("../.test-dist/lib/agents/fraudGuard.js");
const { decideBestMatchWithJev } = require("../.test-dist/lib/jev.js");
const { runVisionAgent } = require("../.test-dist/lib/agents/vision.js");

const nowIso = new Date().toISOString();

function makeItem(overrides = {}) {
  return {
    id: "ITEM-1",
    type: "lost",
    category: "wallet",
    title: "Black Tommy Hilfiger wallet",
    color: "black",
    brand: "Tommy Hilfiger",
    public_description: "Black leather bifold wallet lost near Central Library.",
    private_details: [
      "Silver zipper inside coin pocket",
      "Folded 200 rupee note",
      "Metro card with orange sticker",
    ],
    zone: "Library",
    timestamp: nowIso,
    image_url: "/items/wallet-black.svg",
    status: "open",
    reporter_name: "Test User",
    ...overrides,
  };
}

test("scorePair returns 0 immediately on category mismatch", () => {
  const lost = makeItem({ category: "wallet" });
  const found = makeItem({ id: "F-1", type: "found", category: "phone" });
  const res = scorePair(lost, found);
  assert.equal(res.total, 0);
  assert.equal(res.categoryScore, 0);
});

test("scorePair awards full location (20) for same zone, 10 for adjacent, 0 for distant", () => {
  const lost = makeItem({ zone: "Library" });
  const same = scorePair(lost, makeItem({ type: "found", zone: "Library" }));
  const adj = scorePair(lost, makeItem({ type: "found", zone: "Canteen" }));
  const far = scorePair(lost, makeItem({ type: "found", zone: "Parking" }));

  assert.equal(same.locationScore, 20);
  assert.equal(adj.locationScore, 10);
  assert.equal(far.locationScore, 0);
});

test("scorePair awards full time (15) within 24h after loss and decays afterward", () => {
  const lostTime = new Date("2026-12-10T00:00:00.000Z").getTime();
  const lost = makeItem({ timestamp: new Date(lostTime).toISOString() });

  const within24 = scorePair(
    lost,
    makeItem({ type: "found", timestamp: new Date(lostTime + 6 * 3600 * 1000).toISOString() })
  );
  const after60h = scorePair(
    lost,
    makeItem({ type: "found", timestamp: new Date(lostTime + 60 * 3600 * 1000).toISOString() })
  );

  assert.equal(within24.timeScore, 15);
  assert.ok(after60h.timeScore > 0 && after60h.timeScore < 15);
});

test("runFraudGuard flags repeated failed verification, >3 claims/hr, and public echo", async () => {
  const foundItem = makeItem({ id: "F-07", type: "found" });
  const store = {
    items: [foundItem],
    matches: [{ id: "M-1", lost_id: "L-1", found_id: "F-07", score: 90, reasons: [], doubts: [], status: "verifying" }],
    verifications: [
      {
        id: "V-1",
        match_id: "M-1",
        questions: ["q1", "q2", "q3"],
        answers: ["a1", "a2", "a3"],
        correct_count: 0,
        flags: [],
        claimant_name: "Repeat Tester",
        created_at: nowIso,
      },
      {
        id: "V-2",
        match_id: "M-OTHER",
        questions: ["q1", "q2", "q3"],
        answers: ["a1", "a2", "a3"],
        correct_count: 2,
        flags: [],
        claimant_name: "Repeat Tester",
        created_at: nowIso,
      },
      {
        id: "V-3",
        match_id: "M-OTHER-2",
        questions: ["q1", "q2", "q3"],
        answers: ["a1", "a2", "a3"],
        correct_count: 2,
        flags: [],
        claimant_name: "Repeat Tester",
        created_at: nowIso,
      },
    ],
    logs: [],
  };

  const flags = await runFraudGuard({
    store,
    matchId: "M-1",
    foundItem,
    claimantName: "Repeat Tester",
    answers: [
      "Black leather bifold wallet",
      "Tommy Hilfiger wallet near Central Library",
      "bifold black leather",
    ],
    correctCount: 0,
  });

  assert.equal(flags.length, 3);
  assert.ok(flags.some((f) => f.includes("Repeated failed verification")));
  assert.ok(flags.some((f) => f.includes("High-frequency claiming")));
  assert.ok(flags.some((f) => f.includes("echo public listing")));
});

test("decideBestMatchWithJev skips empty shortlist and handles missing JEV_API_KEY gracefully", async () => {
  const lost = makeItem();
  const skipped = await decideBestMatchWithJev(lost, []);
  assert.equal(skipped.status, "skipped");

  const prevKey = process.env.JEV_API_KEY;
  process.env.JEV_API_KEY = "";
  try {
    const unavailable = await decideBestMatchWithJev(lost, [
      makeItem({ id: "F-07", type: "found" }),
    ]);
    assert.equal(unavailable.status, "unavailable");
    assert.equal(unavailable.label, "Match suggestions unavailable.");
  } finally {
    if (prevKey !== undefined) process.env.JEV_API_KEY = prevKey;
    else delete process.env.JEV_API_KEY;
  }
});

test("runVisionAgent fallback scrubs PII and isolates private clues from public_description", async () => {
  const prevGemini = process.env.GEMINI_API_KEY;
  process.env.GEMINI_API_KEY = "";
  try {
    const res = await runVisionAgent({
      description:
        "Black leather wallet lost near Library, contact test@example.com or 9876543210. Has silver coin zipper inside. Folded 200 note.",
    });
    assert.equal(res.contains_personal_info, true);
    assert.ok(!res.public_description.includes("test@example.com"));
    assert.ok(!res.public_description.includes("9876543210"));
    assert.ok(!res.public_description.includes("silver coin zipper"));
    assert.ok(res.private_details.length >= 2);
  } finally {
    if (prevGemini !== undefined) process.env.GEMINI_API_KEY = prevGemini;
    else delete process.env.GEMINI_API_KEY;
  }
});

const { withDemoStore, readStore, updateStore } = require("../.test-dist/lib/storage.js");
const { judgeVerificationAnswers } = require("../.test-dist/lib/agents/verifier.js");
const {
  withIsolatedLocalAuth,
  createLocalAccount,
  authenticateLocalAccount,
} = require("../.test-dist/lib/localAuth.js");

test("demo stores remain isolated across concurrent requests", async () => {
  await Promise.all([
    withDemoStore(async () => {
      await updateStore((store) => { store.items = []; });
      await Promise.resolve();
      assert.equal((await readStore()).items.length, 0);
    }),
    withDemoStore(async () => {
      await Promise.resolve();
      assert.ok((await readStore()).items.length > 0);
    }),
  ]);
});

test("ownership grading binds clues to questions and counts repeated words once", async () => {
  await withDemoStore(async () => {
    const item = makeItem();
    const questions = ["q1", "q2", "q3"];
    assert.equal((await judgeVerificationAnswers(item, questions, item.private_details)).correct_count, 3);
    const wrongOrder = [item.private_details[2], item.private_details[0], item.private_details[1]];
    assert.equal((await judgeVerificationAnswers(item, questions, wrongOrder)).passed, false);
    assert.equal((await judgeVerificationAnswers(item, questions, ["silver silver silver", "note note note", "card card card"])).passed, false);
  });
});

test("local account auth creates, authenticates, rejects duplicates, and validates passwords", () => {
  withIsolatedLocalAuth(() => {
    const created = createLocalAccount("  Student@Campus.EDU ", "secret123");
    assert.equal(created.ok, true);
    if (created.ok) {
      assert.equal(created.user.email, "student@campus.edu");
      assert.equal(created.user.provider, "local_fallback");
      assert.ok(created.user.id.startsWith("local-"));
    }

    const dup = createLocalAccount("student@campus.edu", "another123");
    assert.equal(dup.ok, false);
    if (!dup.ok) assert.equal(dup.status, 409);

    const wrongPass = authenticateLocalAccount("student@campus.edu", "wrongpass");
    assert.equal(wrongPass.ok, false);
    if (!wrongPass.ok) assert.equal(wrongPass.status, 401);

    const missing = authenticateLocalAccount("nobody@campus.edu", "secret123");
    assert.equal(missing.ok, false);
    if (!missing.ok) {
      assert.equal(missing.status, 401);
      assert.equal(missing.notFound, true);
    }

    const valid = authenticateLocalAccount("STUDENT@campus.edu", "secret123");
    assert.equal(valid.ok, true);
    if (valid.ok && created.ok) {
      assert.equal(valid.user.id, created.user.id);
    }
  });
});

test("Supabase storage seeds once and retries concurrent writes without losing updates", async (t) => {
  const originalEnv = {
    LFD_STORE_BACKEND: process.env.LFD_STORE_BACKEND,
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
    SUPABASE_SECRET_KEY: process.env.SUPABASE_SECRET_KEY,
  };
  Object.assign(process.env, {
    LFD_STORE_BACKEND: "supabase",
    NEXT_PUBLIC_SUPABASE_URL: "https://storage.example.invalid",
    SUPABASE_SECRET_KEY: "test-key",
  });
  t.after(() => {
    for (const [name, value] of Object.entries(originalEnv)) {
      if (value === undefined) delete process.env[name];
      else process.env[name] = value;
    }
  });

  let row;
  let conflicts = 0;
  t.mock.method(globalThis, "fetch", async (url, options) => {
    assert.equal(url.pathname, "/rest/v1/lfd_store");
    if (options.method === "POST") {
      row ??= JSON.parse(options.body);
      return new Response(null, { status: 201 });
    }
    if (options.method === "PATCH") {
      if (url.searchParams.get("revision") !== "eq." + row.revision) {
        conflicts++;
        return Response.json([]);
      }
      row = { ...row, ...JSON.parse(options.body) };
      return Response.json([{ revision: row.revision }]);
    }
    return Response.json(row ? [row] : []);
  });

  const initial = await readStore();
  assert.ok(initial.items.length > 0);
  await Promise.all(["report-a", "report-b"].map((id) => updateStore((store) => {
    store.items.push(makeItem({ id }));
  })));
  const saved = await readStore();
  assert.deepEqual(saved.items.slice(-2).map((item) => item.id).sort(), ["report-a", "report-b"]);
  assert.ok(conflicts > 0);
});
