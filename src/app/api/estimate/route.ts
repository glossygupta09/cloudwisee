import { NextRequest, NextResponse } from "next/server";
import { runCloudWiseEstimate } from "@/lib/engine/analyze";
import { workloadInputSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

/**
 * POST /api/estimate
 * Stateless calculation endpoint. Validates workload inputs and returns:
 * - Service & deployment model recommendations
 * - Exact 5-way ABES Cloud monthly cost breakdown
 * - 24-hour elasticity simulation & SLA breach analysis
 * - Break-even analysis & optimal mixed reserved/on-demand plan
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
    const result = runCloudWiseEstimate(parsed.data);
    return NextResponse.json(result, { status: 200 });
  } catch (err) {
    console.error("[POST /api/estimate] Calculation error:", err);
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Unexpected error while computing estimate.",
      },
      { status: 500 }
    );
  }
}
