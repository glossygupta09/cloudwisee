import type {
  DeploymentModel,
  ModelRecommendation,
  RecommendationResult,
  ServiceModel,
  WorkloadInput,
} from "../types";

/**
 * Transparent Rule Definitions exported so the "How We Decide" page
 * displays the exact same logic used at runtime.
 */
export interface DecisionRuleDoc {
  id: string;
  category: "Service Model" | "Deployment Model";
  priority: number;
  condition: string;
  outcome: ServiceModel | DeploymentModel;
  explanation: string;
}

export const DECISION_RULES: readonly DecisionRuleDoc[] = [
  {
    id: "SVC-01",
    category: "Service Model",
    priority: 1,
    condition: "Application requires OS-level control (requiresOsControl = true)",
    outcome: "IaaS",
    explanation:
      "When teams need kernel tuning, custom OS packages, firewall rules, or root SSH access, only Infrastructure as a Service (IaaS) exposes the virtual machine OS layer.",
  },
  {
    id: "SVC-02",
    category: "Service Model",
    priority: 2,
    condition:
      "No OS control needed AND ready-to-use software (readyToUseApp = true) OR small team (≤ 50 users) with light predictable traffic (peak ≤ 100 req/s & ratio ≤ 2.5)",
    outcome: "SaaS",
    explanation:
      "Off-the-shelf software with per-user pricing eliminates server management, patching, and runtime upkeep when custom infrastructure is unnecessary.",
  },
  {
    id: "SVC-03",
    category: "Service Model",
    priority: 3,
    condition:
      "No OS control needed AND custom workload with moderate/high traffic or growth (> 50 users or peak > 100 req/s)",
    outcome: "PaaS",
    explanation:
      "Platform as a Service (PaaS) lets developers deploy application code while the cloud provider automates OS patching, scaling, and runtime health.",
  },
  {
    id: "DEP-01",
    category: "Deployment Model",
    priority: 1,
    condition: "Must stay on campus AND (OS control is required OR traffic has no hybrid trigger)",
    outcome: "Private Cloud",
    explanation:
      "Strict data residency on campus with limited external traffic is best served by a dedicated Private Cloud owned and governed inside the organization's perimeter.",
  },
  {
    id: "DEP-02",
    category: "Deployment Model",
    priority: 2,
    condition: "Must stay on campus AND no OS control required AND (peak/avg ≥ 2.5 OR transfer > 250 GB OR peak > 400 req/s)",
    outcome: "Hybrid Cloud",
    explanation:
      "Sensitive records remain on campus inside a Private Cloud while burst compute, CDN delivery, or high-egress static traffic overflows securely to the Public Cloud.",
  },
  {
    id: "DEP-03",
    category: "Deployment Model",
    priority: 3,
    condition: "Shared infrastructure among peer organizations (sharedCommunity = true) and not strictly campus-isolated",
    outcome: "Community Cloud",
    explanation:
      "Community Cloud pools infrastructure across universities, hospitals, or research bodies sharing identical compliance and governance policies, reducing cost per member.",
  },
  {
    id: "DEP-04",
    category: "Deployment Model",
    priority: 4,
    condition: "No campus-only data restriction and no shared community mandate",
    outcome: "Public Cloud",
    explanation:
      "Public Cloud maximizes elasticity, pay-as-you-go economics, and global broad network access without upfront hardware capital expenditure.",
  },
] as const;

/**
 * Helper to compute simple traffic statistics from the 24-hour curve.
 */
function getTrafficStats(curve: number[]) {
  const peakRps = Math.max(...curve, 0);
  const sumRps = curve.reduce((acc, v) => acc + v, 0);
  const avgRps = curve.length > 0 ? sumRps / curve.length : 0;
  const peakToAvgRatio = avgRps > 0 ? peakRps / avgRps : 1;
  return { peakRps, avgRps, peakToAvgRatio };
}

/**
 * Rule-based Service Model advisor: returns IaaS, PaaS, or SaaS
 * with complete reasoning, trade-offs, and rejected alternative rationale.
 */
