import { describe, expect, it } from "vitest";
import { NextRequest } from "next/server";
import { GET as getHealthRoute } from "@/app/health/route";
import { GET as getApiHealthRoute } from "@/app/api/health/route";
import { POST as postEstimateRoute } from "@/app/api/estimate/route";
import {
  IAAS_VM_TIERS,
  PAAS_INSTANCE_SPEC,
} from "@/lib/config/abes-cloud";
import { runCloudWiseEstimate } from "@/lib/engine/analyze";
import {
  calculateBreakEvenAnalysis,
  calculateCostComparison,
  calculateMixedReservedPlan,
} from "@/lib/engine/cost-calculator";
import { simulateElasticity } from "@/lib/engine/elasticity";
import { safeCeilDiv } from "@/lib/engine/math";
import { generateRecommendation } from "@/lib/engine/recommendation";
import { compareScenariosSchema, workloadInputSchema } from "@/lib/validation";
import type { WorkloadInput } from "@/lib/types";

const flatCurve = (val: number) => Array.from({ length: 24 }, () => val);

const baseWorkload = (overrides: Partial<WorkloadInput> = {}): WorkloadInput => ({
  name: "Test Workload",
  users: 200,
  trafficCurve: flatCurve(80),
  storageGb: 100,
  dataTransferGb: 50,
  requiresOsControl: false,
  mustStayOnCampus: false,
  sharedCommunity: false,
  readyToUseApp: false,
  ...overrides,
});

describe("Decimal-safe math helpers", () => {
  it("avoids floating-point ceiling error at exact 70% boundary", () => {
    expect(safeCeilDiv(140, 200 * 0.7)).toBe(1);
    expect(safeCeilDiv(210, 100 * 0.7)).toBe(3);
    expect(safeCeilDiv(280, 400 * 0.7)).toBe(1);
    expect(safeCeilDiv(105, 150 * 0.7)).toBe(1);
    expect(safeCeilDiv(141, 200 * 0.7)).toBe(2);
  });
});

describe("Cost Calculator (Exact ABES Cloud Rate Card)", () => {
  it("reports the actual minimum traffic for nonzero curves", () => {
    const curve = flatCurve(80);
    curve[4] = 35;
    expect(calculateCostComparison(baseWorkload({ trafficCurve: curve })).minRps).toBe(35);
  });

  it("selects Small IaaS VM for peak <= 100 req/s", () => {
    const res = calculateCostComparison(baseWorkload({ trafficCurve: flatCurve(90) }));
    const onDemand = res.options.find((o) => o.id === "iaas_on_demand")!;
    expect(onDemand.instanceLabel).toContain("VM Small");
    expect(onDemand.computeCostINR).toBe(4 * 720); // ₹2,880
    expect(res.storageCostINR).toBe(100 * 2); // ₹200
    expect(res.transferCostINR).toBe(50 * 5); // ₹250
    expect(onDemand.totalMonthlyCostINR).toBe(2880 + 200 + 250);
  });

  it("selects Medium IaaS VM for 100 < peak <= 200 req/s", () => {
    const res = calculateCostComparison(baseWorkload({ trafficCurve: flatCurve(180) }));
    const onDemand = res.options.find((o) => o.id === "iaas_on_demand")!;
    expect(onDemand.instanceLabel).toContain("VM Medium");
    expect(onDemand.computeCostINR).toBe(8 * 720); // ₹5,760
  });

  it("selects Large IaaS VM for 200 < peak <= 400 req/s", () => {
    const res = calculateCostComparison(baseWorkload({ trafficCurve: flatCurve(350) }));
    const onDemand = res.options.find((o) => o.id === "iaas_on_demand")!;
    expect(onDemand.instanceLabel).toContain("VM Large");
    expect(onDemand.computeCostINR).toBe(16 * 720); // ₹11,520
  });

  it("applies exact 40% Reserved IaaS discount billed for all 720 hours", () => {
    const res = calculateCostComparison(baseWorkload({ trafficCurve: flatCurve(200) }));
    const reserved = res.options.find((o) => o.id === "iaas_reserved")!;
    expect(reserved.billedHours).toBe(720);
    expect(reserved.computeCostINR).toBe(8 * 0.6 * 720); // ₹3,456
  });

  it("calculates SaaS pricing as ₹150 × users + storage + transfer", () => {
    const res = calculateCostComparison(
      baseWorkload({ users: 400, storageGb: 50, dataTransferGb: 20 })
    );
    const saas = res.options.find((o) => o.id === "saas")!;
    expect(saas.computeCostINR).toBe(400 * 150); // ₹60,000
    expect(saas.totalMonthlyCostINR).toBe(60000 + 100 + 100);
  });

  it("amortizes On-Premise ₹2,40,000 over 36 months + ₹3,000/month upkeep", () => {
    const res = calculateCostComparison(baseWorkload({ trafficCurve: flatCurve(200) }));
    const onPrem = res.options.find((o) => o.id === "on_premise")!;
    expect(onPrem.canSatisfy).toBe(true);
    expect(onPrem.computeCostINR).toBe(9666.67); // round2(240000/36 + 3000)
  });

  it("marks single On-Premise server insufficient when peak > 400 req/s", () => {
    const res = calculateCostComparison(baseWorkload({ trafficCurve: flatCurve(550) }));
    const onPrem = res.options.find((o) => o.id === "on_premise")!;
    const onDemand = res.options.find((o) => o.id === "iaas_on_demand")!;
    expect(onPrem.canSatisfy).toBe(false);
    expect(res.cheapestSuitable?.id).not.toBe("on_premise");
    expect(onDemand.multiInstanceScaled).toBe(true);
    expect(onDemand.instanceCount).toBe(2); // ceil(550 / 400) = 2× Large
  });
});

