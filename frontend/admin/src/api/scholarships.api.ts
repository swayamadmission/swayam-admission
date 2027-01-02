import api from "./axios";
import { organizationApi } from "./organization.api";
import {
  executeScholarshipImportClient,
  generateClientScholarshipTemplate,
  validateScholarshipUploadClient,
  type StateRef,
} from "../utils/scholarshipBulkClient";

// ─── Types ────────────────────────────────────────────────────────────────────

export interface Scholarship {
  id: string;
  scholarshipName: string;
  slug: string;
  provider?: string;
  description?: string;
  scholarshipType?: string;
  category?: string;
  gender?: string;
  state?: string;
  stateId?: string;
  states?: string[];
  stateRelation?: { id: string; name: string; code: string };
  country?: string;
  incomeLimit?: number;
  requiredMarks?: number;
  eligibility?: string;
  amount?: number;
  currency?: string;
  percentage?: number;
  applicationMode?: string;
  applicationStart?: string;
  applicationEnd?: string;
  renewalRequired?: boolean;
  requiredDocuments?: string[];
  officialWebsite?: string;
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
  featured: boolean;
  status: string;
  createdAt: string;
  updatedAt: string;
}

export interface ScholarshipDashboardStats {
  totalScholarships: number;
  activeScholarships: number;
  featuredScholarships: number;
  expiringSoon: number;
  totalApplications: number;
  totalProviders: number;
}

