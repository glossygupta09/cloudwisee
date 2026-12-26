/**
 * ============================================================================
 * ABES CLOUD RATE CARD & SYSTEM PARAMETERS (SINGLE SOURCE OF TRUTH)
 * ============================================================================
 * Every cost calculation, elasticity simulation, and comparison in CloudWise
 * reads directly from this configuration file.
 *
 * IMPORTANT: Do not alter these values — they match the official
 * ABES Cloud Computing Hackathon 2026 Problem Statement 2 rate card.
 */

export const BILLING_DAYS = 30;
export const HOURS_PER_DAY = 24;
export const HOURS_PER_MONTH = BILLING_DAYS * HOURS_PER_DAY; // 720 hours

/**
 * Elasticity Simulator Parameters
 */
export const ELASTICITY_CONFIG = {
  /** Auto-scaler targets 70% utilization of rated instance capacity */
  targetUtilization: 0.7,
  /** At least 1 instance must always remain active */
  minInstances: 1,
  /** Newly requested instances become available after 1 hour */
  scaleUpDelayHours: 1,
  /** Hours in a complete simulation cycle */
  hoursInCurve: 24,
} as const;

/**
 * Compute Option Definitions (Exact ABES Cloud Rate Card)
 */
export interface ComputeOptionSpec {
  id: "iaas_small" | "iaas_medium" | "iaas_large" | "paas";
  label: string;
  shortLabel: string;
  serviceModel: "IaaS" | "PaaS";
  /** Cost per hour in INR */
  hourlyRateINR: number;
  /** Maximum rated capacity in requests per second (hard cap) */
  capacityRps: number;
  /** Effective capacity at 70% target utilization (capacityRps * 0.70) */
  targetCapacityRps: number;
}

export const IAAS_VM_TIERS: readonly ComputeOptionSpec[] = [
  {
    id: "iaas_small",
    label: "IaaS VM Small",
    shortLabel: "VM Small",
    serviceModel: "IaaS",
    hourlyRateINR: 4,
    capacityRps: 100,
    targetCapacityRps: 70,
  },
  {
    id: "iaas_medium",
    label: "IaaS VM Medium",
    shortLabel: "VM Medium",
    serviceModel: "IaaS",
    hourlyRateINR: 8,
    capacityRps: 200,
    targetCapacityRps: 140,
  },
  {
    id: "iaas_large",
    label: "IaaS VM Large",
    shortLabel: "VM Large",
    serviceModel: "IaaS",
    hourlyRateINR: 16,
    capacityRps: 400,
    targetCapacityRps: 280,
  },
] as const;

export const PAAS_INSTANCE_SPEC: ComputeOptionSpec = {
  id: "paas",
  label: "PaaS App Instance",
  shortLabel: "PaaS Instance",
  serviceModel: "PaaS",
  hourlyRateINR: 6,
  capacityRps: 150,
  targetCapacityRps: 105,
};

export const ALL_COMPUTE_OPTIONS: readonly ComputeOptionSpec[] = [
  ...IAAS_VM_TIERS,
  PAAS_INSTANCE_SPEC,
] as const;

/**
 * Full ABES Cloud Rate Card
 */
export const ABES_RATE_CARD = {
  currency: "INR",
  currencySymbol: "₹",
  billingHoursPerMonth: HOURS_PER_MONTH, // 720
  billingDaysPerMonth: BILLING_DAYS, // 30

  /** Reserved IaaS discount (40% off on-demand, always billed for 720 hours) */
  reservedIaasDiscountRate: 0.4,
  reservedIaasMultiplier: 0.6, // 1 - 0.40
  reservedIaasBilledHours: 720,

  /** SaaS subscription: ₹150 per user per month, unlimited traffic */
  saasPerUserMonthlyINR: 150,

  /** On-premise server: ₹2,40,000 amortized over 36 months + ₹3,000/month upkeep */
  onPremise: {
    hardwareCapexINR: 240_000,
    amortizationMonths: 36,
    monthlyUpkeepINR: 3_000,
    capacityRps: 400,
  },

  /** Storage: ₹2 per GB per month */
  storagePerGbMonthlyINR: 2,

  /** Data transfer out: ₹5 per GB */
  dataTransferOutPerGbINR: 5,
} as const;

