"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatCompactINR, formatINR } from "@/lib/engine/math";
import type { MixedPlanResult } from "@/lib/types";

export function MixedPlanChart({ mixedPlan }: { mixedPlan: MixedPlanResult }) {
  const data = mixedPlan.candidates.map((c) => ({
    label: `${c.reservedInstances}R / ${c.maxOnDemandBurst}B`,
    reservedInstances: c.reservedInstances,
    Reserved: c.monthlyReservedCostINR,
    BurstOnDemand: c.monthlyOnDemandBurstCostINR,
    total: c.monthlyComputeCostINR,
    isOptimal: c.reservedInstances === mixedPlan.optimal.reservedInstances,
  }));

  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 10, right: 16, left: 6, bottom: 4 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
          <XAxis
            dataKey="label"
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
            formatter={(value: number, name: string) => [formatINR(value), name]}
            labelFormatter={(label) => `Mix: ${label} (Reserved / Max Burst)`}
            contentStyle={{
              borderRadius: "12px",
              border: "1px solid #e2e8f0",
              fontSize: "12px",
            }}
          />
          <Legend wrapperStyle={{ fontSize: "12px", paddingTop: "6px" }} />
          <Bar dataKey="Reserved" stackId="mix" name="Reserved Base (720h, -40%)">
            {data.map((entry, idx) => (
              <Cell
                key={`res-${idx}`}
                fill={entry.isOptimal ? "#059669" : "#1d4ed8"}
              />
            ))}
          </Bar>
          <Bar
            dataKey="BurstOnDemand"
            stackId="mix"
            name="On-Demand Burst Hours"
            radius={[6, 6, 0, 0]}
          >
            {data.map((entry, idx) => (
              <Cell
                key={`burst-${idx}`}
                fill={entry.isOptimal ? "#34d399" : "#818cf8"}
              />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
