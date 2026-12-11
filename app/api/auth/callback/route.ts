import { NextRequest, NextResponse } from "next/server";
import { attachSessionCookie } from "@/lib/session";
import { authOrigin, callAuthEndpoint, getServerApiKey, getSupabaseUrl, MAGIC_VERIFIER_COOKIE } from "@/lib/supabaseAuth";

export async function GET(request: NextRequest) {
  const origin = authOrigin();
  if (!origin) return NextResponse.json({ error: "Magic link sign-in is unavailable." }, { status: 503 });
  const verifier = request.cookies.get(MAGIC_VERIFIER_COOKIE)?.value;
  const code = request.nextUrl.searchParams.get("code");
  const login = new URL("/login", origin);
  function finish(ok: boolean) {
    if (!ok) login.searchParams.set("auth", "link-failed");
    const response = NextResponse.redirect(login);
    response.cookies.set(MAGIC_VERIFIER_COOKIE, "", { httpOnly: true, secure: origin!.protocol === "https:", sameSite: "lax", path: "/api/auth/callback", maxAge: 0 });
    return response;
  }
  const key = getServerApiKey();
  const url = getSupabaseUrl();
  if (!code || code.length > 512 || !verifier || !/^[A-Za-z0-9_-]{43}$/.test(verifier) || !url || !key) return finish(false);
  const grant = await callAuthEndpoint(url, "/auth/v1/token?grant_type=pkce", key, { auth_code: code, code_verifier: verifier }, "Could not finish sign-in.");
  if (!grant.reachable || !grant.ok || !grant.payload.access_token || !grant.payload.user?.id || !grant.payload.user.email) return finish(false);
  return attachSessionCookie(finish(true), { id: grant.payload.user.id, email: grant.payload.user.email, provider: "supabase" });
}
