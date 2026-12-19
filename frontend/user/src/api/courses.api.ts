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
  studentCreditCardAvailable?: boolean;
  studentCreditCardStates?: string[];
  studentCreditCardNote?: string | null;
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
  studentCreditCardAvailable?: boolean;
  studentCreditCardStates?: string[];
  studentCreditCardNote?: string | null;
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
  programmeType?: string | null;
  brochureUrl?: string | null;
  introVideoUrl?: string | null;
  highlights?: Array<{ title: string; description?: string; icon?: string }>;
  accreditations?: string[];
  rankingHighlights?: Array<{ agency: string; rank: string; year?: string; scope?: string }>;
  electivesOffered?: string[];
  studyAbroadOptions?: string | null;
  peos?: Array<{ code?: string; title?: string; description: string }>;
  programOutcomes?: Array<{ title: string; description?: string }>;
  programSpecificOutcomes?: Array<{ title: string; description?: string }>;
  careerProspects?: { primary?: string; secondary?: string; tertiary?: string } | null;
  placementHighlights?: { highestPackage?: string; averageTop10Package?: string; dreamOffers?: string; totalRecruiters?: string; reportUrl?: string } | null;
  researchHighlights?: { publications?: string; patents?: string; conferences?: string; citations?: string; studentAchievements?: string[] } | null;
  feeBreakdown?: { uniformFee?: string; securityDeposit?: string; feeLockNote?: string; paymentModes?: string } | null;
  scholarshipSlabs?: Array<{ category: string; cutoffOrCriteria: string; waiverText: string; netFeeNote?: string }>;
  annualMetrics: CourseAnnualMetric[];
  dataSources: CourseDataSource[];
  recommendedColleges: RecommendedCollegeOffering[];
  relatedCourses: Course[];
  studentCreditCardAvailable?: boolean;
  studentCreditCardStates?: string[];
  studentCreditCardNote?: string | null;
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
  popular?: boolean;
  creditCardAvailable?: boolean;
  creditCardState?: string;
  biharCreditCard?: boolean;
  educationLevel?: string;
  stream?: string;
  entryType?: string;
  feeRange?: string;
  minBudget?: number;
  maxBudget?: number;
  duration?: string;
  sortBy?: string;
  sortOrder?: string;
}

const isHttp404 = (err: unknown) =>
  (err as { response?: { status?: number } })?.response?.status === 404;

