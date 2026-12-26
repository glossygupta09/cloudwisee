import {
  ABES_RATE_CARD,
  ALL_COMPUTE_OPTIONS,
  ELASTICITY_CONFIG,
  type ComputeOptionSpec,
} from "../config/abes-cloud";
import type {
  ElasticitySimulationResult,
  HourlySimulationPoint,
} from "../types";
import { round1, round2, safeCeilDiv } from "./math";

/**
 * 24-Hour Elasticity Simulator (Exact Hackathon Parameters)
 *
 * - Target utilisation: 70%
 * - Minimum instances: 1
 * - Scale-up delay: 1 hour (additional instances requested in hour t serve traffic starting hour t + 1)
 * - Formula: required[h] = max(1, CEILING(rps[h] / (capacity * 0.70)))
 *
 * Hour 0 starts warm at required[0] (so the simulation does not create an
 * artificial cold-start outage at midnight before the app is live).
 * For subsequent hours, scale-up capacity arrives one hour later.
 * Scale-down is immediate, so available[h] = min(required[h], required[h - 1]).
 * An SLA breach is recorded whenever rps[h] > available[h] * hardCapacity.
 */
export function simulateElasticity(
  trafficCurve: number[],
  option: ComputeOptionSpec
): ElasticitySimulationResult {
  if (trafficCurve.length !== ELASTICITY_CONFIG.hoursInCurve) {
    throw new Error(
      `Traffic curve must have exactly ${ELASTICITY_CONFIG.hoursInCurve} hourly values`
    );
  }

  const targetUtil = ELASTICITY_CONFIG.targetUtilization; // 0.70
  const minInstances = ELASTICITY_CONFIG.minInstances; // 1
  const effectiveCapPerInstance = option.capacityRps * targetUtil;

  // Step 1: Required instances for every hour using decimal-safe ceiling
  const requiredByHour = trafficCurve.map((rps) =>
    Math.max(minInstances, safeCeilDiv(rps, effectiveCapPerInstance))
  );

  const peakRps = Math.max(...trafficCurve, 0);
  const fixedPeakInstances = Math.max(...requiredByHour, minInstances);

  // Step 2: Simulate actual available instances with 1-hour scale-up delay
  const hourly: HourlySimulationPoint[] = [];
  const slaBreachHours: number[] = [];
  const aboveTargetHours: number[] = [];

  let totalRequiredInstanceHoursDay = 0;
  let totalElasticInstanceHoursDay = 0;
  let totalFixedInstanceHoursDay = 0;
  let elasticUtilSum = 0;
  let fixedUtilSum = 0;
  let maxUtilizationPct = 0;

  for (let hour = 0; hour < ELASTICITY_CONFIG.hoursInCurve; hour++) {
    const rps = Math.max(0, trafficCurve[hour]);
    const requiredInstances = requiredByHour[hour];

    // Requested capacity arrives after one hour. Release unneeded instances
    // immediately when demand falls.
    const availableInstances =
      hour === 0
        ? requiredInstances
        : Math.min(requiredInstances, requiredByHour[hour - 1]);

    const availableCapacityRps = availableInstances * option.capacityRps;
    const targetCapacityRps = round2(availableCapacityRps * targetUtil);
    const fixedCapacityRps = fixedPeakInstances * option.capacityRps;

    const utilizationPct =
      availableCapacityRps > 0
        ? round1((rps / availableCapacityRps) * 100)
        : 0;
    const fixedUtilizationPct =
      fixedCapacityRps > 0 ? (rps / fixedCapacityRps) * 100 : 0;

    // Hard SLA breach: incoming demand exceeds actual running hard capacity
    const isSlaBreach = rps > availableCapacityRps + 1e-9;
    // Target warning: demand exceeds 70% target utilization headroom
    const isAboveTarget = !isSlaBreach && rps > targetCapacityRps + 1e-9;
    const unservedRps = isSlaBreach ? round2(rps - availableCapacityRps) : 0;

    if (isSlaBreach) slaBreachHours.push(hour);
    if (isAboveTarget) aboveTargetHours.push(hour);

    totalRequiredInstanceHoursDay += requiredInstances;
    totalElasticInstanceHoursDay += availableInstances;
    totalFixedInstanceHoursDay += fixedPeakInstances;

    elasticUtilSum += Math.min(utilizationPct, 100);
    fixedUtilSum += Math.min(fixedUtilizationPct, 100);
    if (utilizationPct > maxUtilizationPct) {
      maxUtilizationPct = utilizationPct;
    }

    hourly.push({
      hour,
      hourLabel: `${String(hour).padStart(2, "0")}:00`,
      rps: round2(rps),
      requiredInstances,
      availableInstances,
      availableCapacityRps: round2(availableCapacityRps),
      targetCapacityRps,
      utilizationPct,
      isSlaBreach,
      isAboveTarget,
      unservedRps,
      fixedPeakInstances,
      elasticHourCostINR: round2(availableInstances * option.hourlyRateINR),
      fixedHourCostINR: round2(fixedPeakInstances * option.hourlyRateINR),
      surplusInstances: Math.max(0, availableInstances - requiredInstances),
    });
  }

  // Monthly (30-day) compute cost comparisons
  const monthlyFixedComputeCostINR = round2(
    totalFixedInstanceHoursDay *
      option.hourlyRateINR *
      ABES_RATE_CARD.billingDaysPerMonth
  );
  const monthlyElasticComputeCostINR = round2(
    totalElasticInstanceHoursDay *
      option.hourlyRateINR *
      ABES_RATE_CARD.billingDaysPerMonth
  );
  const monthlyMoneySavedINR = round2(
    monthlyFixedComputeCostINR - monthlyElasticComputeCostINR
  );
  const savingsPct =
    monthlyFixedComputeCostINR > 0
      ? round1((monthlyMoneySavedINR / monthlyFixedComputeCostINR) * 100)
      : 0;

  // Over-provisioning percentages relative to ideal required instance-hours
  const fixedOverProvisioningPct =
    totalRequiredInstanceHoursDay > 0
      ? round1(
          ((totalFixedInstanceHoursDay - totalRequiredInstanceHoursDay) /
            totalRequiredInstanceHoursDay) *
            100
        )
      : 0;

  const elasticOverProvisioningPct =
    totalRequiredInstanceHoursDay > 0
      ? round1(
          ((totalElasticInstanceHoursDay - totalRequiredInstanceHoursDay) /
            totalRequiredInstanceHoursDay) *
            100
        )
      : 0;

  return {
    option,
    targetUtilizationPct: targetUtil * 100,
    minInstances,
    scaleUpDelayHours: ELASTICITY_CONFIG.scaleUpDelayHours,
    hourly,
    peakRps: round2(peakRps),
    fixedPeakInstances,
    totalRequiredInstanceHoursDay,
    totalElasticInstanceHoursDay,
    totalFixedInstanceHoursDay,
    fixedOverProvisioningPct,
    elasticOverProvisioningPct,
    monthlyFixedComputeCostINR,
    monthlyElasticComputeCostINR,
    monthlyMoneySavedINR,
    savingsPct,
    slaBreachHours,
    slaBreachCount: slaBreachHours.length,
    aboveTargetHours,
    aboveTargetCount: aboveTargetHours.length,
    avgElasticUtilizationPct: round1(elasticUtilSum / ELASTICITY_CONFIG.hoursInCurve),
    avgFixedUtilizationPct: round1(fixedUtilSum / ELASTICITY_CONFIG.hoursInCurve),
    maxUtilizationPct: round1(maxUtilizationPct),
  };
}

/**
 * Run the elasticity simulation across ALL four compute options (Small, Medium, Large, PaaS)
 * so users can compare scaling behavior instantaneously in the UI.
 */
export function simulateAllComputeOptions(
  trafficCurve: number[]
): Record<ComputeOptionSpec["id"], ElasticitySimulationResult> {
  const results = {} as Record<
    ComputeOptionSpec["id"],
    ElasticitySimulationResult
  >;
  for (const opt of ALL_COMPUTE_OPTIONS) {
    results[opt.id] = simulateElasticity(trafficCurve, opt);
  }
  return results;
}
