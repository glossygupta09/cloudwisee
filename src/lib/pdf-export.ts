"use client";

import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import type { EstimateResult, StoredScenario } from "./types";
import { formatINR } from "./engine/math";

interface PdfReportPayload {
  title: string;
  users: number;
  storageGb: number;
  dataTransferGb: number;
  requiresOsControl: boolean;
  mustStayOnCampus: boolean;
  sharedCommunity?: boolean;
  readyToUseApp?: boolean;
  recommendation: EstimateResult["recommendation"];
  costComparison: EstimateResult["costComparison"];
  elasticity: EstimateResult["elasticity"];
  breakEven?: EstimateResult["breakEven"];
  mixedPlan?: EstimateResult["mixedPlan"];
  smartSummary?: string;
  scenarioUrl?: string;
}

/** Draw a clean vector bar chart directly in the PDF document (no screenshot hacks needed) */
function drawCostBarChart(
  doc: jsPDF,
  costComparison: EstimateResult["costComparison"],
  startY: number
): number {
  const options = costComparison.options;
  const maxVal = Math.max(...options.map((o) => o.totalMonthlyCostINR), 1);
  const chartX = 14;
  const chartWidth = 182;
  const barHeight = 6;
  const gap = 3;

  doc.setFontSize(10);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(15, 36, 72);
  doc.text("Monthly Cost Visual Comparison (INR)", chartX, startY);

  let y = startY + 6;
  options.forEach((opt) => {
    const labelW = 36;
    const valueW = 34;
    const maxBarW = chartWidth - labelW - valueW - 4;
    const width = Math.max(2, (opt.totalMonthlyCostINR / maxVal) * maxBarW);

    doc.setFontSize(8);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(51, 65, 85);
    doc.text(opt.label, chartX, y + 4.3);

    // Track background
    doc.setFillColor(241, 245, 249);
    doc.roundedRect(chartX + labelW, y, maxBarW, barHeight, 1.5, 1.5, "F");

    // Bar fill
    if (!opt.canSatisfy) {
      doc.setFillColor(225, 29, 72); // rose for insufficient capacity
    } else if (costComparison.cheapestSuitable?.id === opt.id) {
      doc.setFillColor(16, 185, 129); // emerald for cheapest suitable
    } else {
      doc.setFillColor(37, 99, 235); // royal blue
    }
    doc.roundedRect(chartX + labelW, y, width, barHeight, 1.5, 1.5, "F");

    doc.setFont("helvetica", "bold");
    doc.setTextColor(15, 23, 42);
    const valLabel = opt.canSatisfy
      ? formatINR(opt.totalMonthlyCostINR)
      : "Insufficient";
    doc.text(valLabel, chartX + labelW + maxBarW + 3, y + 4.3);

    y += barHeight + gap;
  });

  return y + 4;
}

/** Draw a clean 24-hour traffic & available instances mini-chart in the PDF */
function drawTrafficSparkChart(
  doc: jsPDF,
  elasticity: EstimateResult["elasticity"],
  startY: number
): number {
  const x0 = 14;
  const w = 182;
  const h = 34;

  doc.setFontSize(10);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(15, 36, 72);
  doc.text(
    `24-Hour Traffic vs Capacity (${elasticity.option.label} — SLA Breach Hours Highlighted)`,
    x0,
    startY
  );

  const boxY = startY + 4;
  doc.setDrawColor(226, 232, 240);
  doc.setFillColor(248, 250, 252);
  doc.roundedRect(x0, boxY, w, h, 2, 2, "FD");

  const maxRps = Math.max(
    ...elasticity.hourly.map((p) => Math.max(p.rps, p.availableCapacityRps)),
    1
  );
  const slotW = (w - 8) / 24;

  elasticity.hourly.forEach((pt, idx) => {
    const bx = x0 + 4 + idx * slotW;
    const barW = slotW - 1.5;
    const demandH = Math.max(1, (pt.rps / maxRps) * (h - 10));
    const capY = boxY + h - 6 - (pt.availableCapacityRps / maxRps) * (h - 10);

    // Demand bar
    if (pt.isSlaBreach) {
      doc.setFillColor(225, 29, 72);
    } else if (pt.isAboveTarget) {
      doc.setFillColor(245, 158, 11);
    } else {
      doc.setFillColor(59, 130, 246);
    }
    doc.rect(bx, boxY + h - 6 - demandH, barW, demandH, "F");

    // Available capacity line marker
    doc.setDrawColor(15, 36, 72);
    doc.setLineWidth(0.45);
    doc.line(bx, capY, bx + barW, capY);

    if (idx % 3 === 0) {
      doc.setFontSize(6.5);
      doc.setTextColor(100, 116, 139);
      doc.text(`${String(idx).padStart(2, "0")}`, bx, boxY + h - 1.8);
    }
  });

  return boxY + h + 6;
}

