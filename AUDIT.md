# CloudWise audit

## Scope and evidence

Reviewed all files under `src/`, the project documentation, SQL schema and package scripts. The official ABES Problem Statement 2 and official Units 1–3 syllabus were not included. Public search did not locate an authoritative copy. The matrix therefore uses the requirements described in the repository. Exact agreement with the official brief remains unverified.

## Requirement matrix

| Requirement | Status | Evidence and remaining work |
|---|---|---|
| Workload input and presets | Completed in code | `src/components/WorkloadForm.tsx`, `src/app/analyze/page.tsx`, `src/lib/validation.ts` provide four presets, editable 24-hour traffic, user count, storage, transfer and constraints. Server checks length and ranges. |
| Service model advice | Completed in code | `src/lib/engine/recommendation.ts` returns IaaS for OS control, SaaS for ready-made software or a small predictable workload, and PaaS otherwise. Reasons and alternatives are displayed in `src/components/ResultsView.tsx`. Thresholds are project heuristics. |
| Deployment model advice | Partial verification | Public, Private, Hybrid and Community branches exist in `src/lib/engine/recommendation.ts`. Campus residency takes priority. Hybrid requires no OS-control request and a traffic or transfer trigger. Rule descriptions were corrected to match execution. Confirm these heuristics against the official brief. |
| ABES rate card | Partial verification | `src/lib/config/abes-cloud.ts` centralizes the values below. They match the repository documentation. No official source was available for independent verification. |
| Five-way monthly costs | Completed under documented assumptions | `src/lib/engine/cost-calculator.ts` computes fixed-peak on-demand and reserved IaaS, PaaS, SaaS and single-server on-premise costs with storage and transfer. Reserved uses 720 hours at 60% of on-demand. On-premise above 400 req/s is marked insufficient and excluded from cheapest suitable. |
| Traffic statistics | Corrected | The minimum previously included an extra zero in every calculation. It now uses the actual minimum for nonempty curves. Regression test added. |
| 24-hour auto-scaling | Corrected, assumption documented | `src/lib/engine/elasticity.ts` computes required instances at 70%, minimum one, and hard-capacity SLA breaches. Hour 0 starts warm. Scale-up takes one hour and scale-down is now immediate. The earlier implementation delayed scale-down too. Confirm initial-hour and scale-down conventions with the brief. |
| Monthly elasticity costs | Completed under documented assumptions | Hourly available instance costs are summed and multiplied by 30. Fixed comparison uses the peak target-sized instance count for 24 hours. Savings compare compute only. |
| Neon persistence and CRUD | Partial verification | `src/lib/db/index.ts`, `src/lib/db/schema.ts`, `DATABASE_SCHEMA.sql` implement Neon HTTP, insert, list, read, update and delete. Route tests use a mocked repository. No DATABASE_URL was available, so live PostgreSQL operations remain untested. |
| Save consistency | Corrected | `src/app/analyze/page.tsx` now disables saving after input edits until recalculation and saves the displayed estimate. Tier changes recalculate the complete report. `src/app/scenario/[id]/page.tsx` also refreshes the summary on tier changes. |
| REST API | Completed in code, partially tested | `src/app/api/estimate/route.ts`, `src/app/api/scenarios/route.ts`, `src/app/api/scenarios/[id]/route.ts` and `src/app/api/scenarios/compare/route.ts` implement validation and status responses. Mocked CRUD and invalid-input tests pass. Live database responses remain unverified. |
| GET /health | Partial environment setup | `src/app/health/route.ts`, `src/app/api/health/route.ts`, `src/lib/system-info.ts` return HTTP 200 and problem 2. Local smoke test returned roll_no=UNSET and commit=unavailable. Configure the actual roll number and deployment commit metadata before submission. |
| Scenario comparison | Completed in code, live data untested | `src/app/compare/page.tsx` and compare route show cost, traffic and SLA deltas. Fixed duplicate-name chart keys and stale responses when selections change. Needs two real saved scenarios for full verification. |
| Navigation and responsive layout | Partial verification | `src/components/Navbar.tsx` has desktop links and a mobile drawer. Pages use responsive Tailwind grids and horizontally scrollable tables. Production HTTP smoke tests returned 200 for all seven static pages. Browser preview could not connect to localhost, so visual breakpoints, click interactions and chart rendering remain unverified. |
| PDF export | Implemented, unverified | `src/lib/pdf-export.ts` generates client-side reports with tables and vector charts. Download and page layout need a browser check. |
| Break-even and mixed plans | Bonus implemented | `src/lib/engine/cost-calculator.ts` computes 60-month cumulative costs and enumerates reserved base counts with on-demand bursts. Unit tests cover basic behavior. Mixed plans use ideal target-sized demand, independent of delayed scaling. |

