import crypto from "node:crypto";
import { type NextRequest, NextResponse } from "next/server";

export const SESSION_COOKIE = "lfd_auth_user";

export interface AuthUser {
  id: string;
  email: string;
  provider: "supabase" | "local_fallback";
}

function getCookieSecret() {
  const secret = process.env.LFD_SESSION_SECRET?.trim();
  return secret && secret.length >= 32 ? secret : undefined;
}

function signPayload(payloadB64: string): string | null {
  const secret = getCookieSecret();
  if (!secret) return null;
  return crypto
    .createHmac("sha256", secret)
    .update(payloadB64)
    .digest("base64url");
}

export function readSessionCookie(request: NextRequest): AuthUser | null {
  const raw = request.cookies.get(SESSION_COOKIE)?.value;
  if (!raw || !raw.includes(".")) return null;
  const [payloadB64, sig] = raw.split(".", 2);
  if (!payloadB64 || !sig) return null;

  const expected = signPayload(payloadB64);
  const sigBuf = Buffer.from(sig);
  if (!expected) return null;
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }

  try {
    const parsed = JSON.parse(Buffer.from(payloadB64, "base64url").toString("utf-8")) as AuthUser & { expiresAt?: number };
    if (parsed?.email && parsed?.id && typeof parsed.expiresAt === "number" && parsed.expiresAt > Date.now()) {
      const { id, email, provider } = parsed;
      return { id, email, provider };
    }
  } catch {}
  return null;
}

export function attachSessionCookie(res: NextResponse, user: AuthUser): NextResponse {
  const payloadB64 = Buffer.from(JSON.stringify({ ...user, expiresAt: Date.now() + 7 * 86400000 }), "utf-8").toString("base64url");
  const signature = signPayload(payloadB64);
  if (!signature) return NextResponse.json({ error: "Configure LFD_SESSION_SECRET to enable sign-in." }, { status: 503 });
  const signed = payloadB64 + "." + signature;
  res.cookies.set(SESSION_COOKIE, signed, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
  return res;
}
