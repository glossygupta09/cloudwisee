import { NextRequest, NextResponse } from "next/server";
import { DatabaseNotConfiguredError, getScenarioById } from "@/lib/db";
import { round1, round2 } from "@/lib/engine/math";
import type { ScenarioComparisonResult } from "@/lib/types";
import { compareScenariosSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

/**
 * POST /api/scenarios/compare
 * Body: { idA: "<uuid>", idB: "<uuid>" }
 * Fetches both scenarios from Neon PostgreSQL and returns a structured diff.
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

  const parsed = compareScenariosSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Invalid comparison request.",
        details: parsed.error.flatten().fieldErrors,
      },
      { status: 400 }
    );
  }

  try {
    const [scenarioA, scenarioB] = await Promise.all([
      getScenarioById(parsed.data.idA),
      getScenarioById(parsed.data.idB),
    ]);

    if (!scenarioA || !scenarioB) {
      return NextResponse.json(
        {
          error: !scenarioA && !scenarioB
            ? "Neither scenario was found."
            : !scenarioA
              ? "Scenario A was not found."
              : "Scenario B was not found.",
        },
        { status: 404 }
      );
    }

    const cheapestA = scenarioA.costBreakdown.cheapestSuitable;
    const cheapestB = scenarioB.costBreakdown.cheapestSuitable;

    const costA = cheapestA?.totalMonthlyCostINR ?? scenarioA.estimatedMonthlyCostINR;
    const costB = cheapestB?.totalMonthlyCostINR ?? scenarioB.estimatedMonthlyCostINR;

    const monthlyCostDiffINR = round2(costB - costA);
    const monthlyCostDiffPct =
      costA > 0 ? round1(((costB - costA) / costA) * 100) : null;

    const computeA = cheapestA?.computeCostINR ?? 0;
    const computeB = cheapestB?.computeCostINR ?? 0;

    const comparison: ScenarioComparisonResult = {
      scenarioA,
      scenarioB,
      deltas: {
        usersDiff: scenarioB.users - scenarioA.users,
        peakRpsDiff: round2(
          scenarioB.costBreakdown.peakRps - scenarioA.costBreakdown.peakRps
        ),
        storageGbDiff: round2(scenarioB.storageGb - scenarioA.storageGb),
        transferGbDiff: round2(scenarioB.dataTransferGb - scenarioA.dataTransferGb),
        monthlyCostDiffINR,
        monthlyCostDiffPct,
        computeCostDiffINR: round2(computeB - computeA),
        storageCostDiffINR: round2(
          scenarioB.costBreakdown.storageCostINR -
            scenarioA.costBreakdown.storageCostINR
        ),
        transferCostDiffINR: round2(
          scenarioB.costBreakdown.transferCostINR -
            scenarioA.costBreakdown.transferCostINR
        ),
        fixedInstancesDiff:
          scenarioB.simulationResults.fixedPeakInstances -
          scenarioA.simulationResults.fixedPeakInstances,
        elasticSavingsDiffINR: round2(
          scenarioB.simulationResults.monthlyMoneySavedINR -
            scenarioA.simulationResults.monthlyMoneySavedINR
        ),
        slaBreachDiff: scenarioB.slaBreachCount - scenarioA.slaBreachCount,
        lowerCostScenarioId:
          costA === costB ? null : costA < costB ? scenarioA.id : scenarioB.id,
        moreResilientScenarioId:
          scenarioA.slaBreachCount === scenarioB.slaBreachCount
            ? null
            : scenarioA.slaBreachCount < scenarioB.slaBreachCount
              ? scenarioA.id
              : scenarioB.id,
      },
    };

    return NextResponse.json(comparison, { status: 200 });
  } catch (err) {
    if (err instanceof DatabaseNotConfiguredError) {
      return NextResponse.json(
        { error: err.message, databaseConfigured: false },
        { status: 503 }
      );
    }
    console.error("[POST /api/scenarios/compare] Database error:", err);
    return NextResponse.json(
      { error: "Failed to compare scenarios." },
      { status: 500 }
    );
  }
}
