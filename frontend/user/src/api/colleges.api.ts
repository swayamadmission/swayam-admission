import api from "./axios";

export interface College {
  id: string;
  name: string;
  slug: string;
  shortDescription?: string;
  fullDescription?: string;
  logo?: string;
  banner?: string;
  brochureUrl?: string;
  img?: string;
  establishedYear?: number;
  ownership?: string;
  type?: string;
  university?: string;
  accreditation?: string;
  approvals?: string[];
  ranking?: number;
  nirfRanking?: number;
  naacGrade?: string;
  rating?: number;
  city: string;
  state: string;
  address?: string;
  pincode?: string;
  latitude?: number;
  longitude?: number;
  website?: string;
  email?: string;
  phone?: string;
  whatsapp?: string;
  contactPerson?: string;
  placementPercentage?: number;
  highestPackage?: number;
  averagePackage?: number;
  medianPackage?: number;
  placementCompanies?: string[];
  placementInfo?: string;
  placementYear?: string;
  campusArea?: string;
  recognitionSummary?: string;
  rankingHighlights?: Array<{
    agency: string;
    rank: string;
    year?: string;
    category?: string;
  }>;
  admissionProcess?: string;
  eligibilitySummary?: string;
  acceptedExams?: string[];
  importantDates?: Array<{
    event: string;
    date: string;
    status?: string;
  }>;
  cutoffHighlights?: string;
  scholarshipDetails?: Array<{
    title: string;
    criteria: string;
    benefit: string;
  }>;
  relatedTags?: string[];
  reviewBreakdown?: {
    academics?: number;
    faculty?: number;
    infrastructure?: number;
    placements?: number;
    hostel?: number;
  };
  feeStructureNote?: string;
  oneTimeFees?: string;
  hostelOverview?: string;
  hostelSecurityDeposit?: string;
  boysHostelCapacity?: number;
  girlsHostelCapacity?: number;
  hostelRoomTypes?: Array<{
    roomType: string;
    acType?: string;
    annualFee: string;
    notes?: string;
  }>;
  transportDetails?: string;
  totalRecruiters?: number;
  totalOffers?: number;
  internationalHighestPackage?: number;
  internshipSupport?: string;
  placementSectors?: string[];
  placementStats?: Array<{
    year: string;
    placementRate?: string;
    highestPackage?: string;
    averagePackage?: string;
    companiesVisited?: string;
  }>;
  academicResources?: Array<{
    title: string;
    type?: string;
    fileUrl: string;
    description?: string;
  }>;
  campusVideoUrl?: string;
  campusVideos?: Array<{
    title: string;
    videoUrl: string;
    category?: string;
  }>;
  CollegeFAQ?: Array<{
    id?: string;
    question: string;
    answer: string;
    sortOrder?: number;
  }>;
  faqs?: Array<{
    id?: string;
    question: string;
    answer: string;
    category?: string;
  }>;
  reviews?: Array<{
    id: string;
    rating: number;
    title?: string;
    content?: string;
    isVerifiedStudent?: boolean;
    createdAt: string;
    user?: { fullName?: string };
  }>;
  hostelAvailable?: boolean;
  boysHostelAvailable?: boolean;
  girlsHostelAvailable?: boolean;
  hostelFee?: string;
  hostelFacilities?: string[];
  messInfo?: string;
  otherFacilities?: string | string[];
  transportAvailable?: boolean;
  scholarshipAvailable?: boolean;
  drccAccepted?: boolean;
  totalFees?: number;
  hasHostel?: boolean;
  featured?: boolean;
  verified?: boolean;
  status?: string;
  createdAt?: string;
  updatedAt?: string;
  seoTitle?: string;
  seoDescription?: string;
  seoKeywords?: string[];
  gallery?: Array<{
    id: string;
    imageUrl: string;
    caption?: string;
    category?: string;
    sortOrder?: number;
    isCover?: boolean;
  }>;
  galleries?: Array<{
    id: string;
    imageUrl: string;
    caption?: string;
    category?: string;
    sortOrder?: number;
    isCover?: boolean;
  }>;
  studyMaterials?: Array<{
    id: string;
    title: string;
    subject?: string;
    stream?: string;
    fileUrl: string;
    downloads?: number;
  }>;
  courses?: Array<{
    id: string;
    name: string;
    duration: string;
    seats?: number;
    totalFees?: number;
    semesterFees?: number;
    applicationFee?: number;
    fees?: string | number;
    level?: string;
    category?: string;
    specialization?: string;
    eligibility?: string;
    scholarshipInfo?: string;
    entranceExam?: string;
    careerScope?: string;
    averageSalary?: number;
    mode?: string;
    description?: string;
    status?: string;
    branches?: any[];
  }>;
  StudyMaterial?: Array<{
    id: string;
    title: string;
    slug: string;
    materialType: string;
    category: string;
    subject?: string;
    fileUrl?: string;
    downloadCount?: number;
    premium?: boolean;
  }>;
  _count?: {
    applications?: number;
    courses?: number;
    gallery?: number;
    StudyMaterial?: number;
  };
}

export interface CollegeQueryParams {
  page?: number;
  limit?: number;
  q?: string;
  state?: string;
  city?: string;
  type?: string;
  featured?: boolean;
  budgetMin?: number;
  budgetMax?: number;
  placementMin?: number;
  ownership?: string;
  hostel?: boolean;
  drccAccepted?: boolean;
  status?: string;
  courseMasterId?: string;
}

export interface CollegeOption {
  id: string;
  name: string;
  slug: string;
  city: string;
  state: string;
}

export const collegesApi = {
  findAll: (params?: CollegeQueryParams) => 
    api.get<{ data: College[]; total: number }>("/colleges", { params }),

  getOptions: async (params?: { q?: string; state?: string }): Promise<CollegeOption[]> => {
    try {
      const res = await api.get<{ data: CollegeOption[]; total: number } | CollegeOption[]>(
        "/colleges/options",
        { params },
      );
      if (Array.isArray(res.data)) return res.data;
      if (Array.isArray(res.data?.data)) return res.data.data;
    } catch {
      // Fallback for older API deployments without /colleges/options
    }
    const fallbackRes = await api.get<{ data: College[]; total: number }>("/colleges", {
      params: { limit: 2000, ...(params || {}) },
    });
    const list = fallbackRes?.data?.data;
    return Array.isArray(list) ? list : [];
  },

  findById: (id: string) => 
    api.get<College>(`/colleges/${id}`),

  compare: (ids: string[]) =>
    api.get<any[]>("/colleges/compare", { params: { ids: ids.join(',') } }),
};
