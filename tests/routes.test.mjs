import assert from "node:assert/strict";
import Module, { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import test from "node:test";

const require = createRequire(import.meta.url);
const resolve = Module._resolveFilename;
Module._resolveFilename = function (id, ...args) {
  const mapped = id.startsWith("@/") ? fileURLToPath(new URL("../.test-dist/" + id.slice(2), import.meta.url)) : id;
  return resolve.call(this, mapped, ...args);
};
const loadRoute = (name) => require("../.test-dist/app/api/" + name + "/route.js");
const report = loadRoute("report").POST;
const items = loadRoute("items").GET;
const verify = loadRoute("verify").POST;
const pickup = loadRoute("pickup").POST;
const auth = loadRoute("auth").POST;
const callback = loadRoute("auth/callback").GET;
Module._resolveFilename = resolve;
const { NextRequest, NextResponse } = require("next/server");
const { attachSessionCookie } = require("../.test-dist/lib/session.js");
const { withDemoStore, readStore, updateStore } = require("../.test-dist/lib/storage.js");

process.env.LFD_SESSION_SECRET = "test-signing-secret-for-route-integration-only";
delete process.env.GEMINI_API_KEY;
delete process.env.JEV_API_KEY;

function cookie(id) {
  const response = attachSessionCookie(NextResponse.json({}), { id, email: id + "@example.invalid", provider: "supabase" });
  return response.headers.get("set-cookie").split(";")[0];
}

function makeRequest(route, { body, user, headers } = {}) {
  const requestHeaders = new Headers(headers);
  if (user) requestHeaders.set("cookie", cookie(user));
  if (body) requestHeaders.set("content-type", "application/json");
  return new NextRequest("http://localhost/api/" + route, {
    method: body ? "POST" : "GET", headers: requestHeaders, body: body && JSON.stringify(body),
  });
}

test("report retries and concurrent requests save once, and public responses redact clues", async () => {
  await withDemoStore(async () => {
    const marker = "Secret violet compass (engraved)";
    const opts = {
      user: "owner",
      headers: { "Idempotency-Key": "fixed-report-id-123456" },
      body: { type: "lost", zone: "Library", categoryHint: "wallet", description: "Black wallet with " + marker, private_details: [marker] },
    };
    const results = await Promise.all([report(makeRequest("report", opts)), report(makeRequest("report", opts))]);
    assert.deepEqual(results.map((r) => r.status).sort(), [200, 201]);
    const first = await results[0].json();
    const second = await results[1].json();
    assert.equal(first.item.id, second.item.id);
    assert.ok(!JSON.stringify([first, second]).includes(marker));
    const state = await readStore();
    assert.equal(state.items.filter((item) => item.id === first.item.id).length, 1);
    assert.deepEqual(state.items.find((item) => item.id === first.item.id).private_details, [marker]);
    const board = await (await items(makeRequest("items?public=1", { user: "owner" }))).json();
    assert.deepEqual(board.matches, []);
    assert.ok(!JSON.stringify(board).includes(marker));
  });
});

test("claim routes reject cross-account and sensitive-item checks and allow one staff redemption", async () => {
  await withDemoStore(async () => {
    const state = await readStore();
    const found = state.items.find((item) => item.type === "found" && item.category === "wallet" && item.private_details.length >= 3);
    const sensitive = state.items.find((item) => item.type === "found" && item.category === "ID card");
    const lost = state.items.find((item) => item.type === "lost");
    await updateStore((store) => {
      store.items.find((item) => item.id === lost.id).owner_id = "owner";
      store.matches.push(
        { id: "test-wallet", lost_id: lost.id, found_id: found.id, score: 90, reasons: [], doubts: [], status: "suggested" },
        { id: "test-sensitive", lost_id: lost.id, found_id: sensitive.id, score: 90, reasons: [], doubts: [], status: "suggested" },
      );
    });
    const challenge = (user, match_id) => verify(makeRequest("verify", { user, body: { match_id } }));
    assert.equal((await challenge("other", "test-wallet")).status, 403);
    assert.equal((await challenge("owner", "test-sensitive")).status, 409);
    assert.equal((await challenge("owner", "test-wallet")).status, 200);
    const answers = found.private_details.slice(0, 3);
    const result = await (await verify(makeRequest("verify", { user: "owner", body: { match_id: "test-wallet", answers } }))).json();
    assert.equal(result.verified, true);
    process.env.LFD_STAFF_USER_IDS = "staff";
    const redeem = (user) => pickup(makeRequest("pickup", { user, body: { match_id: "test-wallet", code: result.notification.pickup_code } }));
    assert.equal((await redeem("other")).status, 403);
    assert.deepEqual((await Promise.all([redeem("staff"), redeem("staff")])).map((r) => r.status).sort(), [200, 409]);
  });
});

test("magic links exchange the code bound to the requesting browser", async (t) => {
  Object.assign(process.env, { LFD_AUTH_ORIGIN: "http://localhost", NEXT_PUBLIC_SUPABASE_URL: "https://auth.example.invalid", NEXT_PUBLIC_SUPABASE_ANON_KEY: "mock-key" });
  const upstream = t.mock.method(globalThis, "fetch", async (url, options) => {
    const request = new URL(url);
    const body = JSON.parse(options.body);
    if (request.pathname === "/auth/v1/otp") {
      assert.equal(request.searchParams.get("redirect_to"), "http://localhost/api/auth/callback");
      assert.equal(body.code_challenge_method, "s256");
      assert.equal(body.code_challenge.length, 43);
      return Response.json({});
    }
    assert.equal(request.searchParams.get("grant_type"), "pkce");
    assert.equal(body.auth_code, "mock-code");
    assert.equal(body.code_verifier.length, 43);
    return Response.json({ access_token: "mock-token", user: { id: "auth-user", email: "test@example.invalid" } });
  });
  const email = await auth(makeRequest("auth", { body: { mode: "magic", email: "test@example.invalid" } }));
  assert.equal(email.status, 200);
  const verifier = email.headers.get("set-cookie").split(";")[0];
  const missing = await callback(makeRequest("auth/callback?code=mock-code"));
  assert.equal(new URL(missing.headers.get("location")).searchParams.get("auth"), "link-failed");
  const signed = await callback(makeRequest("auth/callback?code=mock-code", { headers: { cookie: verifier } }));
  assert.equal(signed.headers.get("location"), "http://localhost/login");
  assert.ok(signed.headers.getSetCookie().some((header) => header.startsWith("lfd_auth_user=")));
  assert.equal(upstream.mock.callCount(), 2);
});

test("matching failure after a report write still returns success and can be retried safely", async (t) => {
  Object.assign(process.env, { LFD_STORE_BACKEND: "supabase", NEXT_PUBLIC_SUPABASE_URL: "https://storage.example.invalid", SUPABASE_SECRET_KEY: "test-key" });
  const { getSeedData } = require("../.test-dist/lib/seed.js");
  let row = { revision: 0, document: getSeedData() };
  let failNextRead = false;
  t.mock.method(globalThis, "fetch", async (url, options) => {
    const endpoint = new URL(url);
    if (endpoint.pathname.endsWith("/lfd_agent_logs")) return new Response(null, { status: 201 });
    assert.ok(endpoint.pathname.endsWith("/lfd_store"));
    if (options.method === "PATCH") {
      row = JSON.parse(options.body);
      failNextRead = row.revision === 1;
      return Response.json([{ revision: row.revision }]);
    }
    if (failNextRead) {
      failNextRead = false;
      return Response.json({}, { status: 503 });
    }
    return Response.json([row]);
  });
  const opts = { user: "owner", headers: { "Idempotency-Key": "report-after-failure-123" }, body: { type: "lost", zone: "Library", description: "Black wallet" } };
  const created = await report(makeRequest("report", opts));
  assert.equal(created.status, 201);
  const data = await created.json();
  assert.equal(data.matching_status, "unavailable");
  const retry = await report(makeRequest("report", opts));
  assert.equal(retry.status, 200);
  assert.equal((await retry.json()).item.id, data.item.id);
  assert.equal(row.document.items.filter((item) => item.id === data.item.id).length, 1);
});