const buildFallbackSlug = (name: string) =>
  (name || "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)+/g, "") || "course";

const normalizeFallbackKey = (name?: string, level?: string) => {
  const cleanName = (name || "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/\b(cse)\b/g, "computer science and engineering")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
  return `${cleanName}::${(level || "UG").toUpperCase()}`;
};

const getTargetCourseLevelsForEducation = (educationLevel?: string): string[] | null => {
  if (!educationLevel) return null;
  const lvl = educationLevel.trim().toLowerCase();
  if (!lvl || lvl === "other") return null;

  if (lvl.includes("10") || lvl === "tenth" || lvl === "matric") {
    return ["DIPLOMA", "CERTIFICATE"];
  }
  if (lvl.includes("12") || lvl === "twelfth" || lvl === "10+2") {
    return ["UG", "DIPLOMA", "CERTIFICATE", "INTEGRATED"];
  }
  if (lvl.includes("diploma") || lvl === "polytechnic") {
    return ["UG", "DIPLOMA", "CERTIFICATE", "INTEGRATED"];
  }
  if (lvl.includes("postgrad") || lvl === "pg" || lvl.includes("master") || lvl.includes("doctor")) {
    return ["PHD", "PG", "CERTIFICATE"];
  }
  if (lvl.includes("undergrad") || lvl === "ug" || lvl.includes("graduat")) {
    return ["PG", "CERTIFICATE"];
  }
  return null;
};

const getEligibleCategoriesForStream = (stream?: string, educationLevel?: string): string[] | null => {
  if (!stream) return null;
  const st = stream.trim().toLowerCase();
  if (
    !st ||
    st === "all" ||
    st === "all_streams" ||
    st === "other" ||
    st === "not applicable" ||
    st === "general" ||
    st === "general / all subjects"
  ) {
    return null;
  }

  if (st.includes("pcb") && !st.includes("pcmb")) {
    return [
      "MEDICAL", "PHARMACY", "NURSING", "AGRICULTURE", "SCIENCE", "COMPUTER_APPLICATIONS",
      "MANAGEMENT", "LAW", "HOTEL_MANAGEMENT", "DESIGN", "EDUCATION", "COMMERCE", "ARTS",
    ];
  }

  if (st.includes("pcm") && !st.includes("pcmb")) {
    return [
      "ENGINEERING", "COMPUTER_APPLICATIONS", "SCIENCE", "PHARMACY", "AGRICULTURE",
      "MANAGEMENT", "LAW", "COMMERCE", "ARTS", "DESIGN", "HOTEL_MANAGEMENT", "EDUCATION",
    ];
  }

  if (st === "science" || st.includes("pcmb") || st.includes("science (")) {
    if (st.includes("b.sc")) {
      return ["SCIENCE", "COMPUTER_APPLICATIONS", "AGRICULTURE", "MANAGEMENT", "EDUCATION", "LAW"];
    }
    return [
      "ENGINEERING", "MEDICAL", "SCIENCE", "COMPUTER_APPLICATIONS", "PHARMACY", "NURSING",
      "AGRICULTURE", "MANAGEMENT", "LAW", "DESIGN", "HOTEL_MANAGEMENT", "EDUCATION", "COMMERCE", "ARTS",
    ];
  }

  if (st.includes("commerce without maths")) {
    return [
      "COMMERCE", "MANAGEMENT", "LAW", "HOTEL_MANAGEMENT", "DESIGN", "EDUCATION", "ARTS",
    ];
  }

  if (st.includes("commerce") || st.includes("b.com") || st.includes("bba") || st.includes("bms")) {
    return [
      "COMMERCE", "MANAGEMENT", "LAW", "COMPUTER_APPLICATIONS",
      "HOTEL_MANAGEMENT", "DESIGN", "EDUCATION", "ARTS",
    ];
  }

  if (st.includes("art") || st.includes("humanit") || st.startsWith("ba")) {
    return [
      "ARTS", "LAW", "MANAGEMENT", "HOTEL_MANAGEMENT",
      "DESIGN", "EDUCATION", "COMMERCE", "COMPUTER_APPLICATIONS",
    ];
  }

  if (st.includes("vocational") || st.includes("agriculture")) {
    return [
      "AGRICULTURE", "DESIGN", "HOTEL_MANAGEMENT", "MANAGEMENT",
      "ARTS", "COMMERCE", "COMPUTER_APPLICATIONS", "EDUCATION", "OTHER",
    ];
  }

  if (st.includes("engineering") || st.includes("polytechnic") || st.includes("b.tech") || st.includes("b.e.")) {
    const lvlLower = (educationLevel || "").toLowerCase();
    const isGrad = lvlLower.includes("undergrad") || lvlLower.includes("postgrad");
    return isGrad
      ? ["ENGINEERING", "COMPUTER_APPLICATIONS", "MANAGEMENT", "SCIENCE", "DESIGN"]
      : ["ENGINEERING", "COMPUTER_APPLICATIONS", "DESIGN", "SCIENCE"];
  }

  if (st.includes("medical") || st.includes("paramedical") || st.includes("nursing") || st.includes("mbbs") || st.includes("bds") || st.includes("ayush")) {
    return ["MEDICAL", "PHARMACY", "NURSING", "SCIENCE", "MANAGEMENT"];
  }

  if (st.includes("pharmacy") || st.includes("b.pharm")) {
    return ["PHARMACY", "MEDICAL", "SCIENCE", "MANAGEMENT"];
  }

  if (st.includes("management") || st.includes("business")) {
    return ["MANAGEMENT", "COMMERCE", "HOTEL_MANAGEMENT", "LAW"];
  }

  if (st.includes("computer") || st.includes("bca") || st.includes("b.sc cs") || st.includes(" it")) {
    return ["COMPUTER_APPLICATIONS", "ENGINEERING", "SCIENCE", "MANAGEMENT"];
  }

  if (st.includes("law") || st.includes("ll.b") || st.includes("llb")) {
    return ["LAW", "MANAGEMENT", "ARTS"];
  }

  if (st.includes("hotel") || st.includes("hospitality")) {
    return ["HOTEL_MANAGEMENT", "MANAGEMENT"];
  }

  if (st.includes("design") || st.includes("fashion") || st.includes("b.des") || st.includes("bfa") || st.includes("media")) {
    return ["DESIGN", "ARTS", "MANAGEMENT"];
  }

  if (st.includes("education") || st.includes("teaching")) {
    return ["EDUCATION", "ARTS", "SCIENCE"];
  }

  return null;
};

const parseFeeInRupeesFromCourse = (c: any): number | null => {
  const f = typeof c.totalFees === "number" ? c.totalFees : Number(c.totalFees);
  return Number.isFinite(f) && f > 0 ? f : null;
};

const matchesCategoryFilter = (c: any, category: string): boolean => {
  const cat = category.trim().toUpperCase().replace(/[\s-]+/g, "_");
  if (!cat || cat === "ALL") return true;
  const cCat = String(c.category || "").toUpperCase();
  const cLevel = String(c.level || "").toUpperCase();
  const cName = String(c.name || "").toLowerCase();
  const aliasMap: Record<string, string> = {
    SCIENCES: "SCIENCE",
    HOMEOPATH: "HOMEOPATHY",
    HOSPITALITY: "HOTEL_MANAGEMENT",
  };
  const resolved = aliasMap[cat] || cat;
  if (resolved === "POLYTECHNIC") {
    return (
      cLevel === "DIPLOMA" ||
      cName.includes("diploma") ||
      cName.includes("polytechnic")
    );
  }
  if (cCat === resolved) return true;
  if (resolved === "ENGINEERING") {
    return (
      cCat === "COMPUTER_APPLICATIONS" ||
      /\bb\.?\s*tech\b|\bm\.?\s*tech\b|\bb\.?\s*e\.?\b|\bbca\b|\bmca\b/i.test(cName)
    );
  }
  return false;
};

const matchesFeeRangeFilter = (fees: number[], feeRange: string): boolean => {
  const fr = feeRange.toLowerCase();
  if (!fr || fr === "all fees") return true;
  if (fees.length === 0) return false;
  if (fr.includes("under")) return fees.some((f) => f < 100000);
  if (fr.includes("1l") && fr.includes("3l")) return fees.some((f) => f >= 100000 && f <= 300000);
  if (fr.includes("3l") && fr.includes("5l")) return fees.some((f) => f > 300000 && f <= 500000);
  if (fr.includes("above")) return fees.some((f) => f > 500000);
  return true;
};

const matchesDurationFilter = (durationStr: string, durationType: string | undefined, filterDur: string): boolean => {
  const fd = filterDur.toLowerCase();
  if (!fd || fd === "all duration") return true;
  const m = String(durationStr || "").match(/(\d+(?:\.\d+)?)/);
  const num = m ? parseFloat(m[1]) : 0;
  const years = String(durationType || "").toUpperCase() === "MONTHS" ? num / 12 : num;
  if (fd.startsWith("1")) return years > 0 && years <= 1.5;
  if (fd.startsWith("2")) return years > 1.5 && years <= 2.5;
  if (fd.startsWith("3")) return years > 2.5 && years <= 3.5;
  if (fd.startsWith("4")) return years > 3.5;
  return true;
};

let legacyCoursesCache: { ts: number; data: any[] } | null = null;
let legacyCollegesCache: { ts: number; map: Map<string, any> } | null = null;

async function fetchLegacyAllCourses(): Promise<any[]> {
  if (legacyCoursesCache && Date.now() - legacyCoursesCache.ts < 15_000) {
    return legacyCoursesCache.data;
  }
  const res = await api.get<CourseListResponse>("/courses", { params: { page: 1, limit: 500 } });
  const rows = Array.isArray(res.data?.data) ? res.data.data : [];
  legacyCoursesCache = { ts: Date.now(), data: rows };
  return rows;
}

async function fetchLegacyCollegesMap(): Promise<Map<string, any>> {
  if (legacyCollegesCache && Date.now() - legacyCollegesCache.ts < 60_000) {
    return legacyCollegesCache.map;
  }
  const map = new Map<string, any>();
  try {
    const res = await api.get<{ data?: any[] }>("/colleges", { params: { page: 1, limit: 500 } });
    for (const col of res.data?.data || []) {
      if (col?.id) map.set(col.id, col);
    }
  } catch {
    // Non-fatal: fallback to embedded college fields on each offering
  }
  legacyCollegesCache = { ts: Date.now(), map };
  return map;
}

function buildCanonicalGroupsFromLegacy(rawRows: any[], includeDrafts = false) {
  const activeRows = rawRows.filter((c) => {
    const st = String(c.status || "").toUpperCase();
    if (st === "ARCHIVED") return false;
    if (!includeDrafts && st === "DRAFT") return false;
    return true;
  });

  const groupsMap = new Map<
    string,
    {
      master: Course;
      offerings: any[];
      collegeIds: Set<string>;
      fees: number[];
      states: Set<string>;
      collegesPreview: Array<{ id: string; name: string; slug?: string; city: string; state: string; logo?: string }>;
    }
  >();

  for (const c of activeRows) {
    const key = normalizeFallbackKey(c.name, c.level);
    let grp = groupsMap.get(key);
    if (!grp) {
      grp = {
        master: {
          id: c.id,
          courseMasterId: c.courseMasterId || c.id,
          name: c.name,
          slug: buildFallbackSlug(c.name),
          code: c.code,
          category: c.category || "OTHER",
          level: c.level || "UG",
          stream: c.stream,
          specialization: c.specialization,
          degreeType: c.degreeType,
          duration: c.duration || "3",
          durationType: c.durationType || "YEARS",
          mode: c.mode || "FULL_TIME",
          shortDescription: c.description,
          overview: c.description,
          entranceExams: c.entranceExam ? [c.entranceExam] : [],
          eligibilitySummary: c.eligibility,
          eligibility: c.eligibility,
          eligibleLevels: c.eligibleLevels || [],
          eligibleStreams: c.eligibleStreams || [],
          eligibilities: c.eligibilities || [],
          allowOtherBranch: c.allowOtherBranch ?? true,
          branches: c.branches || [],
          careerOverview: c.careerScope,
          careerScope: c.careerScope,
          careerOpportunities: c.careerScope,
          status: "PUBLISHED",
          featured: Boolean(c.featured),
          studentCreditCardAvailable: Boolean(c.studentCreditCardAvailable),
          studentCreditCardStates: Array.isArray(c.studentCreditCardStates) ? c.studentCreditCardStates : [],
          studentCreditCardNote: c.studentCreditCardNote || null,
          offeringCount: 0,
          campusOfferingCount: 0,
          statesCount: 0,
          statesPreview: [],
          collegesPreview: [],
        },
        offerings: [],
        collegeIds: new Set<string>(),
        fees: [],
        states: new Set<string>(),
        collegesPreview: [],
      };
      groupsMap.set(key, grp);
    }

    grp.offerings.push(c);
    grp.master.campusOfferingCount = grp.offerings.length;
    if (c.featured) grp.master.featured = true;
    if (c.studentCreditCardAvailable) grp.master.studentCreditCardAvailable = true;
    if (Array.isArray(c.studentCreditCardStates) && c.studentCreditCardStates.length > 0) {
      grp.master.studentCreditCardStates = Array.from(
        new Set([...(grp.master.studentCreditCardStates || []), ...c.studentCreditCardStates]),
      );
    }
    if (!grp.master.eligibility && c.eligibility) {
      grp.master.eligibility = c.eligibility;
      grp.master.eligibilitySummary = c.eligibility;
    }
    if (!grp.master.careerScope && c.careerScope) {
      grp.master.careerScope = c.careerScope;
      grp.master.careerOverview = c.careerScope;
    }
    if (c.entranceExam && !grp.master.entranceExams?.includes(c.entranceExam)) {
      grp.master.entranceExams = [...(grp.master.entranceExams || []), c.entranceExam];
    }

    const fee = parseFeeInRupeesFromCourse(c);
    if (fee !== null) grp.fees.push(fee);

    if (c.college?.id && !grp.collegeIds.has(c.college.id)) {
      grp.collegeIds.add(c.college.id);
      if (c.college.state) grp.states.add(c.college.state);
      grp.collegesPreview.push({
        id: c.college.id,
        name: c.college.name,
        slug: c.college.slug,
        city: c.college.city || "",
        state: c.college.state || "",
        logo: c.college.logo,
      });
    }
  }

  return Array.from(groupsMap.values()).map((g) => {
    g.master.offeringCount = g.collegeIds.size || g.offerings.length;
    g.master.minFee = g.fees.length ? Math.min(...g.fees) : null;
    g.master.maxFee = g.fees.length ? Math.max(...g.fees) : null;
    g.master.statesPreview = grpStates(g.states);
    g.master.statesCount = g.states.size;
    g.master.collegesPreview = g.collegesPreview.slice(0, 6);
    return g;
  });
}

function grpStates(s: Set<string>) {
  return Array.from(s).filter(Boolean);
}

function resolveCanonicalGroupFromLegacy(allLegacy: any[], idOrSlug: string) {
  const publishedGroups = buildCanonicalGroupsFromLegacy(allLegacy, false);
  const direct = publishedGroups.find(
    (g) =>
      g.master.slug === idOrSlug ||
      g.master.id === idOrSlug ||
      g.offerings.some((o) => o.id === idOrSlug || o.slug === idOrSlug),
  );
  if (direct) return { targetGroup: direct, allGroups: publishedGroups };

  // Also resolve if idOrSlug belonged to a DRAFT/legacy offering that maps to a published canonical course
  const rawMatch = allLegacy.find((o) => o.id === idOrSlug || o.slug === idOrSlug);
  if (rawMatch) {
    const key = normalizeFallbackKey(rawMatch.name, rawMatch.level);
    const matchedPublished = publishedGroups.find(
      (g) => normalizeFallbackKey(g.master.name, g.master.level) === key,
    );
    if (matchedPublished) {
      return { targetGroup: matchedPublished, allGroups: publishedGroups };
    }
    const allGroups = buildCanonicalGroupsFromLegacy(allLegacy, true);
    const draftGroup = allGroups.find(
      (g) => normalizeFallbackKey(g.master.name, g.master.level) === key,
    );
    if (draftGroup) {
      return { targetGroup: draftGroup, allGroups: publishedGroups };
    }
  }

  return { targetGroup: undefined, allGroups: publishedGroups };
}

export const coursesApi = {
  findAll: async (params?: CourseQueryParams): Promise<CourseListResponse> => {
    const res = await api.get<CourseListResponse>("/courses", { params });
    const payload = res.data;
    const rows = payload?.data || [];

    // When backend serves raw college offerings instead of deduplicated CourseMasters
    // (identified by presence of `collegeId` and absence of `offeringCount`),
    // deduplicate canonically so the public catalog always displays one card per course.
    let isLegacyResponse =
      !params?.collegeId &&
      rows.length > 0 &&
      ("collegeId" in rows[0]) &&
      typeof rows[0].offeringCount !== "number";

    // Also handle stale backend filtering strictly on empty eligibleLevels/eligibleStreams:
    // if server returned 0 courses for educationLevel/stream, fetch canonical/legacy list once and match cleanly.
    if (!isLegacyResponse && !params?.collegeId && rows.length === 0 && (params?.educationLevel || params?.stream)) {
      const probe = await fetchLegacyAllCourses();
      if (probe.length > 0) {
        isLegacyResponse = true;
      }
    }

    if (!isLegacyResponse) {
      return payload;
    }

    const allLegacy = await fetchLegacyAllCourses();
    const alreadyCanonical =
      allLegacy.length > 0 &&
      !("collegeId" in allLegacy[0]) &&
      typeof allLegacy[0].offeringCount === "number";

    const groups = alreadyCanonical
      ? allLegacy.map((m: any) => ({
          master: m as Course,
          offerings: [] as any[],
          fees: [m.minFee, m.maxFee, m.totalFees].filter((n: any) => typeof n === "number" && n > 0),
          collegesPreview: m.collegesPreview || [],
        }))
      : buildCanonicalGroupsFromLegacy(allLegacy);

    const filtered = groups.filter((g) => {
      const m = g.master;
      if (params?.featured !== undefined && Boolean(m.featured) !== Boolean(params.featured)) {
        return false;
      }
      if (params?.popular && !m.featured) {
        return false;
      }
      if (params?.creditCardAvailable && !m.studentCreditCardAvailable && !(m.studentCreditCardStates || []).length) {
        return false;
      }
      const ccTargetState = params?.biharCreditCard ? "bihar" : params?.creditCardState?.trim().toLowerCase();
      if (ccTargetState && ccTargetState !== "all") {
        const states = (m.studentCreditCardStates || []).map((s: string) => s.trim().toLowerCase());
        if (!states.includes(ccTargetState)) return false;
      }
      if (params?.minBudget !== undefined || params?.maxBudget !== undefined) {
        const feesList = g.fees.length > 0 ? g.fees : (m.indicativeTuitionFee ? [Number(m.indicativeTuitionFee)] : []);
        if (feesList.length === 0) return false;
        const fits = feesList.some((f) => {
          if (params.minBudget !== undefined && f < params.minBudget) return false;
          if (params.maxBudget !== undefined && f > params.maxBudget) return false;
          return true;
        });
        if (!fits) return false;
      }
      if (params?.level && params.level !== "ALL" && m.level !== params.level) {
        return false;
      }
      if (params?.mode && params.mode !== "ALL" && m.mode !== params.mode) {
        return false;
      }
      if (params?.category && !matchesCategoryFilter(m, params.category)) {
        return false;
      }
      if (params?.feeRange && !matchesFeeRangeFilter(g.fees, params.feeRange)) {
        return false;
      }
      if (params?.duration && !matchesDurationFilter(m.duration, m.durationType, params.duration)) {
        return false;
      }
      if (params?.educationLevel) {
        const targetLevels = getTargetCourseLevelsForEducation(params.educationLevel);
        const hasExplicitLvl =
          (m.eligibleLevels || []).includes(params.educationLevel) ||
          (m.eligibilities || []).some((e) => e.educationLevel === params.educationLevel);
        const matchesCourseLevel =
          !targetLevels || targetLevels.includes(String(m.level || "UG").toUpperCase());
        if (!hasExplicitLvl && !matchesCourseLevel) return false;
      }
      if (params?.stream) {
        const stLower = params.stream.toLowerCase();
        const hasExplicitStream =
          m.stream?.toLowerCase() === stLower ||
          (m.eligibleStreams || []).some((s) => s.toLowerCase() === stLower) ||
          (m.eligibilities || []).some((e) => (e.stream || "").toLowerCase() === stLower);
        const eligibleCats = getEligibleCategoriesForStream(params.stream, params.educationLevel);
        const matchesCategory =
          !eligibleCats || eligibleCats.includes(String(m.category || "OTHER").toUpperCase());
        if (!hasExplicitStream && !matchesCategory) return false;
      }
      if (params?.q && params.q.trim()) {
        const kw = params.q.trim().toLowerCase();
        const hitMaster =
          m.name.toLowerCase().includes(kw) ||
          (m.shortDescription || "").toLowerCase().includes(kw) ||
          (m.eligibility || "").toLowerCase().includes(kw) ||
          (m.careerScope || "").toLowerCase().includes(kw);
        const hitCollege = g.collegesPreview.some(
          (col) =>
            col.name.toLowerCase().includes(kw) ||
            col.city.toLowerCase().includes(kw) ||
            col.state.toLowerCase().includes(kw),
        );
        if (!hitMaster && !hitCollege) return false;
      }
      return true;
    });

    filtered.sort((a, b) => {
      if (a.master.featured !== b.master.featured) {
        return a.master.featured ? -1 : 1;
      }
      const diff = (b.master.offeringCount || 0) - (a.master.offeringCount || 0);
      return diff !== 0 ? diff : a.master.name.localeCompare(b.master.name);
    });

    const page = Math.max(1, params?.page || 1);
    const limit = Math.max(1, params?.limit || 20);
    const total = filtered.length;
    const totalPages = Math.max(1, Math.ceil(total / limit));
    const paged = filtered.slice((page - 1) * limit, page * limit).map((g) => g.master);

    return {
      data: paged,
      total,
      page,
      limit,
      totalPages,
    };
  },

  findById: async (id: string): Promise<Course> => {
    const res = await api.get<Course>(`/courses/${id}`);
    return res.data;
  },

  findMasterDetail: async (
    idOrSlug: string,
    prefs?: { state?: string; city?: string; budgetMax?: number; ownership?: string },
  ): Promise<CourseMasterDetail> => {
    try {
      const res = await api.get<CourseMasterDetail>(
        `/courses/masters/${encodeURIComponent(idOrSlug)}`,
        { params: prefs },
      );
      return res.data;
    } catch (err) {
      if (!isHttp404(err)) throw err;

      const [allLegacy, collegesMap] = await Promise.all([
        fetchLegacyAllCourses(),
        fetchLegacyCollegesMap(),
      ]);
      const { targetGroup, allGroups: groups } = resolveCanonicalGroupFromLegacy(allLegacy, idOrSlug);
      if (!targetGroup) throw err;

      const collegesById = new Map<string, RecommendedCollegeOffering>();
      for (const off of targetGroup.offerings) {
        const colBase = off.college;
        if (!colBase?.id) continue;
        const fullCol = { ...colBase, ...(collegesMap.get(colBase.id) || {}) };
        if (prefs?.state && fullCol.state?.toLowerCase() !== prefs.state.toLowerCase()) continue;
        if (prefs?.city && fullCol.city?.toLowerCase() !== prefs.city.toLowerCase()) continue;
        if (
          prefs?.ownership &&
          fullCol.ownership?.toUpperCase() !== prefs.ownership.toUpperCase() &&
          fullCol.type?.toUpperCase() !== prefs.ownership.toUpperCase()
        ) {
          continue;
        }
        const fee = parseFeeInRupeesFromCourse(off);
        if (prefs?.budgetMax && (!fee || fee > prefs.budgetMax)) continue;

        if (!collegesById.has(fullCol.id)) {
          const reasons: string[] = [];
          if (prefs?.state && fullCol.state?.toLowerCase() === prefs.state.toLowerCase()) {
            reasons.push(`Matches preferred state (${fullCol.state})`);
          }
          if (fullCol.nirfRanking) reasons.push(`NIRF Ranked (#${fullCol.nirfRanking})`);
          else if (fullCol.naacGrade) reasons.push(`NAAC ${fullCol.naacGrade} accredited`);
          collegesById.set(fullCol.id, {
            collegeId: fullCol.id,
            offeringCourseId: off.id,
            college: {
              id: fullCol.id,
              name: fullCol.name,
              slug: fullCol.slug || fullCol.id,
              city: fullCol.city || "",
              state: fullCol.state || "",
              logo: fullCol.logo,
              type: fullCol.type,
              ownership: fullCol.ownership,
              rating: fullCol.rating,
              nirfRanking: fullCol.nirfRanking,
              naacGrade: fullCol.naacGrade,
              accreditation: fullCol.accreditation,
              approvals: fullCol.approvals,
              hostelAvailable: fullCol.hostelAvailable,
              placementPercentage: fullCol.placementPercentage,
              averagePackage: fullCol.averagePackage,
              highestPackage: fullCol.highestPackage,
            },
            annualFees: off.semesterFees ?? fee,
            totalFees: fee,
            seats: off.seats ?? null,
            eligibility: off.eligibility ?? null,
            entranceExam: off.entranceExam ?? null,
            duration: off.duration,
            mode: off.mode,
            campuses: [],
            score: (fullCol.rating || 4) * 10,
            reasons,
          });
        }
      }

      const m = targetGroup.master;
      const relatedCourses = groups
        .filter((g) => g.master.slug !== m.slug && g.master.category === m.category)
        .slice(0, 6)
        .map((g) => g.master);

      return {
        ...m,
        syllabus: targetGroup.offerings[0]?.syllabus || [],
        coreSubjects: targetGroup.offerings[0]?.syllabus || [],
        recommendedColleges: Array.from(collegesById.values()).slice(0, 8),
        relatedCourses,
        annualMetrics: [],
        dataSources: [],
        faqs: [
          {
            question: `How many colleges on Swayam Admission offer ${m.name}?`,
            answer: `${m.offeringCount || 1} published colleges currently list ${m.name} across ${m.statesCount || 1} state(s). Click Find Colleges to compare fees, eligibility, and admission options.`,
          },
          {
            question: `What is the typical eligibility for ${m.name}?`,
            answer: m.eligibilitySummary || "Eligibility varies slightly by college and regulatory council.",
          },
        ],
        intelligenceAvailability: {
          hasCareerData: Boolean(m.careerOverview || m.careerScope),
          hasCurriculumData: (targetGroup.offerings[0]?.syllabus || []).length > 0,
          hasVerifiedEnrollmentMetrics: false,
          hasVerifiedPlacementMetrics: false,
          hasVerifiedSalaryMetrics: false,
        },
      };
    }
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
    try {
      const res = await api.get<FindCollegesForCourseResponse>(
        `/courses/masters/${encodeURIComponent(idOrSlug)}/colleges`,
        { params },
      );
      return res.data;
    } catch (err) {
      if (!isHttp404(err)) throw err;

      const [allLegacy, collegesMap] = await Promise.all([
        fetchLegacyAllCourses(),
        fetchLegacyCollegesMap(),
      ]);
      const { targetGroup } = resolveCanonicalGroupFromLegacy(allLegacy, idOrSlug);
      if (!targetGroup) throw err;

      const groupedColleges = new Map<string, FindCollegesForCourseResponse["data"][number]>();
      for (const off of targetGroup.offerings) {
        const colBase = off.college;
        if (!colBase?.id) continue;
        const fullCol = { ...colBase, ...(collegesMap.get(colBase.id) || {}) };

        if (params?.state && fullCol.state?.toLowerCase() !== params.state.toLowerCase()) continue;
        if (params?.city && fullCol.city?.toLowerCase() !== params.city.toLowerCase()) continue;
        if (params?.type && fullCol.type?.toUpperCase() !== params.type.toUpperCase()) continue;
        if (
          params?.ownership &&
          fullCol.ownership?.toUpperCase() !== params.ownership.toUpperCase()
        ) {
          continue;
        }
        if (params?.mode && params.mode !== "ALL" && off.mode !== params.mode) continue;
        if (params?.hasSeats && !(typeof off.seats === "number" && off.seats > 0)) continue;
        const fee = parseFeeInRupeesFromCourse(off);
        if (params?.feeMin !== undefined && (fee === null || fee < params.feeMin)) continue;
        if (params?.feeMax !== undefined && (fee === null || fee > params.feeMax)) continue;
        if (
          params?.entranceExam &&
          !(off.entranceExam || "").toLowerCase().includes(params.entranceExam.toLowerCase())
        ) {
          continue;
        }
        if (params?.q && params.q.trim()) {
          const kw = params.q.trim().toLowerCase();
          const hit =
            fullCol.name?.toLowerCase().includes(kw) ||
            fullCol.city?.toLowerCase().includes(kw) ||
            fullCol.state?.toLowerCase().includes(kw);
          if (!hit) continue;
        }

        const existing = groupedColleges.get(fullCol.id);
        if (!existing) {
          groupedColleges.set(fullCol.id, {
            college: {
              id: fullCol.id,
              name: fullCol.name,
              slug: fullCol.slug || fullCol.id,
              city: fullCol.city || "",
              state: fullCol.state || "",
              logo: fullCol.logo,
              type: fullCol.type,
              ownership: fullCol.ownership,
              rating: fullCol.rating,
              nirfRanking: fullCol.nirfRanking,
              naacGrade: fullCol.naacGrade,
              accreditation: fullCol.accreditation,
              approvals: fullCol.approvals,
              hostelAvailable: fullCol.hostelAvailable,
              placementPercentage: fullCol.placementPercentage,
              averagePackage: fullCol.averagePackage,
              highestPackage: fullCol.highestPackage,
              admissionProcess: fullCol.admissionProcess,
            },
            primaryCourseId: off.id,
            courseName: off.name,
            courseMasterId: targetGroup.master.id,
            totalFees: fee,
            semesterFees: off.semesterFees ?? null,
            duration: off.duration || targetGroup.master.duration,
            durationType: off.durationType || targetGroup.master.durationType || "YEARS",
            mode: off.mode || "FULL_TIME",
            seats: off.seats ?? null,
            eligibility: off.eligibility || null,
            entranceExam: off.entranceExam || null,
            cutoffInfo: off.cutoffInfo || null,
            campuses: off.campus ? [off.campus] : [],
            variantsCount: 1,
          });
        } else {
          existing.variantsCount += 1;
          if (fee !== null && (!existing.totalFees || fee < existing.totalFees)) {
            existing.totalFees = fee;
          }
          if (typeof off.seats === "number") {
            existing.seats = (existing.seats || 0) + off.seats;
          }
        }
      }

      const list = Array.from(groupedColleges.values());
      const sortBy = params?.sortBy || "rating";
      list.sort((a, b) => {
        if (sortBy === "feeAsc") {
          return (a.totalFees ?? Number.MAX_SAFE_INTEGER) - (b.totalFees ?? Number.MAX_SAFE_INTEGER);
        }
        if (sortBy === "feeDesc") {
          return (b.totalFees ?? -1) - (a.totalFees ?? -1);
        }
        if (sortBy === "name") {
          return a.college.name.localeCompare(b.college.name);
        }
        if (sortBy === "ranking") {
          return (a.college.nirfRanking ?? 99999) - (b.college.nirfRanking ?? 99999);
        }
        return (b.college.rating ?? 0) - (a.college.rating ?? 0);
      });

      const page = Math.max(1, params?.page || 1);
      const limit = Math.max(1, params?.limit || 20);
      const total = list.length;
      const totalPages = Math.max(1, Math.ceil(total / limit));
      const paged = list.slice((page - 1) * limit, page * limit);

      return {
        courseMaster: {
          id: targetGroup.master.id,
          name: targetGroup.master.name,
          slug: targetGroup.master.slug,
          level: targetGroup.master.level,
          category: targetGroup.master.category,
          duration: targetGroup.master.duration,
          durationType: targetGroup.master.durationType || "YEARS",
          entranceExams: targetGroup.master.entranceExams || [],
          eligibilitySummary: targetGroup.master.eligibilitySummary,
        },
        data: paged,
        total,
        page,
        limit,
        totalPages,
      };
    }
  },

  compareMasters: async (ids: string[]): Promise<Course[]> => {
    try {
      const res = await api.get<Course[]>("/courses/masters/compare", {
        params: { ids: ids.join(",") },
      });
      return res.data;
    } catch (err) {
      if (!isHttp404(err)) throw err;
      const allLegacy = await fetchLegacyAllCourses();
      const groups = buildCanonicalGroupsFromLegacy(allLegacy);
      return groups
        .filter((g) => ids.includes(g.master.id) || ids.includes(g.master.slug))
        .map((g) => g.master);
    }
  },

  getBranches: async (courseId: string): Promise<CourseBranchResponse> => {
    if (!courseId || courseId === "OTHER" || courseId.startsWith("catalog-course::")) {
      return { data: [], total: 0, allowOtherBranch: true };
    }
    try {
      const res = await api.get<CourseBranchResponse>(`/courses/${courseId}/branches`);
      return res.data;
    } catch {
      return { data: [], total: 0, allowOtherBranch: true };
    }
  },

  getStreams: async (educationLevel?: string): Promise<{ success: boolean; data: string[] }> => {
    const res = await api.get<{ success: boolean; data: string[] }>("/courses/streams", {
      params: { educationLevel },
    });
    return res.data;
  },
};


