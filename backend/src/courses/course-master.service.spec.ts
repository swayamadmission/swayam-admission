import { BadRequestException, ForbiddenException } from '@nestjs/common';
import {
  CollegeStatus,
  CourseCategory,
  CourseLevel,
  CourseMetricScope,
  CourseVerificationStatus,
} from '@prisma/client';
import { CourseMasterService } from './course-master.service';

describe('CourseMasterService Governance & Deduplication Tests', () => {
  let service: CourseMasterService;
  let prisma: any;
  let auditService: any;
  let dataScopeService: any;

  beforeEach(() => {
    prisma = {
      courseMaster: {
        findUnique: jest.fn(),
        findFirst: jest.fn(),
        findMany: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
      },
      course: {
        findFirst: jest.fn(),
      },
      courseAnnualMetric: {
        create: jest.fn(),
        findUnique: jest.fn(),
        update: jest.fn(),
      },
      courseRecommendedCollege: {
        upsert: jest.fn(),
      },
      courseMasterRequest: {
        create: jest.fn(),
        findMany: jest.fn(),
      },
    };
    auditService = { logAction: jest.fn().mockResolvedValue(undefined) };
    dataScopeService = {
      resolveDataScope: jest.fn(),
      enforceCollegeScope: jest.fn(),
    };
    service = new CourseMasterService(prisma, auditService, dataScopeService);
  });

  it('reuses existing MBBS CourseMaster instead of creating a duplicate when College B adds MBBS', async () => {
    const mbbsMaster = {
      id: 'master-mbbs-1',
      name: 'MBBS',
      slug: 'mbbs',
      normalizedName: 'mbbs',
      canonicalKey: 'mbbs::ug::mbbs',
      level: CourseLevel.UG,
      category: CourseCategory.MEDICAL,
      degreeType: 'MBBS',
      specialization: null,
      aliases: ['MBBS'],
    };

    prisma.courseMaster.findMany.mockResolvedValue([mbbsMaster]);
    prisma.courseMaster.findUnique.mockResolvedValue(mbbsMaster);

    const resolved = await service.findOrCreateCanonicalMasterTx(prisma, {
      name: 'MBBS',
      level: CourseLevel.UG,
    });

    expect(resolved.id).toBe('master-mbbs-1');
    expect(prisma.courseMaster.create).not.toHaveBeenCalled();
  });

  it('computes Placement Rate cleanly as (studentsPlaced / eligibleGraduates) * 100 and enforces Partner pending governance', async () => {
    prisma.courseMaster.findUnique.mockResolvedValue({ id: 'master-btech' });
    dataScopeService.resolveDataScope.mockResolvedValue({
      userId: 'partner-1',
      collegeId: 'college-A',
      isCollegeStaff: true,
    });
    prisma.courseAnnualMetric.create.mockImplementation(async ({ data }: any) => ({
      id: 'metric-1',
      ...data,
    }));

    const created = await service.createAnnualMetric(
      'master-btech',
      {
        academicYear: '2024-25',
        scope: CourseMetricScope.INDIA, // partner tries to claim INDIA scope
        collegeId: 'college-A',
        eligibleGraduates: 200,
        studentsPlaced: 170,
        sourceName: 'Official Placement Report 2025',
        verificationStatus: CourseVerificationStatus.PUBLISHED, // partner tries to self-publish
      },
      'partner-1',
      false, // isAdmin = false
    );

    expect(created.placementRate).toBe(85);
    expect(created.scope).toBe(CourseMetricScope.INSTITUTION);
    expect(created.verificationStatus).toBe(
      CourseVerificationStatus.PENDING_VERIFICATION,
    );
  });

  it('blocks College Partner IDOR attempts to create requests for another college', async () => {
    dataScopeService.resolveDataScope.mockResolvedValue({
      userId: 'partner-1',
      collegeId: 'college-A',
      isCollegeStaff: true,
    });

    await expect(
      service.createMasterRequest(
        {
          requestedName: 'B.Des Industrial Design',
          collegeId: 'college-OTHER',
        },
        'partner-1',
      ),
    ).rejects.toThrow(ForbiddenException);
  });

  it('rejects curated recommendation for a college that does not offer the course', async () => {
    prisma.course.findFirst.mockResolvedValue(null);

    await expect(
      service.upsertCuratedRecommendation('master-mbbs-1', {
        collegeId: 'unrelated-engineering-college',
      }),
    ).rejects.toThrow(BadRequestException);
  });

  it('excludes DRAFT/PENDING annualMetrics and dataSources on public findMasterByIdOrSlug', async () => {
    prisma.courseMaster.findFirst.mockResolvedValue({
      id: 'master-mbbs-1',
      name: 'MBBS',
      slug: 'mbbs',
      category: CourseCategory.MEDICAL,
      level: CourseLevel.UG,
      status: CollegeStatus.PUBLISHED,
      offerings: [],
      annualMetrics: [],
      dataSources: [],
      recommendedColleges: [],
    });
    prisma.courseMaster.findMany.mockResolvedValue([]);

    await service.findMasterByIdOrSlug('mbbs', { includeUnverified: false });

    const callArg = prisma.courseMaster.findFirst.mock.calls[0][0];
    expect(callArg.include.annualMetrics.where).toEqual({
      verificationStatus: CourseVerificationStatus.PUBLISHED,
    });
    expect(callArg.include.dataSources.where).toEqual({
      verificationStatus: CourseVerificationStatus.PUBLISHED,
    });
  });
});
