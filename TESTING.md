# CloudWise — Testing & Quality Assurance

## Automated Test Suite
Location: `src/__tests__/cloudwise.test.ts`
Runner: **Vitest** (`npm test`)

### Coverage Matrix

| Category | Test Case | Expected Behavior |
|---|---|---|
| **Math Precision** | `safeCeilDiv` at exact 70% boundaries | `140 / (200 * 0.7) === 1`, `210 / (100 * 0.7) === 3` |
| **Cost Calculator** | Small / Medium / Large IaaS selection | Picks smallest VM covering peak (`₹4`, `₹8`, `₹16`/hr × 720h) |
| **Cost Calculator** | Reserved IaaS discount | Exact 40% discount billed strictly for 720 hours |
| **Cost Calculator** | SaaS pricing | `users × ₹150/mo` + storage + transfer |
| **Cost Calculator** | On-Premise amortization | `₹2,40,000 / 36 + ₹3,000 = ₹9,666.67/mo` |
| **Cost Calculator** | Insufficient single-server capacity | Flags On-Premise `canSatisfy: false` above 400 req/s & scales IaaS horizontally |
| **Recommendation** | OS control required | Returns `IaaS` (`SVC-01`) |
| **Recommendation** | Ready-to-use software | Returns `SaaS` (`SVC-02`) |
| **Recommendation** | Custom moderate workload | Returns `PaaS` (`SVC-03`) |
| **Recommendation** | Public / Private / Hybrid / Community | Matches `DEP-04`, `DEP-01`, `DEP-02`, `DEP-03` |
| **Elasticity** | Minimum 1 instance at 0 req/s | All 24 hours maintain ≥ 1 instance |
| **Elasticity** | 1-hour scale-up delay & SLA breach | Sudden spike breaches at hour `t` and resolves at hour `t + 1` |
| **Elasticity** | PaaS instance capacity (150 req/s) | Exact ceiling & monthly compute cost calculation |
| **Bonus** | Break-even 60-month curves | Produces 60 monthly cumulative points with accurate upfront CAPEX |
| **Bonus** | Mixed Reserved + On-Demand plan | Always ≤ pure on-demand and ≤ pure reserved compute cost |
| **Validation** | Traffic curve length ≠ 24 | Rejected with Zod validation error |
| **Validation** | Same ID compared to itself | Rejected with Zod refinement error |
| **API** | `GET /health` & `GET /api/health` | HTTP 200 with `problem: 2`, `roll_no`, and `commit` |
| **API** | `POST /api/estimate` valid & invalid | HTTP 200 with full structure / HTTP 400 on invalid payload |

## Manual Verification Checklist (After Setting `DATABASE_URL`)
1. Run `DATABASE_SCHEMA.sql` in Neon SQL Editor (or `npm run db:push`).
2. Save a scenario on `/analyze` and verify HTTP 201 + shareable `/scenario/[id]` URL.
3. Open `/scenario/[id]` in an incognito window to verify public retrieval.
4. Edit the scenario and verify `PUT /api/scenarios/[id]` recomputes values and updates `updated_at`.
5. Save a second scenario and compare both on `/compare` via `POST /api/scenarios/compare`.
6. Delete a test scenario and confirm removal from Neon PostgreSQL.
7. Export a PDF report and confirm charts, tables, and assumptions render cleanly.
