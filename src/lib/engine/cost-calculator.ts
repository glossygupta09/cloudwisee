import {
  ABES_RATE_CARD,
  ELASTICITY_CONFIG,
  IAAS_VM_TIERS,
  PAAS_INSTANCE_SPEC,
  type ComputeOptionSpec,
} from "../config/abes-cloud";
import type {
  BreakEvenPoint,
  BreakEvenResult,
  CostComparisonResult,
  CostOptionBreakdown,
  MixedPlanCandidate,
  MixedPlanResult,
  VmTierEvaluation,
  WorkloadInput,
} from "../types";
import { round2, safeCeilDiv } from "./math";

/**
 * Select the smallest IaaS VM tier whose single-node capacity satisfies peakRps.
 * If peakRps exceeds even the Large VM (400 req/s), returns Large VM paired with
 * the required horizontal instance count (never silently under-provisions!).
 */
export function selectSmallestIaasTier(peakRps: number): {
  tier: ComputeOptionSpec;
  instanceCount: number;
  multiInstanceScaled: boolean;
} {
  // Check Small -> Medium -> Large in ascending capacity order
  for (const tier of IAAS_VM_TIERS) {
    if (tier.capacityRps >= peakRps) {
      return {
        tier,
        instanceCount: 1,
        multiInstanceScaled: false,
      };
    }
  }
  // Peak exceeds a single Large VM (400 req/s): scale horizontally with Large VMs
  const largest = IAAS_VM_TIERS[IAAS_VM_TIERS.length - 1];
  const count = Math.max(1, safeCeilDiv(peakRps, largest.capacityRps));
  return {
    tier: largest,
    instanceCount: count,
    multiInstanceScaled: count > 1,
  };
}

/**
 * Calculate the exact 5-way monthly cloud cost comparison using the ABES Cloud rate card.
 * Billing window: 30 days = 720 hours.
 */