/** Generate and trigger download of a crisp, multi-section CloudWise PDF report */
export function downloadCloudWisePdf(payload: PdfReportPayload) {
  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  const nowStr = new Date().toLocaleString("en-IN");

  // Header Banner
  doc.setFillColor(11, 25, 51);
  doc.rect(0, 0, 210, 30, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(18);
  doc.text("CloudWise — Workload Advisory Report", 14, 14);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9.5);
  doc.setTextColor(191, 219, 254);
  doc.text(
    `ABES Cloud Computing Hackathon 2026 | Generated: ${nowStr}`,
    14,
    22
  );

  let y = 38;

  // Workload Title & URL
  doc.setTextColor(15, 36, 72);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(13);
  doc.text(`Workload: ${payload.title}`, 14, y);
  y += 6;

  if (payload.scenarioUrl) {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8.5);
    doc.setTextColor(37, 99, 235);
    doc.text(`Shareable URL: ${payload.scenarioUrl}`, 14, y);
    y += 5;
  }

  // Executive Summary
  if (payload.smartSummary) {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8.5);
    doc.setTextColor(51, 65, 85);
    const summaryLines = doc.splitTextToSize(payload.smartSummary, 182);
    doc.text(summaryLines, 14, y + 2);
    y += summaryLines.length * 4 + 4;
  }

  // Section 1: Inputs & Recommendations side-by-side table
  autoTable(doc, {
    startY: y,
    head: [["Workload Parameter", "Value", "Recommendation", "Selected Outcome"]],
    body: [
      [
        "Active Users",
        payload.users.toLocaleString("en-IN"),
        "Service Model",
        `${payload.recommendation.service.recommended} (${payload.recommendation.service.ruleId})`,
      ],
      [
        "Peak / Avg Traffic",
        `${payload.costComparison.peakRps} / ${payload.costComparison.averageRps} req/s`,
        "Deployment Model",
        `${payload.recommendation.deployment.recommended} (${payload.recommendation.deployment.ruleId})`,
      ],
      [
        "Storage Required",
        `${payload.storageGb} GB`,
        "Cheapest Suitable",
        payload.costComparison.cheapestSuitable
          ? `${payload.costComparison.cheapestSuitable.label} (${formatINR(payload.costComparison.cheapestSuitable.totalMonthlyCostINR)})`
          : "N/A",
      ],
      [
        "Data Transfer Out",
        `${payload.dataTransferGb} GB / month`,
        "Elasticity Savings",
        `${formatINR(payload.elasticity.monthlyMoneySavedINR)}/mo (${payload.elasticity.savingsPct}%)`,
      ],
      [
        "OS Control / Campus Only",
        `${payload.requiresOsControl ? "Yes" : "No"} / ${payload.mustStayOnCampus ? "Yes" : "No"}`,
        "SLA Breach Hours",
        `${payload.elasticity.slaBreachCount} hour(s)`,
      ],
    ],
    theme: "grid",
    headStyles: { fillColor: [29, 78, 216], fontSize: 8.5 },
    bodyStyles: { fontSize: 8 },
    margin: { left: 14, right: 14 },
  });

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  y = ((doc as any).lastAutoTable?.finalY ?? y + 40) + 8;

  // Section 2: Cost Visual Bar Chart
  y = drawCostBarChart(doc, payload.costComparison, y);

  // Section 3: Five-Way Cost Breakdown Table
  autoTable(doc, {
    startY: y,
    head: [
      [
        "Option",
        "Sizing",
        "Compute",
        "Storage",
        "Transfer",
        "Total / Mo",
        "Status",
      ],
    ],
    body: payload.costComparison.options.map((o) => [
      o.label,
      o.instanceLabel,
      formatINR(o.computeCostINR),
      formatINR(o.storageCostINR),
      formatINR(o.transferCostINR),
      formatINR(o.totalMonthlyCostINR),
      !o.canSatisfy
        ? "Insufficient"
        : payload.costComparison.cheapestSuitable?.id === o.id
          ? "Best Value"
          : "Suitable",
    ]),
    theme: "striped",
    headStyles: { fillColor: [11, 25, 51], fontSize: 8 },
    bodyStyles: { fontSize: 7.8 },
    margin: { left: 14, right: 14 },
  });

  // Page 2: Elasticity Simulation, Bonus Analyses & Assumptions
  doc.addPage();
  doc.setFillColor(11, 25, 51);
  doc.rect(0, 0, 210, 14, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.text(`CloudWise Report — ${payload.title} (Elasticity & Optimization)`, 14, 9.5);

  let y2 = 24;
  y2 = drawTrafficSparkChart(doc, payload.elasticity, y2);

  // Elasticity Summary Stats Table
  autoTable(doc, {
    startY: y2,
    head: [["Elasticity Metric", "Value", "Metric", "Value"]],
    body: [
      [
        "Compute Option",
        `${payload.elasticity.option.label} (${payload.elasticity.option.capacityRps} req/s)`,
        "Target Utilization",
        `${payload.elasticity.targetUtilizationPct}% (min ${payload.elasticity.minInstances} inst.)`,
      ],
      [
        "Scale-Up Delay",
        `${payload.elasticity.scaleUpDelayHours} hour`,
        "SLA Breach Hours",
        payload.elasticity.slaBreachCount > 0
          ? payload.elasticity.slaBreachHours.map((h) => `${String(h).padStart(2, "0")}:00`).join(", ")
          : "None (0 hours)",
      ],
      [
        "Fixed Peak Provisioning",
        `${payload.elasticity.fixedPeakInstances} inst. (${formatINR(payload.elasticity.monthlyFixedComputeCostINR)}/mo)`,
        "Elastic Provisioning",
        `${formatINR(payload.elasticity.monthlyElasticComputeCostINR)}/mo`,
      ],
      [
        "Fixed Over-Provisioning",
        `${payload.elasticity.fixedOverProvisioningPct}%`,
        "Monthly Money Saved",
        `${formatINR(payload.elasticity.monthlyMoneySavedINR)} (${payload.elasticity.savingsPct}%)`,
      ],
    ],
    theme: "grid",
    headStyles: { fillColor: [79, 70, 229], fontSize: 8 },
    bodyStyles: { fontSize: 7.8 },
    margin: { left: 14, right: 14 },
  });

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  y2 = ((doc as any).lastAutoTable?.finalY ?? y2 + 34) + 7;

  // Compact 24-hour simulation table
  autoTable(doc, {
    startY: y2,
    head: [["Hour", "Req/s", "Req. Inst.", "Avail. Inst.", "Cap. Req/s", "Util %", "Status"]],
    body: payload.elasticity.hourly.map((pt) => [
      pt.hourLabel,
      String(pt.rps),
      String(pt.requiredInstances),
      String(pt.availableInstances),
      String(pt.availableCapacityRps),
      `${pt.utilizationPct}%`,
      pt.isSlaBreach ? "BREACH" : pt.isAboveTarget ? ">70% Target" : "Healthy",
    ]),
    theme: "striped",
    headStyles: { fillColor: [30, 58, 138], fontSize: 7.2 },
    bodyStyles: { fontSize: 6.8, cellPadding: 1.5 },
    margin: { left: 14, right: 14 },
    didParseCell(data) {
      if (data.section === "body" && data.column.index === 6) {
        if (data.cell.raw === "BREACH") {
          data.cell.styles.textColor = [190, 18, 60];
          data.cell.styles.fontStyle = "bold";
        } else if (data.cell.raw === ">70% Target") {
          data.cell.styles.textColor = [180, 83, 9];
        } else {
          data.cell.styles.textColor = [4, 120, 87];
        }
      }
    },
  });

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  y2 = ((doc as any).lastAutoTable?.finalY ?? y2 + 80) + 7;

  // Bonus summaries if available
  if (payload.mixedPlan || payload.breakEven) {
    doc.setFontSize(10);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(15, 36, 72);
    doc.text("Optimization & Break-Even Highlights", 14, y2);
    y2 += 5;
    doc.setFontSize(8);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(51, 65, 85);

    if (payload.mixedPlan) {
      const lines = doc.splitTextToSize(
        `Mixed Plan: ${payload.mixedPlan.recommendationText}`,
        182
      );
      doc.text(lines, 14, y2);
      y2 += lines.length * 3.8 + 2;
    }

    if (payload.breakEven) {
      const b = payload.breakEven.breakEvenMonths;
      const beLine = `Break-Even (Month on-prem beats cloud): vs On-Demand IaaS: ${b.vsIaasOnDemand ?? ">60"} mo | vs Reserved IaaS: ${b.vsIaasReserved ?? ">60"} mo | vs PaaS: ${b.vsPaas ?? ">60"} mo | vs SaaS: ${b.vsSaas ?? ">60"} mo.`;
      const lines = doc.splitTextToSize(beLine, 182);
      doc.text(lines, 14, y2);
      y2 += lines.length * 3.8 + 3;
    }
  }

  // Assumptions Footer
  doc.setFontSize(9);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(15, 36, 72);
  doc.text("Pricing & Simulation Assumptions", 14, y2);
  y2 += 4.5;
  doc.setFontSize(7.4);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(71, 85, 105);
  payload.costComparison.assumptions.slice(0, 6).forEach((assumption) => {
    const lines = doc.splitTextToSize(`• ${assumption}`, 182);
    if (y2 < 285) {
      doc.text(lines, 14, y2);
      y2 += lines.length * 3.4 + 0.8;
    }
  });

  const safeFileName = payload.title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
  doc.save(`cloudwise-report-${safeFileName || "scenario"}.pdf`);
}

