import type { ComputeOptionSpec } from "./config/abes-cloud";

export type ServiceModel = "IaaS" | "PaaS" | "SaaS";
export type DeploymentModel =
  | "Public Cloud"
  | "Private Cloud"
  | "Hybrid Cloud"
  | "Community Cloud";

export type CostOptionId =
  | "iaas_on_demand"
  | "iaas_reserved"
  | "paas"
  | "saas"
  | "on_premise";

export interface WorkloadInput {
  name: string;
  users: number;
  trafficCurve: number[]; // Exactly 24 hourly req/s values
  storageGb: number;
  dataTransferGb: number;
  requiresOsControl: boolean;
  mustStayOnCampus: boolean;
  /** Optional: Shared infrastructure with peer institutions (Community Cloud trigger) */
  sharedCommunity?: boolean;
  /** Optional: Standard off-the-shelf software needing no custom code (SaaS trigger) */
  readyToUseApp?: boolean;
  /** Optional: Selected compute option for elasticity simulation */
  simulationTierId?: ComputeOptionSpec["id"];
}

export interface ModelRecommendation<T extends string> {
  recommended: T;
  confidence: "High" | "Medium";
  ruleId: string;
  reason: string;
  advantages: string[];
  limitations: string[];
  alternative: T;
  whyNotAlternative: string;
  triggeredSignals: string[];
}

export interface RecommendationResult {
  service: ModelRecommendation<ServiceModel>;
  deployment: ModelRecommendation<DeploymentModel>;
  summaryNote: string;
}

export interface CostOptionBreakdown {
  id: CostOptionId;
  label: string;
  serviceModel: ServiceModel | "On-Premise";
  instanceLabel: string;
  instanceCount: number;
  unitCapacityRps: number | null; // null = unlimited (SaaS)
  totalCapacityRps: number | null;
  hourlyRateINR: number | null;
  billedHours: number | null;
  computeCostINR: number;
  storageCostINR: number;
  transferCostINR: number;
  totalMonthlyCostINR: number;
  /** False when a single-node/fixed option cannot safely satisfy peak traffic */
  canSatisfy: boolean;
  /** True when horizontal scaling (multiple instances) is used to meet peak */
  multiInstanceScaled: boolean;
  statusMessage: string;
  billingAssumption: string;
}

export interface VmTierEvaluation {
  id: ComputeOptionSpec["id"];
  label: string;
  capacityRps: number;
  hourlyRateINR: number;
  singleInstanceSufficient: boolean;
  instancesRequiredPeakHard: number;
  instancesRequiredPeakTarget70: number;
  monthlyOnDemandFixedINR: number;
  monthlyReservedFixedINR: number;
  isRecommendedTier: boolean;
}

export interface CostComparisonResult {
  peakRps: number;
  averageRps: number;
  minRps: number;
  peakToAverageRatio: number;
  selectedIaasTier: ComputeOptionSpec;
  selectedIaasCountHard: number;
  paasCountHard: number;
  options: CostOptionBreakdown[];
  vmTierMatrix: VmTierEvaluation[];
  cheapestSuitable: CostOptionBreakdown | null;
  mostExpensiveSuitable: CostOptionBreakdown | null;
  estimatedMonthlySavingsINR: number;
  savingsVsOptionLabel: string;
  storageCostINR: number;
  transferCostINR: number;
  assumptions: string[];
}

export interface HourlySimulationPoint {
  hour: number;
  hourLabel: string; // e.g., "00:00"
  rps: number;
  /** Required instances at 70% target utilization, min 1 */
  requiredInstances: number;
  /** Actual available instances considering 1-hour scale-up delay */
  availableInstances: number;
  /** Hard capacity (availableInstances * capacityRps) */
  availableCapacityRps: number;
  /** Effective target capacity (availableCapacityRps * 0.70) */
  targetCapacityRps: number;
  /** Utilization % relative to hard capacity of available instances */
  utilizationPct: number;
  /** True if rps > availableCapacityRps */
  isSlaBreach: boolean;
  /** True if rps > targetCapacityRps (but <= hard capacity) */
  isAboveTarget: boolean;
  /** Unserved req/s during SLA breach (max(0, rps - availableCapacityRps)) */
  unservedRps: number;
  /** Fixed peak instances for comparison */
  fixedPeakInstances: number;
  /** Instance-hours cost for elastic scaling during this hour */
  elasticHourCostINR: number;
  /** Instance-hours cost for fixed peak during this hour */
  fixedHourCostINR: number;
  /** Idle capacity (availableInstances - requiredInstances, floored at 0) */
  surplusInstances: number;
}

