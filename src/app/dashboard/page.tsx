"use client";

import {
  Activity,
  ArrowRight,
  BarChart3,
  Clock,
  GitCompare,
  Layers,
  PiggyBank,
  Plus,
  Server,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  Badge,
  DbSetupBanner,
  EmptyState,
  MetricTile,
  SectionHeading,
} from "@/components/UiPrimitives";
import { formatCompactINR, formatINR } from "@/lib/engine/math";
import type { StoredScenario } from "@/lib/types";

export default function DashboardPage() {
  const [scenarios, setScenarios] = useState<StoredScenario[]>([]);
  const [loading, setLoading] = useState(true);
  const [dbConfigured, setDbConfigured] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function load() {
      setLoading(true);
      try {
        const res = await fetch("/api/scenarios", { cache: "no-store" });
        const data = await res.json();
        if (res.status === 503 && data.databaseConfigured === false) {
          setDbConfigured(false);
          setScenarios([]);
        } else if (!res.ok) {
          setError(data.error || "Unable to load dashboard metrics.");
        } else {
          setScenarios((data.scenarios as StoredScenario[]) ?? []);
        }
      } catch {
        setError("Network error while loading dashboard.");
      } finally {
        setLoading(false);
      }
    }
    void load();
  }, []);

  const latest = scenarios[0] ?? null;
  const avgUtilization =
    scenarios.length > 0
      ? Math.round(
          (scenarios.reduce(
            (sum, s) => sum + s.simulationResults.avgElasticUtilizationPct,
            0
          ) /
            scenarios.length) *
            10
        ) / 10
      : 0;

  const totalEstimatedSpend = scenarios.reduce(
    (sum, s) => sum + s.estimatedMonthlyCostINR,
    0
  );

  const chartData = scenarios.slice(0, 8).map((s) => ({
    name: s.name.length > 14 ? `${s.name.slice(0, 14)}…` : s.name,
    cost: s.estimatedMonthlyCostINR,
    utilization: s.simulationResults.avgElasticUtilizationPct,
  }));

  return (
    <div className="cw-container py-10 sm:py-12 space-y-8">
      <SectionHeading
        eyebrow="Live Workspace Overview"
        title="CloudWise Dashboard"
        description="Metrics below reflect real scenarios persisted in Neon PostgreSQL."
        action={
          <div className="flex flex-wrap gap-2">
            <Link href="/compare" className="cw-btn-secondary">
              <GitCompare className="h-4 w-4" />
              Compare Scenarios
            </Link>
            <Link href="/analyze" className="cw-btn-primary">
              <Plus className="h-4 w-4" />
              New Analysis
            </Link>
          </div>
        }
      />

      {!dbConfigured && <DbSetupBanner />}
      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
          {error}
        </div>
      )}

      {/* KPI Strip */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <MetricTile
          label="Total Saved Scenarios"
          value={loading ? "—" : String(scenarios.length)}
          sublabel={
            dbConfigured
              ? "Stored in Neon PostgreSQL"
              : "Awaiting DATABASE_URL"
          }
          icon={<BarChart3 className="h-5 w-5" />}
          tone="brand"
        />
        <MetricTile
          label="Latest Service Model"
          value={latest ? latest.serviceModel : "—"}
          sublabel={latest ? latest.name : "No scenarios yet"}
          icon={<Layers className="h-5 w-5" />}
          tone="default"
        />
        <MetricTile
          label="Latest Deployment"
          value={latest ? latest.deploymentModel : "—"}
          sublabel={
            latest ? `Cheapest: ${latest.cheapestOptionLabel}` : "Run an analysis"
          }
          icon={<Server className="h-5 w-5" />}
          tone="default"
        />
        <MetricTile
          label="Latest Monthly Cost"
          value={latest ? formatINR(latest.estimatedMonthlyCostINR) : "—"}
          sublabel={
            scenarios.length > 0
              ? `Avg elastic util: ${avgUtilization}%`
              : "Simulated ABES rate card"
          }
          icon={<PiggyBank className="h-5 w-5" />}
          tone="emerald"
        />
      </div>

      {loading ? (
        <div className="cw-card p-10 text-center text-sm text-slate-500">
          Loading saved scenarios from database...
        </div>
      ) : scenarios.length === 0 ? (
        <EmptyState
          icon={<Activity className="h-6 w-6" />}
          title={
            dbConfigured
              ? "No saved scenarios yet"
              : "Run a live workload analysis right now"
          }
          description={
            dbConfigured
              ? "Analyze your first workload (try College ERP, Food Delivery, or E-commerce) and click Save to populate your dashboard with real PostgreSQL records."
              : "Even before connecting Neon PostgreSQL, you can use the full Workload Configurator, Cost Calculator, Elasticity Simulator, and PDF Export immediately."
          }
          actionLabel="Start Workload Analysis"
          actionHref="/analyze"
        />
      ) : (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Cost Summary Chart */}
          <div className="cw-card p-5 lg:col-span-7">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="text-base font-bold text-navy-900">
                  Saved Scenario Monthly Estimates
                </h3>
                <p className="text-xs text-slate-500">
                  Combined portfolio estimate: {formatINR(totalEstimatedSpend)}/month
                </p>
              </div>
              <Badge variant="emerald">Live DB Data</Badge>
            </div>
            <div className="mt-4 h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 8, right: 12, left: 4, bottom: 8 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                  <XAxis
                    dataKey="name"
                    tick={{ fontSize: 11, fill: "#475569" }}
                    axisLine={{ stroke: "#cbd5e1" }}
                    tickLine={false}
                  />
                  <YAxis
                    tickFormatter={(v) => formatCompactINR(Number(v))}
                    tick={{ fontSize: 11, fill: "#475569" }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    formatter={(val: number) => [formatINR(val), "Monthly Estimate"]}
                    contentStyle={{
                      borderRadius: "10px",
                      border: "1px solid #e2e8f0",
                      fontSize: "12px",
                    }}
                  />
                  <Bar dataKey="cost" fill="#1d4ed8" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Utilization Summary & Quick Actions */}
          <div className="space-y-5 lg:col-span-5">
            <div className="cw-card p-5">
              <h3 className="text-base font-bold text-navy-900">
                Cloud Utilization Summary
              </h3>
              <div className="mt-4 space-y-3">
                {scenarios.slice(0, 4).map((s) => (
                  <div key={s.id} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <Link
                        href={`/scenario/${s.id}`}
                        className="font-semibold text-navy-900 hover:text-brand-700 truncate max-w-[65%]"
                      >
                        {s.name}
                      </Link>
                      <span className="font-mono text-slate-600">
                        {s.simulationResults.avgElasticUtilizationPct}% util
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-brand-500 to-indigo-600"
                        style={{
                          width: `${Math.min(100, s.simulationResults.avgElasticUtilizationPct)}%`,
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="cw-card p-5">
              <h3 className="text-sm font-bold text-navy-900">Quick Actions</h3>
              <div className="mt-3 grid gap-2 sm:grid-cols-2">
                <Link href="/analyze" className="cw-btn-secondary justify-between text-xs">
                  New Workload <ArrowRight className="h-3.5 w-3.5" />
                </Link>
                <Link href="/scenarios" className="cw-btn-secondary justify-between text-xs">
                  All Scenarios <ArrowRight className="h-3.5 w-3.5" />
                </Link>
                <Link href="/compare" className="cw-btn-secondary justify-between text-xs">
                  Compare Two <ArrowRight className="h-3.5 w-3.5" />
                </Link>
                <Link href="/concepts" className="cw-btn-secondary justify-between text-xs">
                  Syllabus Guide <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Recent Scenarios Table */}
      {scenarios.length > 0 && (
        <div className="cw-card overflow-hidden">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
            <h3 className="text-base font-bold text-navy-900">Recent Scenarios</h3>
            <Link
              href="/scenarios"
              className="text-xs font-semibold text-brand-600 hover:text-brand-800"
            >
              View all ({scenarios.length}) →
            </Link>
          </div>
          <div className="overflow-x-auto cw-scroll">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-[11px] uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-3">Workload</th>
                  <th className="px-4 py-3">Service</th>
                  <th className="px-4 py-3">Deployment</th>
                  <th className="px-4 py-3 text-right">Users</th>
                  <th className="px-4 py-3 text-right">Est. Monthly</th>
                  <th className="px-4 py-3">SLA Status</th>
                  <th className="px-4 py-3">Updated</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {scenarios.slice(0, 6).map((s) => (
                  <tr key={s.id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3 font-semibold text-navy-900">
                      <Link
                        href={`/scenario/${s.id}`}
                        className="hover:text-brand-700 hover:underline"
                      >
                        {s.name}
                      </Link>
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant="indigo">{s.serviceModel}</Badge>
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant="blue">{s.deploymentModel}</Badge>
                    </td>
                    <td className="px-4 py-3 text-right font-mono">
                      {s.users.toLocaleString("en-IN")}
                    </td>
                    <td className="px-4 py-3 text-right font-mono font-semibold text-navy-900">
                      {formatINR(s.estimatedMonthlyCostINR)}
                    </td>
                    <td className="px-4 py-3">
                      {s.slaBreachCount > 0 ? (
                        <Badge variant="rose">{s.slaBreachCount} breach hr</Badge>
                      ) : (
                        <Badge variant="emerald">0 breaches</Badge>
                      )}
                    </td>
                    <td className="px-4 py-3 text-slate-500">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        {new Date(s.updatedAt).toLocaleDateString("en-IN")}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
