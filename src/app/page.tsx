import {
  Activity,
  ArrowRight,
  BarChart3,
  BookOpen,
  CheckCircle2,
  Cloud,
  GitCompare,
  Layers,
  Lock,
  Server,
  Shield,
  Sparkles,
  Users,
  Zap,
} from "lucide-react";
import Link from "next/link";
import { Badge } from "@/components/UiPrimitives";

const FEATURES = [
  {
    icon: Layers,
    title: "Transparent Model Advisor",
    desc: "Rule-based recommendations for IaaS, PaaS, SaaS and Public, Private, Hybrid, or Community Cloud — zero black-box guesses.",
  },
  {
    icon: BarChart3,
    title: "5-Way ABES Cost Calculator",
    desc: "Compare On-Demand IaaS, Reserved IaaS (40% off, 720h), PaaS, SaaS, and On-Premise with compute, storage, and transfer separated.",
  },
  {
    icon: Activity,
    title: "24-Hour Elasticity Simulator",
    desc: "Models 70% target utilization, minimum 1 instance, and 1-hour scale-up delay to pinpoint SLA breach hours and scaling savings.",
  },
  {
    icon: GitCompare,
    title: "Persistent Scenarios & Compare",
    desc: "Save workloads in Neon PostgreSQL, share live /scenario/[id] URLs, and compare any two scenarios side by side.",
  },
  {
    icon: Zap,
    title: "Break-Even & Mixed Plans",
    desc: "Analyze 60-month CAPEX vs OPEX break-even and find the lowest-cost blend of reserved base + on-demand burst instances.",
  },
  {
    icon: Sparkles,
    title: "Downloadable PDF Reports",
    desc: "Generate crisp multi-page PDF reports with vector charts, assumptions, and hourly logs right in your browser.",
  },
];

const SERVICE_MODELS = [
  {
    name: "IaaS",
    full: "Infrastructure as a Service",
    rate: "₹4 / ₹8 / ₹16 per hr",
    cap: "100 / 200 / 400 req/s",
    points: [
      "Full OS & kernel control",
      "Reserved 40% discount option",
      "Best for custom stacks & legacy apps",
    ],
    accent: "border-t-blue-600",
  },
  {
    name: "PaaS",
    full: "Platform as a Service",
    rate: "₹6 per hour",
    cap: "150 req/s per instance",
    points: [
      "Managed runtime & OS patching",
      "Clean horizontal auto-scaling",
      "Best for modern web & API apps",
    ],
    accent: "border-t-indigo-600",
  },
  {
    name: "SaaS",
    full: "Software as a Service",
    rate: "₹150 / user / month",
    cap: "Unlimited traffic",
    points: [
      "Zero server maintenance",
      "Predictable per-seat licensing",
      "Best for ready-to-use workflows",
    ],
    accent: "border-t-violet-600",
  },
];

const DEPLOYMENT_MODELS = [
  {
    icon: Cloud,
    name: "Public Cloud",
    when: "No campus-only residency restriction; maximize elasticity and pay-as-you-go agility.",
  },
  {
    icon: Lock,
    name: "Private Cloud",
    when: "Strict on-campus data sovereignty with isolated hardware and controlled external egress.",
  },
  {
    icon: Server,
    name: "Hybrid Cloud",
    when: "Sensitive records stay on campus while sharp traffic spikes overflow to public cloud.",
  },
  {
    icon: Users,
    name: "Community Cloud",
    when: "Shared infrastructure across peer colleges or organizations with unified governance.",
  },
];

