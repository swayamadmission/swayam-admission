import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ConflictException,
  ForbiddenException,
} from '@nestjs/common';
import {
  CollegeStatus,
  CourseCategory,
  CourseDurationType,
  CourseLevel,
  CourseMetricScope,
  CourseMode,
  CourseVerificationStatus,
  GovernanceRequestStatus,
  Prisma,
} from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { DataScopeService } from '../auth/data-scope.service';
import {
  analyzeCanonicalCourse,
  buildCourseSlug,
  buildStateMatchVariants,
  findDuplicateCourseCandidates,
  getEligibleCategoriesForStream,
  getStreamFilterAliases,
  getTargetCourseLevelsForEducation,
  inferDefaultEligibilityTags,
  normalizeStudentCreditCardStates,
  resolveCategoryFilterSpec,
  CourseMasterMatchCandidate,
} from './course-canonical.util';
import {
  CheckDuplicateCourseDto,
  CreateAnnualMetricDto,
  CreateCourseMasterDto,
  CreateCourseMasterRequestDto,
  CreateDataSourceDto,
  CurateRecommendedCollegeDto,
  ReviewCourseMasterRequestDto,
  UpdateAnnualMetricDto,
  UpdateCourseMasterDto,
} from './course.dto';

@Injectable()
export class CourseMasterService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
    private readonly dataScopeService: DataScopeService,
  ) {}

  // ───────────────────────────────────────────────────────────────────────────
  // SHARED CANONICAL RESOLUTION HELPER (used by create/bulk/partner flows)
  // ───────────────────────────────────────────────────────────────────────────

  async findOrCreateCanonicalMasterTx(
    tx: Prisma.TransactionClient,
    input: {
      name: string;
      courseMasterId?: string;
      category?: CourseCategory;
      level?: CourseLevel;
      duration?: string;
      durationType?: CourseDurationType;
      mode?: CourseMode;
      programmeType?: string;
      brochureUrl?: string;
      introVideoUrl?: string;
      specialization?: string;
      degreeType?: string;
      description?: string;
      overview?: string;
      eligibility?: string;
      minimumMarks?: string;
      requiredSubjects?: string[];
      entranceExam?: string;
      examAuthority?: string;
      admissionRoute?: string;
      applicationProcess?: string;
      counsellingProcess?: string;
      documentChecklist?: string[];
      importantDates?: any;
      admissionStages?: any;
      courseStructure?: string;
      coreSubjects?: string[];
      syllabus?: string[];
      electivesOffered?: string[];
      studyAbroadOptions?: string;
      practicalTraining?: string;
      internshipInfo?: string;
      technicalSkills?: string[];
      professionalSkills?: string[];
      certifications?: string[];
      eligibleLevels?: string[];
      eligibleStreams?: string[];
      careerScope?: string;
      careerOverview?: string;
      careerPaths?: string[];
      industries?: string[];
      governmentOpportunities?: string[];
      privateOpportunities?: string[];
      entrepreneurshipOptions?: string[];
      higherEducationPaths?: string[];
      jobRoles?: any;
      careerProspects?: any;
      highlights?: any;
      accreditations?: string[];
      rankingHighlights?: any;
      peos?: any;
      programOutcomes?: any;
      programSpecificOutcomes?: any;
      placementHighlights?: any;
      researchHighlights?: any;
      indicativeTuitionFee?: number;
      feeRangeNote?: string;
      registrationFeeNote?: string;
      examFeeNote?: string;
      hostelCostNote?: string;
      feeBreakdown?: any;
      scholarships?: any;
      scholarshipSlabs?: any;
      educationLoanInfo?: string;
      financialAidNotes?: string;
      studentCreditCardAvailable?: boolean;
      studentCreditCardStates?: string[];
      studentCreditCardNote?: string;
      faqs?: any;
      enrichMissingFields?: boolean;
      publishMaster?: boolean;
      allowNewMasterCreation?: boolean;
    },
  ) {
    if (input.courseMasterId) {
      const existingById = await tx.courseMaster.findUnique({
        where: { id: input.courseMasterId },
      });
      if (!existingById) {
        throw new NotFoundException(
          `CourseMaster with id ${input.courseMasterId} not found`,
        );
      }
      return existingById;
    }

    const analysis = analyzeCanonicalCourse({
      name: input.name,
      level: input.level,
      category: input.category,
      specialization: input.specialization,
      degreeType: input.degreeType,
    });

    const existingMasters = await tx.courseMaster.findMany({
      where: { status: { not: CollegeStatus.ARCHIVED } },
      select: {
        id: true,
        name: true,
        slug: true,
        normalizedName: true,
        canonicalKey: true,
        level: true,
        category: true,
        degreeType: true,
        specialization: true,
        aliases: true,
      },
    });

    const dup = findDuplicateCourseCandidates(
      {
        name: input.name,
        level: analysis.level,
        category: analysis.category,
        specialization: analysis.specialization,
        degreeType: analysis.degreeType,
      },
      existingMasters,
    );

    if (dup.exactMatch) {
      const master = await tx.courseMaster.findUnique({
        where: { id: dup.exactMatch.id },
      });
      if (master) {
        const rawTrimmed = input.name.trim();
        const masterPatch: any = {};
        if (
          rawTrimmed &&
          master.name.toLowerCase() !== rawTrimmed.toLowerCase() &&
          !master.aliases.some((a) => a.toLowerCase() === rawTrimmed.toLowerCase())
        ) {
          masterPatch.aliases = { push: rawTrimmed };
        }
        if (input.enrichMissingFields) {
          const isBlank = (v: any) =>
            v === null ||
            v === undefined ||
            v === '' ||
            (Array.isArray(v) && v.length === 0) ||
            (typeof v === 'object' && !Array.isArray(v) && Object.keys(v).length === 0);
          const candidateMap: Record<string, any> = {
            programmeType: input.programmeType,
            brochureUrl: input.brochureUrl,
            introVideoUrl: input.introVideoUrl,
            overview: input.overview ?? input.description,
            minimumMarks: input.minimumMarks,
            requiredSubjects: input.requiredSubjects,
            examAuthority: input.examAuthority,
            admissionRoute: input.admissionRoute,
            applicationProcess: input.applicationProcess,
            counsellingProcess: input.counsellingProcess,
            documentChecklist: input.documentChecklist,
            importantDates: input.importantDates,
            admissionStages: input.admissionStages,
            courseStructure: input.courseStructure,
            coreSubjects: input.coreSubjects,
            syllabus: input.syllabus,
            electivesOffered: input.electivesOffered,
            studyAbroadOptions: input.studyAbroadOptions,
            practicalTraining: input.practicalTraining,
            internshipInfo: input.internshipInfo,
            technicalSkills: input.technicalSkills,
            professionalSkills: input.professionalSkills,
            certifications: input.certifications,
            careerOverview: input.careerOverview ?? input.careerScope,
            careerPaths: input.careerPaths,
            industries: input.industries,
            governmentOpportunities: input.governmentOpportunities,
            privateOpportunities: input.privateOpportunities,
            entrepreneurshipOptions: input.entrepreneurshipOptions,
            higherEducationPaths: input.higherEducationPaths,
            jobRoles: input.jobRoles,
            careerProspects: input.careerProspects,
            highlights: input.highlights,
            accreditations: input.accreditations,
            rankingHighlights: input.rankingHighlights,
            peos: input.peos,
            programOutcomes: input.programOutcomes,
            programSpecificOutcomes: input.programSpecificOutcomes,
            placementHighlights: input.placementHighlights,
            researchHighlights: input.researchHighlights,
            indicativeTuitionFee: input.indicativeTuitionFee,
            feeRangeNote: input.feeRangeNote,
            registrationFeeNote: input.registrationFeeNote,
            examFeeNote: input.examFeeNote,
            hostelCostNote: input.hostelCostNote,
            feeBreakdown: input.feeBreakdown,
            scholarships: input.scholarships,
            scholarshipSlabs: input.scholarshipSlabs,
            educationLoanInfo: input.educationLoanInfo,
            financialAidNotes: input.financialAidNotes,
            studentCreditCardAvailable: input.studentCreditCardAvailable || undefined,
            studentCreditCardStates: input.studentCreditCardStates,
            studentCreditCardNote: input.studentCreditCardNote,
            faqs: input.faqs,
          };
          for (const [key, val] of Object.entries(candidateMap)) {
            if (!isBlank(val) && isBlank((master as any)[key])) {
              masterPatch[key] = val;
            }
          }
        }
        if (Object.keys(masterPatch).length > 0) {
          const updatedMaster = await tx.courseMaster.update({
            where: { id: master.id },
            data: masterPatch,
          });
          return updatedMaster;
        }
        return master;
      }
    }

    if (input.allowNewMasterCreation === false) {
      throw new BadRequestException(
        `Course "${input.name}" does not exist in the canonical catalog. Please select an existing master course or submit a new course request.`,
      );
    }

    let slug = analysis.slug || buildCourseSlug(analysis.canonicalName);
    let counter = 1;
    while (await tx.courseMaster.findUnique({ where: { slug } })) {
      slug = `${analysis.slug}-${counter++}`;
    }

    const resolvedCategory =
      input.category && input.category !== 'OTHER' ? input.category : analysis.category;
    const defaultTags = inferDefaultEligibilityTags(
      analysis.level,
      resolvedCategory,
      analysis.stream,
    );

    return tx.courseMaster.create({
      data: {
        name: analysis.canonicalName,
        slug,
        normalizedName: analysis.normalizedName,
        canonicalKey: analysis.canonicalKey,
        aliases: analysis.aliases,
        category: resolvedCategory,
        level: analysis.level,
        stream: analysis.stream,
        specialization: analysis.specialization,
        degreeType: analysis.degreeType,
        duration: input.duration || '3',
        durationType: input.durationType || CourseDurationType.YEARS,
        mode: input.mode || CourseMode.FULL_TIME,
        programmeType: input.programmeType,
        brochureUrl: input.brochureUrl,
        introVideoUrl: input.introVideoUrl,
        highlights: input.highlights ?? [],
        accreditations: input.accreditations ?? [],
        rankingHighlights: input.rankingHighlights ?? [],
        shortDescription: input.description,
        overview: input.overview || input.description,
        eligibilitySummary: input.eligibility,
        minimumQualification: input.eligibility,
        minimumMarks: input.minimumMarks,
        requiredSubjects: input.requiredSubjects ?? [],
        entranceExams: input.entranceExam
          ? input.entranceExam.split(',').map((s) => s.trim()).filter(Boolean)
          : [],
        examAuthority: input.examAuthority,
        admissionRoute: input.admissionRoute,
        applicationProcess: input.applicationProcess,
        counsellingProcess: input.counsellingProcess,
        documentChecklist: input.documentChecklist ?? [],
        importantDates: input.importantDates ?? [],
        admissionStages: input.admissionStages ?? [],
        courseStructure: input.courseStructure,
        coreSubjects: input.coreSubjects ?? [],
        syllabus: input.syllabus || [],
        electivesOffered: input.electivesOffered ?? [],
        studyAbroadOptions: input.studyAbroadOptions,
        practicalTraining: input.practicalTraining,
        internshipInfo: input.internshipInfo,
        technicalSkills: input.technicalSkills ?? [],
        professionalSkills: input.professionalSkills ?? [],
        certifications: input.certifications ?? [],
        peos: input.peos ?? [],
        programOutcomes: input.programOutcomes ?? [],
        programSpecificOutcomes: input.programSpecificOutcomes ?? [],
        eligibleLevels:
          input.eligibleLevels && input.eligibleLevels.length > 0
            ? input.eligibleLevels
            : defaultTags.eligibleLevels,
        eligibleStreams: Array.from(
          new Set([...(input.eligibleStreams || []), ...defaultTags.eligibleStreams]),
        ),
        careerScope: input.careerScope,
        careerOverview: input.careerOverview || input.careerScope,
        careerPaths: input.careerPaths ?? [],
        industries: input.industries ?? [],
        governmentOpportunities: input.governmentOpportunities ?? [],
        privateOpportunities: input.privateOpportunities ?? [],
        entrepreneurshipOptions: input.entrepreneurshipOptions ?? [],
        higherEducationPaths: input.higherEducationPaths ?? [],
        jobRoles: input.jobRoles ?? [],
        careerProspects: input.careerProspects,
        placementHighlights: input.placementHighlights,
        researchHighlights: input.researchHighlights,
        indicativeTuitionFee: input.indicativeTuitionFee,
        feeRangeNote: input.feeRangeNote,
        registrationFeeNote: input.registrationFeeNote,
        examFeeNote: input.examFeeNote,
        hostelCostNote: input.hostelCostNote,
        feeBreakdown: input.feeBreakdown,
        scholarships: input.scholarships ?? [],
        scholarshipSlabs: input.scholarshipSlabs ?? [],
        educationLoanInfo: input.educationLoanInfo,
        financialAidNotes: input.financialAidNotes,
        studentCreditCardAvailable:
          Boolean(input.studentCreditCardAvailable) ||
          (Array.isArray(input.studentCreditCardStates) && input.studentCreditCardStates.length > 0),
        studentCreditCardStates: normalizeStudentCreditCardStates(input.studentCreditCardStates),
        studentCreditCardNote: input.studentCreditCardNote,
        faqs: input.faqs ?? [],
        status: input.publishMaster ? CollegeStatus.PUBLISHED : CollegeStatus.DRAFT,
        verificationStatus: input.publishMaster
          ? CourseVerificationStatus.PUBLISHED
          : CourseVerificationStatus.DRAFT,
        publishedAt: input.publishMaster ? new Date() : null,
      },
    });
  }

  // ───────────────────────────────────────────────────────────────────────────
  // PUBLIC COURSE CATALOG (UNIQUE CANONICAL COURSES ONLY)
  // ───────────────────────────────────────────────────────────────────────────

  async findPublicMasters(filters?: {
    q?: string;
    page?: number;
    limit?: number;
    category?: string;
    level?: string;
    mode?: string;
    educationLevel?: string;
    stream?: string;
    featured?: boolean;
    popular?: boolean;
    creditCardAvailable?: boolean;
    creditCardState?: string;
    biharCreditCard?: boolean;
    feeRange?: string;
    minBudget?: number;
    maxBudget?: number;
    duration?: string;
    sortBy?: string;
    sortOrder?: 'asc' | 'desc';
  }) {
    const {
      q,
      page = 1,
      limit = 20,
      category,
      level,
      mode,
      educationLevel,
      stream,
      featured,
      popular,
      creditCardAvailable,
      creditCardState,
      biharCreditCard,
      feeRange,
      minBudget,
      maxBudget,
      duration,
      sortBy = 'offerings',
      sortOrder = 'desc',
    } = filters || {};

    const whereClause: Prisma.CourseMasterWhereInput = {
      status: CollegeStatus.PUBLISHED,
    };

    if (featured !== undefined) whereClause.featured = featured;
    if (level && level !== 'ALL') whereClause.level = level as CourseLevel;
    if (mode && mode !== 'ALL') whereClause.mode = mode as CourseMode;

    const andConditions: Prisma.CourseMasterWhereInput[] = [];

    if (educationLevel) {
      const targetLevels = getTargetCourseLevelsForEducation(educationLevel);
      andConditions.push({
        OR: [
          { eligibleLevels: { has: educationLevel } },
          ...(targetLevels && targetLevels.length > 0
            ? [{ level: { in: targetLevels } }]
            : [{ eligibleLevels: { isEmpty: true } }]),
        ],
      });
    }

    if (
      stream &&
      stream !== 'Not Applicable' &&
      stream !== 'Other' &&
      stream !== 'ALL_STREAMS'
    ) {
      const streamAliases = getStreamFilterAliases(stream);
      const eligibleCategories = getEligibleCategoriesForStream(stream, educationLevel);
      if (eligibleCategories && eligibleCategories.length > 0) {
        andConditions.push({
          OR: [
            { stream: { equals: stream, mode: 'insensitive' } },
            { eligibleStreams: { hasSome: streamAliases } },
            { category: { in: eligibleCategories } },
          ],
        });
      }
    }

    if (category && category.toUpperCase() !== 'ALL') {
      const catFilter = this.buildMasterCategoryFilter(category);
      if (catFilter) andConditions.push(catFilter);
    }

    if (popular === true) {
      andConditions.push({
        OR: [
          { featured: true },
          {
            offerings: {
              some: {
                featured: true,
                status: { in: [CollegeStatus.PUBLISHED, CollegeStatus.ACTIVE] },
                college: { status: { not: CollegeStatus.ARCHIVED } },
              },
            },
          },
        ],
      });
    }

    if (creditCardAvailable === true) {
      andConditions.push({
        OR: [
          { studentCreditCardAvailable: true },
          {
            offerings: {
              some: {
                studentCreditCardAvailable: true,
                status: { in: [CollegeStatus.PUBLISHED, CollegeStatus.ACTIVE] },
                college: { status: { not: CollegeStatus.ARCHIVED } },
              },
            },
          },
        ],
      });
    }

    const effectiveCcState = biharCreditCard === true ? 'Bihar' : creditCardState?.trim();
    if (effectiveCcState && effectiveCcState.toUpperCase() !== 'ALL') {
      const variants = buildStateMatchVariants(effectiveCcState);
      if (variants.length > 0) {
        andConditions.push({
          OR: [
            { studentCreditCardStates: { hasSome: variants } },
            {
              offerings: {
                some: {
                  studentCreditCardStates: { hasSome: variants },
                  status: { in: [CollegeStatus.PUBLISHED, CollegeStatus.ACTIVE] },
                  college: { status: { not: CollegeStatus.ARCHIVED } },
                },
              },
            },
          ],
        });
      }
    }

    if (feeRange && feeRange.toLowerCase() !== 'all fees') {
      const feeCond = this.buildMasterFeeOfferingFilter(feeRange);
      if (feeCond) andConditions.push(feeCond);
    }

    if (minBudget !== undefined || maxBudget !== undefined) {
      const budgetFilter: Prisma.FloatNullableFilter = { gt: 0 };
      if (minBudget !== undefined && minBudget > 0) budgetFilter.gte = minBudget;
      if (maxBudget !== undefined && maxBudget > 0) budgetFilter.lte = maxBudget;
      andConditions.push({
        OR: [
          {
            offerings: {
              some: {
                status: { in: [CollegeStatus.PUBLISHED, CollegeStatus.ACTIVE] },
                college: { status: { not: CollegeStatus.ARCHIVED } },
                totalFees: budgetFilter,
              },
            },
          },
          { indicativeTuitionFee: budgetFilter },
        ],
      });
    }

    if (duration && duration.toLowerCase() !== 'all duration') {
      const durCond = this.buildMasterDurationFilter(duration);
      if (durCond) andConditions.push(durCond);
    }

    if (q && q.trim()) {
      const kw = q.trim();
      andConditions.push({
        OR: [
          { name: { contains: kw, mode: 'insensitive' } },
          { shortDescription: { contains: kw, mode: 'insensitive' } },
          { overview: { contains: kw, mode: 'insensitive' } },
          { stream: { contains: kw, mode: 'insensitive' } },
          { specialization: { contains: kw, mode: 'insensitive' } },
          { degreeType: { contains: kw, mode: 'insensitive' } },
          { eligibilitySummary: { contains: kw, mode: 'insensitive' } },
          {
            offerings: {
              some: {
                status: { in: [CollegeStatus.PUBLISHED, CollegeStatus.ACTIVE] },
                college: {
                  status: { not: CollegeStatus.ARCHIVED },
                  OR: [
                    { name: { contains: kw, mode: 'insensitive' } },
                    { city: { contains: kw, mode: 'insensitive' } },
                    { state: { contains: kw, mode: 'insensitive' } },
                  ],
                },
              },
            },
          },
        ],
      });
    }

    if (andConditions.length > 0) {
      whereClause.AND = andConditions;
    }

    const skip = (page - 1) * limit;

    let orderBy: Prisma.CourseMasterOrderByWithRelationInput[] = [
      { featured: 'desc' },
      { offerings: { _count: sortOrder } },
      { name: 'asc' },
    ];
    if (sortBy === 'name') {
      orderBy = [{ name: sortOrder }];
    } else if (sortBy === 'createdAt') {
      orderBy = [{ createdAt: sortOrder }];
    }

    const [masters, total] = await Promise.all([
      this.prisma.courseMaster.findMany({
        where: whereClause,
        skip,
        take: limit,
        orderBy,
        include: {
          offerings: {
            where: {
              status: { in: [CollegeStatus.PUBLISHED, CollegeStatus.ACTIVE] },
              college: { status: { not: CollegeStatus.ARCHIVED } },
            },
            select: {
              id: true,
              collegeId: true,
              totalFees: true,
              semesterFees: true,
              seats: true,
              eligibility: true,
              entranceExam: true,
              featured: true,
              studentCreditCardAvailable: true,
              studentCreditCardStates: true,
              studentCreditCardNote: true,
              college: {
                select: {
                  id: true,
                  name: true,
                  slug: true,
                  city: true,
                  state: true,
                  logo: true,
                },
              },
            },
          },
          _count: {
            select: {
              annualMetrics: { where: { verificationStatus: CourseVerificationStatus.PUBLISHED } },
            },
          },
        },
      }),
      this.prisma.courseMaster.count({ where: whereClause }),
    ]);

    const data = masters.map((m) => this.serializePublicMaster(m));

    return {
      data,
      total,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    };
  }

  private serializePublicMaster(m: any) {
    const uniqueColleges = new Map<string, any>();
    const reliableFees: number[] = [];
    const statesSet = new Set<string>();
    const examsSet = new Set<string>(m.entranceExams || []);
    let fallbackEligibility = m.eligibilitySummary || m.minimumQualification || null;

    const creditCardStatesSet = new Set<string>(
      normalizeStudentCreditCardStates(m.studentCreditCardStates),
    );
    let hasCreditCardOffering = Boolean(m.studentCreditCardAvailable);

    for (const off of m.offerings || []) {
      if (off.college) {
        uniqueColleges.set(off.college.id, off.college);
        if (off.college.state) statesSet.add(off.college.state);
      }
      if (typeof off.totalFees === 'number' && off.totalFees > 0) {
        reliableFees.push(off.totalFees);
      }
      if (off.studentCreditCardAvailable) {
        hasCreditCardOffering = true;
      }
      for (const st of normalizeStudentCreditCardStates(off.studentCreditCardStates)) {
        creditCardStatesSet.add(st);
      }
      if (off.entranceExam) {
        off.entranceExam
          .split(',')
          .map((s: string) => s.trim())
          .filter(Boolean)
          .forEach((ex: string) => examsSet.add(ex));
      }
      if (!fallbackEligibility && off.eligibility) {
        fallbackEligibility = off.eligibility;
      }
    }

    const minFee = reliableFees.length > 0 ? Math.min(...reliableFees) : null;
    const maxFee = reliableFees.length > 0 ? Math.max(...reliableFees) : null;
    const offeringColleges = Array.from(uniqueColleges.values());

    return {
      id: m.id,
      courseMasterId: m.id,
      name: m.name,
      slug: m.slug,
      code: m.code,
      category: m.category,
      level: m.level,
      stream: m.stream,
      specialization: m.specialization,
      degreeType: m.degreeType,
      duration: m.duration,
      durationType: m.durationType,
      mode: m.mode,
      programmeType: m.programmeType || null,
      brochureUrl: m.brochureUrl || null,
      accreditations: m.accreditations || [],
      highlights: Array.isArray(m.highlights) ? m.highlights : [],
      shortDescription: m.shortDescription || m.overview || null,
      overview: m.overview || m.shortDescription || null,
      eligibilitySummary: fallbackEligibility,
      eligibility: fallbackEligibility,
      entranceExams: Array.from(examsSet),
      careerOverview: m.careerOverview || m.careerScope || null,
      careerPaths: m.careerPaths || [],
      industries: m.industries || [],
      featured: m.featured,
      status: m.status,
      verificationStatus: m.verificationStatus,
      studentCreditCardAvailable: hasCreditCardOffering || creditCardStatesSet.size > 0,
      studentCreditCardStates: Array.from(creditCardStatesSet),
      studentCreditCardNote: m.studentCreditCardNote || null,
      offeringCount: offeringColleges.length,
      campusOfferingCount: (m.offerings || []).length,
      minFee,
      maxFee,
      indicativeTuitionFee: m.indicativeTuitionFee || null,
      statesCount: statesSet.size,
      statesPreview: Array.from(statesSet).slice(0, 4),
      collegesPreview: offeringColleges.slice(0, 3),
      verifiedMetricsCount: m._count?.annualMetrics || 0,
      representativeOfferingId: m.offerings?.[0]?.id || null,
    };
  }

  // ───────────────────────────────────────────────────────────────────────────
  // COURSE DETAIL INTELLIGENCE PAGE PAYLOAD
  // ───────────────────────────────────────────────────────────────────────────

  async findMasterByIdOrSlug(
    idOrSlug: string,
    opts?: {
      includeUnverified?: boolean;
      state?: string;
      city?: string;
      budgetMax?: number;
      ownership?: string;
    },
  ) {
    let master = await this.prisma.courseMaster.findFirst({
      where: {
        OR: [{ id: idOrSlug }, { slug: idOrSlug }],
      },
      include: {
        offerings: {
          where: {
            status: { in: [CollegeStatus.PUBLISHED, CollegeStatus.ACTIVE] },
            college: { status: { not: CollegeStatus.ARCHIVED } },
          },
          include: {
            college: {
              select: {
                id: true,
                name: true,
                slug: true,
                city: true,
                state: true,
                logo: true,
                banner: true,
                type: true,
                ownership: true,
                rating: true,
                ranking: true,
                nirfRanking: true,
                naacGrade: true,
                accreditation: true,
                approvals: true,
                hostelAvailable: true,
                averagePackage: true,
                highestPackage: true,
                placementPercentage: true,
              },
            },
          },
        },
        annualMetrics: {
          where: opts?.includeUnverified
            ? undefined
            : { verificationStatus: CourseVerificationStatus.PUBLISHED },
          include: {
            college: { select: { id: true, name: true, slug: true, city: true, state: true } },
          },
          orderBy: [{ academicYear: 'desc' }, { scope: 'asc' }],
        },
        dataSources: {
          where: opts?.includeUnverified
            ? undefined
            : { verificationStatus: CourseVerificationStatus.PUBLISHED },
          orderBy: { createdAt: 'desc' },
        },
        recommendedColleges: {
          where: { isActive: true },
          orderBy: { priority: 'asc' },
        },
      },
    });

    // Seamless resolution if someone links with a legacy Course.id or Course.slug
    if (!master) {
      const legacyCourse = await this.prisma.course.findFirst({
        where: { OR: [{ id: idOrSlug }, { slug: idOrSlug }] },
        select: { courseMasterId: true },
      });
      if (legacyCourse?.courseMasterId) {
        return this.findMasterByIdOrSlug(legacyCourse.courseMasterId, opts);
      }
      throw new NotFoundException(`Course master "${idOrSlug}" not found`);
    }

    if (!opts?.includeUnverified && master.status !== CollegeStatus.PUBLISHED) {
      throw new NotFoundException(`Course "${master.name}" is not published`);
    }

    const baseSummary = this.serializePublicMaster(master);

    // Group real offerings by College so we never invent availability or duplicate institutions
    const offeringByCollege = new Map<string, any>();
    for (const off of master.offerings) {
      if (!off.college) continue;
      const existing = offeringByCollege.get(off.college.id);
      if (!existing) {
        offeringByCollege.set(off.college.id, {
          collegeId: off.college.id,
          offeringCourseId: off.id,
          college: off.college,
          annualFees: off.totalFees ?? off.semesterFees ?? null,
          totalFees: off.totalFees ?? null,
          seats: off.seats ?? null,
          eligibility: off.eligibility || master.eligibilitySummary || null,
          entranceExam: off.entranceExam || (master.entranceExams || []).join(', ') || null,
          duration: off.duration || master.duration,
          mode: off.mode || master.mode,
          studentCreditCardAvailable: Boolean(
            off.studentCreditCardAvailable ?? master.studentCreditCardAvailable,
          ),
          studentCreditCardStates:
            (off.studentCreditCardStates || []).length > 0
              ? off.studentCreditCardStates
              : master.studentCreditCardStates || [],
          studentCreditCardNote:
            off.studentCreditCardNote || master.studentCreditCardNote || null,
          campuses: off.campus ? [off.campus] : [],
        });
      } else {
        if (off.campus && !existing.campuses.includes(off.campus)) {
          existing.campuses.push(off.campus);
        }
        if (
          typeof off.totalFees === 'number' &&
          off.totalFees > 0 &&
          (!existing.totalFees || off.totalFees < existing.totalFees)
        ) {
          existing.totalFees = off.totalFees;
          existing.annualFees = off.totalFees;
        }
        if (typeof off.seats === 'number') {
          existing.seats = (existing.seats || 0) + off.seats;
        }
      }
    }

    const now = new Date();
    const curatedMap = new Map<string, { priority: number; reason?: string | null }>();
    for (const rec of master.recommendedColleges || []) {
      const validFromOk = !rec.validFrom || rec.validFrom <= now;
      const validUntilOk = !rec.validUntil || rec.validUntil >= now;
      if (rec.isActive && validFromOk && validUntilOk) {
        curatedMap.set(rec.collegeId, { priority: rec.priority, reason: rec.reason });
      }
    }

    // Score & rank strictly among REAL published offering colleges
    const recommendedColleges = Array.from(offeringByCollege.values())
      .map((item) => {
        const c = item.college;
        const reasons: string[] = ['Published offering available for this course'];
        let score = 10;

        const curated = curatedMap.get(c.id);
        if (curated) {
          score += Math.max(5, 40 - curated.priority);
          if (curated.reason) reasons.unshift(curated.reason);
        }

        if (opts?.state && c.state?.toLowerCase() === opts.state.toLowerCase()) {
          score += 25;
          reasons.push(`Matches preferred state (${c.state})`);
        }
        if (opts?.city && c.city?.toLowerCase() === opts.city.toLowerCase()) {
          score += 15;
          reasons.push(`Located in preferred city (${c.city})`);
        }
        if (
          opts?.ownership &&
          (c.ownership?.toLowerCase() === opts.ownership.toLowerCase() ||
            c.type?.toLowerCase() === opts.ownership.toLowerCase())
        ) {
          score += 20;
          reasons.push(`Matches preferred institution type (${c.type || c.ownership})`);
        }
        if (
          opts?.budgetMax &&
          typeof item.totalFees === 'number' &&
          item.totalFees > 0 &&
          item.totalFees <= opts.budgetMax
        ) {
          score += 20;
          reasons.push('Published fee fits selected budget');
        }
        if (c.nirfRanking && c.nirfRanking > 0) {
          score += Math.max(2, 20 - Math.min(18, Math.floor(c.nirfRanking / 10)));
          reasons.push(`NIRF Ranked (#${c.nirfRanking})`);
        } else if (c.naacGrade) {
          score += 8;
          reasons.push(`NAAC ${c.naacGrade} accredited`);
        }
        if (c.hostelAvailable) {
          score += 3;
          reasons.push('Campus hostel facility listed');
        }
        if (typeof c.placementPercentage === 'number' && c.placementPercentage > 0) {
          score += 5;
          reasons.push('College placement profile published');
        }

        return {
          ...item,
          score,
          reasons,
        };
      })
      .sort((a, b) => b.score - a.score)
      .slice(0, 8);

    // Related published CourseMasters (explicit slugs first, then same category/stream)
    const relatedWhere: Prisma.CourseMasterWhereInput = {
      id: { not: master.id },
      status: CollegeStatus.PUBLISHED,
    };
    if ((master.relatedCourseSlugs || []).length > 0) {
      relatedWhere.OR = [
        { slug: { in: master.relatedCourseSlugs } },
        { category: master.category },
      ];
    } else {
      relatedWhere.OR = [
        { category: master.category },
        ...(master.stream ? [{ stream: master.stream }] : []),
      ];
    }

    const relatedRaw = await this.prisma.courseMaster.findMany({
      where: relatedWhere,
      take: 6,
      include: {
        offerings: {
          where: {
            status: { in: [CollegeStatus.PUBLISHED, CollegeStatus.ACTIVE] },
            college: { status: { not: CollegeStatus.ARCHIVED } },
          },
          select: {
            id: true,
            collegeId: true,
            totalFees: true,
            college: { select: { id: true, name: true, slug: true, city: true, state: true, logo: true } },
          },
        },
      },
      orderBy: [{ featured: 'desc' }, { name: 'asc' }],
    });

    const relatedCourses = relatedRaw.map((rc) => this.serializePublicMaster(rc));

    return {
      ...master,
      ...baseSummary,
      annualMetrics: master.annualMetrics,
      dataSources: master.dataSources,
      recommendedColleges,
      relatedCourses,
      intelligenceAvailability: {
        hasCareerData:
          Boolean(master.careerOverview || master.careerScope) ||
          (master.careerPaths || []).length > 0 ||
          (Array.isArray(master.jobRoles) && master.jobRoles.length > 0),
        hasCurriculumData:
          (master.coreSubjects || []).length > 0 ||
          (master.syllabus || []).length > 0 ||
          Boolean(master.courseStructure),
        hasVerifiedEnrollmentMetrics: master.annualMetrics.some(
          (m) => m.enrolledStudents !== null || m.graduatesCount !== null,
        ),
        hasVerifiedPlacementMetrics: master.annualMetrics.some(
          (m) => m.studentsPlaced !== null || m.placementRate !== null,
        ),
        hasVerifiedSalaryMetrics: master.annualMetrics.some(
          (m) =>
            m.highestPackage !== null ||
            m.averagePackage !== null ||
            m.medianPackage !== null ||
            m.entrySalaryMin !== null,
        ),
      },
    };
  }

  // ───────────────────────────────────────────────────────────────────────────
  // FIND COLLEGES OFFERING THIS CANONICAL COURSE
  // ───────────────────────────────────────────────────────────────────────────

  async findCollegesForMaster(
    idOrSlug: string,
    filters?: {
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
  ) {
    let master = await this.prisma.courseMaster.findFirst({
      where: {
        OR: [{ id: idOrSlug }, { slug: idOrSlug }],
      },
      select: { id: true, name: true, slug: true, level: true, category: true, duration: true, durationType: true, entranceExams: true, eligibilitySummary: true },
    });

    if (!master) {
      const legacy = await this.prisma.course.findFirst({
        where: { OR: [{ id: idOrSlug }, { slug: idOrSlug }] },
        select: { courseMasterId: true },
      });
      if (legacy?.courseMasterId) {
        return this.findCollegesForMaster(legacy.courseMasterId, filters);
      }
      throw new NotFoundException(`Course "${idOrSlug}" not found`);
    }

    const {
      q,
      state,
      city,
      ownership,
      type,
      feeMin,
      feeMax,
      mode,
      entranceExam,
      hasSeats,
      sortBy = 'rating',
      page = 1,
      limit = 20,
    } = filters || {};

    const offeringWhere: Prisma.CourseWhereInput = {
      courseMasterId: master.id,
      status: { in: [CollegeStatus.PUBLISHED, CollegeStatus.ACTIVE] },
      college: { status: { not: CollegeStatus.ARCHIVED } },
    };

    if (mode && mode !== 'ALL') offeringWhere.mode = mode as CourseMode;
    if (hasSeats) offeringWhere.seats = { gt: 0 };
    if (feeMin !== undefined || feeMax !== undefined) {
      offeringWhere.totalFees = {
        ...(feeMin !== undefined ? { gte: feeMin } : {}),
        ...(feeMax !== undefined ? { lte: feeMax } : {}),
      };
    }
    if (entranceExam) {
      offeringWhere.entranceExam = { contains: entranceExam, mode: 'insensitive' };
    }

    const collegeWhere: Prisma.CollegeWhereInput = {
      status: { not: CollegeStatus.ARCHIVED },
    };
    if (q && q.trim()) {
      const kw = q.trim();
      collegeWhere.OR = [
        { name: { contains: kw, mode: 'insensitive' } },
        { city: { contains: kw, mode: 'insensitive' } },
        { state: { contains: kw, mode: 'insensitive' } },
      ];
    }
    if (state && state !== 'All States') {
      collegeWhere.state = { equals: state, mode: 'insensitive' };
    }
    if (city) {
      collegeWhere.city = { equals: city, mode: 'insensitive' };
    }
    if (ownership && ownership !== 'All Ownerships') {
      collegeWhere.ownership = ownership.toUpperCase() as any;
    }
    if (type && type !== 'All Types') {
      collegeWhere.type = type.toUpperCase() as any;
    }

    offeringWhere.college = collegeWhere;

    const matchingOfferings = await this.prisma.course.findMany({
      where: offeringWhere,
      include: {
        college: {
          select: {
            id: true,
            name: true,
            slug: true,
            logo: true,
            banner: true,
            city: true,
            state: true,
            type: true,
            ownership: true,
            rating: true,
            ranking: true,
            nirfRanking: true,
            naacGrade: true,
            accreditation: true,
            approvals: true,
            hostelAvailable: true,
            placementPercentage: true,
            averagePackage: true,
            highestPackage: true,
            admissionProcess: true,
          },
        },
        offerings: {
          where: { status: 'ACTIVE' },
          select: {
            id: true,
            academicSession: true,
            totalFee: true,
            availableSeats: true,
            totalSeats: true,
            eligibilityCriteria: true,
          },
          take: 3,
        },
      },
    });

    // Deduplicate multi-campus rows into one Institution card per College
    const groupedMap = new Map<string, any>();
    for (const off of matchingOfferings) {
      const col = off.college;
      if (!col) continue;
      const existing = groupedMap.get(col.id);
      const campuses = off.campus ? [off.campus] : [];

      if (!existing) {
        groupedMap.set(col.id, {
          college: col,
          primaryCourseId: off.id,
          courseName: off.name,
          courseMasterId: master.id,
          totalFees: off.totalFees ?? null,
          semesterFees: off.semesterFees ?? null,
          duration: off.duration || master.duration,
          durationType: off.durationType || master.durationType,
          mode: off.mode,
          seats: off.seats ?? null,
          eligibility: off.eligibility || master.eligibilitySummary || null,
          entranceExam: off.entranceExam || (master.entranceExams || []).join(', ') || null,
          cutoffInfo: off.cutoffInfo || null,
          admissionDates: off.admissionDates || null,
          placementStats: off.placementStats || null,
          campuses,
          variantsCount: 1,
          sessionOfferings: off.offerings || [],
        });
      } else {
        existing.variantsCount += 1;
        if (off.campus && !existing.campuses.includes(off.campus)) {
          existing.campuses.push(off.campus);
        }
        if (
          typeof off.totalFees === 'number' &&
          off.totalFees > 0 &&
          (!existing.totalFees || off.totalFees < existing.totalFees)
        ) {
          existing.totalFees = off.totalFees;
        }
        if (typeof off.seats === 'number') {
          existing.seats = (existing.seats || 0) + off.seats;
        }
      }
    }

    const allColleges = Array.from(groupedMap.values());

    allColleges.sort((a, b) => {
      if (sortBy === 'feeAsc') {
        return (a.totalFees ?? Number.MAX_SAFE_INTEGER) - (b.totalFees ?? Number.MAX_SAFE_INTEGER);
      }
      if (sortBy === 'feeDesc') {
        return (b.totalFees ?? -1) - (a.totalFees ?? -1);
      }
      if (sortBy === 'name') {
        return a.college.name.localeCompare(b.college.name);
      }
      if (sortBy === 'ranking') {
        return (a.college.nirfRanking ?? 99999) - (b.college.nirfRanking ?? 99999);
      }
      return (b.college.rating ?? 0) - (a.college.rating ?? 0);
    });

    const total = allColleges.length;
    const totalPages = Math.max(1, Math.ceil(total / limit));
    const paged = allColleges.slice((page - 1) * limit, page * limit);

    return {
      courseMaster: master,
      data: paged,
      total,
      page,
      limit,
      totalPages,
    };
  }

  // ───────────────────────────────────────────────────────────────────────────
  // COURSE COMPARISON
  // ───────────────────────────────────────────────────────────────────────────

  async compareMasters(idsOrSlugs: string[]) {
    const cleanIds = Array.from(new Set(idsOrSlugs.map((s) => s.trim()).filter(Boolean))).slice(0, 4);
    if (cleanIds.length === 0) return [];

    const masters = await this.prisma.courseMaster.findMany({
      where: {
        status: CollegeStatus.PUBLISHED,
        OR: [{ id: { in: cleanIds } }, { slug: { in: cleanIds } }],
      },
      include: {
        offerings: {
          where: {
            status: { in: [CollegeStatus.PUBLISHED, CollegeStatus.ACTIVE] },
            college: { status: { not: CollegeStatus.ARCHIVED } },
          },
          select: { id: true, collegeId: true, totalFees: true, seats: true },
        },
        annualMetrics: {
          where: { verificationStatus: CourseVerificationStatus.PUBLISHED },
          orderBy: { academicYear: 'desc' },
          take: 3,
        },
      },
    });

    return masters.map((m) => ({
      ...this.serializePublicMaster(m),
      syllabus: m.syllabus,
      coreSubjects: m.coreSubjects,
      careerPaths: m.careerPaths,
      industries: m.industries,
      higherEducationPaths: m.higherEducationPaths,
      publishedMetrics: m.annualMetrics,
    }));
  }

  // ───────────────────────────────────────────────────────────────────────────
  // ADMIN & PARTNER GOVERNANCE WORKFLOWS
  // ───────────────────────────────────────────────────────────────────────────

  async checkDuplicate(dto: CheckDuplicateCourseDto) {
    const existingMasters = await this.prisma.courseMaster.findMany({
      where: { status: { not: CollegeStatus.ARCHIVED } },
      select: {
        id: true,
        name: true,
        slug: true,
        normalizedName: true,
        canonicalKey: true,
        level: true,
        category: true,
        degreeType: true,
        specialization: true,
        aliases: true,
      },
    });

    return findDuplicateCourseCandidates(dto, existingMasters as CourseMasterMatchCandidate[]);
  }

  async findAllAdminMasters(filters?: {
    q?: string;
    category?: string;
    level?: string;
    status?: string;
    verificationStatus?: string;
    page?: number;
    limit?: number;
  }) {
    const {
      q,
      category,
      level,
      status,
      verificationStatus,
      page = 1,
      limit = 20,
    } = filters || {};

    const whereClause: Prisma.CourseMasterWhereInput = {};
    if (status) {
      whereClause.status = status as CollegeStatus;
    } else {
      whereClause.status = { not: CollegeStatus.ARCHIVED };
    }
    if (verificationStatus) {
      whereClause.verificationStatus = verificationStatus as CourseVerificationStatus;
    }
    if (category && category !== 'ALL') {
      whereClause.category = category as CourseCategory;
    }
    if (level && level !== 'ALL') {
      whereClause.level = level as CourseLevel;
    }
    if (q && q.trim()) {
      const kw = q.trim();
      whereClause.OR = [
        { name: { contains: kw, mode: 'insensitive' } },
        { code: { contains: kw, mode: 'insensitive' } },
        { stream: { contains: kw, mode: 'insensitive' } },
        { degreeType: { contains: kw, mode: 'insensitive' } },
        { specialization: { contains: kw, mode: 'insensitive' } },
      ];
    }

    const skip = (page - 1) * limit;
    const [data, total] = await Promise.all([
      this.prisma.courseMaster.findMany({
        where: whereClause,
        skip,
        take: limit,
        orderBy: [{ featured: 'desc' }, { updatedAt: 'desc' }],
        include: {
          _count: {
            select: {
              offerings: true,
              applications: true,
              annualMetrics: true,
              dataSources: true,
            },
          },
          offerings: {
            where: { status: { not: CollegeStatus.ARCHIVED } },
            select: { collegeId: true, totalFees: true, seats: true },
          },
        },
      }),
      this.prisma.courseMaster.count({ where: whereClause }),
    ]);

    const mapped = data.map((m) => {
      const uniqueCollegeIds = new Set(m.offerings.map((o) => o.collegeId));
      const fees = m.offerings
        .map((o) => o.totalFees)
        .filter((f): f is number => typeof f === 'number' && f > 0);
      return {
        ...m,
        offeringCollegesCount: uniqueCollegeIds.size,
        minFee: fees.length ? Math.min(...fees) : null,
        maxFee: fees.length ? Math.max(...fees) : null,
      };
    });

    return {
      data: mapped,
      total,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    };
  }

  async createMaster(dto: CreateCourseMasterDto, adminId: string) {
    const check = await this.checkDuplicate({
      name: dto.name,
      level: dto.level,
      category: dto.category,
      specialization: dto.specialization,
      degreeType: dto.degreeType,
    });

    if (check.exactMatch) {
      throw new ConflictException(
        `Canonical course "${check.exactMatch.name}" already exists (ID: ${check.exactMatch.id}). Reuse the existing Course Master instead of creating a duplicate.`,
      );
    }

    const analysis = check.normalizedInput;
    let slug = dto.slug ? buildCourseSlug(dto.slug) : analysis.slug;
    let counter = 1;
    while (await this.prisma.courseMaster.findUnique({ where: { slug } })) {
      slug = `${analysis.slug}-${counter++}`;
    }

    const master = await this.prisma.courseMaster.create({
      data: {
        ...this.extractMasterDataPayload(dto),
        name: dto.name.trim(),
        slug,
        normalizedName: analysis.normalizedName,
        canonicalKey: analysis.canonicalKey,
        category: dto.category || analysis.category,
        level: dto.level || analysis.level,
        stream: dto.stream || analysis.stream,
        degreeType: dto.degreeType || analysis.degreeType,
        specialization: dto.specialization || analysis.specialization,
        aliases: Array.from(new Set([...(dto.aliases || []), ...analysis.aliases])),
        status: dto.status || CollegeStatus.DRAFT,
        verificationStatus:
          dto.verificationStatus ||
          (dto.status === CollegeStatus.PUBLISHED
            ? CourseVerificationStatus.PUBLISHED
            : CourseVerificationStatus.DRAFT),
        publishedAt: dto.status === CollegeStatus.PUBLISHED ? new Date() : null,
      },
    });

    await this.auditService.logAction({
      userId: adminId,
      action: 'CREATE_COURSE_MASTER',
      entity: 'CourseMaster',
      entityId: master.id,
      newValue: { name: master.name, slug: master.slug, canonicalKey: master.canonicalKey },
    });

    return master;
  }

  async updateMaster(id: string, dto: UpdateCourseMasterDto, adminId: string) {
    const existing = await this.prisma.courseMaster.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException(`CourseMaster with id ${id} not found`);
    }

    const payload = this.extractMasterDataPayload(dto);
    const updateData: Prisma.CourseMasterUpdateInput = {
      ...payload,
    };

    if (dto.name && dto.name.trim() !== existing.name) {
      const analysis = analyzeCanonicalCourse({
        name: dto.name,
        level: dto.level || existing.level,
        category: dto.category || existing.category,
        specialization: dto.specialization ?? existing.specialization,
        degreeType: dto.degreeType ?? existing.degreeType,
      });

      const clash = await this.prisma.courseMaster.findFirst({
        where: {
          id: { not: id },
          OR: [
            { normalizedName: analysis.normalizedName },
            { canonicalKey: analysis.canonicalKey },
          ],
        },
      });
      if (clash) {
        throw new ConflictException(
          `Renaming would duplicate existing canonical CourseMaster "${clash.name}".`,
        );
      }
      updateData.name = dto.name.trim();
      updateData.normalizedName = analysis.normalizedName;
      updateData.canonicalKey = analysis.canonicalKey;
    }

    if (dto.status === CollegeStatus.PUBLISHED && !existing.publishedAt) {
      updateData.publishedAt = new Date();
    }

    const updated = await this.prisma.courseMaster.update({
      where: { id },
      data: updateData,
    });

    await this.auditService.logAction({
      userId: adminId,
      action: 'UPDATE_COURSE_MASTER',
      entity: 'CourseMaster',
      entityId: id,
      oldValue: { name: existing.name, status: existing.status },
      newValue: { name: updated.name, status: updated.status },
    });

    return updated;
  }

  async archiveMaster(id: string, adminId: string) {
    const existing = await this.prisma.courseMaster.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException(`CourseMaster with id ${id} not found`);

    const updated = await this.prisma.courseMaster.update({
      where: { id },
      data: {
        status: CollegeStatus.ARCHIVED,
        verificationStatus: CourseVerificationStatus.ARCHIVED,
      },
    });

    await this.auditService.logAction({
      userId: adminId,
      action: 'ARCHIVE_COURSE_MASTER',
      entity: 'CourseMaster',
      entityId: id,
      oldValue: { status: existing.status },
      newValue: { status: CollegeStatus.ARCHIVED },
    });

    return updated;
  }

  async mergeDuplicateMaster(
    sourceMasterId: string,
    targetMasterId: string,
    adminId: string,
  ) {
    if (sourceMasterId === targetMasterId) {
      throw new BadRequestException('Source and target CourseMaster must differ');
    }

    return this.prisma.$transaction(async (tx) => {
      const [source, target] = await Promise.all([
        tx.courseMaster.findUnique({ where: { id: sourceMasterId } }),
        tx.courseMaster.findUnique({ where: { id: targetMasterId } }),
      ]);
      if (!source || !target) {
        throw new NotFoundException('Source or target CourseMaster not found');
      }

      await tx.course.updateMany({
        where: { courseMasterId: source.id },
        data: { courseMasterId: target.id },
      });
      await tx.collegeOffering.updateMany({
        where: { courseMasterId: source.id },
        data: { courseMasterId: target.id },
      });
      await tx.application.updateMany({
        where: { courseMasterId: source.id },
        data: { courseMasterId: target.id },
      });
      await tx.courseAnnualMetric.updateMany({
        where: { courseMasterId: source.id },
        data: { courseMasterId: target.id },
      });
      await tx.courseDataSource.updateMany({
        where: { courseMasterId: source.id },
        data: { courseMasterId: target.id },
      });

      const mergedAliases = Array.from(
        new Set([...(target.aliases || []), source.name, ...(source.aliases || [])]),
      );

      await tx.courseMaster.update({
        where: { id: target.id },
        data: { aliases: mergedAliases },
      });

      await tx.courseMaster.update({
        where: { id: source.id },
        data: {
          status: CollegeStatus.ARCHIVED,
          verificationStatus: CourseVerificationStatus.ARCHIVED,
          normalizedName: `${source.normalizedName}__merged_${source.id.slice(-6)}`,
          canonicalKey: `${source.canonicalKey}__merged_${source.id.slice(-6)}`,
        },
      });

      await this.auditService.logAction({
        userId: adminId,
        action: 'MERGE_COURSE_MASTERS',
        entity: 'CourseMaster',
        entityId: target.id,
        oldValue: { sourceMasterId, sourceName: source.name },
        newValue: { targetMasterId, targetName: target.name },
      });

      return { message: `Merged "${source.name}" into "${target.name}" safely.` };
    });
  }

  // ───────────────────────────────────────────────────────────────────────────
  // ANNUAL METRICS & SOURCE GOVERNANCE
  // ───────────────────────────────────────────────────────────────────────────

  async createAnnualMetric(
    courseMasterId: string,
    dto: CreateAnnualMetricDto,
    userId: string,
    isAdmin: boolean,
  ) {
    const master = await this.prisma.courseMaster.findUnique({
      where: { id: courseMasterId },
      select: { id: true },
    });
    if (!master) {
      throw new NotFoundException(`CourseMaster ${courseMasterId} not found`);
    }

    let enforcedScope = dto.scope || CourseMetricScope.INSTITUTION;
    let enforcedStatus = isAdmin
      ? dto.verificationStatus || CourseVerificationStatus.DRAFT
      : CourseVerificationStatus.PENDING_VERIFICATION;

    if (!isAdmin) {
      const ctx = await this.dataScopeService.resolveDataScope(userId);
      if (!dto.collegeId) {
        throw new ForbiddenException(
          'College partners must supply their authorized collegeId when submitting institution metrics.',
        );
      }
      this.dataScopeService.enforceCollegeScope(ctx, dto.collegeId);
      enforcedScope = CourseMetricScope.INSTITUTION;
      enforcedStatus = CourseVerificationStatus.PENDING_VERIFICATION;
    }

    let computedRate = dto.placementRate ?? null;
    if (
      dto.studentsPlaced !== undefined &&
      dto.eligibleGraduates !== undefined &&
      dto.eligibleGraduates > 0
    ) {
      computedRate = Number(
        ((dto.studentsPlaced / dto.eligibleGraduates) * 100).toFixed(2),
      );
    }

    const metric = await this.prisma.courseAnnualMetric.create({
      data: {
        courseMasterId,
        academicYear: dto.academicYear.trim(),
        scope: enforcedScope,
        region: dto.region,
        collegeId: dto.collegeId || null,
        collegeNameOverride: dto.collegeNameOverride || null,
        enrolledStudents: dto.enrolledStudents ?? null,
        graduatesCount: dto.graduatesCount ?? null,
        eligibleGraduates: dto.eligibleGraduates ?? null,
        studentsPlaced: dto.studentsPlaced ?? null,
        placementRate: computedRate,
        highestPackage: dto.highestPackage ?? null,
        averagePackage: dto.averagePackage ?? null,
        medianPackage: dto.medianPackage ?? null,
        entrySalaryMin: dto.entrySalaryMin ?? null,
        entrySalaryMax: dto.entrySalaryMax ?? null,
        experiencedSalaryMin: dto.experiencedSalaryMin ?? null,
        experiencedSalaryMax: dto.experiencedSalaryMax ?? null,
        salaryMeasureType: dto.salaryMeasureType || 'CTC',
        govtSalaryNote: dto.govtSalaryNote || null,
        majorRecruiters: dto.majorRecruiters || [],
        sourceName: dto.sourceName.trim(),
        sourceUrl: dto.sourceUrl || null,
        sourceDocumentUrl: dto.sourceDocumentUrl || null,
        sourcePublicationDate: dto.sourcePublicationDate
          ? new Date(dto.sourcePublicationDate)
          : null,
        reportingPeriod: dto.reportingPeriod || null,
        methodologyNotes: dto.methodologyNotes || null,
        verificationStatus: enforcedStatus,
        verifiedById:
          enforcedStatus === CourseVerificationStatus.VERIFIED ||
          enforcedStatus === CourseVerificationStatus.PUBLISHED
            ? userId
            : null,
        verifiedAt:
          enforcedStatus === CourseVerificationStatus.VERIFIED ||
          enforcedStatus === CourseVerificationStatus.PUBLISHED
            ? new Date()
            : null,
      },
      include: {
        college: { select: { id: true, name: true, city: true, state: true } },
      },
    });

    await this.auditService.logAction({
      userId,
      action: 'CREATE_COURSE_ANNUAL_METRIC',
      entity: 'CourseAnnualMetric',
      entityId: metric.id,
      newValue: { courseMasterId, academicYear: metric.academicYear, status: metric.verificationStatus },
    });

    return metric;
  }

  async updateAnnualMetric(
    metricId: string,
    dto: UpdateAnnualMetricDto,
    adminId: string,
  ) {
    const existing = await this.prisma.courseAnnualMetric.findUnique({
      where: { id: metricId },
    });
    if (!existing) {
      throw new NotFoundException(`Annual metric ${metricId} not found`);
    }

    const studentsPlaced = dto.studentsPlaced ?? existing.studentsPlaced;
    const eligibleGraduates = dto.eligibleGraduates ?? existing.eligibleGraduates;
    let placementRate = dto.placementRate ?? existing.placementRate;
    if (
      studentsPlaced !== null &&
      eligibleGraduates !== null &&
      eligibleGraduates > 0
    ) {
      placementRate = Number(((studentsPlaced / eligibleGraduates) * 100).toFixed(2));
    }

    const isVerifying =
      dto.verificationStatus === CourseVerificationStatus.VERIFIED ||
      dto.verificationStatus === CourseVerificationStatus.PUBLISHED;

    return this.prisma.courseAnnualMetric.update({
      where: { id: metricId },
      data: {
        academicYear: dto.academicYear ?? existing.academicYear,
        scope: dto.scope ?? existing.scope,
        region: dto.region ?? existing.region,
        collegeId: dto.collegeId ?? existing.collegeId,
        collegeNameOverride: dto.collegeNameOverride ?? existing.collegeNameOverride,
        enrolledStudents: dto.enrolledStudents ?? existing.enrolledStudents,
        graduatesCount: dto.graduatesCount ?? existing.graduatesCount,
        eligibleGraduates,
        studentsPlaced,
        placementRate,
        highestPackage: dto.highestPackage ?? existing.highestPackage,
        averagePackage: dto.averagePackage ?? existing.averagePackage,
        medianPackage: dto.medianPackage ?? existing.medianPackage,
        entrySalaryMin: dto.entrySalaryMin ?? existing.entrySalaryMin,
        entrySalaryMax: dto.entrySalaryMax ?? existing.entrySalaryMax,
        experiencedSalaryMin: dto.experiencedSalaryMin ?? existing.experiencedSalaryMin,
        experiencedSalaryMax: dto.experiencedSalaryMax ?? existing.experiencedSalaryMax,
        salaryMeasureType: dto.salaryMeasureType ?? existing.salaryMeasureType,
        govtSalaryNote: dto.govtSalaryNote ?? existing.govtSalaryNote,
        majorRecruiters: dto.majorRecruiters ?? existing.majorRecruiters,
        sourceName: dto.sourceName ?? existing.sourceName,
        sourceUrl: dto.sourceUrl ?? existing.sourceUrl,
        sourceDocumentUrl: dto.sourceDocumentUrl ?? existing.sourceDocumentUrl,
        sourcePublicationDate: dto.sourcePublicationDate
          ? new Date(dto.sourcePublicationDate)
          : existing.sourcePublicationDate,
        reportingPeriod: dto.reportingPeriod ?? existing.reportingPeriod,
        methodologyNotes: dto.methodologyNotes ?? existing.methodologyNotes,
        verificationStatus: dto.verificationStatus ?? existing.verificationStatus,
        rejectionReason: dto.rejectionReason ?? existing.rejectionReason,
        ...(isVerifying ? { verifiedById: adminId, verifiedAt: new Date() } : {}),
      },
      include: {
        college: { select: { id: true, name: true, city: true, state: true } },
      },
    });
  }

  async deleteAnnualMetric(metricId: string) {
    return this.prisma.courseAnnualMetric.delete({ where: { id: metricId } });
  }

  async addDataSource(
    courseMasterId: string,
    dto: CreateDataSourceDto,
    adminId: string,
  ) {
    return this.prisma.courseDataSource.create({
      data: {
        courseMasterId,
        sourceName: dto.sourceName.trim(),
        sourceType: dto.sourceType || null,
        publicationYear: dto.publicationYear || null,
        sourceUrl: dto.sourceUrl || null,
        documentUrl: dto.documentUrl || null,
        lastVerifiedDate: dto.lastVerifiedDate
          ? new Date(dto.lastVerifiedDate)
          : new Date(),
        methodologyNotes: dto.methodologyNotes || null,
        limitations: dto.limitations || null,
        verificationStatus: dto.verificationStatus || CourseVerificationStatus.PUBLISHED,
        verifiedById: adminId,
      },
    });
  }

  async deleteDataSource(sourceId: string) {
    return this.prisma.courseDataSource.delete({ where: { id: sourceId } });
  }

  async upsertCuratedRecommendation(
    courseMasterId: string,
    dto: CurateRecommendedCollegeDto,
  ) {
    // Strictly validate college actually has an active/published Course offering for this master
    const realOffering = await this.prisma.course.findFirst({
      where: {
        courseMasterId,
        collegeId: dto.collegeId,
        status: CollegeStatus.PUBLISHED,
      },
    });
    if (!realOffering) {
      throw new BadRequestException(
        'Cannot recommend a college that does not have a published offering for this course.',
      );
    }

    return this.prisma.courseRecommendedCollege.upsert({
      where: {
        courseMasterId_collegeId: {
          courseMasterId,
          collegeId: dto.collegeId,
        },
      },
      update: {
        priority: dto.priority ?? 100,
        reason: dto.reason,
        isActive: dto.isActive ?? true,
        validFrom: dto.validFrom ? new Date(dto.validFrom) : null,
        validUntil: dto.validUntil ? new Date(dto.validUntil) : null,
      },
      create: {
        courseMasterId,
        collegeId: dto.collegeId,
        priority: dto.priority ?? 100,
        reason: dto.reason,
        isActive: dto.isActive ?? true,
        validFrom: dto.validFrom ? new Date(dto.validFrom) : null,
        validUntil: dto.validUntil ? new Date(dto.validUntil) : null,
      },
    });
  }

  async deleteCuratedRecommendation(id: string) {
    return this.prisma.courseRecommendedCollege.delete({ where: { id } });
  }

  // ───────────────────────────────────────────────────────────────────────────
  // PARTNER CATALOG SEARCH & NEW COURSE REQUEST WORKFLOW
  // ───────────────────────────────────────────────────────────────────────────

  async searchPartnerCatalog(filters?: {
    q?: string;
    category?: string;
    level?: string;
    limit?: number;
  }) {
    const whereClause: Prisma.CourseMasterWhereInput = {
      status: CollegeStatus.PUBLISHED,
    };
    if (filters?.category && filters.category !== 'ALL') {
      whereClause.category = filters.category as CourseCategory;
    }
    if (filters?.level && filters.level !== 'ALL') {
      whereClause.level = filters.level as CourseLevel;
    }
    if (filters?.q && filters.q.trim()) {
      const kw = filters.q.trim();
      whereClause.OR = [
        { name: { contains: kw, mode: 'insensitive' } },
        { degreeType: { contains: kw, mode: 'insensitive' } },
        { specialization: { contains: kw, mode: 'insensitive' } },
        { stream: { contains: kw, mode: 'insensitive' } },
      ];
    }

    return this.prisma.courseMaster.findMany({
      where: whereClause,
      take: filters?.limit || 100,
      orderBy: [{ name: 'asc' }],
      select: {
        id: true,
        name: true,
        slug: true,
        category: true,
        level: true,
        stream: true,
        degreeType: true,
        specialization: true,
        duration: true,
        durationType: true,
        mode: true,
        eligibilitySummary: true,
      },
    });
  }

  async createMasterRequest(dto: CreateCourseMasterRequestDto, userId: string) {
    const ctx = await this.dataScopeService.resolveDataScope(userId);
    let scopedCollegeId = dto.collegeId || ctx.collegeId || null;

    if (ctx.isCollegeStaff) {
      if (!ctx.collegeId) {
        throw new ForbiddenException('Partner user is not bound to any college.');
      }
      if (dto.collegeId && dto.collegeId !== ctx.collegeId) {
        throw new ForbiddenException(
          'Access Denied: Cannot submit course request for another institution.',
        );
      }
      scopedCollegeId = ctx.collegeId;
    }

    const dup = await this.checkDuplicate({
      name: dto.requestedName,
      level: dto.level,
      category: dto.category,
      specialization: dto.specialization,
      degreeType: dto.degreeType,
    });

    if (dup.exactMatch) {
      throw new ConflictException(
        `Canonical course "${dup.exactMatch.name}" already exists (ID: ${dup.exactMatch.id}). Select it from the Master Course dropdown instead of creating a duplicate.`,
      );
    }

    return this.prisma.courseMasterRequest.create({
      data: {
        requestedName: dto.requestedName.trim(),
        normalizedName: dup.normalizedInput.normalizedName,
        canonicalKey: dup.normalizedInput.canonicalKey,
        category: dto.category || dup.normalizedInput.category,
        level: dto.level || dup.normalizedInput.level,
        stream: dto.stream || dup.normalizedInput.stream,
        specialization: dto.specialization || dup.normalizedInput.specialization,
        degreeType: dto.degreeType || dup.normalizedInput.degreeType,
        duration: dto.duration || '3',
        durationType: dto.durationType || CourseDurationType.YEARS,
        mode: dto.mode || CourseMode.FULL_TIME,
        shortDescription: dto.shortDescription || null,
        eligibilitySummary: dto.eligibilitySummary || null,
        duplicateCandidates: dup.nearMatches as any,
        proposedOfferingData: dto.proposedOfferingData || {},
        collegeId: scopedCollegeId,
        requestedById: userId,
        status: GovernanceRequestStatus.PENDING,
      },
      include: {
        college: { select: { id: true, name: true, city: true, state: true } },
      },
    });
  }

  async findMasterRequests(status?: GovernanceRequestStatus, userId?: string) {
    const whereClause: Prisma.CourseMasterRequestWhereInput = {};
    if (status) whereClause.status = status;

    if (userId) {
      const ctx = await this.dataScopeService.resolveDataScope(userId);
      if (ctx.isCollegeStaff && ctx.collegeId) {
        whereClause.collegeId = ctx.collegeId;
      }
    }

    return this.prisma.courseMasterRequest.findMany({
      where: whereClause,
      orderBy: { createdAt: 'desc' },
      include: {
        college: { select: { id: true, name: true, city: true, state: true } },
        requestedBy: { select: { id: true, fullName: true, email: true } },
        reviewedBy: { select: { id: true, fullName: true, email: true } },
        approvedCourseMaster: { select: { id: true, name: true, slug: true } },
      },
    });
  }

  async reviewMasterRequest(
    requestId: string,
    dto: ReviewCourseMasterRequestDto,
    adminId: string,
  ) {
    return this.prisma.$transaction(async (tx) => {
      const req = await tx.courseMasterRequest.findUnique({
        where: { id: requestId },
      });
      if (!req) {
        throw new NotFoundException(`CourseMasterRequest ${requestId} not found`);
      }
      if (req.status !== GovernanceRequestStatus.PENDING) {
        throw new BadRequestException(`Request has already been processed (${req.status}).`);
      }

      if (dto.decision === 'REJECT') {
        return tx.courseMasterRequest.update({
          where: { id: requestId },
          data: {
            status: GovernanceRequestStatus.REJECTED,
            reviewNotes: dto.reviewNotes || 'Rejected by Admin',
            reviewedById: adminId,
            reviewedAt: new Date(),
          },
        });
      }

      let masterId = dto.existingCourseMasterId;
      if (dto.decision === 'LINK_EXISTING') {
        if (!masterId) {
          throw new BadRequestException(
            'existingCourseMasterId is required when decision is LINK_EXISTING',
          );
        }
        const existingMaster = await tx.courseMaster.findUnique({
          where: { id: masterId },
        });
        if (!existingMaster) {
          throw new NotFoundException(`CourseMaster ${masterId} not found`);
        }
      } else {
        // APPROVE_NEW: Create canonical CourseMaster if exact key does not collide
        const master = await this.findOrCreateCanonicalMasterTx(tx, {
          name: req.requestedName,
          category: req.category,
          level: req.level,
          duration: req.duration || '3',
          durationType: req.durationType,
          mode: req.mode,
          specialization: req.specialization || undefined,
          degreeType: req.degreeType || undefined,
          description: req.shortDescription || undefined,
          eligibility: req.eligibilitySummary || undefined,
          publishMaster: true,
        });
        masterId = master.id;
      }

      // Auto-create college offering Course link if request originated from a partner college
      if (req.collegeId && masterId) {
        const master = await tx.courseMaster.findUnique({ where: { id: masterId } });
        if (master) {
          const alreadyOffered = await tx.course.findFirst({
            where: { collegeId: req.collegeId, courseMasterId: master.id },
          });
          if (!alreadyOffered) {
            const proposed = (req.proposedOfferingData || {}) as any;
            const baseSlug = `${master.slug}-${req.collegeId.slice(-6)}`;
            let offSlug = baseSlug;
            let idx = 1;
            while (await tx.course.findUnique({ where: { slug: offSlug } })) {
              offSlug = `${baseSlug}-${idx++}`;
            }
            await tx.course.create({
              data: {
                collegeId: req.collegeId,
                courseMasterId: master.id,
                name: master.name,
                slug: offSlug,
                category: master.category,
                level: master.level,
                duration: proposed.duration || master.duration,
                durationType: master.durationType,
                mode: master.mode,
                totalFees: proposed.totalFees ? Number(proposed.totalFees) : null,
                seats: proposed.seats ? Number(proposed.seats) : null,
                eligibility: req.eligibilitySummary || master.eligibilitySummary,
                status: CollegeStatus.PUBLISHED,
              },
            });
          }
        }
      }

      return tx.courseMasterRequest.update({
        where: { id: requestId },
        data: {
          status: GovernanceRequestStatus.APPROVED,
          approvedCourseMasterId: masterId,
          reviewNotes: dto.reviewNotes || 'Approved and linked to canonical catalog',
          reviewedById: adminId,
          reviewedAt: new Date(),
        },
        include: {
          approvedCourseMaster: { select: { id: true, name: true, slug: true } },
        },
      });
    });
  }

  // ───────────────────────────────────────────────────────────────────────────
  // PRIVATE FILTER & PAYLOAD HELPERS
  // ───────────────────────────────────────────────────────────────────────────

  private extractMasterDataPayload(dto: CreateCourseMasterDto | UpdateCourseMasterDto) {
    const out: any = {};
    const scalarKeys = [
      'code',
      'category',
      'level',
      'stream',
      'specialization',
      'degreeType',
      'duration',
      'durationType',
      'mode',
      'language',
      'shortDescription',
      'overview',
      'eligibilitySummary',
      'minimumQualification',
      'minimumMarks',
      'examAuthority',
      'admissionRoute',
      'applicationProcess',
      'counsellingProcess',
      'reservationNotes',
      'regulatoryNotes',
      'courseStructure',
      'practicalTraining',
      'internshipInfo',
      'academicEvidenceUrl',
      'careerOverview',
      'careerScope',
      'careerProspects',
      'placementHighlights',
      'researchHighlights',
      'futureOpportunities',
      'indicativeTuitionFee',
      'feeRangeNote',
      'registrationFeeNote',
      'examFeeNote',
      'hostelCostNote',
      'feeBreakdown',
      'educationLoanInfo',
      'financialAidNotes',
      'programmeType',
      'brochureUrl',
      'introVideoUrl',
      'studyAbroadOptions',
      'seoTitle',
      'seoDescription',
      'canonicalUrl',
      'ogImage',
      'thumbnailUrl',
      'altText',
      'methodologySummary',
      'disclaimer',
      'studentCreditCardAvailable',
      'studentCreditCardStates',
      'studentCreditCardNote',
      'featured',
      'status',
      'verificationStatus',
      'eligibleLevels',
      'eligibleStreams',
      'requiredSubjects',
      'entranceExams',
      'documentChecklist',
      'coreSubjects',
      'syllabus',
      'electivesOffered',
      'technicalSkills',
      'professionalSkills',
      'certifications',
      'accreditations',
      'careerPaths',
      'industries',
      'governmentOpportunities',
      'privateOpportunities',
      'entrepreneurshipOptions',
      'higherEducationPaths',
      'relatedCourseSlugs',
      'seoKeywords',
      'admissionStages',
      'importantDates',
      'semesterDetails',
      'highlights',
      'rankingHighlights',
      'peos',
      'programOutcomes',
      'programSpecificOutcomes',
      'jobRoles',
      'scholarships',
      'scholarshipSlabs',
      'progressionPathways',
      'faqs',
      'aliases',
    ];
    for (const k of scalarKeys) {
      if ((dto as any)[k] !== undefined) {
        out[k] = (dto as any)[k];
      }
    }
    return out;
  }

  private buildMasterCategoryFilter(
    rawCategory: string,
  ): Prisma.CourseMasterWhereInput | null {
    const spec = resolveCategoryFilterSpec(rawCategory);
    const key = rawCategory.trim().toUpperCase().replace(/[\s-]+/g, '_');
    const orList: Prisma.CourseMasterWhereInput[] = [];

    if (spec.enumCategory) {
      orList.push({ category: spec.enumCategory });
    }
    if (key === 'POLYTECHNIC') {
      orList.push({ level: CourseLevel.DIPLOMA });
      orList.push({ stream: { equals: 'Polytechnic', mode: 'insensitive' } });
    }
    for (const kw of spec.keywords) {
      orList.push({ name: { contains: kw, mode: 'insensitive' } });
      orList.push({ stream: { contains: kw, mode: 'insensitive' } });
      orList.push({ specialization: { contains: kw, mode: 'insensitive' } });
    }

    return orList.length > 0 ? { OR: orList } : null;
  }

  private buildMasterFeeOfferingFilter(
    rawFeeRange: string,
  ): Prisma.CourseMasterWhereInput | null {
    const normalized = rawFeeRange.trim().toLowerCase();
    if (!normalized || normalized === 'all fees') return null;
    let feeFilter: Prisma.FloatNullableFilter | undefined;
    if (normalized.includes('under') && normalized.includes('1')) {
      feeFilter = { gt: 0, lt: 100000 };
    } else if (normalized.includes('1l') && normalized.includes('3l')) {
      feeFilter = { gte: 100000, lte: 300000 };
    } else if (normalized.includes('3l') && normalized.includes('5l')) {
      feeFilter = { gt: 300000, lte: 500000 };
    } else if (normalized.includes('above') || normalized.includes('5l+')) {
      feeFilter = { gt: 500000 };
    }
    if (!feeFilter) return null;
    return {
      offerings: {
        some: {
          status: { in: [CollegeStatus.PUBLISHED, CollegeStatus.ACTIVE] },
          college: { status: { not: CollegeStatus.ARCHIVED } },
          totalFees: feeFilter,
        },
      },
    };
  }

  private buildMasterDurationFilter(
    rawDuration: string,
  ): Prisma.CourseMasterWhereInput | null {
    const normalized = rawDuration.trim().toLowerCase();
    if (!normalized || normalized === 'all duration') return null;

    const prefixes: Array<[string, string, string]> = [
      ['1 ', '1', '12 month'],
      ['2 ', '2', '24 month'],
      ['3 ', '3', '36 month'],
      ['4', '4', '48 month'],
    ];

    for (const [matchPrefix, exactNum, monthKw] of prefixes) {
      if (normalized.startsWith(matchPrefix)) {
        return {
          OR: [
            { duration: { equals: exactNum } },
            { duration: { startsWith: `${exactNum} `, mode: 'insensitive' } },
            { duration: { startsWith: `${exactNum}y`, mode: 'insensitive' } },
            { duration: { contains: monthKw, mode: 'insensitive' } },
          ],
        };
      }
    }

    if (normalized.includes('5')) {
      return {
        OR: [
          { duration: { equals: '5' } },
          { duration: { startsWith: '5', mode: 'insensitive' } },
          { duration: { contains: '5 year', mode: 'insensitive' } },
          { duration: { contains: '5.5', mode: 'insensitive' } },
        ],
      };
    }

    return null;
  }
}
