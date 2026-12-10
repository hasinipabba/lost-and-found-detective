import { NextResponse } from "next/server";
import { readStore } from "@/lib/storage";

/**
 * GET /api/log
 * Returns agent activity logs ordered newest first.
 */
export async function GET() {
  try {
    const store = await readStore();
    return NextResponse.json({ logs: store.logs.map(({ id, agent, timestamp }) => ({
      id, agent, timestamp, message: agent + " activity",
    })) });
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to load agent logs", details: String(error) },
      { status: 500 }
    );
  }
}
