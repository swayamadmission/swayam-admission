import api from "./axios";

export interface CourseEligibility {
  id: string;
  courseId: string;
  educationLevel: string;
  stream?: string | null;
  entryType: string;
  lateralEntry: boolean;
  status: string;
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

export interface CourseBranchResponse {
  data: CourseBranch[];
  total: number;
  allowOtherBranch?: boolean;
}

export interface Course {
  id: string;
  courseMasterId?: string;
  name: string;
  slug: string;
  code?: string;
  category: string;
  level: string;
  stream?: string;
  specialization?: string;
  degreeType?: string;
  duration: string;
  durationType?: string;
  mode?: string;
  shortDescription?: string;
  overview?: string;
  totalFees?: number;
  semesterFees?: number;
  seats?: number;
  minFee?: number | null;
  maxFee?: number | null;
  indicativeTuitionFee?: number | null;
  offeringCount?: number;
  campusOfferingCount?: number;
  statesCount?: number;
  statesPreview?: string[];
  collegesPreview?: Array<{
    id: string;
    name: string;
    slug?: string;
    city: string;
    state: string;
    logo?: string;
  }>;
  entranceExams?: string[];
  eligibilitySummary?: string;
  eligibility?: string;
  eligibleLevels?: string[];
  eligibleStreams?: string[];
  eligibilities?: CourseEligibility[];
  allowOtherBranch?: boolean;
  branches?: CourseBranch[];
  _count?: {
    branches?: number;
    applications?: number;
  };
  careerOverview?: string;
  careerScope?: string;
  careerOpportunities?: string;
  careerPaths?: string[];
  industries?: string[];
  status: string;
  featured?: boolean;
  rating?: number;
  students?: string;
  badge?: string;
  color?: string;
}

export interface CourseJobRole {
  title: string;
  description?: string;
  requiredSkills?: string[];
  certifications?: string[];
  experienceLevel?: string;
  industry?: string;
  entrySalaryRange?: string;
  experiencedSalaryRange?: string;
  source?: string;
}

export interface CourseAnnualMetric {
  id: string;
  courseMasterId: string;
  academicYear: string;
  scope: "INDIA" | "STATE" | "INSTITUTION" | "COMBINED";
  region?: string | null;
  collegeId?: string | null;
  collegeNameOverride?: string | null;
  college?: {
    id: string;
    name: string;
    slug: string;
    city: string;
    state: string;
  } | null;
  enrolledStudents?: number | null;
  graduatesCount?: number | null;
  eligibleGraduates?: number | null;
  studentsPlaced?: number | null;
  placementRate?: number | null;
  highestPackage?: number | null;
  averagePackage?: number | null;
  medianPackage?: number | null;
  entrySalaryMin?: number | null;
  entrySalaryMax?: number | null;
  experiencedSalaryMin?: number | null;
  experiencedSalaryMax?: number | null;
  salaryMeasureType?: string | null;
  govtSalaryNote?: string | null;
  majorRecruiters?: string[];
  sourceName: string;
  sourceUrl?: string | null;
  sourceDocumentUrl?: string | null;
  sourcePublicationDate?: string | null;
  reportingPeriod?: string | null;
  methodologyNotes?: string | null;
  verificationStatus: string;
  verifiedAt?: string | null;
}

export interface CourseDataSource {
  id: string;
  sourceName: string;
  sourceType?: string | null;
  publicationYear?: string | null;
  sourceUrl?: string | null;
  documentUrl?: string | null;
  lastVerifiedDate?: string | null;
  methodologyNotes?: string | null;
  limitations?: string | null;
  verificationStatus: string;
}

export interface RecommendedCollegeOffering {
  collegeId: string;
  offeringCourseId: string;
  college: {
    id: string;
    name: string;
    slug: string;
    city: string;
    state: string;
    logo?: string;
    type?: string;
    ownership?: string;
    rating?: number;
    nirfRanking?: number;
    naacGrade?: string;
    accreditation?: string;
    approvals?: string[];
    hostelAvailable?: boolean;
    placementPercentage?: number;
    averagePackage?: number;
    highestPackage?: number;
  };
  annualFees?: number | null;
  totalFees?: number | null;
  seats?: number | null;
  eligibility?: string | null;
  entranceExam?: string | null;
  duration?: string;
  mode?: string;
  campuses?: string[];
  score?: number;
  reasons?: string[];
}

export interface CourseMasterDetail extends Course {
  language?: string;
  minimumQualification?: string;
  requiredSubjects?: string[];
  minimumMarks?: string;
  examAuthority?: string;
  admissionRoute?: string;
  applicationProcess?: string;
  counsellingProcess?: string;
  reservationNotes?: string;
  documentChecklist?: string[];
  admissionStages?: Array<{ stage: string; description?: string; timeline?: string }>;
  importantDates?: Array<{ event: string; date: string; status?: string }>;
  regulatoryNotes?: string;
  courseStructure?: string;
  semesterDetails?: Array<{ term: string; subjects: string[]; notes?: string }>;
  coreSubjects?: string[];
  syllabus?: string[];
  practicalTraining?: string;
  internshipInfo?: string;
  technicalSkills?: string[];
  professionalSkills?: string[];
  certifications?: string[];
  academicEvidenceUrl?: string;
  governmentOpportunities?: string[];
  privateOpportunities?: string[];
  entrepreneurshipOptions?: string[];
  higherEducationPaths?: string[];
  jobRoles?: CourseJobRole[];
  futureOpportunities?: string;
  feeRangeNote?: string;
  registrationFeeNote?: string;
  examFeeNote?: string;
  hostelCostNote?: string;
  scholarships?: Array<{ name: string; criteria?: string; benefit?: string; url?: string }>;
  educationLoanInfo?: string;
  financialAidNotes?: string;
  relatedCourseSlugs?: string[];
  progressionPathways?: Array<{ title: string; nextCourse?: string; notes?: string }>;
  faqs?: Array<{ question: string; answer: string }>;
  seoTitle?: string;
  seoDescription?: string;
  methodologySummary?: string;
  disclaimer?: string;
  annualMetrics: CourseAnnualMetric[];
  dataSources: CourseDataSource[];
  recommendedColleges: RecommendedCollegeOffering[];
  relatedCourses: Course[];
  intelligenceAvailability?: {
    hasCareerData: boolean;
    hasCurriculumData: boolean;
    hasVerifiedEnrollmentMetrics: boolean;
    hasVerifiedPlacementMetrics: boolean;
    hasVerifiedSalaryMetrics: boolean;
  };
}

export interface FindCollegesForCourseResponse {
  courseMaster: {
    id: string;
    name: string;
    slug: string;
    level: string;
    category: string;
    duration: string;
    durationType: string;
    entranceExams: string[];
    eligibilitySummary?: string;
  };
  data: Array<{
    college: RecommendedCollegeOffering["college"] & {
      admissionProcess?: string;
    };
    primaryCourseId: string;
    courseName: string;
    courseMasterId: string;
    totalFees: number | null;
    semesterFees: number | null;
    duration: string;
    durationType: string;
    mode: string;
    seats: number | null;
    eligibility: string | null;
    entranceExam: string | null;
    cutoffInfo?: string | null;
    campuses: string[];
    variantsCount: number;
  }>;
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface CourseListResponse {
  data: Course[];
  total: number;
  page?: number;
  limit?: number;
  totalPages?: number;
}

export interface CourseQueryParams {
  page?: number;
  limit?: number;
  q?: string;
  category?: string;
  level?: string;
  mode?: string;
  collegeId?: string;
  state?: string;
  status?: string;
  featured?: boolean;
  educationLevel?: string;
  stream?: string;
  entryType?: string;
  feeRange?: string;
  duration?: string;
  sortBy?: string;
  sortOrder?: string;
}

export const coursesApi = {
  findAll: async (params?: CourseQueryParams): Promise<CourseListResponse> => {
    const res = await api.get<CourseListResponse>("/courses", { params });
    return res.data;
  },

  findById: async (id: string): Promise<Course> => {
    const res = await api.get<Course>(`/courses/${id}`);
    return res.data;
  },

  findMasterDetail: async (
    idOrSlug: string,
    prefs?: { state?: string; city?: string; budgetMax?: number; ownership?: string },
  ): Promise<CourseMasterDetail> => {
    const res = await api.get<CourseMasterDetail>(
      `/courses/masters/${encodeURIComponent(idOrSlug)}`,
      { params: prefs },
    );
    return res.data;
  },

  findCollegesForMaster: async (
    idOrSlug: string,
    params?: {
      q?: string;
      state?: string;
      city?: string;
      ownership?: string;
      type?: string;
      feeMin?: number;
      feeMax?: number;
      mode?: string;
      entranceExam?: string;
      hasSeats?: boolean;
      sortBy?: string;
      page?: number;
      limit?: number;
    },
  ): Promise<FindCollegesForCourseResponse> => {
    const res = await api.get<FindCollegesForCourseResponse>(
      `/courses/masters/${encodeURIComponent(idOrSlug)}/colleges`,
      { params },
    );
    return res.data;
  },

  compareMasters: async (ids: string[]): Promise<Course[]> => {
    const res = await api.get<Course[]>("/courses/masters/compare", {
      params: { ids: ids.join(",") },
    });
    return res.data;
  },

  getBranches: async (courseId: string): Promise<CourseBranchResponse> => {
    const res = await api.get<CourseBranchResponse>(`/courses/${courseId}/branches`);
    return res.data;
  },

  getStreams: async (educationLevel?: string): Promise<{ success: boolean; data: string[] }> => {
    const res = await api.get<{ success: boolean; data: string[] }>("/courses/streams", {
      params: { educationLevel },
    });
    return res.data;
  },
};


