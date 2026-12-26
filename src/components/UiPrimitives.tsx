"use client";

import {
  AlertTriangle,
  CheckCircle2,
  Database,
  HelpCircle,
  Info,
  X,
} from "lucide-react";
import Link from "next/link";
import { useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";

/** Pill badge with semantic color variants */
export function Badge({
  children,
  variant = "blue",
  className,
}: {
  children: ReactNode;
  variant?: "blue" | "navy" | "indigo" | "violet" | "emerald" | "amber" | "rose" | "slate";
  className?: string;
}) {
  const styles: Record<string, string> = {
    blue: "bg-brand-50 text-brand-700 border-brand-200/80",
    navy: "bg-navy-900 text-white border-navy-800",
    indigo: "bg-indigo-50 text-indigo-700 border-indigo-200/80",
    violet: "bg-violet-50 text-violet-700 border-violet-200/80",
    emerald: "bg-emerald-50 text-emerald-700 border-emerald-200/80",
    amber: "bg-amber-50 text-amber-800 border-amber-200/80",
    rose: "bg-rose-50 text-rose-700 border-rose-200/80",
    slate: "bg-slate-100 text-slate-700 border-slate-200",
  };
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold tracking-tight",
        styles[variant],
        className
      )}
    >
      {children}
    </span>
  );
}

/** Accessible hover/click tooltip for form inputs and metrics */
export function InfoTooltip({ text }: { text: string }) {
  const [open, setOpen] = useState(false);
  return (
    <span
      className="relative inline-flex items-center"
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
    >
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label={text}
        className="text-slate-400 transition-colors hover:text-brand-600 focus:outline-none"
      >
        <HelpCircle className="h-3.5 w-3.5" />
      </button>
      {open && (
        <span
          role="tooltip"
          className="absolute bottom-full left-1/2 z-40 mb-2 w-60 -translate-x-1/2 rounded-xl border border-slate-700 bg-navy-900 px-3 py-2 text-xs font-normal leading-relaxed text-slate-100 shadow-lg"
        >
          {text}
        </span>
      )}
    </span>
  );
}

/** Crisp KPI metric tile */
export function MetricTile({
  label,
  value,
  sublabel,
  icon,
  tone = "default",
}: {
  label: string;
  value: string;
  sublabel?: string;
  icon?: ReactNode;
  tone?: "default" | "brand" | "emerald" | "amber" | "rose";
}) {
  const iconTone: Record<string, string> = {
    default: "bg-slate-100 text-slate-700",
    brand: "bg-brand-50 text-brand-700",
    emerald: "bg-emerald-50 text-emerald-700",
    amber: "bg-amber-50 text-amber-700",
    rose: "bg-rose-50 text-rose-700",
  };
  return (
    <div className="cw-card p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            {label}
          </p>
          <p className="mt-1.5 truncate text-2xl font-bold tracking-tight text-navy-900">
            {value}
          </p>
          {sublabel && (
            <p className="mt-1 text-xs text-slate-500">{sublabel}</p>
          )}
        </div>
        {icon && (
          <div
            className={cn(
              "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl",
              iconTone[tone]
            )}
          >
            {icon}
          </div>
        )}
      </div>
    </div>
  );
}

/** Consistent section header */
export function SectionHeading({
  eyebrow,
  title,
  description,
  action,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div>
        {eyebrow && (
          <p className="text-xs font-semibold uppercase tracking-widest text-brand-600">
            {eyebrow}
          </p>
        )}
        <h2 className="mt-1 text-2xl font-bold tracking-tight text-navy-900 sm:text-3xl">
          {title}
        </h2>
        {description && (
          <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-slate-600">
            {description}
          </p>
        )}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

/** Inline dismissible notification banner */
export function StatusBanner({
  type,
  title,
  message,
  onClose,
}: {
  type: "success" | "error" | "warning" | "info";
  title?: string;
  message: string;
  onClose?: () => void;
}) {
  const styles = {
    success: "border-emerald-200 bg-emerald-50 text-emerald-900",
    error: "border-rose-200 bg-rose-50 text-rose-900",
    warning: "border-amber-200 bg-amber-50 text-amber-900",
    info: "border-brand-200 bg-brand-50 text-navy-900",
  };
  const Icon =
    type === "success"
      ? CheckCircle2
      : type === "error" || type === "warning"
        ? AlertTriangle
        : Info;

  return (
    <div
      className={cn(
        "flex items-start gap-3 rounded-xl border px-4 py-3 text-sm animate-fade-in",
        styles[type]
      )}
    >
      <Icon className="mt-0.5 h-4 w-4 shrink-0" />
      <div className="flex-1">
        {title && <p className="font-semibold">{title}</p>}
        <p className={title ? "mt-0.5 opacity-90" : ""}>{message}</p>
      </div>
      {onClose && (
        <button
          type="button"
          onClick={onClose}
          aria-label="Dismiss notification"
          className="rounded-lg p-1 opacity-70 transition-opacity hover:opacity-100"
        >
          <X className="h-4 w-4" />
        </button>
      )}
    </div>
  );
}

/** Helpful banner when Neon DATABASE_URL has not been configured yet */
export function DbSetupBanner() {
  return (
    <div className="rounded-2xl border border-amber-200 bg-amber-50/90 p-5 text-sm text-amber-950">
      <div className="flex items-start gap-3">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
          <Database className="h-4 w-4" />
        </div>
        <div className="space-y-1">
          <p className="font-semibold">
            Neon PostgreSQL is not connected in this environment yet
          </p>
          <p className="leading-relaxed text-amber-900/90">
            All recommendation, cost calculation, and elasticity features work live via{" "}
            <code className="rounded bg-amber-100 px-1.5 py-0.5 font-mono text-xs">
              POST /api/estimate
            </code>
            . To enable persistent saved scenarios, shareable URLs, and side-by-side
            comparison, add your free Neon connection string as{" "}
            <code className="rounded bg-amber-100 px-1.5 py-0.5 font-mono text-xs">
              DATABASE_URL
            </code>{" "}
            in <code className="rounded bg-amber-100 px-1.5 py-0.5 font-mono text-xs">.env.local</code>{" "}
            (see <code className="rounded bg-amber-100 px-1.5 py-0.5 font-mono text-xs">DATABASE_SCHEMA.sql</code>).
          </p>
        </div>
      </div>
    </div>
  );
}

/** Empty state card */
export function EmptyState({
  icon,
  title,
  description,
  actionLabel,
  actionHref,
}: {
  icon: ReactNode;
  title: string;
  description: string;
  actionLabel?: string;
  actionHref?: string;
}) {
  return (
    <div className="cw-card flex flex-col items-center justify-center px-6 py-14 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-50 text-brand-600">
        {icon}
      </div>
      <h3 className="mt-4 text-lg font-semibold text-navy-900">{title}</h3>
      <p className="mt-1.5 max-w-md text-sm leading-relaxed text-slate-600">
        {description}
      </p>
      {actionLabel && actionHref && (
        <Link href={actionHref} className="cw-btn-primary mt-6">
          {actionLabel}
        </Link>
      )}
    </div>
  );
}
