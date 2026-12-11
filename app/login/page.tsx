"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRightIcon, CheckIcon } from "@/components/Icons";

type AuthMode = "signin" | "signup" | "magic";

interface SessionUser {
  id: string;
  email: string;
  provider: "supabase" | "local_fallback";
}

export default function LoginPage() {
  const [mode, setMode] = useState<AuthMode>("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [user, setUser] = useState<SessionUser | null>(null);
  const [magicLinkAvailable, setMagicLinkAvailable] = useState(false);
  const [demoSessionAvailable, setDemoSessionAvailable] = useState(false);
  const [loadingSession, setLoadingSession] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [networkBlocked, setNetworkBlocked] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/auth", { cache: "no-store" })
      .then((r) => r.json())
      .then((d: { user?: SessionUser | null; demoSessionAvailable?: boolean; magicLinkAvailable?: boolean }) => {
        if (!active) return;
        setUser(d.user ?? null);
        setDemoSessionAvailable(Boolean(d.demoSessionAvailable));
        setMagicLinkAvailable(Boolean(d.magicLinkAvailable));
        if (new URLSearchParams(window.location.search).get("auth") === "link-failed") {
          setError("This sign-in link expired or was opened in a different browser. Request a new link.");
          window.history.replaceState(window.history.state, "", window.location.pathname);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoadingSession(false);
      });
    return () => {
      active = false;
    };
  }, []);

  async function submitAuth(targetMode: AuthMode | "local_demo") {
    setError(null);
    setSuccessMsg(null);
    setNetworkBlocked(false);

    if (!email.trim()) {
      setError("Please enter your email address.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: targetMode,
          email: email.trim(),
          password,
        }),
      });
      const data = (await res.json()) as {
        user?: SessionUser | null;
        message?: string;
        error?: string;
        network_unreachable?: boolean;
      };

      if (!res.ok) {
        if (data.network_unreachable) setNetworkBlocked(true);
        throw new Error(data.error || "Authentication failed.");
      }

      if (data.user) {
        setUser(data.user);
        window.dispatchEvent(new Event("lfd-auth-change"));
      }
      if (data.message) setSuccessMsg(data.message);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Authentication failed.");
    } finally {
      setSubmitting(false);
    }
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    void submitAuth(mode);
  }

  async function handleSignOut() {
    await fetch("/api/auth", { method: "DELETE" });
    setUser(null);
    setSuccessMsg("Signed out.");
    setError(null);
    window.dispatchEvent(new Event("lfd-auth-change"));
  }

  return (
    <div className="mx-auto max-w-3xl px-4 sm:px-6 py-10 space-y-8">
      {/* Page Title */}
      <div className="border-b-[3px] border-[var(--ink)] pb-5 space-y-2">
        <div className="font-mono-label text-[var(--ink)]/75">
          ACCOUNT ACCESS
        </div>
        <h1 className="font-display hero-shadow text-5xl sm:text-7xl leading-[0.88] text-[var(--ink)]">
          SIGN IN.
        </h1>
        <p className="text-sm sm:text-base font-medium text-[var(--ink)]/85">
          Sign in to keep your lost &amp; found reports together, or browse the open board directly.
        </p>
      </div>

      {loadingSession ? (
        <div className="skeleton-shimmer h-56 w-full border-2 border-[var(--ink)]/20" />
      ) : user ? (
        /* Signed-in State */
        <section className="border-2 border-[var(--ink)] bg-[var(--green)] text-[var(--ink)] p-6 sm:p-8 space-y-6 hard-shadow">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <span className="border-2 border-[var(--ink)] bg-[var(--paper)] p-2">
                <CheckIcon className="w-6 h-6 text-[var(--ink)]" />
              </span>
              <div>
                <div className="font-mono-label font-semibold">
                  ACTIVE SESSION
                </div>
                <h2 className="font-display text-4xl sm:text-5xl leading-none mt-0.5">
                  SIGNED IN
                </h2>
              </div>
            </div>

            <button
              type="button"
              onClick={handleSignOut}
              className="hard-press border-2 border-[var(--ink)] bg-[var(--paper)] px-4 py-2 font-mono-label font-semibold text-[var(--ink)]"
            >
              SIGN OUT
            </button>
          </div>

          <div className="border-2 border-[var(--ink)] bg-[var(--paper)] p-4 space-y-1 font-mono-label text-[var(--ink)]">
            <div>EMAIL: {user.email}</div>
            <div>USER ID: {user.id}</div>
          </div>

          <div className="flex flex-wrap gap-3">
            <Link
              href="/my-reports"
              className="hard-press inline-flex items-center gap-2 border-2 border-[var(--ink)] bg-[var(--accent)] px-5 py-3 font-mono-label font-semibold text-[var(--ink)]"
            >
              <span>GO TO MY REPORTS</span>
              <ArrowRightIcon className="w-4 h-4" />
            </Link>
            <Link
              href="/help-me-find-it"
              className="hard-press inline-flex items-center gap-2 border-2 border-[var(--ink)] bg-[var(--paper)] px-5 py-3 font-mono-label font-semibold text-[var(--ink)]"
            >
              <span>REPORT AN ITEM</span>
              <ArrowRightIcon className="w-4 h-4" />
            </Link>
          </div>
        </section>
      ) : (
        /* Sign In / Create Account / Magic Link Card */
        <section className="border-2 border-[var(--ink)] bg-[var(--paper)] hard-shadow">
          {/* Mode Tabs */}
          <div className={"grid border-b-2 border-[var(--ink)] " + (magicLinkAvailable ? "grid-cols-3" : "grid-cols-2")}>
            {(
              [
                { id: "signin", label: "SIGN IN" },
                { id: "signup", label: "CREATE ACCOUNT" },
                { id: "magic", label: "MAGIC LINK" },
              ] as const
            ).filter((tab) => tab.id !== "magic" || magicLinkAvailable).map((tab) => (
              <button
                key={tab.id}
                type="button"
                aria-pressed={mode === tab.id}
                onClick={() => {
                  setMode(tab.id);
                  setError(null);
                  setNetworkBlocked(false);
                  setSuccessMsg(null);
                }}
                className={`border-r-2 last:border-r-0 border-[var(--ink)] py-3 font-mono-label font-semibold transition-colors ${
                  mode === tab.id
                    ? "bg-[var(--ink)] text-[var(--paper)]"
                    : "bg-[var(--paper)] text-[var(--ink)] hover:bg-[var(--accent)]/25"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <form onSubmit={handleSubmit} className="p-6 sm:p-8 space-y-5">
            <div>
              <label htmlFor="auth-email" className="block font-mono-label font-semibold mb-1.5">
                EMAIL ADDRESS
              </label>
              <input
                id="auth-email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full border-2 border-[var(--ink)] bg-[var(--paper)] px-4 py-2.5 text-sm text-[var(--ink)] placeholder:text-[var(--ink)]/45 focus:outline-none focus:bg-[var(--accent)]/15"
              />
            </div>

            {mode !== "magic" && (
              <div>
                <label
                  htmlFor="auth-password"
                  className="block font-mono-label font-semibold mb-1.5"
                >
                  PASSWORD
                </label>
                <input
                  id="auth-password"
                  type="password"
                  autoComplete={mode === "signup" ? "new-password" : "current-password"}
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  className="w-full border-2 border-[var(--ink)] bg-[var(--paper)] px-4 py-2.5 text-sm text-[var(--ink)] placeholder:text-[var(--ink)]/45 focus:outline-none focus:bg-[var(--accent)]/15"
                />
              </div>
            )}

            {error && (
              <div className="border-2 border-[var(--ink)] bg-[var(--danger)] p-4 space-y-3 text-white">
                <div role="alert" className="font-mono-label">{error}</div>
                {networkBlocked && (
                  <div className="flex flex-wrap gap-2">
                    {mode !== "signup" && (
                      <button
                        type="button"
                        onClick={() => {
                          setMode("signup");
                          setError(null);
                          setNetworkBlocked(false);
                          setSuccessMsg(null);
                        }}
                        className="border-2 border-white bg-[var(--accent)] px-3 py-1.5 font-mono-label font-semibold text-[var(--ink)]"
                      >
                        CREATE LOCAL ACCOUNT INSTEAD →
                      </button>
                    )}
                    {demoSessionAvailable && (
                      <button
                        type="button"
                        onClick={() => void submitAuth("local_demo")}
                        className="border-2 border-white bg-[var(--paper)] px-3 py-1.5 font-mono-label font-semibold text-[var(--ink)]"
                      >
                        CONTINUE WITH LOCAL SESSION INSTEAD →
                      </button>
                    )}
                  </div>
                )}
              </div>
            )}

            {successMsg && (
              <div role="status" className="border-2 border-[var(--ink)] bg-[var(--green)] px-4 py-3 font-mono-label font-semibold text-[var(--ink)]">
                {successMsg}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="hard-press w-full flex items-center justify-between border-2 border-[var(--ink)] bg-[var(--accent)] px-6 py-4 text-[var(--ink)] disabled:opacity-60"
            >
              <span className="font-display text-3xl leading-none">
                {submitting
                  ? "SIGNING IN..."
                  : mode === "signin"
                    ? "SIGN IN"
                    : mode === "signup"
                      ? "CREATE ACCOUNT"
                      : "SEND MAGIC LINK"}
              </span>
              <ArrowRightIcon className="w-6 h-6" />
            </button>
          </form>
        </section>
      )}
    </div>
  );
}
