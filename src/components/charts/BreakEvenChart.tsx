"use client";

import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatCompactINR, formatINR } from "@/lib/engine/math";
import type { BreakEvenResult } from "@/lib/types";

export function BreakEvenChart({ breakEven }: { breakEven: BreakEvenResult }) {
  // Sample clean points (every 2 months + month 1) so the chart stays crisp and legible
  const sampled = breakEven.points.filter(
    (p) => p.month === 1 || p.month % 2 === 0
  );

  return (
    <div className="h-72 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={sampled} margin={{ top: 10, right: 16, left: 6, bottom: 4 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
          <XAxis
            dataKey="month"
            tickFormatter={(m) => `M${m}`}
            tick={{ fontSize: 11, fill: "#475569" }}
            axisLine={{ stroke: "#cbd5e1" }}
            tickLine={false}
          />
          <YAxis
            tickFormatter={(v) => formatCompactINR(Number(v))}
            tick={{ fontSize: 11, fill: "#475569" }}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip
            labelFormatter={(m) => `Month ${m}`}
            formatter={(value: number, name: string) => [formatINR(value), name]}
            contentStyle={{
              borderRadius: "12px",
              border: "1px solid #e2e8f0",
              boxShadow: "0 8px 24px -6px rgba(11, 25, 51, 0.14)",
              fontSize: "12px",
            }}
          />
          <Legend wrapperStyle={{ fontSize: "12px", paddingTop: "8px" }} />
          <Line
            type="monotone"
            dataKey="onPremiseCumulativeINR"
            name="On-Premise (CAPEX + Upkeep)"
            stroke="#0b1933"
            strokeWidth={2.5}
            dot={false}
          />
          <Line
            type="monotone"
            dataKey="iaasOnDemandCumulativeINR"
            name="On-Demand IaaS"
            stroke="#2563eb"
            strokeWidth={2}
            dot={false}
          />
          <Line
            type="monotone"
            dataKey="iaasReservedCumulativeINR"
            name="Reserved IaaS"
            stroke="#10b981"
            strokeWidth={2}
            dot={false}
          />
          <Line
            type="monotone"
            dataKey="paasCumulativeINR"
            name="PaaS"
            stroke="#4f46e5"
            strokeWidth={2}
            strokeDasharray="5 3"
            dot={false}
          />
          <Line
            type="monotone"
            dataKey="saasCumulativeINR"
            name="SaaS"
            stroke="#f59e0b"
            strokeWidth={2}
            strokeDasharray="3 3"
            dot={false}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
