import {
  ConflictException,
  Injectable,
  NotFoundException,
  Optional,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { AdmissionAlertsService } from '../notifications/admission-alerts.service';
import { CreateScholarshipDto } from './dto/create-scholarship.dto';
import { UpdateScholarshipDto } from './dto/update-scholarship.dto';
import { ScholarshipQueryDto } from './dto/scholarship-query.dto';
import { Prisma } from '@prisma/client';
import {
  buildScholarshipDedupeKey,
  buildScholarshipSeoAeoGeoBundle,
  generateScholarshipSlugBase,
  isDuplicateScholarshipScope,
} from './scholarship-seo-geo.util';

@Injectable()
export class ScholarshipsService {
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
    const thirtyDaysFromNow = new Date(
      now.getTime() + 30 * 24 * 60 * 60 * 1000,
    );

    const [
      totalScholarships,
      activeScholarships,
      featuredScholarships,
      expiringSoon,
      providersGroup,
    ] = await Promise.all([
      this.prisma.scholarship.count({ where: { status: { not: 'ARCHIVED' } } }),
      this.prisma.scholarship.count({ where: { status: 'PUBLISHED' } }),
      this.prisma.scholarship.count({
        where: { featured: true, status: { not: 'ARCHIVED' } },
      }),
      this.prisma.scholarship.count({
        where: {
          status: { not: 'ARCHIVED' },
          applicationEnd: { gte: now, lte: thirtyDaysFromNow },
        },
      }),
      this.prisma.scholarship.groupBy({
        by: ['provider'],
        where: { status: { not: 'ARCHIVED' }, provider: { not: null } },
      }),
    ]);

    const totalApplications = await this.prisma.application.count();
    const totalProviders = providersGroup.length;

    return {
      totalScholarships,
      activeScholarships,
      featuredScholarships,
      expiringSoon,
      totalApplications,
      totalProviders,
    };
  }

  // ─────────────────────────────────────────────────────────────────────────
  // FIND ALL
  // ─────────────────────────────────────────────────────────────────────────

  async findAll(query: ScholarshipQueryDto) {
    const {
      q,
      page = 1,
      limit = 20,
      category,
      scholarshipType,
      provider,
      state,
      status,
      featured,
      expiringSoon,
      sortBy = 'createdAt',
      sortOrder = 'desc',
    } = query;

    const andConditions: Prisma.ScholarshipWhereInput[] = [
      { status: status ? status : { not: 'ARCHIVED' } },
    ];

    if (q) {
      andConditions.push({
        OR: [
          { scholarshipName: { contains: q, mode: 'insensitive' } },
          { provider: { contains: q, mode: 'insensitive' } },
          { category: { contains: q, mode: 'insensitive' } },
          { eligibility: { contains: q, mode: 'insensitive' } },
          { state: { contains: q, mode: 'insensitive' } },
        ],
      });
    }

    if (category) {
      andConditions.push({ category: { equals: category, mode: 'insensitive' } });
    }
    if (scholarshipType) {
      andConditions.push({
        scholarshipType: { equals: scholarshipType, mode: 'insensitive' },
      });
    }
    if (provider) {
      andConditions.push({ provider: { contains: provider, mode: 'insensitive' } });
    }
    if (state || query.stateId) {
      const stateConditions: Prisma.ScholarshipWhereInput[] = [];
      if (state) {
        stateConditions.push(
          { state: { equals: state, mode: 'insensitive' } },
          { states: { has: state } },
          { stateRelation: { name: { equals: state, mode: 'insensitive' } } },
        );
      }
      if (query.stateId) {
        stateConditions.push({ stateId: query.stateId });
      }
      andConditions.push({ OR: stateConditions });
    }
    if (featured !== undefined) {
      andConditions.push({ featured: featured === 'true' });
    }

    const now = new Date();
    if (expiringSoon === 'true') {
      const thirtyDaysFromNow = new Date(
        now.getTime() + 30 * 24 * 60 * 60 * 1000,
      );
      andConditions.push({
        applicationEnd: { gte: now, lte: thirtyDaysFromNow },
      });
    }

    const where: Prisma.ScholarshipWhereInput =
      andConditions.length === 1 ? andConditions[0] : { AND: andConditions };

    const ORDER_FIELDS: Record<
      string,
      Prisma.ScholarshipOrderByWithRelationInput
    > = {
      scholarshipName: { scholarshipName: sortOrder as Prisma.SortOrder },
      amount: { amount: sortOrder as Prisma.SortOrder },
      applicationEnd: { applicationEnd: sortOrder as Prisma.SortOrder },
      createdAt: { createdAt: sortOrder as Prisma.SortOrder },
    };
    const orderBy: Prisma.ScholarshipOrderByWithRelationInput = ORDER_FIELDS[
      sortBy
    ] ?? { createdAt: 'desc' };

    const skip = (page - 1) * limit;

    const [rawData, total] = await Promise.all([
      this.prisma.scholarship.findMany({
        where,
        skip,
        take: limit,
        orderBy,
        include: {
          stateRelation: {
            select: { id: true, name: true, code: true },
          },
        },
      }),
      this.prisma.scholarship.count({ where }),
    ]);

    const seen = new Set<string>();
    const uniqueData = rawData.filter((s) => {
      const key = buildScholarshipDedupeKey(
        s.scholarshipName,
        s.stateId,
        s.state,
      );
      if (seen.has(key)) return false;
      seen.add(key);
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
    const scholarship = await this.prisma.scholarship.findFirst({
      where: {
        OR: [{ id: idOrSlug }, { slug: idOrSlug }],
      },
      include: {
        stateRelation: { select: { id: true, name: true, code: true } },
      },
    });

    if (!scholarship) {
      throw new NotFoundException(
        `Scholarship with ID or slug "${idOrSlug}" not found`,
      );
    }

    const [hydrated] = await this.attachSeoMetadataBatch([scholarship]);
    return hydrated;
  }

  // ─────────────────────────────────────────────────────────────────────────
  // CREATE
  // ─────────────────────────────────────────────────────────────────────────

  async create(dto: CreateScholarshipDto, adminId: string) {
    const scholarshipName = dto.scholarshipName.trim();

    let stateName = dto.state;
    let stateId = dto.stateId;
    if (stateId && !stateName) {
      const st = await this.prisma.state.findUnique({ where: { id: stateId } });
      if (st) stateName = st.name;
    } else if (
      stateName &&
      !stateId &&
      !['all india', 'national', 'central'].includes(stateName.trim().toLowerCase())
    ) {
      const st = await this.prisma.state.findFirst({
        where: {
          OR: [
            { name: { equals: stateName.trim(), mode: 'insensitive' } },
            { code: { equals: stateName.trim().toUpperCase() } },
          ],
        },
      });
      if (st) {
        stateId = st.id;
        stateName = st.name;
      }
    }

    await this.assertNoDuplicateScholarship(
      scholarshipName,
      stateId || null,
      stateName || null,
    );

    const baseSlug =
      generateScholarshipSlugBase(scholarshipName) || 'scholarship';
    const slug = await this.generateUniqueSlug(baseSlug);

    const states =
      dto.states && dto.states.length > 0
        ? dto.states
        : stateId && stateName
          ? [stateName]
          : [];

    const bundle = buildScholarshipSeoAeoGeoBundle(
      {
        scholarshipName,
        slug,
        provider: dto.provider,
        description: dto.description,
        scholarshipType: dto.scholarshipType,
        category: dto.category,
        gender: dto.gender,
        state: stateName || 'All India',
        stateId: stateId || null,
        states,
        country: dto.country ?? 'India',
        incomeLimit: dto.incomeLimit,
        requiredMarks: dto.requiredMarks,
        eligibility: dto.eligibility,
        amount: dto.amount,
        currency: dto.currency ?? 'INR',
        percentage: dto.percentage,
        applicationMode: dto.applicationMode ?? 'ONLINE',
        applicationStart: dto.applicationStart,
        applicationEnd: dto.applicationEnd,
        renewalRequired: dto.renewalRequired ?? false,
        requiredDocuments: dto.requiredDocuments ?? [],
        officialWebsite: dto.officialWebsite,
        faqs: dto.faqs,
        seoTitle: dto.seoTitle,
        seoDescription: dto.seoDescription,
        seoKeywords: dto.seoKeywords,
        canonicalUrl: dto.canonicalUrl,
        metaRobots: dto.metaRobots,
        ogTitle: dto.ogTitle,
        ogDescription: dto.ogDescription,
        ogImage: dto.ogImage,
        twitterCard: dto.twitterCard,
        sitemapInclusion: dto.sitemapInclusion,
        aiSummary: dto.aiSummary,
        tldr: dto.tldr,
        keyTakeaways: dto.keyTakeaways,
        aeoQuickAnswers: dto.aeoQuickAnswers,
        voiceQueries: dto.voiceQueries,
        geoSummary: dto.geoSummary,
        geoEntityTags: dto.geoEntityTags,
        geoTargetRegion: dto.geoTargetRegion,
        citations: dto.citations,
      },
      dto.autoOptimizeSeo !== false,
    );

    const scholarship = await this.prisma.scholarship.create({
      data: {
        scholarshipName,
        slug,
        provider: dto.provider,
        description: dto.description,
        scholarshipType: dto.scholarshipType,
        category: dto.category,
        gender: dto.gender,
        state: stateName,
        stateId,
        states,
        country: dto.country ?? 'India',
        incomeLimit: dto.incomeLimit,
        requiredMarks: dto.requiredMarks,
        eligibility: dto.eligibility,
        amount: dto.amount,
        currency: dto.currency ?? 'INR',
        percentage: dto.percentage,
        applicationMode: dto.applicationMode ?? 'ONLINE',
        applicationStart: dto.applicationStart
          ? new Date(dto.applicationStart)
          : null,
        applicationEnd: dto.applicationEnd
          ? new Date(dto.applicationEnd)
          : null,
        renewalRequired: dto.renewalRequired ?? false,
        requiredDocuments: dto.requiredDocuments ?? [],
        officialWebsite: dto.officialWebsite,
        faqs:
          dto.faqs && Array.isArray(dto.faqs) && dto.faqs.length > 0
            ? dto.faqs
            : bundle.aeoQuickAnswers.length > 0
              ? bundle.aeoQuickAnswers
              : undefined,
        featured: dto.featured ?? false,
        status: dto.status ?? 'PUBLISHED',
      },
      include: {
        stateRelation: { select: { id: true, name: true, code: true } },
      },
    });

    await this.upsertScholarshipSeoMetadata(scholarship.id, bundle);

    await this.auditService.logAction({
      userId: adminId,
      action: 'CREATE_SCHOLARSHIP',
      entity: 'Scholarship',
      entityId: scholarship.id,
      newValue: {
        scholarshipName: scholarship.scholarshipName,
        amount: scholarship.amount,
      },
    });

    if (scholarship.status === 'PUBLISHED') {
      void this.admissionAlerts?.notifySubscribersOnPublish({
        contentType: 'SCHOLARSHIP',
        contentId: scholarship.id,
        title: scholarship.scholarshipName,
        summary:
          scholarship.description ||
          scholarship.eligibility ||
          `${scholarship.provider || 'Scholarship'} opportunity now open.`,
        category: scholarship.category || 'Scholarship',
        urlPath: `/scholarships/${scholarship.slug}`,
      });
    }

    return this.findById(scholarship.id);
  }

  // ─────────────────────────────────────────────────────────────────────────
  // UPDATE
  // ─────────────────────────────────────────────────────────────────────────

  async update(id: string, dto: UpdateScholarshipDto, adminId: string) {
    const existing = await this.prisma.scholarship.findUnique({
      where: { id },
    });
    if (!existing) {
      throw new NotFoundException(`Scholarship with ID ${id} not found`);
    }

    let stateName = dto.state;
    let stateId = dto.stateId;
    if (stateId && !stateName) {
      const st = await this.prisma.state.findUnique({ where: { id: stateId } });
      if (st) stateName = st.name;
    } else if (
      stateName &&
      stateId === undefined &&
      !['all india', 'national', 'central'].includes(stateName.trim().toLowerCase())
    ) {
      const st = await this.prisma.state.findFirst({
        where: {
          OR: [
            { name: { equals: stateName.trim(), mode: 'insensitive' } },
            { code: { equals: stateName.trim().toUpperCase() } },
          ],
        },
      });
      if (st) {
        stateId = st.id;
        stateName = st.name;
      }
    }

    const nextName = dto.scholarshipName
      ? dto.scholarshipName.trim()
      : existing.scholarshipName;
    const nextStateId = stateId !== undefined ? stateId || null : existing.stateId;
    const nextStateName =
      stateName !== undefined ? stateName || null : existing.state;

    if (
      dto.scholarshipName !== undefined ||
      dto.stateId !== undefined ||
      dto.state !== undefined
    ) {
      await this.assertNoDuplicateScholarship(
        nextName,
        nextStateId,
        nextStateName,
        id,
      );
    }

    const existingSeo = await this.prisma.seoMetadata.findUnique({
      where: {
        entityType_entityId: { entityType: 'SCHOLARSHIP', entityId: id },
      },
    });
    const existingOg = (existingSeo?.openGraph as any) || {};
    const existingTw = (existingSeo?.twitterCard as any) || {};
    const existingSchema = (existingSeo?.schemaOrg as any) || {};
    const existingAeo = existingSchema.aeo || {};
    const existingGeo = existingSchema.geo || {};

    const bundle = buildScholarshipSeoAeoGeoBundle(
      {
        id,
        scholarshipName: nextName,
        slug: existing.slug,
        provider:
          dto.provider !== undefined ? dto.provider : existing.provider,
        description:
          dto.description !== undefined
            ? dto.description
            : existing.description,
        scholarshipType:
          dto.scholarshipType !== undefined
            ? dto.scholarshipType
            : existing.scholarshipType,
        category:
          dto.category !== undefined ? dto.category : existing.category,
        gender: dto.gender !== undefined ? dto.gender : existing.gender,
        state: nextStateName,
        stateId: nextStateId,
        incomeLimit:
          dto.incomeLimit !== undefined
            ? dto.incomeLimit
            : existing.incomeLimit,
        requiredMarks:
          dto.requiredMarks !== undefined
            ? dto.requiredMarks
            : existing.requiredMarks,
        eligibility:
          dto.eligibility !== undefined
            ? dto.eligibility
            : existing.eligibility,
        amount: dto.amount !== undefined ? dto.amount : existing.amount,
        currency:
          dto.currency !== undefined ? dto.currency : existing.currency,
        percentage:
          dto.percentage !== undefined ? dto.percentage : existing.percentage,
        applicationMode:
          dto.applicationMode !== undefined
            ? dto.applicationMode
            : existing.applicationMode,
        applicationStart:
          dto.applicationStart !== undefined
            ? dto.applicationStart
            : existing.applicationStart,
        applicationEnd:
          dto.applicationEnd !== undefined
            ? dto.applicationEnd
            : existing.applicationEnd,
        renewalRequired:
          dto.renewalRequired !== undefined
            ? dto.renewalRequired
            : existing.renewalRequired,
        requiredDocuments:
          dto.requiredDocuments !== undefined
            ? dto.requiredDocuments
            : existing.requiredDocuments,
        officialWebsite:
          dto.officialWebsite !== undefined
            ? dto.officialWebsite
            : existing.officialWebsite,
        faqs: dto.faqs !== undefined ? dto.faqs : existing.faqs,
        seoTitle: dto.seoTitle ?? existingSeo?.seoTitle,
        seoDescription: dto.seoDescription ?? existingSeo?.seoDescription,
        seoKeywords: dto.seoKeywords ?? existingOg.keywords,
        canonicalUrl: dto.canonicalUrl ?? existingSeo?.canonicalUrl,
        metaRobots: dto.metaRobots ?? existingSeo?.robots,
        ogTitle: dto.ogTitle ?? existingOg.title,
        ogDescription: dto.ogDescription ?? existingOg.description,
        ogImage: dto.ogImage ?? existingOg.image,
        twitterCard: dto.twitterCard ?? existingTw.card,
        sitemapInclusion:
          dto.sitemapInclusion ?? existingSeo?.sitemapInclusion ?? true,
        aiSummary: dto.aiSummary ?? existingAeo.aiSummary,
        tldr: dto.tldr ?? existingAeo.tldr,
        keyTakeaways: dto.keyTakeaways ?? existingAeo.keyTakeaways,
        aeoQuickAnswers: dto.aeoQuickAnswers ?? existingAeo.quickAnswers,
        voiceQueries: dto.voiceQueries ?? existingAeo.voiceQueries,
        geoSummary: dto.geoSummary ?? existingGeo.geoSummary,
        geoEntityTags: dto.geoEntityTags ?? existingGeo.entityTags,
        geoTargetRegion: dto.geoTargetRegion ?? existingGeo.targetRegion,
        citations: dto.citations ?? existingGeo.citations,
      },
      dto.autoOptimizeSeo !== false,
    );

    const updateData: Prisma.ScholarshipUpdateInput = {
      ...(dto.scholarshipName !== undefined && {
        scholarshipName: nextName,
      }),
      ...(dto.provider !== undefined && { provider: dto.provider }),
      ...(dto.description !== undefined && { description: dto.description }),
      ...(dto.scholarshipType !== undefined && {
        scholarshipType: dto.scholarshipType,
      }),
      ...(dto.category !== undefined && { category: dto.category }),
      ...(dto.gender !== undefined && { gender: dto.gender }),
      ...(stateName !== undefined && { state: stateName }),
      ...(stateId !== undefined && {
        stateRelation: stateId
          ? { connect: { id: stateId } }
          : { disconnect: true },
      }),
      ...(dto.states !== undefined && { states: dto.states }),
      ...(dto.country !== undefined && { country: dto.country }),
      ...(dto.incomeLimit !== undefined && { incomeLimit: dto.incomeLimit }),
      ...(dto.requiredMarks !== undefined && {
        requiredMarks: dto.requiredMarks,
      }),
      ...(dto.eligibility !== undefined && { eligibility: dto.eligibility }),
      ...(dto.amount !== undefined && { amount: dto.amount }),
      ...(dto.currency !== undefined && { currency: dto.currency }),
      ...(dto.percentage !== undefined && { percentage: dto.percentage }),
      ...(dto.applicationMode !== undefined && {
        applicationMode: dto.applicationMode,
      }),
      ...(dto.applicationStart !== undefined && {
        applicationStart: dto.applicationStart
          ? new Date(dto.applicationStart)
          : null,
      }),
      ...(dto.applicationEnd !== undefined && {
        applicationEnd: dto.applicationEnd
          ? new Date(dto.applicationEnd)
          : null,
      }),
      ...(dto.renewalRequired !== undefined && {
        renewalRequired: dto.renewalRequired,
      }),
      ...(dto.requiredDocuments !== undefined && {
        requiredDocuments: dto.requiredDocuments,
      }),
      ...(dto.officialWebsite !== undefined && {
        officialWebsite: dto.officialWebsite,
      }),
      ...(dto.faqs !== undefined && { faqs: dto.faqs }),
      ...(dto.featured !== undefined && { featured: dto.featured }),
      ...(dto.status !== undefined && { status: dto.status }),
    };

    const updated = await this.prisma.scholarship.update({
      where: { id },
      data: updateData,
      include: {
        stateRelation: { select: { id: true, name: true, code: true } },
      },
    });

    await this.upsertScholarshipSeoMetadata(id, bundle);

    await this.auditService.logAction({
      userId: adminId,
      action: 'UPDATE_SCHOLARSHIP',
      entity: 'Scholarship',
      entityId: id,
      oldValue: {
        scholarshipName: existing.scholarshipName,
        status: existing.status,
      },
      newValue: {
        scholarshipName: updated.scholarshipName,
        status: updated.status,
      },
    });

    if (existing.status !== 'PUBLISHED' && updated.status === 'PUBLISHED') {
      void this.admissionAlerts?.notifySubscribersOnPublish({
        contentType: 'SCHOLARSHIP',
        contentId: updated.id,
        title: updated.scholarshipName,
        summary:
          updated.description ||
          updated.eligibility ||
          `${updated.provider || 'Scholarship'} opportunity now open.`,
        category: updated.category || 'Scholarship',
        urlPath: `/scholarships/${updated.slug}`,
      });
    }

    return this.findById(id);
  }

  // ─────────────────────────────────────────────────────────────────────────
  // SOFT DELETE
  // ─────────────────────────────────────────────────────────────────────────

  async softDelete(id: string, adminId: string) {
    const existing = await this.prisma.scholarship.findUnique({
      where: { id },
    });
    if (!existing) {
      throw new NotFoundException(`Scholarship with ID ${id} not found`);
    }

    await this.prisma.scholarship.update({
      where: { id },
      data: { status: 'ARCHIVED' },
    });

    await this.auditService.logAction({
      userId: adminId,
      action: 'DELETE_SCHOLARSHIP',
      entity: 'Scholarship',
      entityId: id,
      oldValue: { status: existing.status },
      newValue: { status: 'ARCHIVED' },
    });

    return { message: 'Scholarship archived successfully', id };
  }

  // ─────────────────────────────────────────────────────────────────────────
  // EXPORT
  // ─────────────────────────────────────────────────────────────────────────

  async getExportData(query: ScholarshipQueryDto) {
    const result = await this.findAll({ ...query, page: 1, limit: 10000 });
    return result.data;
  }

  // ─────────────────────────────────────────────────────────────────────────
  // HELPERS
  // ─────────────────────────────────────────────────────────────────────────

  async assertNoDuplicateScholarship(
    scholarshipName: string,
    stateId: string | null,
    state: string | null,
    excludeId?: string,
  ): Promise<void> {
    const existingList = await this.prisma.scholarship.findMany({
      where: {
        status: { not: 'ARCHIVED' },
        ...(excludeId ? { id: { not: excludeId } } : {}),
      },
      select: {
        id: true,
        scholarshipName: true,
        slug: true,
        stateId: true,
        state: true,
      },
    });

    const dup = existingList.find((ex) =>
      isDuplicateScholarshipScope(
        { scholarshipName, stateId, state },
        {
          scholarshipName: ex.scholarshipName,
          stateId: ex.stateId,
          state: ex.state,
        },
      ),
    );

    if (dup) {
      throw new ConflictException(
        `Scholarship "${dup.scholarshipName}" already exists (slug: ${dup.slug}). Duplicate scholarships are not allowed.`,
      );
    }
  }

  async upsertScholarshipSeoMetadata(
    scholarshipId: string,
    bundle: ReturnType<typeof buildScholarshipSeoAeoGeoBundle>,
  ) {
    try {
      await this.prisma.seoMetadata.upsert({
        where: {
          entityType_entityId: {
            entityType: 'SCHOLARSHIP',
            entityId: scholarshipId,
          },
        },
        create: {
          entityType: 'SCHOLARSHIP',
          entityId: scholarshipId,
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
      // Non-fatal fallback
    }
  }

  private async attachSeoMetadataBatch<T extends Record<string, any>>(
    scholarships: T[],
  ): Promise<Array<T & Record<string, any>>> {
    if (!scholarships.length) return [];
    const ids = scholarships.map((s) => s.id).filter(Boolean);

    let metaMap = new Map<string, any>();
    try {
      const metas = await this.prisma.seoMetadata.findMany({
        where: {
          entityType: 'SCHOLARSHIP',
          entityId: { in: ids },
        },
      });
      metaMap = new Map(metas.map((m) => [m.entityId, m]));
    } catch {
      // Ignore
    }

    return scholarships.map((s) => {
      const meta = metaMap.get(s.id);
      const og = (meta?.openGraph as any) || {};
      const tw = (meta?.twitterCard as any) || {};
      const schemaWrapper = (meta?.schemaOrg as any) || {};
      const aeo = schemaWrapper.aeo || {};
      const geo = schemaWrapper.geo || {};

      const bundle = buildScholarshipSeoAeoGeoBundle(
        {
          id: s.id,
          scholarshipName: s.scholarshipName,
          slug: s.slug,
          provider: s.provider,
          description: s.description,
          scholarshipType: s.scholarshipType,
          category: s.category,
          gender: s.gender,
          state: s.stateRelation?.name || s.state,
          stateId: s.stateId,
          incomeLimit: s.incomeLimit,
          requiredMarks: s.requiredMarks,
          eligibility: s.eligibility,
          amount: s.amount,
          currency: s.currency,
          percentage: s.percentage,
          applicationMode: s.applicationMode,
          applicationStart: s.applicationStart,
          applicationEnd: s.applicationEnd,
          renewalRequired: s.renewalRequired,
          requiredDocuments: s.requiredDocuments,
          officialWebsite: s.officialWebsite,
          faqs: s.faqs,
          seoTitle: meta?.seoTitle,
          seoDescription: meta?.seoDescription,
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
          createdAt: s.createdAt,
          updatedAt: s.updatedAt,
        },
        true,
      );

      return {
        ...s,
        seoTitle: bundle.seoTitle,
        seoDescription: bundle.seoDescription,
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
    while (await this.prisma.scholarship.findUnique({ where: { slug } })) {
      slug = `${base}-${counter}`;
      counter++;
    }
    return slug;
  }
}