export function recommendServiceModel(
  input: WorkloadInput
): ModelRecommendation<ServiceModel> {
  const { peakRps, peakToAvgRatio } = getTrafficStats(input.trafficCurve);
  const signals: string[] = [];

  if (input.requiresOsControl) {
    signals.push("OS-level control requested");
  }
  if (input.readyToUseApp) {
    signals.push("Ready-to-use software preference enabled");
  }
  if (input.mustStayOnCampus) {
    signals.push("On-campus data residency required");
  }
  if (peakToAvgRatio >= 2.5) {
    signals.push(`Spiky traffic pattern (${peakToAvgRatio.toFixed(1)}× peak-to-average)`);
  }
  if (input.users <= 50) {
    signals.push(`Small user base (${input.users} users)`);
  } else if (input.users >= 500) {
    signals.push(`Large user base (${input.users} users)`);
  }

  // RULE SVC-01: OS-level control always requires IaaS
  if (input.requiresOsControl) {
    return {
      recommended: "IaaS",
      confidence: "High",
      ruleId: "SVC-01",
      reason:
        "Your workload requires OS-level control (root access, custom packages, or system-level networking). Only Infrastructure as a Service (IaaS) grants full control over the virtual machine operating system.",
      advantages: [
        "Full root/administrator control over OS, runtime, and firewall settings",
        "Eligible for Reserved IaaS pricing (40% discount for steady 720-hour workloads)",
        "Supports legacy stacks, custom databases, and specialized kernel tuning",
      ],
      limitations: [
        "Higher operational overhead: you manage OS patching, security, and scaling scripts",
        "Risk of idle spend during off-peak hours without auto-scaling automation",
      ],
      alternative: "PaaS",
      whyNotAlternative:
        "PaaS abstracts away the underlying operating system and blocks root-level configuration, so it cannot satisfy your OS control requirement.",
      triggeredSignals: signals,
    };
  }

  // RULE SVC-02: Ready-to-use software OR small low-traffic team favours SaaS
  const isSmallPredictableWorkload =
    input.users <= 50 && peakRps <= 100 && peakToAvgRatio <= 2.5;

  if (input.readyToUseApp || isSmallPredictableWorkload) {
    return {
      recommended: "SaaS",
      confidence: input.readyToUseApp ? "High" : "Medium",
      ruleId: "SVC-02",
      reason: input.readyToUseApp
        ? "Because your organization needs ready-to-use software without OS-level customization, Software as a Service (SaaS) minimizes engineering effort with predictable ₹150/user/month licensing and unlimited traffic."
        : `With a small user base (${input.users} users), modest peak demand (${peakRps} req/s), and no OS-level control needed, SaaS offers the lowest operational burden and simple per-user billing.`,
      advantages: [
        "Zero infrastructure management, patching, or capacity planning required",
        "Unlimited traffic capacity included in the ₹150/user/month subscription",
        "Fastest time-to-launch with built-in maintenance and backups",
      ],
      limitations: [
        "Per-user cost grows linearly as headcount scales (less economical for huge user bases)",
        "Limited customization compared to owning your application code on PaaS or IaaS",
      ],
      alternative: "PaaS",
      whyNotAlternative:
        "PaaS requires you to build, deploy, and maintain custom application code and runtime scaling rules, adding engineering overhead that this workload does not require.",
      triggeredSignals: signals,
    };
  }

  // RULE SVC-03: Custom web/API application without OS-level requirements favours PaaS
  return {
    recommended: "PaaS",
    confidence: "High",
    ruleId: "SVC-03",
    reason:
      "Your workload does not require OS-level control and serves a significant or variable user base. Platform as a Service (PaaS) lets your team focus on code while the platform manages OS updates, containers, and scaling.",
    advantages: [
      "Reduced operational effort: no OS patching or manual VM maintenance",
      "Clean ₹6/hour per 150 req/s instance pricing suited for elastic web workloads",
      "Built-in deployment pipelines, health checks, and horizontal auto-scaling",
    ],
    limitations: [
      "No root access to the underlying operating system or custom kernel modules",
      "No 40% reserved discount option in the ABES Cloud rate card (unlike Reserved IaaS)",
    ],
    alternative: input.users <= 150 ? "SaaS" : "IaaS",
    whyNotAlternative:
      input.users <= 150
        ? "SaaS offers lower flexibility for custom application logic and does not let you configure traffic-driven instance scaling."
        : `At ${input.users} users, SaaS costs ₹${(input.users * 150).toLocaleString("en-IN")}/month just for licensing, whereas PaaS scales by traffic instead of headcount. IaaS adds unnecessary OS maintenance when OS control is not needed.`,
    triggeredSignals: signals,
  };
}

/**
 * Rule-based Deployment Model advisor: returns Public, Private, Hybrid, or Community Cloud.
 */
