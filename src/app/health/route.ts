import { NextResponse } from "next/server";
import { buildHealthPayload } from "@/lib/system-info";

export const dynamic = "force-dynamic";

/**
 * Top-level GET /health endpoint required by ABES Cloud Hackathon 2026.
 * Returns roll_no from environment variable, problem: 2, and real git commit hash.
 */
export async function GET() {
  return NextResponse.json(buildHealthPayload(), { status: 200 });
}
