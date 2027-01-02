import { ScholarshipsBulkService } from './scholarships-bulk.service';
import {
  buildScholarshipSeoAeoGeoBundle,
  isDuplicateScholarshipScope,
  normalizeScholarshipName,
} from './scholarship-seo-geo.util';

describe('ScholarshipsBulkService & SEO/AEO/GEO Deduplication', () => {
  const mockStates = [
    { id: 'state-br', name: 'Bihar', code: 'BR', type: 'STATE' },
    { id: 'state-mh', name: 'Maharashtra', code: 'MH', type: 'STATE' },
  ];

  function createService(existingScholarships: any[] = []) {
    const prismaMock: any = {
      state: {
        findMany: jest.fn().mockResolvedValue(mockStates),
      },
      scholarship: {
        findMany: jest.fn().mockResolvedValue(existingScholarships),
        findUnique: jest.fn().mockResolvedValue(null),
        create: jest.fn().mockImplementation(({ data }) =>
          Promise.resolve({ id: `sch-${Math.random()}`, ...data }),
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
      service: new ScholarshipsBulkService(prismaMock, auditMock),
      prismaMock,
    };
  }

  it('normalizes scholarship names and detects duplicate scope', () => {
    expect(normalizeScholarshipName('NSP Post-Matric (2027)')).toBe(
      'nsp post matric 2027',
    );
    expect(
      isDuplicateScholarshipScope(
        { scholarshipName: 'Bihar PMS', stateId: 'state-br', state: 'Bihar' },
        { scholarshipName: 'bihar-pms', stateId: 'state-br', state: 'Bihar' },
      ),
    ).toBe(true);
    expect(
      isDuplicateScholarshipScope(
        { scholarshipName: 'Post Matric', stateId: 'state-br', state: 'Bihar' },
        {
          scholarshipName: 'Post Matric',
          stateId: 'state-mh',
          state: 'Maharashtra',
        },
      ),
    ).toBe(false);
  });

  it('generates both .xlsx and .csv templates and parses them cleanly', async () => {
    const { service } = createService([]);

    const xlsxTpl = await service.generateTemplate('xlsx');
    expect(xlsxTpl.filename).toBe('swayam_scholarships_bulk_template.xlsx');
    const xlsxValidation = await service.validateUpload({
      buffer: xlsxTpl.buffer,
    } as Express.Multer.File);
    expect(xlsxValidation.totalRows).toBe(3);
    expect(xlsxValidation.invalidRows).toBe(0);
    expect(xlsxValidation.rowsToCreate).toBe(3);
    expect(xlsxValidation.avgSeoScore).toBeGreaterThanOrEqual(85);
    expect(xlsxValidation.avgAeoScore).toBeGreaterThanOrEqual(85);
    expect(xlsxValidation.avgGeoScore).toBeGreaterThanOrEqual(85);

    const csvTpl = await service.generateTemplate('csv');
    expect(csvTpl.filename).toBe('swayam_scholarships_bulk_template.csv');
    const csvValidation = await service.validateUpload({
      buffer: csvTpl.buffer,
    } as Express.Multer.File);
    expect(csvValidation.totalRows).toBe(3);
    expect(csvValidation.invalidRows).toBe(0);
  });

  it('blocks in-file and database duplicates during validate & import', async () => {
    const existing = [
      {
        id: 'sch-1',
        scholarshipName: 'NSP Central Sector Scheme',
        slug: 'nsp-central-sector-scheme',
        stateId: null,
        state: 'All India',
      },
    ];
    const { service, prismaMock } = createService(existing);

    const rows = [
      {
        'Scholarship Name *': 'NSP Central Sector Scheme',
        Category: 'Central',
        State: 'All India',
        Amount: '20000',
      },
      {
        'Scholarship Name *': 'MahaDBT Post Matric',
        Category: 'State',
        State: 'MH',
        Amount: '30000',
      },
      {
        'Scholarship Name *': 'mahadbt-post-matric',
        Category: 'State',
        State: 'Maharashtra',
        Amount: '30000',
      },
    ];

    const validation = await service.validateUpload(rows);
    expect(validation.totalRows).toBe(3);
    expect(validation.rowsToCreate).toBe(1);
    expect(validation.duplicateRows).toBe(2);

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
    expect(prismaMock.scholarship.create).toHaveBeenCalledTimes(1);
    expect(prismaMock.seoMetadata.upsert).toHaveBeenCalledTimes(1);
  });

  it('builds rich Schema.org MonetaryGrant + FAQPage + Speakable JSON-LD', () => {
    const bundle = buildScholarshipSeoAeoGeoBundle(
      {
        scholarshipName: 'Bihar Post Matric Scholarship',
        provider: 'Education Department Bihar',
        category: 'State',
        state: 'Bihar',
        amount: 50000,
        officialWebsite: 'https://pmsonline.bih.nic.in',
      },
      true,
    );

    expect(bundle.scores.seoScore).toBeGreaterThanOrEqual(80);
    expect(bundle.scores.aeoScore).toBeGreaterThanOrEqual(80);
    expect(bundle.scores.geoScore).toBeGreaterThanOrEqual(80);
    expect(bundle.schemaOrg.some((s) => s['@type'] === 'MonetaryGrant')).toBe(
      true,
    );
    expect(bundle.schemaOrg.some((s) => s['@type'] === 'FAQPage')).toBe(true);
    expect(bundle.schemaOrg.some((s) => s['@type'] === 'WebPage')).toBe(true);
  });
});