## Rate card checked against repository documentation

| Item | Configured value |
|---|---|
| IaaS Small | INR 4/hour, 100 req/s |
| IaaS Medium | INR 8/hour, 200 req/s |
| IaaS Large | INR 16/hour, 400 req/s |
| Reserved IaaS | 40% discount, 720 billed hours |
| PaaS | INR 6/hour, 150 req/s |
| SaaS | INR 150/user/month, unlimited traffic |
| On-premise | INR 240,000 over 36 months, INR 3,000/month upkeep, 400 req/s |
| Storage and transfer | INR 2/GB/month and INR 5/GB outgoing |
| Simulation | 30 days/month, 24 hourly points, 70% target, minimum one instance, one-hour scale-up delay |

Example for 200 req/s on one Medium VM, 100 GB storage and 50 GB transfer. On-demand is 8 × 720 + 100 × 2 + 50 × 5 = INR 6,210/month. Reserved is 8 × 0.6 × 720 + 200 + 250 = INR 3,906/month. On-premise compute and upkeep are 240,000 / 36 + 3,000 = INR 9,666.67/month before storage and transfer.

The calculator chooses the smallest single IaaS tier covering the peak, or multiple Large VMs above 400 req/s. The tier matrix shows other sizes. These are sizing assumptions, and the cheapest of the five displayed options is not a global optimization across all possible VM combinations.

## Units 1–3

| Concept | Practical evidence | Limit |
|---|---|---|
| Unit 1, on-demand self-service | Interactive estimate endpoint and workload form | Estimates simulated resources. No real VM provisioning. |
| Unit 1, broad network access | Responsive web routes and shareable scenario links | Deployment and mobile visual behavior remain unverified. |
| Unit 1, resource pooling | Shared-capacity sizing model | No multi-tenant scheduler is implemented. |
| Unit 1, rapid elasticity and scalability | Hourly simulation, tier matrix, charts and SLA log | Simulated scaling only. |
| Unit 1, measured service | Itemized compute, storage, transfer and instance-hour costs | Uses fictional rates and input usage. |
| Unit 1, virtualization | VM tier sizing and comparison | No hypervisor or VM creation. |
| Unit 2, IaaS/PaaS/SaaS | Recommendation rules and monthly pricing | Models are compared using fictional prices. |
| Unit 2, economics | Reserved discount, on-premise amortization, break-even and mixed plans | Fixed-price assumptions and repeated daily curve. |
| Unit 3, deployment models | Four rule outcomes with explanations and constraints | Recommendations describe architectures. The app does not deploy those architectures for users. |

Concept text and links live in `src/lib/cloud-concepts.ts` and `src/app/concepts/page.tsx`. The actual syllabus is needed to verify exhaustive coverage.

## Verification

- Before changes, 24 tests passed, as did type checking, lint and the production build.
- After changes, 29 tests passed, as did type checking, lint and the production build.
- `node scripts/smoke.mjs` started the production build and verified all static page responses, both health routes and a successful estimate with five options and 24 hours.
- Scenario route tests use a mocked repository. They do not prove connectivity to Neon.
- Browser preview could not reach the local server. Visual responsiveness, interactive navigation and PDF downloads remain unverified.

## Remaining priorities

1. Obtain the official problem statement and syllabus to confirm mandatory requirements, rates and simulation conventions.
2. Configure `DATABASE_URL` and the schema, then exercise create, read, update, compare and delete using disposable test scenarios. Relevant files are `src/lib/db/index.ts`, `src/lib/db/schema.ts` and the scenario routes.
3. Set `ROLL_NO` and deployment commit metadata, then verify `/health` on the deployed application. Relevant file is `src/lib/system-info.ts`.
4. Verify mobile and desktop navigation, the analysis form, charts and PDF export in a browser. Relevant files are `src/components/Navbar.tsx`, `src/components/WorkloadForm.tsx`, `src/components/ResultsView.tsx`, `src/components/charts/` and `src/lib/pdf-export.ts`.
5. Review bonus features after the mandatory items are verified.
