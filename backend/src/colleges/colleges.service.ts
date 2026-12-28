import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateCollegeDto } from './dto/create-college.dto';
import { UpdateCollegeDto } from './dto/update-college.dto';
import { CreateCourseDto } from './dto/create-course.dto';
import { AuditService } from '../audit/audit.service';
import { CourseMasterService } from '../courses/course-master.service';
import {
  analyzeCanonicalCourse,
  inferCourseCategory,
} from '../courses/course-canonical.util';
import { Prisma } from '@prisma/client';
import { join, extname } from 'path';
import * as fs from 'fs';
import { randomUUID } from 'crypto';

@Injectable()
export class CollegesService {
  constructor(
    private prisma: PrismaService,
    private auditService: AuditService,
    private courseMasterService: CourseMasterService,
  ) {}

  async getDashboardStats() {
    const [
      totalColleges,
      featuredColleges,
      activeColleges,
      governmentCount,
      privateCount,
      deemedCount,
      autonomousCount,
      statesCoveredResult,
      totalStudentsEnrolled,
    ] = await Promise.all([
      this.prisma.college.count({ where: { status: { not: 'ARCHIVED' } } }),
      this.prisma.college.count({
        where: { featured: true, status: { not: 'ARCHIVED' } },
      }),
      this.prisma.college.count({ where: { status: 'PUBLISHED' } }),
      this.prisma.college.count({
        where: { ownership: 'GOVERNMENT', status: { not: 'ARCHIVED' } },
      }),
      this.prisma.college.count({
        where: { ownership: 'PRIVATE', status: { not: 'ARCHIVED' } },
      }),
      this.prisma.college.count({
        where: { type: 'DEEMED', status: { not: 'ARCHIVED' } },
      }),
      this.prisma.college.count({
        where: { type: 'AUTONOMOUS', status: { not: 'ARCHIVED' } },
      }),
      this.prisma.college.groupBy({
        by: ['state'],
        where: { status: { not: 'ARCHIVED' } },
      }),
      // Calculate total enrolled students from Applications where status is ADMISSION_CONFIRMED or STUDENT_ENROLLED
      this.prisma.application.count({
        where: { status: { in: ['ADMISSION_CONFIRMED', 'STUDENT_ENROLLED'] } },
      }),
    ]);

    // Average rating can be derived from CollegeReview or simulated for now if reviews don't exist
    const reviewsAgg = await this.prisma.collegeReview.aggregate({
      _avg: { rating: true },
    });
    const averageRating = reviewsAgg._avg.rating || 0;

    return {
      totalColleges,
      statesCovered: statesCoveredResult.length,
      featuredColleges,
      activeColleges,
      totalStudentsEnrolled,
      averageRating: averageRating.toFixed(1),
      governmentCount,
      privateCount,
      deemedCount,
      autonomousCount,
    };
  }

  async getAllColleges(filters?: {
    q?: string;
    page?: number;
    limit?: number;
    budgetMin?: number;
    budgetMax?: number;
    placementMin?: number;
    ownership?: string;
    state?: string;
    city?: string;
    hostel?: boolean;
    drccAccepted?: boolean;
    approval?: string;
    naacGrade?: string;
    featured?: boolean;
    status?: string;
    courseMasterId?: string;
  }) {
    const {
      q,
      page = 1,
      limit = 20,
      budgetMin,
      budgetMax,
      placementMin,
      ownership,
      state,
      city,
      hostel,
      drccAccepted,
      approval,
      naacGrade,
      featured,
      status,
      courseMasterId,
    } = filters || {};

    const whereClause: Prisma.CollegeWhereInput = {
      status: status ? (status as any) : { not: 'ARCHIVED' },
    };

    if (q) {
      whereClause.OR = [
        { name: { contains: q, mode: 'insensitive' } },
        { city: { contains: q, mode: 'insensitive' } },
        { state: { contains: q, mode: 'insensitive' } },
        { university: { contains: q, mode: 'insensitive' } },
      ];
    }

    if (state) {
      whereClause.AND = [
        ...((whereClause.AND as any[]) || []),
        {
          OR: [
            { state: { equals: state, mode: 'insensitive' } },
            { stateId: state },
            { stateRelation: { name: { equals: state, mode: 'insensitive' } } },
            { stateRelation: { code: { equals: state.toUpperCase() } } },
          ],
        },
      ];
    }
    if (city) {
      whereClause.AND = [
        ...((whereClause.AND as any[]) || []),
        {
          OR: [
            { city: { equals: city, mode: 'insensitive' } },
            { districtId: city },
            { districtRelation: { name: { equals: city, mode: 'insensitive' } } },
          ],
        },
      ];
    }
    if (ownership) whereClause.ownership = ownership as any;
    if (hostel !== undefined) whereClause.hostelAvailable = hostel;
    if (drccAccepted !== undefined) whereClause.drccAccepted = drccAccepted;
    if (placementMin) whereClause.highestPackage = { gte: placementMin };
    if (naacGrade) whereClause.naacGrade = naacGrade;
    if (featured !== undefined) whereClause.featured = featured;
    if (approval) {
      whereClause.approvals = { has: approval };
    }

    if (courseMasterId) {
      whereClause.AND = [
        ...((whereClause.AND as any[]) || []),
        {
          courses: {
            some: {
              status: 'PUBLISHED',
              OR: [
                { courseMasterId },
                { id: courseMasterId },
                { courseMaster: { slug: courseMasterId } },
              ],
            },
          },
        },
      ];
    }

    if (budgetMin !== undefined || budgetMax !== undefined) {
      whereClause.courses = {
        some: {
          totalFees: {
            gte: budgetMin ?? 0,
            lte: budgetMax ?? 99999999,
          },
        },
      };
    }

    const skip = (page - 1) * limit;

    const [data, total] = await Promise.all([
      this.prisma.college.findMany({
        where: whereClause,
        skip,
        take: limit,
        orderBy: featured ? [{ featured: 'desc' }, { createdAt: 'desc' }] : { createdAt: 'desc' },
        include: {
          stateRelation: { select: { id: true, name: true, code: true } },
          districtRelation: { select: { id: true, name: true, code: true } },
          courses: {
            where: { status: 'PUBLISHED' },
          },
          _count: {
            select: { applications: true },
          },
        },
      }),
      this.prisma.college.count({ where: whereClause }),
    ]);

    return { data, total, page, limit };
  }

  /**
   * Lightweight list of all non-archived colleges for dropdown pickers (Apply Now, lead forms, etc.).
   */
  async getCollegeOptions(filters?: { q?: string; state?: string }) {
    const whereClause: Prisma.CollegeWhereInput = {
      status: { not: 'ARCHIVED' },
    };
    if (filters?.state) {
      whereClause.state = { equals: filters.state, mode: 'insensitive' };
    }
    if (filters?.q && filters.q.trim()) {
      const kw = filters.q.trim();
      whereClause.OR = [
        { name: { contains: kw, mode: 'insensitive' } },
        { city: { contains: kw, mode: 'insensitive' } },
        { state: { contains: kw, mode: 'insensitive' } },
      ];
    }
    const data = await this.prisma.college.findMany({
      where: whereClause,
      orderBy: [{ name: 'asc' }],
      select: {
        id: true,
        name: true,
        slug: true,
        city: true,
        state: true,
      },
    });
    return { data, total: data.length };
  }

