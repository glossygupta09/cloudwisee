"use client";

import { GitCompare } from "lucide-react";
import Link from "next/link";
import { Suspense, useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  Badge,
  DbSetupBanner,
  EmptyState,
  SectionHeading,
  StatusBanner,
} from "@/components/UiPrimitives";
import { formatCompactINR, formatINR } from "@/lib/engine/math";
import type { ScenarioComparisonResult, StoredScenario } from "@/lib/types";

function CompareContent() {
  const searchParams = useSearchParams();
  const initialA = searchParams.get("a") ?? "";

  const [scenarios, setScenarios] = useState<StoredScenario[]>([]);
  const [idA, setIdA] = useState(initialA);
  const [idB, setIdB] = useState("");
  const [comparison, setComparison] = useState<ScenarioComparisonResult | null>(null);
  const [loadingList, setLoadingList] = useState(true);
  const [comparing, setComparing] = useState(false);
  const [dbConfigured, setDbConfigured] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const comparisonRequest = useRef(0);

  useEffect(() => {
    async function load() {
      setLoadingList(true);
      try {
        const res = await fetch("/api/scenarios", { cache: "no-store" });
        const data = await res.json();
        if (res.status === 503 && data.databaseConfigured === false) {
          setDbConfigured(false);
          setScenarios([]);
        } else if (res.ok) {
          const list = (data.scenarios as StoredScenario[]) ?? [];
          setScenarios(list);
          if (!initialA && list.length >= 1) setIdA(list[0].id);
          if (list.length >= 2) {
            const other = list.find((s) => s.id !== (initialA || list[0].id));
            if (other) setIdB(other.id);
          }
        } else {
          setError(data.error || "Unable to load scenarios.");
        }
      } catch {
        setError("Network error while loading scenarios.");
      } finally {
        setLoadingList(false);
      }
    }
    void load();
  }, [initialA]);

  async function handleCompare() {
    const request = ++comparisonRequest.current;
    if (!idA || !idB) {
      setError("Please select two scenarios to compare.");
      return;
    }
    if (idA === idB) {
      setError("Please choose two different scenarios.");
      return;
    }
    setComparing(true);
    setError(null);
    try {
      const res = await fetch("/api/scenarios/compare", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ idA, idB }),
      });
      const data = await res.json();
      if (request !== comparisonRequest.current) return;
      if (!res.ok) {
        setError(data.error || "Comparison failed.");
        return;
      }
      setComparison(data as ScenarioComparisonResult);
    } catch {
      if (request === comparisonRequest.current) {
        setError("Network error while comparing scenarios.");
      }
    } finally {
      if (request === comparisonRequest.current) setComparing(false);
    }
  }

  // Auto-compare once both dropdowns are populated
  useEffect(() => {
    if (idA && idB && idA !== idB && scenarios.length >= 2 && !comparison) {
      void handleCompare();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idA, idB, scenarios.length]);

  const costChartData = comparison
    ? [
        {
          metric: "Compute",
          A:
            comparison.scenarioA.costBreakdown.cheapestSuitable?.computeCostINR ?? 0,
          B:
            comparison.scenarioB.costBreakdown.cheapestSuitable?.computeCostINR ?? 0,
        },
        {
          metric: "Storage",
          A:
            comparison.scenarioA.costBreakdown.storageCostINR,
          B:
            comparison.scenarioB.costBreakdown.storageCostINR,
        },
        {
          metric: "Transfer",
          A:
            comparison.scenarioA.costBreakdown.transferCostINR,
          B:
            comparison.scenarioB.costBreakdown.transferCostINR,
        },
        {
          metric: "Total / Mo",
          A: comparison.scenarioA.estimatedMonthlyCostINR,
          B: comparison.scenarioB.estimatedMonthlyCostINR,
        },
      ]
    : [];

  const trafficOverlayData = comparison
    ? Array.from({ length: 24 }, (_, h) => ({
        hour: `${String(h).padStart(2, "0")}:00`,
        A: comparison.scenarioA.trafficCurve[h] ?? 0,
        B: comparison.scenarioB.trafficCurve[h] ?? 0,
      }))
    : [];

  return (
    <div className="cw-container py-10 sm:py-12 space-y-8">
      <SectionHeading
        eyebrow="Side-by-Side Analysis"
        title="Compare Any Two Scenarios"
        description="Evaluate cost components, models, instance requirements, scaling efficiency, and SLA resilience between two saved PostgreSQL scenarios."
      />

      {!dbConfigured && <DbSetupBanner />}
      {error && (
        <StatusBanner type="error" message={error} onClose={() => setError(null)} />
      )}

      {loadingList ? (
        <div className="cw-card p-10 text-center text-sm text-slate-500">
          Loading saved scenarios...
        </div>
      ) : scenarios.length < 2 ? (
        <EmptyState
          icon={<GitCompare className="h-6 w-6" />}
          title="Save at least two scenarios to compare"
          description="You currently need 2 saved scenarios in Neon PostgreSQL to run a side-by-side comparison. Try analyzing College ERP and Food Delivery, then save both."
          actionLabel="Analyze & Save a Workload"
          actionHref="/analyze"
        />
      ) : (
        <>
          {/* Picker Bar */}
          <div className="cw-card p-5 grid gap-4 md:grid-cols-12 md:items-end">
            <div className="md:col-span-5">
              <label htmlFor="sel-a" className="cw-label">
                Scenario A
              </label>
              <select
                id="sel-a"
                value={idA}
                onChange={(e) => {
                  comparisonRequest.current++;
                  setComparing(false);
                  setIdA(e.target.value);
                  setComparison(null);
                }}
                className="cw-input"
              >
                <option value="">Select Scenario A</option>
                {scenarios.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.serviceModel} • {formatINR(s.estimatedMonthlyCostINR, false)})
                  </option>
                ))}
              </select>
            </div>
            <div className="md:col-span-5">
              <label htmlFor="sel-b" className="cw-label">
                Scenario B
              </label>
              <select
                id="sel-b"
                value={idB}
                onChange={(e) => {
                  comparisonRequest.current++;
                  setComparing(false);
                  setIdB(e.target.value);
                  setComparison(null);
                }}
                className="cw-input"
              >
                <option value="">Select Scenario B</option>
                {scenarios.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.serviceModel} • {formatINR(s.estimatedMonthlyCostINR, false)})
                  </option>
                ))}
              </select>
            </div>
            <div className="md:col-span-2">
              <button
                type="button"
                onClick={() => void handleCompare()}
                disabled={comparing}
                className="cw-btn-primary w-full"
              >
                <GitCompare className="h-4 w-4" />
                {comparing ? "Loading..." : "Compare"}
              </button>
            </div>
          </div>

          {comparison && (
            <div className="space-y-6 animate-fade-in">
              {/* Charts */}
              <div className="grid gap-5 lg:grid-cols-2">
                <div className="cw-card p-5">
                  <h3 className="text-sm font-bold text-navy-900">
                    Cost Component Comparison (Best Suitable Option)
                  </h3>
                  <div className="mt-4 h-72 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={costChartData}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                        <XAxis dataKey="metric" tick={{ fontSize: 12 }} />
                        <YAxis tickFormatter={(v) => formatCompactINR(Number(v))} tick={{ fontSize: 11 }} />
                        <Tooltip formatter={(val: number) => formatINR(val)} />
                        <Legend wrapperStyle={{ fontSize: "12px" }} />
                        <Bar
                          dataKey="A"
                          name={comparison.scenarioA.name}
                          fill="#1d4ed8"
                          radius={[6, 6, 0, 0]}
                        />
                        <Bar
                          dataKey="B"
                          name={comparison.scenarioB.name}
                          fill="#7c3aed"
                          radius={[6, 6, 0, 0]}
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="cw-card p-5">
                  <h3 className="text-sm font-bold text-navy-900">
                    24-Hour Traffic Curve Overlay (req/s)
                  </h3>
                  <div className="mt-4 h-72 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={trafficOverlayData}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                        <XAxis dataKey="hour" interval={2} tick={{ fontSize: 11 }} />
                        <YAxis tick={{ fontSize: 11 }} />
                        <Tooltip />
                        <Legend wrapperStyle={{ fontSize: "12px" }} />
                        <Line
                          type="monotone"
                          dataKey="A"
                          name={comparison.scenarioA.name}
                          stroke="#1d4ed8"
                          strokeWidth={2.5}
                          dot={false}
                        />
                        <Line
                          type="monotone"
                          dataKey="B"
                          name={comparison.scenarioB.name}
                          stroke="#7c3aed"
                          strokeWidth={2.5}
                          dot={false}
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>

              {/* Diff Table */}
              <div className="cw-card overflow-hidden">
                <div className="border-b border-slate-100 px-5 py-4 flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-base font-bold text-navy-900">
                    Detailed Comparison Matrix
                  </h3>
                  {comparison.deltas.lowerCostScenarioId && (
                    <Badge variant="emerald">
                      Lower cost:{" "}
                      {comparison.deltas.lowerCostScenarioId === comparison.scenarioA.id
                        ? comparison.scenarioA.name
                        : comparison.scenarioB.name}
                    </Badge>
                  )}
                </div>
                <div className="overflow-x-auto cw-scroll">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 text-[11px] uppercase tracking-wider text-slate-500">
                      <tr>
                        <th className="px-5 py-3">Metric</th>
                        <th className="px-4 py-3">
                          <Link
                            href={`/scenario/${comparison.scenarioA.id}`}
                            className="text-brand-700 hover:underline"
                          >
                            {comparison.scenarioA.name}
                          </Link>
                        </th>
                        <th className="px-4 py-3">
                          <Link
                            href={`/scenario/${comparison.scenarioB.id}`}
                            className="text-violet-700 hover:underline"
                          >
                            {comparison.scenarioB.name}
                          </Link>
                        </th>
                        <th className="px-4 py-3 text-right">Delta (B − A)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 font-medium">
                      <CompareRow
                        label="Service Model"
                        a={comparison.scenarioA.serviceModel}
                        b={comparison.scenarioB.serviceModel}
                        diff={
                          comparison.scenarioA.serviceModel ===
                          comparison.scenarioB.serviceModel
                            ? "Same"
                            : "Different"
                        }
                      />
                      <CompareRow
                        label="Deployment Model"
                        a={comparison.scenarioA.deploymentModel}
                        b={comparison.scenarioB.deploymentModel}
                        diff={
                          comparison.scenarioA.deploymentModel ===
                          comparison.scenarioB.deploymentModel
                            ? "Same"
                            : "Different"
                        }
                      />
                      <CompareRow
                        label="Users"
                        a={comparison.scenarioA.users.toLocaleString("en-IN")}
                        b={comparison.scenarioB.users.toLocaleString("en-IN")}
                        diff={`${comparison.deltas.usersDiff >= 0 ? "+" : ""}${comparison.deltas.usersDiff.toLocaleString("en-IN")}`}
                      />
                      <CompareRow
                        label="Peak Traffic"
                        a={`${comparison.scenarioA.costBreakdown.peakRps} req/s`}
                        b={`${comparison.scenarioB.costBreakdown.peakRps} req/s`}
                        diff={`${comparison.deltas.peakRpsDiff >= 0 ? "+" : ""}${comparison.deltas.peakRpsDiff} req/s`}
                      />
                      <CompareRow
                        label="Monthly Cost (Best Option)"
                        a={formatINR(comparison.scenarioA.estimatedMonthlyCostINR)}
                        b={formatINR(comparison.scenarioB.estimatedMonthlyCostINR)}
                        diff={`${comparison.deltas.monthlyCostDiffINR >= 0 ? "+" : ""}${formatINR(comparison.deltas.monthlyCostDiffINR)}${comparison.deltas.monthlyCostDiffPct !== null ? ` (${comparison.deltas.monthlyCostDiffPct}%)` : ""}`}
                        highlight
                      />
                      <CompareRow
                        label="Compute Cost"
                        a={formatINR(
                          comparison.scenarioA.costBreakdown.cheapestSuitable
                            ?.computeCostINR ?? 0
                        )}
                        b={formatINR(
                          comparison.scenarioB.costBreakdown.cheapestSuitable
                            ?.computeCostINR ?? 0
                        )}
                        diff={`${comparison.deltas.computeCostDiffINR >= 0 ? "+" : ""}${formatINR(comparison.deltas.computeCostDiffINR)}`}
                      />
                      <CompareRow
                        label="Storage Cost"
                        a={formatINR(comparison.scenarioA.costBreakdown.storageCostINR)}
                        b={formatINR(comparison.scenarioB.costBreakdown.storageCostINR)}
                        diff={`${comparison.deltas.storageCostDiffINR >= 0 ? "+" : ""}${formatINR(comparison.deltas.storageCostDiffINR)}`}
                      />
                      <CompareRow
                        label="Data Transfer Cost"
                        a={formatINR(comparison.scenarioA.costBreakdown.transferCostINR)}
                        b={formatINR(comparison.scenarioB.costBreakdown.transferCostINR)}
                        diff={`${comparison.deltas.transferCostDiffINR >= 0 ? "+" : ""}${formatINR(comparison.deltas.transferCostDiffINR)}`}
                      />
                      <CompareRow
                        label="Fixed Peak Instances"
                        a={`${comparison.scenarioA.simulationResults.fixedPeakInstances} inst.`}
                        b={`${comparison.scenarioB.simulationResults.fixedPeakInstances} inst.`}
                        diff={`${comparison.deltas.fixedInstancesDiff >= 0 ? "+" : ""}${comparison.deltas.fixedInstancesDiff}`}
                      />
                      <CompareRow
                        label="Scaling Money Saved"
                        a={formatINR(
                          comparison.scenarioA.simulationResults.monthlyMoneySavedINR
                        )}
                        b={formatINR(
                          comparison.scenarioB.simulationResults.monthlyMoneySavedINR
                        )}
                        diff={`${comparison.deltas.elasticSavingsDiffINR >= 0 ? "+" : ""}${formatINR(comparison.deltas.elasticSavingsDiffINR)}`}
                      />
                      <CompareRow
                        label="SLA Breach Hours"
                        a={`${comparison.scenarioA.slaBreachCount} hr`}
                        b={`${comparison.scenarioB.slaBreachCount} hr`}
                        diff={`${comparison.deltas.slaBreachDiff >= 0 ? "+" : ""}${comparison.deltas.slaBreachDiff} hr`}
                      />
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}

function CompareRow({
  label,
  a,
  b,
  diff,
  highlight = false,
}: {
  label: string;
  a: string;
  b: string;
  diff: string;
  highlight?: boolean;
}) {
  return (
    <tr className={highlight ? "bg-brand-50/40" : ""}>
      <td className="px-5 py-3 text-slate-700">{label}</td>
      <td className="px-4 py-3 font-mono text-navy-900">{a}</td>
      <td className="px-4 py-3 font-mono text-navy-900">{b}</td>
      <td className="px-4 py-3 text-right font-mono font-semibold text-slate-700">
        {diff}
      </td>
    </tr>
  );
}

export default function ComparePage() {
  return (
    <Suspense
      fallback={
        <div className="cw-container py-12 text-center text-sm text-slate-500">
          Loading comparison workspace...
        </div>
      }
    >
      <CompareContent />
    </Suspense>
  );
}
