import {
  boolean,
  doublePrecision,
  integer,
  jsonb,
  pgTable,
  timestamp,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";
import type {
  BreakEvenResult,
  CostComparisonResult,
  ElasticitySimulationResult,
  MixedPlanResult,
  RecommendationResult,
} from "../types";

/**
 * CloudWise Scenarios Table (Neon PostgreSQL)
 * Stores complete workload inputs and server-computed analysis snapshots
 * so shareable URLs (/scenario/[id]) and comparisons survive restarts.
 */
export const scenarios = pgTable("scenarios", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: varchar("name", { length: 100 }).notNull(),
  users: integer("users").notNull(),
  trafficCurve: jsonb("traffic_curve").$type<number[]>().notNull(),
  storageGb: doublePrecision("storage_gb").notNull(),
  dataTransferGb: doublePrecision("data_transfer_gb").notNull(),
  requiresOsControl: boolean("requires_os_control").notNull().default(false),
  mustStayOnCampus: boolean("must_stay_on_campus").notNull().default(false),
  sharedCommunity: boolean("shared_community").notNull().default(false),
  readyToUseApp: boolean("ready_to_use_app").notNull().default(false),

  // Denormalized summary columns for fast dashboard queries & sorting
  serviceModel: varchar("service_model", { length: 20 }).notNull(),
  deploymentModel: varchar("deployment_model", { length: 40 }).notNull(),
  recommendedTierId: varchar("recommended_tier_id", { length: 30 }).notNull(),
  cheapestOptionLabel: varchar("cheapest_option_label", { length: 60 }).notNull(),
  estimatedMonthlyCostINR: doublePrecision("estimated_monthly_cost_inr").notNull(),
  slaBreachCount: integer("sla_breach_count").notNull().default(0),

  // Full structured JSON outputs computed server-side
  recommendation: jsonb("recommendation").$type<RecommendationResult>().notNull(),
  costBreakdown: jsonb("cost_breakdown").$type<CostComparisonResult>().notNull(),
  simulationResults: jsonb("simulation_results")
    .$type<ElasticitySimulationResult>()
    .notNull(),
  breakEven: jsonb("break_even").$type<BreakEvenResult>(),
  mixedPlan: jsonb("mixed_plan").$type<MixedPlanResult>(),

  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});

export type ScenarioRow = typeof scenarios.$inferSelect;
export type NewScenarioRow = typeof scenarios.$inferInsert;