  async getCollegeById(idOrSlug: string) {
    const cleanKey = (idOrSlug || '').trim();
    const college = await this.prisma.college.findFirst({
      where: {
        OR: [
          { id: cleanKey },
          { slug: { equals: cleanKey, mode: 'insensitive' } },
        ],
      },
      include: {
        stateRelation: true,
        districtRelation: true,
        courses: {
          where: { status: { not: 'ARCHIVED' } },
          include: {
            branches: true,
            courseMaster: { select: { id: true, name: true, slug: true } },
          },
        },
        gallery: {
          orderBy: { sortOrder: 'asc' },
        },
        CollegeFAQ: {
          orderBy: { sortOrder: 'asc' },
        },
        StudyMaterial: {
          where: { status: 'PUBLISHED' },
        },
        faqs: {
          orderBy: { displayOrder: 'asc' },
        },
        reviews: {
          where: { status: 'APPROVED' },
          take: 20,
          orderBy: { createdAt: 'desc' },
          include: {
            user: { select: { fullName: true } },
          },
        },
        _count: {
          select: {
            applications: true,
            courses: true,
            gallery: true,
            StudyMaterial: true,
          },
        },
      },
    });

    if (!college) {
      throw new NotFoundException(`College "${cleanKey}" not found`);
    }

    if (Array.isArray(college.courses) && college.courses.length > 0) {
      college.courses = this.deduplicateCollegeCourses(college.courses);
    }

    return college;
  }

  private deduplicateCollegeCourses<T extends { id?: string; name?: string; courseMasterId?: string | null; campus?: string | null }>(
    courses: T[],
  ): T[] {
    const seen = new Set<string>();
    const result: T[] = [];
    for (const c of courses) {
      if (!c?.name?.trim()) continue;
      const canonicalKey =
        c.courseMasterId || analyzeCanonicalCourse({ name: c.name }).canonicalKey;
      const key = `${canonicalKey}::${(c.campus || '').trim().toLowerCase()}`;
      if (seen.has(key)) continue;
      seen.add(key);
      result.push(c);
    }
    return result;
  }

  async compareColleges(ids: string[]) {
    const cleanIds = Array.from(new Set((ids || []).map((id) => id?.trim()).filter(Boolean)));
    if (cleanIds.length === 0) {
      return [];
    }

    const colleges = await this.prisma.college.findMany({
      where: { id: { in: cleanIds } },
      include: {
        stateRelation: { select: { id: true, name: true, code: true } },
        districtRelation: { select: { id: true, name: true, code: true } },
        courses: {
          where: { status: 'PUBLISHED' },
          include: {
            branches: true,
          },
          orderBy: { totalFees: 'asc' },
        },
        _count: {
          select: {
            courses: true,
            reviews: true,
            gallery: true,
            StudyMaterial: true,
          },
        },
      },
    });

    const byId = new Map(colleges.map((c) => [c.id, c]));
    const ordered = cleanIds.map((id) => byId.get(id)).filter((c): c is NonNullable<typeof c> => Boolean(c));

    return ordered.map((c) => ({
      ...c,
      availabilityDisclaimer: 'Availability subject to college confirmation.',
    }));
  }

