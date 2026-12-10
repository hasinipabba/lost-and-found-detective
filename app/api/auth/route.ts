import { attachSessionCookie, readSessionCookie, SESSION_COOKIE, type AuthUser } from "@/lib/session";
import { NextRequest, NextResponse } from "next/server";

const SUPABASE_URL =
  process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() ||
  "https://snmaccfvlrbrbmmvinbv.supabase.co";

function getServerApiKey(): string {
  return (
    process.env.SUPABASE_SECRET_KEY?.trim() ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim() ||
    ""
  );
}

/**
 * GET /api/auth
 * Returns current signed-in user session and server config status (never returns any API key).
 */
export async function GET(request: NextRequest) {
  const configured = Boolean(getServerApiKey());
  const user = readSessionCookie(request);
  return NextResponse.json({ configured, user });
}

/**
 * POST /api/auth
 * Server-side Supabase Auth proxy using SUPABASE_SECRET_KEY in .env.
 * Supports mode: "signin" | "signup" | "magic" | "local_demo".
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
        { error: "SUPABASE_SECRET_KEY is not configured in .env." },
        { status: 500 }
      );
    }

    if (mode === "magic") {
      const res = await fetch(`${SUPABASE_URL}/auth/v1/otp`, {
        method: "POST",
        headers: {
          apikey: apiKey,
          "Content-Type": "application/json",
        },
        signal: AbortSignal.timeout(10000),
        body: JSON.stringify({ email, create_user: true }),
      });

      const payload = (await res.json().catch(() => ({}))) as {
        msg?: string;
        error_description?: string;
        message?: string;
      };
      if (!res.ok) {
        return NextResponse.json(
          {
            error:
              payload.error_description ||
              payload.msg ||
              payload.message ||
              `Sign-in link error (${res.status})`,
          },
          { status: res.status }
        );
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
      const res = await fetch(`${SUPABASE_URL}/auth/v1/signup`, {
        method: "POST",
        headers: {
          apikey: apiKey,
          "Content-Type": "application/json",
        },
        signal: AbortSignal.timeout(10000),
        body: JSON.stringify({ email, password }),
      });

      const payload = (await res.json().catch(() => ({}))) as {
        user?: { id: string; email?: string };
        id?: string;
        email?: string;
        access_token?: string;
        msg?: string;
        error_description?: string;
        message?: string;
      };

      if (!res.ok) {
        return NextResponse.json(
          {
            error:
              payload.error_description ||
              payload.msg ||
              payload.message ||
              `Account creation error (${res.status})`,
          },
          { status: res.status }
        );
      }

      const createdUser = payload.user ?? (payload.id ? { id: payload.id, email: payload.email } : null);
      if (payload.access_token && createdUser) {
        const user: AuthUser = {
          id: createdUser.id,
          email: createdUser.email || email,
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

    // Default: signin with email + password
    const res = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=password`, {
      method: "POST",
      headers: {
        apikey: apiKey,
        "Content-Type": "application/json",
      },
      signal: AbortSignal.timeout(10000),
      body: JSON.stringify({ email, password }),
    });

    const payload = (await res.json().catch(() => ({}))) as {
      user?: { id: string; email?: string };
      access_token?: string;
      error_description?: string;
      msg?: string;
      message?: string;
    };

    if (!res.ok || !payload.user) {
      return NextResponse.json(
        {
          error:
            payload.error_description ||
            payload.msg ||
            payload.message ||
            "Invalid email or password.",
        },
        { status: res.status === 200 ? 401 : res.status }
      );
    }

    const user: AuthUser = {
      id: payload.user.id,
      email: payload.user.email || email,
      provider: "supabase",
    };

    return attachSessionCookie(
      NextResponse.json({ user, message: "Signed in." }),
      user
    );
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
