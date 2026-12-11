import { createHash, randomBytes } from "node:crypto";
import { authOrigin, callAuthEndpoint, getServerApiKey, getSupabaseUrl, MAGIC_VERIFIER_COOKIE } from "@/lib/supabaseAuth";
import {
  authenticateLocalAccount,
  createLocalAccount,
  normalizeAuthEmail,
} from "@/lib/localAuth";
import { attachSessionCookie, readSessionCookie, SESSION_COOKIE, type AuthUser } from "@/lib/session";
import { NextRequest, NextResponse } from "next/server";

/**
 * GET /api/auth
 * Returns current signed-in user session and server config status.
 */
export async function GET(request: NextRequest) {
  return NextResponse.json({
    configured: true,
    supabaseConfigured: Boolean(getSupabaseUrl() && getServerApiKey()),
    magicLinkAvailable: Boolean(getSupabaseUrl() && getServerApiKey() && authOrigin()),
    demoSessionAvailable: process.env.NODE_ENV !== "production",
    user: readSessionCookie(request),
  });
}

/**
 * POST /api/auth
 * Authenticates via Supabase when configured & reachable, falling back to local
 * password-protected accounts on filesystem-backed local installations.
 */
export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as {
      mode?: "signin" | "signup" | "magic" | "local_demo";
      email?: string;
      password?: string;
    };

    const mode = body.mode ?? "signin";
    const email = normalizeAuthEmail(body.email ?? "");
    const password = typeof body.password === "string" ? body.password : "";

    if (!email) {
      return NextResponse.json({ error: "Please enter a valid email address." }, { status: 400 });
    }

    if (mode === "local_demo") {
      if (process.env.NODE_ENV === "production") {
        return NextResponse.json({ error: "Demo sign-in is disabled." }, { status: 403 });
      }
      const user: AuthUser = {
        id: `local-${Buffer.from(email).toString("hex")}`,
        email,
        provider: "local_fallback",
      };
      return attachSessionCookie(
        NextResponse.json({ user, message: "Signed in with local session." }),
        user
      );
    }

    const supabaseUrl = getSupabaseUrl();
    const apiKey = getServerApiKey();
    const supabaseConfigured = Boolean(supabaseUrl && apiKey);

    if (mode === "magic") {
      const origin = authOrigin();
      if (!supabaseConfigured || !origin) {
        return NextResponse.json(
          {
            network_unreachable: true,
            error: "Magic link sign-in requires Supabase configuration. Use Sign In or Create Account with a password instead.",
          },
          { status: 503 }
        );
      }
      const verifier = randomBytes(32).toString("base64url");
      const challenge = createHash("sha256").update(verifier).digest("base64url");
      const redirect = new URL("/api/auth/callback", origin);
      const res = await callAuthEndpoint(
        supabaseUrl,
        "/auth/v1/otp?redirect_to=" + encodeURIComponent(redirect.href),
        apiKey,
        { email, create_user: true, code_challenge: challenge, code_challenge_method: "s256" },
        "Could not send magic link."
      );
      if (!res.reachable) {
        return NextResponse.json(
          {
            network_unreachable: true,
            error: `Authentication service unreachable (${res.detail}). Use Sign In or Create Account with a password instead.`,
          },
          { status: 502 }
        );
      }
      if (!res.ok) {
        return NextResponse.json({ error: res.errorText }, { status: res.status });
      }
      const response = NextResponse.json({ user: null, message: "Open the sign-in link in this browser to finish signing in." });
      response.cookies.set(MAGIC_VERIFIER_COOKIE, verifier, { httpOnly: true, secure: origin.protocol === "https:", sameSite: "lax", path: "/api/auth/callback", maxAge: 600 });
      return response;
    }

    if (password.length < 6 || password.length > 256) {
      return NextResponse.json(
        { error: "Password must be between 6 and 256 characters." },
        { status: 400 }
      );
    }

    const unavailable = () => NextResponse.json(
      { error: "Hosted sign-in requires a reachable Supabase Auth configuration." },
      { status: 503 }
    );

    if (mode === "signup") {
      if (supabaseConfigured) {
        const res = await callAuthEndpoint(
          supabaseUrl,
          "/auth/v1/signup",
          apiKey,
          { email, password },
          "Account creation failed."
        );
        if (res.reachable) {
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
      }

      if (process.env.VERCEL === "1") return unavailable();
      const local = createLocalAccount(email, password);
      if (!local.ok) {
        return NextResponse.json({ error: local.error }, { status: local.status });
      }
      return attachSessionCookie(
        NextResponse.json({
          user: local.user,
          message: "Account created locally and signed in.",
        }),
        local.user
      );
    }

    let supabaseUnreachable = false;
    if (supabaseConfigured) {
      const res = await callAuthEndpoint(
        supabaseUrl,
        "/auth/v1/token?grant_type=password",
        apiKey,
        { email, password },
        "Invalid email or password."
      );
      if (res.reachable) {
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
      }
      supabaseUnreachable = true;
    }

    if (process.env.VERCEL === "1") return unavailable();
    const local = authenticateLocalAccount(email, password);
    if (!local.ok) {
      return NextResponse.json(
        {
          error: local.error,
          ...(local.notFound && supabaseUnreachable ? { network_unreachable: true } : {}),
        },
        { status: local.status }
      );
    }
    return attachSessionCookie(
      NextResponse.json({ user: local.user, message: "Signed in with local account." }),
      local.user
    );
  } catch {
    return NextResponse.json(
      { error: "Invalid authentication request." },
      { status: 400 }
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