  private mapDtoToData(dto: Partial<CreateCollegeDto>, isUpdate = false): any {
    const data: any = {};

    if (dto.name !== undefined) {
      data.name = dto.name;
      data.slug = dto.name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)+/g, '');
    }

    if (dto.shortDescription !== undefined) data.shortDescription = dto.shortDescription;
    if (dto.fullDescription !== undefined) data.fullDescription = dto.fullDescription;
    if (dto.logo !== undefined) data.logo = dto.logo;
    if (dto.banner !== undefined) data.banner = dto.banner;
    if (dto.brochureUrl !== undefined) data.brochureUrl = dto.brochureUrl;
    if (dto.establishedYear !== undefined) data.establishedYear = dto.establishedYear;
    if (dto.ownership !== undefined) data.ownership = dto.ownership;
    if (dto.type !== undefined) data.type = dto.type;
    if (dto.university !== undefined) data.university = dto.university;
    if (dto.accreditation !== undefined) data.accreditation = dto.accreditation;
    if (dto.approvals !== undefined) data.approvals = dto.approvals;
    if (dto.ranking !== undefined) data.ranking = dto.ranking;
    if (dto.nirfRanking !== undefined) data.nirfRanking = dto.nirfRanking;
    if (dto.naacGrade !== undefined) data.naacGrade = dto.naacGrade;
    if (dto.city !== undefined) data.city = dto.city;
    if (dto.state !== undefined) data.state = dto.state;
    if (dto.stateId !== undefined) data.stateId = dto.stateId;
    if (dto.districtId !== undefined) data.districtId = dto.districtId;
    if (dto.address !== undefined) data.address = dto.address;
    if (dto.pincode !== undefined) data.pincode = dto.pincode;
    if (dto.latitude !== undefined) data.latitude = dto.latitude;
    if (dto.longitude !== undefined) data.longitude = dto.longitude;
    if (dto.website !== undefined) data.website = dto.website;
    if (dto.email !== undefined) data.email = dto.email;
    if (dto.phone !== undefined) data.phone = dto.phone;
    if (dto.whatsapp !== undefined) data.whatsapp = dto.whatsapp;
    if (dto.contactPerson !== undefined) data.contactPerson = dto.contactPerson;
    if (dto.placementPercentage !== undefined) data.placementPercentage = dto.placementPercentage;
    if (dto.highestPackage !== undefined) data.highestPackage = dto.highestPackage;
    if (dto.averagePackage !== undefined) data.averagePackage = dto.averagePackage;
    if (dto.medianPackage !== undefined) data.medianPackage = dto.medianPackage;
    if (dto.placementCompanies !== undefined) data.placementCompanies = dto.placementCompanies;
    if (dto.placementInfo !== undefined) data.placementInfo = dto.placementInfo;
    if (dto.placementYear !== undefined) data.placementYear = dto.placementYear;
    if (dto.campusArea !== undefined) data.campusArea = dto.campusArea;
    if (dto.recognitionSummary !== undefined) data.recognitionSummary = dto.recognitionSummary;
    if (dto.rankingHighlights !== undefined) data.rankingHighlights = dto.rankingHighlights;
    if (dto.admissionProcess !== undefined) data.admissionProcess = dto.admissionProcess;
    if (dto.eligibilitySummary !== undefined) data.eligibilitySummary = dto.eligibilitySummary;
    if (dto.acceptedExams !== undefined) data.acceptedExams = dto.acceptedExams;
    if (dto.importantDates !== undefined) data.importantDates = dto.importantDates;
    if (dto.cutoffHighlights !== undefined) data.cutoffHighlights = dto.cutoffHighlights;
    if (dto.scholarshipDetails !== undefined) data.scholarshipDetails = dto.scholarshipDetails;
    if (dto.relatedTags !== undefined) data.relatedTags = dto.relatedTags;
    if (dto.reviewBreakdown !== undefined) data.reviewBreakdown = dto.reviewBreakdown;
    if (dto.feeStructureNote !== undefined) data.feeStructureNote = dto.feeStructureNote;
    if (dto.oneTimeFees !== undefined) data.oneTimeFees = dto.oneTimeFees;
    if (dto.hostelOverview !== undefined) data.hostelOverview = dto.hostelOverview;
    if (dto.hostelSecurityDeposit !== undefined) data.hostelSecurityDeposit = dto.hostelSecurityDeposit;
    if (dto.boysHostelCapacity !== undefined) data.boysHostelCapacity = dto.boysHostelCapacity;
    if (dto.girlsHostelCapacity !== undefined) data.girlsHostelCapacity = dto.girlsHostelCapacity;
    if (dto.hostelRoomTypes !== undefined) data.hostelRoomTypes = dto.hostelRoomTypes;
    if (dto.transportDetails !== undefined) data.transportDetails = dto.transportDetails;
    if (dto.totalRecruiters !== undefined) data.totalRecruiters = dto.totalRecruiters;
    if (dto.totalOffers !== undefined) data.totalOffers = dto.totalOffers;
    if (dto.internationalHighestPackage !== undefined) data.internationalHighestPackage = dto.internationalHighestPackage;
    if (dto.internshipSupport !== undefined) data.internshipSupport = dto.internshipSupport;
    if (dto.placementSectors !== undefined) data.placementSectors = dto.placementSectors;
    if (dto.placementStats !== undefined) data.placementStats = dto.placementStats;
    if (dto.academicResources !== undefined) data.academicResources = dto.academicResources;
    if (dto.campusVideoUrl !== undefined) data.campusVideoUrl = dto.campusVideoUrl;
    if (dto.campusVideos !== undefined) data.campusVideos = dto.campusVideos;
    if (dto.hostelAvailable !== undefined) data.hostelAvailable = dto.hostelAvailable;
    if (dto.boysHostelAvailable !== undefined) data.boysHostelAvailable = dto.boysHostelAvailable;
    if (dto.girlsHostelAvailable !== undefined) data.girlsHostelAvailable = dto.girlsHostelAvailable;
    if (dto.hostelFee !== undefined) data.hostelFee = dto.hostelFee;
    if (dto.hostelFacilities !== undefined) data.hostelFacilities = dto.hostelFacilities;
    if (dto.messInfo !== undefined) data.messInfo = dto.messInfo;
    if (dto.otherFacilities !== undefined) data.otherFacilities = dto.otherFacilities;
    if (dto.transportAvailable !== undefined) data.transportAvailable = dto.transportAvailable;
    if (dto.scholarshipAvailable !== undefined) data.scholarshipAvailable = dto.scholarshipAvailable;
    if (dto.drccAccepted !== undefined) data.drccAccepted = dto.drccAccepted;
    if (dto.applicationFee !== undefined) data.applicationFee = dto.applicationFee;
    if (dto.featured !== undefined) data.featured = dto.featured;
    if (dto.verified !== undefined) data.verified = dto.verified;
    if (dto.status !== undefined) data.status = dto.status;
    if (dto.seoTitle !== undefined) data.seoTitle = dto.seoTitle;
    if (dto.seoDescription !== undefined) data.seoDescription = dto.seoDescription;
    if (dto.seoKeywords !== undefined) data.seoKeywords = dto.seoKeywords;
    if (dto.rating !== undefined) data.rating = dto.rating;

    // Apply defaults only on create (not update)
    if (!isUpdate) {
      if (data.status === undefined) data.status = 'PUBLISHED';
      if (data.rating === undefined) data.rating = 4.2;
      if (data.hostelAvailable === undefined) {
        data.hostelAvailable = !!(data.boysHostelAvailable || data.girlsHostelAvailable);
      }
      if (data.boysHostelAvailable === undefined) data.boysHostelAvailable = false;
      if (data.girlsHostelAvailable === undefined) data.girlsHostelAvailable = false;
      if (data.transportAvailable === undefined) data.transportAvailable = false;
      if (data.scholarshipAvailable === undefined) data.scholarshipAvailable = false;
      if (data.placementCompanies === undefined) data.placementCompanies = [];
      if (data.hostelFacilities === undefined) data.hostelFacilities = [];
      if (data.otherFacilities === undefined) data.otherFacilities = [];
      if (data.seoKeywords === undefined) data.seoKeywords = [];
      if (data.acceptedExams === undefined) data.acceptedExams = [];
      if (data.relatedTags === undefined) data.relatedTags = [];
      if (data.placementSectors === undefined) data.placementSectors = [];
    }

    return data;
  }

  private async resolveGeography(data: any) {
    if (data.stateId) {
      const stateObj = await this.prisma.state.findUnique({
        where: { id: data.stateId },
      });
      if (stateObj) {
        data.state = stateObj.name;
      }
    } else if (data.state) {
      const stateObj = await this.prisma.state.findFirst({
        where: {
          OR: [
            { name: { equals: data.state.trim(), mode: 'insensitive' } },
            { code: { equals: data.state.trim().toUpperCase() } },
          ],
        },
      });
      if (stateObj) {
        data.stateId = stateObj.id;
        data.state = stateObj.name;
      }
    }

    if (data.districtId) {
      const districtObj = await this.prisma.district.findUnique({
        where: { id: data.districtId },
      });
      if (districtObj) {
        data.city = districtObj.name;
        if (!data.stateId) {
          data.stateId = districtObj.stateId;
          const st = await this.prisma.state.findUnique({ where: { id: districtObj.stateId } });
          if (st) data.state = st.name;
        }
      }
    } else if (data.city) {
      const districtWhere: any = {
        name: { equals: data.city.trim(), mode: 'insensitive' },
      };
      if (data.stateId) {
        districtWhere.stateId = data.stateId;
      }
      const districtObj = await this.prisma.district.findFirst({
        where: districtWhere,
      });
      if (districtObj) {
        data.districtId = districtObj.id;
      }
    }
  }

  private buildCourseSlug(name: string, seed: string, idx: number): string {
    const base = (name || 'course')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)+/g, '');
    return `${base || 'course'}-${seed}-${Date.now().toString(36)}-${idx}`;
  }

  private normalizeCoursePayload(c: any) {
    const numOrNull = (v: any) =>
      v === undefined || v === null || v === '' ? null : Number(v);
    const strOrNull = (v: any) =>
      v === undefined || v === null || String(v).trim() === '' ? null : String(v).trim();
    const payload: any = {
      name: String(c.name || '').trim(),
      level: c.level || 'UG',
      category: c.category || 'OTHER',
      duration: String(c.duration || '4 Years').trim(),
      totalFees: numOrNull(c.totalFees !== undefined ? c.totalFees : c.fees),
      semesterFees: numOrNull(c.semesterFees),
      applicationFee: numOrNull(c.applicationFee),
      seats: numOrNull(c.seats),
      specialization: strOrNull(c.specialization),
      eligibility: strOrNull(c.eligibility),
      scholarshipInfo: strOrNull(c.scholarshipInfo),
      entranceExam: strOrNull(c.entranceExam),
      careerScope: strOrNull(c.careerScope),
      averageSalary: numOrNull(c.averageSalary),
      description: strOrNull(c.description),
      mode: c.mode || 'FULL_TIME',
      status: c.status || 'PUBLISHED',
    };

    const optionalPassThrough = [
      'campus',
      'academicSession',
      'programCode',
      'cutoffInfo',
      'admissionDates',
      'placementStats',
      'outcomeEvidenceUrl',
      'syllabus',
      'eligibleLevels',
      'eligibleStreams',
      'programmeType',
      'brochureUrl',
      'introVideoUrl',
      'degreeType',
      'stream',
      'language',
      'accreditations',
      'rankingHighlights',
      'highlights',
      'minimumMarks',
      'requiredSubjects',
      'examAuthority',
      'admissionRoute',
      'applicationProcess',
      'counsellingProcess',
      'documentChecklist',
      'importantDates',
      'admissionStages',
      'courseStructure',
      'semesterDetails',
      'electivesOffered',
      'studyAbroadOptions',
      'peos',
      'programOutcomes',
      'programSpecificOutcomes',
      'practicalTraining',
      'internshipInfo',
      'technicalSkills',
      'professionalSkills',
      'certifications',
      'careerProspects',
      'industries',
      'governmentOpportunities',
      'privateOpportunities',
      'entrepreneurshipOptions',
      'higherEducationPaths',
      'scholarshipSlabs',
      'placementHighlights',
      'researchHighlights',
      'registrationFeeNote',
      'examFeeNote',
      'hostelCostNote',
      'feeBreakdown',
      'educationLoanInfo',
      'faqs',
      'studentCreditCardAvailable',
      'studentCreditCardStates',
      'studentCreditCardNote',
    ];
    for (const key of optionalPassThrough) {
      if (c[key] !== undefined) {
        payload[key] = c[key];
      }
    }
    return payload;
  }

  async createCollege(dto: CreateCollegeDto, adminId: string) {
    const data = this.mapDtoToData(dto);
    await this.resolveGeography(data);

    // Ensure unique slug if duplicate college name exists
    if (data.slug) {
      const slugMatch = await this.prisma.college.findUnique({ where: { slug: data.slug } });
      if (slugMatch) {
        data.slug = `${data.slug}-${Date.now().toString(36)}`;
      }
    }

    // If gallery or CollegeFAQ exist, create them along with the college
    if (dto.gallery && dto.gallery.length > 0) {
      data.gallery = {
        create: dto.gallery.map((g, idx) => ({
          imageUrl: g.imageUrl,
          caption: g.caption || '',
          category: g.category || 'Campus',
          sortOrder: g.sortOrder ?? idx,
          isCover: g.isCover ?? (idx === 0),
        })),
      };
    }

    const faqList = dto.CollegeFAQ || dto.faqs;
    if (faqList && faqList.length > 0) {
      data.CollegeFAQ = {
        create: faqList
          .filter((f) => f?.question?.trim() && f?.answer?.trim())
          .map((f, idx) => ({
            question: f.question.trim(),
            answer: f.answer.trim(),
            sortOrder: f.sortOrder ?? idx,
          })),
      };
    }

    const pendingCourses = this.deduplicateCollegeCourses(
      (dto.courses || []).filter((c) => c?.name?.trim()),
    );
    const college = await this.prisma.$transaction(async (tx) => {
      const createdCollege = await tx.college.create({ data });
      for (let idx = 0; idx < pendingCourses.length; idx++) {
        const c = pendingCourses[idx];
        const payload = this.normalizeCoursePayload(c);
        const inferredCat = inferCourseCategory(c.name, (payload as any).category);
        const master = await this.courseMasterService.findOrCreateCanonicalMasterTx(
          tx,
          {
            name: c.name,
            courseMasterId: c.courseMasterId,
            category: inferredCat,
            level: (payload as any).level,
            duration: (payload as any).duration,
            eligibility: (payload as any).eligibility,
            careerScope: (payload as any).careerScope,
            enrichMissingFields: false,
            publishMaster: createdCollege.status === 'PUBLISHED',
          },
        );
        await tx.course.create({
          data: {
            ...(payload as any),
            collegeId: createdCollege.id,
            courseMasterId: master.id,
            category: inferredCat,
            slug: this.buildCourseSlug(
              c.name,
              createdCollege.slug?.slice(-6) || createdCollege.id.slice(-6),
              idx,
            ),
          } as any,
        });
      }
      return createdCollege;
    });

    await this.auditService.logAction({
      userId: adminId,
      action: 'CREATE_COLLEGE',
      entity: 'College',
      entityId: college.id,
      newValue: college as any,
    });

    return this.getCollegeById(college.id);
  }

  async updateCollege(id: string, dto: UpdateCollegeDto, adminId: string) {
    const existing = await this.prisma.college.findUnique({
      where: { id },
      include: {
        courses: {
          where: { status: { not: 'ARCHIVED' } },
          select: { id: true, name: true, courseMasterId: true, campus: true },
        },
      },
    });
    if (!existing) {
      throw new NotFoundException(`College with id ${id} not found`);
    }

    const data = this.mapDtoToData(dto, true);
    await this.resolveGeography(data);

    // For update, preserve existing slug
    delete data.slug;

    const updateQuery: any = { ...data };

    if (dto.gallery) {
      updateQuery.gallery = {
        deleteMany: {},
        create: dto.gallery
          .filter((g) => g?.imageUrl?.trim())
          .map((g, idx) => ({
            imageUrl: g.imageUrl.trim(),
            caption: g.caption || '',
            category: g.category || 'Campus',
            sortOrder: g.sortOrder ?? idx,
            isCover: g.isCover ?? (idx === 0),
          })),
      };
    }

    const faqList = dto.CollegeFAQ ?? dto.faqs;
    if (Array.isArray(faqList)) {
      updateQuery.CollegeFAQ = {
        deleteMany: {},
        create: faqList
          .filter((f) => f?.question?.trim() && f?.answer?.trim())
          .map((f, idx) => ({
            question: f.question.trim(),
            answer: f.answer.trim(),
            sortOrder: f.sortOrder ?? idx,
          })),
      };
    }

    const updated = await this.prisma.college.update({
      where: { id },
      data: updateQuery,
    });

    if (Array.isArray(dto.courses)) {
      const existingIds = new Set(existing.courses.map((c) => c.id));
      const keptIds = new Set<string>();
      const dedupedCourses = this.deduplicateCollegeCourses(
        dto.courses.filter((c) => c?.name?.trim()),
      );

      for (let idx = 0; idx < dedupedCourses.length; idx++) {
        const c = dedupedCourses[idx];
        const payload = this.normalizeCoursePayload(c);
        const inferredCat = inferCourseCategory(c.name, (payload as any).category);
        const master = await this.courseMasterService.findOrCreateCanonicalMasterTx(
          this.prisma,
          {
            name: c.name,
            courseMasterId: c.courseMasterId,
            category: inferredCat,
            level: (payload as any).level,
            duration: (payload as any).duration,
            eligibility: (payload as any).eligibility,
            careerScope: (payload as any).careerScope,
            enrichMissingFields: false,
            publishMaster: updated.status === 'PUBLISHED',
          },
        );

        const incomingCampus = (c.campus || '').trim().toLowerCase();
        const matchedExistingByMaster = existing.courses.find((ec) => {
          if (keptIds.has(ec.id)) return false;
          const existingCampus = (ec.campus || '').trim().toLowerCase();
          const campusCompatible =
            existingCampus === incomingCampus || !existingCampus || !incomingCampus;
          if (!campusCompatible) return false;
          if (ec.courseMasterId && ec.courseMasterId === master.id) return true;
          return ec.name.trim().toLowerCase() === c.name.trim().toLowerCase();
        });

        const targetId =
          c.id && !String(c.id).startsWith('temp-') && existingIds.has(c.id)
            ? c.id
            : matchedExistingByMaster?.id;

        if (targetId) {
          keptIds.add(targetId);
          await this.prisma.course.update({
            where: { id: targetId },
            data: {
              ...(payload as any),
              courseMasterId: master.id,
              category: inferredCat,
            },
          });
        } else {
          const createdCourse = await this.prisma.course.create({
            data: {
              ...(payload as any),
              collegeId: id,
              courseMasterId: master.id,
              category: inferredCat,
              slug: this.buildCourseSlug(c.name, id.slice(-6), idx),
            } as any,
          });
          keptIds.add(createdCourse.id);
        }
      }

      const toArchiveIds = existing.courses
        .map((c) => c.id)
        .filter((cid) => !keptIds.has(cid));
      if (toArchiveIds.length > 0) {
        await this.prisma.course.updateMany({
          where: { id: { in: toArchiveIds }, collegeId: id },
          data: { status: 'ARCHIVED' },
        });
      }
    }

    await this.auditService.logAction({
      userId: adminId,
      action: 'UPDATE_COLLEGE',
      entity: 'College',
      entityId: id,
      oldValue: existing as any,
      newValue: updated as any,
    });

    return this.getCollegeById(id);
  }

  async deactivateCollege(id: string, adminId: string) {
    const existing = await this.prisma.college.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException(`College with id ${id} not found`);
    }

    const updated = await this.prisma.college.update({
      where: { id },
      data: { status: 'ARCHIVED' },
    });

    await this.auditService.logAction({
      userId: adminId,
      action: 'DELETE_COLLEGE',
      entity: 'College',
      entityId: id,
      oldValue: existing as any,
      newValue: { status: 'ARCHIVED' },
    });

    return updated;
  }

  async addCourse(collegeId: string, dto: CreateCourseDto) {
    const college = await this.prisma.college.findUnique({
      where: { id: collegeId },
    });

    if (!college) {
      throw new NotFoundException(`College with id ${collegeId} not found`);
    }

    const inferredCat = inferCourseCategory(dto.name);
    const master = await this.courseMasterService.findOrCreateCanonicalMasterTx(
      this.prisma,
      {
        name: dto.name,
        category: inferredCat,
        duration: dto.duration,
        publishMaster: college.status === 'PUBLISHED',
      },
    );

    return this.prisma.course.create({
      data: {
        collegeId,
        courseMasterId: master.id,
        category: inferredCat,
        name: dto.name,
        duration: dto.duration,
        seats: dto.seats,
        totalFees: dto.fees,
        status: college.status,
        slug:
          dto.name
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/(^-|-$)+/g, '') +
          '-' +
          collegeId,
      },
    });
  }

  async deactivateCourse(courseId: string) {
    const course = await this.prisma.course.findUnique({
      where: { id: courseId },
    });

    if (!course) {
      throw new NotFoundException(`Course with id ${courseId} not found`);
    }

    return this.prisma.course.update({
      where: { id: courseId },
      data: { status: 'ARCHIVED' },
    });
  }

  async updateCourse(courseId: string, dto: CreateCourseDto) {
    const existing = await this.prisma.course.findUnique({
      where: { id: courseId },
      include: { college: { select: { status: true } } },
    });
    if (!existing) {
      throw new NotFoundException(`Course with id ${courseId} not found`);
    }

    const effectiveName = dto.name || existing.name;
    const inferredCat = inferCourseCategory(
      effectiveName,
      dto.category ?? existing.category,
    );
    const effectiveStatus = dto.status ?? existing.status;

    const master = await this.courseMasterService.findOrCreateCanonicalMasterTx(
      this.prisma,
      {
        name: effectiveName,
        courseMasterId: dto.courseMasterId,
        category: inferredCat,
        level: dto.level ?? existing.level,
        duration: dto.duration ?? existing.duration,
        eligibility: dto.eligibility ?? existing.eligibility ?? undefined,
        careerScope: dto.careerScope ?? existing.careerScope ?? undefined,
        publishMaster:
          effectiveStatus === 'PUBLISHED' ||
          existing.college?.status === 'PUBLISHED',
      },
    );

    return this.prisma.course.update({
      where: { id: courseId },
      data: {
        name: dto.name,
        courseMasterId: master.id,
        duration: dto.duration,
        seats: dto.seats,
        totalFees: dto.totalFees !== undefined ? dto.totalFees : dto.fees,
        semesterFees: dto.semesterFees,
        applicationFee: dto.applicationFee,
        level: dto.level,
        category: inferredCat,
        specialization: dto.specialization,
        eligibility: dto.eligibility,
        scholarshipInfo: dto.scholarshipInfo,
        entranceExam: dto.entranceExam,
        careerScope: dto.careerScope,
        averageSalary: dto.averageSalary,
        description: dto.description,
        mode: dto.mode,
        status: dto.status,
      },
    });
  }

  // MEDIA MANAGEMENT & FILE UPLOAD

  async uploadMediaFile(
    collegeId: string,
    file: Express.Multer.File,
    type: 'logo' | 'banner' | 'brochure' | 'gallery',
    extra?: { caption?: string; isCover?: boolean; sortOrder?: number },
    userId?: string,
  ) {
    const college = await this.prisma.college.findUnique({
      where: { id: collegeId },
    });
    if (!college) {
      throw new NotFoundException(`College with id ${collegeId} not found`);
    }

    if (!file || !file.buffer) {
      throw new BadRequestException('File is required for media upload.');
    }

    const ext = extname(file.originalname).toLowerCase();
    const allowedImages = ['.jpg', '.jpeg', '.png', '.webp', '.svg'];
    const allowedDocs = ['.pdf', '.jpg', '.jpeg', '.png', '.webp'];

    if (type === 'brochure') {
      if (!allowedDocs.includes(ext)) {
        throw new BadRequestException(
          `Invalid brochure file type (${ext}). Only PDF, JPG, PNG, and WEBP files are allowed.`,
        );
      }
      if (file.size > 25 * 1024 * 1024) {
        throw new BadRequestException('Brochure file cannot exceed 25MB.');
      }
    } else {
      if (!allowedImages.includes(ext)) {
        throw new BadRequestException(
          `Invalid image file type (${ext}). Only JPG, PNG, WEBP, and SVG files are allowed.`,
        );
      }
      if (file.size > 10 * 1024 * 1024) {
        throw new BadRequestException('Media image cannot exceed 10MB.');
      }
    }

    // Target upload directory
    const targetFolder = type === 'gallery' ? 'gallery' : `${type}s`;
    const uploadDir = join(process.cwd(), 'uploads', 'colleges', targetFolder);
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }

    const safeFileName = `${collegeId}-${type}-${Date.now()}-${randomUUID().substring(0, 8)}${ext}`;
    const filePath = join(uploadDir, safeFileName);
    fs.writeFileSync(filePath, file.buffer);

    const publicUrl = `/uploads/colleges/${targetFolder}/${safeFileName}`;

    if (type === 'logo') {
      if (college.logo) {
        this.cleanupLocalFile(college.logo);
      }
      const updated = await this.prisma.college.update({
        where: { id: collegeId },
        data: { logo: publicUrl },
      });
      return { success: true, type, url: publicUrl, college: updated };
    } else if (type === 'banner') {
      if (college.banner) {
        this.cleanupLocalFile(college.banner);
      }
      const updated = await this.prisma.college.update({
        where: { id: collegeId },
        data: { banner: publicUrl },
      });
      return { success: true, type, url: publicUrl, college: updated };
    } else if (type === 'brochure') {
      if (college.brochureUrl) {
        this.cleanupLocalFile(college.brochureUrl);
      }
      const updated = await this.prisma.college.update({
        where: { id: collegeId },
        data: { brochureUrl: publicUrl },
      });
      return { success: true, type, url: publicUrl, college: updated };
    } else if (type === 'gallery') {
      const isCover = extra?.isCover ?? false;
      if (isCover) {
        await this.prisma.collegeGallery.updateMany({
          where: { collegeId, isCover: true },
          data: { isCover: false },
        });
      }
      const galleryItem = await this.prisma.collegeGallery.create({
        data: {
          collegeId,
          imageUrl: publicUrl,
          caption: extra?.caption || `${college.name} Campus View`,
          sortOrder: extra?.sortOrder ?? 0,
          isCover,
        },
      });
      return { success: true, type, url: publicUrl, galleryItem };
    }

    throw new BadRequestException('Unknown media type.');
  }

  private cleanupLocalFile(relativeOrAbsoluteUrl?: string | null) {
    if (!relativeOrAbsoluteUrl) return;
    try {
      if (relativeOrAbsoluteUrl.startsWith('/uploads/colleges/')) {
        const localPath = join(
          process.cwd(),
          relativeOrAbsoluteUrl.replace(/^\//, ''),
        );
        if (fs.existsSync(localPath)) {
          fs.unlinkSync(localPath);
        }
      }
    } catch {
      // Silently catch cleanup errors
    }
  }

  // GALLERY MANAGEMENT

  async addGalleryImage(
    collegeId: string,
    data: { imageUrl: string; caption?: string; category?: string; sortOrder?: number; isCover?: boolean },
  ) {
    const college = await this.prisma.college.findUnique({ where: { id: collegeId } });
    if (!college) {
      throw new NotFoundException(`College with id ${collegeId} not found`);
    }

    if (data.isCover) {
      // Unset previous cover images
      await this.prisma.collegeGallery.updateMany({
        where: { collegeId, isCover: true },
        data: { isCover: false },
      });
    }

    return this.prisma.collegeGallery.create({
      data: {
        collegeId,
        imageUrl: data.imageUrl,
        caption: data.caption || '',
        category: data.category || 'Campus',
        sortOrder: data.sortOrder ?? 0,
        isCover: data.isCover ?? false,
      },
    });
  }

  async updateGalleryImage(
    collegeId: string,
    imageId: string,
    data: { caption?: string; category?: string; sortOrder?: number; isCover?: boolean },
  ) {
    const existing = await this.prisma.collegeGallery.findUnique({ where: { id: imageId } });
    if (!existing || existing.collegeId !== collegeId) {
      throw new NotFoundException(`Gallery image not found`);
    }

    if (data.isCover) {
      await this.prisma.collegeGallery.updateMany({
        where: { collegeId, isCover: true },
        data: { isCover: false },
      });
    }

    return this.prisma.collegeGallery.update({
      where: { id: imageId },
      data: {
        caption: data.caption !== undefined ? data.caption : existing.caption,
        category: data.category !== undefined ? data.category : existing.category,
        sortOrder: data.sortOrder !== undefined ? data.sortOrder : existing.sortOrder,
        isCover: data.isCover !== undefined ? data.isCover : existing.isCover,
      },
    });
  }

  async deleteGalleryImage(collegeId: string, imageId: string) {
    const existing = await this.prisma.collegeGallery.findUnique({ where: { id: imageId } });
    if (!existing || existing.collegeId !== collegeId) {
      throw new NotFoundException(`Gallery image not found`);
    }

    this.cleanupLocalFile(existing.imageUrl);

    return this.prisma.collegeGallery.delete({
      where: { id: imageId },
    });
  }

  // STUDY MATERIALS LINKING

  async getCollegeStudyMaterials(collegeId: string) {
    return this.prisma.studyMaterial.findMany({
      where: { collegeId, status: { not: 'ARCHIVED' } },
      orderBy: { createdAt: 'desc' },
    });
  }

  async linkStudyMaterial(collegeId: string, materialId: string) {
    const college = await this.prisma.college.findUnique({ where: { id: collegeId } });
    if (!college) {
      throw new NotFoundException(`College with id ${collegeId} not found`);
    }

    return this.prisma.studyMaterial.update({
      where: { id: materialId },
      data: { collegeId },
    });
  }

  async unlinkStudyMaterial(collegeId: string, materialId: string) {
    return this.prisma.studyMaterial.update({
      where: { id: materialId },
      data: { collegeId: null },
    });
  }

  // PUBLISH / UNPUBLISH STATUS TOGGLE

  async setPublishStatus(collegeId: string, publish: boolean, adminId: string) {
    const status = publish ? 'PUBLISHED' : 'DRAFT';
    const updated = await this.prisma.college.update({
      where: { id: collegeId },
      data: { status },
    });

    await this.auditService.logAction({
      userId: adminId,
      action: publish ? 'PUBLISH_COLLEGE' : 'UNPUBLISH_COLLEGE',
      entity: 'College',
      entityId: collegeId,
      newValue: { status },
    });

    return updated;
  }

  // COLLEGE PARTNER ORGANIZATION LIFECYCLE & VERIFICATION

  async verifyCollege(id: string, adminId: string) {
    const existing = await this.prisma.college.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException(`College with id ${id} not found`);
    }

    const updated = await this.prisma.college.update({
      where: { id },
      data: {
        verified: true,
        status: 'VERIFIED',
      },
    });

    await this.auditService.logAction({
      userId: adminId,
      action: 'COLLEGE_VERIFIED',
      entity: 'College',
      entityId: id,
      oldValue: existing as any,
      newValue: updated as any,
    });

    return {
      success: true,
      data: updated,
      message: `College ${existing.name} verified successfully.`,
    };
  }

  async activateCollege(id: string, adminId: string) {
    const existing = await this.prisma.college.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException(`College with id ${id} not found`);
    }

    const updated = await this.prisma.college.update({
      where: { id },
      data: {
        verified: true,
        status: 'ACTIVE',
      },
    });

    await this.auditService.logAction({
      userId: adminId,
      action: 'COLLEGE_ACTIVATED',
      entity: 'College',
      entityId: id,
      oldValue: existing as any,
      newValue: updated as any,
    });

    return {
      success: true,
      data: updated,
      message: `College ${existing.name} is now ACTIVE.`,
    };
  }

  async suspendCollege(id: string, adminId: string, reason?: string) {
    const existing = await this.prisma.college.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException(`College with id ${id} not found`);
    }

    const updated = await this.prisma.college.update({
      where: { id },
      data: {
        status: 'SUSPENDED',
      },
    });

    await this.auditService.logAction({
      userId: adminId,
      action: 'COLLEGE_SUSPENDED',
      entity: 'College',
      entityId: id,
      oldValue: existing as any,
      newValue: { ...updated, reason } as any,
    });

    return {
      success: true,
      data: updated,
      message: `College ${existing.name} has been suspended.`,
    };
  }

  // COLLEGE PORTAL REAL-TIME BACKEND-DERIVED METRICS

  async getCollegePortalMetrics(collegeId: string, userId?: string) {
    const college = await this.prisma.college.findUnique({
      where: { id: collegeId },
      include: {
        _count: {
          select: {
            applications: true,
            courses: true,
            offerings: true,
            reviews: true,
            staffUsers: true,
          },
        },
      },
    });

    if (!college) {
      throw new NotFoundException(`College with id ${collegeId} not found`);
    }

    // Applications breakdown by status
    const [
      totalApplications,
      newApplications,
      underReview,
      correctionRequired,
      approved,
      rejected,
      paymentPending,
      admissionConfirmed,
      reportingPending,
      reportingCompleted,
      enrolled,
      activeOfferings,
    ] = await Promise.all([
      this.prisma.application.count({ where: { collegeId } }),
      this.prisma.application.count({
        where: {
          collegeId,
          status: { in: ['NEW', 'DRAFT', 'READY_TO_SUBMIT', 'SUBMITTED'] },
        },
      }),
      this.prisma.application.count({
        where: {
          collegeId,
          status: { in: ['UNDER_REVIEW', 'COUNSELOR_ASSIGNED'] },
        },
      }),
      this.prisma.application.count({
        where: { collegeId, status: 'CORRECTION_REQUIRED' },
      }),
      this.prisma.application.count({
        where: { collegeId, status: { in: ['APPROVED', 'COLLEGE_APPROVED'] } },
      }),
      this.prisma.application.count({
        where: { collegeId, status: 'REJECTED' },
      }),
      this.prisma.application.count({
        where: { collegeId, paymentStatus: 'PENDING' },
      }),
      this.prisma.application.count({
        where: {
          collegeId,
          status: { in: ['ADMISSION_CONFIRMED', 'ADMISSION_COMPLETED'] },
        },
      }),
      this.prisma.collegeReporting.count({
        where: { collegeId, status: { not: 'REPORTING_COMPLETED' } },
      }),
      this.prisma.collegeReporting.count({
        where: { collegeId, status: 'REPORTING_COMPLETED' },
      }),
      this.prisma.studentEnrollment.count({
        where: { collegeId, status: 'ENROLLED' },
      }),
      this.prisma.collegeOffering.findMany({
        where: { collegeId, status: 'ACTIVE' },
        select: {
          totalSeats: true,
          availableSeats: true,
          reservedSeats: true,
          consumedSeats: true,
          waitlistCount: true,
        },
      }),
    ]);

    const totalSeats = activeOfferings.reduce((sum, o) => sum + o.totalSeats, 0);
    const availableSeats = activeOfferings.reduce((sum, o) => sum + o.availableSeats, 0);
    const consumedSeats = activeOfferings.reduce((sum, o) => sum + o.consumedSeats, 0);
    const reservedSeats = activeOfferings.reduce((sum, o) => sum + o.reservedSeats, 0);

    return {
      success: true,
      data: {
        college: {
          id: college.id,
          name: college.name,
          slug: college.slug,
          status: college.status,
          verified: college.verified,
          logo: college.logo,
          city: college.city,
          state: college.state,
          email: college.email,
          phone: college.phone,
        },
        metrics: {
          totalApplications,
          newApplications,
          underReview,
          correctionRequired,
          approved,
          rejected,
          paymentPending,
          admissionConfirmed,
          reportingPending,
          reportingCompleted,
          enrolled,
          activeOfferingsCount: activeOfferings.length,
          seatAccounting: {
            totalSeats,
            availableSeats,
            consumedSeats,
            reservedSeats,
          },
        },
      },
    };
  }

  // COLLEGE STAFF ONBOARDING & MANAGEMENT

  async getCollegeStaff(collegeId: string) {
    const staff = await this.prisma.user.findMany({
      where: { collegeId },
      select: {
        id: true,
        fullName: true,
        email: true,
        mobile: true,
        role: true,
        designation: true,
        department: true,
        isActive: true,
        createdAt: true,
        lastLogin: true,
        userRoles: {
          include: {
            role: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return {
      success: true,
      data: staff,
    };
  }

  async inviteCollegeStaff(
    collegeId: string,
    dto: {
      fullName: string;
      email: string;
      mobile: string;
      roleSlug?: string;
      designation?: string;
      password?: string;
    },
    adminUserId: string,
  ) {
    const email = dto.email.trim().toLowerCase();
    const mobile = dto.mobile.trim();

    const existing = await this.prisma.user.findFirst({
      where: { OR: [{ email }, { mobile }] },
    });

    if (existing) {
      if (existing.collegeId && existing.collegeId !== collegeId) {
        throw new BadRequestException(
          'User already belongs to another institution.',
        );
      }
      // Update existing user with college association
      const updated = await this.prisma.user.update({
        where: { id: existing.id },
        data: {
          collegeId,
          designation: dto.designation || existing.designation,
        },
      });
      return {
        success: true,
        data: updated,
        message: 'Existing user linked to college successfully.',
      };
    }

    const bcrypt = await import('bcrypt');
    const hashedPassword = await bcrypt.hash(dto.password || 'College@123', 10);

    const newUser = await this.prisma.user.create({
      data: {
        fullName: dto.fullName,
        email,
        mobile,
        password: hashedPassword,
        collegeId,
        designation: dto.designation || 'College Staff',
        department: 'College Operations',
        role: 'ADMIN' as any,
        isActive: true,
        isApproved: true,
      },
    });

    // Assign RoleEntity if roleSlug provided or default to 'college-admin'
    const roleSlug = dto.roleSlug || 'college-admin';
    const roleEntity = await this.prisma.roleEntity.findUnique({
      where: { slug: roleSlug },
    });

    if (roleEntity) {
      await this.prisma.userRole.upsert({
        where: {
          userId_roleId: {
            userId: newUser.id,
            roleId: roleEntity.id,
          },
        },
        create: {
          userId: newUser.id,
          roleId: roleEntity.id,
        },
        update: {},
      });
    }

    await this.auditService.logAction({
      userId: adminUserId,
      action: 'COLLEGE_STAFF_CREATED',
      entity: 'User',
      entityId: newUser.id,
      newValue: { collegeId, email, roleSlug },
    });

    return {
      success: true,
      data: newUser,
      message: 'College staff account created successfully.',
    };
  }

  async updateCollegeStaffStatus(
    collegeId: string,
    staffUserId: string,
    isActive: boolean,
    adminUserId: string,
  ) {
    const user = await this.prisma.user.findFirst({
      where: { id: staffUserId, collegeId },
    });

    if (!user) {
      throw new NotFoundException('Staff user not found for this college.');
    }

    const updated = await this.prisma.user.update({
      where: { id: staffUserId },
      data: { isActive },
    });

    await this.auditService.logAction({
      userId: adminUserId,
      action: isActive ? 'COLLEGE_STAFF_ACTIVATED' : 'COLLEGE_STAFF_SUSPENDED',
      entity: 'User',
      entityId: staffUserId,
      newValue: { isActive },
    });

    return {
      success: true,
      data: updated,
    };
  }

  // COLLEGE INSTITUTIONAL COMPLIANCE DOCUMENTS

  async getCollegeDocuments(collegeId: string) {
    const documents = await this.prisma.collegeDocument.findMany({
      where: { collegeId },
      orderBy: { createdAt: 'desc' },
    });

    return {
      success: true,
      data: documents,
    };
  }

  async createCollegeDocument(
    collegeId: string,
    dto: {
      type: string;
      title: string;
      fileName: string;
      fileUrl: string;
      mimeType: string;
      fileSize?: number;
      validFrom?: Date;
      validUntil?: Date;
    },
    userId: string,
  ) {
    const doc = await this.prisma.collegeDocument.create({
      data: {
        collegeId,
        type: dto.type,
        title: dto.title,
        fileName: dto.fileName,
        fileUrl: dto.fileUrl,
        mimeType: dto.mimeType,
        fileSize: dto.fileSize || 0,
        validFrom: dto.validFrom || null,
        validUntil: dto.validUntil || null,
        createdById: userId,
      },
    });

    return {
      success: true,
      data: doc,
    };
  }

  async deleteCollegeDocument(collegeId: string, docId: string) {
    await this.prisma.collegeDocument.deleteMany({
      where: { id: docId, collegeId },
    });

    return {
      success: true,
      message: 'College document removed successfully',
    };
  }

  // COLLEGE CHANGE REQUESTS GOVERNANCE

  async getChangeRequests(collegeId?: string) {
    const where: any = {};
    if (collegeId) where.collegeId = collegeId;

    const requests = await this.prisma.collegeChangeRequest.findMany({
      where,
      include: {
        college: { select: { id: true, name: true, slug: true } },
        offering: {
          include: {
            course: { select: { name: true } },
            branch: { select: { name: true } },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return {
      success: true,
      data: requests,
    };
  }

  async submitChangeRequest(
    collegeId: string,
    dto: {
      offeringId?: string;
      requestType: string;
      title: string;
      description?: string;
      currentData?: any;
      proposedData: any;
    },
    userId: string,
  ) {
    const req = await this.prisma.collegeChangeRequest.create({
      data: {
        collegeId,
        offeringId: dto.offeringId || null,
        requestType: dto.requestType,
        title: dto.title,
        description: dto.description || null,
        currentData: dto.currentData || null,
        proposedData: dto.proposedData,
        requestedById: userId,
        status: 'PENDING',
      },
    });

    return {
      success: true,
      data: req,
      message: 'Change request submitted for central admin governance approval',
    };
  }

  async reviewChangeRequest(
    requestId: string,
    dto: {
      status: 'APPROVED' | 'REJECTED';
      remarks?: string;
    },
    adminId: string,
  ) {
    const req = await this.prisma.collegeChangeRequest.findUnique({
      where: { id: requestId },
      include: { offering: true },
    });

    if (!req) {
      throw new NotFoundException(`Change request ${requestId} not found`);
    }

    const updated = await this.prisma.collegeChangeRequest.update({
      where: { id: requestId },
      data: {
        status: dto.status,
        reviewRemarks: dto.remarks || null,
        reviewedById: adminId,
        reviewedAt: new Date(),
      },
    });

    // If approved and related to offering fee/seat change, apply proposedData
    if (dto.status === 'APPROVED' && req.offeringId && req.proposedData) {
      const pData = req.proposedData as any;
      await this.prisma.collegeOffering.update({
        where: { id: req.offeringId },
        data: {
          totalSeats: pData.totalSeats !== undefined ? pData.totalSeats : undefined,
          tuitionFee: pData.tuitionFee !== undefined ? pData.tuitionFee : undefined,
          admissionFee: pData.admissionFee !== undefined ? pData.admissionFee : undefined,
          totalFee: pData.totalFee !== undefined ? pData.totalFee : undefined,
        },
      });
    }

    return {
      success: true,
      data: updated,
      message: `Change request marked as ${dto.status}`,
    };
  }
}
