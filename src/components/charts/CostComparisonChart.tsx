"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatCompactINR, formatINR } from "@/lib/engine/math";
import type { CostComparisonResult } from "@/lib/types";

export function CostComparisonChart({
  costComparison,
}: {
  costComparison: CostComparisonResult;
}) {
  const data = costComparison.options.map((o) => ({
    name: o.canSatisfy ? o.label : `${o.label} *`,
    Compute: o.computeCostINR,
    Storage: o.storageCostINR,
    Transfer: o.transferCostINR,
    total: o.totalMonthlyCostINR,
    canSatisfy: o.canSatisfy,
  }));

  return (
    <div className="h-80 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 10, right: 16, left: 6, bottom: 8 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
          <XAxis
            dataKey="name"
            tick={{ fontSize: 12, fill: "#334155" }}
            axisLine={{ stroke: "#cbd5e1" }}
            tickLine={false}
          />
          <YAxis
            tickFormatter={(v) => formatCompactINR(Number(v))}
            tick={{ fontSize: 12, fill: "#475569" }}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip
            formatter={(value: number, name: string) => [formatINR(value), name]}
            labelFormatter={(label: string) =>
              label.endsWith("*")
                ? `${label.replace(" *", "")} (Single server capacity insufficient)`
                : label
            }
            contentStyle={{
              borderRadius: "12px",
              border: "1px solid #e2e8f0",
              boxShadow: "0 8px 24px -6px rgba(11, 25, 51, 0.14)",
              fontSize: "12px",
            }}
          />
          <Legend wrapperStyle={{ fontSize: "12px", paddingTop: "8px" }} />
          <Bar dataKey="Compute" stackId="cost" fill="#1d4ed8" radius={[0, 0, 0, 0]} />
          <Bar dataKey="Storage" stackId="cost" fill="#4f46e5" radius={[0, 0, 0, 0]} />
          <Bar dataKey="Transfer" stackId="cost" fill="#7c3aed" radius={[6, 6, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
