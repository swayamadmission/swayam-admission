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

// ─── API ─────────────────────────────────────────────────────────────────────

export const coursesApi = {
  getStats: () =>
    api.get<CourseDashboardStats>("/courses/stats"),

  findAll: (params?: CourseQueryParams) =>
    api.get<CourseListResponse>("/courses/offerings", { params }),

  findAllOfferings: (params?: CourseQueryParams) =>
    api.get<CourseListResponse>("/courses/offerings", { params }),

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
  findMasters: (params?: { q?: string; category?: string; level?: string; status?: string; verificationStatus?: string; page?: number; limit?: number }) =>
    api.get<CourseMasterListResponse>("/courses/masters", { params }),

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