export function calculateCostComparison(
  input: WorkloadInput
): CostComparisonResult {
  const curve = input.trafficCurve;
  const peakRps = Math.max(...curve, 0);
  const minRps = curve.length > 0 ? Math.min(...curve) : 0;
  const averageRps =
    curve.length > 0 ? curve.reduce((sum, v) => sum + v, 0) / curve.length : 0;
  const peakToAverageRatio = averageRps > 0 ? round2(peakRps / averageRps) : 1;

  const billedHours = ABES_RATE_CARD.billingHoursPerMonth; // 720
  const storageCostINR = round2(
    input.storageGb * ABES_RATE_CARD.storagePerGbMonthlyINR
  );
  const transferCostINR = round2(
    input.dataTransferGb * ABES_RATE_CARD.dataTransferOutPerGbINR
  );

  // 1) IaaS VM selection (smallest sufficient tier at hard capacity)
  const iaasSelection = selectSmallestIaasTier(peakRps);
  const iaasTier = iaasSelection.tier;
  const iaasCount = iaasSelection.instanceCount;

  // Compute VM Tier evaluation matrix (Small, Medium, Large, PaaS)
  const vmTierMatrix: VmTierEvaluation[] = [
    ...IAAS_VM_TIERS,
    PAAS_INSTANCE_SPEC,
  ].map((tier) => {
    const singleInstanceSufficient = tier.capacityRps >= peakRps;
    const instancesRequiredPeakHard = Math.max(
      1,
      safeCeilDiv(peakRps, tier.capacityRps)
    );
    const instancesRequiredPeakTarget70 = Math.max(
      1,
      safeCeilDiv(peakRps, tier.capacityRps * ELASTICITY_CONFIG.targetUtilization)
    );
    const onDemandCompute =
      instancesRequiredPeakHard * tier.hourlyRateINR * billedHours;
    const reservedCompute =
      tier.serviceModel === "IaaS"
        ? onDemandCompute * ABES_RATE_CARD.reservedIaasMultiplier
        : onDemandCompute;

    return {
      id: tier.id,
      label: tier.label,
      capacityRps: tier.capacityRps,
      hourlyRateINR: tier.hourlyRateINR,
      singleInstanceSufficient,
      instancesRequiredPeakHard,
      instancesRequiredPeakTarget70,
      monthlyOnDemandFixedINR: round2(
        onDemandCompute + storageCostINR + transferCostINR
      ),
      monthlyReservedFixedINR: round2(
        reservedCompute + storageCostINR + transferCostINR
      ),
      isRecommendedTier: tier.id === iaasTier.id,
    };
  });

  // OPTION 1: On-Demand IaaS (fixed 720h peak provisioning)
  const iaasOnDemandComputeINR = round2(
    iaasCount * iaasTier.hourlyRateINR * billedHours
  );
  const iaasOnDemand: CostOptionBreakdown = {
    id: "iaas_on_demand",
    label: "On-Demand IaaS",
    serviceModel: "IaaS",
    instanceLabel: `${iaasCount}× ${iaasTier.shortLabel}`,
    instanceCount: iaasCount,
    unitCapacityRps: iaasTier.capacityRps,
    totalCapacityRps: iaasCount * iaasTier.capacityRps,
    hourlyRateINR: iaasTier.hourlyRateINR,
    billedHours,
    computeCostINR: iaasOnDemandComputeINR,
    storageCostINR,
    transferCostINR,
    totalMonthlyCostINR: round2(
      iaasOnDemandComputeINR + storageCostINR + transferCostINR
    ),
    canSatisfy: true,
    multiInstanceScaled: iaasSelection.multiInstanceScaled,
    statusMessage: iaasSelection.multiInstanceScaled
      ? `Peak (${peakRps} req/s) exceeds 1× Large VM (400 req/s); horizontally scaled to ${iaasCount}× Large VMs (${iaasCount * iaasTier.capacityRps} req/s total).`
      : `Smallest single VM meeting peak (${peakRps} req/s) is ${iaasTier.label} (${iaasTier.capacityRps} req/s).`,
    billingAssumption: `${iaasCount}× ${iaasTier.label} × ₹${iaasTier.hourlyRateINR}/hr × ${billedHours} hrs (fixed peak baseline; see Elasticity Simulator for dynamic savings).`,
  };

  // OPTION 2: Reserved IaaS (40% discount, ALWAYS billed for full 720 hours)
  const iaasReservedComputeINR = round2(
    iaasCount *
      iaasTier.hourlyRateINR *
      ABES_RATE_CARD.reservedIaasMultiplier *
      billedHours
  );
  const iaasReserved: CostOptionBreakdown = {
    id: "iaas_reserved",
    label: "Reserved IaaS",
    serviceModel: "IaaS",
    instanceLabel: `${iaasCount}× ${iaasTier.shortLabel} (Reserved)`,
    instanceCount: iaasCount,
    unitCapacityRps: iaasTier.capacityRps,
    totalCapacityRps: iaasCount * iaasTier.capacityRps,
    hourlyRateINR: round2(
      iaasTier.hourlyRateINR * ABES_RATE_CARD.reservedIaasMultiplier
    ),
    billedHours: ABES_RATE_CARD.reservedIaasBilledHours,
    computeCostINR: iaasReservedComputeINR,
    storageCostINR,
    transferCostINR,
    totalMonthlyCostINR: round2(
      iaasReservedComputeINR + storageCostINR + transferCostINR
    ),
    canSatisfy: true,
    multiInstanceScaled: iaasSelection.multiInstanceScaled,
    statusMessage: iaasSelection.multiInstanceScaled
      ? `40% discount applied on ${iaasCount}× Large VMs, committed for all 720 hours.`
      : `40% discount applied on ${iaasTier.label}, committed for all 720 hours.`,
    billingAssumption: `40% discount off ₹${iaasTier.hourlyRateINR}/hr = ₹${round2(iaasTier.hourlyRateINR * 0.6)}/hr, strictly billed for all 720 hours/month regardless of idle hours.`,
  };

  // OPTION 3: PaaS (₹6/hour per 150 req/s instance)
  const paasCount = Math.max(
    1,
    safeCeilDiv(peakRps, PAAS_INSTANCE_SPEC.capacityRps)
  );
  const paasComputeINR = round2(
    paasCount * PAAS_INSTANCE_SPEC.hourlyRateINR * billedHours
  );
  const paasOption: CostOptionBreakdown = {
    id: "paas",
    label: "PaaS",
    serviceModel: "PaaS",
    instanceLabel: `${paasCount}× PaaS Instance`,
    instanceCount: paasCount,
    unitCapacityRps: PAAS_INSTANCE_SPEC.capacityRps,
    totalCapacityRps: paasCount * PAAS_INSTANCE_SPEC.capacityRps,
    hourlyRateINR: PAAS_INSTANCE_SPEC.hourlyRateINR,
    billedHours,
    computeCostINR: paasComputeINR,
    storageCostINR,
    transferCostINR,
    totalMonthlyCostINR: round2(
      paasComputeINR + storageCostINR + transferCostINR
    ),
    canSatisfy: true,
    multiInstanceScaled: paasCount > 1,
    statusMessage:
      paasCount > 1
        ? `Scaled horizontally to ${paasCount}× PaaS instances (${paasCount * 150} req/s total) to meet ${peakRps} req/s peak.`
        : `1× PaaS instance (150 req/s) satisfies peak demand (${peakRps} req/s).`,
    billingAssumption: `${paasCount}× PaaS App Instance × ₹${PAAS_INSTANCE_SPEC.hourlyRateINR}/hr × ${billedHours} hrs (fixed peak baseline).`,
  };

  // OPTION 4: SaaS (₹150/user/month, unlimited traffic)
  const saasComputeINR = round2(
    input.users * ABES_RATE_CARD.saasPerUserMonthlyINR
  );
  const saasOption: CostOptionBreakdown = {
    id: "saas",
    label: "SaaS",
    serviceModel: "SaaS",
    instanceLabel: `${input.users} user licenses`,
    instanceCount: input.users,
    unitCapacityRps: null,
    totalCapacityRps: null,
    hourlyRateINR: null,
    billedHours: null,
    computeCostINR: saasComputeINR,
    storageCostINR,
    transferCostINR,
    totalMonthlyCostINR: round2(
      saasComputeINR + storageCostINR + transferCostINR
    ),
    canSatisfy: true,
    multiInstanceScaled: false,
    statusMessage: `Unlimited traffic capacity for ${input.users.toLocaleString("en-IN")} users.`,
    billingAssumption: `${input.users.toLocaleString("en-IN")} users × ₹${ABES_RATE_CARD.saasPerUserMonthlyINR}/user/month (plus ABES rate-card storage & transfer for apples-to-apples comparison).`,
  };

  // OPTION 5: On-Premise Server (₹2,40,000 / 36 + ₹3,000/month upkeep, 400 req/s cap per server)
  const onPremMonthlyPerServer =
    ABES_RATE_CARD.onPremise.hardwareCapexINR /
      ABES_RATE_CARD.onPremise.amortizationMonths +
    ABES_RATE_CARD.onPremise.monthlyUpkeepINR; // 6666.666... + 3000 = 9666.666...
  const onPremSingleSufficient =
    peakRps <= ABES_RATE_CARD.onPremise.capacityRps;
  const onPremRequiredServers = Math.max(
    1,
    safeCeilDiv(peakRps, ABES_RATE_CARD.onPremise.capacityRps)
  );
  const onPremComputeINR = round2(onPremMonthlyPerServer);
  const onPremTotalINR = round2(
    onPremComputeINR + storageCostINR + transferCostINR
  );

  const onPremOption: CostOptionBreakdown = {
    id: "on_premise",
    label: "On-Premise",
    serviceModel: "On-Premise",
    instanceLabel: onPremSingleSufficient
      ? "1× Campus Server (400 req/s)"
      : `1× Server (Needs ${onPremRequiredServers}×)`,
    instanceCount: 1,
    unitCapacityRps: ABES_RATE_CARD.onPremise.capacityRps,
    totalCapacityRps: ABES_RATE_CARD.onPremise.capacityRps,
    hourlyRateINR: null,
    billedHours: null,
    computeCostINR: onPremComputeINR,
    storageCostINR,
    transferCostINR,
    totalMonthlyCostINR: onPremTotalINR,
    canSatisfy: onPremSingleSufficient,
    multiInstanceScaled: false,
    statusMessage: onPremSingleSufficient
      ? `1× on-premise server (400 req/s) comfortably handles peak traffic (${peakRps} req/s).`
      : `Insufficient capacity! A single on-premise server supports only 400 req/s, which cannot satisfy peak traffic of ${peakRps} req/s. You would need ${onPremRequiredServers}× servers (~${round2(onPremRequiredServers * onPremMonthlyPerServer + storageCostINR + transferCostINR).toLocaleString("en-IN")}/month amortized).`,
    billingAssumption:
      "₹2,40,000 hardware amortized over 36 months (₹6,666.67/mo) + ₹3,000/mo power & upkeep + rate-card storage & transfer. Single server is capped at 400 req/s.",
  };

  const options: CostOptionBreakdown[] = [
    iaasOnDemand,
    iaasReserved,
    paasOption,
    saasOption,
    onPremOption,
  ];

  // Determine cheapest & most expensive SUITABLE options (never pick an under-provisioned option!)
  const suitableOptions = options.filter((opt) => opt.canSatisfy);
  const sortedSuitable = [...suitableOptions].sort(
    (a, b) => a.totalMonthlyCostINR - b.totalMonthlyCostINR
  );

  const cheapestSuitable = sortedSuitable[0] ?? null;
  const mostExpensiveSuitable =
    sortedSuitable[sortedSuitable.length - 1] ?? null;
  const estimatedMonthlySavingsINR =
    cheapestSuitable && mostExpensiveSuitable
      ? round2(
          mostExpensiveSuitable.totalMonthlyCostINR -
            cheapestSuitable.totalMonthlyCostINR
        )
      : 0;

  return {
    peakRps: round2(peakRps),
    averageRps: round2(averageRps),
    minRps: round2(minRps),
    peakToAverageRatio,
    selectedIaasTier: iaasTier,
    selectedIaasCountHard: iaasCount,
    paasCountHard: paasCount,
    options,
    vmTierMatrix,
    cheapestSuitable,
    mostExpensiveSuitable,
    estimatedMonthlySavingsINR,
    savingsVsOptionLabel: mostExpensiveSuitable?.label ?? "",
    storageCostINR,
    transferCostINR,
    assumptions: [
      "Billing cycle is strictly 30 days (720 hours).",
      "Storage is charged at ₹2/GB/month and outgoing data transfer at ₹5/GB across all options for apples-to-apples comparison.",
      "On-Demand IaaS and PaaS monthly baselines provision fixed peak capacity for all 720 hours; check the Elasticity Simulator to see auto-scaling savings.",
      "Reserved IaaS applies a 40% discount and strictly charges all 720 hours regardless of actual usage.",
      "On-Premise hardware (₹2,40,000) is amortized evenly over 36 months (₹6,666.67/month) plus ₹3,000/month power and upkeep. Capacity is capped at 400 req/s per server.",
      "All figures are simulated using the fictional ABES Cloud rate card — no real cloud charges occur.",
    ],
  };
}

