import { CollegesBulkService } from './colleges-bulk.service';

describe('CollegesBulkService Geography & District/City Resolution', () => {
  let service: CollegesBulkService;
  let prisma: any;

  const states = [
    { id: 'state-br', name: 'Bihar', code: 'BR' },
    { id: 'state-rj', name: 'Rajasthan', code: 'RJ' },
    { id: 'state-dl', name: 'Delhi', code: 'DL' },
  ];

  const districts = [
    {
      id: 'dist-wc',
      name: 'West Champaran (Bettiah)',
      code: 'WC',
      stateId: 'state-br',
    },
    {
      id: 'dist-ec',
      name: 'East Champaran (Motihari)',
      code: 'EC',
      stateId: 'state-br',
    },
    {
      id: 'dist-pat',
      name: 'Patna',
      code: 'PAT',
      stateId: 'state-br',
    },
    {
      id: 'dist-jjn',
      name: 'Jhunjhunu',
      code: 'JJN',
      stateId: 'state-rj',
    },
    {
      id: 'dist-jpr',
      name: 'Jaipur',
      code: 'JPR',
      stateId: 'state-rj',
    },
    {
      id: 'dist-ndl',
      name: 'New Delhi',
      code: 'NDL',
      stateId: 'state-dl',
    },
  ];

  beforeEach(() => {
    prisma = {
      college: {
        findMany: jest.fn().mockResolvedValue([]),
      },
      state: {
        findMany: jest.fn().mockResolvedValue(states),
      },
      district: {
        findMany: jest.fn().mockResolvedValue(districts),
      },
    };
    const auditService = { logAction: jest.fn().mockResolvedValue(undefined) };
    const courseMasterService = {
      resolveOrCreateCourseMaster: jest.fn(),
    };
    service = new CollegesBulkService(
      prisma,
      auditService as any,
      courseMasterService as any,
    );
  });

  it('matches Pashchim Champaran and Purbi Champaran to parenthetical Bihar districts', () => {
    const bihar = states[0];
    const west = service.matchDistrict('Pashchim Champaran', bihar, districts);
    const east = service.matchDistrict('Purbi Champaran', bihar, districts);
    const hq = service.matchDistrict('Bettiah', bihar, districts);

    expect(west.matched).toBe(true);
    expect(west.district?.id).toBe('dist-wc');
    expect(east.matched).toBe(true);
    expect(east.district?.id).toBe('dist-ec');
    expect(hq.matched).toBe(true);
    expect(hq.district?.id).toBe('dist-wc');
  });

  it('captures both sub-district City and District independently without overwriting City', async () => {
    const result = await service.validateRows([
      {
        'College Name *': 'Champaran Engineering Institute',
        'City *': 'Bagaha',
        'District (Optional)': 'Pashchim Champaran',
        'State *': 'Bihar',
      },
      {
        'College Name *': 'BITS Pilani',
        'City *': 'Pilani',
        'District (Optional)': 'Jhunjhunu',
        'State *': 'Rajasthan',
      },
    ]);

    expect(result.invalidRows).toBe(0);
    expect(result.validRows).toBe(2);
    expect(result.previewRows[0].city).toBe('Bagaha');
    expect(result.previewRows[0].sanitizedData.city).toBe('Bagaha');
    expect(result.previewRows[0].sanitizedData.districtId).toBe('dist-wc');
    expect(result.previewRows[0].sanitizedData.stateId).toBe('state-br');

    expect(result.previewRows[1].city).toBe('Pilani');
    expect(result.previewRows[1].sanitizedData.districtId).toBe('dist-jjn');
    expect(result.previewRows[1].sanitizedData.stateId).toBe('state-rj');
  });

  it('allows valid sub-district towns when District column is omitted and State is valid', async () => {
    const result = await service.validateRows([
      {
        'College Name *': 'Raxaul Paramedical College',
        City: 'Raxaul',
        State: 'Bihar',
      },
    ]);

    expect(result.invalidRows).toBe(0);
    expect(result.validRows).toBe(1);
    expect(result.previewRows[0].city).toBe('Raxaul');
    expect(result.previewRows[0].sanitizedData.stateId).toBe('state-br');
    expect(result.previewRows[0].sanitizedData.districtId).toBeUndefined();
  });

  it('uses District as City fallback when only District column is present', async () => {
    const result = await service.validateRows([
      {
        'College Name *': 'Motihari Polytechnic',
        District: 'Purbi Champaran',
        State: 'Bihar',
      },
    ]);

    expect(result.invalidRows).toBe(0);
    expect(result.previewRows[0].city).toBe('Purbi Champaran');
    expect(result.previewRows[0].sanitizedData.districtId).toBe('dist-ec');
  });

  it('flags explicit cross-state District mismatch and invalid State', async () => {
    const result = await service.validateRows([
      {
        'College Name *': 'Wrong District College',
        City: 'Jaipur',
        District: 'Jaipur',
        State: 'Bihar',
      },
      {
        'College Name *': 'Invalid State College',
        City: 'Raxaul',
        State: 'Atlantis',
      },
    ]);

    expect(result.invalidRows).toBe(2);
    expect(result.errors.some((e) => e.field === 'district')).toBe(true);
    expect(result.errors.some((e) => e.field === 'state')).toBe(true);
  });

  it('flags colleges already on the website in existingDuplicates and marks preview rows', async () => {
    prisma.college.findMany.mockResolvedValue([
      {
        id: 'col-1',
        name: "St. Xavier's College",
        slug: 'st-xaviers-college-patna',
        city: 'Patna',
        state: 'Bihar',
        stateId: 'state-br',
        districtId: 'dist-pat',
      },
      {
        id: 'col-2',
        name: 'Champaran Engineering Institute',
        slug: 'champaran-engineering-institute-bettiah',
        city: 'Bettiah',
        state: 'Bihar',
        stateId: 'state-br',
        districtId: 'dist-wc',
      },
    ]);

    const result = await service.validateRows([
      {
        'College Name *': 'St Xaviers College',
        'City *': 'Patna',
        'State *': 'Bihar',
      },
      {
        'College Name *': 'Champaran Engineering Institute',
        'City *': 'Bagaha',
        'District (Optional)': 'Pashchim Champaran',
        'State *': 'Bihar',
      },
      {
        'College Name *': 'Brand New Medical College',
        'City *': 'Patna',
        'State *': 'Bihar',
      },
    ]);

    expect(result.rowsToUpdate).toBe(2);
    expect(result.rowsToCreate).toBe(1);
    expect(result.existingDuplicates).toHaveLength(2);
    expect(result.previewRows[0].isExistingDuplicate).toBe(true);
    expect(result.previewRows[1].isExistingDuplicate).toBe(true);
    expect(result.previewRows[2].isExistingDuplicate).toBe(false);
    expect(result.previewRows[2].action).toBe('CREATE');
  });

  it('skips existing website colleges by default during executeImport (SKIP_EXISTING)', async () => {
    prisma.college.findUnique = jest.fn().mockResolvedValue({
      id: 'col-1',
      name: 'Patna Science College',
      slug: 'patna-science-college-patna',
    });
    prisma.college.update = jest.fn();
    prisma.college.create = jest.fn();

    const summary = await service.executeImport(
      [
        {
          rowIndex: 2,
          name: 'Patna Science College',
          city: 'Patna',
          state: 'Bihar',
          existingId: 'col-1',
          slug: 'patna-science-college-patna',
        },
      ],
      undefined,
      'admin-1',
    );

    expect(summary.skipped).toBe(1);
    expect(summary.duplicateRecords).toBe(1);
    expect(summary.successfullyUpdated).toBe(0);
    expect(summary.successfullyCreated).toBe(0);
    expect(prisma.college.update).not.toHaveBeenCalled();
    expect(prisma.college.create).not.toHaveBeenCalled();
  });
});
