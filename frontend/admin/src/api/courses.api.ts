import api from "./axios";
import * as XLSX from "xlsx";

// ─── Types ────────────────────────────────────────────────────────────────────

export interface BulkCoursePreviewRow {
  rowIndex: number;
  action: "CREATE" | "UPDATE" | "DUPLICATE" | "INVALID";
  duplicateOfRow?: number;
  collegeInput: string;
  collegeId?: string;
  collegeName?: string;
  courseName: string;
  canonicalMasterName: string;
  existingMasterId?: string;
  isNewMaster: boolean;
  category: string;
  level: string;
  duration: string;
  durationType: string;
  mode: string;
  totalFees?: number | null;
  seats?: number | null;
  status: string;
  errors: string[];
  sanitizedData?: any;
}

export interface BulkCourseValidationResponse {
  totalRows: number;
  validRows: number;
  invalidRows: number;
  duplicateRows?: number;
  rowsToCreate: number;
  rowsToUpdate: number;
  uniqueMastersCount: number;
  errors: Array<{ row: number; field: string; message: string }>;
  previewRows: BulkCoursePreviewRow[];
}

export interface BulkCourseImportResponse {
  totalProcessed: number;
  successfullyCreated: number;
  successfullyUpdated: number;
  skipped: number;
  failed: number;
  uniqueMastersLinked: number;
  items: Array<{
    row: number;
    collegeName: string;
    courseName: string;
    canonicalCourseName: string;
    status: "CREATED" | "UPDATED" | "SKIPPED" | "FAILED";
    courseId?: string;
    courseMasterId?: string;
    message?: string;
  }>;
  reportCsv: string;
}

export interface CourseCollege {
  id: string;
  name: string;
  city: string;
  state: string;
  university?: string;
  logo?: string;
  website?: string;
  phone?: string;
  email?: string;
  naacGrade?: string;
  accreditation?: string;
  approvals?: string[];
}

export interface CourseApplication {
  id: string;
  applicationId: string;
  status: string;
  createdAt: string;
  user: {
    id: string;
    fullName: string;
    email: string;
    mobile: string;
  };
}

export const ADMIN_COURSE_CATEGORIES = [
  "DENTAL",
  "MEDICAL",
  "ENGINEERING",
  "MANAGEMENT",
  "VETERINARY",
  "AYURVEDA",
  "UNANI",
  "HOMEOPATHY",
  "PHARMACY",
  "PARAMEDICAL",
  "AGRICULTURE",
  "NURSING",
  "LAW",
  "SCIENCE",
  "COMPUTER_APPLICATIONS",
  "HOTEL_MANAGEMENT",
  "EDUCATION",
  "COMMERCE",
  "ARTS",
  "DESIGN",
  "OTHER",
] as const;

export const ADMIN_CATEGORY_LABELS: Record<string, string> = {
  DENTAL: "Dental",
  MEDICAL: "Medical",
  ENGINEERING: "Engineering",
  MANAGEMENT: "Management",
  VETERINARY: "Veterinary",
  AYURVEDA: "Ayurveda",
  UNANI: "Unani",
  HOMEOPATHY: "Homeopath",
  PHARMACY: "Pharmacy",
  PARAMEDICAL: "Paramedical",
  AGRICULTURE: "Agriculture",
  NURSING: "Nursing",
  LAW: "Law",
  SCIENCE: "Sciences",
  COMPUTER_APPLICATIONS: "Computer Applications",
  HOTEL_MANAGEMENT: "Hotel Management",
  EDUCATION: "Education",
  COMMERCE: "Commerce",
  ARTS: "Arts",
  DESIGN: "Design",
  OTHER: "Other",
};

