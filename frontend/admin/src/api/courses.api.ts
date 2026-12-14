import api from "./axios";

// ─── Types ────────────────────────────────────────────────────────────────────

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
  courseStructure?: string | null;
  coreSubjects?: string[];
  syllabus?: string[];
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
  futureOpportunities?: string | null;
  indicativeTuitionFee?: number | null;
  feeRangeNote?: string | null;
  registrationFeeNote?: string | null;
  examFeeNote?: string | null;
  hostelCostNote?: string | null;
  scholarships?: any[];
  educationLoanInfo?: string | null;
  financialAidNotes?: string | null;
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
};
