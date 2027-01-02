import api from "./axios";
import { organizationApi } from "./organization.api";
import {
  executeExamImportClient,
  generateClientExamTemplate,
  validateExamUploadClient,
  type StateRef,
} from "../utils/examBulkClient";

// ─── Types ────────────────────────────────────────────────────────────────────

export interface ExamCourseLink {
  courseId: string;
  examId: string;
  course: {
    id: string;
    name: string;
    totalFees?: number;
    college?: {
      id: string;
      name: string;
      city: string;
      state: string;
    };
    _count?: {
      applications: number;
    };
  };
}

export interface Exam {
  id: string;
  examName: string;
  slug: string;
  category: string;
  level: string;
  conductedBy?: string;
  eligibility?: string;
  qualification?: string;
  ageLimit?: string;
  examMode?: string;
  applicationStart?: string;
  applicationEnd?: string;
  examDate?: string;
  resultDate?: string;
  counsellingDate?: string;
  syllabus?: string[];
  pattern?: string;
  totalMarks?: number;
  duration?: string;
  applicationFee?: number;
  officialWebsite?: string;
  preparationTips?: string;
  importantBooks?: string[];
  previousYearPapers?: string[];
  faqs?: any;
  // SEO
  seoTitle?: string;
  seoDescription?: string;
  seoKeywords?: string[];
  canonicalUrl?: string;
  metaRobots?: string;
  ogTitle?: string;
  ogDescription?: string;
  ogImage?: string;
  twitterCard?: string;
  sitemapInclusion?: boolean;
  // AEO
  aiSummary?: string;
  tldr?: string;
  keyTakeaways?: string[];
  aeoQuickAnswers?: Array<{ question: string; answer: string }>;
  voiceQueries?: string[];
  // GEO
  geoSummary?: string;
  geoEntityTags?: string[];
  geoTargetRegion?: string;
  citations?: string[];
  schemaOrg?: any[];
  seoScore?: number;
  aeoScore?: number;
  geoScore?: number;
  overallSeoScore?: number;
  description?: string;
  stateId?: string;
  state?: {
    id: string;
    name: string;
    code: string;
  };
  featured: boolean;
  status: string;
  createdAt: string;
  updatedAt: string;
  courses?: ExamCourseLink[];
}

export interface ExamDashboardStats {
  totalExams: number;
  upcomingExams: number;
  openRegistrations: number;
  closedRegistrations: number;
  resultsDeclared: number;
  featuredExams: number;
  nationalExams: number;
  centralExams?: number;
  stateExams: number;
  privateExams: number;
  mostAppliedExam: string;
  averageApplications: number;
  latestExam: string;
}

