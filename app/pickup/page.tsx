"use client";

import { useState, type FormEvent } from "react";

export default function PickupPage() {
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);

  async function redeem(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    setSaving(true);
    setMessage("");
    try {
      const response = await fetch("/api/pickup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          match_id: String(fields.get("match_id")).trim(),
          code: String(fields.get("code")).trim().toUpperCase(),
        }),
      });
      const result = await response.json();
      setMessage(response.ok ? "Pickup recorded." : result.error || "Pickup could not be recorded.");
    } catch {
      setMessage("Pickup could not be recorded. Try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="mx-auto max-w-lg space-y-5 px-4 py-10">
      <h1 className="font-display text-5xl">Help desk pickup</h1>
      <form onSubmit={redeem} className="grid gap-4">
        <label className="grid gap-1">Match ID<input name="match_id" required className="border-2 p-2" /></label>
        <label className="grid gap-1">Pickup code<input name="code" required minLength={6} maxLength={6} className="border-2 p-2" /></label>
        <button type="submit" disabled={saving} className="border-2 bg-[var(--accent)] p-2 font-semibold">Record handover</button>
      </form>
      <p role="status">{message}</p>
    </section>
  );
}
