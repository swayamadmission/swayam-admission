# Swayam Admission — Course Catalog Test & Verification Report

**Date:** 2026-12-12  
**Test Environment:** Local Node v24.16.0, NestJS Jest Runner, Vite Production Builder, Neon PostgreSQL Database

---

## 1. Automated Backend Unit & Governance Tests (`npx jest src/courses/`)

| Suite | Tests | Result | Verified Behaviors |
|---|---:|---|---|
| `src/courses/course-canonical.util.spec.ts` | 4 / 4 | **PASS** | Case/punctuation/alias normalization (`MBBS` == `m.b.b.s.`, `B.Tech CSE` == `B.Tech Computer Science and Engineering`); accurate category inference (`MEDICAL`, `ENGINEERING`, `LAW`, `MANAGEMENT`, `COMMERCE`, `SCIENCE`); distinct degree preservation (`MBBS` != `BDS`, `B.Tech` != `BCA`, `B.Tech CSE` != `Mechanical`, `B.Com (Hons)` warned vs `B.Com` without auto-merging); parenthetical degree extraction (`B.S. (Research)`). |
| `src/courses/course-master.service.spec.ts` | 5 / 5 | **PASS** | Deduplication (`findOrCreateCanonicalMasterTx` reuses existing `MBBS` CourseMaster for College B without duplicate `create()`); auto-calculation of `placementRate = (studentsPlaced / eligibleGraduates) * 100` (`170/200 -> 85%`); Partner metric governance enforcement (`INSTITUTION` scope & `PENDING_VERIFICATION`); Partner IDOR protection (`ForbiddenException` on foreign `collegeId`); curated recommendation rejection for non-offering colleges (`BadRequestException`); strict `PUBLISHED`-only public metrics/sources gating. |

---

## 2. Full Backend Regression Test Suite (`npm test` in `backend/`)

- **Suites Executed:** 35 total
- **Suites Passed:** **35 / 35 PASS**
- **Individual Tests Passed:** **103 / 103 PASS** (0 failed, 0 skipped)
- Covered modules include Auth & Security Hardening, Authorization & Data Scope, Role IAM, Users, Admission Workflow, Documents Vault, Payments, Dashboards, Marketing, Notifications, AI Chat/Memory/Prompts/Recommendations, Course Canonical Normalization, and CourseMaster Governance.

---

## 3. Frontend Test Suites (`npm test`)

| App | Command | Suites / Tests | Result |
|---|---|---:|---|
| `frontend/user` | `node --test test/**/*.test.mjs` | 4 suites / 8 tests | **PASS** (0 failed) |
| `frontend/admin` | `node --test test/**/*.test.mjs` | 4 suites / 8 tests | **PASS** (0 failed) |

---

## 4. Production TypeScript & Vite Builds

| Workspace | Command | Result | Key Output |
|---|---|---|---|
| Backend | `npm run build` (`nest build`) | **PASS (exit 0)** | Compiled cleanly across all NestJS modules & DTOs |
| User Frontend | `npm run build` (`vite build`) | **PASS (exit 0)** | 2,538 modules transformed in 38.65s (`dist/` built cleanly) |
| Admin Frontend | `npm run build` (`vite build`) | **PASS (exit 0)** | 2,816 modules transformed in 11.27s (`dist/` built cleanly) |

---

## 5. Live PostgreSQL Data & Migration Verification

Executed `backend/scripts/backfill-course-masters.ts` (`--dry-run` followed by `--apply`) and verified directly via Prisma against live PostgreSQL (`verify_db.js`):
- **Published Canonical `CourseMaster` count:** `14` (down from `69` flat duplicate rows!)
- **MBBS `collegesOffering` count:** `37` published medical colleges grouped under 1 `MBBS` CourseMaster (`slug=mbbs`)
- **B.Tech Computer Science and Engineering `collegesOffering` count:** `17` colleges (`fees=400000..1700000`)
- **B.E. Computer Science and Engineering `collegesOffering` count:** `3` colleges
- **PGP Management `collegesOffering` count:** `2` colleges
- **Unlinked `Course` rows remaining:** `0` (`69 / 69` linked cleanly)
- **Preserved Student `Application` records:** `2 / 2` intact with zero data loss.

---

## 6. Known Notes / Manual UI Verification Boundary
- Frontend React builds (`vite build`) and backend/frontend automated test suites verified all components and TypeScript types cleanly; live browser end-to-end visual verification against deployed Render/Vercel URLs awaits deployment push (`git push`) since new API routes (`/courses/masters/:slug`, `/courses/offerings`, `/courses/partner/catalog`) are currently local changes.
