# Swayam Admission — Course Data Model & API Specification

**Version:** 2.0 (Canonical Course Master + College Course Offering Architecture)  
**Database:** PostgreSQL via Prisma ORM (`backend/prisma/schema.prisma`)

---

## 1. Core Architectural Shift

```text
CourseMaster (Global Canonical Course Definition + Intelligence)
   ├── 1:N ──> Course (College-Level Course Offering, preserves all FKs)
   │             └── 1:N ──> CollegeOffering (Session Seat Matrix & Fee Schedule)
   │             └── 1:N ──> CourseBranch (Specializations / Branches)
   ├── 1:N ──> CourseAnnualMetric (Verified Year-wise Enrollment, Placements & Packages)
   ├── 1:N ──> CourseDataSource (Documented Evidence, Methodology & Limitations)
   ├── 1:N ──> CourseRecommendedCollege (Optional Admin-Curated Priorities)
   └── 1:N ──> Application (Supports CourseMaster-only initiation without forcing a college)
```

---

## 2. Database Models Summary

### 2.1 `CourseMaster`
Canonical global representation of a unique academic program:
- **Identity & Deduplication Keys:** `id`, `name`, `slug` (unique), `normalizedName` (unique), `canonicalKey` (unique `<degree>::<level>::<specialization>`), `code`, `aliases[]`.
- **Taxonomy:** `category` (`CourseCategory`), `level` (`CourseLevel`), `stream`, `specialization`, `degreeType`, `duration`, `durationType` (`CourseDurationType`), `mode` (`CourseMode`), `language`.
- **Overview & Curriculum:** `shortDescription`, `overview`, `courseStructure`, `semesterDetails` (JSON), `coreSubjects[]`, `syllabus[]`, `practicalTraining`, `internshipInfo`, `technicalSkills[]`, `professionalSkills[]`, `certifications[]`, `academicEvidenceUrl`.
- **Eligibility & Admissions:** `eligibleLevels[]`, `eligibleStreams[]`, `eligibilitySummary`, `minimumQualification`, `requiredSubjects[]`, `minimumMarks`, `entranceExams[]`, `examAuthority`, `admissionRoute`, `applicationProcess`, `counsellingProcess`, `reservationNotes`, `documentChecklist[]`, `admissionStages` (JSON), `importantDates` (JSON), `regulatoryNotes`.
- **Career Intelligence:** `careerOverview`, `careerScope`, `careerPaths[]`, `industries[]`, `governmentOpportunities[]`, `privateOpportunities[]`, `entrepreneurshipOptions[]`, `higherEducationPaths[]`, `jobRoles` (JSON: title, description, requiredSkills, certifications, experienceLevel, industry, entrySalaryRange, experiencedSalaryRange, source), `futureOpportunities`.
- **Fees, Funding & Pathways:** `indicativeTuitionFee`, `feeRangeNote`, `registrationFeeNote`, `examFeeNote`, `hostelCostNote`, `scholarships` (JSON), `educationLoanInfo`, `financialAidNotes`, `relatedCourseSlugs[]`, `progressionPathways` (JSON), `faqs` (JSON).
- **SEO & Governance:** `seoTitle`, `seoDescription`, `seoKeywords[]`, `canonicalUrl`, `ogImage`, `thumbnailUrl`, `altText`, `methodologySummary`, `disclaimer`, `featured`, `status` (`CollegeStatus`), `verificationStatus` (`CourseVerificationStatus`), `publishedAt`.

### 2.2 `Course` (College Course Offering — Preserved Existing Table)
- Linked to canonical `CourseMaster` via `courseMasterId` (`CourseMaster?`).
- College-specific overrides & offering metadata: `collegeId`, `campus`, `academicSession`, `programCode`, `cutoffInfo`, `admissionDates` (JSON), `placementStats` (JSON), `outcomeEvidenceUrl`, `totalFees`, `semesterFees`, `seats`, `eligibility`, `entranceExam`, `duration`, `mode`, `status`, `featured`.
- Preserves 100% of existing foreign keys (`Application`, `CourseBranch`, `CollegeOffering`, `FeeHead`, `Lead`, `Payment`, `StudyMaterial`, etc.).

### 2.3 `CourseAnnualMetric`
Year-wise statistical and placement outcome governance:
- `courseMasterId`, `academicYear` (e.g., `"2024-25"`), `scope` (`INDIA | STATE | INSTITUTION | COMBINED`), `region`, `collegeId` (optional), `collegeNameOverride`.
- Enrollment & outcomes: `enrolledStudents`, `graduatesCount`, `eligibleGraduates`, `studentsPlaced`, `placementRate` (`(studentsPlaced / eligibleGraduates) * 100`).
- Salary & placement evidence: `highestPackage`, `averagePackage`, `medianPackage`, `entrySalaryMin`, `entrySalaryMax`, `experiencedSalaryMin`, `experiencedSalaryMax`, `salaryMeasureType` (`CTC | Base | Stipend`), `govtSalaryNote`, `majorRecruiters[]`.
- Verification governance: `sourceName`, `sourceUrl`, `sourceDocumentUrl`, `sourcePublicationDate`, `reportingPeriod`, `methodologyNotes`, `verificationStatus` (`DRAFT | PENDING_VERIFICATION | VERIFIED | PUBLISHED | REJECTED | ARCHIVED`), `verifiedById`, `verifiedAt`, `rejectionReason`.

