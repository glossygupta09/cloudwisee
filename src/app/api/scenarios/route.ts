import { NextRequest, NextResponse } from "next/server";
import {
  DatabaseNotConfiguredError,
  insertScenario,
  listScenarios,
} from "@/lib/db";
import { runCloudWiseEstimate } from "@/lib/engine/analyze";
import { workloadInputSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

/**
 * GET /api/scenarios
 * Lists all saved scenarios from Neon PostgreSQL.
 */
export async function GET() {
  try {
    const items = await listScenarios();
    return NextResponse.json(
      { scenarios: items, count: items.length, databaseConfigured: true },
      { status: 200 }
    );
  } catch (err) {
    if (err instanceof DatabaseNotConfiguredError) {
      return NextResponse.json(
        {
          error: err.message,
          databaseConfigured: false,
          scenarios: [],
        },
        { status: 503 }
      );
    }
    console.error("[GET /api/scenarios] Database error:", err);
    return NextResponse.json(
      { error: "Failed to retrieve scenarios from database." },
      { status: 500 }
    );
  }
}

/**
 * POST /api/scenarios
 * Validates input, recomputes everything server-side (never trusts client totals),
 * and persists the scenario in Neon PostgreSQL.
 */
export async function POST(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON request body." },
      { status: 400 }
    );
  }

  const parsed = workloadInputSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Validation failed. Please review your workload inputs.",
        details: parsed.error.flatten().fieldErrors,
      },
      { status: 400 }
    );
  }

  try {
    const estimate = runCloudWiseEstimate(parsed.data);
    const saved = await insertScenario(estimate);
    return NextResponse.json(
      { scenario: saved, shareUrl: `/scenario/${saved.id}` },
      { status: 201 }
    );
  } catch (err) {
    if (err instanceof DatabaseNotConfiguredError) {
      return NextResponse.json(
        { error: err.message, databaseConfigured: false },
        { status: 503 }
      );
    }
    console.error("[POST /api/scenarios] Database error:", err);
    return NextResponse.json(
      { error: "Failed to save scenario to database." },
      { status: 500 }
    );
  }
}
