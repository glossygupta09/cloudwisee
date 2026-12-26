import { z } from "zod";

export const computeTierIdSchema = z.enum([
  "iaas_small",
  "iaas_medium",
  "iaas_large",
  "paas",
]);

export const workloadInputSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Workload name must be at least 2 characters")
    .max(100, "Workload name must be 100 characters or fewer"),
  users: z.coerce
    .number({ invalid_type_error: "Number of users must be a valid number" })
    .int("Number of users must be a whole number")
    .min(1, "Number of users must be at least 1")
    .max(1_000_000, "Number of users must be 1,000,000 or fewer"),
  trafficCurve: z
    .array(
      z.coerce
        .number({ invalid_type_error: "Traffic value must be a number" })
        .min(0, "Traffic req/s cannot be negative")
        .max(100_000, "Traffic req/s must be 100,000 or fewer")
    )
    .length(24, "Traffic curve must contain exactly 24 hourly values (00:00–23:00)"),
  storageGb: z.coerce
    .number({ invalid_type_error: "Storage must be a valid number" })
    .min(0, "Storage cannot be negative")
    .max(1_000_000, "Storage must be 1,000,000 GB or fewer"),
  dataTransferGb: z.coerce
    .number({ invalid_type_error: "Data transfer must be a valid number" })
    .min(0, "Data transfer cannot be negative")
    .max(1_000_000, "Data transfer must be 1,000,000 GB or fewer"),
  requiresOsControl: z.boolean(),
  mustStayOnCampus: z.boolean(),
  sharedCommunity: z.boolean().optional().default(false),
  readyToUseApp: z.boolean().optional().default(false),
  simulationTierId: computeTierIdSchema.optional(),
});

export const compareScenariosSchema = z
  .object({
    idA: z.string().uuid("Scenario A ID must be a valid UUID"),
    idB: z.string().uuid("Scenario B ID must be a valid UUID"),
  })
  .refine((data) => data.idA !== data.idB, {
    message: "Please select two different scenarios to compare",
    path: ["idB"],
  });

export const uuidParamSchema = z.string().uuid("Invalid scenario ID format");