/**
 * BONUS 1: Break-even analysis comparing cumulative costs over 60 months.
 * Shows the exact month when On-Premise becomes cheaper than each cloud option.
 * Uses the exact number of on-premise servers needed to satisfy peak traffic (fair comparison).
 */
export function calculateBreakEvenAnalysis(
  costComparison: CostComparisonResult,
  horizonMonths = 60
): BreakEvenResult {
  const serversRequiredForPeak = Math.max(
    1,
    safeCeilDiv(costComparison.peakRps, ABES_RATE_CARD.onPremise.capacityRps)
  );
  const onPremiseUpfrontINR =
    serversRequiredForPeak * ABES_RATE_CARD.onPremise.hardwareCapexINR;
  const onPremiseMonthlyRecurringINR = round2(
    serversRequiredForPeak * ABES_RATE_CARD.onPremise.monthlyUpkeepINR +
      costComparison.storageCostINR +
      costComparison.transferCostINR
  );

  const byId = Object.fromEntries(
    costComparison.options.map((o) => [o.id, o.totalMonthlyCostINR])
  );

  const points: BreakEvenPoint[] = [];
  let vsIaasOnDemand: number | null = null;
  let vsIaasReserved: number | null = null;
  let vsPaas: number | null = null;
  let vsSaas: number | null = null;

  for (let month = 1; month <= horizonMonths; month++) {
    const onPremCum = round2(
      onPremiseUpfrontINR + month * onPremiseMonthlyRecurringINR
    );
    const odCum = round2(month * byId.iaas_on_demand);
    const resCum = round2(month * byId.iaas_reserved);
    const paasCum = round2(month * byId.paas);
    const saasCum = round2(month * byId.saas);

    if (vsIaasOnDemand === null && onPremCum <= odCum) vsIaasOnDemand = month;
    if (vsIaasReserved === null && onPremCum <= resCum) vsIaasReserved = month;
    if (vsPaas === null && onPremCum <= paasCum) vsPaas = month;
    if (vsSaas === null && onPremCum <= saasCum) vsSaas = month;

    points.push({
      month,
      onPremiseCumulativeINR: onPremCum,
      iaasOnDemandCumulativeINR: odCum,
      iaasReservedCumulativeINR: resCum,
      paasCumulativeINR: paasCum,
      saasCumulativeINR: saasCum,
    });
  }

  return {
    serversRequiredForPeak,
    onPremiseUpfrontINR,
    onPremiseMonthlyRecurringINR,
    points,
    breakEvenMonths: {
      vsIaasOnDemand,
      vsIaasReserved,
      vsPaas,
      vsSaas,
    },
    assumptionNote: `On-premise cumulative cash outflow counts ${serversRequiredForPeak}× ₹2,40,000 upfront hardware at Month 0 plus ${serversRequiredForPeak}× ₹3,000/month upkeep, storage, and transfer. Cloud options incur zero upfront CAPEX and bill monthly. Horizon: ${horizonMonths} months.`,
  };
}

