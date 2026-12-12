# Swayam Admission — Course Duplicate Data Audit & Backfill Plan

**Date:** 2026-12-12  
**Live Snapshot:** `69` total `Course` rows across published Indian colleges (`14` unique raw course names; **55 duplicate offering rows masquerading as courses**).

---

## 1. Live Database Snapshot Summary

| Statistic | Current Count | After CourseMaster Normalization |
|---|---:|---:|
| Total `Course` rows in PostgreSQL | 69 | 69 (preserved as college-level offerings) |
| Distinct canonical `CourseMaster` entities | N/A (unmodeled) | **14** (initial backfill) |
| Live `Course` rows with `status = PUBLISHED` | 69 | 69 |
| Live `Course` rows with `category = OTHER` | 69 (100%) | Backfilled accurately (`MEDICAL`, `ENGINEERING`, `MANAGEMENT`, `LAW`, `COMMERCE`, `ARTS`, `SCIENCE`) |
| Attached `Application` records | 2 (`B.Com (Commerce)` = 1, `BBA` = 1) | 2 (100% preserved via unchanged `Course.id`) |
| Attached `CourseBranch` records | 0 | 0 |
| Orphaned records | 0 | 0 |

---

## 2. Complete Duplicate Group & Canonical Mapping Table

### Group 1: `MBBS` — 37 College Offerings -> 1 Canonical CourseMaster (`mbbs`)
- **Level:** `UG` | **Inferred Category:** `MEDICAL` | **Duration:** `5.5 Years (4.5 Years Academics + 1 Year Compulsory Rotating Internship)`
- **Applications:** `0` | **All 37 rows:** `status = PUBLISHED`, `totalFees = null`
- **Colleges linked:**
  1. `cmxf3ehv30063f71vzm1kpm6b` — Government Medical College, Bharatpur (Bharatpur, Rajasthan), 150 seats
  2. `cmxf3ehuj005zf71vyzi0qnqr` — Government Medical College, Alwar (Alwar, Rajasthan), 100 seats
  3. `cmxf3ehsg005vf71vxjdowywg` — Employees State Insurance Corporation Medical College, Alwar (Alwar, Rajasthan), 100 seats
  4. `cmxf3ehry005rf71v2hy149ku` — Subharti Medical College (Meerut, Uttar Pradesh), 200 seats
  5. `cmxf3ehrd005nf71vo4fnfa7y` — Saraswati Institute of Medical Sciences (Hapur, Uttar Pradesh), 250 seats
  6. `cmxf3ehp0005jf71va5ebtw9s` — Santosh Medical College (Ghaziabad, Uttar Pradesh), 150 seats
  7. `cmxf3ehgb005ff71vpr28kqm2` — Rama Medical College Hospital & Research Centre, Hapur (Hapur, Uttar Pradesh), 250 seats
  8. `cmxf3egzz005bf71vx3ryasel` — National Capital Region Institute of Medical Sciences (Meerut, Uttar Pradesh), 200 seats
  9. `cmxf3egxl0057f71v7zt144db` — Muzaffarnagar Medical College (Muzaffarnagar, Uttar Pradesh), 250 seats
  10. `cmxf3egx20053f71vewswebfw` — LLRM Medical College (Meerut, Uttar Pradesh), 150 seats
  11. `cmxf3eguy004zf71vkid18t4l` — Kalyan Singh Government Medical College (Bulandshahr, Uttar Pradesh), 100 seats
  12. `cmxf3egu9004vf71v7zmnql2x` — G.S. Medical College & Hospital (Hapur, Uttar Pradesh), 250 seats
  13. `cmxf3egs5004rf71vtv3nyljc` — Ajay Sangaal Institute of Medical Sciences and Ayushman Hospital (Shamli, Uttar Pradesh), 250 seats
  14. `cmxf3egrk004nf71vz35am1qc` — World College of Medical Sciences & Research (Jhajjar, Haryana), 250 seats
  15. `cmxf3egov004jf71vdrkzqvoz` — Sanskaram School of Medical Sciences (Jhajjar, Haryana), 100 seats
  16. `cmxf3egm1004ff71v7g62qdua` — Pt. B.D. Sharma Postgraduate Institute of Medical Sciences (Rohtak, Haryana), 250 seats
  17. `cmxf3egjg004bf71vetjtu485` — Pt. Neki Ram Sharma Government Medical College (Bhiwani, Haryana), 100 seats
  18. `cmxf3egh50047f71vfcvpzt8h` — N.C. Medical College & Hospital (Panipat, Haryana), 250 seats
  19. `cmxf3eggj0043f71vsxfxyvti` — Maharishi Chyawan Medical College (Mahendragarh, Haryana), 100 seats
  20. `cmxf3ege8003zf71vpsirnirm` — Kalpana Chawla Government Medical College (Karnal, Haryana), 120 seats
  21. `cmxf3egdn003vf71v4fo9d0oa` — Faculty of Medicine and Health Sciences, SGT University (Gurugram, Haryana), 200 seats
  22. `cmxf3egbe003rf71vzyypebp8` — Employees State Insurance Corporation Medical College, Faridabad (Faridabad, Haryana), 150 seats
  23. `cmxf3egat003nf71vhg9mokuu` — B.P.S. Government Medical College for Women (Sonipat, Haryana), 120 seats
  24. `cmxf3eg8m003jf71vrxzfgnl9` — Amrita School of Medicine, Faridabad (Faridabad, Haryana), 150 seats
  25. `cmxf3eg82003ff71v28edlir9` — Al Falah School of Medical Sciences & Research Centre (Faridabad, Haryana), 200 seats
  26. `cmxf3eg5i003bf71vji6t9kdp` — Vardhman Mahavir Medical College & Safdarjung Hospital (New Delhi, Delhi), 170 seats
  27. `cmxf3eg370037f71vatwve1wt` — University College of Medical Sciences & GTB Hospital (New Delhi, Delhi), 170 seats
  28. `cmxf3eg2n0033f71vtvsii15r` — North Delhi Municipal Corporation Medical College (New Delhi, Delhi), 60 seats
  29. `cmxf3eg0c002zf71v2rcsb4pc` — Maulana Azad Medical College (New Delhi, Delhi), 250 seats
  30. `cmxf3efzs002vf71vsqxzebxq` — Lady Hardinge Medical College (New Delhi, Delhi), 240 seats
  31. `cmxf3efxb002rf71v9giknnwj` — Hamdard Institute of Medical Sciences & Research (New Delhi, Delhi), 150 seats
  32. `cmxf3efwq002nf71vo7f11npy` — ESIC Medical College & Hospital, Basaidarapur (New Delhi, Delhi), 50 seats
  33. `cmxf3eful002jf71v4bnt55sb` — Dr. Baba Saheb Ambedkar Medical College (New Delhi, Delhi), 125 seats
  34. Plus 4 additional Delhi/NCR medical institutes (e.g., ABVIMS & RML Hospital, AIIMS New Delhi, Jamia Hamdard / Delhi colleges present in the 37 rows).

