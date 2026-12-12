# Swayam Admission — Course Catalog Implementation Report

**Completion Date:** 2026-12-12  
**Architecture Model:** `CourseMaster (1) ──> (N) Course (College Course Offering) ──> College`

---

## 1. Database Changes (`backend/prisma/schema.prisma`)
- Added `CourseVerificationStatus` (`DRAFT`, `PENDING_VERIFICATION`, `VERIFIED`, `PUBLISHED`, `REJECTED`, `ARCHIVED`) and `CourseMetricScope` (`INDIA`, `STATE`, `INSTITUTION`, `COMBINED`).
- Created canonical models:
  - `CourseMaster` (canonical name, slug, normalizedName, canonicalKey, aliases, taxonomy, curriculum, structured career opportunities & jobRoles JSON, indicative funding, progression pathways, FAQs, SEO fields, methodology/disclaimer).
  - `CourseAnnualMetric` (scope-separated enrollment, graduation, eligible graduates, placed students, calculated placement rate, salary packages, source metadata & verification workflow).
  - `CourseDataSource` (authoritative source attributions & verification status).
  - `CourseRecommendedCollege` (optional admin-curated priorities validated against real offerings).
  - `CourseMasterRequest` (new canonical course proposal queue with duplicate candidates).
- Extended `Course`, `CollegeOffering`, and `Application` non-destructively with `courseMasterId`, plus college-offering fields (`campus`, `academicSession`, `programCode`, `cutoffInfo`, `admissionDates`, `placementStats`, `outcomeEvidenceUrl`) and made `Application.courseId` nullable so students can initiate applications from canonical courses without silently selecting a default college.
- Created & executed `backend/scripts/backfill-course-masters.ts`:
  - Mapped all **69** live `Course` records cleanly into **14** unique canonical `CourseMaster` records (`0` unlinked courses, `69/69` categories upgraded from `OTHER`, `2/2` applications preserved).

---

## 2. Backend Changes
- **`backend/src/courses/course-canonical.util.ts`**: Canonical normalization (`MBBS` / `m.b.b.s.`, `B.Tech CSE`, etc.), academic category inference, and duplicate/near-duplicate detection that never conflates distinct programs (`MBBS` vs `BDS`, `B.Tech` vs `BCA`, `B.Com` vs `B.Com (Hons)`).
- **`backend/src/courses/course-master.service.ts`**:
  - Public unique course catalog query (`findPublicMasters`) computing real `offeringCount`, `campusOfferingCount`, reliable fee ranges (`minFee`, `maxFee`), `statesPreview`, and published filters.
  - Course Intelligence detail service (`findMasterByIdOrSlug`) strictly gating `annualMetrics` and `dataSources` to `PUBLISHED` verification status, ranking `recommendedColleges` exclusively from real published college offerings with transparent reasons.
  - Paginated `findCollegesForMaster` grouping multi-campus offerings cleanly per institution.
  - Course side-by-side comparison (`compareMasters`), Admin Master CRUD, duplicate merging (`mergeDuplicateMaster`), AnnualMetric governance with automatic `(studentsPlaced / eligibleGraduates) * 100` calculation, DataSource governance, Partner catalog search & request workflow with `DataScopeService` enforcement.
- **`backend/src/courses/courses.service.ts` & `courses.controller.ts` & `course.dto.ts`**:
  - `GET /v1/courses` returns unique canonical `CourseMaster` records (unless scoped by `collegeId`); `GET /v1/courses/offerings` serves Admin college-level offerings; `GET /v1/courses/stats` separates unique `CourseMaster` metrics (`totalUniqueCourses`, `publishedCourses`, `draftCourses`, `pendingReviewRequests`) from offering metrics (`totalOfferings`, `collegesOffering`, `averageFee`).
