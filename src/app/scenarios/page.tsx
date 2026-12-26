"use client";

import {
  Check,
  Copy,
  ExternalLink,
  FolderOpen,
  Plus,
  Search,
  Trash2,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import {
  Badge,
  DbSetupBanner,
  EmptyState,
  SectionHeading,
  StatusBanner,
} from "@/components/UiPrimitives";
import { formatINR } from "@/lib/engine/math";
import type { StoredScenario } from "@/lib/types";

export default function ScenariosPage() {
  const [scenarios, setScenarios] = useState<StoredScenario[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [dbConfigured, setDbConfigured] = useState(true);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [status, setStatus] = useState<{ type: "success" | "error"; msg: string } | null>(
    null
  );

  async function fetchScenarios() {
    setLoading(true);
    try {
      const res = await fetch("/api/scenarios", { cache: "no-store" });
      const data = await res.json();
      if (res.status === 503 && data.databaseConfigured === false) {
        setDbConfigured(false);
        setScenarios([]);
      } else if (!res.ok) {
        setStatus({ type: "error", msg: data.error || "Failed to load scenarios." });
      } else {
        setScenarios((data.scenarios as StoredScenario[]) ?? []);
      }
    } catch {
      setStatus({ type: "error", msg: "Network error while loading scenarios." });
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void fetchScenarios();
  }, []);

  async function handleDelete(id: string, name: string) {
    if (!window.confirm(`Delete scenario "${name}" permanently?`)) return;
    try {
      const res = await fetch(`/api/scenarios/${id}`, { method: "DELETE" });
      const data = await res.json();
      if (!res.ok) {
        setStatus({ type: "error", msg: data.error || "Failed to delete scenario." });
        return;
      }
      setScenarios((prev) => prev.filter((s) => s.id !== id));
      setStatus({ type: "success", msg: `Deleted scenario "${name}".` });
    } catch {
      setStatus({ type: "error", msg: "Network error while deleting scenario." });
    }
  }

  async function copyShareLink(id: string) {
    const url = `${window.location.origin}/scenario/${id}`;
    await navigator.clipboard.writeText(url);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  }

  const filtered = scenarios.filter((s) =>
    `${s.name} ${s.serviceModel} ${s.deploymentModel}`
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  return (
    <div className="cw-container py-10 sm:py-12 space-y-6">
      <SectionHeading
        eyebrow="Persistent Neon PostgreSQL Storage"
        title="Saved Scenarios"
        description="View, share, edit, or delete previously analyzed cloud workloads. Every scenario gets a permanent shareable URL."
        action={
          <Link href="/analyze" className="cw-btn-primary">
            <Plus className="h-4 w-4" />
            New Scenario
          </Link>
        }
      />

      {!dbConfigured && <DbSetupBanner />}
      {status && (
        <StatusBanner
          type={status.type}
          message={status.msg}
          onClose={() => setStatus(null)}
        />
      )}

      {scenarios.length > 0 && (
        <div className="relative max-w-md">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by workload name, IaaS, Hybrid..."
            className="cw-input pl-10"
          />
        </div>
      )}

      {loading ? (
        <div className="cw-card p-10 text-center text-sm text-slate-500">
          Loading saved scenarios...
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<FolderOpen className="h-6 w-6" />}
          title={
            search
              ? "No scenarios match your search"
              : "No saved scenarios found"
          }
          description={
            search
              ? "Try a different keyword or clear the search filter."
              : "Configure a workload on the Analyze page and save it to generate a shareable /scenario/[id] link."
          }
          actionLabel="Analyze a Workload"
          actionHref="/analyze"
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((s) => (
            <div key={s.id} className="cw-card-interactive flex flex-col justify-between p-5">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <Link
                    href={`/scenario/${s.id}`}
                    className="text-base font-bold text-navy-900 hover:text-brand-700"
                  >
                    {s.name}
                  </Link>
                  {s.slaBreachCount > 0 ? (
                    <Badge variant="rose">{s.slaBreachCount} SLA</Badge>
                  ) : (
                    <Badge variant="emerald">Healthy</Badge>
                  )}
                </div>

                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  <Badge variant="indigo">{s.serviceModel}</Badge>
                  <Badge variant="blue">{s.deploymentModel}</Badge>
                </div>

                <div className="mt-4 grid grid-cols-2 gap-2 rounded-xl bg-slate-50 p-3 text-xs">
                  <div>
                    <p className="text-slate-500">Est. Monthly</p>
                    <p className="font-mono font-bold text-navy-900">
                      {formatINR(s.estimatedMonthlyCostINR)}
                    </p>
                  </div>
                  <div>
                    <p className="text-slate-500">Users / Peak</p>
                    <p className="font-mono font-semibold text-slate-800">
                      {s.users.toLocaleString("en-IN")} / {s.costBreakdown.peakRps} rps
                    </p>
                  </div>
                </div>
                <p className="mt-2.5 text-[11px] text-slate-500">
                  Updated {new Date(s.updatedAt).toLocaleString("en-IN")}
                </p>
              </div>

              <div className="mt-4 flex items-center justify-between gap-2 border-t border-slate-100 pt-3">
                <Link
                  href={`/scenario/${s.id}`}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-brand-700 hover:text-brand-900"
                >
                  Open Report
                  <ExternalLink className="h-3.5 w-3.5" />
                </Link>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => void copyShareLink(s.id)}
                    title="Copy shareable URL"
                    className="rounded-lg border border-slate-200 p-1.5 text-slate-600 transition hover:bg-slate-100 hover:text-navy-900"
                  >
                    {copiedId === s.id ? (
                      <Check className="h-3.5 w-3.5 text-emerald-600" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleDelete(s.id, s.name)}
                    title="Delete scenario"
                    className="rounded-lg border border-slate-200 p-1.5 text-slate-500 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