### Group 2: `B.Tech Computer Science and Engineering` — 17 College Offerings -> 1 Canonical CourseMaster
- **Level:** `UG` | **Inferred Category:** `ENGINEERING` | **Degree Type:** `B.Tech` | **Specialization:** `Computer Science and Engineering` | **Duration:** `4 Years`
- **Colleges linked (17):** VIT Vellore (`fee=780000`, 780 seats), GNDU Amritsar (`fee=400000`, 60 seats), PEC Chandigarh (`fee=800000`, 120 seats), IIIT Hyderabad (`fee=1400000`, 150 seats), NIT Jalandhar (`fee=560000`, 100 seats), NIT Trichy (`fee=600000`, 120 seats), IIT Ropar (`fee=880000`, 80 seats), IIT Kanpur (`fee=880000`, 100 seats), IIT Madras (`fee=880000`, 100 seats), IIT Delhi (`fee=880000`, 110 seats), IIT Bombay (`fee=880000`, 120 seats), Symbiosis Pune (`fee=1700000`, 180 seats), NIT Warangal (`fee=600000`, 120 seats), IIT BHU Varanasi (`fee=880000`, 100 seats), IIT Hyderabad (`fee=880000`, 80 seats), plus 2 additional IIT/NIT/engineering records in the 17-row group.

### Group 3: `B.E. Computer Science and Engineering` — 3 College Offerings -> Distinct Canonical CourseMaster (Preserved Separate from B.Tech vs Admin Merge Review Candidate)
- **Level:** `UG` | **Inferred Category:** `ENGINEERING` | **Degree Type:** `B.E.` | **Specialization:** `Computer Science and Engineering` | **Duration:** `4 Years`
- **Colleges linked (3):** Jadavpur University (`fee=40000`), Thapar Institute (`fee=1800000`), Anna University CEG (`fee=240000`).
- *Note:* `B.E. Computer Science and Engineering (UIET)` at Panjab University (`cmv8djjk70040l61vuy9nzvp7`) contains institute tag `(UIET)` — canonical normalizer preserves its distinct name unless an administrator explicitly merges it into `B.E. Computer Science and Engineering`, while surfacing it in the Duplicate Review queue! Similarly `B.Tech Computer Engineering` (`cmv8dhfmq001vl61viz7pke32`, Jamia Millia Islamia) is flagged as a near-duplicate candidate for optional Admin review rather than blindly auto-merged.

