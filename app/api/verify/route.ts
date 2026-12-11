import { randomUUID } from "node:crypto";
import { readSessionCookie } from "@/lib/session";
import { NextRequest, NextResponse } from "next/server";
import { runFraudGuard } from "@/lib/agents/fraudGuard";
import { pickupNotification, runNotifierAgent } from "@/lib/agents/notifier";
import {
  generateVerificationQuestions,
  judgeVerificationAnswers,
} from "@/lib/agents/verifier";
import { readStore, updateStore } from "@/lib/storage";
import { Verification } from "@/lib/types";

/**
 * POST /api/verify
 * Task A (no answers provided): generates 3 private-detail ownership questions.
 * Task B (answers provided): Verifier judges answers, FraudGuard checks abuse,
 * and Notifier issues a Campus Help Desk pickup code on success.
 */
export async function POST(request: NextRequest) {
  try {
    const user = readSessionCookie(request);
    if (!user) return NextResponse.json({ error: "Sign in to verify ownership." }, { status: 401 });
    const body = (await request.json()) as {
      match_id?: string;
      answers?: string[];
    };

    if (!body || typeof body.match_id !== "string") {
      return NextResponse.json({ error: "match_id is required" }, { status: 400 });
    }

    const store = await readStore();
    const match = store.matches.find((m) => m.id === body.match_id);
    if (!match) {
      return NextResponse.json({ error: `Match ${body.match_id} not found` }, { status: 404 });
    }

    const foundItem = store.items.find((i) => i.id === match.found_id);
    const lostItem = store.items.find((i) => i.id === match.lost_id);
    if (!foundItem) {
      return NextResponse.json({ error: "Found item record missing" }, { status: 404 });
    }

    if (lostItem?.owner_id !== user.id) {
      return NextResponse.json({ error: "This match is unavailable to your account." }, { status: 403 });
    }
    const issuedPass = store.verifications.find((v) => v.match_id === match.id && v.pickup_code);
    if (match.status === "verified" && issuedPass?.pickup_code) {
      const redeemed = Boolean(issuedPass.redeemed_at);
      const expired = !issuedPass.pickup_expires_at || Date.parse(issuedPass.pickup_expires_at) <= Date.now();
      return NextResponse.json({
        step: "result", verified: true, correct_count: issuedPass.correct_count,
        summary: redeemed ? "Pickup recorded." : expired ? "The pickup pass expired. Contact the help desk." : "Ownership previously verified.", flags: [],
        notification: redeemed || expired ? null : pickupNotification(foundItem, issuedPass.pickup_code),
      });
    }
    if (foundItem.status === "claimed" || lostItem.status === "claimed") {
      return NextResponse.json({ error: "This item has already been claimed." }, { status: 409 });
    }
    if (["ID card", "phone", "earbuds"].includes(foundItem.category)) {
      return NextResponse.json({ error: "The campus help desk verifies ownership in person for this item. Bring proof of ownership and your match ID." }, { status: 409 });
    }
    if (foundItem.private_details.length < 3) {
      return NextResponse.json({ error: "There are too few private clues for automatic verification. Contact the campus help desk." }, { status: 409 });
    }

    // TASK A: Generate 3 questions if answers aren't submitted yet
    if (!Array.isArray(body.answers)) {
      const existingPending = store.verifications.find(
        (v) => v.match_id === match.id && v.answers.length === 0 && v.questions.length === 3
      );

      const questions = existingPending
        ? existingPending.questions
        : await generateVerificationQuestions(foundItem);

      if (!existingPending) {
        const draft: Verification = {
          id: `V-${randomUUID()}`,
          match_id: match.id,
          questions,
          answers: [],
          correct_count: 0,
          flags: [],
          created_at: new Date().toISOString(),
        };
        await updateStore((s) => {
          if (!s.verifications.some((v) => v.match_id === match.id && v.answers.length === 0 && v.questions.length === 3)) {
            s.verifications.unshift(draft);
          }
          const m = s.matches.find((mx) => mx.id === match.id);
          if (m && m.status === "suggested") m.status = "verifying";
        });
      }

      return NextResponse.json({
        step: "questions",
        match_id: match.id,
        questions: (await readStore()).verifications.find((v) => v.match_id === match.id && v.answers.length === 0 && v.questions.length === 3)?.questions ?? questions,
      });
    }

    // TASK B: Judge claimant's 3 answers
    const latestPending = store.verifications.find(
      (v) => v.match_id === match.id && v.answers.length === 0 && v.questions.length === 3
    );
    if (!latestPending) return NextResponse.json({ error: "Start the ownership challenge first." }, { status: 409 });
    if (body.answers.length !== 3 || body.answers.some((a) => typeof a !== "string" || !a.trim() || a.length > 1000)) {
      return NextResponse.json({ error: "Provide three answers of up to 1,000 characters each." }, { status: 400 });
    }
    const questions = latestPending.questions;
    const answers = body.answers.map((a) => a.trim());
    const claimantName = user.id;
    const windowStart = Date.now() - 3600000;
    const recentAttempts = store.verifications.filter((v) => v.claimant_name === user.id && Date.parse(v.created_at ?? "") >= windowStart);
    if (recentAttempts.length >= 3) return NextResponse.json({ error: "Too many attempts. Try again later." }, { status: 429 });

    const judgement = await judgeVerificationAnswers(foundItem, questions, answers);

    const freshStore = await readStore();
    const flags = await runFraudGuard({
      store: freshStore,
      matchId: match.id,
      foundItem,
      claimantName,
      answers,
      correctCount: judgement.correct_count,
    });

    const verified = judgement.passed && flags.length === 0;
    const notification = verified ? await runNotifierAgent(foundItem) : null;

    const record: Verification = {
      id: `V-${randomUUID()}`,
      match_id: match.id,
      questions,
      answers,
      correct_count: judgement.correct_count,
      flags,
      claimant_name: claimantName,
      pickup_code: notification?.pickup_code,
      pickup_expires_at: notification ? new Date(Date.now() + 48 * 3600000).toISOString() : undefined,
      notifier_message: notification?.message,
      created_at: new Date().toISOString(),
    };

    const saved = await updateStore((s) => {
      const m = s.matches.find((mx) => mx.id === match.id);
      if (!m || m.status === "verified" || s.items.some((i) => (i.id === m.found_id || i.id === m.lost_id) && i.status === "claimed")) return false;
      const pendingIndex = s.verifications.findIndex((v) => v.id === latestPending.id);
      if (pendingIndex < 0) return false;
      s.verifications.splice(pendingIndex, 1);
      s.verifications.unshift(record);
      if (m) {
        m.status = verified ? "verified" : "rejected";
      }
      if (verified) {
        const fItem = s.items.find((i) => i.id === foundItem.id);
        if (fItem) fItem.status = "claimed";
        if (lostItem) {
          const lItem = s.items.find((i) => i.id === lostItem.id);
          if (lItem) lItem.status = "claimed";
        }
      }
      return true;
    });
    if (!saved) return NextResponse.json({ error: "The challenge has already been submitted." }, { status: 409 });

    return NextResponse.json({
      step: "result",
      verification_id: record.id,
      match_id: match.id,
      verified,
      correct_count: judgement.correct_count,
      summary:
        flags.length > 0 && judgement.passed
          ? "Blocked by Fraud Guard due to suspicious claiming pattern."
          : verified ? "Ownership verified." : "The answers did not establish ownership.",
      flags,
      notification,
    });
  } catch {
    return NextResponse.json(
      { error: "Failed to verify ownership." },
      { status: 500 }
    );
  }
}
