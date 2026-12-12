# Swayam Admission — Course Career & Outcomes Data Governance Policy

**Effective Date:** 2026-12-12  
**Applies To:** Backend API (`courses`, `ai`, `search`, `recommendation`), Admin ERP Portal, College Partner Portal, and Student Course Detail UI.

---

## 1. Zero-Fabrication Principle

Swayam Admission **must never invent, extrapolate, or hardcode** unverified enrollment numbers, graduate counts, placement rates, highest/average/median salary packages, or guaranteed employment outcomes.

- When verified data is absent or unverified (`verificationStatus !== 'PUBLISHED'`):
  - **API:** Excludes draft, pending, rejected, and archived statistical rows from public endpoints.
  - **UI:** Explicitly displays `"Data not available / Not yet verified"` rather than rendering synthetic numbers, `"100% placement"`, or fallback averages.
  - **AI Counselor (`rag-engine.service.ts`):** Uses PostgreSQL `CourseMaster` and published `CourseAnnualMetric` data directly and states explicitly when outcome statistics for a course are unverified or unavailable.

---

## 2. Scope Separation Rules

Statistical records in `CourseAnnualMetric` carry a mandatory `scope` field (`CourseMetricScope`) so distinct measures are never conflated:

1. **`INDIA` (India-wide Data):** National aggregated surveys such as Ministry of Education AISHE reports or national regulatory council disclosures.
2. **`STATE` (State-level Data):** State Directorate of Technical/Medical Education or state-wide university admission statistics.
3. **`INSTITUTION` (College-level Data):** Institution-specific disclosures tied directly to a named `College` (`collegeId` + `collegeNameOverride`) and specific reporting year (e.g., an official college NIRF submission or annual placement report).
4. **`COMBINED` (Verified Combined Dataset):** Multi-institution dataset whose included colleges and aggregation methodology are explicitly documented in `methodologyNotes`.

**Strict Guardrails:**
- A single college's `highestPackage` **must never** be presented as a national course-wide salary guarantee. Every college-scoped metric displays the reporting institution name, academic year, salary measure type (`CTC` / `Base`), and source attribution.
- Seat intake / approved capacity (`Course.seats`, `CollegeOffering.totalSeats`) **must never** be mixed with actual annual student enrollment (`CourseAnnualMetric.enrolledStudents`).

---

## 3. Placement Rate & Aggregation Methodology

Where annual employment outcomes are published:

$$\text{Placement Rate (\%)} = \left( \frac{\text{Students Placed}}{\text{Eligible Graduates}} \right) \times 100$$

- `eligibleGraduates` (not `enrolledStudents`) is the required denominator unless the cited official source explicitly specifies otherwise in `methodologyNotes`.
- `studentsPlaced` must not exceed `eligibleGraduates` unless explicitly noted in methodology.
- Backend services compute and store `placementRate` cleanly rounded to 2 decimal places when both `studentsPlaced` and `eligibleGraduates` (> 0) are supplied.

---

## 4. Verification Workflow & Role Permissions

Every `CourseAnnualMetric` and `CourseDataSource` passes through controlled states (`CourseVerificationStatus`):
1. `DRAFT`: Initial entry by Admin or College Partner; invisible on public site.
2. `PENDING_VERIFICATION`: Submitted with source name, publication year, and supporting URL/document for reviewer validation.
3. `VERIFIED`: Source citation and numbers validated by an authorized reviewer (`verifiedById`, `verifiedAt`).
4. `PUBLISHED`: Approved for public display on Course Detail & AI Counselor responses.
5. `REJECTED` / `ARCHIVED`: Retained for auditability with `rejectionReason`; hidden from students.

**RBAC Enforcement:**
- **Admin / Super Admin (`course.edit` / `SUPER_ADMIN` / `ADMIN`):** May edit canonical `CourseMaster` profiles, approve/reject `CourseMasterRequest` items, and verify/publish `CourseAnnualMetric` & `CourseDataSource` entries.
- **College Partner (`COLLEGE_PARTNER` / college-scoped staff):** Restricted by `DataScopeService` strictly to their own `collegeId`. They may update their own `CollegeOffering` fees/seats and submit college-scoped evidence (`scope = INSTITUTION`), which enters as `PENDING_VERIFICATION` until Admin approval. Partners cannot modify global `CourseMaster` descriptions, career intelligence, or other colleges' metrics.

---

## 5. Acceptable Authoritative Sources

- Ministry of Education / **AISHE** (All India Survey on Higher Education)
- **NIRF** (National Institutional Ranking Framework) disclosures
- Statutory & Regulatory Councils (**NMC**, **AICTE**, **UGC**, **BCI**, **PCI**, **INC**, **COA**)
- Official National Testing / Counselling Authorities (**NTA**, **MCC**, **JoSAA**, **CSAB**)
- Official University / College Annual Reports & Audited Placement Cell Reports

Every published statistical table and chart on `CourseDetailPage` renders its academic year, scope badge, source name/year, verification status, last verified date, limitations, and disclaimer banner.