export default function LandingPage() {
  return (
    <div className="bg-slate-50">
      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-slate-200 bg-gradient-to-br from-navy-950 via-navy-900 to-brand-900 text-white">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-20"
          style={{
            backgroundImage:
              "radial-gradient(circle at 20% 20%, #3b82f6 0%, transparent 45%), radial-gradient(circle at 80% 30%, #6366f1 0%, transparent 40%)",
          }}
        />
        <div className="cw-container relative py-20 sm:py-28">
          <div className="mx-auto max-w-3xl text-center">
            <Badge
              variant="indigo"
              className="border-white/20 bg-white/10 px-3.5 py-1 text-xs text-blue-100 backdrop-blur"
            >
              ABES Cloud Hackathon 2026 • Problem Statement 2
            </Badge>
            <h1 className="mt-6 text-4xl font-extrabold tracking-tight text-white sm:text-5xl lg:text-6xl">
              Make Smarter Cloud Decisions.
            </h1>
            <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-slate-200 sm:text-lg">
              CloudWise analyzes your application workload, recommends the right cloud
              service and deployment model, compares monthly costs using the ABES Cloud
              rate card, and simulates 24-hour elastic scaling with real SLA breach tracking.
            </p>
            <div className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Link
                href="/analyze"
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-white px-7 py-3.5 text-sm font-bold text-navy-900 shadow-lg transition hover:bg-blue-50 sm:w-auto"
              >
                Start Analysis
                <ArrowRight className="h-4 w-4 text-brand-700" />
              </Link>
              <Link
                href="/dashboard"
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-white/25 bg-white/10 px-6 py-3.5 text-sm font-semibold text-white backdrop-blur transition hover:bg-white/20 sm:w-auto"
              >
                Open Dashboard
              </Link>
            </div>
            <div className="mt-10 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs text-blue-100/90">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-300" />
                Exact ABES Rate Card
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Shield className="h-3.5 w-3.5 text-emerald-300" />
                Stateless REST API + Neon PostgreSQL
              </span>
              <span className="inline-flex items-center gap-1.5">
                <BookOpen className="h-3.5 w-3.5 text-emerald-300" />
                Units 1, 2 &amp; 3 Aligned
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Core Capabilities */}
      <section className="cw-container py-16 sm:py-20">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-xs font-semibold uppercase tracking-widest text-brand-600">
            Platform Capabilities
          </p>
          <h2 className="mt-1.5 text-3xl font-bold tracking-tight text-navy-900">
            Built for transparent cloud engineering
          </h2>
          <p className="mt-2.5 text-sm leading-relaxed text-slate-600">
            Every recommendation, rupee cost, and scaling decision is computed live on the
            server from documented rules — never random placeholders.
          </p>
        </div>

        <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((f) => {
            const Icon = f.icon;
            return (
              <div key={f.title} className="cw-card-interactive p-6">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="mt-4 text-base font-bold text-navy-900">{f.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{f.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Service Models Overview */}
      <section className="border-y border-slate-200 bg-white py-16 sm:py-20">
        <div className="cw-container">
          <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-indigo-600">
                Unit 2 — Cloud Service Models
              </p>
              <h2 className="mt-1 text-3xl font-bold tracking-tight text-navy-900">
                IaaS, PaaS &amp; SaaS at a glance
              </h2>
            </div>
            <Link
              href="/how-we-decide"
              className="text-sm font-semibold text-brand-600 hover:text-brand-800"
            >
              Inspect selection rules →
            </Link>
          </div>

          <div className="mt-10 grid gap-5 md:grid-cols-3">
            {SERVICE_MODELS.map((m) => (
              <div
                key={m.name}
                className={`cw-card border-t-4 p-6 ${m.accent}`}
              >
                <div className="flex items-baseline justify-between gap-2">
                  <h3 className="text-2xl font-bold text-navy-900">{m.name}</h3>
                  <span className="font-mono text-xs font-semibold text-brand-700">
                    {m.rate}
                  </span>
                </div>
                <p className="mt-0.5 text-xs font-medium text-slate-500">{m.full}</p>
                <p className="mt-3 rounded-lg bg-slate-50 px-3 py-1.5 font-mono text-xs text-slate-700">
                  Capacity: {m.cap}
                </p>
                <ul className="mt-4 space-y-2 text-sm text-slate-600">
                  {m.points.map((p) => (
                    <li key={p} className="flex items-start gap-2">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                      <span>{p}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Deployment Models Overview */}
      <section className="cw-container py-16 sm:py-20">
        <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-brand-600">
              Unit 3 — Cloud Deployment Models
            </p>
            <h2 className="mt-1 text-3xl font-bold tracking-tight text-navy-900">
              Choose where your data belongs
            </h2>
          </div>
          <Link
            href="/concepts"
            className="text-sm font-semibold text-brand-600 hover:text-brand-800"
          >
            Explore Units 1–3 concepts →
          </Link>
        </div>

        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {DEPLOYMENT_MODELS.map((d) => {
            const Icon = d.icon;
            return (
              <div key={d.name} className="cw-card p-5">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-navy-900 text-white">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="mt-4 text-base font-bold text-navy-900">{d.name}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{d.when}</p>
              </div>
            );
          })}
        </div>

        {/* Bottom CTA */}
        <div className="mt-14 rounded-3xl bg-gradient-to-r from-navy-900 via-brand-800 to-indigo-800 p-8 text-white sm:p-10">
          <div className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
            <div className="max-w-xl">
              <h3 className="text-2xl font-bold">
                Ready to evaluate your workload?
              </h3>
              <p className="mt-1.5 text-sm text-blue-100">
                Load the College ERP, Food Delivery, or E-commerce template, tweak the
                24-hour curve, and save a shareable cost &amp; elasticity report in seconds.
              </p>
            </div>
            <Link
              href="/analyze"
              className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-white px-6 py-3 text-sm font-bold text-navy-900 shadow-sm transition hover:bg-blue-50"
            >
              Launch Configurator
              <ArrowRight className="h-4 w-4 text-brand-700" />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