/**
 * Workload Preset Templates
 * Each template provides a realistic 24-hour request-per-second curve
 * (indices 0 through 23 represent 00:00 through 23:00).
 */
export interface WorkloadPreset {
  id: "college_erp" | "food_delivery" | "ecommerce" | "custom";
  name: string;
  description: string;
  users: number;
  storageGb: number;
  dataTransferGb: number;
  requiresOsControl: boolean;
  mustStayOnCampus: boolean;
  sharedCommunity: boolean;
  readyToUseApp: boolean;
  trafficCurve: number[];
}

export const WORKLOAD_PRESETS: readonly WorkloadPreset[] = [
  {
    id: "college_erp",
    name: "College ERP Portal",
    description:
      "Campus attendance, grades, and fee portal with daytime academic spikes and on-campus data compliance.",
    users: 800,
    storageGb: 250,
    dataTransferGb: 180,
    requiresOsControl: false,
    mustStayOnCampus: true,
    sharedCommunity: false,
    readyToUseApp: false,
    trafficCurve: [
      12, 10, 8, 8, 10, 18,
      45, 95, 160, 210, 240, 220,
      150, 190, 230, 215, 170, 120,
      85, 70, 55, 40, 28, 18,
    ],
  },
  {
    id: "food_delivery",
    name: "Food Delivery Platform",
    description:
      "Consumer ordering app with sharp lunch (12–14h) and dinner (19–22h) peaks requiring rapid elasticity.",
    users: 2500,
    storageGb: 180,
    dataTransferGb: 450,
    requiresOsControl: false,
    mustStayOnCampus: false,
    sharedCommunity: false,
    readyToUseApp: false,
    trafficCurve: [
      25, 15, 10, 8, 8, 12,
      20, 35, 55, 75, 110, 220,
      360, 330, 190, 110, 95, 130,
      250, 390, 370, 260, 140, 60,
    ],
  },
  {
    id: "ecommerce",
    name: "E-commerce Storefront",
    description:
      "High-volume online retail platform with sustained afternoon traffic, flash-sale bursts, and custom runtime needs.",
    users: 1200,
    storageGb: 500,
    dataTransferGb: 900,
    requiresOsControl: true,
    mustStayOnCampus: false,
    sharedCommunity: false,
    readyToUseApp: false,
    trafficCurve: [
      40, 30, 22, 20, 24, 35,
      60, 95, 140, 190, 260, 310,
      330, 300, 320, 350, 380, 420,
      460, 440, 380, 280, 160, 80,
    ],
  },
  {
    id: "custom",
    name: "Custom Workload",
    description:
      "Start with a balanced baseline curve and edit every hourly value manually to match your application.",
    users: 200,
    storageGb: 100,
    dataTransferGb: 120,
    requiresOsControl: false,
    mustStayOnCampus: false,
    sharedCommunity: false,
    readyToUseApp: false,
    trafficCurve: [
      20, 20, 20, 20, 25, 35,
      50, 75, 100, 125, 140, 135,
      120, 130, 145, 140, 120, 100,
      85, 70, 55, 45, 30, 25,
    ],
  },
] as const;

export const DEFAULT_PRESET = WORKLOAD_PRESETS[0];

/**
 * Helper to look up a compute option by ID
 */
export function getComputeOptionById(
  id: ComputeOptionSpec["id"]
): ComputeOptionSpec {
  const found = ALL_COMPUTE_OPTIONS.find((opt) => opt.id === id);
  return found ?? IAAS_VM_TIERS[1]; // Safe fallback to Medium
}
