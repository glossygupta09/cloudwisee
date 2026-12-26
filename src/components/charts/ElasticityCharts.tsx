"use client";

import {
  Area,
  AreaChart,
  Bar,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  ReferenceDot,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { ElasticitySimulationResult } from "@/lib/types";

/** Live preview of the 24-hour curve inside the Workload Configurator form */
export function TrafficPreviewChart({ curve }: { curve: number[] }) {
  const data = curve.map((rps, hour) => ({
    hourLabel: `${String(hour).padStart(2, "0")}:00`,
    rps: Number.isFinite(rps) ? rps : 0,
  }));

  return (
    <div className="h-44 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
          <defs>
            <linearGradient id="cwTrafficGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#2563eb" stopOpacity={0.28} />
              <stop offset="95%" stopColor="#2563eb" stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
          <XAxis
            dataKey="hourLabel"
            tick={{ fontSize: 10, fill: "#64748b" }}
            interval={2}
            axisLine={{ stroke: "#cbd5e1" }}
            tickLine={false}
          />
          <YAxis
            tick={{ fontSize: 10, fill: "#64748b" }}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip
            formatter={(value: number) => [`${value} req/s`, "Traffic"]}
            contentStyle={{
              borderRadius: "10px",
              border: "1px solid #e2e8f0",
              fontSize: "12px",
            }}
          />
          <Area
            type="monotone"
            dataKey="rps"
            stroke="#1d4ed8"
            strokeWidth={2}
            fill="url(#cwTrafficGrad)"
            isAnimationActive={false}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

/** Chart 1: Hourly traffic vs available hard capacity & target capacity with SLA breach markers */
export function HourlyTrafficCapacityChart({
  simulation,
}: {
  simulation: ElasticitySimulationResult;
}) {
  const breachPoints = simulation.hourly.filter((h) => h.isSlaBreach);

  return (
    <div className="h-72 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart
          data={simulation.hourly}
          margin={{ top: 12, right: 16, left: -4, bottom: 4 }}
        >
          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
          <XAxis
            dataKey="hourLabel"
            tick={{ fontSize: 11, fill: "#475569" }}
            interval={1}
            axisLine={{ stroke: "#cbd5e1" }}
            tickLine={false}
          />
          <YAxis
            tick={{ fontSize: 11, fill: "#475569" }}
            axisLine={false}
            tickLine={false}
            unit=" rps"
            width={62}
          />
          <Tooltip
            contentStyle={{
              borderRadius: "12px",
              border: "1px solid #e2e8f0",
              boxShadow: "0 8px 24px -6px rgba(11, 25, 51, 0.14)",
              fontSize: "12px",
            }}
            formatter={(value: number, name: string) => [`${value} req/s`, name]}
          />
          <Legend wrapperStyle={{ fontSize: "12px", paddingTop: "8px" }} />
          <Bar
            dataKey="rps"
            name="Incoming Traffic"
            fill="#3b82f6"
            fillOpacity={0.82}
            radius={[4, 4, 0, 0]}
          />
          <Line
            type="stepAfter"
            dataKey="availableCapacityRps"
            name="Available Hard Capacity"
            stroke="#0b1933"
            strokeWidth={2.5}
            dot={false}
          />
          <Line
            type="stepAfter"
            dataKey="targetCapacityRps"
            name="70% Target Threshold"
            stroke="#7c3aed"
            strokeWidth={1.75}
            strokeDasharray="5 4"
            dot={false}
          />
          {breachPoints.map((pt) => (
            <ReferenceDot
              key={pt.hour}
              x={pt.hourLabel}
              y={pt.rps}
              r={5.5}
              fill="#e11d48"
              stroke="#ffffff"
              strokeWidth={1.5}
            />
          ))}
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}

/** Chart 2: Required instances vs Actual delayed auto-scaling vs Fixed peak provisioning */
export function InstanceScalingChart({
  simulation,
}: {
  simulation: ElasticitySimulationResult;
}) {
  return (
    <div className="h-72 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart
          data={simulation.hourly}
          margin={{ top: 12, right: 16, left: -12, bottom: 4 }}
        >
          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
          <XAxis
            dataKey="hourLabel"
            tick={{ fontSize: 11, fill: "#475569" }}
            interval={1}
            axisLine={{ stroke: "#cbd5e1" }}
            tickLine={false}
          />
          <YAxis
            allowDecimals={false}
            tick={{ fontSize: 11, fill: "#475569" }}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip
            contentStyle={{
              borderRadius: "12px",
              border: "1px solid #e2e8f0",
              boxShadow: "0 8px 24px -6px rgba(11, 25, 51, 0.14)",
              fontSize: "12px",
            }}
            formatter={(value: number, name: string) => [`${value} instance(s)`, name]}
          />
          <Legend wrapperStyle={{ fontSize: "12px", paddingTop: "8px" }} />
          <Line
            type="stepAfter"
            dataKey="fixedPeakInstances"
            name="Fixed Peak Provisioning"
            stroke="#94a3b8"
            strokeWidth={2}
            strokeDasharray="6 4"
            dot={false}
          />
          <Area
            type="stepAfter"
            dataKey="availableInstances"
            name="Actual Auto-Scaling (1h delay)"
            stroke="#1d4ed8"
            fill="#dbeafe"
            fillOpacity={0.65}
            strokeWidth={2.5}
          />
          <Line
            type="stepAfter"
            dataKey="requiredInstances"
            name="Ideal Required (70% target)"
            stroke="#4f46e5"
            strokeWidth={2}
            dot={{ r: 2.5 }}
          />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}