/**
 * BONUS 2: Mixed Reserved + On-Demand Optimizer.
 * Evaluates every possible reserved base instance count b from 0 to peakRequiredInstances.
 * Each reserved base instance is ALWAYS billed for 720 hours at 40% discount.
 * Peak hours exceeding b are covered by on-demand instances (scaled per hour × 30 days).
 */
export function calculateMixedReservedPlan(
  trafficCurve: number[],
  storageCostINR: number,
  transferCostINR: number,
  iaasTier: ComputeOptionSpec
): MixedPlanResult {
  const effectiveCap =
    iaasTier.capacityRps * ELASTICITY_CONFIG.targetUtilization;
  const requiredPerHour = trafficCurve.map((rps) =>
    Math.max(ELASTICITY_CONFIG.minInstances, safeCeilDiv(rps, effectiveCap))
  );
  const maxRequired = Math.max(...requiredPerHour, 1);

  const candidates: MixedPlanCandidate[] = [];
  const billedHours = ABES_RATE_CARD.reservedIaasBilledHours; // 720
  const reservedHourly =
    iaasTier.hourlyRateINR * ABES_RATE_CARD.reservedIaasMultiplier;

  const allOnDemandCompute = round2(
    requiredPerHour.reduce((sum, req) => sum + req * iaasTier.hourlyRateINR, 0) *
      ABES_RATE_CARD.billingDaysPerMonth
  );
  const allReservedCompute = round2(maxRequired * reservedHourly * billedHours);

  for (let base = 0; base <= maxRequired; base++) {
    const monthlyReservedCostINR = round2(base * reservedHourly * billedHours);
    const dailyBurstInstanceHours = requiredPerHour.reduce(
      (sum, req) => sum + Math.max(0, req - base),
      0
    );
    const monthlyOnDemandBurstCostINR = round2(
      dailyBurstInstanceHours *
        iaasTier.hourlyRateINR *
        ABES_RATE_CARD.billingDaysPerMonth
    );
    const monthlyComputeCostINR = round2(
      monthlyReservedCostINR + monthlyOnDemandBurstCostINR
    );
    const maxOnDemandBurst = Math.max(0, maxRequired - base);

    candidates.push({
      reservedInstances: base,
      maxOnDemandBurst,
      monthlyReservedCostINR,
      monthlyOnDemandBurstCostINR,
      monthlyComputeCostINR,
      monthlyTotalWithStorageTransferINR: round2(
        monthlyComputeCostINR + storageCostINR + transferCostINR
      ),
      savingsVsAllOnDemandINR: round2(
        allOnDemandCompute - monthlyComputeCostINR
      ),
      savingsVsAllReservedINR: round2(
        allReservedCompute - monthlyComputeCostINR
      ),
    });
  }

  const optimal = candidates.reduce((best, curr) =>
    curr.monthlyComputeCostINR < best.monthlyComputeCostINR ? curr : best
  );

  let recommendationText: string;
  if (optimal.reservedInstances === 0) {
    recommendationText = `Keep 0 reserved instances and rely on 100% elastic on-demand ${iaasTier.shortLabel}s — your traffic dips low enough that reserving even 1 base instance for 720 hours would cost more.`;
  } else if (optimal.maxOnDemandBurst === 0) {
    recommendationText = `Reserve all ${optimal.reservedInstances}× ${iaasTier.shortLabel}s for 720 hours — your traffic stays consistently high enough that 100% Reserved is cheapest.`;
  } else {
    recommendationText = `Optimal hybrid mix: Reserve ${optimal.reservedInstances}× base ${iaasTier.shortLabel}(s) for 720 hours (40% off) and burst up to ${optimal.maxOnDemandBurst}× on-demand instance(s) during peak hours, saving ₹${optimal.savingsVsAllOnDemandINR.toLocaleString("en-IN")} vs pure on-demand and ₹${optimal.savingsVsAllReservedINR.toLocaleString("en-IN")} vs pure reserved.`;
  }

  return {
    option: iaasTier,
    allOnDemandMonthlyComputeINR: allOnDemandCompute,
    allReservedMonthlyComputeINR: allReservedCompute,
    optimal,
    candidates,
    recommendationText,
  };
}
