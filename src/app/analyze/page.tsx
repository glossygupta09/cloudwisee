"use client";

import { Check, Copy, ExternalLink, Save } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ResultsView } from "@/components/ResultsView";
import { SectionHeading, StatusBanner } from "@/components/UiPrimitives";
import { WorkloadForm } from "@/components/WorkloadForm";
import {
  DEFAULT_PRESET,
  type ComputeOptionSpec,
} from "@/lib/config/abes-cloud";
import type { EstimateResult, WorkloadInput } from "@/lib/types";

function buildDefaultInput(): WorkloadInput {
  return {
    name: DEFAULT_PRESET.name,
    users: DEFAULT_PRESET.users,
    storageGb: DEFAULT_PRESET.storageGb,
    dataTransferGb: DEFAULT_PRESET.dataTransferGb,
    requiresOsControl: DEFAULT_PRESET.requiresOsControl,
    mustStayOnCampus: DEFAULT_PRESET.mustStayOnCampus,
    sharedCommunity: DEFAULT_PRESET.sharedCommunity,
    readyToUseApp: DEFAULT_PRESET.readyToUseApp,
    trafficCurve: [...DEFAULT_PRESET.trafficCurve],
  };
}

// Compare workload fields independently of the selected simulation tier.
function workloadKey(input: WorkloadInput): string {
  return JSON.stringify([
    input.name.trim(), input.users, input.trafficCurve, input.storageGb,
    input.dataTransferGb, input.requiresOsControl, input.mustStayOnCampus,
    Boolean(input.sharedCommunity), Boolean(input.readyToUseApp),
  ]);
}

export default function AnalyzePage() {
  const [form, setForm] = useState<WorkloadInput>(buildDefaultInput);
  const [activePresetId, setActivePresetId] = useState<string>(DEFAULT_PRESET.id);
  const [estimate, setEstimate] = useState<EstimateResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[] | undefined>>({});
  const [savedSharePath, setSavedSharePath] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const requestId = useRef(0);
  const hasUncalculatedChanges = Boolean(
    estimate && workloadKey(form) !== workloadKey(estimate.input)
  );

  async function runEstimate(payload: WorkloadInput) {
    const currentRequest = ++requestId.current;
    setLoading(true);
    setError(null);
    setFieldErrors({});
    try {
      const res = await fetch("/api/estimate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (currentRequest !== requestId.current) return;
      if (!res.ok) {
        setError(data.error || "Unable to compute estimate.");
        if (data.details) setFieldErrors(data.details);
        return;
      }
      setEstimate(data as EstimateResult);
      setSavedSharePath(null);
    } catch {
      if (currentRequest === requestId.current) {
        setError("Network error while calling /api/estimate. Please try again.");
      }
    } finally {
      if (currentRequest === requestId.current) setLoading(false);
    }
  }

  // Run initial calculation once on mount so user immediately sees live output
  useEffect(() => {
    void runEstimate(buildDefaultInput());
  }, []);

  async function handleSaveScenario() {
    if (!estimate || hasUncalculatedChanges || loading) return;
    setSaving(true);
    setError(null);
    try {
      const res = await fetch("/api/scenarios", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(estimate.input),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(
          data.error ||
            "Could not save scenario. Make sure DATABASE_URL is configured."
        );
        return;
      }
      setSavedSharePath(data.shareUrl as string);
    } catch {
      setError("Network error while saving scenario.");
    } finally {
      setSaving(false);
    }
  }

  function handleTierChange(tierId: ComputeOptionSpec["id"]) {
    setForm((prev) => ({ ...prev, simulationTierId: tierId }));
    if (estimate) {
      void runEstimate({ ...estimate.input, simulationTierId: tierId });
    }
  }

  function handleReset() {
    const resetVal = buildDefaultInput();
    setForm(resetVal);
    setActivePresetId(DEFAULT_PRESET.id);
    setFieldErrors({});
    setSavedSharePath(null);
    void runEstimate(resetVal);
  }

  async function copyShareUrl() {
    if (!savedSharePath) return;
    const fullUrl = `${window.location.origin}${savedSharePath}`;
    await navigator.clipboard.writeText(fullUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  const shareUrlAbsolute =
    savedSharePath && typeof window !== "undefined"
      ? `${window.location.origin}${savedSharePath}`
      : undefined;

  return (
    <div className="cw-container py-10 sm:py-12 space-y-8">
      <SectionHeading
        eyebrow="Interactive Cloud Advisor"
        title="Configure & Analyze Workload"
        description="Enter your traffic curve, user count, storage, transfer, and compliance constraints to receive transparent recommendations, exact ABES Cloud costs, and 24-hour elasticity simulations."
      />

      {error && (
        <StatusBanner
          type="error"
          title="Action could not be completed"
          message={error}
          onClose={() => setError(null)}
        />
      )}

      {savedSharePath && (
        <div className="flex flex-col gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-950 sm:flex-row sm:items-center sm:justify-between animate-fade-in">
          <div>
            <p className="font-semibold">Scenario saved to Neon PostgreSQL!</p>
            <p className="mt-0.5 font-mono text-xs text-emerald-800">
              {shareUrlAbsolute ?? savedSharePath}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={copyShareUrl}
              className="cw-btn-secondary py-2 text-xs"
            >
              {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
              {copied ? "Copied!" : "Copy Share URL"}
            </button>
            <Link href={savedSharePath} className="cw-btn-primary py-2 text-xs">
              Open Scenario
              <ExternalLink className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      )}

      <WorkloadForm
        value={form}
        onChange={(next) => {
          setForm(next);
          setActivePresetId("");
          setSavedSharePath(null);
        }}
        onPresetSelect={(preset) => {
          setActivePresetId(preset.id);
          const nextPayload: WorkloadInput = {
            name: preset.name,
            users: preset.users,
            storageGb: preset.storageGb,
            dataTransferGb: preset.dataTransferGb,
            requiresOsControl: preset.requiresOsControl,
            mustStayOnCampus: preset.mustStayOnCampus,
            sharedCommunity: preset.sharedCommunity,
            readyToUseApp: preset.readyToUseApp,
            trafficCurve: [...preset.trafficCurve],
          };
          void runEstimate(nextPayload);
        }}
        onSubmit={() => void runEstimate(form)}
        onReset={handleReset}
        submitting={loading}
        submitLabel="Recalculate Analysis"
        fieldErrors={fieldErrors}
        activePresetId={activePresetId}
      />

      {estimate && (
        <div className="space-y-4 pt-4 border-t border-slate-200">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-2xl font-bold tracking-tight text-navy-900">
                Analysis Results: {estimate.input.name}
              </h2>
              <p className="text-xs text-slate-500">
                Calculated live via POST /api/estimate at{" "}
                {new Date(estimate.computedAt).toLocaleTimeString("en-IN")}
              </p>
            </div>
            <button
              type="button"
              onClick={() => void handleSaveScenario()}
              disabled={saving || loading || hasUncalculatedChanges}
              className="cw-btn-dark"
            >
              <Save className="h-4 w-4" />
              {saving ? "Saving to Neon..." : "Save & Get Shareable URL"}
            </button>
          </div>

          {hasUncalculatedChanges && (
            <StatusBanner
              type="info"
              message="Inputs have changed. Recalculate the analysis before saving this scenario."
            />
          )}

          <ResultsView
            estimate={estimate}
            onTierChange={handleTierChange}
            shareUrl={shareUrlAbsolute}
          />
        </div>
      )}
    </div>
  );
}
