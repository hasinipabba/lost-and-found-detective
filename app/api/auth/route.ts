import { attachSessionCookie, readSessionCookie, SESSION_COOKIE, type AuthUser } from "@/lib/session";
import { NextRequest, NextResponse } from "next/server";

const SUPABASE_URL =
  process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() ||
  "https://snmaccfvlrbrbmmvinbv.supabase.co";

interface AuthEndpointPayload {
  user?: { id: string; email?: string };
  id?: string;
  email?: string;
  access_token?: string;
  msg?: string;
  error_description?: string;
  message?: string;
}

function getServerApiKey(): string {
  return (
    process.env.SUPABASE_SECRET_KEY?.trim() ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim() ||
    ""
  );
}

async function callAuthEndpoint(
  endpointPath: string,
  apiKey: string,
  body: Record<string, unknown>,
  fallbackError: string
): Promise<{ ok: boolean; status: number; payload: AuthEndpointPayload; errorText?: string }> {
  const res = await fetch(`${SUPABASE_URL}${endpointPath}`, {
    method: "POST",
    headers: {
      apikey: apiKey,
      "Content-Type": "application/json",
    },
    signal: AbortSignal.timeout(10000),
    body: JSON.stringify(body),
  });
  const payload = (await res.json().catch(() => ({}))) as AuthEndpointPayload;
  const errorText =
    payload.error_description || payload.msg || payload.message || fallbackError;
  return { ok: res.ok, status: res.status, payload, errorText };
}

/**
 * GET /api/auth
 * Returns current signed-in user session and server config status.
 */
export async function GET(request: NextRequest) {
  return NextResponse.json({
    configured: Boolean(getServerApiKey()),
    user: readSessionCookie(request),
  });
}

/**
 * POST /api/auth
 * Server-side auth proxy using env keys; sets an HMAC-signed HttpOnly session cookie.
 */
export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as {
      mode?: "signin" | "signup" | "magic" | "local_demo";
      email?: string;
      password?: string;
    };

    const mode = body.mode ?? "signin";
    const email = (body.email ?? "").trim();
    const password = body.password ?? "";

    if (!email) {
      return NextResponse.json({ error: "Email address is required." }, { status: 400 });
    }

    if (mode === "local_demo") {
      if (process.env.NODE_ENV === "production") {
        return NextResponse.json({ error: "Demo sign-in is disabled." }, { status: 403 });
      }
      const user: AuthUser = {
        id: `local-${Buffer.from(email.toLowerCase()).toString("hex")}`,
        email,
        provider: "local_fallback",
      };
      return attachSessionCookie(
        NextResponse.json({ user, message: "Signed in with local session." }),
        user
      );
    }

    const apiKey = getServerApiKey();
    if (!apiKey) {
      return NextResponse.json(
        { error: "Authentication key is not configured in .env." },
        { status: 500 }
      );
    }

    if (mode === "magic") {
      const res = await callAuthEndpoint(
        "/auth/v1/otp",
        apiKey,
        { email, create_user: true },
        "Could not send magic link."
      );
      if (!res.ok) {
        return NextResponse.json({ error: res.errorText }, { status: res.status });
      }
      return NextResponse.json({
        user: null,
        message: "Magic sign-in link sent. Check your inbox.",
      });
    }

    if (password.length < 6) {
      return NextResponse.json(
        { error: "Password must be at least 6 characters." },
        { status: 400 }
      );
    }

    if (mode === "signup") {
      const res = await callAuthEndpoint(
        "/auth/v1/signup",
        apiKey,
        { email, password },
        "Account creation failed."
      );
      if (!res.ok) {
        return NextResponse.json({ error: res.errorText }, { status: res.status });
      }
      const created =
        res.payload.user ??
        (res.payload.id ? { id: res.payload.id, email: res.payload.email } : null);
      if (res.payload.access_token && created) {
        const user: AuthUser = {
          id: created.id,
          email: created.email || email,
          provider: "supabase",
        };
        return attachSessionCookie(
          NextResponse.json({ user, message: "Account created and signed in." }),
          user
        );
      }
      return NextResponse.json({
        user: null,
        message: "Account created. Check your email to confirm before signing in.",
      });
    }

    const res = await callAuthEndpoint(
      "/auth/v1/token?grant_type=password",
      apiKey,
      { email, password },
      "Invalid email or password."
    );
    if (!res.ok || !res.payload.user) {
      return NextResponse.json(
        { error: res.errorText },
        { status: res.status === 200 ? 401 : res.status }
      );
    }

    const user: AuthUser = {
      id: res.payload.user.id,
      email: res.payload.user.email || email,
      provider: "supabase",
    };
    return attachSessionCookie(NextResponse.json({ user, message: "Signed in." }), user);
  } catch (error) {
    const detail = error instanceof Error ? error.message : "Network error";
    return NextResponse.json(
      {
        network_unreachable: true,
        error: `Authentication service unreachable (${detail}).`,
      },
      { status: 502 }
    );
  }
}

/**
 * DELETE /api/auth
 * Clears the HttpOnly auth cookie.
 */
export async function DELETE() {
  const res = NextResponse.json({ ok: true });
  res.cookies.delete(SESSION_COOKIE);
  return res;
}
