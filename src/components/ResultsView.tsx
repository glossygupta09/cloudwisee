"use client";

import {
  AlertTriangle,
  CheckCircle2,
  Download,
  Info,
  Layers,
  PiggyBank,
  Server,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Zap,
} from "lucide-react";
import Link from "next/link";
import { ALL_COMPUTE_OPTIONS, type ComputeOptionSpec } from "@/lib/config/abes-cloud";
import { formatINR } from "@/lib/engine/math";
import { exportEstimateToPdf } from "@/lib/pdf-export";
import type { EstimateResult } from "@/lib/types";
import { cn } from "@/lib/utils";
import { BreakEvenChart } from "./charts/BreakEvenChart";
import { CostComparisonChart } from "./charts/CostComparisonChart";
import {
  HourlyTrafficCapacityChart,
  InstanceScalingChart,
} from "./charts/ElasticityCharts";
import { MixedPlanChart } from "./charts/MixedPlanChart";
import { Badge, MetricTile } from "./UiPrimitives";

interface ResultsViewProps {
  estimate: EstimateResult;
  /** Optional callback to switch simulation tier live */
  onTierChange?: (tierId: ComputeOptionSpec["id"]) => void;
  /** Optional share URL to stamp into exported PDF */
  shareUrl?: string;
  /** Hide action strip when embedded cleanly */
  showPdfButton?: boolean;
}

