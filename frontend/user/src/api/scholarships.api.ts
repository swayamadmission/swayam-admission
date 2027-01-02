import api from "./axios";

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
  stateRelation?: { id: string; name: string; code: string };
  incomeLimit?: number;
  requiredMarks?: number;
  eligibility?: string;
  amount?: number;
  percentage?: number;
  applicationMode?: string;
  applicationStart?: string;
  applicationEnd?: string;
  renewalRequired: boolean;
  requiredDocuments?: string[];
  officialWebsite?: string;
  faqs?: any;
  // SEO / AEO / GEO
  seoTitle?: string;
  seoDescription?: string;
  seoKeywords?: string[];
  canonicalUrl?: string;
  metaRobots?: string;
  ogTitle?: string;
  ogDescription?: string;
  ogImage?: string;
  twitterCard?: string;
  aiSummary?: string;
  tldr?: string;
  keyTakeaways?: string[];
  aeoQuickAnswers?: Array<{ question: string; answer: string }>;
  voiceQueries?: string[];
  geoSummary?: string;
  geoEntityTags?: string[];
  geoTargetRegion?: string;
  citations?: string[];
  schemaOrg?: any[];
  featured: boolean;
  status: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface ScholarshipQueryParams {
  page?: number;
  limit?: number;
  q?: string;
  category?: string;
  scholarshipType?: string;
  state?: string;
  stateId?: string;
  status?: string;
  featured?: boolean;
}

export const scholarshipsApi = {
  findAll: (params?: ScholarshipQueryParams) =>
    api.get<{ data: Scholarship[]; total: number }>("/scholarships", { params }),

  findById: async (idOrSlug: string) => {
    try {
      return await api.get<Scholarship>(`/scholarships/${idOrSlug}`);
    } catch (err: any) {
      if (err?.response?.status === 404 && idOrSlug) {
        const listRes = await api.get<{ data: Scholarship[] }>("/scholarships", {
          params: { limit: 200 },
        });
        const list = Array.isArray(listRes?.data?.data)
          ? listRes.data.data
          : Array.isArray(listRes?.data)
            ? (listRes.data as unknown as Scholarship[])
            : [];
        const matched = list.find(
          (s) =>
            s.slug?.toLowerCase() === idOrSlug.toLowerCase() ||
            s.id === idOrSlug,
        );
        if (matched?.id) {
          return await api.get<Scholarship>(`/scholarships/${matched.id}`);
        }
      }
      throw err;
    }
  },
};
