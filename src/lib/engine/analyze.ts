import {
  PAAS_INSTANCE_SPEC,
  getComputeOptionById,
  type ComputeOptionSpec,
} from "../config/abes-cloud";
import type { EstimateResult, WorkloadInput } from "../types";
import {
  calculateBreakEvenAnalysis,
  calculateCostComparison,
  calculateMixedReservedPlan,
} from "./cost-calculator";
import { simulateAllComputeOptions } from "./elasticity";
import { formatINR } from "./math";
import { generateRecommendation } from "./recommendation";

/**
 * Deterministic, zero-cost executive narrative generator.
 * Replaces paid LLM calls while delivering clear, personalized viva-ready insights.
 */
function buildSmartSummary(result: Omit<EstimateResult, "smartSummary">): string {
  const { input, recommendation, costComparison, elasticity, mixedPlan } = result;
  const cheapest = costComparison.cheapestSuitable;
  const breachNote =
    elasticity.slaBreachCount > 0
      ? `Watch out for ${elasticity.slaBreachCount} SLA breach hour(s) caused by the 1-hour scale-up delay (at ${elasticity.slaBreachHours.map((h) => `${String(h).padStart(2, "0")}:00`).join(", ")}). Consider pre-warming before sharp spikes.`
      : `Zero SLA breach hours occurred under the 1-hour delayed auto-scaler at 70% target utilization.`;

  const costNote = cheapest
    ? `Among suitable options, ${cheapest.label} is the most economical at ${formatINR(cheapest.totalMonthlyCostINR)}/month, saving ${formatINR(costComparison.estimatedMonthlySavingsINR)}/month compared to ${costComparison.savingsVsOptionLabel}.`
    : "No single option satisfied all capacity constraints without horizontal scaling.";

  const mixedNote = `A mixed plan (${mixedPlan.optimal.reservedInstances} reserved + up to ${mixedPlan.optimal.maxOnDemandBurst} on-demand ${mixedPlan.option.shortLabel}) brings compute cost to ${formatINR(mixedPlan.optimal.monthlyComputeCostINR)}/month.`;

  return `For "${input.name}" (${input.users.toLocaleString("en-IN")} users, peak ${costComparison.peakRps} req/s, ${input.storageGb} GB storage, ${input.dataTransferGb} GB transfer), CloudWise recommends ${recommendation.service.recommended} deployed on ${recommendation.deployment.recommended}. ${costNote} Auto-scaling cuts fixed compute waste by ${elasticity.savingsPct}% (saving ${formatINR(elasticity.monthlyMoneySavedINR)}/month). ${breachNote} ${mixedNote}`;
}

/**
 * Main stateless estimation pipeline called by POST /api/estimate
 * and server-side scenario creation/update routes.
 */
export function runCloudWiseEstimate(input: WorkloadInput): EstimateResult {
  const recommendation = generateRecommendation(input);
  const costComparison = calculateCostComparison(input);
  const elasticityByOption = simulateAllComputeOptions(input.trafficCurve);

  // Choose default simulation tier intelligently if not explicitly specified:
  // If recommendation is PaaS, use PaaS instance; otherwise use the selected smallest IaaS tier.
  const defaultTierId: ComputeOptionSpec["id"] =
    input.simulationTierId ??
    (recommendation.service.recommended === "PaaS"
      ? PAAS_INSTANCE_SPEC.id
      : costComparison.selectedIaasTier.id);

  const selectedTier = getComputeOptionById(defaultTierId);
  const elasticity = elasticityByOption[selectedTier.id];
  const breakEven = calculateBreakEvenAnalysis(costComparison, 60);
  const mixedPlan = calculateMixedReservedPlan(
    input.trafficCurve,
    costComparison.storageCostINR,
    costComparison.transferCostINR,
    costComparison.selectedIaasTier
  );

  const partial = {
    input: {
      ...input,
      simulationTierId: selectedTier.id,
    },
    recommendation,
    costComparison,
    elasticity,
    elasticityByOption,
    breakEven,
    mixedPlan,
    computedAt: new Date().toISOString(),
  };

  return {
    ...partial,
    smartSummary: buildSmartSummary(partial),
  };
}
