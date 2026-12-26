import { neon } from "@neondatabase/serverless";
import { desc, eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/neon-http";
import type { ComputeOptionSpec } from "../config/abes-cloud";
import type {
  DeploymentModel,
  EstimateResult,
  ServiceModel,
  StoredScenario,
} from "../types";
import { scenarios, type ScenarioRow } from "./schema";

/**
 * Custom error thrown when DATABASE_URL is missing in the runtime environment.
 * API routes map this to HTTP 503 with clear setup instructions.
 */
export class DatabaseNotConfiguredError extends Error {
  constructor() {
    super(
      "Database is not configured. Set the DATABASE_URL environment variable to your Neon PostgreSQL connection string."
    );
    this.name = "DatabaseNotConfiguredError";
  }
}

export function isDatabaseConfigured(): boolean {
  const url = process.env.DATABASE_URL;
  return Boolean(url && url.trim().length > 0);
}

/**
 * Create a Drizzle instance backed by Neon serverless HTTP driver.
 * Stateless and safe for Vercel serverless / edge cold starts.
 */
export function getDb() {
  const url = process.env.DATABASE_URL;
  if (!url || !url.trim()) {
    throw new DatabaseNotConfiguredError();
  }
  const sql = neon(url);
  return drizzle(sql, { schema: { scenarios } });
}

/**
 * Convert a raw PostgreSQL row into our typed API DTO
 */
export function mapRowToScenario(row: ScenarioRow): StoredScenario {
  return {
    id: row.id,
    name: row.name,
    users: row.users,
    trafficCurve: row.trafficCurve,
    storageGb: row.storageGb,
    dataTransferGb: row.dataTransferGb,
    requiresOsControl: row.requiresOsControl,
    mustStayOnCampus: row.mustStayOnCampus,
    sharedCommunity: row.sharedCommunity,
    readyToUseApp: row.readyToUseApp,
    serviceModel: row.serviceModel as ServiceModel,
    deploymentModel: row.deploymentModel as DeploymentModel,
    recommendedTierId: row.recommendedTierId as ComputeOptionSpec["id"],
    cheapestOptionLabel: row.cheapestOptionLabel,
    estimatedMonthlyCostINR: row.estimatedMonthlyCostINR,
    slaBreachCount: row.slaBreachCount,
    recommendation: row.recommendation,
    costBreakdown: row.costBreakdown,
    simulationResults: row.simulationResults,
    breakEven: row.breakEven ?? undefined,
    mixedPlan: row.mixedPlan ?? undefined,
    createdAt:
      row.createdAt instanceof Date
        ? row.createdAt.toISOString()
        : String(row.createdAt),
    updatedAt:
      row.updatedAt instanceof Date
        ? row.updatedAt.toISOString()
        : String(row.updatedAt),
  };
}

/** List all saved scenarios (most recently updated first) */
export async function listScenarios(): Promise<StoredScenario[]> {
  const db = getDb();
  const rows = await db
    .select()
    .from(scenarios)
    .orderBy(desc(scenarios.updatedAt));
  return rows.map(mapRowToScenario);
}

/** Fetch a single scenario by UUID */
export async function getScenarioById(
  id: string
): Promise<StoredScenario | null> {
  const db = getDb();
  const rows = await db
    .select()
    .from(scenarios)
    .where(eq(scenarios.id, id))
    .limit(1);
  if (rows.length === 0) return null;
  return mapRowToScenario(rows[0]);
}

/** Insert a new scenario using server-computed estimate results */
export async function insertScenario(
  estimate: EstimateResult
): Promise<StoredScenario> {
  const db = getDb();
  const { input, recommendation, costComparison, elasticity, breakEven, mixedPlan } =
    estimate;

  const [row] = await db
    .insert(scenarios)
    .values({
      name: input.name,
      users: input.users,
      trafficCurve: input.trafficCurve,
      storageGb: input.storageGb,
      dataTransferGb: input.dataTransferGb,
      requiresOsControl: input.requiresOsControl,
      mustStayOnCampus: input.mustStayOnCampus,
      sharedCommunity: Boolean(input.sharedCommunity),
      readyToUseApp: Boolean(input.readyToUseApp),
      serviceModel: recommendation.service.recommended,
      deploymentModel: recommendation.deployment.recommended,
      recommendedTierId: elasticity.option.id,
      cheapestOptionLabel: costComparison.cheapestSuitable?.label ?? "None",
      estimatedMonthlyCostINR:
        costComparison.cheapestSuitable?.totalMonthlyCostINR ?? 0,
      slaBreachCount: elasticity.slaBreachCount,
      recommendation,
      costBreakdown: costComparison,
      simulationResults: elasticity,
      breakEven,
      mixedPlan,
    })
    .returning();

  return mapRowToScenario(row);
}

/** Update an existing scenario with newly computed estimate results */
export async function updateScenarioById(
  id: string,
  estimate: EstimateResult
): Promise<StoredScenario | null> {
  const db = getDb();
  const { input, recommendation, costComparison, elasticity, breakEven, mixedPlan } =
    estimate;

  const [row] = await db
    .update(scenarios)
    .set({
      name: input.name,
      users: input.users,
      trafficCurve: input.trafficCurve,
      storageGb: input.storageGb,
      dataTransferGb: input.dataTransferGb,
      requiresOsControl: input.requiresOsControl,
      mustStayOnCampus: input.mustStayOnCampus,
      sharedCommunity: Boolean(input.sharedCommunity),
      readyToUseApp: Boolean(input.readyToUseApp),
      serviceModel: recommendation.service.recommended,
      deploymentModel: recommendation.deployment.recommended,
      recommendedTierId: elasticity.option.id,
      cheapestOptionLabel: costComparison.cheapestSuitable?.label ?? "None",
      estimatedMonthlyCostINR:
        costComparison.cheapestSuitable?.totalMonthlyCostINR ?? 0,
      slaBreachCount: elasticity.slaBreachCount,
      recommendation,
      costBreakdown: costComparison,
      simulationResults: elasticity,
      breakEven,
      mixedPlan,
      updatedAt: new Date(),
    })
    .where(eq(scenarios.id, id))
    .returning();

  if (!row) return null;
  return mapRowToScenario(row);
}

/** Delete a scenario by UUID */
export async function deleteScenarioById(id: string): Promise<boolean> {
  const db = getDb();
  const deleted = await db
    .delete(scenarios)
    .where(eq(scenarios.id, id))
    .returning({ id: scenarios.id });
  return deleted.length > 0;
}
