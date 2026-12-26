# CloudWise — Intelligent Cloud Service Model & Cost Advisor

## 1. Project Overview
CloudWise recommends cloud models, estimates monthly costs, and simulates 24-hour elastic scaling accurately.

*(13 words — built for ABES Engineering College Cloud Computing Hackathon 2026, Problem Statement 2.)*

---

## 2. System Parameters

### ABES Cloud Rate Card (Central Config: `src/lib/config/abes-cloud.ts`)
| Option | Price | Capacity |
|---|---:|---:|
| IaaS VM Small | ₹4/hour | 100 req/s |
| IaaS VM Medium | ₹8/hour | 200 req/s |
| IaaS VM Large | ₹16/hour | 400 req/s |
| Reserved IaaS | 40% discount | Billed for all 720 hours |
| PaaS App Instance | ₹6/hour | 150 req/s |
| SaaS Subscription | ₹150/user/month | Unlimited |
| On-Premise Server | ₹2,40,000 over 36 months + ₹3,000/month upkeep | 400 req/s |
| Storage | ₹2/GB/month | — |
| Data Transfer Out | ₹5/GB | — |

### Elasticity Simulation Parameters
- **Billing Period:** 30 days (720 hours)
- **Target Utilisation:** 70% (`0.70`)
- **Minimum Instances:** 1
- **Scale-Up Delay:** 1 hour (instances requested at hour `t` become available at hour `t + 1`)
- **Formula:** `required[h] = max(1, CEILING(rps[h] / (capacity × 0.70)))`
- **SLA Breach Condition:** `rps[h] > available[h] × hardCapacity`

---

## 3. Technical Architecture

```text
User (Browser — Desktop / Tablet / Mobile)
  ↓
Next.js App Router Frontend on Vercel (PaaS / Edge CDN)
  ↓
Next.js REST API Route Handlers (Serverless Functions)
  ↓
Recommendation, Cost & Elasticity Engine (TypeScript, Stateless)
  ↓
Neon PostgreSQL Database (Managed Serverless DBaaS)
```

See [ARCHITECTURE.md](./ARCHITECTURE.md) for detailed layer breakdown, cloud service models, and stateless design rationale.

---

## 4. Proof of Zero Cost

CloudWise uses **only** approved free-tier services — no credit card, paid API, or personal AWS/GCP/DigitalOcean accounts required:

| Component | Service | Plan | Cost |
|---|---|---|---|
| Frontend & REST API | Vercel | Hobby (Free) | ₹0 |
| Database | Neon PostgreSQL | Free Tier | ₹0 |
| Source Control | GitHub | Public Repository | ₹0 |
| Charts & Icons | Recharts / Lucide React | Open Source (MIT) | ₹0 |
| PDF Generation | jsPDF + jsPDF-AutoTable | Client-side Open Source | ₹0 |
| Advisory Narrative | Deterministic Rule Engine | Built-in TypeScript | ₹0 |

*All displayed cloud costs are simulated using the fictional ABES Cloud rate card. No real cloud resources are purchased.*

---

## 5. Scaling to 800 Simultaneous Users

- **Stateless Application Layer:** Next.js Route Handlers hold zero in-memory session state, enabling Vercel to spin up parallel serverless function instances automatically under load.
- **First Likely Bottleneck:** Database connection concurrency and JSONB read/write latency on Neon Free PostgreSQL during simultaneous scenario saves/reads.
- **How Elasticity & Serverless Help:**
  1. Static assets and pages are cached at Vercel's global CDN edge (Broad Network Access).
  2. `POST /api/estimate` executes pure CPU calculations with zero database round-trips, scaling effortlessly to 800+ concurrent users.
  3. Neon's HTTP serverless driver (`@neondatabase/serverless`) avoids classic TCP connection-pool exhaustion during serverless burst scaling.
  4. Indexes on `updated_at`, `service_model`, and `deployment_model` keep dashboard queries fast.

---

## 6. Setup and API

### Local Setup
```bash
# 1. Install dependencies
npm install

# 2. Configure environment variables
cp .env.example .env.local
# Fill in DATABASE_URL (from Neon) and ROLL_NO

# 3. Create database table (run DATABASE_SCHEMA.sql in Neon SQL Editor, OR:)
npm run db:push

# 4. Run automated tests
npm test

# 5. Start development server
npm run dev
```

### REST API Endpoints
| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/health` | Returns `roll_no`, `problem: 2`, real `commit` hash, and DB config status |
| `GET` | `/api/health` | Same JSON health payload under `/api` |
| `POST` | `/api/estimate` | Stateless recommendation, 5-way cost, elasticity, break-even & mixed plan |
| `GET` | `/api/scenarios` | List all saved scenarios from Neon PostgreSQL |
| `POST` | `/api/scenarios` | Validate, recompute server-side, and save a new scenario |
| `GET` | `/api/scenarios/[id]` | Retrieve a single saved scenario by UUID |
| `PUT` | `/api/scenarios/[id]` | Validate, recompute, and update a saved scenario |
| `DELETE` | `/api/scenarios/[id]` | Delete a saved scenario by UUID |
| `POST` | `/api/scenarios/compare` | Compare any two saved scenarios (`{ idA, idB }`) |

---

## 7. Important Links

*(Replace placeholders with your real links before final submission — never fabricate URLs.)*

- **Live Deployed URL (Vercel):** `<ADD_YOUR_VERCEL_URL>`
- **Health Endpoint:** `<ADD_YOUR_VERCEL_URL>/health`
- **GitHub Repository:** `<ADD_YOUR_GITHUB_REPO_URL>`
- **Demo Video:** `<ADD_YOUR_DEMO_VIDEO_URL>`

---

## 8. Declaration of Individual Work & AI Tools Used

- **Individual Work:** This project was architected, reviewed, tested, and submitted individually for the ABES Cloud Computing Hackathon 2026 (Problem Statement 2).
- **AI Assistance Declaration:** An AI coding assistant (Google Antigravity / Gemini) was used to help scaffold TypeScript modules, Tailwind UI components, Recharts visualizations, documentation drafts, and Vitest unit tests. All business rules, ABES Cloud rate card values, elasticity formulas, API contracts, and deployment configurations were inspected, verified via automated tests, and prepared for viva explanation by the student.
