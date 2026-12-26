# CloudWise — Technical Architecture

## High-Level Architecture Diagram

```text
┌──────────────────────────────────────────────────────────┐
│                 USER (Browser / Mobile)                  │
│     Broad Network Access — Responsive HTTPS Client       │
└───────────────────────────┬──────────────────────────────┘
                            │ HTTPS / JSON
                            ▼
┌──────────────────────────────────────────────────────────┐
│       Next.js App Router Frontend (Vercel — PaaS)        │
│  • Landing, Dashboard, Analyze, How We Decide, Concepts  │
│  • Recharts visualizations & Client-side jsPDF Reports   │
└───────────────────────────┬──────────────────────────────┘
                            │ Internal REST calls
                            ▼
┌──────────────────────────────────────────────────────────┐
│     Next.js REST API Route Handlers (Serverless FaaS)    │
│  • GET /health & /api/health                             │
│  • POST /api/estimate (stateless)                        │
│  • CRUD /api/scenarios & /api/scenarios/compare          │
│  • Zod input validation & safe HTTP status mapping       │
└───────────────────────────┬──────────────────────────────┘
                            │ In-process module calls
                            ▼
┌──────────────────────────────────────────────────────────┐
│   Recommendation, Cost & Elasticity Engine (TypeScript)  │
│  • Single rate-card config: src/lib/config/abes-cloud.ts │
│  • Rule Engine (SVC-01..03, DEP-01..04)                  │
│  • 5-Way Cost Calculator + Break-Even + Mixed Optimizer  │
│  • 24h Elasticity Simulator (70% util, min 1, 1h delay)  │
└───────────────────────────┬──────────────────────────────┘
                            │ Parameterized SQL over HTTPS
                            ▼
┌──────────────────────────────────────────────────────────┐
│         Neon PostgreSQL Database (Managed DBaaS)         │
│  • Drizzle ORM + @neondatabase/serverless HTTP driver    │
│  • Persistent `scenarios` table with UUID primary keys   │
│  • Indexed on updated_at, service_model, deployment      │
└──────────────────────────────────────────────────────────┘
```

## Layer-by-Layer Cloud Service Justification

| Layer | Technology | Cloud Model | Why It Is Suitable |
|---|---|---|---|
| **Presentation & CDN** | Vercel Hobby + Next.js | PaaS / CDN | Zero server management, automatic HTTPS, global caching, instant GitHub deploys. |
| **API & Compute** | Next.js Route Handlers | Serverless PaaS | Stateless execution, automatic scale-out on spikes, zero cost at idle. |
| **Business Logic** | Pure TypeScript modules | In-process library | Decimal-safe math, 100% deterministic, fast unit testing with Vitest. |
| **Persistence** | Neon PostgreSQL | DBaaS (Free Tier) | Managed PostgreSQL with serverless HTTP driver, survives restarts and redeploys. |
| **PDF Reports** | jsPDF + AutoTable | Client-side | Generates real PDFs in the browser without heavy server memory or paid APIs. |

## Why the Architecture Is Stateless
1. **No In-Memory Storage:** Neither `/api/estimate` nor `/api/scenarios` stores user scenarios in global JS arrays or local files.
2. **Every Write Persists Externally:** All saved scenarios live in Neon PostgreSQL so server restarts, cold starts, or Vercel redeploys never lose data.
3. **Shareable by ID:** `/scenario/[id]` queries PostgreSQL directly by UUID, making links shareable across devices and users.
4. **Server-Side Recomputation:** `POST /api/scenarios` and `PUT /api/scenarios/[id]` always recompute recommendations, costs, and simulations on the server rather than trusting client-submitted totals.

## Scaling to 800 Simultaneous Users
- **Stateless API Tier:** Vercel auto-scales serverless invocations horizontally without session affinity.
- **Zero-DB Estimation Path:** Most traffic hits `/api/estimate` (pure CPU, sub-10ms execution), completely bypassing the database.
- **Primary Bottleneck:** Neon Free tier compute unit & simultaneous database writes during peak bursts.
- **Mitigation:** HTTP-based `@neondatabase/serverless` avoids TCP connection exhaustion; indexed summary columns speed up dashboard reads; read-heavy shared scenario pages can optionally leverage CDN caching headers.
