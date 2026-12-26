import { ArrowRight, CheckCircle2, Layers, Server, Sliders } from "lucide-react";
import Link from "next/link";
import { ABES_RATE_CARD, ALL_COMPUTE_OPTIONS, ELASTICITY_CONFIG } from "@/lib/config/abes-cloud";
import { DECISION_RULES } from "@/lib/engine/recommendation";
import { Badge, SectionHeading } from "@/components/UiPrimitives";

export default function HowWeDecidePage() {
  const serviceRules = DECISION_RULES.filter((r) => r.category === "Service Model");
  const deploymentRules = DECISION_RULES.filter((r) => r.category === "Deployment Model");

  return (
    <div className="cw-container py-10 sm:py-14 space-y-10">
      <SectionHeading
        eyebrow="Rule Engine Transparency"
        title="How We Decide"
        description="CloudWise never uses random guesses or opaque scores. Every service and deployment recommendation comes directly from the deterministic rules documented below."
        action={
          <Link href="/analyze" className="cw-btn-primary">
            Test with a Workload
            <ArrowRight className="h-4 w-4" />
          </Link>
        }
      />

      {/* Service Model Rules */}
      <section className="space-y-4">
        <div className="flex items-center gap-2">
          <Layers className="h-5 w-5 text-brand-600" />
          <h3 className="text-xl font-bold text-navy-900">
            Service Model Rules (Evaluated in Priority Order)
          </h3>
        </div>
        <div className="grid gap-4">
          {serviceRules.map((rule) => (
            <div key={rule.id} className="cw-card p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Badge variant="navy">Priority {rule.priority}</Badge>
                  <Badge variant="indigo">{rule.id}</Badge>
                </div>
                <Badge variant="emerald">→ Recommends {rule.outcome}</Badge>
              </div>
              <p className="mt-3 font-mono text-xs font-medium text-slate-700 bg-slate-50 border border-slate-200/80 rounded-lg px-3 py-2">
                IF {rule.condition}
              </p>
              <p className="mt-3 text-sm leading-relaxed text-slate-600">
                {rule.explanation}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Deployment Model Rules */}
      <section className="space-y-4">
        <div className="flex items-center gap-2">
          <Server className="h-5 w-5 text-indigo-600" />
          <h3 className="text-xl font-bold text-navy-900">
            Deployment Model Rules (Evaluated in Priority Order)
          </h3>
        </div>
        <div className="grid gap-4">
          {deploymentRules.map((rule) => (
            <div key={rule.id} className="cw-card p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Badge variant="navy">Priority {rule.priority}</Badge>
                  <Badge variant="blue">{rule.id}</Badge>
                </div>
                <Badge variant="violet">→ Recommends {rule.outcome}</Badge>
              </div>
              <p className="mt-3 font-mono text-xs font-medium text-slate-700 bg-slate-50 border border-slate-200/80 rounded-lg px-3 py-2">
                IF {rule.condition}
              </p>
              <p className="mt-3 text-sm leading-relaxed text-slate-600">
                {rule.explanation}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Rate Card & Simulation Parameters */}
      <section className="grid gap-5 lg:grid-cols-2">
        <div className="cw-card overflow-hidden">
          <div className="border-b border-slate-100 px-5 py-4">
            <h3 className="text-base font-bold text-navy-900">
              Official ABES Cloud Rate Card (Central Config)
            </h3>
            <p className="text-xs text-slate-500">
              Source: <code className="font-mono">src/lib/config/abes-cloud.ts</code>
            </p>
          </div>
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-[11px] uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-4 py-2.5">Option</th>
                <th className="px-4 py-2.5 text-right">Price</th>
                <th className="px-4 py-2.5 text-right">Capacity</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {ALL_COMPUTE_OPTIONS.map((opt) => (
                <tr key={opt.id}>
                  <td className="px-4 py-2.5 font-medium text-navy-900">{opt.label}</td>
                  <td className="px-4 py-2.5 text-right font-mono">
                    ₹{opt.hourlyRateINR}/hour
                  </td>
                  <td className="px-4 py-2.5 text-right font-mono">
                    {opt.capacityRps} req/s
                  </td>
                </tr>
              ))}
              <tr>
                <td className="px-4 py-2.5 font-medium text-navy-900">Reserved IaaS</td>
                <td className="px-4 py-2.5 text-right font-mono">40% discount</td>
                <td className="px-4 py-2.5 text-right font-mono">Billed 720 hrs</td>
              </tr>
              <tr>
                <td className="px-4 py-2.5 font-medium text-navy-900">SaaS Subscription</td>
                <td className="px-4 py-2.5 text-right font-mono">
                  ₹{ABES_RATE_CARD.saasPerUserMonthlyINR}/user/mo
                </td>
                <td className="px-4 py-2.5 text-right font-mono">Unlimited</td>
              </tr>
              <tr>
                <td className="px-4 py-2.5 font-medium text-navy-900">On-Premise Server</td>
                <td className="px-4 py-2.5 text-right font-mono">
                  ₹2,40,000/36 mo + ₹3,000/mo
                </td>
                <td className="px-4 py-2.5 text-right font-mono">400 req/s</td>
              </tr>
              <tr>
                <td className="px-4 py-2.5 font-medium text-navy-900">Storage</td>
                <td className="px-4 py-2.5 text-right font-mono">
                  ₹{ABES_RATE_CARD.storagePerGbMonthlyINR}/GB/month
                </td>
                <td className="px-4 py-2.5 text-right font-mono">—</td>
              </tr>
              <tr>
                <td className="px-4 py-2.5 font-medium text-navy-900">Data Transfer Out</td>
                <td className="px-4 py-2.5 text-right font-mono">
                  ₹{ABES_RATE_CARD.dataTransferOutPerGbINR}/GB
                </td>
                <td className="px-4 py-2.5 text-right font-mono">—</td>
              </tr>
            </tbody>
          </table>
        </div>

        <div className="cw-card p-5 sm:p-6">
          <div className="flex items-center gap-2">
            <Sliders className="h-5 w-5 text-brand-600" />
            <h3 className="text-base font-bold text-navy-900">
              Elasticity Simulator Parameters
            </h3>
          </div>
          <ul className="mt-4 space-y-3 text-sm text-slate-700">
            <li className="flex items-start gap-2.5">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
              <span>
                <strong>Target Utilisation:</strong>{" "}
                {ELASTICITY_CONFIG.targetUtilization * 100}% of rated capacity per instance
              </span>
            </li>
            <li className="flex items-start gap-2.5">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
              <span>
                <strong>Minimum Instances:</strong> {ELASTICITY_CONFIG.minInstances} active
                instance at all times (never scales to zero)
              </span>
            </li>
            <li className="flex items-start gap-2.5">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
              <span>
                <strong>Scale-Up Delay:</strong> {ELASTICITY_CONFIG.scaleUpDelayHours} hour
                (capacity requested in hour <em>t</em> becomes active in hour <em>t+1</em>)
              </span>
            </li>
            <li className="flex items-start gap-2.5">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
              <span>
                <strong>Formula:</strong>
                <code className="mt-1 block rounded-lg bg-slate-50 border border-slate-200 px-3 py-2 font-mono text-xs text-navy-900">
                  required[h] = max(1, CEILING(rps[h] / (capacity × 0.70)))
                </code>
              </span>
            </li>
            <li className="flex items-start gap-2.5">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
              <span>
                <strong>SLA Breach Rule:</strong> Recorded whenever incoming traffic exceeds
                actual running hard capacity (<code className="font-mono text-xs">available × capacity</code>).
              </span>
            </li>
          </ul>
        </div>
      </section>
    </div>
  );
}