export function ResultsView({
  estimate,
  onTierChange,
  shareUrl,
  showPdfButton = true,
}: ResultsViewProps) {
  const {
    recommendation,
    costComparison,
    elasticity,
    breakEven,
    mixedPlan,
    smartSummary,
  } = estimate;

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Executive Summary Banner */}
      <div className="rounded-2xl border border-indigo-200/70 bg-gradient-to-br from-navy-950 via-navy-900 to-brand-900 p-6 text-white shadow-card-hover">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="space-y-2.5 max-w-3xl">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-blue-100 backdrop-blur">
                <Sparkles className="h-3.5 w-3.5 text-indigo-300" />
                Deterministic Advisory Brief (Zero-Cost Rule Engine)
              </span>
              <Badge variant="emerald" className="border-emerald-400/30 bg-emerald-500/20 text-emerald-100">
                {recommendation.service.recommended}
              </Badge>
              <Badge variant="indigo" className="border-indigo-300/30 bg-indigo-500/20 text-indigo-100">
                {recommendation.deployment.recommended}
              </Badge>
            </div>
            <p className="text-sm leading-relaxed text-slate-200">{smartSummary}</p>
          </div>
          {showPdfButton && (
            <button
              type="button"
              onClick={() => exportEstimateToPdf(estimate, shareUrl)}
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-navy-900 shadow-sm transition hover:bg-blue-50"
            >
              <Download className="h-4 w-4 text-brand-700" />
              Export PDF Report
            </button>
          )}
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <MetricTile
          label="Cheapest Suitable"
          value={
            costComparison.cheapestSuitable
              ? formatINR(costComparison.cheapestSuitable.totalMonthlyCostINR)
              : "N/A"
          }
          sublabel={
            costComparison.cheapestSuitable
              ? `${costComparison.cheapestSuitable.label} / month`
              : "No single option fits"
          }
          icon={<PiggyBank className="h-5 w-5" />}
          tone="emerald"
        />
        <MetricTile
          label="Peak / Avg Traffic"
          value={`${costComparison.peakRps} req/s`}
          sublabel={`Avg ${costComparison.averageRps} req/s (${costComparison.peakToAverageRatio}× burst)`}
          icon={<TrendingUp className="h-5 w-5" />}
          tone="brand"
        />
        <MetricTile
          label="Auto-Scaling Savings"
          value={formatINR(elasticity.monthlyMoneySavedINR)}
          sublabel={`${elasticity.savingsPct}% saved vs ${elasticity.fixedPeakInstances} fixed instances`}
          icon={<Zap className="h-5 w-5" />}
          tone="emerald"
        />
        <MetricTile
          label="SLA Breach Hours"
          value={`${elasticity.slaBreachCount} / 24 hrs`}
          sublabel={
            elasticity.slaBreachCount > 0
              ? "Caused by 1-hr scale-up delay"
              : "Zero breaches during 24h cycle"
          }
          icon={
            elasticity.slaBreachCount > 0 ? (
              <AlertTriangle className="h-5 w-5" />
            ) : (
              <ShieldCheck className="h-5 w-5" />
            )
          }
          tone={elasticity.slaBreachCount > 0 ? "rose" : "emerald"}
        />
      </div>

      {/* Section A: Recommendations */}
      <section className="space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-brand-600">
              Recommendation Engine
            </p>
            <h3 className="text-xl font-bold text-navy-900">
              Recommended Cloud Models
            </h3>
          </div>
          <Link
            href="/how-we-decide"
            className="text-sm font-semibold text-brand-600 hover:text-brand-800"
          >
            View all decision rules →
          </Link>
        </div>

        <div className="grid gap-5 lg:grid-cols-2">
          <RecommendationCard
            category="Service Model"
            icon={<Layers className="h-5 w-5 text-brand-600" />}
            rec={recommendation.service}
          />
          <RecommendationCard
            category="Deployment Model"
            icon={<Server className="h-5 w-5 text-indigo-600" />}
            rec={recommendation.deployment}
          />
        </div>
      </section>

      {/* Section B: Five-Way Monthly Cost Comparison */}
      <section id="costs" className="scroll-mt-20 space-y-5">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-brand-600">
              ABES Cloud Rate Card • 30 Days (720 Hours)
            </p>
            <h3 className="text-xl font-bold text-navy-900">
              Monthly Cost Comparison (5 Alternatives)
            </h3>
          </div>
          {costComparison.cheapestSuitable && (
            <Badge variant="emerald" className="w-fit py-1 px-3 text-xs">
              Saves {formatINR(costComparison.estimatedMonthlySavingsINR)}/mo vs{" "}
              {costComparison.savingsVsOptionLabel}
            </Badge>
          )}
        </div>

        {/* 5 Option Cards */}
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {costComparison.options.map((opt) => {
            const isCheapest = costComparison.cheapestSuitable?.id === opt.id;
            return (
              <div
                key={opt.id}
                className={cn(
                  "cw-card flex flex-col justify-between p-4",
                  isCheapest && "border-emerald-400 ring-2 ring-emerald-500/20",
                  !opt.canSatisfy && "border-rose-300 bg-rose-50/40"
                )}
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                      {opt.label}
                    </span>
                    {isCheapest && <Badge variant="emerald">Best</Badge>}
                    {!opt.canSatisfy && <Badge variant="rose">Too Small</Badge>}
                  </div>
                  <p className="mt-2 font-mono text-xl font-bold text-navy-900">
                    {formatINR(opt.totalMonthlyCostINR)}
                  </p>
                  <p className="mt-0.5 text-[11px] font-medium text-slate-600">
                    {opt.instanceLabel}
                  </p>
                </div>
                <div className="mt-3 space-y-1 border-t border-slate-100 pt-2.5 text-[11px] text-slate-600">
                  <div className="flex justify-between">
                    <span>Compute</span>
                    <span className="font-mono font-medium">
                      {formatINR(opt.computeCostINR, false)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>Storage</span>
                    <span className="font-mono font-medium">
                      {formatINR(opt.storageCostINR, false)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>Transfer</span>
                    <span className="font-mono font-medium">
                      {formatINR(opt.transferCostINR, false)}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Chart + Breakdown Table */}
        <div className="grid gap-5 lg:grid-cols-12">
          <div className="cw-card p-5 lg:col-span-5">
            <h4 className="text-sm font-semibold text-navy-900">
              Cost Breakdown Chart (Compute + Storage + Transfer)
            </h4>
            <p className="mb-3 text-xs text-slate-500">
              * Marks any single-server option whose capacity cannot meet peak traffic.
            </p>
            <CostComparisonChart costComparison={costComparison} />
          </div>

          <div className="cw-card overflow-hidden lg:col-span-7">
            <div className="border-b border-slate-100 px-5 py-4">
              <h4 className="text-sm font-semibold text-navy-900">
                Detailed Monthly Cost Table
              </h4>
            </div>
            <div className="overflow-x-auto cw-scroll">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-[11px] uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Option</th>
                    <th className="px-4 py-3 font-semibold">Capacity</th>
                    <th className="px-4 py-3 font-semibold text-right">Compute</th>
                    <th className="px-4 py-3 font-semibold text-right">Storage</th>
                    <th className="px-4 py-3 font-semibold text-right">Transfer</th>
                    <th className="px-4 py-3 font-semibold text-right">Total / Mo</th>
                    <th className="px-4 py-3 font-semibold">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {costComparison.options.map((o) => {
                    const isCheapest = costComparison.cheapestSuitable?.id === o.id;
                    return (
                      <tr
                        key={o.id}
                        className={cn(
                          isCheapest && "bg-emerald-50/40",
                          !o.canSatisfy && "bg-rose-50/40"
                        )}
                      >
                        <td className="px-4 py-3">
                          <div className="font-semibold text-navy-900">{o.label}</div>
                          <div className="text-[11px] text-slate-500">
                            {o.instanceLabel}
                          </div>
                        </td>
                        <td className="px-4 py-3 font-mono text-slate-700">
                          {o.totalCapacityRps === null
                            ? "Unlimited"
                            : `${o.totalCapacityRps} req/s`}
                        </td>
                        <td className="px-4 py-3 text-right font-mono">
                          {formatINR(o.computeCostINR)}
                        </td>
                        <td className="px-4 py-3 text-right font-mono">
                          {formatINR(o.storageCostINR)}
                        </td>
                        <td className="px-4 py-3 text-right font-mono">
                          {formatINR(o.transferCostINR)}
                        </td>
                        <td className="px-4 py-3 text-right font-mono font-bold text-navy-900">
                          {formatINR(o.totalMonthlyCostINR)}
                        </td>
                        <td className="px-4 py-3">
                          {!o.canSatisfy ? (
                            <Badge variant="rose">Insufficient</Badge>
                          ) : isCheapest ? (
                            <Badge variant="emerald">Cheapest</Badge>
                          ) : o.multiInstanceScaled ? (
                            <Badge variant="indigo">Scaled</Badge>
                          ) : (
                            <Badge variant="slate">Suitable</Badge>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* VM Tier Matrix */}
            <div className="border-t border-slate-100 bg-slate-50/60 px-5 py-3">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Compute Tier Sizing Matrix (Peak = {costComparison.peakRps} req/s)
              </p>
              <div className="mt-2 grid gap-2 sm:grid-cols-4">
                {costComparison.vmTierMatrix.map((tier) => (
                  <div
                    key={tier.id}
                    className={cn(
                      "rounded-lg border bg-white px-3 py-2 text-[11px]",
                      tier.isRecommendedTier
                        ? "border-brand-400 ring-1 ring-brand-500/20"
                        : "border-slate-200"
                    )}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="font-semibold text-navy-900">{tier.label}</span>
                      <span
                        className={cn(
                          "h-2 w-2 rounded-full",
                          tier.singleInstanceSufficient
                            ? "bg-emerald-500"
                            : "bg-amber-500"
                        )}
                        title={
                          tier.singleInstanceSufficient
                            ? "1 instance covers peak"
                            : `Needs ${tier.instancesRequiredPeakHard} instances`
                        }
                      />
                    </div>
                    <p className="mt-0.5 text-slate-500">
                      ₹{tier.hourlyRateINR}/hr • {tier.capacityRps} req/s
                    </p>
                    <p className="mt-1 font-mono font-medium text-slate-700">
                      {tier.instancesRequiredPeakHard}× hard ({tier.instancesRequiredPeakTarget70}× @70%)
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Insufficient Capacity Alert (if any) */}
        {costComparison.options
          .filter((o) => !o.canSatisfy)
          .map((o) => (
            <div
              key={o.id}
              className="flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-900"
            >
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
              <div>
                <p className="font-semibold">{o.label} cannot satisfy peak demand</p>
                <p className="mt-0.5 text-rose-800">{o.statusMessage}</p>
              </div>
            </div>
          ))}

        {/* Pricing Assumptions */}
        <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-4 text-xs text-slate-600">
          <p className="flex items-center gap-1.5 font-semibold text-slate-800">
            <Info className="h-3.5 w-3.5 text-brand-600" />
            Pricing Assumptions &amp; Transparency Notes
          </p>
          <ul className="mt-2 grid gap-1.5 sm:grid-cols-2">
            {costComparison.assumptions.map((a, i) => (
              <li key={i} className="flex items-start gap-1.5">
                <span className="mt-1 h-1 w-1 shrink-0 rounded-full bg-brand-500" />
                <span>{a}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Section C: 24-Hour Elasticity Simulator */}
      <section id="elasticity" className="scroll-mt-20 space-y-5">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-indigo-600">
              70% Target Utilisation • Min 1 Instance • 1-Hour Scale-Up Delay
            </p>
            <h3 className="text-xl font-bold text-navy-900">
              24-Hour Elasticity Simulator
            </h3>
          </div>

          {onTierChange && (
            <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-slate-200 bg-white p-1 shadow-sm">
              {ALL_COMPUTE_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onTierChange(opt.id)}
                  className={cn(
                    "rounded-lg px-3 py-1.5 text-xs font-semibold transition-all",
                    elasticity.option.id === opt.id
                      ? "bg-navy-900 text-white shadow-sm"
                      : "text-slate-600 hover:bg-slate-100 hover:text-navy-900"
                  )}
                >
                  {opt.shortLabel} ({opt.capacityRps} rps)
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Simulation Summary Cards */}
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="cw-card p-4">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
              Fixed Peak Provisioning
            </p>
            <p className="mt-1 font-mono text-xl font-bold text-navy-900">
              {elasticity.fixedPeakInstances} inst.
            </p>
            <p className="mt-0.5 text-xs text-slate-600">
              {formatINR(elasticity.monthlyFixedComputeCostINR)}/mo •{" "}
              {elasticity.fixedOverProvisioningPct}% over-provisioned
            </p>
          </div>
          <div className="cw-card p-4">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
              Elastic Auto-Scaling (1h delay)
            </p>
            <p className="mt-1 font-mono text-xl font-bold text-brand-700">
              {formatINR(elasticity.monthlyElasticComputeCostINR)}/mo
            </p>
            <p className="mt-0.5 text-xs text-slate-600">
              {elasticity.totalElasticInstanceHoursDay} inst-hrs/day • Avg util{" "}
              {elasticity.avgElasticUtilizationPct}%
            </p>
          </div>
          <div className="cw-card border-emerald-200 bg-emerald-50/50 p-4">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-emerald-700">
              Money Saved by Scaling
            </p>
            <p className="mt-1 font-mono text-xl font-bold text-emerald-800">
              {formatINR(elasticity.monthlyMoneySavedINR)}/mo
            </p>
            <p className="mt-0.5 text-xs text-emerald-700">
              {elasticity.savingsPct}% compute savings vs fixed peak
            </p>
          </div>
          <div
            className={cn(
              "cw-card p-4",
              elasticity.slaBreachCount > 0
                ? "border-rose-200 bg-rose-50/60"
                : "border-emerald-200 bg-emerald-50/40"
            )}
          >
            <p
              className={cn(
                "text-[11px] font-semibold uppercase tracking-wide",
                elasticity.slaBreachCount > 0
                  ? "text-rose-700"
                  : "text-emerald-700"
              )}
            >
              SLA Breach Hours
            </p>
            <p
              className={cn(
                "mt-1 font-mono text-xl font-bold",
                elasticity.slaBreachCount > 0
                  ? "text-rose-800"
                  : "text-emerald-800"
              )}
            >
              {elasticity.slaBreachCount} hour(s)
            </p>
            <p
              className={cn(
                "mt-0.5 text-xs",
                elasticity.slaBreachCount > 0
                  ? "text-rose-700"
                  : "text-emerald-700"
              )}
            >
              {elasticity.slaBreachCount > 0
                ? `At: ${elasticity.slaBreachHours.map((h) => `${String(h).padStart(2, "0")}:00`).join(", ")}`
                : "Capacity stayed above demand all day"}
            </p>
          </div>
        </div>

        {/* Two Elasticity Charts */}
        <div className="grid gap-5 lg:grid-cols-2">
          <div className="cw-card p-5">
            <h4 className="text-sm font-semibold text-navy-900">
              Hourly Traffic vs Available Capacity
            </h4>
            <p className="mb-3 text-xs text-slate-500">
              Red dots highlight exact SLA breach hours where demand exceeds running capacity.
            </p>
            <HourlyTrafficCapacityChart simulation={elasticity} />
          </div>
          <div className="cw-card p-5">
            <h4 className="text-sm font-semibold text-navy-900">
              Required vs Actual Auto-Scaling vs Fixed Peak
            </h4>
            <p className="mb-3 text-xs text-slate-500">
              Shows the 1-hour step lag between ideal required instances and available capacity.
            </p>
            <InstanceScalingChart simulation={elasticity} />
          </div>
        </div>

        {/* Simulation Logic Box */}
        <div className="rounded-xl border border-indigo-200/80 bg-indigo-50/60 p-4 text-xs leading-relaxed text-indigo-950">
          <p className="font-semibold">How this simulation works:</p>
          <p className="mt-1">
            Each hour computes{" "}
            <code className="rounded bg-white px-1.5 py-0.5 font-mono text-[11px] text-indigo-900">
              required[h] = max(1, CEIL(rps[h] / ({elasticity.option.capacityRps} × 0.70)))
            </code>
            . Hour 00:00 starts warm at <code className="font-mono">required[0]</code>. For every
            subsequent hour <code className="font-mono">h</code>, the auto-scaler provisions{" "}
            <code className="font-mono">available[h] = min(required[h], required[h - 1])</code>.
            Scale-up takes one hour and unused instances are released immediately.
            An <strong>SLA breach</strong> occurs whenever{" "}
            <code className="font-mono">rps[h] &gt; available[h] × {elasticity.option.capacityRps}</code>.
          </p>
        </div>

        {/* Expandable 24-Hour Log Table */}
        <details className="cw-card overflow-hidden">
          <summary className="cursor-pointer select-none px-5 py-3.5 text-sm font-semibold text-navy-900 hover:bg-slate-50">
            Inspect full 24-hour simulation table ({elasticity.option.label})
          </summary>
          <div className="overflow-x-auto border-t border-slate-100 cw-scroll">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-[11px] uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-2.5">Hour</th>
                  <th className="px-4 py-2.5 text-right">Traffic (req/s)</th>
                  <th className="px-4 py-2.5 text-right">Required Inst.</th>
                  <th className="px-4 py-2.5 text-right">Available Inst.</th>
                  <th className="px-4 py-2.5 text-right">Hard Cap (req/s)</th>
                  <th className="px-4 py-2.5 text-right">Util %</th>
                  <th className="px-4 py-2.5">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {elasticity.hourly.map((pt) => (
                  <tr
                    key={pt.hour}
                    className={cn(
                      pt.isSlaBreach && "bg-rose-50/70",
                      pt.isAboveTarget && "bg-amber-50/50"
                    )}
                  >
                    <td className="px-4 py-2 font-mono font-medium">{pt.hourLabel}</td>
                    <td className="px-4 py-2 text-right font-mono">{pt.rps}</td>
                    <td className="px-4 py-2 text-right font-mono">
                      {pt.requiredInstances}
                    </td>
                    <td className="px-4 py-2 text-right font-mono font-semibold">
                      {pt.availableInstances}
                    </td>
                    <td className="px-4 py-2 text-right font-mono">
                      {pt.availableCapacityRps}
                    </td>
                    <td className="px-4 py-2 text-right font-mono">
                      {pt.utilizationPct}%
                    </td>
                    <td className="px-4 py-2">
                      {pt.isSlaBreach ? (
                        <Badge variant="rose">SLA Breach (+{pt.unservedRps} rps)</Badge>
                      ) : pt.isAboveTarget ? (
                        <Badge variant="amber">Above 70% Target</Badge>
                      ) : (
                        <Badge variant="emerald">Healthy</Badge>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </details>
      </section>

      {/* Section D: Bonus Features */}
      <section id="bonus" className="scroll-mt-20 space-y-5">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-violet-600">
            Advanced Cost Optimization (Bonus)
          </p>
          <h3 className="text-xl font-bold text-navy-900">
            Break-Even Analysis &amp; Mixed Reserved / On-Demand Plan
          </h3>
        </div>

        <div className="grid gap-5 lg:grid-cols-2">
          {/* Break-Even Card */}
          <div className="cw-card p-5">
            <h4 className="text-sm font-semibold text-navy-900">
              60-Month Cumulative TCO &amp; Break-Even
            </h4>
            <p className="mb-3 text-xs text-slate-500">
              On-premise upfront CAPEX ({formatINR(breakEven.onPremiseUpfrontINR, false)} for{" "}
              {breakEven.serversRequiredForPeak}× server) vs zero-CAPEX cloud options.
            </p>
            <BreakEvenChart breakEven={breakEven} />
            <div className="mt-4 grid grid-cols-2 gap-2 text-xs sm:grid-cols-4">
              <BreakEvenChip
                label="vs On-Demand IaaS"
                month={breakEven.breakEvenMonths.vsIaasOnDemand}
              />
              <BreakEvenChip
                label="vs Reserved IaaS"
                month={breakEven.breakEvenMonths.vsIaasReserved}
              />
              <BreakEvenChip label="vs PaaS" month={breakEven.breakEvenMonths.vsPaas} />
              <BreakEvenChip label="vs SaaS" month={breakEven.breakEvenMonths.vsSaas} />
            </div>
          </div>

          {/* Mixed Reserved/On-Demand Optimizer */}
          <div className="cw-card p-5">
            <h4 className="text-sm font-semibold text-navy-900">
              Optimal Mixed Reserved + On-Demand Plan ({mixedPlan.option.shortLabel})
            </h4>
            <p className="mb-3 text-xs text-slate-500">
              Green bar marks the lowest-cost blend (Reserved base billed 720h at 40% discount + hourly burst).
            </p>
            <MixedPlanChart mixedPlan={mixedPlan} />
            <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50/70 p-3 text-xs leading-relaxed text-emerald-950">
              <p className="font-semibold">
                Best Mix: {mixedPlan.optimal.reservedInstances}× Reserved + up to{" "}
                {mixedPlan.optimal.maxOnDemandBurst}× On-Demand Burst ={" "}
                {formatINR(mixedPlan.optimal.monthlyComputeCostINR)}/mo compute
              </p>
              <p className="mt-1 text-emerald-900">{mixedPlan.recommendationText}</p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

function RecommendationCard({
  category,
  icon,
  rec,
}: {
  category: string;
  icon: React.ReactNode;
  rec: EstimateResult["recommendation"]["service"] | EstimateResult["recommendation"]["deployment"];
}) {
  return (
    <div className="cw-card flex flex-col justify-between p-5 sm:p-6">
      <div>
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100">
              {icon}
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                {category}
              </p>
              <h4 className="text-xl font-bold text-navy-900">{rec.recommended}</h4>
            </div>
          </div>
          <div className="flex flex-col items-end gap-1">
            <Badge variant="indigo">Rule {rec.ruleId}</Badge>
            <span className="text-[11px] text-slate-500">
              {rec.confidence} confidence
            </span>
          </div>
        </div>

        <p className="mt-4 text-sm leading-relaxed text-slate-700">{rec.reason}</p>

        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-emerald-700">
              Advantages
            </p>
            <ul className="mt-1.5 space-y-1 text-xs text-slate-600">
              {rec.advantages.map((adv, idx) => (
                <li key={idx} className="flex items-start gap-1.5">
                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                  <span>{adv}</span>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-amber-700">
              Limitations
            </p>
            <ul className="mt-1.5 space-y-1 text-xs text-slate-600">
              {rec.limitations.map((lim, idx) => (
                <li key={idx} className="flex items-start gap-1.5">
                  <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-500" />
                  <span>{lim}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      <div className="mt-5 rounded-xl border border-slate-100 bg-slate-50 p-3 text-xs">
        <span className="font-semibold text-navy-900">
          Alternative considered: {rec.alternative}
        </span>
        <p className="mt-0.5 text-slate-600">{rec.whyNotAlternative}</p>
      </div>
    </div>
  );
}

function BreakEvenChip({
  label,
  month,
}: {
  label: string;
  month: number | null;
}) {
  return (
    <div className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 text-center">
      <p className="truncate text-[10px] font-medium text-slate-500">{label}</p>
      <p className="mt-0.5 font-mono text-sm font-bold text-navy-900">
        {month === null ? ">60 mo" : `Month ${month}`}
      </p>
    </div>
  );
}
