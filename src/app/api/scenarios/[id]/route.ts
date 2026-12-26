import { NextRequest, NextResponse } from "next/server";
import {
  DatabaseNotConfiguredError,
  deleteScenarioById,
  getScenarioById,
  updateScenarioById,
} from "@/lib/db";
import { runCloudWiseEstimate } from "@/lib/engine/analyze";
import { uuidParamSchema, workloadInputSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ id: string }> };

/** GET /api/scenarios/[id] */
export async function GET(_req: NextRequest, context: RouteContext) {
  const { id } = await context.params;
  if (!uuidParamSchema.safeParse(id).success) {
    return NextResponse.json(
      { error: "Invalid scenario ID format. Expected a UUID." },
      { status: 400 }
    );
  }

  try {
    const scenario = await getScenarioById(id);
    if (!scenario) {
      return NextResponse.json(
        { error: "Scenario not found." },
        { status: 404 }
      );
    }
    return NextResponse.json({ scenario }, { status: 200 });
  } catch (err) {
    if (err instanceof DatabaseNotConfiguredError) {
      return NextResponse.json(
        { error: err.message, databaseConfigured: false },
        { status: 503 }
      );
    }
    console.error("[GET /api/scenarios/[id]] Database error:", err);
    return NextResponse.json(
      { error: "Failed to fetch scenario from database." },
      { status: 500 }
    );
  }
}

/** PUT /api/scenarios/[id] */
export async function PUT(req: NextRequest, context: RouteContext) {
  const { id } = await context.params;
  if (!uuidParamSchema.safeParse(id).success) {
    return NextResponse.json(
      { error: "Invalid scenario ID format. Expected a UUID." },
      { status: 400 }
    );
  }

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
    const updated = await updateScenarioById(id, estimate);
    if (!updated) {
      return NextResponse.json(
        { error: "Scenario not found." },
        { status: 404 }
      );
    }
    return NextResponse.json({ scenario: updated }, { status: 200 });
  } catch (err) {
    if (err instanceof DatabaseNotConfiguredError) {
      return NextResponse.json(
        { error: err.message, databaseConfigured: false },
        { status: 503 }
      );
    }
    console.error("[PUT /api/scenarios/[id]] Database error:", err);
    return NextResponse.json(
      { error: "Failed to update scenario in database." },
      { status: 500 }
    );
  }
}

/** DELETE /api/scenarios/[id] */
export async function DELETE(_req: NextRequest, context: RouteContext) {
  const { id } = await context.params;
  if (!uuidParamSchema.safeParse(id).success) {
    return NextResponse.json(
      { error: "Invalid scenario ID format. Expected a UUID." },
      { status: 400 }
    );
  }

  try {
    const deleted = await deleteScenarioById(id);
    if (!deleted) {
      return NextResponse.json(
        { error: "Scenario not found." },
        { status: 404 }
      );
    }
    return NextResponse.json({ deleted: true, id }, { status: 200 });
  } catch (err) {
    if (err instanceof DatabaseNotConfiguredError) {
      return NextResponse.json(
        { error: err.message, databaseConfigured: false },
        { status: 503 }
      );
    }
    console.error("[DELETE /api/scenarios/[id]] Database error:", err);
    return NextResponse.json(
      { error: "Failed to delete scenario from database." },
      { status: 500 }
    );
  }
}
