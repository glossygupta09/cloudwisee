"use client";

import {
  ArrowLeft,
  Check,
  Copy,
  Download,
  GitCompare,
  Pencil,
  Trash2,
  X,
} from "lucide-react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { ResultsView } from "@/components/ResultsView";
import {
  Badge,
  DbSetupBanner,
  StatusBanner,
} from "@/components/UiPrimitives";
import { WorkloadForm } from "@/components/WorkloadForm";
import type { ComputeOptionSpec } from "@/lib/config/abes-cloud";
import { runCloudWiseEstimate } from "@/lib/engine/analyze";
import { exportEstimateToPdf } from "@/lib/pdf-export";
import type { EstimateResult, StoredScenario, WorkloadInput } from "@/lib/types";

export default function ScenarioDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const id = params?.id ?? "";

  const [scenario, setScenario] = useState<StoredScenario | null>(null);
  const [estimate, setEstimate] = useState<EstimateResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [dbMissing, setDbMissing] = useState(false);
  const [editing, setEditing] = useState(false);
  const [editForm, setEditForm] = useState<WorkloadInput | null>(null);
  const [saving, setSaving] = useState(false);
  const [copied, setCopied] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[] | undefined>>({});

  const loadScenario = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/scenarios/${id}`, { cache: "no-store" });
      const data = await res.json();
      if (res.status === 503 && data.databaseConfigured === false) {
        setDbMissing(true);
        setError(data.error);
        return;
      }
      if (!res.ok) {
        setError(data.error || "Scenario could not be found.");
        return;
      }
      const s = data.scenario as StoredScenario;
      setScenario(s);

      // Reconstruct live EstimateResult (so tier switcher & PDF export work seamlessly)
      const hydrated = runCloudWiseEstimate({
        name: s.name,
        users: s.users,
        trafficCurve: s.trafficCurve,
        storageGb: s.storageGb,
        dataTransferGb: s.dataTransferGb,
        requiresOsControl: s.requiresOsControl,
        mustStayOnCampus: s.mustStayOnCampus,
        sharedCommunity: s.sharedCommunity,
        readyToUseApp: s.readyToUseApp,
        simulationTierId: s.recommendedTierId,
      });
      setEstimate(hydrated);
      setEditForm({
        name: s.name,
        users: s.users,
        trafficCurve: [...s.trafficCurve],
        storageGb: s.storageGb,
        dataTransferGb: s.dataTransferGb,
        requiresOsControl: s.requiresOsControl,
        mustStayOnCampus: s.mustStayOnCampus,
        sharedCommunity: s.sharedCommunity,
        readyToUseApp: s.readyToUseApp,
        simulationTierId: s.recommendedTierId,
      });
    } catch {
      setError("Network error while loading scenario.");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    if (id) void loadScenario();
  }, [id, loadScenario]);

  async function handleUpdate() {
    if (!editForm) return;
    setSaving(true);
    setError(null);
    setFieldErrors({});
    try {
      const res = await fetch(`/api/scenarios/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editForm),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to update scenario.");
        if (data.details) setFieldErrors(data.details);
        return;
      }
      setEditing(false);
      await loadScenario();
    } catch {
      setError("Network error while updating scenario.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!scenario) return;
    if (!window.confirm(`Permanently delete "${scenario.name}"?`)) return;
    const res = await fetch(`/api/scenarios/${id}`, { method: "DELETE" });
    if (res.ok) {
      router.push("/scenarios");
    } else {
      const data = await res.json().catch(() => ({}));
      setError(data.error || "Could not delete scenario.");
    }
  }

  async function copyShareUrl() {
    await navigator.clipboard.writeText(window.location.href);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  function handleTierChange(tierId: ComputeOptionSpec["id"]) {
    if (estimate && estimate.elasticityByOption[tierId]) {
      setEstimate(runCloudWiseEstimate({ ...estimate.input, simulationTierId: tierId }));
    }
  }

  const shareUrl =
    typeof window !== "undefined" ? `${window.location.origin}/scenario/${id}` : undefined;

  if (loading) {
    return (
      <div className="cw-container py-16 text-center text-sm text-slate-500">
        Loading shared scenario...
      </div>
    );
  }

  if (dbMissing) {
    return (
      <div className="cw-container py-12 space-y-6">
        <DbSetupBanner />
        <Link href="/analyze" className="cw-btn-primary">
          Go to Workload Configurator
        </Link>
      </div>
    );
  }

  if (!scenario || !estimate) {
    return (
      <div className="cw-container py-12 space-y-5">
        <StatusBanner
          type="error"
          title="Scenario unavailable"
          message={error || "This scenario link is invalid or was deleted."}
        />
        <Link href="/scenarios" className="cw-btn-secondary">
          <ArrowLeft className="h-4 w-4" />
          Back to Saved Scenarios
        </Link>
      </div>
    );
  }

  return (
    <div className="cw-container py-10 sm:py-12 space-y-6">
      {/* Header Bar */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <Link
            href="/scenarios"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-brand-700"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            All Saved Scenarios
          </Link>
          <div className="mt-2 flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-bold tracking-tight text-navy-900 sm:text-3xl">
              {scenario.name}
            </h1>
            <Badge variant="indigo">{scenario.serviceModel}</Badge>
            <Badge variant="blue">{scenario.deploymentModel}</Badge>
          </div>
          <p className="mt-1 text-xs text-slate-500">
            ID: <code className="font-mono">{scenario.id}</code> • Created{" "}
            {new Date(scenario.createdAt).toLocaleString("en-IN")} • Updated{" "}
            {new Date(scenario.updatedAt).toLocaleString("en-IN")}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={() => void copyShareUrl()} className="cw-btn-secondary text-xs">
            {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
            {copied ? "Copied Link" : "Copy Share URL"}
          </button>
          <Link
            href={`/compare?a=${scenario.id}`}
            className="cw-btn-secondary text-xs"
          >
            <GitCompare className="h-3.5 w-3.5" />
            Compare
          </Link>
          <button
            type="button"
            onClick={() => exportEstimateToPdf(estimate, shareUrl)}
            className="cw-btn-secondary text-xs"
          >
            <Download className="h-3.5 w-3.5" />
            PDF
          </button>
          <button
            type="button"
            onClick={() => setEditing((v) => !v)}
            className="cw-btn-primary text-xs"
          >
            {editing ? <X className="h-3.5 w-3.5" /> : <Pencil className="h-3.5 w-3.5" />}
            {editing ? "Cancel Edit" : "Edit"}
          </button>
          <button
            type="button"
            onClick={() => void handleDelete()}
            className="inline-flex items-center justify-center rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-xs font-semibold text-rose-700 hover:bg-rose-100"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {error && <StatusBanner type="error" message={error} onClose={() => setError(null)} />}

      {editing && editForm ? (
        <div className="space-y-4">
          <WorkloadForm
            value={editForm}
            onChange={setEditForm}
            onSubmit={() => void handleUpdate()}
            onReset={() =>
              setEditForm({
                name: scenario.name,
                users: scenario.users,
                trafficCurve: [...scenario.trafficCurve],
                storageGb: scenario.storageGb,
                dataTransferGb: scenario.dataTransferGb,
                requiresOsControl: scenario.requiresOsControl,
                mustStayOnCampus: scenario.mustStayOnCampus,
                sharedCommunity: scenario.sharedCommunity,
                readyToUseApp: scenario.readyToUseApp,
                simulationTierId: scenario.recommendedTierId,
              })
            }
            submitting={saving}
            submitLabel="Save Updated Scenario"
            fieldErrors={fieldErrors}
          />
        </div>
      ) : (
        <ResultsView
          estimate={estimate}
          onTierChange={handleTierChange}
          shareUrl={shareUrl}
          showPdfButton={false}
        />
      )}
    </div>
  );
}