export interface CourseBranch {
  id: string;
  courseId: string;
  name: string;
  code?: string | null;
  slug: string;
  type?: string | null;
  eligibility?: string | null;
  status: 'ACTIVE' | 'DISABLED' | 'ARCHIVED';
  order: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface Course {
  id: string;
  collegeId: string;
  college?: CourseCollege;
  name: string;
  slug: string;
  category: string;
  level: string;
  duration: string;
  durationType: string;
  mode: string;
  eligibility?: string;
  entranceExam?: string;
  totalFees?: number;
  semesterFees?: number;
  seats?: number;
  description?: string;
  syllabus?: string[];
  careerScope?: string;
  averageSalary?: number;
  featured: boolean;
  allowOtherBranch?: boolean;
  programmeType?: string | null;
  brochureUrl?: string | null;
  introVideoUrl?: string | null;
  highlights?: Array<{ title: string; description?: string }>;
  scholarshipSlabs?: Array<{ category: string; cutoffOrCriteria: string; waiverText: string; netFeeNote?: string }>;
  placementHighlights?: { highestPackage?: string; averageTop10Package?: string; dreamOffers?: string; totalRecruiters?: string };
  studentCreditCardAvailable?: boolean;
  studentCreditCardStates?: string[];
  studentCreditCardNote?: string | null;
  status: string;
  createdAt: string;
  updatedAt: string;
  branches?: CourseBranch[];
  applications?: CourseApplication[];
  _count?: { applications?: number; branches?: number };
}

export interface CourseDashboardStats {
  totalCourses: number;
  totalUniqueCourses?: number;
  activeCourses: number;
  publishedCourses?: number;
  draftCourses?: number;
  pendingReviewRequests?: number;
  featuredCourses: number;
  totalOfferings?: number;
  publishedOfferings?: number;
  totalApplications: number;
  collegesOffering: number;
  averageFee: number;
  highestFee: number;
  lowestFee: number;
  mostPopularCourse: string | null;
  topCategory: string | null;
}

export interface CourseMaster {
  id: string;
  name: string;
  slug: string;
  normalizedName: string;
  canonicalKey: string;
  code?: string | null;
  aliases?: string[];
  category: string;
  level: string;
  stream?: string | null;
  specialization?: string | null;
  degreeType?: string | null;
  duration: string;
  durationType: string;
  mode: string;
  language?: string | null;
  programmeType?: string | null;
  brochureUrl?: string | null;
  introVideoUrl?: string | null;
  highlights?: Array<{ title: string; description?: string }>;
  accreditations?: string[];
  rankingHighlights?: Array<{ agency: string; rank: string; year?: string; scope?: string }>;
  shortDescription?: string | null;
  overview?: string | null;
  eligibleLevels?: string[];
  eligibleStreams?: string[];
  eligibilitySummary?: string | null;
  minimumQualification?: string | null;
  requiredSubjects?: string[];
  minimumMarks?: string | null;
  entranceExams?: string[];
  examAuthority?: string | null;
  admissionRoute?: string | null;
  applicationProcess?: string | null;
  counsellingProcess?: string | null;
  reservationNotes?: string | null;
  documentChecklist?: string[];
  admissionStages?: Array<{ title: string; description?: string }>;
  importantDates?: Array<{ label: string; date: string }>;
  regulatoryNotes?: string | null;
  courseStructure?: string | null;
  coreSubjects?: string[];
  syllabus?: string[];
  electivesOffered?: string[];
  studyAbroadOptions?: string | null;
  peos?: Array<{ code?: string; title?: string; description: string }>;
  programOutcomes?: Array<{ title: string; description?: string }>;
  programSpecificOutcomes?: Array<{ title: string; description?: string }>;
  practicalTraining?: string | null;
  internshipInfo?: string | null;
  technicalSkills?: string[];
  professionalSkills?: string[];
  certifications?: string[];
  careerOverview?: string | null;
  careerScope?: string | null;
  careerPaths?: string[];
  industries?: string[];
  governmentOpportunities?: string[];
  privateOpportunities?: string[];
  entrepreneurshipOptions?: string[];
  higherEducationPaths?: string[];
  jobRoles?: any[];
  careerProspects?: { primary?: string; secondary?: string; tertiary?: string } | null;
  placementHighlights?: { highestPackage?: string; averageTop10Package?: string; dreamOffers?: string; totalRecruiters?: string; reportUrl?: string } | null;
  researchHighlights?: { publications?: string; patents?: string; conferences?: string; citations?: string; studentAchievements?: string[] } | null;
  futureOpportunities?: string | null;
  indicativeTuitionFee?: number | null;
  feeRangeNote?: string | null;
  registrationFeeNote?: string | null;
  examFeeNote?: string | null;
  hostelCostNote?: string | null;
  feeBreakdown?: { uniformFee?: string; securityDeposit?: string; feeLockNote?: string; paymentModes?: string } | null;
  scholarships?: any[];
  scholarshipSlabs?: Array<{ category: string; cutoffOrCriteria: string; waiverText: string; netFeeNote?: string }>;
  educationLoanInfo?: string | null;
  financialAidNotes?: string | null;
  studentCreditCardAvailable?: boolean;
  studentCreditCardStates?: string[];
  studentCreditCardNote?: string | null;
  relatedCourseSlugs?: string[];
  faqs?: Array<{ question: string; answer: string }>;
  seoTitle?: string | null;
  seoDescription?: string | null;
  seoKeywords?: string[];
  canonicalUrl?: string | null;
  methodologySummary?: string | null;
  disclaimer?: string | null;
  featured: boolean;
  status: string;
  verificationStatus: string;
  createdAt: string;
  updatedAt: string;
  offeringCollegesCount?: number;
  minFee?: number | null;
  maxFee?: number | null;
  annualMetrics?: any[];
  dataSources?: any[];
  recommendedColleges?: any[];
  _isLegacyFallback?: boolean;
  _count?: {
    offerings?: number;
    applications?: number;
    annualMetrics?: number;
    dataSources?: number;
  };
}

export interface CourseListResponse {
  data: Course[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface CourseMasterListResponse {
  data: CourseMaster[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  isLegacyFallback?: boolean;
}

export interface CourseQueryParams {
  q?: string;
  page?: number;
  limit?: number;
  category?: string;
  level?: string;
  mode?: string;
  collegeId?: string;
  courseMasterId?: string;
  state?: string;
  status?: string;
  featured?: boolean;
  popular?: boolean;
  creditCardAvailable?: boolean;
  creditCardState?: string;
  biharCreditCard?: boolean;
  minBudget?: number;
  maxBudget?: number;
  sortBy?: string;
  sortOrder?: string;
}

export type CreateCoursePayload = {
  name: string;
  collegeId: string;
  courseMasterId?: string;
  campus?: string;
  academicSession?: string;
  programCode?: string;
  cutoffInfo?: string;
  category?: string;
  level?: string;
  duration?: string;
  durationType?: string;
  mode?: string;
  featured?: boolean;
  status?: string;
  description?: string;
  eligibility?: string;
  entranceExam?: string;
  seats?: number;
  syllabus?: string[];
  totalFees?: number;
  semesterFees?: number;
  careerScope?: string;
  averageSalary?: number;
  programmeType?: string;
  brochureUrl?: string;
  introVideoUrl?: string;
  highlights?: any;
  scholarshipSlabs?: any;
  placementHighlights?: any;
  studentCreditCardAvailable?: boolean;
  studentCreditCardStates?: string[];
  studentCreditCardNote?: string;
};

export type UpdateCoursePayload = Partial<CreateCoursePayload>;

// ─── Helpers ──────────────────────────────────────────────────────────────────

const isNotFoundError = (err: unknown) =>
  (err as { response?: { status?: number } })?.response?.status === 404;

const normalizeFallbackName = (name?: string) =>
  (name || "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/\b(cse)\b/g, "computer science and engineering")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

// ─── API ─────────────────────────────────────────────────────────────────────

export const coursesApi = {
  getStats: () =>
    api.get<CourseDashboardStats>("/courses/stats"),

  findAll: async (params?: CourseQueryParams) => {
    try {
      return await api.get<CourseListResponse>("/courses/offerings", { params });
    } catch (err) {
      if (isNotFoundError(err)) {
        return api.get<CourseListResponse>("/courses", { params });
      }
      throw err;
    }
  },

  findAllOfferings: async (params?: CourseQueryParams) => {
    try {
      return await api.get<CourseListResponse>("/courses/offerings", { params });
    } catch (err) {
      if (isNotFoundError(err)) {
        return api.get<CourseListResponse>("/courses", { params });
      }
      throw err;
    }
  },

  findById: (id: string) =>
    api.get<Course>(`/courses/${id}`),

  create: (data: CreateCoursePayload) =>
    api.post<Course>("/courses", data),

  update: (id: string, data: UpdateCoursePayload) =>
    api.patch<Course>(`/courses/${id}`, data),

  delete: (id: string) =>
    api.delete<{ message: string; id: string }>(`/courses/${id}`),

  export: (params?: CourseQueryParams) =>
    api.get("/courses/export", { params, responseType: "blob" }),

  // ── Canonical Course Masters & Intelligence ──────────────────────────────
  findMasters: async (params?: { q?: string; category?: string; level?: string; status?: string; verificationStatus?: string; page?: number; limit?: number }) => {
    try {
      return await api.get<CourseMasterListResponse>("/courses/masters", { params });
    } catch (err) {
      if (!isNotFoundError(err)) throw err;

      // Fallback when backend has not deployed CourseMaster endpoints yet:
      // aggregate legacy /courses rows so Admin still sees and manages website courses.
      const legacyRes = await api.get<CourseListResponse>("/courses", {
        params: { page: 1, limit: 500 },
      });
      const allRows = legacyRes?.data?.data ?? [];
      const qLower = params?.q?.trim().toLowerCase() || "";

      const filtered = allRows.filter((c) => {
        if (params?.status) {
          if (c.status !== params.status) return false;
        } else if (c.status === "ARCHIVED") {
          return false;
        }
        if (params?.category && c.category !== params.category) return false;
        if (params?.level && c.level !== params.level) return false;
        if (qLower) {
          const hay = `${c.name} ${c.college?.name || ""} ${c.category}`.toLowerCase();
          if (!hay.includes(qLower)) return false;
        }
        return true;
      });

      const groups = new Map<string, { master: any; collegeIds: Set<string>; fees: number[] }>();
      for (const c of filtered) {
        const key = `${normalizeFallbackName(c.name)}::${c.level || "UG"}`;
        let entry = groups.get(key);
        if (!entry) {
          entry = {
            master: {
              id: c.id,
              name: c.name,
              slug: c.slug,
              normalizedName: normalizeFallbackName(c.name),
              canonicalKey: key,
              category: c.category || "OTHER",
              level: c.level || "UG",
              duration: c.duration || "3",
              durationType: c.durationType || "YEARS",
              mode: c.mode || "FULL_TIME",
              featured: Boolean(c.featured),
              status: c.status || "PUBLISHED",
              verificationStatus: "PUBLISHED",
              createdAt: c.createdAt,
              updatedAt: c.updatedAt,
              offeringCollegesCount: 0,
              _count: { offerings: 0, applications: 0, annualMetrics: 0, dataSources: 0 },
              _isLegacyFallback: true,
              _legacyCourse: c,
              _legacyCourseIds: [] as string[],
            },
            collegeIds: new Set<string>(),
            fees: [],
          };
          groups.set(key, entry);
        }
        if (c.collegeId) entry.collegeIds.add(c.collegeId);
        if (typeof c.totalFees === "number" && c.totalFees > 0) entry.fees.push(c.totalFees);
        entry.master._count.offerings += 1;
        entry.master._count.applications += c._count?.applications ?? 0;
        entry.master._legacyCourseIds.push(c.id);
        entry.master.offeringCollegesCount = entry.collegeIds.size || entry.master._count.offerings;
        if (entry.fees.length) {
          entry.master.minFee = Math.min(...entry.fees);
          entry.master.maxFee = Math.max(...entry.fees);
        }
      }

      const groupedList = Array.from(groups.values()).map((g) => g.master);
      const page = params?.page ?? 1;
      const limit = params?.limit ?? 20;
      const start = (page - 1) * limit;
      const paged = groupedList.slice(start, start + limit);

      return {
        ...legacyRes,
        data: {
          data: paged,
          total: groupedList.length,
          page,
          limit,
          totalPages: Math.max(1, Math.ceil(groupedList.length / limit)),
          isLegacyFallback: true,
        },
      };
    }
  },

  findMasterAdminDetail: (id: string) =>
    api.get<CourseMaster>(`/courses/masters/${id}/admin-detail`),

  createMaster: (data: Partial<CourseMaster>) =>
    api.post<CourseMaster>("/courses/masters", data),

  updateMaster: (id: string, data: Partial<CourseMaster>) =>
    api.patch<CourseMaster>(`/courses/masters/${id}`, data),

  archiveMaster: (id: string) =>
    api.delete(`/courses/masters/${id}`),

  checkDuplicate: (data: { name: string; level?: string; category?: string; specialization?: string; degreeType?: string }) =>
    api.post<{ exactMatch: any; nearMatches: any[]; normalizedInput: any }>("/courses/masters/check-duplicate", data),

  mergeMaster: (sourceMasterId: string, targetMasterId: string) =>
    api.post<{ message: string }>("/courses/masters/merge", { sourceMasterId, targetMasterId }),

  createMetric: (masterId: string, data: any) =>
    api.post(`/courses/masters/${masterId}/metrics`, data),

  updateMetric: (metricId: string, data: any) =>
    api.patch(`/courses/masters/metrics/${metricId}`, data),

  deleteMetric: (metricId: string) =>
    api.delete(`/courses/masters/metrics/${metricId}`),

  addDataSource: (masterId: string, data: any) =>
    api.post(`/courses/masters/${masterId}/sources`, data),

  deleteDataSource: (sourceId: string) =>
    api.delete(`/courses/masters/sources/${sourceId}`),

  upsertRecommendation: (masterId: string, data: any) =>
    api.post(`/courses/masters/${masterId}/recommendations`, data),

  findRequests: (status?: string) =>
    api.get<any[]>("/courses/requests", { params: status ? { status } : undefined }),

  reviewRequest: (id: string, data: { decision: "APPROVE_NEW" | "LINK_EXISTING" | "REJECT"; existingCourseMasterId?: string; reviewNotes?: string }) =>
    api.patch(`/courses/requests/${id}/review`, data),

  searchPartnerCatalog: (params?: { q?: string; category?: string; level?: string; limit?: number }) =>
    api.get<CourseMaster[]>("/courses/partner/catalog", { params }),

  createPartnerRequest: (data: any) =>
    api.post("/courses/partner/requests", data),

  // ── Bulk Course Upload (.xlsx / .csv) ─────────────────────────────────────
  downloadBulkTemplate: async (format: "xlsx" | "csv" = "xlsx", collegeId?: string) => {
    try {
      const res = await api.get("/courses/bulk/template", {
        params: { format, ...(collegeId ? { collegeId } : {}) },
        responseType: "blob",
        timeout: 60000,
      });
      const blob = new Blob([res.data], {
        type:
          format === "xlsx"
            ? "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
            : "text/csv",
      });
      const disposition = (res.headers?.["content-disposition"] as string) || "";
      const nameMatch = disposition.match(/filename="?([^"]+)"?/i);
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = nameMatch?.[1] || `swayam_courses_bulk_template.${format}`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);
      return;
    } catch (err) {
      if (!isNotFoundError(err)) throw err;
    }

    // Client-side fallback when backend has not deployed /courses/bulk/template yet
    const cols = [
      ["College Name or ID *", "Government Medical College, Bharatpur", "Delhi Technological University"],
      ["Course Name *", "MBBS", "B.Tech Computer Science and Engineering"],
      ["Course Master ID (Optional)", "", ""],
      ["Category (ENGINEERING/MANAGEMENT/MEDICAL/LAW/ARTS/SCIENCE/COMMERCE/PHARMACY/NURSING/OTHER)", "MEDICAL", "ENGINEERING"],
      ["Level (UG/PG/DIPLOMA/CERTIFICATE/PHD/INTEGRATED)", "UG", "UG"],
      ["Degree Type", "MBBS", "B.Tech"],
      ["Stream", "Medical & Health Sciences", "Computer Science & Engineering"],
      ["Specialization", "General Medicine", "Computer Science"],
      ["Duration *", "5.5", "4"],
      ["Duration Type (YEARS/MONTHS/SEMESTERS)", "YEARS", "YEARS"],
      ["Mode (FULL_TIME/PART_TIME/DISTANCE/ONLINE/HYBRID)", "FULL_TIME", "FULL_TIME"],
      ["Campus (Optional)", "Main Campus", "Main Campus"],
      ["Academic Session", "2026-27", "2026-27"],
      ["Program Code", "MED-101", "CSE-401"],
      ["Total / Annual Fees (INR)", "120000", "236000"],
      ["Semester Fees (INR)", "60000", "118000"],
      ["Application Fee (INR)", "1500", "1500"],
      ["Seats / Intake", "150", "480"],
      ["Eligibility Criteria", "10+2 PCB with 50% marks + NEET-UG", "10+2 PCM with 60% marks + JEE Main"],
      ["Entrance Exam", "NEET-UG", "JEE Main"],
      ["Cutoff Info", "620+ NEET Score", "JAC Delhi Cutoff"],
      ["Admission Dates / Window", "June - August 2026", "May - July 2026"],
      ["Course Description", "Undergraduate medical degree with 1 year internship.", "4-year undergraduate engineering degree."],
      ["Core Subjects / Syllabus (Comma Separated)", "Anatomy, Physiology, Biochemistry, Pathology", "Data Structures, Algorithms, OS, DBMS"],
      ["Career Scope / Opportunities", "Medical Officer, General Physician, Specialist", "Software Engineer, ML Engineer, Cloud Architect"],
      ["Average Salary (LPA)", "10.5", "15.2"],
      ["Scholarship Info", "Merit & Govt Scholarship Eligible", "Merit & Tuition Fee Waiver"],
      ["Placement / Outcome Summary", "100% Internship & Residency", "92% Placement Rate"],
      ["Outcome Evidence URL", "", ""],
      ["Eligible Education Levels (Comma Separated)", "12th", "12th, Diploma"],
      ["Eligible Streams (Comma Separated)", "Science - PCB", "Science - PCM"],
      ["Student Credit Card Available (TRUE/FALSE)", "TRUE", "TRUE"],
      ["Bihar Student Credit Card Yojana (TRUE/FALSE)", "TRUE", "TRUE"],
      ["Student Credit Card States (Comma Separated)", "Bihar, West Bengal", "Bihar, Jharkhand, West Bengal"],
      ["Student Credit Card Note", "Covered under BSCCY Scheme", "Up to ₹4L education loan under BSCCY"],
      ["Status (PUBLISHED/DRAFT/ARCHIVED)", "PUBLISHED", "PUBLISHED"],
      ["Featured (TRUE/FALSE)", "FALSE", "TRUE"],
    ];

    const headers = cols.map((c) => c[0]);
    const row1 = cols.map((c) => c[1]);
    const row2 = cols.map((c) => c[2]);

    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.aoa_to_sheet([headers, row1, row2]);
    XLSX.utils.book_append_sheet(wb, ws, "Courses Import");

    try {
      const colRes = await api.get<{ data?: any[] }>("/colleges", { params: { page: 1, limit: 200 } });
      const collegesList = colRes.data?.data ?? [];
      const refData = [
        ["COLLEGES REFERENCE (Use exact College Name or ID)"],
        ["College ID", "College Name", "City", "State"],
        ...collegesList.map((c: any) => [c.id, c.name, c.city, c.state]),
      ];
      const refWs = XLSX.utils.aoa_to_sheet(refData);
      XLSX.utils.book_append_sheet(wb, refWs, "Colleges Reference");
    } catch {}

    if (format === "csv") {
      const csv = XLSX.utils.sheet_to_csv(ws);
      const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "swayam_courses_bulk_template.csv";
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);
      return;
    }

    XLSX.writeFile(wb, "swayam_courses_bulk_template.xlsx");
  },

  validateBulkUpload: async (file: File, collegeId?: string) => {
    try {
      const formData = new FormData();
      formData.append("file", file);
      if (collegeId) {
        formData.append("collegeId", collegeId);
      }
      return await api.post<{ success: boolean; data: BulkCourseValidationResponse }>(
        "/courses/bulk/validate",
        formData,
        {
          params: collegeId ? { collegeId } : undefined,
          headers: { "Content-Type": "multipart/form-data" },
          timeout: 120000,
        },
      );
    } catch (err) {
      if (!isNotFoundError(err)) throw err;
    }

    // Client-side fallback validation when backend endpoint isn't deployed yet
    const buffer = await file.arrayBuffer();
    const wb = XLSX.read(buffer, { type: "array" });
    const sheetName = wb.SheetNames[0];
    const sheet = wb.Sheets[sheetName];
    const matrix = XLSX.utils.sheet_to_json<any[]>(sheet, { header: 1 });
    if (!matrix || matrix.length < 2) {
      throw new Error("Spreadsheet must include a header row and at least one course row.");
    }

    const normHeader = (h: string) => {
      const cl = String(h || "").toLowerCase().replace(/\*|\(.*?\)/g, "").replace(/[^a-z0-9]+/g, " ").trim();
      if (["college", "college name", "college id", "college name or id", "institution"].includes(cl)) return "college";
      if (["course name", "name", "course", "program name"].includes(cl)) return "name";
      if (["course master id", "master id"].includes(cl)) return "courseMasterId";
      if (["category", "stream category"].includes(cl)) return "category";
      if (["level", "course level"].includes(cl)) return "level";
      if (["duration"].includes(cl)) return "duration";
      if (["duration type", "duration unit"].includes(cl)) return "durationType";
      if (["mode", "study mode"].includes(cl)) return "mode";
      if (["campus"].includes(cl)) return "campus";
      if (["academic session", "session"].includes(cl)) return "academicSession";
      if (["total fees", "total annual fees", "annual fees", "fees", "fee"].includes(cl)) return "totalFees";
      if (["semester fees", "semester fee"].includes(cl)) return "semesterFees";
      if (["seats", "seats intake", "intake"].includes(cl)) return "seats";
      if (["eligibility", "eligibility criteria"].includes(cl)) return "eligibility";
      if (["entrance exam", "exam", "exams"].includes(cl)) return "entranceExam";
      if (["cutoff info", "cutoff"].includes(cl)) return "cutoffInfo";
      if (["course description", "description"].includes(cl)) return "description";
      if (["syllabus", "core subjects syllabus", "core subjects"].includes(cl)) return "syllabus";
      if (["career scope", "career scope opportunities", "career opportunities"].includes(cl)) return "careerScope";
      if (["average salary", "avg salary"].includes(cl)) return "averageSalary";
      if (["bihar student credit card yojana", "bihar student credit card", "bihar credit card", "bsccy"].includes(cl)) return "biharStudentCreditCard";
      if (["student credit card states", "credit card states"].includes(cl)) return "studentCreditCardStates";
      if (["student credit card note", "credit card note"].includes(cl)) return "studentCreditCardNote";
      if (["student credit card available", "student credit card", "credit card available", "credit card"].includes(cl)) return "studentCreditCardAvailable";
      if (["status"].includes(cl)) return "status";
      if (["featured"].includes(cl)) return "featured";
      return cl.replace(/\s+/g, "");
    };

    const headers = matrix[0].map(normHeader);
    const [collegesRes, coursesRes] = await Promise.all([
      api.get<{ data?: any[] }>("/colleges", { params: { page: 1, limit: 500 } }),
      api.get<CourseListResponse>("/courses", { params: { page: 1, limit: 500 } }),
    ]);

    const colleges = collegesRes.data?.data ?? [];
    const existingCourses = coursesRes.data?.data ?? [];

    const colById = new Map(colleges.map((c: any) => [c.id, c]));
    const colBySlug = new Map(colleges.map((c: any) => [String(c.slug || "").toLowerCase(), c]));
    const colByName = new Map(colleges.map((c: any) => [String(c.name || "").trim().toLowerCase(), c]));

    const previewRows: BulkCoursePreviewRow[] = [];
    const errorsList: Array<{ row: number; field: string; message: string }> = [];
    const uniqueKeys = new Set<string>();

    for (let i = 1; i < matrix.length; i++) {
      const cells = matrix[i];
      if (!cells || cells.every((c) => c === undefined || c === null || String(c).trim() === "")) continue;
      const obj: Record<string, any> = {};
      headers.forEach((k, idx) => { if (k) obj[k] = cells[idx]; });

      const rowIndex = i + 1;
      const errs: string[] = [];
      const collegeInput = String(obj.college ?? "").trim();
      const courseName = String(obj.name ?? "").trim();

      if (!collegeInput) {
        errs.push("College Name or ID is required");
        errorsList.push({ row: rowIndex, field: "college", message: "Required" });
      }
      if (!courseName || courseName.length < 2) {
        errs.push("Course Name is required");
        errorsList.push({ row: rowIndex, field: "name", message: "Required" });
      }

      const resolvedCollege =
        colById.get(collegeInput) ||
        colBySlug.get(collegeInput.toLowerCase()) ||
        colByName.get(collegeInput.toLowerCase());
      if (collegeInput && !resolvedCollege) {
        errs.push(`College "${collegeInput}" not found`);
        errorsList.push({ row: rowIndex, field: "college", message: `Not found: ${collegeInput}` });
      }

      const parseNum = (v: any) => {
        if (v === undefined || v === null || String(v).trim() === "") return undefined;
        const n = Number(String(v).replace(/[₹,\s]/g, ""));
        return Number.isFinite(n) ? n : NaN;
      };
      const totalFees = parseNum(obj.totalFees);
      const semesterFees = parseNum(obj.semesterFees);
      const seats = parseNum(obj.seats);
      const averageSalary = parseNum(obj.averageSalary);
      if (Number.isNaN(totalFees)) errs.push("Invalid Total Fees");
      if (Number.isNaN(semesterFees)) errs.push("Invalid Semester Fees");
      if (Number.isNaN(seats)) errs.push("Invalid Seats");
      if (Number.isNaN(averageSalary)) errs.push("Invalid Average Salary");

      const category = String(obj.category || "OTHER").trim().toUpperCase().replace(/[\s-]+/g, "_");
      const level = String(obj.level || "UG").trim().toUpperCase();
      const duration = String(obj.duration || "3").trim();
      const durationType = String(obj.durationType || "YEARS").trim().toUpperCase();
      const mode = String(obj.mode || "FULL_TIME").trim().toUpperCase().replace(/[\s-]+/g, "_");
      const status = String(obj.status || "PUBLISHED").trim().toUpperCase();
      const normKey = `${normalizeFallbackName(courseName)}::${level}`;
      uniqueKeys.add(normKey);

      const existing = resolvedCollege
        ? existingCourses.find(
            (ec: any) =>
              ec.collegeId === resolvedCollege.id &&
              normalizeFallbackName(ec.name) === normalizeFallbackName(courseName),
          )
        : undefined;

      const action: "CREATE" | "UPDATE" | "INVALID" =
        errs.length > 0 ? "INVALID" : existing ? "UPDATE" : "CREATE";

      previewRows.push({
        rowIndex,
        action,
        collegeInput,
        collegeId: resolvedCollege?.id,
        collegeName: resolvedCollege?.name,
        courseName,
        canonicalMasterName: courseName,
        existingMasterId: existing ? undefined : undefined,
        isNewMaster: !existingCourses.some((ec) => normalizeFallbackName(ec.name) === normalizeFallbackName(courseName)),
        category,
        level,
        duration,
        durationType,
        mode,
        totalFees: Number.isNaN(totalFees) ? null : totalFees ?? null,
        seats: Number.isNaN(seats) ? null : seats ?? null,
        status,
        errors: errs,
        sanitizedData:
          errs.length === 0 && resolvedCollege
            ? {
                rowIndex,
                collegeId: resolvedCollege.id,
                collegeName: resolvedCollege.name,
                existingCourseId: existing?.id,
                name: courseName,
                category,
                level,
                duration,
                durationType,
                mode,
                campus: obj.campus ? String(obj.campus).trim() : undefined,
                academicSession: obj.academicSession ? String(obj.academicSession).trim() : undefined,
                cutoffInfo: obj.cutoffInfo ? String(obj.cutoffInfo).trim() : undefined,
                totalFees: Number.isNaN(totalFees) ? undefined : totalFees,
                semesterFees: Number.isNaN(semesterFees) ? undefined : semesterFees,
                seats: Number.isNaN(seats) || seats === undefined ? undefined : Math.round(seats),
                eligibility: obj.eligibility ? String(obj.eligibility).trim() : undefined,
                entranceExam: obj.entranceExam ? String(obj.entranceExam).trim() : undefined,
                description: obj.description ? String(obj.description).trim() : undefined,
                syllabus: String(obj.syllabus || "").split(",").map((s) => s.trim()).filter(Boolean),
                careerScope: obj.careerScope ? String(obj.careerScope).trim() : undefined,
                averageSalary: Number.isNaN(averageSalary) ? undefined : averageSalary,
                studentCreditCardStates: (() => {
                  const raw = String(obj.studentCreditCardStates || "").split(",").map((s) => s.trim()).filter(Boolean);
                  const bihar = ["TRUE", "YES", "1"].includes(String(obj.biharStudentCreditCard || "").trim().toUpperCase());
                  if (bihar && !raw.some((x) => x.toLowerCase() === "bihar")) raw.push("Bihar");
                  return raw;
                })(),
                studentCreditCardAvailable:
                  ["TRUE", "YES", "1"].includes(String(obj.studentCreditCardAvailable || "").trim().toUpperCase()) ||
                  ["TRUE", "YES", "1"].includes(String(obj.biharStudentCreditCard || "").trim().toUpperCase()) ||
                  Boolean(String(obj.studentCreditCardStates || "").trim()),
                studentCreditCardNote: obj.studentCreditCardNote ? String(obj.studentCreditCardNote).trim() : undefined,
                status,
                featured: ["TRUE", "YES", "1"].includes(String(obj.featured || "").trim().toUpperCase()),
              }
            : undefined,
      });
    }

    return {
      data: {
        success: true,
        data: {
          totalRows: previewRows.length,
          validRows: previewRows.filter((p) => p.action !== "INVALID").length,
          invalidRows: previewRows.filter((p) => p.action === "INVALID").length,
          rowsToCreate: previewRows.filter((p) => p.action === "CREATE").length,
          rowsToUpdate: previewRows.filter((p) => p.action === "UPDATE").length,
          uniqueMastersCount: uniqueKeys.size,
          errors: errorsList,
          previewRows,
        },
      },
    } as any;
  },

  executeBulkImport: async (
    rows: any[],
    updateStrategy: "UPDATE_EXISTING" | "SKIP_EXISTING" = "UPDATE_EXISTING",
    collegeId?: string,
  ) => {
    try {
      return await api.post<{ success: boolean; data: BulkCourseImportResponse }>(
        "/courses/bulk/import",
        { rows, updateStrategy, ...(collegeId ? { collegeId } : {}) },
        { timeout: 120000 },
      );
    } catch (err) {
      if (!isNotFoundError(err)) throw err;
    }

    // Fallback sequential creation/update when /courses/bulk/import isn't live yet
    const items: BulkCourseImportResponse["items"] = [];
    const mastersSeen = new Set<string>();
    let successfullyCreated = 0;
    let successfullyUpdated = 0;
    let skipped = 0;
    let failed = 0;

    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      const rowNum = row.rowIndex || i + 2;
      try {
        mastersSeen.add(normalizeFallbackName(row.name));
        if (row.existingCourseId) {
          if (updateStrategy === "SKIP_EXISTING") {
            skipped++;
            items.push({
              row: rowNum,
              collegeName: row.collegeName || row.collegeId,
              courseName: row.name,
              canonicalCourseName: row.name,
              status: "SKIPPED",
              courseId: row.existingCourseId,
              message: "Skipped existing course",
            });
          } else {
            const { rowIndex: _r, collegeName: _cn, existingCourseId, ...payload } = row;
            const res = await api.patch<Course>(`/courses/${existingCourseId}`, payload);
            successfullyUpdated++;
            items.push({
              row: rowNum,
              collegeName: row.collegeName || row.collegeId,
              courseName: row.name,
              canonicalCourseName: row.name,
              status: "UPDATED",
              courseId: res.data?.id || existingCourseId,
              message: "Updated existing college course",
            });
          }
        } else {
          const { rowIndex: _r, collegeName: _cn, existingCourseId: _ex, ...payload } = row;
          const res = await api.post<Course>("/courses", payload);
          successfullyCreated++;
          items.push({
            row: rowNum,
            collegeName: row.collegeName || row.collegeId,
            courseName: row.name,
            canonicalCourseName: row.name,
            status: "CREATED",
            courseId: res.data?.id,
            message: "Created college course offering",
          });
        }
      } catch (e: any) {
        failed++;
        items.push({
          row: rowNum,
          collegeName: row.collegeName || row.collegeId || "Unknown",
          courseName: row.name || "Unknown",
          canonicalCourseName: row.name || "Unknown",
          status: "FAILED",
          message: e?.response?.data?.message || e?.message || "Import error",
        });
      }
    }

    const reportCsv = [
      "Row,College,Course,Canonical Master,Status,Message",
      ...items.map((it) =>
        [
          it.row,
          `"${(it.collegeName || "").replace(/"/g, '""')}"`,
          `"${(it.courseName || "").replace(/"/g, '""')}"`,
          `"${(it.canonicalCourseName || "").replace(/"/g, '""')}"`,
          it.status,
          `"${(it.message || "").replace(/"/g, '""')}"`,
        ].join(","),
      ),
    ].join("\n");

    return {
      data: {
        success: true,
        data: {
          totalProcessed: rows.length,
          successfullyCreated,
          successfullyUpdated,
          skipped,
          failed,
          uniqueMastersLinked: mastersSeen.size,
          items,
          reportCsv,
        },
      },
    } as any;
  },
};
