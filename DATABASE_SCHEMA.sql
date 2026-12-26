-- ============================================================================
-- CloudWise — Neon PostgreSQL Database Schema
-- ABES Cloud Computing Hackathon 2026 | Problem Statement 2
-- ============================================================================
-- Run this script in the Neon SQL Editor (or use `npm run db:push` with Drizzle).

CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS scenarios (
  id                          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name                        VARCHAR(100) NOT NULL,
  users                       INTEGER NOT NULL CHECK (users >= 1 AND users <= 1000000),
  traffic_curve               JSONB NOT NULL,
  storage_gb                  DOUBLE PRECISION NOT NULL CHECK (storage_gb >= 0),
  data_transfer_gb            DOUBLE PRECISION NOT NULL CHECK (data_transfer_gb >= 0),
  requires_os_control         BOOLEAN NOT NULL DEFAULT FALSE,
  must_stay_on_campus         BOOLEAN NOT NULL DEFAULT FALSE,
  shared_community            BOOLEAN NOT NULL DEFAULT FALSE,
  ready_to_use_app            BOOLEAN NOT NULL DEFAULT FALSE,

  -- Denormalized summary fields for fast dashboard queries
  service_model               VARCHAR(20) NOT NULL CHECK (service_model IN ('IaaS', 'PaaS', 'SaaS')),
  deployment_model            VARCHAR(40) NOT NULL CHECK (deployment_model IN ('Public Cloud', 'Private Cloud', 'Hybrid Cloud', 'Community Cloud')),
  recommended_tier_id         VARCHAR(30) NOT NULL,
  cheapest_option_label       VARCHAR(60) NOT NULL,
  estimated_monthly_cost_inr  DOUBLE PRECISION NOT NULL CHECK (estimated_monthly_cost_inr >= 0),
  sla_breach_count            INTEGER NOT NULL DEFAULT 0 CHECK (sla_breach_count >= 0),

  -- Full computed snapshots
  recommendation              JSONB NOT NULL,
  cost_breakdown              JSONB NOT NULL,
  simulation_results          JSONB NOT NULL,
  break_even                  JSONB,
  mixed_plan                  JSONB,

  created_at                  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at                  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_scenarios_updated_at
  ON scenarios (updated_at DESC);

CREATE INDEX IF NOT EXISTS idx_scenarios_service_model
  ON scenarios (service_model);

CREATE INDEX IF NOT EXISTS idx_scenarios_deployment_model
  ON scenarios (deployment_model);

-- Example verification query:
-- SELECT id, name, service_model, deployment_model, estimated_monthly_cost_inr, created_at
-- FROM scenarios ORDER BY updated_at DESC LIMIT 10;