export function exportEstimateToPdf(estimate: EstimateResult, scenarioUrl?: string) {
  downloadCloudWisePdf({
    title: estimate.input.name,
    users: estimate.input.users,
    storageGb: estimate.input.storageGb,
    dataTransferGb: estimate.input.dataTransferGb,
    requiresOsControl: estimate.input.requiresOsControl,
    mustStayOnCampus: estimate.input.mustStayOnCampus,
    sharedCommunity: estimate.input.sharedCommunity,
    readyToUseApp: estimate.input.readyToUseApp,
    recommendation: estimate.recommendation,
    costComparison: estimate.costComparison,
    elasticity: estimate.elasticity,
    breakEven: estimate.breakEven,
    mixedPlan: estimate.mixedPlan,
    smartSummary: estimate.smartSummary,
    scenarioUrl,
  });
}

export function exportScenarioToPdf(scenario: StoredScenario, origin: string) {
  downloadCloudWisePdf({
    title: scenario.name,
    users: scenario.users,
    storageGb: scenario.storageGb,
    dataTransferGb: scenario.dataTransferGb,
    requiresOsControl: scenario.requiresOsControl,
    mustStayOnCampus: scenario.mustStayOnCampus,
    sharedCommunity: scenario.sharedCommunity,
    readyToUseApp: scenario.readyToUseApp,
    recommendation: scenario.recommendation,
    costComparison: scenario.costBreakdown,
    elasticity: scenario.simulationResults,
    breakEven: scenario.breakEven,
    mixedPlan: scenario.mixedPlan,
    scenarioUrl: `${origin}/scenario/${scenario.id}`,
  });
}