export interface ElasticitySimulationResult {
  option: ComputeOptionSpec;
  targetUtilizationPct: number;
  minInstances: number;
  scaleUpDelayHours: number;
  hourly: HourlySimulationPoint[];
  peakRps: number;
  fixedPeakInstances: number;
  totalRequiredInstanceHoursDay: number;
  totalElasticInstanceHoursDay: number;
  totalFixedInstanceHoursDay: number;
  /** Over-provisioning % of fixed provisioning compared to actual required instance-hours */
  fixedOverProvisioningPct: number;
  /** Over-provisioning % of delayed auto-scaling compared to ideal required instance-hours */
  elasticOverProvisioningPct: number;
  /** Monthly (30-day) compute cost with fixed peak provisioning */
  monthlyFixedComputeCostINR: number;
  /** Monthly (30-day) compute cost with auto-scaling (actual available instances) */
  monthlyElasticComputeCostINR: number;
  /** Monthly savings (fixed - elastic) */
  monthlyMoneySavedINR: number;
  savingsPct: number;
  /** Hours where demand exceeds actual available hard capacity */
  slaBreachHours: number[];
  slaBreachCount: number;
  /** Hours where demand exceeds 70% target capacity (warning zone) */
  aboveTargetHours: number[];
  aboveTargetCount: number;
  /** Average hard-capacity utilization across 24 hours under auto-scaling */
  avgElasticUtilizationPct: number;
  /** Average hard-capacity utilization across 24 hours under fixed provisioning */
  avgFixedUtilizationPct: number;
  /** Max utilization reached during the 24-hour curve */
  maxUtilizationPct: number;
}

export interface BreakEvenPoint {
  month: number;
  onPremiseCumulativeINR: number;
  iaasOnDemandCumulativeINR: number;
  iaasReservedCumulativeINR: number;
  paasCumulativeINR: number;
  saasCumulativeINR: number;
}

export interface BreakEvenResult {
  serversRequiredForPeak: number;
  onPremiseUpfrontINR: number;
  onPremiseMonthlyRecurringINR: number;
  points: BreakEvenPoint[];
  breakEvenMonths: {
    vsIaasOnDemand: number | null;
    vsIaasReserved: number | null;
    vsPaas: number | null;
    vsSaas: number | null;
  };
  assumptionNote: string;
}

export interface MixedPlanCandidate {
  reservedInstances: number;
  maxOnDemandBurst: number;
  monthlyReservedCostINR: number;
  monthlyOnDemandBurstCostINR: number;
  monthlyComputeCostINR: number;
  monthlyTotalWithStorageTransferINR: number;
  savingsVsAllOnDemandINR: number;
  savingsVsAllReservedINR: number;
}

export interface MixedPlanResult {
  option: ComputeOptionSpec;
  allOnDemandMonthlyComputeINR: number;
  allReservedMonthlyComputeINR: number;
  optimal: MixedPlanCandidate;
  candidates: MixedPlanCandidate[];
  recommendationText: string;
}

export interface EstimateResult {
  input: WorkloadInput;
  recommendation: RecommendationResult;
  costComparison: CostComparisonResult;
  elasticity: ElasticitySimulationResult;
  elasticityByOption: Record<ComputeOptionSpec["id"], ElasticitySimulationResult>;
  breakEven: BreakEvenResult;
  mixedPlan: MixedPlanResult;
  smartSummary: string;
  computedAt: string;
}

export interface StoredScenario {
  id: string;
  name: string;
  users: number;
  trafficCurve: number[];
  storageGb: number;
  dataTransferGb: number;
  requiresOsControl: boolean;
  mustStayOnCampus: boolean;
  sharedCommunity: boolean;
  readyToUseApp: boolean;
  serviceModel: ServiceModel;
  deploymentModel: DeploymentModel;
  recommendedTierId: ComputeOptionSpec["id"];
  cheapestOptionLabel: string;
  estimatedMonthlyCostINR: number;
  slaBreachCount: number;
  recommendation: RecommendationResult;
  costBreakdown: CostComparisonResult;
  simulationResults: ElasticitySimulationResult;
  breakEven?: BreakEvenResult;
  mixedPlan?: MixedPlanResult;
  createdAt: string;
  updatedAt: string;
}

export interface ScenarioComparisonResult {
  scenarioA: StoredScenario;
  scenarioB: StoredScenario;
  deltas: {
    usersDiff: number;
    peakRpsDiff: number;
    storageGbDiff: number;
    transferGbDiff: number;
    monthlyCostDiffINR: number;
    monthlyCostDiffPct: number | null;
    computeCostDiffINR: number;
    storageCostDiffINR: number;
    transferCostDiffINR: number;
    fixedInstancesDiff: number;
    elasticSavingsDiffINR: number;
    slaBreachDiff: number;
    lowerCostScenarioId: string | null;
    moreResilientScenarioId: string | null;
  };
}
