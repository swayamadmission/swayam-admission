# Swayam Admission — Course Catalog Initial Audit

**Date:** 2026-12-12  
**Audit Scope:** Stage 1 Repository, Database Schema, Backend API, User Portal & Admin Portal Inspection  
**Database Snapshot Source:** Live PostgreSQL API (`https://swayam-admission.onrender.com/v1/courses?limit=500`, 69 records)

---

## 1. Executive Summary

The Swayam Admission platform currently models every college's offering of an academic program as a standalone row in `prisma.Course` (`backend/prisma/schema.prisma`), with `collegeId` defined as a direct scalar foreign key on `Course`. There is no canonical global `CourseMaster` model separating **what an academic course is** from **which colleges offer it**.

As a direct consequence:
1. **Public Courses Page (`/courses`)** renders **69 cards** across **4 pages**, repeating **MBBS 37 times** and **B.Tech Computer Science and Engineering 17 times**, while counting offerings instead of distinct academic programs.
2. **Admin Course Catalog (`CoursesPage.tsx`)** displays **69 Total Courses**, **69 Colleges Offering**, and forces administrators (`CourseFormModal.tsx`) to pick a single `collegeId` on every course creation.
3. **Bulk College Importer (`colleges-bulk.service.ts`)** creates a fresh `prisma.course.create({ collegeId, name, ... })` row per college without reusing a canonical course definition and without assigning an academic `CourseCategory` (resulting in all **69 live rows** carrying `category = OTHER`).
4. **Course Intelligence & Governance** fields (structured career pathways, job roles, industries, semester/year curriculum, annual enrollment/employment statistics with scope labels, verified salary/placement evidence, sources/disclaimers, and multi-status data governance) are absent.

---

## 2. Existing Database Schema Audit (`backend/prisma/schema.prisma`)

### 2.1 `model Course` (Lines 1553–1612)
Key existing columns observed:
- Identity: `id` (cuid), `collegeId` (`String`, FK to `College.id`), `name`, `slug` (`@unique`, built as `<slug>-<collegeSuffix>`)
- Classification: `category` (`CourseCategory`, default `OTHER`), `level` (`CourseLevel`, default `UG`), `duration`, `durationType` (`CourseDurationType`), `mode` (`CourseMode`), `eligibleLevels` (`String[]`), `eligibleStreams` (`String[]`)
- Content/Pricing: `description`, `syllabus` (`String[]`), `eligibility`, `entranceExam`, `seats`, `totalFees`, `semesterFees`, `careerScope`, `averageSalary`
- Workflow: `featured` (`Boolean`), `allowOtherBranch` (`Boolean`), `status` (`CollegeStatus`, default `DRAFT`), `createdAt`, `updatedAt`

### 2.2 Downstream Foreign Key Dependencies on `Course.id`
More than 20 models reference `Course.id` via `courseId` or `applicableCourseId`:
- `Application.courseId` (existing student applications rely on `courseId`; 2 live applications attached to `B.Com (Commerce)` and `BBA`)
- `CollegeOffering.courseId` (Partner Portal session-specific seat/fee schedules)
- `CourseBranch.courseId`, `CourseEligibility.courseId`, `CourseExam.courseId`
- `Lead.courseId`, `FeeHead.applicableCourseId`, `Invoice.courseId`, `Payment.courseId`, `PaymentRequest.courseId`
- `Document.courseId`, `DocumentRequirement.courseId`, `FAQ.courseId`, `StudyMaterial.courseId`
- `AIRecommendation.courseId`, `CareerCourse.courseId`, `CollegeRecommendation.courseId`, `CollegeShortlist.courseId`, `SavedRecommendation.courseId`
- `StudentCollegeReport.courseId`, `StudentCollegeSelection.courseId`, `CollegeReporting.courseId`, `StudentEnrollment.courseId`

**Architectural Finding:** Deleting or replacing existing `Course` rows directly would break foreign-key integrity across applications, fees, partner offerings, and leads. The safest zero-loss architecture is introducing `CourseMaster` (`1 -> N` to `Course`) while retaining `Course` as the college-level offering record linked via `courseMasterId`, preserving every existing `Course.id` foreign key reference untouched.

---

## 3. Root Cause Analysis of Duplicate Courses

