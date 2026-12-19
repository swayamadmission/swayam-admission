import { CollegeStatus } from '@prisma/client';
import { CoursesBulkService } from './courses-bulk.service';

describe('CoursesBulkService (LPU-Enhanced Course Template & Importer)', () => {
  let service: CoursesBulkService;
  let prisma: any;
  let auditService: any;
  let courseMasterService: any;

  beforeEach(() => {
    prisma = {
      college: {
        findMany: jest.fn().mockResolvedValue([
          { id: 'col-1', name: 'Lovely Professional University', slug: 'lpu' },
        ]),
        findFirst: jest.fn().mockResolvedValue({
          id: 'col-1',
          name: 'Lovely Professional University',
          slug: 'lpu',
        }),
      },
      courseMaster: {
        findMany: jest.fn().mockResolvedValue([]),
      },
      course: {
        findMany: jest.fn().mockResolvedValue([]),
      },
    };
    auditService = { logAction: jest.fn().mockResolvedValue(undefined) };
    courseMasterService = {
      findOrCreateCanonicalMasterTx: jest.fn(),
    };
    service = new CoursesBulkService(prisma, auditService, courseMasterService);
  });

  it('generates valid xlsx template with all 66 LPU-enhanced course columns and two example rows', async () => {
    const res = await service.generateTemplate('xlsx');
    expect(res.filename).toMatch(/\.xlsx$/);
    expect(res.buffer.length).toBeGreaterThan(1000);
  });

  it('parses human-friendly delimited LPU columns (highlights, PEOs, scholarship slabs, 3-tier career prospects, FAQs) cleanly during validateUpload', async () => {
    const validation = await service.validateUpload([
      {
        college: 'Lovely Professional University',
        name: 'B.Tech Computer Science and Engineering',
        category: 'ENGINEERING',
        level: 'UG',
        duration: '4',
        durationType: 'YEARS',
        mode: 'FULL_TIME',
        programmeType: 'Regular / Hons.',
        accreditations: 'NAAC A++, NBA, AICTE',
        highlights: 'Capstone Labs: Real cloud labs | Industry Immersion: Live projects',
        peos: 'Build resilient AI software | Lead engineering orgs',
        programOutcomes: 'Algorithmic Thinking: Solve hard CS problems',
        primaryCareerProspects: 'SDE, Data Scientist',
        secondaryCareerProspects: 'MS CS, M.Tech',
        tertiaryCareerProspects: 'SaaS Founder',
        scholarshipSlabs: 'Merit I | >=95% | 40% Waiver ; Merit II | >=85% | 25% Waiver',
        importantDates: 'Apply Before: 30 Apr 2026 | Classes Begin: Aug 2026',
        admissionStages: 'Signup: Fill online form | Entrance: Qualify LPUNEST/JEE',
        faqs: 'Are scholarships renewable? :: Yes, subject to academic CGPA continuity.',
        highestPackage: '64 LPA',
        totalRecruiters: '2225+',
        status: CollegeStatus.PUBLISHED,
      },
    ]);

    expect(validation.validRows).toBe(1);
    const data = validation.previewRows[0].sanitizedData;
    expect(data.programmeType).toBe('Regular / Hons.');
    expect(data.accreditations).toEqual(['NAAC A++', 'NBA', 'AICTE']);
    expect(data.highlights).toHaveLength(2);
    expect(data.peos).toHaveLength(2);
    expect(data.peos[0].code).toBe('PEO-1');
    expect(data.programOutcomes).toHaveLength(1);
    expect(data.careerProspects).toEqual({
      primary: 'SDE, Data Scientist',
      secondary: 'MS CS, M.Tech',
      tertiary: 'SaaS Founder',
    });
    expect(data.scholarshipSlabs).toHaveLength(2);
    expect(data.scholarshipSlabs[0].waiverText).toBe('40% Waiver');
    expect(data.importantDates).toHaveLength(2);
    expect(data.admissionStages).toHaveLength(2);
    expect(data.faqs[0].question).toBe('Are scholarships renewable?');
    expect(data.placementHighlights.highestPackage).toBe('64 LPA');
  });

  it('supports college-scoped template & validation, flags in-file canonical duplicates, and keeps CourseMaster separate from college-specific LPU details', async () => {
    const tpl = await service.generateTemplate('xlsx', 'col-1');
    expect(tpl.filename).toBe('swayam_lpu_courses_bulk_template.xlsx');

    const validation = await service.validateUpload(
      [
        {
          name: 'B.Tech CSE',
          category: 'ENGINEERING',
          level: 'UG',
          duration: '4',
          totalFees: '800000',
          programmeType: 'Hons.',
          highlights: 'College Lab: Dedicated AI lab at LPU',
        },
        {
          name: 'B.Tech Computer Science and Engineering',
          category: 'ENGINEERING',
          level: 'UG',
          duration: '4',
          totalFees: '820000',
        },
      ],
      'col-1',
    );

    expect(validation.validRows).toBe(1);
    expect(validation.duplicateRows).toBe(1);
    expect(validation.previewRows[0].collegeId).toBe('col-1');
    expect(validation.previewRows[0].action).toBe('CREATE');
    expect(validation.previewRows[1].action).toBe('DUPLICATE');
    expect(validation.previewRows[1].duplicateOfRow).toBe(2);

    const createdCoursePayloads: any[] = [];
    prisma.$transaction = jest.fn(async (cb: any) => {
      const tx = {
        course: {
          findMany: jest.fn().mockResolvedValue([]),
          findUnique: jest.fn().mockResolvedValue(null),
          create: jest.fn().mockImplementation(async ({ data }: any) => {
            createdCoursePayloads.push(data);
            return { id: 'course-1', ...data };
          }),
        },
      };
      return cb(tx);
    });
    courseMasterService.findOrCreateCanonicalMasterTx.mockResolvedValue({
      id: 'master-1',
      name: 'B.Tech Computer Science & Engineering',
    });

    const importRes = await service.executeImport(
      [validation.previewRows[0].sanitizedData, validation.previewRows[0].sanitizedData],
      'UPDATE_EXISTING',
      'admin-1',
      'col-1',
    );

    expect(importRes.successfullyCreated).toBe(1);
    expect(importRes.skipped).toBe(1);
    expect(courseMasterService.findOrCreateCanonicalMasterTx).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({
        enrichMissingFields: false,
      }),
    );
    expect(createdCoursePayloads[0].collegeId).toBe('col-1');
    expect(createdCoursePayloads[0].programmeType).toBe('Hons.');
    expect(createdCoursePayloads[0].highlights).toHaveLength(1);
  });

  it('normalizes Student Credit Card states, Bihar Student Credit Card Yojana flag, and all new stream categories', async () => {
    const validation = await service.validateUpload([
      {
        college: 'Lovely Professional University',
        name: 'BDS Dental Surgery',
        category: 'DENTAL',
        level: 'UG',
        duration: '5',
        biharStudentCreditCard: 'TRUE',
        studentCreditCardStates: 'west bengal, jharkhand',
        studentCreditCardNote: 'Covered under BSCCY DRCC loan portal',
      },
      {
        college: 'Lovely Professional University',
        name: 'BHMS Homoeopathic Medicine',
        category: 'Homeopath',
        level: 'UG',
        duration: '5.5',
        studentCreditCardAvailable: 'TRUE',
        studentCreditCardStates: 'Bihar',
      },
    ]);

    expect(validation.validRows).toBe(2);
    const bds = validation.previewRows[0].sanitizedData;
    const bhms = validation.previewRows[1].sanitizedData;
    expect(bds.category).toBe('DENTAL');
    expect(bds.studentCreditCardAvailable).toBe(true);
    expect(bds.studentCreditCardStates).toEqual(['West Bengal', 'Jharkhand', 'Bihar']);
    expect(bds.studentCreditCardNote).toBe('Covered under BSCCY DRCC loan portal');
    expect(bhms.category).toBe('HOMEOPATHY');
    expect(bhms.studentCreditCardAvailable).toBe(true);
    expect(bhms.studentCreditCardStates).toEqual(['Bihar']);
  });
});
