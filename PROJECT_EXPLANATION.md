# CloudWise — Beginner-Friendly Project Explanation

This document walks through how the codebase is organized so you can explain every folder and file during your demo or viva.

## Folder Structure

```text
src/
├── app/                          # Next.js App Router pages & REST API endpoints
│   ├── page.tsx                  # Landing page ("Make Smarter Cloud Decisions.")
│   ├── dashboard/page.tsx        # Real DB-backed KPIs, cost chart, recent scenarios
│   ├── analyze/page.tsx          # Interactive workload configurator + live results
│   ├── how-we-decide/page.tsx    # Transparent rule documentation & rate card
│   ├── concepts/page.tsx         # Unit 1, 2 & 3 syllabus concepts linked to features
│   ├── scenarios/page.tsx        # Saved scenarios directory (search, share, delete)
│   ├── scenario/[id]/page.tsx    # Shareable permalink with edit/delete/PDF/compare
│   ├── compare/page.tsx          # Side-by-side comparison of any 2 saved scenarios
│   ├── health/route.ts           # GET /health (hackathon health check)
│   └── api/
│       ├── health/route.ts       # GET /api/health
│       ├── estimate/route.ts     # POST /api/estimate (stateless calculation engine)
│       └── scenarios/
│           ├── route.ts          # GET list & POST create
│           ├── [id]/route.ts     # GET one, PUT update, DELETE
│           └── compare/route.ts  # POST compare two UUIDs
├── components/
│   ├── Navbar.tsx                # Sticky responsive top navigation
│   ├── Footer.tsx                # Zero-cost stack footer
│   ├── UiPrimitives.tsx          # Reusable cards, badges, tooltips, banners
│   ├── WorkloadForm.tsx          # Presets, core fields, toggles, 24-hour editor
│   ├── ResultsView.tsx           # Full reusable analysis report view
│   └── charts/                   # Recharts components (cost, elasticity, break-even, mixed)
├── lib/
│   ├── config/abes-cloud.ts      # Single source of truth: rate card, config, presets
│   ├── engine/
│   │   ├── math.ts               # Decimal-safe rounding, ceiling, INR formatting
│   │   ├── recommendation.ts     # Rule-based Service & Deployment advisor
│   │   ├── cost-calculator.ts    # 5-way costs, VM matrix, break-even, mixed plan
│   │   ├── elasticity.ts         # 24-hour delayed auto-scaling & SLA simulator
│   │   └── analyze.ts            # Main pipeline combining all engines + summary
│   ├── db/
│   │   ├── schema.ts             # Drizzle ORM PostgreSQL schema
│   │   └── index.ts              # Neon serverless client & CRUD repository
│   ├── validation.ts             # Zod schemas shared by API validation
│   ├── system-info.ts            # Real ROLL_NO + Git commit hash resolver
│   ├── cloud-concepts.ts         # Units 1, 2 & 3 syllabus content
│   ├── pdf-export.ts             # Client-side vector PDF report builder
│   └── types.ts                  # Shared TypeScript interfaces
└── __tests__/
    └── cloudwise.test.ts         # Automated Vitest unit & route handler tests
```

## End-to-End Request Flow
1. User edits inputs or picks a preset on `/analyze`.
2. Clicking **Recalculate** sends JSON to `POST /api/estimate`.
3. `workloadInputSchema` validates every field on the server (including exact 24 hourly values).
4. `runCloudWiseEstimate()` computes recommendations, 5-way costs, elasticity simulation, break-even curves, and mixed reserved/on-demand optimization.
5. `ResultsView` renders charts, KPI cards, breakdown tables, and assumptions.
6. Clicking **Save & Get Shareable URL** sends the inputs to `POST /api/scenarios`, which recomputes everything server-side and saves to Neon PostgreSQL with a UUID.
7. Visiting `/scenario/[id]` loads the persisted row from PostgreSQL on any device.