export interface ScholarshipListResponse {
  data: Scholarship[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface ScholarshipQueryParams {
  q?: string;
  page?: number;
  limit?: number;
  category?: string;
  scholarshipType?: string;
  provider?: string;
  state?: string;
  stateId?: string;
  status?: string;
  featured?: boolean;
  expiringSoon?: boolean;
  sortBy?: string;
  sortOrder?: string;
}

export type CreateScholarshipPayload = {
  scholarshipName: string;
  provider?: string;
  description?: string;
  scholarshipType?: string;
  category?: string;
  gender?: string;
  state?: string;
  stateId?: string;
  states?: string[];
  country?: string;
  incomeLimit?: number;
  requiredMarks?: number;
  eligibility?: string;
  amount?: number;
  currency?: string;
  percentage?: number;
  applicationMode?: string;
  applicationStart?: string;
  applicationEnd?: string;
  renewalRequired?: boolean;
  requiredDocuments?: string[];
  officialWebsite?: string;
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
  featured?: boolean;
  status?: string;
};

export type UpdateScholarshipPayload = Partial<CreateScholarshipPayload>;

export interface BulkScholarshipPreviewRow {
  rowIndex: number;
  action: "CREATE" | "UPDATE" | "DUPLICATE" | "INVALID";
  isExistingDuplicate?: boolean;
  duplicateOfRow?: number;
  existingScholarshipName?: string;
  scholarshipName: string;
  provider?: string;
  category: string;
  scholarshipType: string;
  stateName?: string | null;
  amount?: number | null;
  applicationEnd?: string | null;
  status: string;
  seoScore: number;
  aeoScore: number;
  geoScore: number;
  overallSeoScore: number;
  errors: string[];
  sanitizedData?: any;
}

export interface BulkScholarshipValidationResponse {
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
  errors: Array<{ row: number; scholarshipName?: string; field: string; message: string }>;
  duplicates: Array<{
    row: number;
    scholarshipName: string;
    category: string;
    stateName?: string | null;
    existingScholarshipId?: string;
    existingScholarshipName: string;
    duplicateOfRow?: number;
    source: "FILE" | "DATABASE";
    message: string;
  }>;
  previewRows: BulkScholarshipPreviewRow[];
}

export interface BulkScholarshipImportResponse {
  totalProcessed: number;
  successfullyCreated: number;
  successfullyUpdated: number;
  skipped: number;
  failed: number;
  duplicateRecords: number;
  items: Array<{
    row: number;
    scholarshipName: string;
    category: string;
    stateName?: string | null;
    status: "CREATED" | "UPDATED" | "SKIPPED" | "FAILED";
    scholarshipId?: string;
    slug?: string;
    seoScore?: number;
    aeoScore?: number;
    geoScore?: number;
    message?: string;
  }>;
  reportCsv: string;
}

// ─── API Client ──────────────────────────────────────────────────────────────

export const scholarshipsApi = {
  getStats: () =>
    api.get<ScholarshipDashboardStats>("/scholarships/stats"),

  findAll: (params?: ScholarshipQueryParams) =>
    api.get<ScholarshipListResponse>("/scholarships", { params }),

  findById: (id: string) =>
    api.get<Scholarship>(`/scholarships/${id}`),

  create: (data: CreateScholarshipPayload) =>
    api.post<Scholarship>("/scholarships", data),

  update: (id: string, data: UpdateScholarshipPayload) =>
    api.patch<Scholarship>(`/scholarships/${id}`, data),

  delete: (id: string) =>
    api.delete<{ message: string; id: string }>(`/scholarships/${id}`),

  export: (params?: ScholarshipQueryParams) =>
    api.get("/scholarships/export", { params, responseType: "blob" }),

  downloadBulkTemplate: async (format: "xlsx" | "csv" = "xlsx") => {
    const isOnline = typeof navigator === "undefined" || navigator.onLine !== false;
    if (isOnline) {
      try {
        const res = await api.get("/scholarships/bulk/template", {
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
          a.download = `swayam_scholarships_bulk_template.${ext}`;
          document.body.appendChild(a);
          a.click();
          a.remove();
          URL.revokeObjectURL(url);
          return;
        }
      } catch {
        // Fallback to client-side .xlsx/.csv generator
      }
    }

    let statesList: StateRef[] = [];
    try {
      const stRes = await organizationApi.getStates();
      const raw = Array.isArray(stRes) ? stRes : (stRes as any)?.data || [];
      statesList = Array.isArray(raw) ? raw : [];
    } catch {
      // Built-in fallback states
    }
    generateClientScholarshipTemplate(format, statesList);
  },

  validateBulkUpload: async (file: File, autoEnrichSeo = true) => {
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("autoEnrichSeo", String(autoEnrichSeo));
      return await api.post<{ success: boolean; data: BulkScholarshipValidationResponse }>(
        "/scholarships/bulk/validate",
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

    const [stRes, schRes] = await Promise.all([
      organizationApi.getStates().catch(() => []),
      api.get<ScholarshipListResponse>("/scholarships", { params: { page: 1, limit: 1000 } }).catch(() => ({ data: { data: [] } })),
    ]);
    const statesList: StateRef[] = Array.isArray(stRes) ? stRes : (stRes as any)?.data || [];
    const existingList: Scholarship[] = (schRes as any)?.data?.data ?? (Array.isArray((schRes as any)?.data) ? (schRes as any).data : []);
    const result = await validateScholarshipUploadClient(file, autoEnrichSeo, statesList, existingList);
    return { data: { success: true, data: result } } as any;
  },

  executeBulkImport: async (
    rows: any[],
    updateStrategy: "SKIP_EXISTING" | "UPDATE_EXISTING" = "SKIP_EXISTING",
    autoEnrichSeo = true,
  ) => {
    try {
      return await api.post<{ success: boolean; data: BulkScholarshipImportResponse }>(
        "/scholarships/bulk/import",
        { rows, updateStrategy, autoEnrichSeo },
        { timeout: 120_000 },
      );
    } catch (err: any) {
      const status = err?.response?.status ?? err?.apiError?.statusCode;
      if (status !== 404) throw err;
    }

    const schRes = await api
      .get<ScholarshipListResponse>("/scholarships", { params: { page: 1, limit: 1000 } })
      .catch(() => ({ data: { data: [] } }));
    const existingList: Scholarship[] = (schRes as any)?.data?.data ?? (Array.isArray((schRes as any)?.data) ? (schRes as any).data : []);
    const result = await executeScholarshipImportClient(
      rows,
      updateStrategy,
      existingList,
      (payload) => api.post<Scholarship>("/scholarships", payload).then((r) => r.data),
      (id, payload) => api.patch<Scholarship>(`/scholarships/${id}`, payload).then((r) => r.data),
    );
    return { data: { success: true, data: result } } as any;
  },
};