### 2.4 `CourseDataSource`, `CourseRecommendedCollege`, `CourseMasterRequest`
- `CourseDataSource`: tracks authoritative sources (`AISHE`, `NIRF`, `AICTE`, `NMC`, `Official College Reports`), publication years, verification dates, methodology notes, and limitations.
- `CourseRecommendedCollege`: optional admin-curated college boost validated strictly against published `Course` offerings (cannot manufacture fake college availability).
- `CourseMasterRequest`: partner/admin submission queue for proposing new `CourseMaster` records, storing automated duplicate candidate matches until reviewed/approved by Admin.

---

## 3. API Contracts

### 3.1 Public Endpoints
| Endpoint | Purpose |
|---|---|
| `GET /v1/courses` | Paginated canonical published `CourseMaster` records (`total` = unique courses, includes `offeringCount`, `collegeCount`, `minFee`, `maxFee`, `collegesPreview`). Supports `q`, `category`, `section`, `level`, `feeRange`, `duration`, `mode`, `stream`, `featured`, `page`, `limit`. |
| `GET /v1/courses/masters/:idOrSlug` | Comprehensive Course Intelligence payload: full `CourseMaster` fields, `publishedOfferingsCount`, `publishedAnnualMetrics`, `publishedDataSources`, `recommendedColleges` (real offerings only), `relatedCourses`, and honest verification state flags. |
| `GET /v1/courses/masters/:idOrSlug/colleges` | Paginated published college offerings (`Course` + `College` + `CollegeOffering` metadata) matching that canonical course, grouped safely to avoid misleading multi-campus duplicates. Supports filters: `state`, `city`, `ownership`, `type`, `feeMax`, `mode`, `entranceExam`, `hasSeats`, `page`, `limit`. |
| `GET /v1/courses/masters/compare?ids=...` | Side-by-side comparison of 2–4 canonical `CourseMaster` programs (eligibility, duration, fee ranges, entrance exams, job sectors, salary evidence, higher education). |
| `GET /v1/courses/:id` | Backward-compatible resolver: resolves either `Course.id`/`slug` (college-specific offering + attached `courseMaster`) or `CourseMaster.id`/`slug`. |

### 3.2 Admin Endpoints (`JwtAuthGuard + PermissionGuard`)
| Endpoint | Purpose |
|---|---|
| `GET /v1/courses/stats` | Accurate split metrics: `totalUniqueCourses`, `publishedMasters`, `draftMasters`, `pendingReviewRequests`, `featuredMasters`, `totalOfferings`, `publishedOfferings`, `collegesOffering`, `totalApplications`, `averageOfferingFee`, `mostPopularCourse`. |
| `GET /v1/courses/masters` | Admin list of all `CourseMaster` records (`status`, `verificationStatus`, search, category, level, pagination). |
| `POST /v1/courses/masters` | Create `CourseMaster` after duplicate normalization check (`allowDuplicateOverride` optional with reason). |
| `PATCH /v1/courses/masters/:id` | Update any Section A–I intelligence field, publish/unpublish, feature, or archive. |
| `POST /v1/courses/masters/check-duplicate` | Real-time canonical normalization & similarity check (`exactMatch`, `nearMatches`). |
| `POST /v1/courses/masters/:id/metrics` / `PATCH /v1/courses/masters/metrics/:metricId` / `DELETE ...` | Create, verify/publish/reject, or archive `CourseAnnualMetric` records (auto-calculates `placementRate` cleanly). |
| `POST /v1/courses/masters/:id/sources` / `DELETE ...` | Manage `CourseDataSource` verification records. |
| `POST /v1/courses/masters/:id/recommendations` / `DELETE ...` | Manage curated `CourseRecommendedCollege` priorities (validates college actually offers the course). |
| `GET /v1/courses/offerings` | Paginated Admin view of individual college-level `Course` offerings + search/filters + CSV export. |
| `POST /v1/courses` / `PATCH /v1/courses/:id` | Create/update college offering, automatically linking to or creating canonical `CourseMaster` with duplicate prevention. |
| `GET /v1/courses/requests` / `PATCH /v1/courses/requests/:id/review` | Approve (link existing or create new `CourseMaster` + auto-create college offering if proposed) or reject `CourseMasterRequest`. |

### 3.3 College Partner Endpoints (`DataScopeService` Organization-Scoped)
- `GET /v1/courses/partner/catalog`: Search approved/published `CourseMaster` catalog when creating an offering (prevents creating duplicate masters).
- `POST /v1/courses/partner/requests`: Submit `CourseMasterRequest` (scoped to partner's `collegeId` enforced in backend via `DataScopeService` — rejects IDOR attempts on other colleges).
- `POST /v1/colleges/offerings`: Accepts either `courseId` or `courseMasterId`; automatically resolves or provisions the college-level `Course` link within an atomic Prisma transaction scoped to the authorized `collegeId`. Partners cannot mutate global `CourseMaster` intelligence fields.