export interface ExamListResponse {
  data: Exam[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface ExamQueryParams {
  q?: string;
  page?: number;
  limit?: number;
  category?: string;
  level?: string;
  examMode?: string;
  status?: string;
  stateId?: string;
  state?: string;
  featured?: boolean;
  registrationStatus?: string;
  sortBy?: string;
  sortOrder?: string;
}

export type CreateExamPayload = {
  examName: string;
  category: string;
  level: string;
  conductedBy?: string;
  eligibility?: string;
  qualification?: string;
  ageLimit?: string;
  examMode?: string;
  applicationStart?: string;
  applicationEnd?: string;
  examDate?: string;
  resultDate?: string;
  counsellingDate?: string;
  syllabus?: string[];
  pattern?: string;
  totalMarks?: number;
  duration?: string;
  applicationFee?: number;
  officialWebsite?: string;
  preparationTips?: string;
  importantBooks?: string[];
  previousYearPapers?: string[];
  faqs?: any;
  // SEO
  seoTitle?: string;
  seoDescription?: string;
  seoKeywords?: string[];
  canonicalUrl?: string;
  metaRobots?: string;
  ogTitle?: string;
  ogDescription?: string;
  ogImage?: string;
  twitterCard?: string;
  sitemapInclusion?: boolean;
  // AEO
  aiSummary?: string;
  tldr?: string;
  keyTakeaways?: string[];
  aeoQuickAnswers?: Array<{ question: string; answer: string }>;
  voiceQueries?: string[];
  // GEO
  geoSummary?: string;
  geoEntityTags?: string[];
  geoTargetRegion?: string;
  citations?: string[];
  autoOptimizeSeo?: boolean;
  description?: string;
  stateId?: string;
  featured?: boolean;
  status?: string;
  courseIds?: string[];
};

export type UpdateExamPayload = Partial<CreateExamPayload>;

export interface BulkExamPreviewRow {
  rowIndex: number;
  action: "CREATE" | "UPDATE" | "DUPLICATE" | "INVALID";
  isExistingDuplicate?: boolean;
  duplicateOfRow?: number;
  existingExamName?: string;
  examName: string;
  category: string;
  level: string;
  stateName?: string | null;
  examMode: string;
  conductedBy?: string;
  examDate?: string | null;
  applicationFee?: number | null;
  status: string;
  seoScore: number;
  aeoScore: number;
  geoScore: number;
  overallSeoScore: number;
  errors: string[];
  sanitizedData?: any;
}

export interface BulkExamValidationResponse {
  totalRows: number;
  validRows: number;
  invalidRows: number;
  duplicateRows: number;
  rowsToCreate: number;
  rowsToUpdate: number;
  centralCount: number;
  stateCount: number;
  avgSeoScore: number;
  avgAeoScore: number;
  avgGeoScore: number;
  errors: Array<{ row: number; examName?: string; field: string; message: string }>;
  duplicates: Array<{
    row: number;
    examName: string;
    level: string;
    stateName?: string | null;
    existingExamId?: string;
    existingExamName: string;
    duplicateOfRow?: number;
    source: "FILE" | "DATABASE";
    message: string;
  }>;
  previewRows: BulkExamPreviewRow[];
}

export interface BulkExamImportResponse {
  totalProcessed: number;
  successfullyCreated: number;
  successfullyUpdated: number;
  skipped: number;
  failed: number;
  duplicateRecords: number;
  items: Array<{
    row: number;
    examName: string;
    level: string;
    stateName?: string | null;
    status: "CREATED" | "UPDATED" | "SKIPPED" | "FAILED";
    examId?: string;
    slug?: string;
    seoScore?: number;
    aeoScore?: number;
    geoScore?: number;
    message?: string;
  }>;
  reportCsv: string;
}

// ─── API Client ──────────────────────────────────────────────────────────────

export const examsApi = {
  getStats: () =>
    api.get<ExamDashboardStats>("/exams/stats"),

  findAll: (params?: ExamQueryParams) =>
    api.get<ExamListResponse>("/exams", { params }),

  findById: (id: string) =>
    api.get<Exam>(`/exams/${id}`),

  create: (data: CreateExamPayload) =>
    api.post<Exam>("/exams", data),

  update: (id: string, data: UpdateExamPayload) =>
    api.patch<Exam>(`/exams/${id}`, data),

  delete: (id: string) =>
    api.delete<{ message: string; id: string }>(`/exams/${id}`),

  export: (params?: ExamQueryParams) =>
    api.get("/exams/export", { params, responseType: "blob" }),

  downloadBulkTemplate: async (format: "xlsx" | "csv" = "xlsx") => {
    const isOnline = typeof navigator === "undefined" || navigator.onLine !== false;
    if (isOnline) {
      try {
        const res = await api.get("/exams/bulk/template", {
          params: { format },
          responseType: "blob",
          timeout: 15000,
        });
        const contentType = String(res.headers?.["content-type"] || "").toLowerCase();
        const blobData = res.data instanceof Blob ? res.data : new Blob([res.data]);
        const isInvalid =
          blobData.size === 0 ||
          contentType.includes("application/json") ||
          contentType.includes("text/html");
        if (!isInvalid) {
          const ext = format === "csv" ? "csv" : "xlsx";
          const mime =
            format === "csv"
              ? "text/csv;charset=utf-8;"
              : "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
          const blob = new Blob([blobData], { type: mime });
          const url = URL.createObjectURL(blob);
          const a = document.createElement("a");
          a.href = url;
          a.download = `swayam_entrance_exams_bulk_template.${ext}`;
          document.body.appendChild(a);
          a.click();
          a.remove();
          URL.revokeObjectURL(url);
          return;
        }
      } catch {
        // Fall back seamlessly to client-side .xlsx/.csv generator if backend route is deploying/unavailable
      }
    }

    let statesList: StateRef[] = [];
    try {
      const stRes = await organizationApi.getStates();
      const raw = Array.isArray(stRes) ? stRes : (stRes as any)?.data || [];
      statesList = Array.isArray(raw) ? raw : [];
    } catch {
      // Uses built-in full Indian States & UTs fallback list
    }
    generateClientExamTemplate(format, statesList);
  },

  validateBulkUpload: async (file: File, autoEnrichSeo = true) => {
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("autoEnrichSeo", String(autoEnrichSeo));
      return await api.post<{ success: boolean; data: BulkExamValidationResponse }>(
        "/exams/bulk/validate",
        formData,
        {
          headers: { "Content-Type": "multipart/form-data" },
          timeout: 120_000,
        },
      );
    } catch (err: any) {
      const status = err?.response?.status ?? err?.apiError?.statusCode;
      if (status !== 404) throw err;
    }

    const [stRes, exRes] = await Promise.all([
      organizationApi.getStates().catch(() => []),
      api.get<ExamListResponse>("/exams", { params: { page: 1, limit: 1000 } }).catch(() => ({ data: { data: [] } })),
    ]);
    const statesList: StateRef[] = Array.isArray(stRes) ? stRes : (stRes as any)?.data || [];
    const existingExams: Exam[] = (exRes as any)?.data?.data ?? (Array.isArray((exRes as any)?.data) ? (exRes as any).data : []);
    const result = await validateExamUploadClient(file, autoEnrichSeo, statesList, existingExams);
    return { data: { success: true, data: result } } as any;
  },

  executeBulkImport: async (
    rows: any[],
    updateStrategy: "SKIP_EXISTING" | "UPDATE_EXISTING" = "SKIP_EXISTING",
    autoEnrichSeo = true,
  ) => {
    try {
      return await api.post<{ success: boolean; data: BulkExamImportResponse }>(
        "/exams/bulk/import",
        { rows, updateStrategy, autoEnrichSeo },
        { timeout: 120_000 },
      );
    } catch (err: any) {
      const status = err?.response?.status ?? err?.apiError?.statusCode;
      if (status !== 404) throw err;
    }

    const exRes = await api
      .get<ExamListResponse>("/exams", { params: { page: 1, limit: 1000 } })
      .catch(() => ({ data: { data: [] } }));
    const existingExams: Exam[] = (exRes as any)?.data?.data ?? (Array.isArray((exRes as any)?.data) ? (exRes as any).data : []);
    const result = await executeExamImportClient(
      rows,
      updateStrategy,
      existingExams,
      (payload) => api.post<Exam>("/exams", payload).then((r) => r.data),
      (id, payload) => api.patch<Exam>(`/exams/${id}`, payload).then((r) => r.data),
    );
    return { data: { success: true, data: result } } as any;
  },
};
