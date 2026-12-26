"use client";

import {
  Activity,
  Calculator,
  RotateCcw,
  SlidersHorizontal,
} from "lucide-react";
import { WORKLOAD_PRESETS, type WorkloadPreset } from "@/lib/config/abes-cloud";
import type { WorkloadInput } from "@/lib/types";
import { cn } from "@/lib/utils";
import { TrafficPreviewChart } from "./charts/ElasticityCharts";
import { Badge, InfoTooltip } from "./UiPrimitives";

interface WorkloadFormProps {
  value: WorkloadInput;
  onChange: (next: WorkloadInput) => void;
  onSubmit: () => void;
  onReset: () => void;
  submitting?: boolean;
  submitLabel?: string;
  fieldErrors?: Record<string, string[] | undefined>;
  activePresetId?: string;
  onPresetSelect?: (preset: WorkloadPreset) => void;
}

export function WorkloadForm({
  value,
  onChange,
  onSubmit,
  onReset,
  submitting = false,
  submitLabel = "Analyze Workload",
  fieldErrors = {},
  activePresetId,
  onPresetSelect,
}: WorkloadFormProps) {
  const peakRps = Math.max(...value.trafficCurve, 0);
  const avgRps = Math.round(
    value.trafficCurve.reduce((sum, n) => sum + (Number.isFinite(n) ? n : 0), 0) / 24
  );

  function updateField<K extends keyof WorkloadInput>(key: K, fieldVal: WorkloadInput[K]) {
    onChange({ ...value, [key]: fieldVal });
  }

  function updateHourValue(hour: number, raw: string) {
    const parsed = raw === "" ? 0 : Math.max(0, Number(raw));
    const nextCurve = [...value.trafficCurve];
    nextCurve[hour] = Number.isFinite(parsed) ? parsed : 0;
    onChange({ ...value, trafficCurve: nextCurve });
  }

  function applyQuickPreset(preset: WorkloadPreset) {
    onChange({
      name: preset.name,
      users: preset.users,
      storageGb: preset.storageGb,
      dataTransferGb: preset.dataTransferGb,
      requiresOsControl: preset.requiresOsControl,
      mustStayOnCampus: preset.mustStayOnCampus,
      sharedCommunity: preset.sharedCommunity,
      readyToUseApp: preset.readyToUseApp,
      trafficCurve: [...preset.trafficCurve],
      simulationTierId: undefined,
    });
    onPresetSelect?.(preset);
  }

  function getErr(key: string): string | undefined {
    const list = fieldErrors[key];
    return list && list.length > 0 ? list[0] : undefined;
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit();
      }}
      className="space-y-6"
    >
      {/* Presets Strip */}
      <div className="cw-card p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="h-4 w-4 text-brand-600" />
            <h3 className="text-sm font-semibold text-navy-900">
              Quick Workload Templates
            </h3>
          </div>
          <span className="text-xs text-slate-500">
            Select a preset, then customize any field or hourly traffic value
          </span>
        </div>
        <div className="mt-3 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
          {WORKLOAD_PRESETS.map((preset) => {
            const isSelected = activePresetId === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => applyQuickPreset(preset)}
                className={cn(
                  "rounded-xl border px-3.5 py-3 text-left transition-all",
                  isSelected
                    ? "border-brand-500 bg-brand-50/70 ring-1 ring-brand-500/30"
                    : "border-slate-200 bg-slate-50/60 hover:border-brand-300 hover:bg-white"
                )}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-navy-900">
                    {preset.name}
                  </span>
                  {isSelected && <Badge variant="blue">Active</Badge>}
                </div>
                <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-slate-600">
                  {preset.description}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Config Grid */}
      <div className="cw-card p-5 sm:p-6">
        <h3 className="text-base font-semibold text-navy-900">
          1. Core Workload Requirements
        </h3>
        <p className="mt-0.5 text-xs text-slate-500">
          Used by the recommendation rules, ABES Cloud cost calculator, and elasticity simulator.
        </p>

        <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {/* Workload Name */}
          <div className="sm:col-span-2">
            <label htmlFor="cw-name" className="cw-label">
              Workload Name
              <InfoTooltip text="A descriptive name for your application (e.g., Campus ERP Portal or Flash-Sale API)." />
            </label>
            <input
              id="cw-name"
              type="text"
              value={value.name}
              onChange={(e) => updateField("name", e.target.value)}
              placeholder="e.g., ABES Student Portal"
              className="cw-input"
              required
              minLength={2}
              maxLength={100}
            />
            {getErr("name") && (
              <p className="mt-1 text-xs font-medium text-rose-600">{getErr("name")}</p>
            )}
          </div>

          {/* Number of Users */}
          <div>
            <label htmlFor="cw-users" className="cw-label">
              Number of Users
              <InfoTooltip text="Active users billed under SaaS (₹150/user/month) and evaluated by recommendation rules." />
            </label>
            <input
              id="cw-users"
              type="number"
              min={1}
              max={1000000}
              value={value.users}
              onChange={(e) => updateField("users", Number(e.target.value))}
              className="cw-input font-mono"
              required
            />
            {getErr("users") && (
              <p className="mt-1 text-xs font-medium text-rose-600">{getErr("users")}</p>
            )}
          </div>

          {/* Storage GB */}
          <div>
            <label htmlFor="cw-storage" className="cw-label">
              Storage Required (GB)
              <InfoTooltip text="Persistent disk/database/object storage charged at ₹2/GB/month on the ABES Cloud rate card." />
            </label>
            <input
              id="cw-storage"
              type="number"
              min={0}
              max={1000000}
              step="any"
              value={value.storageGb}
              onChange={(e) => updateField("storageGb", Number(e.target.value))}
              className="cw-input font-mono"
              required
            />
            {getErr("storageGb") && (
              <p className="mt-1 text-xs font-medium text-rose-600">{getErr("storageGb")}</p>
            )}
          </div>

          {/* Data Transfer Out */}
          <div>
            <label htmlFor="cw-transfer" className="cw-label">
              Data Transfer Out (GB/mo)
              <InfoTooltip text="Monthly outgoing network egress charged at ₹5/GB. High egress (>250 GB) with campus residency favors Hybrid Cloud." />
            </label>
            <input
              id="cw-transfer"
              type="number"
              min={0}
              max={1000000}
              step="any"
              value={value.dataTransferGb}
              onChange={(e) => updateField("dataTransferGb", Number(e.target.value))}
              className="cw-input font-mono"
              required
            />
            {getErr("dataTransferGb") && (
              <p className="mt-1 text-xs font-medium text-rose-600">
                {getErr("dataTransferGb")}
              </p>
            )}
          </div>

          {/* OS-Level Control Toggle */}
          <ToggleField
            label="Requires OS-level control?"
            tooltip="Root SSH access, custom kernel modules, or OS firewalls. Answering Yes favors IaaS (Rule SVC-01)."
            checked={value.requiresOsControl}
            onChange={(checked) => updateField("requiresOsControl", checked)}
          />

          {/* Campus-Only Data Toggle */}
          <ToggleField
            label="Must data remain on campus?"
            tooltip="Strict on-premise residency requirement. Answering Yes favors Private Cloud or Hybrid Cloud (Rules DEP-01 / DEP-02)."
            checked={value.mustStayOnCampus}
            onChange={(checked) => updateField("mustStayOnCampus", checked)}
          />

          {/* Optional Advanced Signals */}
          <ToggleField
            label="Shared by peer orgs?"
            tooltip="Optional signal: shared infrastructure across colleges or research institutions favors Community Cloud (Rule DEP-03)."
            checked={Boolean(value.sharedCommunity)}
            onChange={(checked) => updateField("sharedCommunity", checked)}
            optionalTag
          />

          <ToggleField
            label="Ready-to-use software?"
            tooltip="Optional signal: turnkey app requiring no custom code favors SaaS (Rule SVC-02)."
            checked={Boolean(value.readyToUseApp)}
            onChange={(checked) => updateField("readyToUseApp", checked)}
            optionalTag
          />
        </div>
      </div>

      {/* 24-Hour Traffic Curve Editor */}
      <div className="cw-card p-5 sm:p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="flex items-center gap-2 text-base font-semibold text-navy-900">
              <Activity className="h-4 w-4 text-brand-600" />
              2. 24-Hour Traffic Curve (requests/sec)
            </h3>
            <p className="mt-0.5 text-xs text-slate-500">
              Exactly 24 hourly values (00:00–23:00). Edit any hour manually to inspect elasticity &amp; SLA breaches.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Badge variant="navy">Peak: {peakRps} req/s</Badge>
            <Badge variant="blue">Avg: {avgRps} req/s</Badge>
          </div>
        </div>

        {/* Live Curve Preview */}
        <div className="mt-4 rounded-xl border border-slate-100 bg-slate-50/70 p-3">
          <TrafficPreviewChart curve={value.trafficCurve} />
        </div>

        {/* Editable 24-Hour Input Grid */}
        <div className="mt-4 grid grid-cols-3 gap-2 sm:grid-cols-6 lg:grid-cols-8">
          {value.trafficCurve.map((rps, hour) => (
            <div
              key={hour}
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-2 focus-within:border-brand-500 focus-within:ring-1 focus-within:ring-brand-500/30"
            >
              <label
                htmlFor={`hour-${hour}`}
                className="block text-[10px] font-semibold uppercase tracking-wide text-slate-500"
              >
                {String(hour).padStart(2, "0")}:00
              </label>
              <input
                id={`hour-${hour}`}
                type="number"
                min={0}
                max={100000}
                step="any"
                value={rps}
                onChange={(e) => updateHourValue(hour, e.target.value)}
                className="mt-0.5 w-full bg-transparent font-mono text-sm font-semibold text-navy-900 focus:outline-none"
                required
              />
            </div>
          ))}
        </div>
        {getErr("trafficCurve") && (
          <p className="mt-2 text-xs font-medium text-rose-600">
            {getErr("trafficCurve")}
          </p>
        )}
      </div>

      {/* Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onReset}
          className="cw-btn-secondary"
          disabled={submitting}
        >
          <RotateCcw className="h-4 w-4" />
          Reset to Default
        </button>

        <button
          type="submit"
          className="cw-btn-primary px-7 py-3 text-base"
          disabled={submitting}
        >
          <Calculator className="h-4 w-4" />
          {submitting ? "Calculating..." : submitLabel}
        </button>
      </div>
    </form>
  );
}

function ToggleField({
  label,
  tooltip,
  checked,
  onChange,
  optionalTag = false,
}: {
  label: string;
  tooltip: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  optionalTag?: boolean;
}) {
  return (
    <div>
      <span className="cw-label">
        <span>{label}</span>
        {optionalTag && (
          <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-500">
            Optional
          </span>
        )}
        <InfoTooltip text={tooltip} />
      </span>
      <div className="grid grid-cols-2 gap-1.5 rounded-xl border border-slate-200 bg-slate-50 p-1">
        <button
          type="button"
          onClick={() => onChange(true)}
          className={cn(
            "rounded-lg py-1.5 text-xs font-semibold transition-all",
            checked
              ? "bg-navy-900 text-white shadow-sm"
              : "text-slate-600 hover:text-navy-900"
          )}
        >
          Yes
        </button>
        <button
          type="button"
          onClick={() => onChange(false)}
          className={cn(
            "rounded-lg py-1.5 text-xs font-semibold transition-all",
            !checked
              ? "bg-white text-navy-900 shadow-sm ring-1 ring-slate-200"
              : "text-slate-600 hover:text-navy-900"
          )}
        >
          No
        </button>
      </div>
    </div>
  );
}
