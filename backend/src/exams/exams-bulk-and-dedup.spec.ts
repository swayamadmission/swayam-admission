import { ExamsBulkService } from './exams-bulk.service';
import {
  buildExamSeoAeoGeoBundle,
  isDuplicateExamScope,
  normalizeExamLevel,
  normalizeExamName,
} from './exam-seo-geo.util';

describe('ExamsBulkService & Exam SEO/AEO/GEO Deduplication', () => {
  const mockStates = [
    { id: 'state-br', name: 'Bihar', code: 'BR', type: 'STATE' },
    { id: 'state-mh', name: 'Maharashtra', code: 'MH', type: 'STATE' },
    { id: 'state-dl', name: 'Delhi', code: 'DL', type: 'UNION_TERRITORY' },
  ];

  function createService(existingExams: any[] = []) {
    const prismaMock: any = {
      state: {
        findMany: jest.fn().mockResolvedValue(mockStates),
      },
      exam: {
        findMany: jest.fn().mockResolvedValue(existingExams),
        findUnique: jest.fn().mockResolvedValue(null),
        create: jest.fn().mockImplementation(({ data }) =>
          Promise.resolve({ id: `exam-${Math.random()}`, ...data }),
        ),
        update: jest.fn().mockImplementation(({ where, data }) =>
          Promise.resolve({ id: where.id, ...data }),
        ),
      },
      seoMetadata: {
        upsert: jest.fn().mockResolvedValue({}),
      },
    };
    const auditMock: any = {
      logAction: jest.fn().mockResolvedValue({}),
    };
    return {
      service: new ExamsBulkService(prismaMock, auditMock),
      prismaMock,
    };
  }

  it('normalizes exam names and detects duplicates across formatting variations', () => {
    expect(normalizeExamName('JEE-Main (2027)')).toBe('jee main 2027');
    expect(
      isDuplicateExamScope(
        { examName: 'JEE Main', stateId: null },
        { examName: 'jee-main', stateId: null },
      ),
    ).toBe(true);
    expect(
      isDuplicateExamScope(
        { examName: 'State CET', stateId: 'state-br' },
        { examName: 'State CET', stateId: 'state-mh' },
      ),
    ).toBe(false);
    expect(normalizeExamLevel('Central Level', false)).toBe('CENTRAL');
    expect(normalizeExamLevel('All India', false)).toBe('NATIONAL');
    expect(normalizeExamLevel('', true)).toBe('STATE');
  });

  it('generates valid .xlsx template with Central & State samples and parses it back cleanly', async () => {
    const { service } = createService([]);
    const tpl = await service.generateTemplate('xlsx');
    expect(tpl.filename).toBe('swayam_entrance_exams_bulk_template.xlsx');
    expect(tpl.buffer.length).toBeGreaterThan(1000);

    const validation = await service.validateUpload({
      buffer: tpl.buffer,
    } as Express.Multer.File);

    expect(validation.totalRows).toBe(3);
    expect(validation.invalidRows).toBe(0);
    expect(validation.duplicateRows).toBe(0);
    expect(validation.rowsToCreate).toBe(3);
    expect(validation.centralCount).toBe(2);
    expect(validation.stateCount).toBe(1);
    expect(validation.avgSeoScore).toBeGreaterThanOrEqual(85);
    expect(validation.avgAeoScore).toBeGreaterThanOrEqual(85);
    expect(validation.avgGeoScore).toBeGreaterThanOrEqual(85);
  });

  it('blocks in-file duplicates and existing database duplicates on validate and import', async () => {
    const existing = [
      {
        id: 'existing-jee',
        examName: 'JEE Main',
        slug: 'jee-main',
        stateId: null,
        level: 'CENTRAL',
      },
    ];
    const { service, prismaMock } = createService(existing);

    const rows = [
      {
        'Exam Name *': 'JEE Main',
        'Category *': 'ENGINEERING',
        'Level *': 'CENTRAL',
        State: 'All India',
      },
      {
        'Exam Name *': 'MHT CET',
        'Category *': 'ENGINEERING',
        'Level *': 'STATE',
        State: 'MH',
      },
      {
        'Exam Name *': 'mht-cet',
        'Category *': 'ENGINEERING',
        'Level *': 'STATE',
        State: 'Maharashtra',
      },
    ];

    const validation = await service.validateUpload(rows);
    expect(validation.totalRows).toBe(3);
    expect(validation.rowsToCreate).toBe(1); // Only first MHT CET
    expect(validation.duplicateRows).toBe(2); // JEE Main (DB) + mht-cet (FILE)

    const toImport = validation.previewRows
      .filter((r) => r.sanitizedData)
      .map((r) => r.sanitizedData);
    const result = await service.executeImport(
      toImport,
      'SKIP_EXISTING',
      'admin-1',
    );
    expect(result.successfullyCreated).toBe(1);
    expect(result.skipped).toBe(1);
    expect(prismaMock.exam.create).toHaveBeenCalledTimes(1);
    expect(prismaMock.seoMetadata.upsert).toHaveBeenCalledTimes(1);
  });

  it('rejects STATE level exam without state and CENTRAL level exam with specific state', async () => {
    const { service } = createService([]);
    const validation = await service.validateUpload([
      { 'Exam Name *': 'Missing State Exam', Level: 'STATE', State: '' },
      { 'Exam Name *': 'Mismatch Exam', Level: 'CENTRAL', State: 'Bihar' },
    ]);

    expect(validation.invalidRows).toBe(2);
    expect(validation.errors.length).toBeGreaterThanOrEqual(2);
  });

  it('builds rich Schema.org JSON-LD + SEO/AEO/GEO scores', () => {
    const bundle = buildExamSeoAeoGeoBundle(
      {
        examName: 'BCECE',
        category: 'ENGINEERING',
        level: 'STATE',
        stateName: 'Bihar',
        conductedBy: 'BCECEB',
        examDate: '2027-06-12',
        officialWebsite: 'https://bceceboard.bihar.gov.in',
      },
      true,
    );

    expect(bundle.scores.seoScore).toBeGreaterThanOrEqual(80);
    expect(bundle.scores.aeoScore).toBeGreaterThanOrEqual(80);
    expect(bundle.scores.geoScore).toBeGreaterThanOrEqual(80);
    expect(bundle.schemaOrg.some((s) => s['@type'] === 'WebPage')).toBe(true);
    expect(bundle.schemaOrg.some((s) => s['@type'] === 'FAQPage')).toBe(true);
    expect(bundle.schemaOrg.some((s) => s['@type'] === 'Event')).toBe(true);
  });
});