export function recommendDeploymentModel(
  input: WorkloadInput
): ModelRecommendation<DeploymentModel> {
  const { peakRps, peakToAvgRatio } = getTrafficStats(input.trafficCurve);
  const signals: string[] = [];

  if (input.mustStayOnCampus) {
    signals.push("Campus data residency constraint active");
  } else {
    signals.push("No campus-only data restriction");
  }
  if (input.sharedCommunity) {
    signals.push("Shared multi-organization infrastructure selected");
  }
  if (peakToAvgRatio >= 2.5) {
    signals.push(`High elasticity need (${peakToAvgRatio.toFixed(1)}× peak/avg spike)`);
  }
  if (input.dataTransferGb > 250) {
    signals.push(`High egress traffic (${input.dataTransferGb} GB/month)`);
  }

  // RULE DEP-01 & DEP-02: Campus-only data requirement
  if (input.mustStayOnCampus) {
    const benefitsFromHybridBurst =
      !input.requiresOsControl &&
      (peakToAvgRatio >= 2.5 || input.dataTransferGb > 250 || peakRps > 400);

    if (benefitsFromHybridBurst) {
      return {
        recommended: "Hybrid Cloud",
        confidence: "High",
        ruleId: "DEP-02",
        reason: `Your data must remain on campus, yet your traffic fluctuates sharply (${peakToAvgRatio.toFixed(1)}× peak/avg, ${input.dataTransferGb} GB/month egress). A Hybrid Cloud keeps sensitive records inside your campus Private Cloud while bursting stateless frontend/peak traffic into Public Cloud.`,
        advantages: [
          "Meets strict campus data residency for core records and databases",
          "Handles sharp traffic spikes without buying idle on-premise peak hardware",
          "Combines physical governance with elastic public-cloud scalability",
        ],
        limitations: [
          "More complex architecture (VPN/secure tunnel, split monitoring, and IAM sync)",
          "Data egress charges apply for traffic flowing between cloud and users",
        ],
        alternative: "Private Cloud",
        whyNotAlternative:
          "A pure Private Cloud would force you to size expensive on-campus servers for peak bursts alone, leaving hardware underutilized during quiet hours.",
        triggeredSignals: signals,
      };
    }

    return {
      recommended: "Private Cloud",
      confidence: "High",
      ruleId: "DEP-01",
      reason:
        "Because your data must remain physically on campus and external burst pressure is manageable, a dedicated Private Cloud ensures maximum data sovereignty, compliance, and isolated network security.",
      advantages: [
        "100% data residency and physical access control inside campus premises",
        "Dedicated hardware prevents noisy-neighbour performance interference",
        "Tailored firewall, audit, and academic compliance controls",
      ],
      limitations: [
        "High upfront hardware cost (₹2,40,000 amortized over 36 months) plus ₹3,000/month upkeep",
        "Limited rapid elasticity compared to Public Cloud when demand jumps unexpectedly",
      ],
      alternative: "Hybrid Cloud",
      whyNotAlternative:
        "Hybrid Cloud introduces cross-network orchestration complexity that is unnecessary when your steady traffic profile fits comfortably within campus capacity.",
      triggeredSignals: signals,
    };
  }

  // RULE DEP-03: Community Cloud for shared multi-institution collaboration
  if (input.sharedCommunity) {
    return {
      recommended: "Community Cloud",
      confidence: "High",
      ruleId: "DEP-03",
      reason:
        "Your workload is shared across multiple organizations (e.g., partner colleges or research labs) with common compliance and security standards. Community Cloud spreads infrastructure cost across participating members while keeping governance unified.",
      advantages: [
        "Shared capital and operational cost across participating peer institutions",
        "Common compliance baseline tailored to education, healthcare, or research",
        "Stronger governance privacy than generic multi-tenant Public Cloud",
      ],
      limitations: [
        "Requires inter-organization governance agreements and shared cost policies",
        "Less elastic scale and fewer global regions than major Public Clouds",
      ],
      alternative: "Public Cloud",
      whyNotAlternative:
        "Public Cloud lacks dedicated consortium governance across peer institutions sharing common regulatory or academic standards.",
      triggeredSignals: signals,
    };
  }

  // RULE DEP-04: Default to Public Cloud
  return {
    recommended: "Public Cloud",
    confidence: "High",
    ruleId: "DEP-04",
    reason:
      "There is no campus-only data restriction or consortium mandate. Public Cloud offers immediate on-demand self-service, pay-as-you-go pricing, rapid elasticity for peak traffic, and zero upfront hardware CAPEX.",
    advantages: [
      "Zero upfront server CAPEX; pay strictly for consumed compute, storage, and transfer",
      "Rapid elasticity handles sudden surges up to and beyond 400 req/s smoothly",
      "Broad network access and high availability managed by the provider",
    ],
    limitations: [
      "Shared multi-tenant physical hardware requires strong encryption and IAM discipline",
      "Ongoing monthly billing can exceed on-premise over multi-year steady horizons",
    ],
    alternative: "Private Cloud",
    whyNotAlternative:
      "Without a campus data residency mandate, Private Cloud ties up ₹2,40,000 in upfront hardware and adds ongoing maintenance burden with less elasticity.",
    triggeredSignals: signals,
  };
}

/**
 * Combined recommendation orchestrator
 */
export function generateRecommendation(
  input: WorkloadInput
): RecommendationResult {
  const service = recommendServiceModel(input);
  const deployment = recommendDeploymentModel(input);

  const summaryNote = `Recommended architecture: ${service.recommended} on ${deployment.recommended}. ${service.reason.split(".")[0]}. ${deployment.reason.split(".")[0]}.`;

  return {
    service,
    deployment,
    summaryNote,
  };
}
