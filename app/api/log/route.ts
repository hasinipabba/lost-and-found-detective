import { NextResponse } from "next/server";
import { readAgentLogs } from "@/lib/storage";

/**
 * GET /api/log
 * Returns agent activity logs ordered newest first.
 */
export async function GET() {
  try {
    const logs = await readAgentLogs();
    return NextResponse.json({ logs: logs.map(({ id, agent, timestamp }) => ({
      id, agent, timestamp, message: agent + " activity",
    })) });
  } catch {
    return NextResponse.json(
      { error: "Failed to load agent logs" },
      { status: 500 }
    );
  }
}