describe("Recommendation Engine", () => {
  it("recommends IaaS when OS-level control is required (SVC-01)", () => {
    const rec = generateRecommendation(baseWorkload({ requiresOsControl: true }));
    expect(rec.service.recommended).toBe("IaaS");
    expect(rec.service.ruleId).toBe("SVC-01");
  });

  it("recommends SaaS for ready-to-use software without OS control (SVC-02)", () => {
    const rec = generateRecommendation(baseWorkload({ readyToUseApp: true }));
    expect(rec.service.recommended).toBe("SaaS");
    expect(rec.service.ruleId).toBe("SVC-02");
  });

  it("recommends PaaS for custom moderate workloads without OS control (SVC-03)", () => {
    const rec = generateRecommendation(
      baseWorkload({ users: 300, requiresOsControl: false, readyToUseApp: false })
    );
    expect(rec.service.recommended).toBe("PaaS");
    expect(rec.service.ruleId).toBe("SVC-03");
  });

  it("recommends Public Cloud when no campus-only constraint exists (DEP-04)", () => {
    const rec = generateRecommendation(baseWorkload({ mustStayOnCampus: false }));
    expect(rec.deployment.recommended).toBe("Public Cloud");
  });

  it("recommends Private Cloud for campus-only steady workloads (DEP-01)", () => {
    const rec = generateRecommendation(
      baseWorkload({ mustStayOnCampus: true, dataTransferGb: 100, trafficCurve: flatCurve(100) })
    );
    expect(rec.deployment.recommended).toBe("Private Cloud");
  });

  it("recommends Hybrid Cloud for campus-only spiky/high-egress workloads (DEP-02)", () => {
    const spiky = flatCurve(40);
    spiky[12] = 280;
    const rec = generateRecommendation(
      baseWorkload({ mustStayOnCampus: true, dataTransferGb: 400, trafficCurve: spiky })
    );
    expect(rec.deployment.recommended).toBe("Hybrid Cloud");
  });

  it("recommends Community Cloud for shared multi-institution workloads (DEP-03)", () => {
    const rec = generateRecommendation(
      baseWorkload({ mustStayOnCampus: false, sharedCommunity: true })
    );
    expect(rec.deployment.recommended).toBe("Community Cloud");
  });
});