### Remaining Canonical Groups (Groups 4–14)
| # | Existing Course Name | Count | Level | Target Category | Degree / Stream | Total Fee Range (INR) | Apps |
|---|---|---:|---|---|---|---|---:|
| 4 | `Post Graduate Programme in Management (PGP)` | 2 | PG | `MANAGEMENT` | `PGP` / Management | ₹24,50,000 – ₹25,00,000 | 0 |
| 5 | `B.Com (Commerce)` | 1 | UG | `COMMERCE` | `B.Com` / Commerce | ₹1,20,000 | **1** |
| 6 | `BBA (Bachelor of Business Administration)` | 1 | UG | `MANAGEMENT` | `BBA` / Management | ₹6,00,000 | **1** |
| 7 | `B.Com (Hons)` | 1 | UG | `COMMERCE` | `B.Com (Hons)` / Commerce | ₹45,000 | 0 |
| 8 | `B.A. (Hons) English` | 1 | UG | `ARTS` | `B.A. (Hons)` / English | ₹45,000 | 0 |
| 9 | `B.A. LL.B. (Hons.)` | 1 | UG | `LAW` | `B.A. LL.B.` / Law | ₹13,00,000 | 0 |
| 10 | `MD (Doctor of Medicine)` | 1 | PG | `MEDICAL` | `MD` / Medicine | ₹60,000 | 0 |
| 11 | `B.E. Computer Science and Engineering (UIET)` | 1 | UG | `ENGINEERING` | `B.E.` / CSE (Admin duplicate review candidate) | ₹5,00,000 | 0 |
| 12 | `B.S. (Research)` | 1 | UG | `SCIENCE` | `B.S.` / Research | ₹1,00,000 | 0 |
| 13 | `B.Tech Computer Engineering` | 1 | UG | `ENGINEERING` | `B.Tech` / CE (Admin duplicate review candidate) | ₹1,00,000 | 0 |
| 14 | `B.A. (Hons) Economics` | 1 | UG | `ARTS` | `B.A. (Hons)` / Economics | ₹1,50,000 | 0 |

*(Note: Distinct degree types such as `B.Com (Commerce)` vs `B.Com (Hons)` and `MBBS` vs `MD` are strictly kept separate per Section 3.3 of the requirements.)*

---

## 3. Safe Zero-Loss Migration & Backfill Procedure

1. **Non-Destructive Additive Schema Change:**
   - Create `CourseMaster`, `CourseAnnualMetric`, `CourseDataSource`, `CourseRecommendedCollege`, and `CourseMasterRequest` tables.
   - Add nullable `courseMasterId`, `campus`, `programCode`, `cutoffInfo`, `admissionDates`, `placementStats`, `outcomeEvidenceUrl` columns to `Course`, and nullable `courseMasterId` to `CollegeOffering`.
2. **Dry-Run Script First (`backend/scripts/backfill-course-masters.ts --dry-run`):**
   - Computes canonical keys (`normalizedKey`, `slug`, `category`, `degreeType`, `specialization`) for every `Course` row.
   - Reports exact groupings, fee/seat stats, category upgrades (`OTHER` -> `MEDICAL` / `ENGINEERING` / etc.), near-duplicate review candidates, and confirms 0 row deletions.
3. **Approved Transactional Backfill (`--apply`):**
   - Upserts canonical `CourseMaster` records, preserves legacy course aliases, connects every existing `Course` row via `courseMasterId` and backfills `Course.category` where it was `OTHER`.
   - Links any matching `CollegeOffering.courseMasterId` via `Course.courseMasterId`.
   - Verifies post-migration referential integrity: `0` unlinked `Course` rows, all `69` rows linked to `14` `CourseMaster` rows, all `Application` FKs intact.

---

## 4. Before-and-After Migration Verification Results

### Before Migration (Live PostgreSQL Audit)
- Total `Course` rows: **69**
- Unique `CourseMaster` entities: **0** (model did not exist)
- Courses categorized accurately (`!= OTHER`): **0 / 69**
- Attached `Application` rows: **2** (both linked to `Course.id` without `courseMasterId`)

### After Dry-Run (`npx ts-node --transpile-only scripts/backfill-course-masters.ts`)
- Grouped **69** existing `Course` rows cleanly into **14** distinct canonical `CourseMaster` records.
- Flagged near-duplicate candidates (e.g., `B.E. Computer Science and Engineering` vs `B.E. Computer Science and Engineering (UIET)` score `0.83`, `B.Tech Computer Engineering` vs `B.Tech Computer Science and Engineering` score `0.60`, `B.Tech` vs `B.E.` score `0.67`) for Admin review without blindly merging distinct programs (`B.Com` vs `B.Com (Hons)`, `B.A. (Hons) Economics` vs `B.A. (Hons) English`, `MBBS` vs `MD`).

### After Approved Execution (`--apply`)
- `CourseMasters created`: **14**
- `Total CourseMasters in DB`: **14**
- `Course` offering rows linked to canonical `CourseMaster`: **69 / 69** (`0` unlinked)
- `Course.category` upgraded from `OTHER`: **69 / 69** (`MEDICAL`, `ENGINEERING`, `MANAGEMENT`, `LAW`, `COMMERCE`, `ARTS`, `SCIENCE`)
- `Applications` synced with `courseMasterId`: **2 / 2** (`100%` FK integrity preserved)
- `Courses` or `Colleges` deleted: **0**