- **`backend/src/colleges/` (`colleges.module.ts`, `colleges.service.ts`, `colleges.controller.ts`, `colleges-bulk.service.ts`, `offerings.service.ts`, `dto/create-offering.dto.ts`)**:
  - Updated bulk import, inline college course editing, and Partner offering creation (`courseMasterId` resolution) to automatically link to canonical `CourseMaster` records instead of generating duplicate masters. Added `courseMasterId` filtering to `GET /v1/colleges`.
- **`backend/src/application/` (`application.service.ts`, `dto/create-application.dto.ts`) & `documents/documents.service.ts`**:
  - Added `courseMasterId` resolution in `initiateApplication` so applying from `/courses` without choosing a college records the selected course cleanly without forcing an unrelated default college.
- **`backend/src/search/search.service.ts`, `backend/src/recommendation/recommendation.service.ts`, `backend/src/ai/rag-engine.service.ts`**:
  - Switched global course search & AI RAG indexing to `CourseMaster` + published `CourseAnnualMetric` records and removed hardcoded placement fallbacks (`12 LPA`, `6 LPA`, `85%`) from college/course RAG prompts.

---

## 3. Public Website (`frontend/user`) Changes
- **`frontend/user/src/api/courses.api.ts` & `colleges.api.ts`**: Added canonical intelligence, metrics, sources, recommendations, comparison, and `FindCollegesForCourseResponse` APIs.
- **`frontend/user/src/app/components/CoursesPage.tsx`**: Displays one card per canonical `CourseMaster` with `offeringCount` pill, reliable fee range, stream/level tags, and **View Details**, **Find Colleges**, and **Apply Now** buttons (passing `courseMasterId` cleanly without locking a default college).
- **`frontend/user/src/app/components/CourseDetailPage.tsx` (New)**: Complete `/courses/:slug` Course Intelligence experience (Overview, Curriculum & Skills, Careers & Job Roles, Eligibility & Exams, Verified Enrollment & Employment Charts via `recharts` with `"Data not available / Not yet verified"` guard, Scoped Salary Overview, Filterable Recommended Colleges, Fees & Scholarships, Interactive Course Comparison, FAQs, Sources & Disclaimer).
- **`frontend/user/src/app/components/CourseCollegesPage.tsx` (New)**: Dedicated `/courses/:slug/colleges` Find Colleges directory showing all matching published offering colleges with State, City, Type, Mode, Fee Max, Entrance Exam, Seat Availability, Sorting, Compare tray, View College, Apply Now, and Talk to Counselor actions.
- **`frontend/user/src/app/routes.tsx`, `ApplyNowPage.tsx`, `CollegesPage.tsx`, `SearchResultsPage.tsx`**: Wired `/courses/:slug`, `/courses/:slug/colleges`, query-param prefill on `/apply-now`, and canonical course search links.

---

## 4. Admin Portal & Partner Portal (`frontend/admin`) Changes
- **`frontend/admin/src/api/courses.api.ts` & `offerings.api.ts`**: Added Admin Master CRUD, duplicate checking, merge, metrics/sources verification, request review, and partner catalog APIs.
- **`frontend/admin/src/app/components/CoursesPage.tsx`**: Updated stats cards for Unique Courses vs College Offerings and added three structured tabs: **Canonical Course Masters**, **College Course Offerings**, and **New Course Requests** (plus duplicate Merge modal).
- **`frontend/admin/src/app/components/CourseMasterModal.tsx` (New)**: 7-tab Course Master management modal covering Basic Info + Duplicate Check, Eligibility & Exams, Curriculum & Skills, Careers & Job Roles, Annual Outcomes Verification, Fees & Aid, and SEO/Sources/FAQs.
- **`frontend/admin/src/app/components/CourseFormModal.tsx`**: Added canonical CourseMaster picker, automatic duplicate warning, campus, and academic session fields.
- **`frontend/admin/src/app/components/CollegePortal/OfferingsManager.tsx`**: Replaced duplicate course picker with `/courses/partner/catalog` canonical catalog selector, passes `courseMasterId` on offering creation, and added **Request New Master Course** modal with live duplicate detection.