describe("24-Hour Elasticity Simulator", () => {
  it("releases excess instances immediately when demand falls", () => {
    const curve = flatCurve(20);
    curve[8] = 260;
    curve[9] = 260;
    const sim = simulateElasticity(curve, IAAS_VM_TIERS[0]);
    expect(sim.hourly[8].availableInstances).toBe(1);
    expect(sim.hourly[9].availableInstances).toBe(4);
    expect(sim.hourly[10].availableInstances).toBe(1);
  });

  it("enforces minimum 1 instance even when traffic is 0", () => {
    const sim = simulateElasticity(flatCurve(0), IAAS_VM_TIERS[0]);
    expect(sim.hourly).toHaveLength(24);
    expect(sim.hourly.every((h) => h.requiredInstances === 1)).toBe(true);
    expect(sim.hourly.every((h) => h.availableInstances === 1)).toBe(true);
    expect(sim.slaBreachCount).toBe(0);
  });

  it("models 1-hour scale-up delay and accurately catches SLA breaches", () => {
    const curve = flatCurve(20);
    // Sudden jump at hour 10 from 20 req/s to 260 req/s on VM Small (100 req/s hard cap)
    curve[10] = 260;
    curve[11] = 260;
    const sim = simulateElasticity(curve, IAAS_VM_TIERS[0]);

    // Hour 9 required = 1, so Hour 10 only has 1 available (100 req/s cap < 260 req/s demand!)
    expect(sim.hourly[10].availableInstances).toBe(1);
    expect(sim.hourly[10].isSlaBreach).toBe(true);
    expect(sim.hourly[10].unservedRps).toBe(160);
    expect(sim.slaBreachHours).toContain(10);

    // Hour 10 requested ceil(260 / 70) = 4 instances -> available at Hour 11!
    expect(sim.hourly[10].requiredInstances).toBe(4);
    expect(sim.hourly[11].availableInstances).toBe(4);
    expect(sim.hourly[11].isSlaBreach).toBe(false);

    // Elastic saves money compared to keeping 4 fixed instances all 24 hours
    expect(sim.fixedPeakInstances).toBe(4);
    expect(sim.monthlyMoneySavedINR).toBeGreaterThan(0);
    expect(sim.fixedOverProvisioningPct).toBeGreaterThan(0);
  });

  it("supports PaaS instance capacity (150 req/s, ₹6/hr)", () => {
    const sim = simulateElasticity(flatCurve(210), PAAS_INSTANCE_SPEC);
    // ceil(210 / (150 * 0.7)) = ceil(210 / 105) = 2 exact
    expect(sim.hourly[0].requiredInstances).toBe(2);
    expect(sim.monthlyFixedComputeCostINR).toBe(2 * 24 * 6 * 30);
  });
});

describe("Bonus Features (Break-Even & Mixed Reserved/On-Demand)", () => {
  it("computes valid 60-month break-even curves", () => {
    const costs = calculateCostComparison(baseWorkload({ trafficCurve: flatCurve(300) }));
    const be = calculateBreakEvenAnalysis(costs, 60);
    expect(be.points).toHaveLength(60);
    expect(be.points[0].onPremiseCumulativeINR).toBeGreaterThan(
      be.points[0].iaasOnDemandCumulativeINR
    );
  });

  it("finds optimal mixed reserved + on-demand plan respecting 720h billing", () => {
    const curve = flatCurve(80);
    curve[12] = 320;
    curve[13] = 300;
    const mixed = calculateMixedReservedPlan(curve, 200, 250, IAAS_VM_TIERS[0]);
    expect(mixed.optimal.monthlyComputeCostINR).toBeLessThanOrEqual(
      mixed.allOnDemandMonthlyComputeINR
    );
    expect(mixed.optimal.monthlyComputeCostINR).toBeLessThanOrEqual(
      mixed.allReservedMonthlyComputeINR
    );
  });
});

describe("Validation & REST API Route Handlers", () => {
  it("rejects traffic curves that do not have exactly 24 hourly values", () => {
    const parsed = workloadInputSchema.safeParse({
      ...baseWorkload(),
      trafficCurve: [10, 20, 30],
    });
    expect(parsed.success).toBe(false);
  });

  it("rejects comparing the same scenario ID against itself", () => {
    const id = "11111111-1111-4111-8111-111111111111";
    expect(compareScenariosSchema.safeParse({ idA: id, idB: id }).success).toBe(false);
  });

  it("GET /health and GET /api/health return valid required fields", async () => {
    const res1 = await getHealthRoute();
    const json1 = await res1.json();
    expect(res1.status).toBe(200);
    expect(json1.problem).toBe(2);
    expect(typeof json1.roll_no).toBe("string");
    expect(typeof json1.commit).toBe("string");

    const res2 = await getApiHealthRoute();
    const json2 = await res2.json();
    expect(res2.status).toBe(200);
    expect(json2.problem).toBe(2);
  });

  it("POST /api/estimate returns complete payload on valid input and 400 on invalid input", async () => {
    const validReq = new NextRequest("http://localhost:3000/api/estimate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(baseWorkload()),
    });
    const okRes = await postEstimateRoute(validReq);
    expect(okRes.status).toBe(200);
    const okJson = await okRes.json();
    expect(okJson.recommendation.service.recommended).toBeTruthy();
    expect(okJson.costComparison.options).toHaveLength(5);
    expect(okJson.elasticity.hourly).toHaveLength(24);

    const badReq = new NextRequest("http://localhost:3000/api/estimate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: "X", users: -5, trafficCurve: [10] }),
    });
    const badRes = await postEstimateRoute(badReq);
    expect(badRes.status).toBe(400);

    // Ensure orchestrator matches API output structure
    const direct = runCloudWiseEstimate(baseWorkload());
    expect(direct.costComparison.options).toHaveLength(5);
  });
});