1. **Data-Model Coupling (`schema.prisma`):** `Course` stores global course semantics alongside college-specific attributes (`collegeId`, `totalFees`, `seats`).
2. **Bulk Ingestion (`backend/src/colleges/colleges-bulk.service.ts`):** When importing or updating college catalogs, `colleges-bulk.service.ts` (lines 2167–2207 & 2346–2369) executes `prisma.course.create({ collegeId, name, ... })` per college row without querying or attaching to a shared `CourseMaster`, and without setting `category` (all 69 rows defaulted to `OTHER`).
3. **Inline College Editor (`backend/src/colleges/colleges.service.ts`):** `updateCollege` (lines 619–625) and `addCourse` (lines 684–699) create new `Course` rows scoped to `collegeId`.
4. **Course API (`backend/src/courses/courses.service.ts`):** `GET /v1/courses` (`findAll`) queries `prisma.course.findMany()` directly and returns per-college rows as top-level courses. `getDashboardStats()` aggregates `prisma.course.count()` as unique courses.
5. **Public & Admin UI Coupling:**
   - `frontend/user/src/app/components/CoursesPage.tsx` renders each row from `GET /v1/courses` with a single college name and a `"View College"` button rather than a canonical course card with `"View Details"` and `"Find Colleges"`.
   - Category filter buttons (`Engineering`, `Management`, `Law`, `Medical`, `Hospitality`, `Polytechnic`) rely on `Course.category`, which was `OTHER` across all 69 live rows (plus fallback keyword matching added recently).
   - `frontend/admin/src/app/components/CourseFormModal.tsx` requires `collegeId` on every course creation, making global course curation impossible without picking a college.
   - `frontend/admin/src/app/components/CollegePortal/OfferingsManager.tsx` fetches `GET /v1/courses?limit=100`, forcing partners to pick from 69 duplicate college-bound course rows.

---

## 4. Existing Endpoint & Frontend Route Inventory

| Layer | File | Current Behavior |
|---|---|---|
| Backend Courses API | `backend/src/courses/courses.controller.ts` | `/courses`, `/courses/stats`, `/courses/export`, `/courses/streams`, `/courses/:id`, branches CRUD |
| Backend Colleges API | `backend/src/colleges/colleges.controller.ts` | `/colleges`, `/colleges/:id`, `/colleges/bulk/*`, does not filter colleges by `courseMasterId` |
| Backend Offerings API | `backend/src/colleges/offerings.controller.ts` | `/colleges/offerings/public`, `/colleges/offerings` (Partner/Admin `DataScope`), `seat-matrix` |
| Backend Applications | `backend/src/application/application.service.ts` | `initiateApplication` resolves `courseId`/`courseName`, keeps `targetCollegeId` nullable |
| Backend Search | `backend/src/search/search.service.ts` | Queries `prisma.course` directly (returns duplicate college course hits) |
| Backend AI RAG | `backend/src/ai/rag-engine.service.ts` | Queries `prisma.course` directly; embeds unverified fallback defaults (`85%`, `12 LPA`) on college records without course-master grounding |
| User Frontend Routes | `frontend/user/src/app/routes.tsx` | `/courses`, `/colleges`, `/colleges/:id`, `/apply-now`, `/search` — **no `/courses/:slug` Course Detail route** |
| Admin Frontend | `frontend/admin/src/app/components/CoursesPage.tsx` | Displays flat 69-row `Course` table + `CourseFormModal` + `CourseDetailDrawer` |
| Partner Portal | `frontend/admin/src/app/components/CollegePortal/OfferingsManager.tsx` | Links `CollegeOffering` to college-bound `Course` IDs |

---

## 5. Deployment & Migration Environment Constraints

- `render.yaml` builds backend via: `npm install && npx prisma generate && npm run build`, starts via `npm run start:prod` (`node scripts/prestart.js && node dist/src/main`).
- `backend/Dockerfile` similarly copies `prisma/` and runs `npx prisma generate` + `npm run build`.
- `backend/prisma/migrations/` directory does **not** currently exist in the repository; schema updates must use **safe additive schema changes** (`prisma db push` without `--force-reset`) paired with an idempotent TypeScript backfill/migration script and dry-run verification report.
