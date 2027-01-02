import api from "./axios";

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
  courses?: Array<{
    courseId: string;
    examId: string;
    course?: {
      id: string;
      name: string;
      slug?: string;
      college?: {
        id: string;
        name: string;
        slug?: string;
        city?: string;
        state?: string;
      };
    };
  }>;
  featured: boolean;
  status: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface ExamQueryParams {
  page?: number;
  limit?: number;
  q?: string;
  category?: string;
  level?: string;
  stateId?: string;
  state?: string;
  examMode?: string;
  status?: string;
  featured?: boolean;
}

export const examsApi = {
  findAll: (params?: ExamQueryParams) => 
    api.get<{ data: Exam[], total: number }>("/exams", { params }),

  findById: async (idOrSlug: string) => {
    try {
      return await api.get<Exam>(`/exams/${idOrSlug}`);
    } catch (err: any) {
      if (err?.response?.status === 404 && idOrSlug) {
        const listRes = await api.get<{ data: Exam[] }>("/exams", {
          params: { limit: 200 },
        });
        const list = Array.isArray(listRes?.data?.data)
          ? listRes.data.data
          : Array.isArray(listRes?.data)
            ? (listRes.data as unknown as Exam[])
            : [];
        const matched = list.find(
          (e) =>
            e.slug?.toLowerCase() === idOrSlug.toLowerCase() ||
            e.id === idOrSlug,
        );
        if (matched?.id) {
          return await api.get<Exam>(`/exams/${matched.id}`);
        }
      }
      throw err;
    }
  },
};
