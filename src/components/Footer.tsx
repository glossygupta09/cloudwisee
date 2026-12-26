import { Cloud } from "lucide-react";
import Link from "next/link";

export function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-white">
      <div className="cw-container py-10">
        <div className="grid gap-8 md:grid-cols-3">
          <div>
            <div className="flex items-center gap-2 text-navy-900">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-navy-900 text-white">
                <Cloud className="h-4 w-4" />
              </span>
              <span className="text-base font-bold tracking-tight">CloudWise</span>
            </div>
            <p className="mt-3 max-w-xs text-sm leading-relaxed text-slate-600">
              Intelligent cloud service model, deployment model, and monthly cost advisor
              built for ABES Engineering College Cloud Computing Hackathon 2026 (Problem 2).
            </p>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Application
            </h3>
            <ul className="mt-3 space-y-2 text-sm text-slate-600">
              <li>
                <Link href="/dashboard" className="hover:text-brand-700">
                  Dashboard
                </Link>
              </li>
              <li>
                <Link href="/analyze" className="hover:text-brand-700">
                  Workload Configurator &amp; Simulator
                </Link>
              </li>
              <li>
                <Link href="/scenarios" className="hover:text-brand-700">
                  Saved Scenarios
                </Link>
              </li>
              <li>
                <Link href="/compare" className="hover:text-brand-700">
                  Side-by-Side Comparison
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Transparency &amp; API
            </h3>
            <ul className="mt-3 space-y-2 text-sm text-slate-600">
              <li>
                <Link href="/how-we-decide" className="hover:text-brand-700">
                  How We Decide (Rules)
                </Link>
              </li>
              <li>
                <Link href="/concepts" className="hover:text-brand-700">
                  Cloud Concepts (Units 1–3)
                </Link>
              </li>
              <li>
                <Link href="/health" className="font-mono text-xs hover:text-brand-700">
                  GET /health
                </Link>
              </li>
              <li>
                <Link href="/api/health" className="font-mono text-xs hover:text-brand-700">
                  GET /api/health
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-8 flex flex-col items-start justify-between gap-2 border-t border-slate-100 pt-6 text-xs text-slate-500 sm:flex-row sm:items-center">
          <p>
            All pricing uses the simulated ABES Cloud rate card. No real cloud resources are purchased.
          </p>
          <p className="font-medium text-slate-600">
            Zero-Cost Stack: Next.js • Vercel Hobby • Neon Free PostgreSQL
          </p>
        </div>
      </div>
    </footer>
  );
}
