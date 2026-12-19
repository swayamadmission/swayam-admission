import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { CreateCourseDto, UpdateCourseDto } from './course.dto';
import { CourseMasterService } from './course-master.service';
import {
  analyzeCanonicalCourse,
  buildStateMatchVariants,
  getEligibleCategoriesForStream,
  getPdfDepartmentsForCourse,
  getStreamFilterAliases,
  getTargetCourseLevelsForEducation,
  inferCourseCategory,
  normalizeStudentCreditCardStates,
  resolveCategoryFilterSpec,
} from './course-canonical.util';
import {
  Prisma,
  CollegeStatus,
  CourseCategory,
  CourseLevel,
  CourseMode,
  CourseDurationType,
  GovernanceRequestStatus,
} from '@prisma/client';

// Full course shape returned by include queries
type CourseWithRelations = Prisma.CourseGetPayload<{
  include: {
    college: {
      select: {
        id: true;
        name: true;
        city: true;
        state: true;
        university: true;
        logo: true;
      };
    };
    courseMaster: {
      select: {
        id: true;
        name: true;
        slug: true;
        stream: true;
        degreeType: true;
      };
    };
    _count: { select: { applications: true } };
  };
}>;

@Injectable()
export class CoursesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
    private readonly courseMasterService: CourseMasterService,
  ) {}

  // ─────────────────────────────────────────────────────────────────────────
  // STREAMS & DISCIPLINES BY EDUCATION LEVEL
  // ─────────────────────────────────────────────────────────────────────────

  async getStreamsByEducationLevel(educationLevel?: string): Promise<string[]> {
    const lvl = (educationLevel || '').trim().toLowerCase();

    if (lvl === '10th') {
      return ['General / All Subjects', 'Matriculation', 'Not Applicable'];
    }

    if (lvl.includes('12') || lvl === 'twelfth' || lvl === '10+2') {
      return [
        'Science PCM',
        'Science PCB',
        'Science PCMB',
        'Commerce with Maths',
        'Commerce without Maths',
        'Arts / Humanities',
        'Vocational / Agriculture',
        'Other',
      ];
    }

    if (lvl === 'diploma') {
      const diplomaCourses = await this.prisma.course.findMany({
        where: {
          status: { not: 'ARCHIVED' },
          OR: [
            { level: 'DIPLOMA' },
            { name: { contains: 'Diploma', mode: 'insensitive' } },
            { name: { contains: 'Polytechnic', mode: 'insensitive' } },
          ],
        },
        include: { branches: true },
      });

      const streamSet = new Set<string>();
      for (const c of diplomaCourses) {
        if (c.branches && c.branches.length > 0) {
          for (const b of c.branches) {
            streamSet.add(b.name);
          }
        }
        const match = c.name.match(/Diploma in (.+)/i);
        if (match && match[1]) {
          streamSet.add(match[1].trim());
        }
      }

      const standardDiplomaDisciplines = [
        'Computer Science & Engineering',
        'Mechanical Engineering',
        'Civil Engineering',
        'Electrical Engineering',
        'Electronics & Communication',
        'Information Technology',
        'Pharmacy (D.Pharm)',
        'Medical Laboratory Technology (DMLT)',
        'Fashion Design & Garment Technology',
        'Management Studies',
        'Other Diploma',
      ];
      for (const s of standardDiplomaDisciplines) {
        streamSet.add(s);
      }

      return Array.from(streamSet);
    }

    if (lvl === 'undergraduate') {
      return [
        'B.Tech / B.E.',
        'BCA / B.Sc CS / IT',
        'B.Com / BBA / BMS / Economics',
        'BA / Humanities / Social Sciences',
        'MBBS / BDS / AYUSH / Nursing / Allied Health',
        'B.Pharm',
        'B.Des / BFA / Media',
        'Hotel Management / Hospitality',
        'Science (B.Sc)',
        'Law (LL.B)',
        'Other',
      ];
    }

    if (lvl === 'postgraduate' || lvl === 'doctorate') {
      return [
        'Engineering & Technology',
        'Management',
        'Computer Applications',
        'Commerce, Accounting & Finance',
        'Science',
        'Arts, Humanities & Social Sciences',
        'Pharmacy',
        'Medical & Allied Health',
        'Law',
        'Design & Media',
        'Education & Teaching',
        'Other',
      ];
    }

    return [
      'Science',
      'Commerce',
      'Arts',
      'Engineering',
      'Computer & IT',
      'Management',
      'Pharmacy',
      'Vocational',
      'Other',
    ];
  }

  // ─────────────────────────────────────────────────────────────────────────
  // DASHBOARD STATS
  // ─────────────────────────────────────────────────────────────────────────

  async getDashboardStats() {
    const [
      totalMasters,
      publishedMasters,
      draftMasters,
      featuredMasters,
      pendingReviewRequests,
      totalOfferings,
      publishedOfferings,
      totalApplications,
      feesAgg,
      collegesOffering,
      mostPopular,
      streamGroups,
    ] = await Promise.all([
      this.prisma.courseMaster.count({ where: { status: { not: 'ARCHIVED' } } }),
      this.prisma.courseMaster.count({ where: { status: 'PUBLISHED' } }),
      this.prisma.courseMaster.count({ where: { status: 'DRAFT' } }),
      this.prisma.courseMaster.count({
        where: { featured: true, status: { not: 'ARCHIVED' } },
      }),
      this.prisma.courseMasterRequest.count({
        where: { status: GovernanceRequestStatus.PENDING },
      }),
      this.prisma.course.count({ where: { status: { not: 'ARCHIVED' } } }),
      this.prisma.course.count({ where: { status: 'PUBLISHED' } }),
      this.prisma.application.count({
        where: {
          OR: [
            { course: { status: { not: 'ARCHIVED' } } },
            { courseMaster: { status: { not: 'ARCHIVED' } } },
          ],
        },
      }),
      this.prisma.course.aggregate({
        _avg: { totalFees: true },
        _max: { totalFees: true },
        _min: { totalFees: true },
        where: { status: 'PUBLISHED', totalFees: { gt: 0 } },
      }),
      this.prisma.college.count({
        where: {
          status: { not: 'ARCHIVED' },
          courses: { some: { status: { in: ['PUBLISHED', 'ACTIVE'] } } },
        },
      }),
      this.prisma.courseMaster.findFirst({
        where: { status: { not: 'ARCHIVED' } },
        orderBy: { offerings: { _count: 'desc' } },
        select: { id: true, name: true, category: true },
      }),
      this.prisma.courseMaster.groupBy({
        by: ['category'],
        where: { status: { not: 'ARCHIVED' } },
        _count: { id: true },
        orderBy: { _count: { id: 'desc' } },
        take: 1,
      }),
    ]);

    return {
      totalCourses: totalMasters,
      totalUniqueCourses: totalMasters,
      activeCourses: publishedMasters,
      publishedCourses: publishedMasters,
      draftCourses: draftMasters,
      pendingReviewRequests,
      featuredCourses: featuredMasters,
      totalOfferings,
      publishedOfferings,
      totalApplications,
      collegesOffering,
      averageFee: Math.round(feesAgg._avg.totalFees ?? 0),
      highestFee: feesAgg._max.totalFees ?? 0,
      lowestFee: feesAgg._min.totalFees ?? 0,
      mostPopularCourse: mostPopular?.name ?? null,
      topCategory: streamGroups[0]?.category ?? null,
    };
  }

  // ─────────────────────────────────────────────────────────────────────────
  // LIST (PUBLIC RETURNS CANONICAL UNIQUE COURSE MASTERS; COLLEGE-SCOPED RETURNS OFFERINGS)
  // ─────────────────────────────────────────────────────────────────────────

  async findAll(filters: {
    q?: string;
    page?: number;
    limit?: number;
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
  }) {
    if (!filters.collegeId) {
      return this.courseMasterService.findPublicMasters({
        q: filters.q,
        page: filters.page,
        limit: filters.limit,
        category: filters.category,
        level: filters.level,
        mode: filters.mode,
        educationLevel: filters.educationLevel,
        stream: filters.stream,
        featured: filters.featured,
        popular: filters.popular,
        creditCardAvailable: filters.creditCardAvailable,
        creditCardState: filters.creditCardState,
        biharCreditCard: filters.biharCreditCard,
        feeRange: filters.feeRange,
        minBudget: filters.minBudget,
        maxBudget: filters.maxBudget,
        duration: filters.duration,
        sortBy: filters.sortBy,
        sortOrder: filters.sortOrder === 'asc' ? 'asc' : 'desc',
      });
    }

    return this.findAllOfferings(filters);
  }

  async findAllOfferings(filters: {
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
    educationLevel?: string;
    stream?: string;
    entryType?: string;
    feeRange?: string;
    minBudget?: number;
    maxBudget?: number;
    duration?: string;
    sortBy?: string;
    sortOrder?: string;
  }) {
    const {
      q,
      page = 1,
      limit = 20,
      category,
      level,
      mode,
      collegeId,
      courseMasterId,
      state,
      status,
      featured,
      popular,
      creditCardAvailable,
      creditCardState,
      biharCreditCard,
      educationLevel,
      stream,
      entryType,
      feeRange,
      minBudget,
      maxBudget,
      duration,
      sortBy = 'createdAt',
      sortOrder = 'desc',
    } = filters;

    const where: Prisma.CourseWhereInput = {
      status: status
        ? status === 'ACTIVE' || status === 'PUBLISHED'
          ? { in: [CollegeStatus.PUBLISHED, CollegeStatus.ACTIVE] }
          : (status as CollegeStatus)
        : { not: CollegeStatus.ARCHIVED },
    };

    if (q) {
      where.OR = [
        { name: { contains: q, mode: 'insensitive' } },
        { description: { contains: q, mode: 'insensitive' } },
        { eligibility: { contains: q, mode: 'insensitive' } },
        { careerScope: { contains: q, mode: 'insensitive' } },
        { college: { name: { contains: q, mode: 'insensitive' } } },
        { college: { university: { contains: q, mode: 'insensitive' } } },
        { college: { state: { contains: q, mode: 'insensitive' } } },
      ];
    }

    const addAndCondition = (cond: Prisma.CourseWhereInput) => {
      if (Array.isArray(where.AND)) {
        where.AND.push(cond);
      } else if (where.AND) {
        where.AND = [where.AND, cond];
      } else {
        where.AND = [cond];
      }
    };

    if (category) {
      const categoryCond = this.buildSectionCategoryFilter(category);
      if (categoryCond) addAndCondition(categoryCond);
    }
    if (feeRange) {
      const feeCond = this.buildFeeRangeFilter(feeRange);
      if (feeCond) addAndCondition(feeCond);
    }
    if (minBudget !== undefined || maxBudget !== undefined) {
      const budgetFilter: Prisma.FloatNullableFilter = { gt: 0 };
      if (minBudget !== undefined && minBudget > 0) budgetFilter.gte = minBudget;
      if (maxBudget !== undefined && maxBudget > 0) budgetFilter.lte = maxBudget;
      addAndCondition({ totalFees: budgetFilter });
    }
    if (creditCardAvailable === true) {
      where.studentCreditCardAvailable = true;
    }
    const effectiveCcState = biharCreditCard === true ? 'Bihar' : creditCardState?.trim();
    if (effectiveCcState && effectiveCcState.toUpperCase() !== 'ALL') {
      const variants = buildStateMatchVariants(effectiveCcState);
      if (variants.length > 0) {
        addAndCondition({ studentCreditCardStates: { hasSome: variants } });
      }
    }
    if (popular === true) {
      where.featured = true;
    }
    if (duration) {
      const durationCond = this.buildDurationFilter(duration);
      if (durationCond) addAndCondition(durationCond);
    }
    if (level) where.level = level as CourseLevel;
    if (mode) where.mode = mode as CourseMode;
    if (collegeId) where.collegeId = collegeId;
    if (courseMasterId) where.courseMasterId = courseMasterId;
    if (state) {
      where.college = { state: { equals: state, mode: 'insensitive' } };
    }
    if (featured !== undefined) where.featured = featured;

    if (educationLevel) {
      const targetLevels = getTargetCourseLevelsForEducation(educationLevel);
      addAndCondition({
        OR: [
          {
            eligibilities: {
              some: {
                educationLevel: { equals: educationLevel, mode: 'insensitive' },
                ...(entryType
                  ? { entryType: { equals: entryType, mode: 'insensitive' } }
                  : {}),
                status: 'ACTIVE',
              },
            },
          },
          {
            eligibleLevels: {
              has: educationLevel,
            },
          },
          ...(targetLevels && targetLevels.length > 0
            ? [{ level: { in: targetLevels } }]
            : []),
        ],
      });
    }

    if (stream && stream !== 'Not Applicable' && stream !== 'Other' && stream !== 'ALL_STREAMS') {
      const streamAliases = getStreamFilterAliases(stream);
      const eligibleCategories = getEligibleCategoriesForStream(stream, educationLevel);
      const streamCondition: Prisma.CourseWhereInput = {
        OR: [
          {
            eligibilities: {
              some: {
                OR: [
                  { stream: { equals: stream, mode: 'insensitive' } },
                  { stream: null },
                ],
                ...(educationLevel
                  ? { educationLevel: { equals: educationLevel, mode: 'insensitive' } }
                  : {}),
                status: 'ACTIVE',
              },
            },
          },
          {
            eligibleStreams: {
              hasSome: streamAliases,
            },
          },
          ...(eligibleCategories && eligibleCategories.length > 0
            ? [{ category: { in: eligibleCategories } }]
            : [{ eligibleStreams: { isEmpty: true } }]),
        ],
      };

      addAndCondition(streamCondition);
    }

    const ORDER_FIELDS: Record<string, Prisma.CourseOrderByWithRelationInput> =
      {
        name: { name: sortOrder as Prisma.SortOrder },
        totalFees: { totalFees: sortOrder as Prisma.SortOrder },
        seats: { seats: sortOrder as Prisma.SortOrder },
        createdAt: { createdAt: sortOrder as Prisma.SortOrder },
        averageSalary: { averageSalary: sortOrder as Prisma.SortOrder },
      };
    const orderBy: Prisma.CourseOrderByWithRelationInput = ORDER_FIELDS[
      sortBy
    ] ?? { createdAt: 'desc' };

    const skip = (page - 1) * limit;

    const [data, total] = await Promise.all([
      this.prisma.course.findMany({
        where,
        skip,
        take: limit,
        orderBy,
        include: {
          college: {
            select: {
              id: true,
              name: true,
              city: true,
              state: true,
              university: true,
              logo: true,
            },
          },
          eligibilities: true,
          courseMaster: {
            select: {
              id: true,
              name: true,
              slug: true,
              stream: true,
              degreeType: true,
            },
          },
          _count: { select: { applications: true, branches: true } },
        },
      }),
      this.prisma.course.count({ where }),
    ]);

    let deduplicated = data;
    if (collegeId) {
      const seenOfferingKeys = new Set<string>();
      deduplicated = data.filter((c) => {
        const key = `${c.collegeId}::${c.courseMasterId || analyzeCanonicalCourse({ name: c.name }).canonicalKey}::${(c.campus || '').trim().toLowerCase()}`;
        if (seenOfferingKeys.has(key)) return false;
        seenOfferingKeys.add(key);
        return true;
      });
    }

    return {
      data: deduplicated,
      total: collegeId ? deduplicated.length : total,
      page,
      limit,
      totalPages: Math.ceil((collegeId ? deduplicated.length : total) / limit),
    };
  }

  private buildSectionCategoryFilter(rawCategory: string): Prisma.CourseWhereInput | null {
    const spec = resolveCategoryFilterSpec(rawCategory);
    const key = rawCategory.trim().toUpperCase().replace(/[\s-]+/g, '_');
    const orList: Prisma.CourseWhereInput[] = [];

    if (spec.enumCategory) {
      orList.push({ category: spec.enumCategory });
    }
    if (key === 'POLYTECHNIC') {
      orList.push({ level: CourseLevel.DIPLOMA });
    }
    for (const kw of spec.keywords) {
      orList.push({ name: { contains: kw, mode: 'insensitive' } });
      orList.push({ specialization: { contains: kw, mode: 'insensitive' } });
    }

    if (orList.length === 0) return null;
    return { OR: orList };
  }

  private buildFeeRangeFilter(rawFeeRange: string): Prisma.CourseWhereInput | null {
    const normalized = rawFeeRange.trim().toLowerCase();
    if (!normalized || normalized === 'all fees') return null;
    if (normalized.includes('under') && normalized.includes('1')) {
      return { totalFees: { gt: 0, lt: 100000 } };
    }
    if (normalized.includes('1l') && normalized.includes('3l')) {
      return { totalFees: { gte: 100000, lte: 300000 } };
    }
    if (normalized.includes('3l') && normalized.includes('5l')) {
      return { totalFees: { gt: 300000, lte: 500000 } };
    }
    if (normalized.includes('above') || normalized.includes('5l+')) {
      return { totalFees: { gt: 500000 } };
    }
    return null;
  }

  private buildDurationFilter(rawDuration: string): Prisma.CourseWhereInput | null {
    const normalized = rawDuration.trim().toLowerCase();
    if (!normalized || normalized === 'all duration') return null;

    if (normalized.startsWith('1 ')) {
      return {
        OR: [
          { duration: { equals: '1' } },
          { duration: { startsWith: '1 ', mode: 'insensitive' } },
          { duration: { startsWith: '1y', mode: 'insensitive' } },
          { duration: { contains: '12 month', mode: 'insensitive' } },
        ],
      };
    }
    if (normalized.startsWith('2 ')) {
      return {
        OR: [
          { duration: { equals: '2' } },
          { duration: { startsWith: '2 ', mode: 'insensitive' } },
          { duration: { startsWith: '2y', mode: 'insensitive' } },
          { duration: { contains: '24 month', mode: 'insensitive' } },
        ],
      };
    }
    if (normalized.startsWith('3 ')) {
      return {
        OR: [
          { duration: { equals: '3' } },
          { duration: { startsWith: '3 ', mode: 'insensitive' } },
          { duration: { startsWith: '3y', mode: 'insensitive' } },
          { duration: { contains: '36 month', mode: 'insensitive' } },
        ],
      };
    }
    if (normalized.startsWith('4')) {
      return {
        OR: [
          { duration: { equals: '4' } },
          { duration: { equals: '5' } },
          { duration: { equals: '6' } },
          { duration: { startsWith: '4', mode: 'insensitive' } },
          { duration: { startsWith: '5', mode: 'insensitive' } },
          { duration: { startsWith: '6', mode: 'insensitive' } },
        ],
      };
    }
    return null;
  }

  // ─────────────────────────────────────────────────────────────────────────
  // FIND BY ID
  // ─────────────────────────────────────────────────────────────────────────

  async findById(id: string) {
    const course = await this.prisma.course.findFirst({
      where: { OR: [{ id }, { slug: id }] },
      include: {
        courseMaster: true,
        college: {
          select: {
            id: true,
            name: true,
            city: true,
            state: true,
            university: true,
            logo: true,
            website: true,
            phone: true,
            email: true,
            naacGrade: true,
            accreditation: true,
            approvals: true,
          },
        },
        branches: {
          where: { status: { not: 'ARCHIVED' } },
          orderBy: [{ order: 'asc' }, { name: 'asc' }],
          select: {
            id: true,
            courseId: true,
            name: true,
            code: true,
            slug: true,
            type: true,
            eligibility: true,
            status: true,
            order: true,
            createdAt: true,
            updatedAt: true,
          },
        },
        eligibilities: {
          where: { status: 'ACTIVE' },
        },
        applications: {
          take: 10,
          orderBy: { createdAt: 'desc' },
          select: {
            id: true,
            applicationId: true,
            status: true,
            createdAt: true,
            user: {
              select: {
                id: true,
                fullName: true,
                email: true,
                mobile: true,
              },
            },
          },
        },
        _count: { select: { applications: true, branches: true } },
      },
    });

    if (!course) {
      return this.courseMasterService.findMasterByIdOrSlug(id);
    }

    return course;
  }

  // ─────────────────────────────────────────────────────────────────────────
  // CREATE
  // ─────────────────────────────────────────────────────────────────────────

  async create(dto: CreateCourseDto, adminId: string) {
    const college = await this.prisma.college.findUnique({
      where: { id: dto.collegeId },
      select: { id: true, name: true },
    });
    if (!college) {
      throw new NotFoundException(`College with id ${dto.collegeId} not found`);
    }

    const baseSlug = dto.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)+/g, '');

    const slug = await this.generateUniqueSlug(baseSlug, dto.collegeId);
    const eligibleLevels = dto.eligibleLevels ?? [];
    const eligibleStreams = dto.eligibleStreams ?? [];
    const inferredCategory = inferCourseCategory(dto.name, dto.category);

    const course = await this.prisma.$transaction(async (tx) => {
      const master = await this.courseMasterService.findOrCreateCanonicalMasterTx(tx, {
        name: dto.name,
        courseMasterId: dto.courseMasterId,
        category: inferredCategory,
        level: dto.level ?? CourseLevel.UG,
        duration: dto.duration ?? '3',
        durationType: dto.durationType ?? CourseDurationType.YEARS,
        mode: dto.mode ?? CourseMode.FULL_TIME,
        specialization: dto.specialization,
        description: dto.description,
        eligibility: dto.eligibility,
        entranceExam: dto.entranceExam,
        syllabus: dto.syllabus ?? [],
        eligibleLevels,
        eligibleStreams,
        careerScope: dto.careerScope,
        enrichMissingFields: false,
        publishMaster: (dto.status ?? CollegeStatus.DRAFT) === CollegeStatus.PUBLISHED,
        allowNewMasterCreation: dto.allowNewMasterCreation ?? true,
      });

      const incomingCampus = (dto.campus || '').trim().toLowerCase();
      const existingInCollege = await tx.course.findMany({
        where: {
          collegeId: dto.collegeId,
          status: { not: CollegeStatus.ARCHIVED },
          OR: [
            { courseMasterId: master.id },
            { name: { equals: dto.name.trim(), mode: 'insensitive' } },
          ],
        },
        select: { id: true, name: true, campus: true },
      });
      const duplicateCourse = existingInCollege.find((c) => {
        const existingCampus = (c.campus || '').trim().toLowerCase();
        return existingCampus === incomingCampus || !existingCampus || !incomingCampus;
      });
      if (duplicateCourse) {
        throw new ConflictException(
          `Course "${duplicateCourse.name}" already exists in this college. Each course can only be listed once per college.`,
        );
      }

      return tx.course.create({
        data: {
          collegeId: dto.collegeId,
          courseMasterId: master.id,
          name: dto.name,
          slug,
          campus: dto.campus,
          academicSession: dto.academicSession,
          programCode: dto.programCode,
          cutoffInfo: dto.cutoffInfo,
          admissionDates: dto.admissionDates,
          placementStats: dto.placementStats,
          outcomeEvidenceUrl: dto.outcomeEvidenceUrl,
          specialization: dto.specialization ?? master.specialization,
          category: inferredCategory,
          level: dto.level ?? master.level,
          duration: dto.duration ?? master.duration ?? '3',
          durationType: dto.durationType ?? master.durationType,
          mode: dto.mode ?? master.mode,
          featured: dto.featured ?? false,
          status: dto.status ?? CollegeStatus.DRAFT,
          eligibleLevels,
          eligibleStreams,
          description: dto.description,
          eligibility: dto.eligibility,
          entranceExam: dto.entranceExam,
          seats: dto.seats,
          syllabus: dto.syllabus ?? [],
          totalFees: dto.totalFees,
          semesterFees: dto.semesterFees,
          careerScope: dto.careerScope,
          averageSalary: dto.averageSalary,
          programmeType: dto.programmeType,
          brochureUrl: dto.brochureUrl,
          introVideoUrl: dto.introVideoUrl,
          degreeType: dto.degreeType,
          stream: dto.stream,
          language: dto.language,
          accreditations: dto.accreditations ?? [],
          rankingHighlights: dto.rankingHighlights ?? [],
          highlights: dto.highlights,
          minimumMarks: dto.minimumMarks,
          requiredSubjects: dto.requiredSubjects ?? [],
          examAuthority: dto.examAuthority,
          admissionRoute: dto.admissionRoute,
          applicationProcess: dto.applicationProcess,
          counsellingProcess: dto.counsellingProcess,
          documentChecklist: dto.documentChecklist ?? [],
          importantDates: dto.importantDates ?? [],
          admissionStages: dto.admissionStages ?? [],
          courseStructure: dto.courseStructure,
          semesterDetails: dto.semesterDetails ?? [],
          electivesOffered: dto.electivesOffered ?? [],
          studyAbroadOptions: dto.studyAbroadOptions,
          peos: dto.peos ?? [],
          programOutcomes: dto.programOutcomes ?? [],
          programSpecificOutcomes: dto.programSpecificOutcomes ?? [],
          practicalTraining: dto.practicalTraining,
          internshipInfo: dto.internshipInfo,
          technicalSkills: dto.technicalSkills ?? [],
          professionalSkills: dto.professionalSkills ?? [],
          certifications: dto.certifications ?? [],
          careerProspects: dto.careerProspects,
          industries: dto.industries ?? [],
          governmentOpportunities: dto.governmentOpportunities ?? [],
          privateOpportunities: dto.privateOpportunities ?? [],
          entrepreneurshipOptions: dto.entrepreneurshipOptions ?? [],
          higherEducationPaths: dto.higherEducationPaths ?? [],
          scholarshipSlabs: dto.scholarshipSlabs,
          placementHighlights: dto.placementHighlights,
          researchHighlights: dto.researchHighlights,
          registrationFeeNote: dto.registrationFeeNote,
          examFeeNote: dto.examFeeNote,
          hostelCostNote: dto.hostelCostNote,
          feeBreakdown: dto.feeBreakdown,
          educationLoanInfo: dto.educationLoanInfo,
          studentCreditCardAvailable:
            Boolean(dto.studentCreditCardAvailable) ||
            (Array.isArray(dto.studentCreditCardStates) && dto.studentCreditCardStates.length > 0),
          studentCreditCardStates: normalizeStudentCreditCardStates(dto.studentCreditCardStates),
          studentCreditCardNote: dto.studentCreditCardNote,
          faqs: dto.faqs ?? [],
          ...(eligibleLevels.length > 0
            ? {
                eligibilities: {
                  create: eligibleLevels.map((lvl) => ({
                    educationLevel: lvl,
                    stream:
                      eligibleStreams.length === 1 ? eligibleStreams[0] : null,
                    entryType: lvl === 'Diploma' ? 'LATERAL' : 'DIRECT',
                    lateralEntry: lvl === 'Diploma',
                    status: 'ACTIVE',
                  })),
                },
              }
            : {}),
        },
        include: {
          college: { select: { id: true, name: true } },
          courseMaster: { select: { id: true, name: true, slug: true } },
          eligibilities: true,
        },
      });
    });

    await this.auditService.logAction({
      userId: adminId,
      action: 'CREATE_COURSE',
      entity: 'Course',
      entityId: course.id,
      newValue: {
        name: course.name,
        collegeId: course.collegeId,
        courseMasterId: course.courseMasterId,
      },
    });

    return course;
  }

  // ─────────────────────────────────────────────────────────────────────────
  // UPDATE
  // ─────────────────────────────────────────────────────────────────────────

  async update(id: string, dto: UpdateCourseDto, adminId: string) {
    const existing = await this.prisma.course.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException(`Course with id ${id} not found`);
    }

    if (dto.collegeId && dto.collegeId !== existing.collegeId) {
      const college = await this.prisma.college.findUnique({
        where: { id: dto.collegeId },
        select: { id: true },
      });
      if (!college) {
        throw new NotFoundException(
          `College with id ${dto.collegeId} not found`,
        );
      }
    }

    const updateData: Prisma.CourseUpdateInput = {};
    if (dto.name !== undefined) updateData.name = dto.name;
    if (dto.collegeId !== undefined)
      updateData.college = { connect: { id: dto.collegeId } };
    if (dto.category !== undefined) updateData.category = dto.category;
    if (dto.level !== undefined) updateData.level = dto.level;
    if (dto.duration !== undefined) updateData.duration = dto.duration;
    if (dto.durationType !== undefined)
      updateData.durationType = dto.durationType;
    if (dto.mode !== undefined) updateData.mode = dto.mode;
    if (dto.featured !== undefined) updateData.featured = dto.featured;
    if (dto.status !== undefined) updateData.status = dto.status;
    if (dto.eligibleLevels !== undefined)
      updateData.eligibleLevels = dto.eligibleLevels;
    if (dto.eligibleStreams !== undefined)
      updateData.eligibleStreams = dto.eligibleStreams;
    if (dto.description !== undefined) updateData.description = dto.description;
    if (dto.eligibility !== undefined) updateData.eligibility = dto.eligibility;
    if (dto.entranceExam !== undefined)
      updateData.entranceExam = dto.entranceExam;
    if (dto.seats !== undefined) updateData.seats = dto.seats;
    if (dto.syllabus !== undefined) updateData.syllabus = dto.syllabus;
    if (dto.totalFees !== undefined) updateData.totalFees = dto.totalFees;
    if (dto.semesterFees !== undefined)
      updateData.semesterFees = dto.semesterFees;
    if (dto.careerScope !== undefined) updateData.careerScope = dto.careerScope;
    if (dto.averageSalary !== undefined)
      updateData.averageSalary = dto.averageSalary;
    if (dto.courseMasterId !== undefined)
      updateData.courseMaster = dto.courseMasterId
        ? { connect: { id: dto.courseMasterId } }
        : { disconnect: true };
    if (dto.campus !== undefined) updateData.campus = dto.campus;
    if (dto.academicSession !== undefined)
      updateData.academicSession = dto.academicSession;
    if (dto.programCode !== undefined) updateData.programCode = dto.programCode;
    if (dto.cutoffInfo !== undefined) updateData.cutoffInfo = dto.cutoffInfo;
    if (dto.admissionDates !== undefined)
      updateData.admissionDates = dto.admissionDates;
    if (dto.placementStats !== undefined)
      updateData.placementStats = dto.placementStats;
    if (dto.outcomeEvidenceUrl !== undefined)
      updateData.outcomeEvidenceUrl = dto.outcomeEvidenceUrl;
    if (dto.specialization !== undefined)
      updateData.specialization = dto.specialization;
    if (dto.programmeType !== undefined)
      updateData.programmeType = dto.programmeType;
    if (dto.brochureUrl !== undefined)
      updateData.brochureUrl = dto.brochureUrl;
    if (dto.introVideoUrl !== undefined)
      updateData.introVideoUrl = dto.introVideoUrl;
    if (dto.highlights !== undefined)
      updateData.highlights = dto.highlights;
    if (dto.scholarshipSlabs !== undefined)
      updateData.scholarshipSlabs = dto.scholarshipSlabs;
    if (dto.placementHighlights !== undefined)
      updateData.placementHighlights = dto.placementHighlights;
    if (dto.degreeType !== undefined) updateData.degreeType = dto.degreeType;
    if (dto.stream !== undefined) updateData.stream = dto.stream;
    if (dto.language !== undefined) updateData.language = dto.language;
    if (dto.accreditations !== undefined)
      updateData.accreditations = dto.accreditations;
    if (dto.rankingHighlights !== undefined)
      updateData.rankingHighlights = dto.rankingHighlights;
    if (dto.minimumMarks !== undefined)
      updateData.minimumMarks = dto.minimumMarks;
    if (dto.requiredSubjects !== undefined)
      updateData.requiredSubjects = dto.requiredSubjects;
    if (dto.examAuthority !== undefined)
      updateData.examAuthority = dto.examAuthority;
    if (dto.admissionRoute !== undefined)
      updateData.admissionRoute = dto.admissionRoute;
    if (dto.applicationProcess !== undefined)
      updateData.applicationProcess = dto.applicationProcess;
    if (dto.counsellingProcess !== undefined)
      updateData.counsellingProcess = dto.counsellingProcess;
    if (dto.documentChecklist !== undefined)
      updateData.documentChecklist = dto.documentChecklist;
    if (dto.importantDates !== undefined)
      updateData.importantDates = dto.importantDates;
    if (dto.admissionStages !== undefined)
      updateData.admissionStages = dto.admissionStages;
    if (dto.courseStructure !== undefined)
      updateData.courseStructure = dto.courseStructure;
    if (dto.semesterDetails !== undefined)
      updateData.semesterDetails = dto.semesterDetails;
    if (dto.electivesOffered !== undefined)
      updateData.electivesOffered = dto.electivesOffered;
    if (dto.studyAbroadOptions !== undefined)
      updateData.studyAbroadOptions = dto.studyAbroadOptions;
    if (dto.peos !== undefined) updateData.peos = dto.peos;
    if (dto.programOutcomes !== undefined)
      updateData.programOutcomes = dto.programOutcomes;
    if (dto.programSpecificOutcomes !== undefined)
      updateData.programSpecificOutcomes = dto.programSpecificOutcomes;
    if (dto.practicalTraining !== undefined)
      updateData.practicalTraining = dto.practicalTraining;
    if (dto.internshipInfo !== undefined)
      updateData.internshipInfo = dto.internshipInfo;
    if (dto.technicalSkills !== undefined)
      updateData.technicalSkills = dto.technicalSkills;
    if (dto.professionalSkills !== undefined)
      updateData.professionalSkills = dto.professionalSkills;
    if (dto.certifications !== undefined)
      updateData.certifications = dto.certifications;
    if (dto.careerProspects !== undefined)
      updateData.careerProspects = dto.careerProspects;
    if (dto.industries !== undefined) updateData.industries = dto.industries;
    if (dto.governmentOpportunities !== undefined)
      updateData.governmentOpportunities = dto.governmentOpportunities;
    if (dto.privateOpportunities !== undefined)
      updateData.privateOpportunities = dto.privateOpportunities;
    if (dto.entrepreneurshipOptions !== undefined)
      updateData.entrepreneurshipOptions = dto.entrepreneurshipOptions;
    if (dto.higherEducationPaths !== undefined)
      updateData.higherEducationPaths = dto.higherEducationPaths;
    if (dto.researchHighlights !== undefined)
      updateData.researchHighlights = dto.researchHighlights;
    if (dto.registrationFeeNote !== undefined)
      updateData.registrationFeeNote = dto.registrationFeeNote;
    if (dto.examFeeNote !== undefined) updateData.examFeeNote = dto.examFeeNote;
    if (dto.hostelCostNote !== undefined)
      updateData.hostelCostNote = dto.hostelCostNote;
    if (dto.feeBreakdown !== undefined)
      updateData.feeBreakdown = dto.feeBreakdown;
    if (dto.educationLoanInfo !== undefined)
      updateData.educationLoanInfo = dto.educationLoanInfo;
    if (dto.studentCreditCardStates !== undefined) {
      const normalizedStates = normalizeStudentCreditCardStates(dto.studentCreditCardStates);
      updateData.studentCreditCardStates = normalizedStates;
      if (dto.studentCreditCardAvailable === undefined && normalizedStates.length > 0) {
        updateData.studentCreditCardAvailable = true;
      }
    }
    if (dto.studentCreditCardAvailable !== undefined) {
      updateData.studentCreditCardAvailable = dto.studentCreditCardAvailable;
    }
    if (dto.studentCreditCardNote !== undefined)
      updateData.studentCreditCardNote = dto.studentCreditCardNote;
    if (dto.faqs !== undefined) updateData.faqs = dto.faqs;

    if (dto.eligibleLevels !== undefined) {
      // Sync relational CourseEligibility
      await this.prisma.courseEligibility.deleteMany({ where: { courseId: id } });
      if (dto.eligibleLevels.length > 0) {
        const streams = dto.eligibleStreams ?? existing.eligibleStreams ?? [];
        await this.prisma.courseEligibility.createMany({
          data: dto.eligibleLevels.map((lvl) => ({
            courseId: id,
            educationLevel: lvl,
            stream: streams.length === 1 ? streams[0] : null,
            entryType: lvl === 'Diploma' ? 'LATERAL' : 'DIRECT',
            lateralEntry: lvl === 'Diploma',
            status: 'ACTIVE',
          })),
        });
      }
    }

    const updated = await this.prisma.course.update({
      where: { id },
      data: updateData,
      include: {
        college: { select: { id: true, name: true } },
        eligibilities: true,
      },
    });

    await this.auditService.logAction({
      userId: adminId,
      action: 'UPDATE_COURSE',
      entity: 'Course',
      entityId: id,
      oldValue: { name: existing.name, status: existing.status },
      newValue: { name: updated.name, status: updated.status },
    });

    return updated;
  }

  // ─────────────────────────────────────────────────────────────────────────
  // SOFT DELETE
  // ─────────────────────────────────────────────────────────────────────────

  async softDelete(id: string, adminId: string) {
    const existing = await this.prisma.course.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException(`Course with id ${id} not found`);
    }

    await this.prisma.course.update({
      where: { id },
      data: { status: CollegeStatus.ARCHIVED },
    });

    await this.auditService.logAction({
      userId: adminId,
      action: 'DELETE_COURSE',
      entity: 'Course',
      entityId: id,
      oldValue: { status: existing.status },
      newValue: { status: CollegeStatus.ARCHIVED },
    });

    return { message: 'Course archived successfully', id };
  }

  // ─────────────────────────────────────────────────────────────────────────
  // BRANCH / SPECIALIZATION MANAGEMENT
  // ─────────────────────────────────────────────────────────────────────────

  private mergeWithCatalogSpecializations(
    courseId: string,
    dbBranches: any[],
    courseMeta: {
      name?: string | null;
      category?: string | null;
      level?: string | null;
      specializations?: string[] | null;
    },
  ) {
    const merged = [...dbBranches];
    const seen = new Set(
      dbBranches.map((b) =>
        String(b.name || '')
          .toLowerCase()
          .replace(/[^a-z0-9]/g, ''),
      ),
    );

    const catalogNames = [
      ...(Array.isArray(courseMeta.specializations) ? courseMeta.specializations : []),
      ...getPdfDepartmentsForCourse(
        courseMeta.name,
        courseMeta.category,
        courseMeta.level,
      ),
    ];

    let orderIdx = dbBranches.length;
    for (const rawName of catalogNames) {
      const cleanName = String(rawName || '').trim();
      if (!cleanName) continue;
      const key = cleanName.toLowerCase().replace(/[^a-z0-9]/g, '');
      if (!key || seen.has(key)) continue;
      seen.add(key);

      const slug =
        cleanName
          .toLowerCase()
          .replace(/&/g, ' and ')
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/(^-|-$)+/g, '') || `spec-${orderIdx}`;

      merged.push({
        id: `catalog::${slug}`,
        courseId,
        name: cleanName,
        code: null,
        slug,
        type: 'SPECIALIZATION',
        eligibility: null,
        status: 'ACTIVE',
        order: orderIdx++,
      });
    }

    return merged;
  }

  async getBranchesForCourse(courseId: string, status?: string) {
    const course = await this.prisma.course.findUnique({
      where: { id: courseId },
      select: {
        id: true,
        name: true,
        category: true,
        level: true,
        status: true,
        allowOtherBranch: true,
        courseMasterId: true,
      },
    });
    if (!course) {
      // Support canonical CourseMaster IDs / slugs directly in ApplyNowPage & course pickers
      const master = await this.prisma.courseMaster.findFirst({
        where: { OR: [{ id: courseId }, { slug: courseId }] },
        select: {
          id: true,
          name: true,
          category: true,
          level: true,
          specialization: true,
        },
      });
      if (master) {
        const offeringBranches = await this.prisma.courseBranch.findMany({
          where: {
            course: { courseMasterId: master.id, status: { not: 'ARCHIVED' } },
            ...(status ? { status } : { status: 'ACTIVE' }),
          },
          orderBy: [{ order: 'asc' }, { name: 'asc' }],
          select: {
            id: true,
            courseId: true,
            name: true,
            code: true,
            slug: true,
            type: true,
            eligibility: true,
            status: true,
            order: true,
            createdAt: true,
            updatedAt: true,
          },
        });

        // Deduplicate DB offering branches by normalized name
        const uniqueDb: typeof offeringBranches = [];
        const dbSeen = new Set<string>();
        for (const b of offeringBranches) {
          const k = b.name.toLowerCase().replace(/[^a-z0-9]/g, '');
          if (!dbSeen.has(k)) {
            dbSeen.add(k);
            uniqueDb.push(b);
          }
        }

        const merged = this.mergeWithCatalogSpecializations(master.id, uniqueDb, {
          name: master.name,
          category: master.category,
          level: master.level,
          specializations: master.specialization
            ? master.specialization.split(/[,;]+/).map((s) => s.trim()).filter(Boolean)
            : [],
        });
        return {
          data: merged,
          total: merged.length,
          allowOtherBranch: true,
        };
      }
      throw new NotFoundException(`Course not found with ID ${courseId}`);
    }

    const whereClause: Prisma.CourseBranchWhereInput = {
      courseId,
      ...(status ? { status } : { status: 'ACTIVE' }),
    };

    const branches = await this.prisma.courseBranch.findMany({
      where: whereClause,
      orderBy: [{ order: 'asc' }, { name: 'asc' }],
      select: {
        id: true,
        courseId: true,
        name: true,
        code: true,
        slug: true,
        type: true,
        eligibility: true,
        status: true,
        order: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    const masterMeta = course.courseMasterId
      ? await this.prisma.courseMaster.findUnique({
          where: { id: course.courseMasterId },
          select: { specialization: true },
        })
      : null;

    const merged = this.mergeWithCatalogSpecializations(courseId, branches, {
      name: course.name,
      category: course.category,
      level: course.level,
      specializations: masterMeta?.specialization
        ? masterMeta.specialization.split(/[,;]+/).map((s) => s.trim()).filter(Boolean)
        : [],
    });

    return {
      data: merged,
      total: merged.length,
      allowOtherBranch: course.allowOtherBranch,
    };
  }

  async createBranch(
    courseId: string,
    dto: {
      name: string;
      code?: string;
      slug?: string;
      type?: string;
      eligibility?: string;
      status?: string;
      order?: number;
    },
    userId: string,
  ) {
    const course = await this.prisma.course.findUnique({
      where: { id: courseId },
    });
    if (!course) {
      throw new NotFoundException(`Course not found with ID ${courseId}`);
    }

    const baseSlug =
      dto.slug ||
      dto.name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '');
    let slug = baseSlug;
    let counter = 1;
    while (
      await this.prisma.courseBranch.findUnique({
        where: { courseId_slug: { courseId, slug } },
      })
    ) {
      slug = `${baseSlug}-${counter++}`;
    }

    const branch = await this.prisma.courseBranch.create({
      data: {
        courseId,
        name: dto.name,
        code: dto.code || null,
        slug,
        type: dto.type || 'BRANCH',
        eligibility: dto.eligibility || null,
        status: dto.status || 'ACTIVE',
        order: dto.order ?? 0,
      },
    });

    await this.auditService.logAction({
      userId,
      action: 'CREATE_BRANCH',
      entity: 'CourseBranch',
      entityId: branch.id,
      entityName: `${branch.name} (${course.name})`,
      module: 'COURSES',
      newValue: branch,
    });

    return branch;
  }

  async updateBranch(
    courseId: string,
    branchId: string,
    dto: {
      name?: string;
      code?: string;
      slug?: string;
      type?: string;
      eligibility?: string;
      status?: string;
      order?: number;
    },
    userId: string,
  ) {
    const branch = await this.prisma.courseBranch.findFirst({
      where: { id: branchId, courseId },
    });
    if (!branch) {
      throw new NotFoundException(
        `Branch not found with ID ${branchId} for course ${courseId}`,
      );
    }

    const updated = await this.prisma.courseBranch.update({
      where: { id: branchId },
      data: {
        name: dto.name ?? undefined,
        code: dto.code ?? undefined,
        slug: dto.slug ?? undefined,
        type: dto.type ?? undefined,
        eligibility: dto.eligibility ?? undefined,
        status: dto.status ?? undefined,
        order: dto.order ?? undefined,
      },
    });

    await this.auditService.logAction({
      userId,
      action: 'UPDATE_BRANCH',
      entity: 'CourseBranch',
      entityId: branch.id,
      entityName: updated.name,
      module: 'COURSES',
      oldValue: branch,
      newValue: updated,
    });

    return updated;
  }

  async setBranchStatus(
    courseId: string,
    branchId: string,
    status: string,
    userId: string,
  ) {
    return this.updateBranch(courseId, branchId, { status }, userId);
  }

  async deleteBranch(courseId: string, branchId: string, userId: string) {
    const branch = await this.prisma.courseBranch.findFirst({
      where: { id: branchId, courseId },
      include: {
        _count: {
          select: { leads: true, applications: true },
        },
      },
    });
    if (!branch) {
      throw new NotFoundException(
        `Branch not found with ID ${branchId} for course ${courseId}`,
      );
    }

    if (branch._count.leads > 0 || branch._count.applications > 0) {
      throw new NotFoundException(
        `Cannot delete branch "${branch.name}" because it has ${branch._count.leads} lead(s) and ${branch._count.applications} application(s). Please set its status to ARCHIVED or DISABLED instead.`,
      );
    }

    const deleted = await this.prisma.courseBranch.delete({
      where: { id: branchId },
    });

    await this.auditService.logAction({
      userId,
      action: 'DELETE_BRANCH',
      entity: 'CourseBranch',
      entityId: branchId,
      entityName: deleted.name,
      module: 'COURSES',
      oldValue: deleted,
    });

    return { message: 'Branch deleted successfully' };
  }

  // ─────────────────────────────────────────────────────────────────────────
  // EXPORT (all matching records)
  // ─────────────────────────────────────────────────────────────────────────

  async getExportData(
    filters: Parameters<typeof this.findAllOfferings>[0],
  ): Promise<CourseWithRelations[]> {
    const result = await this.findAllOfferings({
      ...filters,
      page: 1,
      limit: 10000,
    });
    return result.data;
  }

  // ─────────────────────────────────────────────────────────────────────────
  // HELPERS
  // ─────────────────────────────────────────────────────────────────────────

  private async generateUniqueSlug(
    base: string,
    collegeId: string,
  ): Promise<string> {
    const suffix = collegeId.slice(-6);
    let slug = `${base}-${suffix}`;
    let counter = 1;

    while (await this.prisma.course.findUnique({ where: { slug } })) {
      slug = `${base}-${suffix}-${counter}`;
      counter++;
    }

    return slug;
  }
}
