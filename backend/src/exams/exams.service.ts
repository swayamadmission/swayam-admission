import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
  Optional,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { AdmissionAlertsService } from '../notifications/admission-alerts.service';
import { CreateExamDto } from './dto/create-exam.dto';
import { UpdateExamDto } from './dto/update-exam.dto';
import { ExamQueryDto } from './dto/exam-query.dto';
import { Prisma } from '@prisma/client';
import {
  buildExamDedupeKey,
  buildExamSeoAeoGeoBundle,
  generateExamSlugBase,
  isCentralOrNationalLevel,
  isDuplicateExamScope,
  normalizeExamLevel,
} from './exam-seo-geo.util';

type ExamWithRelations = Prisma.ExamGetPayload<{
  include: {
    courses: {
      include: {
        course: {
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
          };
        };
      };
    };
  };
}>;

@Injectable()
export class ExamsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
    @Optional() private readonly admissionAlerts?: AdmissionAlertsService,
  ) {}

  // ─────────────────────────────────────────────────────────────────────────
  // DASHBOARD STATS
  // ─────────────────────────────────────────────────────────────────────────

  async getDashboardStats() {
    const now = new Date();

    const [
      totalExams,
      upcomingExams,
      openRegistrations,
      closedRegistrations,
      resultsDeclared,
      featuredExams,
      nationalExams,
      stateExams,
      privateExams,
      latestExam,
    ] = await Promise.all([
      this.prisma.exam.count({ where: { status: { not: 'ARCHIVED' } } }),
      this.prisma.exam.count({
        where: { status: { not: 'ARCHIVED' }, examDate: { gt: now } },
      }),
      this.prisma.exam.count({
        where: {
          status: { not: 'ARCHIVED' },
          applicationStart: { lte: now },
          applicationEnd: { gte: now },
        },
      }),
      this.prisma.exam.count({
        where: {
          status: { not: 'ARCHIVED' },
          applicationEnd: { lt: now },
        },
      }),
      this.prisma.exam.count({
        where: {
          status: { not: 'ARCHIVED' },
          resultDate: { lte: now },
        },
      }),
      this.prisma.exam.count({
        where: { featured: true, status: { not: 'ARCHIVED' } },
      }),
      this.prisma.exam.count({
        where: {
          level: { in: ['NATIONAL', 'CENTRAL'] },
          status: { not: 'ARCHIVED' },
        },
      }),
      this.prisma.exam.count({
        where: { level: 'STATE', status: { not: 'ARCHIVED' } },
      }),
      this.prisma.exam.count({
        where: { level: 'PRIVATE', status: { not: 'ARCHIVED' } },
      }),
      this.prisma.exam.findFirst({
        where: { status: { not: 'ARCHIVED' } },
        orderBy: { createdAt: 'desc' },
        select: { examName: true, createdAt: true },
      }),
    ]);

    const mostApplied = await this.prisma.exam.findFirst({
      where: { status: { not: 'ARCHIVED' } },
      orderBy: { courses: { _count: 'desc' } },
      select: { examName: true },
    });

    const totalApps = await this.prisma.application.count();
    const averageApplications =
      totalExams > 0 ? Math.round(totalApps / totalExams) : 0;

    return {
      totalExams,
      upcomingExams,
      openRegistrations,
      closedRegistrations,
      resultsDeclared,
      featuredExams,
      nationalExams,
      centralExams: nationalExams,
      stateExams,
      privateExams,
      mostAppliedExam: mostApplied?.examName ?? 'N/A',
      averageApplications,
      latestExam: latestExam?.examName ?? 'N/A',
    };
  }

  // ─────────────────────────────────────────────────────────────────────────
  // FIND ALL (Paginated, Filtered, Searchable)
  // ─────────────────────────────────────────────────────────────────────────

  async findAll(query: ExamQueryDto) {
    const {
      q,
      page = 1,
      limit = 20,
      category,
      level,
      stateId,
      state,
      examMode,
      status,
      featured,
      registrationStatus,
      sortBy = 'createdAt',
      sortOrder = 'desc',
    } = query;

    const andConditions: Prisma.ExamWhereInput[] = [
      { status: status ? status : { not: 'ARCHIVED' } },
    ];

    if (q) {
      andConditions.push({
        OR: [
          { examName: { contains: q, mode: 'insensitive' } },
          { conductedBy: { contains: q, mode: 'insensitive' } },
          { category: { contains: q, mode: 'insensitive' } },
          { level: { contains: q, mode: 'insensitive' } },
          { eligibility: { contains: q, mode: 'insensitive' } },
        ],
      });
    }

    if (category) {
      andConditions.push({ category: { equals: category, mode: 'insensitive' } });
    }

    if (level) {
      const upperLevel = level.trim().toUpperCase();
      if (upperLevel === 'CENTRAL_NATIONAL') {
        andConditions.push({ level: { in: ['NATIONAL', 'CENTRAL'] } });
      } else {
        andConditions.push({ level: { equals: upperLevel, mode: 'insensitive' } });
      }
    }

    if (stateId) {
      andConditions.push({ stateId });
    } else if (state) {
      andConditions.push({
        OR: [
          { state: { name: { equals: state, mode: 'insensitive' } } },
          { state: { code: { equals: state.trim().toUpperCase() } } },
        ],
      });
    }

    if (examMode) {
      andConditions.push({ examMode: { equals: examMode, mode: 'insensitive' } });
    }
    if (featured !== undefined) {
      andConditions.push({ featured: featured === 'true' });
    }

    const now = new Date();
    if (registrationStatus === 'UPCOMING') {
      andConditions.push({ applicationStart: { gt: now } });
    } else if (registrationStatus === 'OPEN') {
      andConditions.push({
        applicationStart: { lte: now },
        applicationEnd: { gte: now },
      });
    } else if (registrationStatus === 'CLOSED') {
      andConditions.push({ applicationEnd: { lt: now } });
    } else if (registrationStatus === 'RESULTS') {
      andConditions.push({ resultDate: { lte: now } });
    }

    const where: Prisma.ExamWhereInput =
      andConditions.length === 1 ? andConditions[0] : { AND: andConditions };

    const ORDER_FIELDS: Record<string, Prisma.ExamOrderByWithRelationInput> = {
      examName: { examName: sortOrder as Prisma.SortOrder },
      examDate: { examDate: sortOrder as Prisma.SortOrder },
      applicationStart: { applicationStart: sortOrder as Prisma.SortOrder },
      applicationEnd: { applicationEnd: sortOrder as Prisma.SortOrder },
      createdAt: { createdAt: sortOrder as Prisma.SortOrder },
    };
    const orderBy: Prisma.ExamOrderByWithRelationInput = ORDER_FIELDS[
      sortBy
    ] ?? { createdAt: 'desc' };

    const skip = (page - 1) * limit;

    const [rawData, total] = await Promise.all([
      this.prisma.exam.findMany({
        where,
        skip,
        take: limit,
        orderBy,
        include: {
          state: {
            select: {
              id: true,
              name: true,
              code: true,
            },
          },
          courses: {
            include: {
              course: {
                select: {
                  id: true,
                  name: true,
                  totalFees: true,
                  college: {
                    select: {
                      id: true,
                      name: true,
                      city: true,
                      state: true,
                    },
                  },
                },
              },
            },
          },
        },
      }),
      this.prisma.exam.count({ where }),
    ]);

    // Defensive deduplication so duplicate exams never show on the website
    const seenKeys = new Set<string>();
    const uniqueData = rawData.filter((exam) => {
      const key = buildExamDedupeKey(exam.examName, exam.stateId);
      if (seenKeys.has(key)) return false;
      seenKeys.add(key);
      return true;
    });

    const hydratedData = await this.attachSeoMetadataBatch(uniqueData);

    return {
      data: hydratedData,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  // ─────────────────────────────────────────────────────────────────────────
  // FIND BY ID OR SLUG
  // ─────────────────────────────────────────────────────────────────────────

  async findById(idOrSlug: string) {
    const exam = await this.prisma.exam.findFirst({
      where: {
        OR: [{ id: idOrSlug }, { slug: idOrSlug }],
      },
      include: {
        state: {
          select: {
            id: true,
            name: true,
            code: true,
          },
        },
        courses: {
          include: {
            course: {
              include: {
                college: true,
                _count: { select: { applications: true } },
              },
            },
          },
        },
      },
    });

    if (!exam) {
      throw new NotFoundException(`Exam with ID or slug "${idOrSlug}" not found`);
    }

    const [hydrated] = await this.attachSeoMetadataBatch([exam]);
    return hydrated;
  }

  // ─────────────────────────────────────────────────────────────────────────
  // CREATE
  // ─────────────────────────────────────────────────────────────────────────

  async create(dto: CreateExamDto, adminId: string) {
    const examName = dto.examName.trim();
    const rawStateId = dto.stateId && dto.stateId.trim() ? dto.stateId.trim() : null;
    const normalizedLevel = normalizeExamLevel(dto.level, Boolean(rawStateId));

    // Resolve & validate state consistency for Central vs State level
    let stateRecord: { id: string; name: string; code: string } | null = null;
    let resolvedStateId: string | null = rawStateId;

    if (isCentralOrNationalLevel(normalizedLevel) && !resolvedStateId) {
      resolvedStateId = null;
    } else if (resolvedStateId) {
      stateRecord = await this.prisma.state.findUnique({
        where: { id: resolvedStateId },
        select: { id: true, name: true, code: true },
      });
      if (!stateRecord) {
        throw new BadRequestException(`Assigned state (${resolvedStateId}) not found.`);
      }
    } else if (normalizedLevel === 'STATE') {
      throw new BadRequestException(
        'Please select an Assigned State for a State-level entrance exam.',
      );
    }

    // Strict Duplicate Prevention: An exam can only be added once
    await this.assertNoDuplicateExam(examName, resolvedStateId);

    const baseSlug = generateExamSlugBase(examName);
    const slug = await this.generateUniqueSlug(baseSlug || 'exam');

    const {
      courseIds,
      seoKeywords,
      canonicalUrl,
      metaRobots,
      ogTitle,
      ogDescription,
      ogImage,
      twitterCard,
      sitemapInclusion,
      aiSummary,
      tldr,
      keyTakeaways,
      aeoQuickAnswers,
      voiceQueries,
      geoSummary,
      geoEntityTags,
      geoTargetRegion,
      citations,
      autoOptimizeSeo,
      ...examFields
    } = dto;

    const seoBundle = buildExamSeoAeoGeoBundle(
      {
        examName,
        slug,
        category: dto.category,
        level: normalizedLevel,
        stateName: stateRecord?.name || null,
        stateCode: stateRecord?.code || null,
        conductedBy: dto.conductedBy,
        examMode: dto.examMode,
        eligibility: dto.eligibility,
        qualification: dto.qualification,
        ageLimit: dto.ageLimit,
        applicationStart: dto.applicationStart,
        applicationEnd: dto.applicationEnd,
        examDate: dto.examDate,
        resultDate: dto.resultDate,
        counsellingDate: dto.counsellingDate,
        totalMarks: dto.totalMarks,
        duration: dto.duration,
        applicationFee: dto.applicationFee,
        officialWebsite: dto.officialWebsite,
        description: dto.description,
        pattern: dto.pattern,
        syllabus: dto.syllabus,
        preparationTips: dto.preparationTips,
        faqs: dto.faqs,
        seoTitle: dto.seoTitle,
        seoDescription: dto.seoDescription,
        seoKeywords,
        canonicalUrl,
        metaRobots,
        ogTitle,
        ogDescription,
        ogImage,
        twitterCard,
        sitemapInclusion,
        aiSummary,
        tldr,
        keyTakeaways,
        aeoQuickAnswers,
        voiceQueries,
        geoSummary,
        geoEntityTags,
        geoTargetRegion,
        citations,
      },
      autoOptimizeSeo !== false,
    );

    const exam = await this.prisma.exam.create({
      data: {
        ...examFields,
        examName,
        level: normalizedLevel,
        slug,
        stateId: resolvedStateId,
        description: dto.description ?? null,
        seoTitle: seoBundle.seoTitle || dto.seoTitle || null,
        seoDescription: seoBundle.seoDescription || dto.seoDescription || null,
        faqs:
          dto.faqs && Array.isArray(dto.faqs) && dto.faqs.length > 0
            ? dto.faqs
            : seoBundle.aeoQuickAnswers.length > 0
              ? seoBundle.aeoQuickAnswers
              : undefined,
        applicationStart: dto.applicationStart
          ? new Date(dto.applicationStart)
          : null,
        applicationEnd: dto.applicationEnd
          ? new Date(dto.applicationEnd)
          : null,
        examDate: dto.examDate ? new Date(dto.examDate) : null,
        resultDate: dto.resultDate ? new Date(dto.resultDate) : null,
        counsellingDate: dto.counsellingDate
          ? new Date(dto.counsellingDate)
          : null,
        status: dto.status ?? 'PUBLISHED',
        featured: dto.featured ?? false,
      },
    });

    await this.upsertExamSeoMetadata(exam.id, seoBundle);

    if (courseIds && courseIds.length > 0) {
      await this.prisma.courseExam.createMany({
        data: courseIds.map((courseId) => ({
          examId: exam.id,
          courseId,
        })),
        skipDuplicates: true,
      });
    }

    await this.auditService.logAction({
      userId: adminId,
      action: 'CREATE_EXAM',
      entity: 'Exam',
      entityId: exam.id,
      newValue: {
        examName: exam.examName,
        category: exam.category,
        level: exam.level,
        stateId: exam.stateId,
      },
    });

    if (exam.status === 'PUBLISHED') {
      void this.admissionAlerts?.notifySubscribersOnPublish({
        contentType: 'EXAM',
        contentId: exam.id,
        title: exam.examName,
        summary:
          exam.description ||
          exam.eligibility ||
          `${exam.category} (${exam.level}) entrance exam update.`,
        category: exam.category,
        urlPath: `/exams/${exam.slug}`,
      });
    }

    return this.findById(exam.id);
  }

  // ─────────────────────────────────────────────────────────────────────────
  // UPDATE
  // ─────────────────────────────────────────────────────────────────────────

  async update(id: string, dto: UpdateExamDto, adminId: string) {
    const existing = await this.prisma.exam.findUnique({
      where: { id },
      include: { state: { select: { id: true, name: true, code: true } } },
    });
    if (!existing) {
      throw new NotFoundException(`Exam with ID ${id} not found`);
    }

    const nextExamName = dto.examName ? dto.examName.trim() : existing.examName;
    const nextStateId =
      dto.stateId !== undefined
        ? dto.stateId && dto.stateId.trim()
          ? dto.stateId.trim()
          : null
        : existing.stateId;
    const nextLevel = dto.level
      ? normalizeExamLevel(dto.level, Boolean(nextStateId))
      : existing.level;

    let stateRecord = existing.state;
    if (dto.stateId !== undefined) {
      if (nextStateId) {
        stateRecord = await this.prisma.state.findUnique({
          where: { id: nextStateId },
          select: { id: true, name: true, code: true },
        });
        if (!stateRecord) {
          throw new BadRequestException(`Assigned state (${nextStateId}) not found.`);
        }
      } else {
        stateRecord = null;
      }
    }

    if (nextLevel === 'STATE' && !nextStateId) {
      throw new BadRequestException(
        'Please select an Assigned State for a State-level entrance exam.',
      );
    }

    // Prevent renaming/re-scoping into a duplicate of another existing exam
    if (dto.examName !== undefined || dto.stateId !== undefined) {
      await this.assertNoDuplicateExam(nextExamName, nextStateId, id);
    }

    const {
      courseIds,
      seoKeywords,
      canonicalUrl,
      metaRobots,
      ogTitle,
      ogDescription,
      ogImage,
      twitterCard,
      sitemapInclusion,
      aiSummary,
      tldr,
      keyTakeaways,
      aeoQuickAnswers,
      voiceQueries,
      geoSummary,
      geoEntityTags,
      geoTargetRegion,
      citations,
      autoOptimizeSeo,
      ...examFields
    } = dto;

    const existingSeo = await this.prisma.seoMetadata.findUnique({
      where: { entityType_entityId: { entityType: 'EXAM', entityId: id } },
    });
    const existingOg = (existingSeo?.openGraph as any) || {};
    const existingTw = (existingSeo?.twitterCard as any) || {};
    const existingSchema = (existingSeo?.schemaOrg as any) || {};
    const existingAeo = existingSchema.aeo || {};
    const existingGeo = existingSchema.geo || {};

    const seoBundle = buildExamSeoAeoGeoBundle(
      {
        id,
        examName: nextExamName,
        slug: existing.slug,
        category: examFields.category ?? existing.category,
        level: nextLevel,
        stateName: stateRecord?.name || null,
        stateCode: stateRecord?.code || null,
        conductedBy:
          examFields.conductedBy !== undefined
            ? examFields.conductedBy
            : existing.conductedBy,
        examMode:
          examFields.examMode !== undefined
            ? examFields.examMode
            : existing.examMode,
        eligibility:
          examFields.eligibility !== undefined
            ? examFields.eligibility
            : existing.eligibility,
        qualification:
          examFields.qualification !== undefined
            ? examFields.qualification
            : existing.qualification,
        ageLimit:
          examFields.ageLimit !== undefined
            ? examFields.ageLimit
            : existing.ageLimit,
        applicationStart:
          examFields.applicationStart !== undefined
            ? examFields.applicationStart
            : existing.applicationStart,
        applicationEnd:
          examFields.applicationEnd !== undefined
            ? examFields.applicationEnd
            : existing.applicationEnd,
        examDate:
          examFields.examDate !== undefined
            ? examFields.examDate
            : existing.examDate,
        resultDate:
          examFields.resultDate !== undefined
            ? examFields.resultDate
            : existing.resultDate,
        counsellingDate:
          examFields.counsellingDate !== undefined
            ? examFields.counsellingDate
            : existing.counsellingDate,
        totalMarks:
          examFields.totalMarks !== undefined
            ? examFields.totalMarks
            : existing.totalMarks,
        duration:
          examFields.duration !== undefined
            ? examFields.duration
            : existing.duration,
        applicationFee:
          examFields.applicationFee !== undefined
            ? examFields.applicationFee
            : existing.applicationFee,
        officialWebsite:
          examFields.officialWebsite !== undefined
            ? examFields.officialWebsite
            : existing.officialWebsite,
        description:
          examFields.description !== undefined
            ? examFields.description
            : existing.description,
        pattern:
          examFields.pattern !== undefined
            ? examFields.pattern
            : existing.pattern,
        syllabus:
          examFields.syllabus !== undefined
            ? examFields.syllabus
            : existing.syllabus,
        preparationTips:
          examFields.preparationTips !== undefined
            ? examFields.preparationTips
            : existing.preparationTips,
        faqs:
          examFields.faqs !== undefined ? examFields.faqs : existing.faqs,
        seoTitle:
          examFields.seoTitle !== undefined
            ? examFields.seoTitle
            : existing.seoTitle ?? existingSeo?.seoTitle,
        seoDescription:
          examFields.seoDescription !== undefined
            ? examFields.seoDescription
            : existing.seoDescription ?? existingSeo?.seoDescription,
        seoKeywords: seoKeywords ?? existingOg.keywords,
        canonicalUrl: canonicalUrl ?? existingSeo?.canonicalUrl,
        metaRobots: metaRobots ?? existingSeo?.robots,
        ogTitle: ogTitle ?? existingOg.title,
        ogDescription: ogDescription ?? existingOg.description,
        ogImage: ogImage ?? existingOg.image,
        twitterCard: twitterCard ?? existingTw.card,
        sitemapInclusion:
          sitemapInclusion ?? existingSeo?.sitemapInclusion ?? true,
        aiSummary: aiSummary ?? existingAeo.aiSummary,
        tldr: tldr ?? existingAeo.tldr,
        keyTakeaways: keyTakeaways ?? existingAeo.keyTakeaways,
        aeoQuickAnswers: aeoQuickAnswers ?? existingAeo.quickAnswers,
        voiceQueries: voiceQueries ?? existingAeo.voiceQueries,
        geoSummary: geoSummary ?? existingGeo.geoSummary,
        geoEntityTags: geoEntityTags ?? existingGeo.entityTags,
        geoTargetRegion: geoTargetRegion ?? existingGeo.targetRegion,
        citations: citations ?? existingGeo.citations,
      },
      autoOptimizeSeo !== false,
    );

    const updateData: Prisma.ExamUpdateInput = {
      ...(examFields.examName && { examName: nextExamName }),
      ...(examFields.category && { category: examFields.category }),
      ...(examFields.level && { level: nextLevel }),
      ...(examFields.stateId !== undefined && {
        state: nextStateId
          ? { connect: { id: nextStateId } }
          : { disconnect: true },
      }),
      ...(examFields.description !== undefined && {
        description: examFields.description,
      }),
      ...(examFields.conductedBy !== undefined && {
        conductedBy: examFields.conductedBy,
      }),
      ...(examFields.eligibility !== undefined && {
        eligibility: examFields.eligibility,
      }),
      ...(examFields.qualification !== undefined && {
        qualification: examFields.qualification,
      }),
      ...(examFields.ageLimit !== undefined && {
        ageLimit: examFields.ageLimit,
      }),
      ...(examFields.examMode !== undefined && {
        examMode: examFields.examMode,
      }),
      ...(examFields.syllabus !== undefined && {
        syllabus: examFields.syllabus,
      }),
      ...(examFields.pattern !== undefined && { pattern: examFields.pattern }),
      ...(examFields.totalMarks !== undefined && {
        totalMarks: examFields.totalMarks,
      }),
      ...(examFields.duration !== undefined && {
        duration: examFields.duration,
      }),
      ...(examFields.applicationFee !== undefined && {
        applicationFee: examFields.applicationFee,
      }),
      ...(examFields.officialWebsite !== undefined && {
        officialWebsite: examFields.officialWebsite,
      }),
      ...(examFields.preparationTips !== undefined && {
        preparationTips: examFields.preparationTips,
      }),
      ...(examFields.importantBooks !== undefined && {
        importantBooks: examFields.importantBooks,
      }),
      ...(examFields.previousYearPapers !== undefined && {
        previousYearPapers: examFields.previousYearPapers,
      }),
      ...(examFields.faqs !== undefined && { faqs: examFields.faqs }),
      seoTitle: seoBundle.seoTitle || examFields.seoTitle || existing.seoTitle,
      seoDescription:
        seoBundle.seoDescription ||
        examFields.seoDescription ||
        existing.seoDescription,
      ...(examFields.featured !== undefined && {
        featured: examFields.featured,
      }),
      ...(examFields.status !== undefined && { status: examFields.status }),
      ...(examFields.applicationStart !== undefined && {
        applicationStart: examFields.applicationStart
          ? new Date(examFields.applicationStart)
          : null,
      }),
      ...(examFields.applicationEnd !== undefined && {
        applicationEnd: examFields.applicationEnd
          ? new Date(examFields.applicationEnd)
          : null,
      }),
      ...(examFields.examDate !== undefined && {
        examDate: examFields.examDate ? new Date(examFields.examDate) : null,
      }),
      ...(examFields.resultDate !== undefined && {
        resultDate: examFields.resultDate
          ? new Date(examFields.resultDate)
          : null,
      }),
      ...(examFields.counsellingDate !== undefined && {
        counsellingDate: examFields.counsellingDate
          ? new Date(examFields.counsellingDate)
          : null,
      }),
    };

    const updated = await this.prisma.exam.update({
      where: { id },
      data: updateData,
    });

    await this.upsertExamSeoMetadata(id, seoBundle);

    if (courseIds !== undefined) {
      await this.prisma.courseExam.deleteMany({ where: { examId: id } });
      if (courseIds.length > 0) {
        await this.prisma.courseExam.createMany({
          data: courseIds.map((courseId) => ({
            examId: id,
            courseId,
          })),
          skipDuplicates: true,
        });
      }
    }

    await this.auditService.logAction({
      userId: adminId,
      action: 'UPDATE_EXAM',
      entity: 'Exam',
      entityId: id,
      oldValue: { examName: existing.examName, status: existing.status },
      newValue: { examName: updated.examName, status: updated.status },
    });

    if (existing.status !== 'PUBLISHED' && updated.status === 'PUBLISHED') {
      void this.admissionAlerts?.notifySubscribersOnPublish({
        contentType: 'EXAM',
        contentId: updated.id,
        title: updated.examName,
        summary:
          updated.description ||
          updated.eligibility ||
          `${updated.category} (${updated.level}) entrance exam update.`,
        category: updated.category,
        urlPath: `/exams/${updated.slug}`,
      });
    }

    return this.findById(id);
  }

  // ─────────────────────────────────────────────────────────────────────────
  // SOFT DELETE
  // ─────────────────────────────────────────────────────────────────────────

  async softDelete(id: string, adminId: string) {
    const existing = await this.prisma.exam.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException(`Exam with ID ${id} not found`);
    }

    await this.prisma.exam.update({
      where: { id },
      data: { status: 'ARCHIVED' },
    });

    await this.auditService.logAction({
      userId: adminId,
      action: 'DELETE_EXAM',
      entity: 'Exam',
      entityId: id,
      oldValue: { status: existing.status },
      newValue: { status: 'ARCHIVED' },
    });

    return { message: 'Exam archived successfully', id };
  }

  // ─────────────────────────────────────────────────────────────────────────
  // EXPORT
  // ─────────────────────────────────────────────────────────────────────────

  async getExportData(query: ExamQueryDto): Promise<ExamWithRelations[]> {
    const result = await this.findAll({ ...query, page: 1, limit: 10000 });
    return result.data as any;
  }

  // ─────────────────────────────────────────────────────────────────────────
  // HELPERS
  // ─────────────────────────────────────────────────────────────────────────

  async assertNoDuplicateExam(
    examName: string,
    stateId: string | null,
    excludeId?: string,
  ): Promise<void> {
    const existingExams = await this.prisma.exam.findMany({
      where: {
        status: { not: 'ARCHIVED' },
        ...(excludeId ? { id: { not: excludeId } } : {}),
      },
      select: {
        id: true,
        examName: true,
        slug: true,
        stateId: true,
        level: true,
      },
    });

    const duplicate = existingExams.find((ex) =>
      isDuplicateExamScope(
        { examName, stateId },
        { examName: ex.examName, stateId: ex.stateId },
      ),
    );

    if (duplicate) {
      throw new ConflictException(
        `Exam "${duplicate.examName}" already exists (slug: ${duplicate.slug}). Duplicate exams are not allowed.`,
      );
    }
  }

  async upsertExamSeoMetadata(
    examId: string,
    bundle: ReturnType<typeof buildExamSeoAeoGeoBundle>,
  ) {
    try {
      await this.prisma.seoMetadata.upsert({
        where: {
          entityType_entityId: {
            entityType: 'EXAM',
            entityId: examId,
          },
        },
        create: {
          entityType: 'EXAM',
          entityId: examId,
          seoTitle: bundle.seoTitle,
          seoDescription: bundle.seoDescription,
          canonicalUrl: bundle.canonicalUrl,
          robots: bundle.metaRobots,
          sitemapInclusion: bundle.sitemapInclusion,
          openGraph: {
            title: bundle.ogTitle,
            description: bundle.ogDescription,
            image: bundle.ogImage,
            type: 'article',
            keywords: bundle.seoKeywords,
          },
          twitterCard: {
            card: bundle.twitterCard,
            title: bundle.ogTitle,
            description: bundle.ogDescription,
            image: bundle.ogImage,
          },
          schemaOrg: {
            schemas: bundle.schemaOrg,
            aeo: {
              aiSummary: bundle.aiSummary,
              tldr: bundle.tldr,
              keyTakeaways: bundle.keyTakeaways,
              quickAnswers: bundle.aeoQuickAnswers,
              voiceQueries: bundle.voiceQueries,
            },
            geo: {
              geoSummary: bundle.geoSummary,
              entityTags: bundle.geoEntityTags,
              targetRegion: bundle.geoTargetRegion,
              citations: bundle.citations,
            },
            scores: { ...bundle.scores },
          },
        },
        update: {
          seoTitle: bundle.seoTitle,
          seoDescription: bundle.seoDescription,
          canonicalUrl: bundle.canonicalUrl,
          robots: bundle.metaRobots,
          sitemapInclusion: bundle.sitemapInclusion,
          openGraph: {
            title: bundle.ogTitle,
            description: bundle.ogDescription,
            image: bundle.ogImage,
            type: 'article',
            keywords: bundle.seoKeywords,
          },
          twitterCard: {
            card: bundle.twitterCard,
            title: bundle.ogTitle,
            description: bundle.ogDescription,
            image: bundle.ogImage,
          },
          schemaOrg: {
            schemas: bundle.schemaOrg,
            aeo: {
              aiSummary: bundle.aiSummary,
              tldr: bundle.tldr,
              keyTakeaways: bundle.keyTakeaways,
              quickAnswers: bundle.aeoQuickAnswers,
              voiceQueries: bundle.voiceQueries,
            },
            geo: {
              geoSummary: bundle.geoSummary,
              entityTags: bundle.geoEntityTags,
              targetRegion: bundle.geoTargetRegion,
              citations: bundle.citations,
            },
            scores: { ...bundle.scores },
          },
        },
      });
    } catch {
      // Non-fatal fallback: Exam core record remains intact
    }
  }

  private async attachSeoMetadataBatch<T extends Record<string, any>>(
    exams: T[],
  ): Promise<Array<T & Record<string, any>>> {
    if (!exams.length) return [];
    const ids = exams.map((e) => e.id).filter(Boolean);

    let metaMap = new Map<string, any>();
    try {
      const metas = await this.prisma.seoMetadata.findMany({
        where: {
          entityType: 'EXAM',
          entityId: { in: ids },
        },
      });
      metaMap = new Map(metas.map((m) => [m.entityId, m]));
    } catch {
      // Ignore if table unavailable
    }

    return exams.map((exam) => {
      const meta = metaMap.get(exam.id);
      const og = (meta?.openGraph as any) || {};
      const tw = (meta?.twitterCard as any) || {};
      const schemaWrapper = (meta?.schemaOrg as any) || {};
      const aeo = schemaWrapper.aeo || {};
      const geo = schemaWrapper.geo || {};

      const bundle = buildExamSeoAeoGeoBundle(
        {
          id: exam.id,
          examName: exam.examName,
          slug: exam.slug,
          category: exam.category,
          level: exam.level,
          stateName: exam.state?.name || null,
          stateCode: exam.state?.code || null,
          conductedBy: exam.conductedBy,
          examMode: exam.examMode,
          eligibility: exam.eligibility,
          qualification: exam.qualification,
          ageLimit: exam.ageLimit,
          applicationStart: exam.applicationStart,
          applicationEnd: exam.applicationEnd,
          examDate: exam.examDate,
          resultDate: exam.resultDate,
          counsellingDate: exam.counsellingDate,
          totalMarks: exam.totalMarks,
          duration: exam.duration,
          applicationFee: exam.applicationFee,
          officialWebsite: exam.officialWebsite,
          description: exam.description,
          pattern: exam.pattern,
          syllabus: exam.syllabus,
          preparationTips: exam.preparationTips,
          faqs: exam.faqs,
          seoTitle: exam.seoTitle ?? meta?.seoTitle,
          seoDescription: exam.seoDescription ?? meta?.seoDescription,
          seoKeywords: og.keywords,
          canonicalUrl: meta?.canonicalUrl,
          metaRobots: meta?.robots,
          ogTitle: og.title,
          ogDescription: og.description,
          ogImage: og.image,
          twitterCard: tw.card,
          sitemapInclusion: meta?.sitemapInclusion ?? true,
          aiSummary: aeo.aiSummary,
          tldr: aeo.tldr,
          keyTakeaways: aeo.keyTakeaways,
          aeoQuickAnswers: aeo.quickAnswers,
          voiceQueries: aeo.voiceQueries,
          geoSummary: geo.geoSummary,
          geoEntityTags: geo.entityTags,
          geoTargetRegion: geo.targetRegion,
          citations: geo.citations,
          createdAt: exam.createdAt,
          updatedAt: exam.updatedAt,
        },
        true,
      );

      return {
        ...exam,
        seoTitle: exam.seoTitle || bundle.seoTitle,
        seoDescription: exam.seoDescription || bundle.seoDescription,
        seoKeywords: bundle.seoKeywords,
        canonicalUrl: bundle.canonicalUrl,
        metaRobots: bundle.metaRobots,
        ogTitle: bundle.ogTitle,
        ogDescription: bundle.ogDescription,
        ogImage: bundle.ogImage,
        twitterCard: bundle.twitterCard,
        sitemapInclusion: bundle.sitemapInclusion,
        aiSummary: bundle.aiSummary,
        tldr: bundle.tldr,
        keyTakeaways: bundle.keyTakeaways,
        aeoQuickAnswers: bundle.aeoQuickAnswers,
        voiceQueries: bundle.voiceQueries,
        geoSummary: bundle.geoSummary,
        geoEntityTags: bundle.geoEntityTags,
        geoTargetRegion: bundle.geoTargetRegion,
        citations: bundle.citations,
        schemaOrg:
          Array.isArray(schemaWrapper.schemas) && schemaWrapper.schemas.length > 0
            ? schemaWrapper.schemas
            : bundle.schemaOrg,
        seoScore: schemaWrapper.scores?.seoScore ?? bundle.scores.seoScore,
        aeoScore: schemaWrapper.scores?.aeoScore ?? bundle.scores.aeoScore,
        geoScore: schemaWrapper.scores?.geoScore ?? bundle.scores.geoScore,
        overallSeoScore:
          schemaWrapper.scores?.overallScore ?? bundle.scores.overallScore,
      };
    });
  }

  private async generateUniqueSlug(base: string): Promise<string> {
    let slug = base;
    let counter = 1;
    while (await this.prisma.exam.findUnique({ where: { slug } })) {
      slug = `${base}-${counter}`;
      counter++;
    }
    return slug;
  }
}
