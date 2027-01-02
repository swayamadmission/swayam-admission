import { BadRequestException, Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { COMPLETE_INDIAN_GEOGRAPHY } from '../organization/india-geography.data';
import * as XLSX from 'xlsx';
import {
  buildScholarshipDedupeKey,
  buildScholarshipSeoAeoGeoBundle,
  generateScholarshipSlugBase,
  isDuplicateScholarshipScope,
  normalizeApplicationMode,
  normalizeScholarshipCategory,
  normalizeScholarshipGender,
  normalizeScholarshipType,
} from './scholarship-seo-geo.util';

export interface BulkScholarshipValidationRowError {
  row: number;
  scholarshipName?: string;
  field: string;
  message: string;
}

export interface BulkScholarshipDuplicateItem {
  row: number;
  scholarshipName: string;
  category: string;
  stateName?: string | null;
  existingScholarshipId?: string;
  existingScholarshipName: string;
  duplicateOfRow?: number;
  source: 'FILE' | 'DATABASE';
  message: string;
}

export interface BulkScholarshipPreviewRow {
  rowIndex: number;
  action: 'CREATE' | 'UPDATE' | 'DUPLICATE' | 'INVALID';
  isExistingDuplicate?: boolean;
  duplicateOfRow?: number;
  existingScholarshipName?: string;
  scholarshipName: string;
  provider?: string;
  category: string;
  scholarshipType: string;
  stateName?: string | null;
  amount?: number | null;
  applicationEnd?: string | null;
  status: string;
  seoScore: number;
  aeoScore: number;
  geoScore: number;
  overallSeoScore: number;
  errors: string[];
  sanitizedData?: any;
}

export interface BulkScholarshipValidationResult {
  totalRows: number;
  validRows: number;
  invalidRows: number;
  duplicateRows: number;
  rowsToCreate: number;
  rowsToUpdate: number;
  centralCount: number;
  stateCount: number;
  avgSeoScore: number;
  avgAeoScore: number;
  avgGeoScore: number;
  errors: BulkScholarshipValidationRowError[];
  duplicates: BulkScholarshipDuplicateItem[];
  previewRows: BulkScholarshipPreviewRow[];
}

export interface BulkScholarshipImportItem {
  row: number;
  scholarshipName: string;
  category: string;
  stateName?: string | null;
  status: 'CREATED' | 'UPDATED' | 'SKIPPED' | 'FAILED';
  scholarshipId?: string;
  slug?: string;
  seoScore?: number;
  aeoScore?: number;
  geoScore?: number;
  message?: string;
}

export interface BulkScholarshipImportResult {
  totalProcessed: number;
  successfullyCreated: number;
  successfullyUpdated: number;
  skipped: number;
  failed: number;
  duplicateRecords: number;
  items: BulkScholarshipImportItem[];
  reportCsv: string;
}

const VALID_STATUSES = new Set(['PUBLISHED', 'DRAFT', 'ARCHIVED']);

const STATE_NAME_ALIASES: Record<string, string> = {
  orissa: 'odisha',
  pondicherry: 'puducherry',
  'nct of delhi': 'delhi',
  'new delhi': 'delhi',
  'jammu & kashmir': 'jammu and kashmir',
  'andaman & nicobar': 'andaman and nicobar islands',
  'andaman & nicobar islands': 'andaman and nicobar islands',
  'dadra & nagar haveli': 'dadra and nagar haveli and daman and diu',
  'daman & diu': 'dadra and nagar haveli and daman and diu',
  uttaranchal: 'uttarakhand',
};

export const SCHOLARSHIP_TEMPLATE_COLUMNS: Array<{
  key: string;
  label: string;
  required?: boolean;
  example1: string;
  example2: string;
  example3: string;
}> = [
  {
    key: 'scholarshipName',
    label: 'Scholarship Name *',
    required: true,
    example1: 'NSP Central Sector Scheme of Scholarship',
    example2: 'Bihar Post Matric Scholarship (PMS)',
    example3: 'Reliance Foundation Undergraduate Scholarship',
  },
  {
    key: 'provider',
    label: 'Provider / Ministry / Organization',
    example1: 'Ministry of Education, Govt. of India',
    example2: 'Education Department, Govt. of Bihar',
    example3: 'Reliance Foundation',
  },
  {
    key: 'category',
    label: 'Category (Central/State/Private/Corporate/NGO/University)',
    example1: 'Central',
    example2: 'State',
    example3: 'Corporate',
  },
  {
    key: 'scholarshipType',
    label: 'Type (Merit Based/Need Based/Minority/Sports/Special Ability/General)',
    example1: 'Merit Based',
    example2: 'Need Based',
    example3: 'Merit-cum-Means',
  },
  {
    key: 'state',
    label: 'State Name or Code (Leave blank or All India for Central/National)',
    example1: 'All India',
    example2: 'Bihar',
    example3: 'All India',
  },
  {
    key: 'gender',
    label: 'Gender Eligibility (ALL/MALE/FEMALE/OTHER)',
    example1: 'ALL',
    example2: 'ALL',
    example3: 'ALL',
  },
  {
    key: 'amount',
    label: 'Scholarship Amount (INR)',
    example1: '20000',
    example2: '50000',
    example3: '200000',
  },
  {
    key: 'percentage',
    label: 'Tuition Coverage (%)',
    example1: '50',
    example2: '100',
    example3: '100',
  },
  {
    key: 'incomeLimit',
    label: 'Annual Family Income Limit (INR)',
    example1: '450000',
    example2: '300000',
    example3: '1500000',
  },
  {
    key: 'requiredMarks',
    label: 'Minimum Required Marks (%)',
    example1: '80',
    example2: '50',
    example3: '60',
  },
  {
    key: 'eligibility',
    label: 'Eligibility Criteria Summary',
    example1: 'Passed Class 12 with 80+ percentile in regular degree courses; family income below ₹4.5 LPA.',
    example2: 'Domicile of Bihar belonging to BC/EBC/SC/ST studying in recognized post-matric institutions.',
    example3: 'First-year full-time UG students across any stream in India with 60%+ in Class 12.',
  },
  {
    key: 'applicationMode',
    label: 'Application Mode (ONLINE/OFFLINE/HYBRID)',
    example1: 'ONLINE',
    example2: 'ONLINE',
    example3: 'ONLINE',
  },
  {
    key: 'applicationStart',
    label: 'Application Start Date (YYYY-MM-DD)',
    example1: '2026-08-01',
    example2: '2026-09-01',
    example3: '2026-08-15',
  },
  {
    key: 'applicationEnd',
    label: 'Application Deadline (YYYY-MM-DD)',
    example1: '2026-10-31',
    example2: '2026-12-15',
    example3: '2026-10-15',
  },
  {
    key: 'renewalRequired',
    label: 'Annual Renewal Required (TRUE/FALSE)',
    example1: 'TRUE',
    example2: 'TRUE',
    example3: 'FALSE',
  },
  {
    key: 'requiredDocuments',
    label: 'Required Documents (Comma or | Separated)',
    example1: 'Aadhaar Card, Class 12 Marksheet, Income Certificate, Bank Passbook, Bonafide Certificate',
    example2: 'Bihar Domicile Certificate, Caste Certificate, Income Certificate, Fee Receipt, Aadhaar Card',
    example3: 'Class 12 Marksheet, Family Income Proof, Current College Admission Proof, Passport Photo',
  },
  {
    key: 'officialWebsite',
    label: 'Official Website URL',
    example1: 'https://scholarships.gov.in',
    example2: 'https://pmsonline.bih.nic.in',
    example3: 'https://www.scholarships.reliancefoundation.org',
  },
  {
    key: 'description',
    label: 'Description & Benefits Overview',
    example1: 'Central Sector Scheme of Scholarship for College and University Students provides ₹12,000 to ₹20,000 per year directly via DBT through NSP.',
    example2: 'Bihar Post Matric Scholarship supports SC, ST, BC, and EBC students pursuing Class 11 to PhD with tuition & maintenance grants.',
    example3: 'Reliance Foundation Undergraduate Scholarship awards up to ₹2,00,000 over degree duration for meritorious Indian undergraduates.',
  },
  {
    key: 'faqs',
    label: 'FAQs (Question :: Answer | Question :: Answer)',
    example1: 'How is the scholarship amount disbursed? :: Directly into the student Aadhaar-seeded bank account via DBT. | Is renewal needed? :: Yes, students must secure 50% marks and 75% attendance annually.',
    example2: 'Who can apply for Bihar PMS? :: Permanent residents of Bihar from SC/ST/BC/EBC categories studying in recognized colleges. | Where to apply? :: Apply online at pmsonline.bih.nic.in.',
    example3: 'Is aptitude test required? :: Yes, applicants complete an online aptitude test before final selection. | Can it be combined with other aid? :: Yes, subject to Reliance Foundation guidelines.',
  },
  {
    key: 'status',
    label: 'Status (PUBLISHED/DRAFT)',
    example1: 'PUBLISHED',
    example2: 'PUBLISHED',
    example3: 'PUBLISHED',
  },
  {
    key: 'featured',
    label: 'Featured (TRUE/FALSE)',
    example1: 'TRUE',
    example2: 'TRUE',
    example3: 'TRUE',
  },

  // ── HIGH-LEVEL SEO ────────────────────────────────────────────────────────
  {
    key: 'seoTitle',
    label: 'SEO Meta Title (50-65 chars)',
    example1: 'NSP Central Sector Scholarship 2026-27: Amount, Eligibility & Apply',
    example2: 'Bihar Post Matric Scholarship 2026-27: PMS Online, Date & Documents',
    example3: 'Reliance Foundation Scholarship 2026-27: ₹2 Lakh Grant & Apply Link',
  },
  {
    key: 'seoDescription',
    label: 'SEO Meta Description (120-160 chars)',
    example1: 'Apply for NSP Central Sector Scholarship 2026-27 by Ministry of Education. Check ₹20,000/yr grant, 80+ percentile eligibility & deadline.',
    example2: 'Complete guide for Bihar Post Matric Scholarship (PMS): apply online, SC/ST/BC/EBC eligibility, income limit, documents & last date.',
    example3: 'Apply for Reliance Foundation UG Scholarship 2026-27 up to ₹2,00,000. Check eligibility, aptitude test, documents & deadline.',
  },
  {
    key: 'seoKeywords',
    label: 'SEO Target Keywords (Comma Separated)',
    example1: 'NSP scholarship, Central Sector Scholarship, Ministry of Education scholarship, DBT scholarship',
    example2: 'Bihar Post Matric Scholarship, PMS Bihar online, Bihar scholarship SC ST BC EBC',
    example3: 'Reliance Foundation Scholarship, UG scholarship India, ₹2 lakh scholarship',
  },
  {
    key: 'canonicalUrl',
    label: 'SEO Canonical URL (Optional - Auto-generated if blank)',
    example1: '',
    example2: '',
    example3: '',
  },
  {
    key: 'metaRobots',
    label: 'SEO Meta Robots (index, follow / noindex, follow)',
    example1: 'index, follow',
    example2: 'index, follow',
    example3: 'index, follow',
  },
  {
    key: 'ogTitle',
    label: 'SEO Open Graph Title (Social Share)',
    example1: 'NSP Central Sector Scholarship 2026-27 | Eligibility & Apply',
    example2: 'Bihar Post Matric Scholarship (PMS) | Complete Student Guide',
    example3: 'Reliance Foundation UG Scholarship | Up to ₹2,00,000 Grant',
  },
  {
    key: 'ogDescription',
    label: 'SEO Open Graph Description (Social Share)',
    example1: 'Official Ministry of Education Central Sector Scholarship details, dates and documents.',
    example2: 'Official Bihar Post Matric Scholarship portal steps, income criteria and last date.',
    example3: 'Merit-cum-means UG scholarship of up to ₹2 Lakhs across India.',
  },

  // ── HIGH-LEVEL AEO (Answer Engine Optimization) ───────────────────────────
  {
    key: 'aiSummary',
    label: 'AEO Direct Answer / AI Summary (40-60 words for Featured Snippets)',
    example1: 'The NSP Central Sector Scholarship by Ministry of Education provides ₹12,000–₹20,000 per year to Class 12 top-20 percentile students with family income under ₹4.5 Lakh, disbursed online via scholarships.gov.in.',
    example2: 'Bihar Post Matric Scholarship (PMS) is a Bihar Government DBT scheme covering tuition and maintenance fees for SC, ST, BC, and EBC students with family income up to ₹3 Lakh per year.',
    example3: 'Reliance Foundation Undergraduate Scholarship grants up to ₹2,00,000 to 5,000 meritorious first-year UG students in India whose annual household income is below ₹15 Lakh.',
  },
  {
    key: 'tldr',
    label: 'AEO TL;DR One-Line Summary',
    example1: 'Central Govt Merit Aid | ₹12K–₹20K/yr | Income < ₹4.5L | Apply on NSP.',
    example2: 'Bihar State Aid (PMS) | Up to 100% Tuition + Maintenance | SC/ST/BC/EBC | Income < ₹3L.',
    example3: 'Corporate Merit-cum-Means Grant | Up to ₹2,00,000 | First-Year UG | Income < ₹15L.',
  },
  {
    key: 'keyTakeaways',
    label: 'AEO Key Takeaways (| Separated Bullet Points)',
    example1: '₹12,000/yr for UG & ₹20,000/yr for PG via DBT | Family income must be below ₹4.5 LPA | Apply online on National Scholarship Portal (NSP)',
    example2: 'Covers SC, ST, BC, and EBC students domiciled in Bihar | Reimbursement of tuition + academic allowance | Online verification via pmsonline.bih.nic.in',
    example3: 'Supports 5,000 UG scholars nationwide across all streams | Grant up to ₹2,00,000 over course duration | Selection via online aptitude test & academics',
  },
  {
    key: 'voiceQueries',
    label: 'AEO Voice & People-Also-Ask Queries (| Separated)',
    example1: 'What is the last date for NSP Central Sector Scholarship? | How much money is given in CSSS? | Who is eligible for NSP scholarship?',
    example2: 'How to apply for Bihar Post Matric Scholarship online? | What is Bihar PMS income limit? | Which documents are needed for PMS Bihar?',
    example3: 'How to apply for Reliance Foundation Scholarship 2026? | What is Reliance UG scholarship amount? | Is there an aptitude test for Reliance scholarship?',
  },

  // ── HIGH-LEVEL GEO (Generative Engine Optimization) ──────────────────────
  {
    key: 'geoSummary',
    label: 'GEO Citation-Ready Summary (For ChatGPT / Gemini / Perplexity)',
    example1: 'Administered by the Department of Higher Education, Ministry of Education (India), the Central Sector Scheme awards 82,000 fresh scholarships annually via DBT.',
    example2: 'Operated by the Education Department, Government of Bihar via PMS Portal, Bihar Post Matric Scholarship provides statutory fee reimbursement to eligible reserved-category students.',
    example3: 'Funded by Reliance Foundation across India, this CSR flagship scholarship provides up to ₹2 Lakhs plus alumni mentorship to high-potential undergraduates.',
  },
  {
    key: 'geoEntityTags',
    label: 'GEO Entity Tags (Comma Separated Knowledge Graph Entities)',
    example1: 'National Scholarship Portal, Ministry of Education, Central Sector Scheme, DBT, India',
    example2: 'Bihar Post Matric Scholarship, Government of Bihar, SC ST BC EBC, DBT, Patna',
    example3: 'Reliance Foundation, Undergraduate Scholarship, Merit-cum-Means, India, CSR',
  },
  {
    key: 'geoTargetRegion',
    label: 'GEO Target Region (e.g. All India / Bihar, Eastern India)',
    example1: 'All India (Central / National)',
    example2: 'Bihar, Eastern India',
    example3: 'All India (National)',
  },
  {
    key: 'citations',
    label: 'GEO Authoritative Citation Sources (| or Comma Separated)',
    example1: 'https://scholarships.gov.in | Ministry of Education Official Guidelines',
    example2: 'https://pmsonline.bih.nic.in | Govt. of Bihar Education Dept. Notification',
    example3: 'https://www.scholarships.reliancefoundation.org | Reliance Foundation Prospectus',
  },
];

@Injectable()
export class ScholarshipsBulkService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
  ) {}

  // ─────────────────────────────────────────────────────────────────────────
  // TEMPLATE GENERATOR (.xlsx & .csv)
  // ─────────────────────────────────────────────────────────────────────────

  async generateTemplate(format: 'xlsx' | 'csv' = 'xlsx'): Promise<{
    buffer: Buffer;
    filename: string;
    mimeType: string;
  }> {
    const headers = SCHOLARSHIP_TEMPLATE_COLUMNS.map((c) => c.label);
    const row1 = SCHOLARSHIP_TEMPLATE_COLUMNS.map((c) => c.example1);
    const row2 = SCHOLARSHIP_TEMPLATE_COLUMNS.map((c) => c.example2);
    const row3 = SCHOLARSHIP_TEMPLATE_COLUMNS.map((c) => c.example3);

    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.aoa_to_sheet([headers, row1, row2, row3]);
    ws['!cols'] = SCHOLARSHIP_TEMPLATE_COLUMNS.map((c) => ({
      wch: Math.min(Math.max(c.label.length + 2, 26), 54),
    }));
    XLSX.utils.book_append_sheet(wb, ws, 'Scholarships Import');

    if (format === 'csv') {
      const csvStr = XLSX.utils.sheet_to_csv(ws);
      return {
        buffer: Buffer.from('\ufeff' + csvStr, 'utf-8'),
        filename: 'swayam_scholarships_bulk_template.csv',
        mimeType: 'text/csv; charset=utf-8',
      };
    }

    let statesList: Array<{ name: string; code: string; type: string }> = [];
    try {
      statesList = await this.prisma.state.findMany({
        select: { name: true, code: true, type: true },
        orderBy: { name: 'asc' },
      });
    } catch {
      statesList = [];
    }
    if (!statesList.length) {
      statesList = COMPLETE_INDIAN_GEOGRAPHY.map((s) => ({
        name: s.name,
        code: s.code,
        type: s.type,
      }));
    }

    const guideRows: string[][] = [
      ['SWAYAM ADMISSION — BULK SCHOLARSHIP IMPORT GUIDE', '', ''],
      ['Rule 1 (Zero Duplicates)', 'Each scholarship can only be added ONCE per scope. Duplicate rows inside the Excel/CSV file or already in the database are automatically flagged and skipped.', ''],
      ['Rule 2 (Central vs State)', 'For Central/All-India scholarships, leave State blank or enter "All India". For State scholarships, enter a valid State Name or Code from the list below.', ''],
      ['Rule 3 (High-Level SEO / AEO / GEO)', 'Fill SEO, AEO & GEO columns for custom search & AI ranking. Any blank SEO/AEO/GEO fields will be auto-enriched with Schema.org MonetaryGrant + Speakable + FAQPage JSON-LD.', ''],
      ['Valid Categories', 'Central, State, Private, Corporate, NGO, University', ''],
      ['Valid Types', 'Merit Based, Merit-cum-Means, Need Based, Minority, Sports, Special Ability, Women / Girl Child, General', ''],
      ['Valid Gender & Mode', 'Gender: ALL, MALE, FEMALE, OTHER | Mode: ONLINE, OFFLINE, HYBRID', ''],
      ['', '', ''],
      ['VALID INDIAN STATES & UNION TERRITORIES', 'State Code', 'Type'],
      ...statesList.map((s) => [s.name, s.code, s.type]),
    ];

    const guideWs = XLSX.utils.aoa_to_sheet(guideRows);
    guideWs['!cols'] = [{ wch: 44 }, { wch: 68 }, { wch: 20 }];
    XLSX.utils.book_append_sheet(wb, guideWs, 'States & Guide');

    const buffer = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' }) as Buffer;
    return {
      buffer,
      filename: 'swayam_scholarships_bulk_template.xlsx',
      mimeType:
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    };
  }

  // ─────────────────────────────────────────────────────────────────────────
  // PARSE FILE BUFFER (.xlsx / .csv)
  // ─────────────────────────────────────────────────────────────────────────

  parseFileBuffer(buffer: Buffer): any[] {
    try {
      const wb = XLSX.read(buffer, { type: 'buffer', cellDates: true });
      const sheetName =
        wb.SheetNames.find((n) => n.toLowerCase().includes('scholarship')) ||
        wb.SheetNames[0];
      if (!sheetName) {
        throw new BadRequestException('Uploaded file has no readable sheets.');
      }
      const ws = wb.Sheets[sheetName];
      const rows = XLSX.utils.sheet_to_json(ws, { defval: '' });
      return Array.isArray(rows) ? rows : [];
    } catch (err: any) {
      if (err instanceof BadRequestException) throw err;
      throw new BadRequestException(
        'Could not parse Excel/CSV file: ' + (err?.message || 'Invalid format'),
      );
    }
  }

  // ─────────────────────────────────────────────────────────────────────────
  // VALIDATE & PREVIEW UPLOAD
  // ─────────────────────────────────────────────────────────────────────────

  async validateUpload(
    fileOrRows: Express.Multer.File | any[],
    options?: { autoEnrichSeo?: boolean },
  ): Promise<BulkScholarshipValidationResult> {
    const autoEnrichSeo = options?.autoEnrichSeo !== false;
    const rawRows = Array.isArray(fileOrRows)
      ? fileOrRows
      : this.parseFileBuffer(fileOrRows.buffer);

    if (!rawRows.length) {
      throw new BadRequestException(
        'The uploaded file contains no data rows. Please add at least one scholarship.',
      );
    }

    const [states, existingScholarships] = await Promise.all([
      this.prisma.state.findMany({
        select: { id: true, name: true, code: true },
      }),
      this.prisma.scholarship.findMany({
        where: { status: { not: 'ARCHIVED' } },
        select: {
          id: true,
          scholarshipName: true,
          slug: true,
          stateId: true,
          state: true,
          category: true,
        },
      }),
    ]);

    const stateLookup = this.buildStateLookup(states);
    const errors: BulkScholarshipValidationRowError[] = [];
    const duplicates: BulkScholarshipDuplicateItem[] = [];
    const previewRows: BulkScholarshipPreviewRow[] = [];

    const seenInFile = new Map<
      string,
      {
        rowIndex: number;
        scholarshipName: string;
        stateId: string | null;
        state: string | null;
      }
    >();

    let validRows = 0;
    let invalidRows = 0;
    let duplicateRows = 0;
    let rowsToCreate = 0;
    let rowsToUpdate = 0;
    let centralCount = 0;
    let stateCount = 0;
    let totalSeo = 0;
    let totalAeo = 0;
    let totalGeo = 0;
    let scoredCount = 0;

    rawRows.forEach((rawRow, idx) => {
      const rowNum = idx + 2;
      const norm = this.normalizeRowKeys(rawRow);
      const rowErrors: string[] = [];

      const scholarshipName = this.cleanString(norm.scholarshipName);
      if (!scholarshipName) {
        rowErrors.push('Scholarship Name is required.');
        errors.push({
          row: rowNum,
          scholarshipName: '',
          field: 'scholarshipName',
          message: 'Scholarship Name is required.',
        });
      }

      const rawStateInput = this.cleanString(norm.state);
      const isAllIndia =
        !rawStateInput ||
        [
          'all india',
          'national',
          'central',
          'pan india',
          'india',
          'none',
          'na',
          'n/a',
          '-',
        ].includes(rawStateInput.toLowerCase());

      let resolvedState: { id: string; name: string; code: string } | null =
        null;
      if (!isAllIndia) {
        resolvedState = this.resolveState(rawStateInput, stateLookup);
        if (!resolvedState) {
          const msg = `Unknown state "${rawStateInput}". Use a valid Indian State Name or Code (e.g. Bihar, BR) or leave blank for All India.`;
          rowErrors.push(msg);
          errors.push({
            row: rowNum,
            scholarshipName,
            field: 'state',
            message: msg,
          });
        }
      }

      const category = normalizeScholarshipCategory(
        this.cleanString(norm.category) || (resolvedState ? 'State' : 'Central'),
      );
      if (category === 'State' && !resolvedState && !isAllIndia) {
        // handled above
      }
      const scholarshipType = normalizeScholarshipType(
        this.cleanString(norm.scholarshipType),
      );
      const gender = normalizeScholarshipGender(this.cleanString(norm.gender));
      const applicationMode = normalizeApplicationMode(
        this.cleanString(norm.applicationMode),
      );

      let status = this.cleanString(norm.status || 'PUBLISHED').toUpperCase();
      if (!VALID_STATUSES.has(status)) status = 'PUBLISHED';

      const applicationStart = this.parseDateField(
        norm.applicationStart,
        rowNum,
        'applicationStart',
        scholarshipName,
        rowErrors,
        errors,
      );
      const applicationEnd = this.parseDateField(
        norm.applicationEnd,
        rowNum,
        'applicationEnd',
        scholarshipName,
        rowErrors,
        errors,
      );

      const amount = this.parseOptionalNumber(norm.amount);
      const incomeLimit = this.parseOptionalNumber(norm.incomeLimit);
      const requiredMarks = this.parseOptionalNumber(norm.requiredMarks);
      const percentage = this.parseOptionalNumber(norm.percentage);
      const renewalRequired = this.parseBoolean(norm.renewalRequired);
      const featured = this.parseBoolean(norm.featured);
      const requiredDocuments = this.parseList(norm.requiredDocuments, /[,|;]+/);
      const faqs = this.parseFaqs(norm.faqs);

      // SEO / AEO / GEO
      const seoKeywords = this.parseList(norm.seoKeywords, /[,|;]+/);
      const keyTakeaways = this.parseList(norm.keyTakeaways, /[|;]+/);
      const voiceQueries = this.parseList(norm.voiceQueries, /[|;]+/);
      const geoEntityTags = this.parseList(norm.geoEntityTags, /[,|;]+/);
      const citations = this.parseList(norm.citations, /[|,;]+/);

      const slugBase = generateScholarshipSlugBase(scholarshipName || 'scholarship');
      const stateNameForSave = resolvedState ? resolvedState.name : 'All India';

      const seoBundle = scholarshipName
        ? buildScholarshipSeoAeoGeoBundle(
            {
              scholarshipName,
              slug: slugBase,
              provider: this.cleanString(norm.provider) || null,
              description: this.cleanString(norm.description) || null,
              scholarshipType,
              category,
              gender,
              state: stateNameForSave,
              stateId: resolvedState?.id || null,
              incomeLimit,
              requiredMarks,
              eligibility: this.cleanString(norm.eligibility) || null,
              amount,
              percentage,
              applicationMode,
              applicationStart,
              applicationEnd,
              renewalRequired,
              requiredDocuments,
              officialWebsite: this.cleanString(norm.officialWebsite) || null,
              faqs,
              seoTitle: this.cleanString(norm.seoTitle) || null,
              seoDescription: this.cleanString(norm.seoDescription) || null,
              seoKeywords,
              canonicalUrl: this.cleanString(norm.canonicalUrl) || null,
              metaRobots: this.cleanString(norm.metaRobots) || 'index, follow',
              ogTitle: this.cleanString(norm.ogTitle) || null,
              ogDescription: this.cleanString(norm.ogDescription) || null,
              ogImage: this.cleanString(norm.ogImage) || null,
              aiSummary: this.cleanString(norm.aiSummary) || null,
              tldr: this.cleanString(norm.tldr) || null,
              keyTakeaways,
              aeoQuickAnswers: faqs,
              voiceQueries,
              geoSummary: this.cleanString(norm.geoSummary) || null,
              geoEntityTags,
              geoTargetRegion: this.cleanString(norm.geoTargetRegion) || null,
              citations,
            },
            autoEnrichSeo,
          )
        : null;

      // Duplicate Check: 1. Within uploaded sheet, 2. Against database
      let action: BulkScholarshipPreviewRow['action'] =
        rowErrors.length > 0 ? 'INVALID' : 'CREATE';
      let isExistingDuplicate = false;
      let duplicateOfRow: number | undefined;
      let existingScholarshipName: string | undefined;
      let existingScholarshipId: string | undefined;

      if (rowErrors.length === 0 && scholarshipName) {
        const stateId = resolvedState?.id || null;
        for (const prior of seenInFile.values()) {
          if (
            isDuplicateScholarshipScope(
              { scholarshipName, stateId, state: stateNameForSave },
              {
                scholarshipName: prior.scholarshipName,
                stateId: prior.stateId,
                state: prior.state,
              },
            )
          ) {
            action = 'DUPLICATE';
            duplicateOfRow = prior.rowIndex;
            existingScholarshipName = prior.scholarshipName;
            duplicates.push({
              row: rowNum,
              scholarshipName,
              category,
              stateName: resolvedState?.name || 'All India',
              existingScholarshipName: prior.scholarshipName,
              duplicateOfRow: prior.rowIndex,
              source: 'FILE',
              message: `Duplicate of Row ${prior.rowIndex} ("${prior.scholarshipName}") in uploaded file.`,
            });
            break;
          }
        }

        if (action !== 'DUPLICATE') {
          seenInFile.set(
            buildScholarshipDedupeKey(scholarshipName, stateId, stateNameForSave),
            {
              rowIndex: rowNum,
              scholarshipName,
              stateId,
              state: stateNameForSave,
            },
          );

          const dbMatch = existingScholarships.find((ex) =>
            isDuplicateScholarshipScope(
              { scholarshipName, stateId, state: stateNameForSave },
              {
                scholarshipName: ex.scholarshipName,
                stateId: ex.stateId,
                state: ex.state,
              },
            ),
          );

          if (dbMatch) {
            action = 'DUPLICATE';
            isExistingDuplicate = true;
            existingScholarshipId = dbMatch.id;
            existingScholarshipName = dbMatch.scholarshipName;
            duplicates.push({
              row: rowNum,
              scholarshipName,
              category,
              stateName: resolvedState?.name || 'All India',
              existingScholarshipId: dbMatch.id,
              existingScholarshipName: dbMatch.scholarshipName,
              source: 'DATABASE',
              message: `Scholarship "${dbMatch.scholarshipName}" already exists in database (slug: ${dbMatch.slug}).`,
            });
          }
        }
      }

      if (action === 'INVALID') {
        invalidRows++;
      } else if (action === 'DUPLICATE') {
        duplicateRows++;
        if (isExistingDuplicate) rowsToUpdate++;
        validRows++;
      } else {
        rowsToCreate++;
        validRows++;
      }

      if (rowErrors.length === 0) {
        if (resolvedState || category === 'State') stateCount++;
        else centralCount++;
      }

      const scores = seoBundle?.scores || {
        seoScore: 0,
        aeoScore: 0,
        geoScore: 0,
        overallScore: 0,
      };
      if (seoBundle) {
        totalSeo += scores.seoScore;
        totalAeo += scores.aeoScore;
        totalGeo += scores.geoScore;
        scoredCount++;
      }

      const sanitizedData =
        rowErrors.length === 0 && !(action === 'DUPLICATE' && !isExistingDuplicate)
          ? {
              rowIndex: rowNum,
              existingScholarshipId,
              scholarshipName,
              provider: this.cleanString(norm.provider) || null,
              description: this.cleanString(norm.description) || null,
              scholarshipType,
              category,
              gender,
              state: resolvedState?.name || 'All India',
              stateId: resolvedState?.id || null,
              states: resolvedState ? [resolvedState.name] : [],
              country: 'India',
              incomeLimit,
              requiredMarks,
              eligibility: this.cleanString(norm.eligibility) || null,
              amount,
              currency: 'INR',
              percentage,
              applicationMode,
              applicationStart,
              applicationEnd,
              renewalRequired,
              requiredDocuments,
              officialWebsite: this.cleanString(norm.officialWebsite) || null,
              faqs: faqs.length > 0 ? faqs : seoBundle?.aeoQuickAnswers || [],
              status,
              featured,
              autoOptimizeSeo: autoEnrichSeo,
              seoTitle: seoBundle?.seoTitle || null,
              seoDescription: seoBundle?.seoDescription || null,
              seoKeywords: seoBundle?.seoKeywords || [],
              canonicalUrl: seoBundle?.canonicalUrl || null,
              metaRobots: seoBundle?.metaRobots || 'index, follow',
              ogTitle: seoBundle?.ogTitle || null,
              ogDescription: seoBundle?.ogDescription || null,
              ogImage: seoBundle?.ogImage || null,
              aiSummary: seoBundle?.aiSummary || null,
              tldr: seoBundle?.tldr || null,
              keyTakeaways: seoBundle?.keyTakeaways || [],
              aeoQuickAnswers: seoBundle?.aeoQuickAnswers || [],
              voiceQueries: seoBundle?.voiceQueries || [],
              geoSummary: seoBundle?.geoSummary || null,
              geoEntityTags: seoBundle?.geoEntityTags || [],
              geoTargetRegion: seoBundle?.geoTargetRegion || null,
              citations: seoBundle?.citations || [],
            }
          : undefined;

      previewRows.push({
        rowIndex: rowNum,
        action,
        isExistingDuplicate,
        duplicateOfRow,
        existingScholarshipName,
        scholarshipName: scholarshipName || `(Row ${rowNum})`,
        provider: this.cleanString(norm.provider) || undefined,
        category,
        scholarshipType,
        stateName: resolvedState?.name || 'All India',
        amount,
        applicationEnd: applicationEnd ? applicationEnd.split('T')[0] : null,
        status,
        seoScore: scores.seoScore,
        aeoScore: scores.aeoScore,
        geoScore: scores.geoScore,
        overallSeoScore: scores.overallScore,
        errors: rowErrors,
        sanitizedData,
      });
    });

    return {
      totalRows: rawRows.length,
      validRows,
      invalidRows,
      duplicateRows,
      rowsToCreate,
      rowsToUpdate,
      centralCount,
      stateCount,
      avgSeoScore: scoredCount ? Math.round(totalSeo / scoredCount) : 0,
      avgAeoScore: scoredCount ? Math.round(totalAeo / scoredCount) : 0,
      avgGeoScore: scoredCount ? Math.round(totalGeo / scoredCount) : 0,
      errors,
      duplicates,
      previewRows,
    };
  }

  // ─────────────────────────────────────────────────────────────────────────
  // EXECUTE BULK IMPORT (ZERO DUPLICATE GUARANTEE)
  // ─────────────────────────────────────────────────────────────────────────

  async executeImport(
    rows: any[],
    updateStrategy: 'SKIP_EXISTING' | 'UPDATE_EXISTING' = 'SKIP_EXISTING',
    adminId: string,
    autoEnrichSeo = true,
  ): Promise<BulkScholarshipImportResult> {
    if (!Array.isArray(rows) || rows.length === 0) {
      throw new BadRequestException(
        'No valid scholarship rows provided for import.',
      );
    }

    const existingScholarships = await this.prisma.scholarship.findMany({
      where: { status: { not: 'ARCHIVED' } },
      select: {
        id: true,
        scholarshipName: true,
        slug: true,
        stateId: true,
        state: true,
      },
    });

    const processedBatch: Array<{
      scholarshipName: string;
      stateId: string | null;
      state: string | null;
    }> = [];
    const items: BulkScholarshipImportItem[] = [];
    let successfullyCreated = 0;
    let successfullyUpdated = 0;
    let skipped = 0;
    let failed = 0;
    let duplicateRecords = 0;

    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      const rowNum = row?.rowIndex || i + 2;
      const scholarshipName = this.cleanString(row?.scholarshipName);
      const stateId =
        row?.stateId && String(row.stateId).trim()
          ? String(row.stateId).trim()
          : null;
      const state = this.cleanString(row?.state) || 'All India';
      const category = normalizeScholarshipCategory(row?.category);

      if (!scholarshipName) {
        failed++;
        items.push({
          row: rowNum,
          scholarshipName: `(Row ${rowNum})`,
          category,
          stateName: state,
          status: 'FAILED',
          message: 'Missing scholarshipName',
        });
        continue;
      }

      const dupInBatch = processedBatch.some((p) =>
        isDuplicateScholarshipScope(
          { scholarshipName, stateId, state },
          {
            scholarshipName: p.scholarshipName,
            stateId: p.stateId,
            state: p.state,
          },
        ),
      );
      if (dupInBatch) {
        skipped++;
        duplicateRecords++;
        items.push({
          row: rowNum,
          scholarshipName,
          category,
          stateName: state,
          status: 'SKIPPED',
          message: 'Skipped duplicate row inside import batch.',
        });
        continue;
      }

      try {
        const dbMatch = existingScholarships.find((ex) =>
          isDuplicateScholarshipScope(
            { scholarshipName, stateId, state },
            {
              scholarshipName: ex.scholarshipName,
              stateId: ex.stateId,
              state: ex.state,
            },
          ),
        );

        if (dbMatch) {
          duplicateRecords++;
          if (updateStrategy === 'SKIP_EXISTING') {
            skipped++;
            processedBatch.push({ scholarshipName, stateId, state });
            items.push({
              row: rowNum,
              scholarshipName,
              category,
              stateName: state,
              status: 'SKIPPED',
              scholarshipId: dbMatch.id,
              slug: dbMatch.slug,
              message: `Already exists ("${dbMatch.scholarshipName}"). Skipped to prevent duplicate.`,
            });
            continue;
          }

          const bundle = buildScholarshipSeoAeoGeoBundle(
            {
              id: dbMatch.id,
              scholarshipName,
              slug: dbMatch.slug,
              provider: row.provider,
              description: row.description,
              scholarshipType: row.scholarshipType,
              category,
              gender: row.gender,
              state,
              stateId,
              incomeLimit: row.incomeLimit,
              requiredMarks: row.requiredMarks,
              eligibility: row.eligibility,
              amount: row.amount,
              percentage: row.percentage,
              applicationMode: row.applicationMode,
              applicationStart: row.applicationStart,
              applicationEnd: row.applicationEnd,
              renewalRequired: row.renewalRequired,
              requiredDocuments: row.requiredDocuments,
              officialWebsite: row.officialWebsite,
              faqs: row.faqs,
              seoTitle: row.seoTitle,
              seoDescription: row.seoDescription,
              seoKeywords: row.seoKeywords,
              canonicalUrl: row.canonicalUrl,
              metaRobots: row.metaRobots,
              ogTitle: row.ogTitle,
              ogDescription: row.ogDescription,
              ogImage: row.ogImage,
              aiSummary: row.aiSummary,
              tldr: row.tldr,
              keyTakeaways: row.keyTakeaways,
              aeoQuickAnswers: row.aeoQuickAnswers,
              voiceQueries: row.voiceQueries,
              geoSummary: row.geoSummary,
              geoEntityTags: row.geoEntityTags,
              geoTargetRegion: row.geoTargetRegion,
              citations: row.citations,
            },
            autoEnrichSeo,
          );

          await this.prisma.scholarship.update({
            where: { id: dbMatch.id },
            data: {
              provider: row.provider ?? null,
              description: row.description ?? null,
              scholarshipType: row.scholarshipType ?? 'Merit Based',
              category,
              gender: row.gender ?? 'ALL',
              state,
              stateId,
              states: Array.isArray(row.states) ? row.states : stateId ? [state] : [],
              country: row.country ?? 'India',
              incomeLimit: row.incomeLimit ?? null,
              requiredMarks: row.requiredMarks ?? null,
              eligibility: row.eligibility ?? null,
              amount: row.amount ?? null,
              currency: row.currency ?? 'INR',
              percentage: row.percentage ?? null,
              applicationMode: row.applicationMode ?? 'ONLINE',
              applicationStart: row.applicationStart
                ? new Date(row.applicationStart)
                : null,
              applicationEnd: row.applicationEnd
                ? new Date(row.applicationEnd)
                : null,
              renewalRequired: Boolean(row.renewalRequired),
              requiredDocuments: Array.isArray(row.requiredDocuments)
                ? row.requiredDocuments
                : [],
              officialWebsite: row.officialWebsite ?? null,
              faqs:
                Array.isArray(row.faqs) && row.faqs.length > 0
                  ? row.faqs
                  : bundle.aeoQuickAnswers,
              status: row.status || 'PUBLISHED',
              featured: Boolean(row.featured),
            },
          });

          await this.upsertSeoMetadataSafe(dbMatch.id, bundle);
          processedBatch.push({ scholarshipName, stateId, state });
          successfullyUpdated++;
          items.push({
            row: rowNum,
            scholarshipName,
            category,
            stateName: state,
            status: 'UPDATED',
            scholarshipId: dbMatch.id,
            slug: dbMatch.slug,
            seoScore: bundle.scores.seoScore,
            aeoScore: bundle.scores.aeoScore,
            geoScore: bundle.scores.geoScore,
            message: 'Updated existing scholarship (no duplicate created).',
          });
          continue;
        }

        const baseSlug =
          generateScholarshipSlugBase(scholarshipName) || 'scholarship';
        const slug = await this.generateUniqueSlug(baseSlug);

        const bundle = buildScholarshipSeoAeoGeoBundle(
          {
            scholarshipName,
            slug,
            provider: row.provider,
            description: row.description,
            scholarshipType: row.scholarshipType,
            category,
            gender: row.gender,
            state,
            stateId,
            incomeLimit: row.incomeLimit,
            requiredMarks: row.requiredMarks,
            eligibility: row.eligibility,
            amount: row.amount,
            percentage: row.percentage,
            applicationMode: row.applicationMode,
            applicationStart: row.applicationStart,
            applicationEnd: row.applicationEnd,
            renewalRequired: row.renewalRequired,
            requiredDocuments: row.requiredDocuments,
            officialWebsite: row.officialWebsite,
            faqs: row.faqs,
            seoTitle: row.seoTitle,
            seoDescription: row.seoDescription,
            seoKeywords: row.seoKeywords,
            canonicalUrl: row.canonicalUrl,
            metaRobots: row.metaRobots,
            ogTitle: row.ogTitle,
            ogDescription: row.ogDescription,
            ogImage: row.ogImage,
            aiSummary: row.aiSummary,
            tldr: row.tldr,
            keyTakeaways: row.keyTakeaways,
            aeoQuickAnswers: row.aeoQuickAnswers,
            voiceQueries: row.voiceQueries,
            geoSummary: row.geoSummary,
            geoEntityTags: row.geoEntityTags,
            geoTargetRegion: row.geoTargetRegion,
            citations: row.citations,
          },
          autoEnrichSeo,
        );

        const created = await this.prisma.scholarship.create({
          data: {
            scholarshipName,
            slug,
            provider: row.provider ?? null,
            description: row.description ?? null,
            scholarshipType: row.scholarshipType ?? 'Merit Based',
            category,
            gender: row.gender ?? 'ALL',
            state,
            stateId,
            states: Array.isArray(row.states) ? row.states : stateId ? [state] : [],
            country: row.country ?? 'India',
            incomeLimit: row.incomeLimit ?? null,
            requiredMarks: row.requiredMarks ?? null,
            eligibility: row.eligibility ?? null,
            amount: row.amount ?? null,
            currency: row.currency ?? 'INR',
            percentage: row.percentage ?? null,
            applicationMode: row.applicationMode ?? 'ONLINE',
            applicationStart: row.applicationStart
              ? new Date(row.applicationStart)
              : null,
            applicationEnd: row.applicationEnd
              ? new Date(row.applicationEnd)
              : null,
            renewalRequired: Boolean(row.renewalRequired),
            requiredDocuments: Array.isArray(row.requiredDocuments)
              ? row.requiredDocuments
              : [],
            officialWebsite: row.officialWebsite ?? null,
            faqs:
              Array.isArray(row.faqs) && row.faqs.length > 0
                ? row.faqs
                : bundle.aeoQuickAnswers,
            status: row.status || 'PUBLISHED',
            featured: Boolean(row.featured),
          },
        });

        await this.upsertSeoMetadataSafe(created.id, bundle);

        existingScholarships.push({
          id: created.id,
          scholarshipName: created.scholarshipName,
          slug: created.slug,
          stateId: created.stateId,
          state: created.state,
        });
        processedBatch.push({ scholarshipName, stateId, state });
        successfullyCreated++;

        items.push({
          row: rowNum,
          scholarshipName,
          category,
          stateName: state,
          status: 'CREATED',
          scholarshipId: created.id,
          slug: created.slug,
          seoScore: bundle.scores.seoScore,
          aeoScore: bundle.scores.aeoScore,
          geoScore: bundle.scores.geoScore,
          message: 'Created with SEO, AEO & GEO metadata.',
        });
      } catch (err: any) {
        failed++;
        items.push({
          row: rowNum,
          scholarshipName,
          category,
          stateName: state,
          status: 'FAILED',
          message: err?.message || 'Unexpected error during import',
        });
      }
    }

    await this.auditService.logAction({
      userId: adminId,
      action: 'BULK_IMPORT_SCHOLARSHIPS',
      entity: 'Scholarship',
      entityId: 'BULK',
      newValue: {
        totalProcessed: rows.length,
        successfullyCreated,
        successfullyUpdated,
        skipped,
        failed,
        duplicateRecords,
      },
    });

    const csvLines = [
      'Row,Scholarship Name,Category,State,Status,Slug,SEO Score,AEO Score,GEO Score,Message',
      ...items.map((it) =>
        [
          it.row,
          `"${String(it.scholarshipName || '').replace(/"/g, '""')}"`,
          `"${String(it.category || '').replace(/"/g, '""')}"`,
          `"${String(it.stateName || 'All India').replace(/"/g, '""')}"`,
          it.status,
          it.slug || '',
          it.seoScore ?? '',
          it.aeoScore ?? '',
          it.geoScore ?? '',
          `"${String(it.message || '').replace(/"/g, '""')}"`,
        ].join(','),
      ),
    ];

    return {
      totalProcessed: rows.length,
      successfullyCreated,
      successfullyUpdated,
      skipped,
      failed,
      duplicateRecords,
      items,
      reportCsv: csvLines.join('\n'),
    };
  }

  // ─────────────────────────────────────────────────────────────────────────
  // HELPERS
  // ─────────────────────────────────────────────────────────────────────────

  private async upsertSeoMetadataSafe(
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

  private async generateUniqueSlug(base: string): Promise<string> {
    let slug = base;
    let counter = 1;
    while (await this.prisma.scholarship.findUnique({ where: { slug } })) {
      slug = `${base}-${counter}`;
      counter++;
    }
    return slug;
  }

  private buildStateLookup(
    states: Array<{ id: string; name: string; code: string }>,
  ) {
    const byName = new Map<string, { id: string; name: string; code: string }>();
    const byCode = new Map<string, { id: string; name: string; code: string }>();
    for (const st of states) {
      byName.set(st.name.trim().toLowerCase(), st);
      byCode.set(st.code.trim().toUpperCase(), st);
    }
    return { byName, byCode };
  }

  private resolveState(
    input: string,
    lookup: {
      byName: Map<string, { id: string; name: string; code: string }>;
      byCode: Map<string, { id: string; name: string; code: string }>;
    },
  ): { id: string; name: string; code: string } | null {
    const clean = input.trim();
    if (!clean) return null;
    const upper = clean.toUpperCase();
    if (lookup.byCode.has(upper)) return lookup.byCode.get(upper)!;
    const lower = clean.toLowerCase().replace(/\s*\([a-z]{2}\)\s*$/i, '').trim();
    if (lookup.byName.has(lower)) return lookup.byName.get(lower)!;
    const alias = STATE_NAME_ALIASES[lower];
    if (alias && lookup.byName.has(alias)) return lookup.byName.get(alias)!;
    return null;
  }

  private normalizeRowKeys(raw: Record<string, any>): Record<string, any> {
    const out: Record<string, any> = {};
    for (const [k, v] of Object.entries(raw || {})) {
      const clean = k
        .toLowerCase()
        .replace(/\*+/g, '')
        .replace(/\(.*?\)/g, '')
        .replace(/[^a-z0-9]+/g, ' ')
        .trim();
      const mapped = this.mapHeaderToKey(clean);
      if (mapped && (out[mapped] === undefined || out[mapped] === '')) {
        out[mapped] = v;
      }
    }
    return out;
  }

  private mapHeaderToKey(clean: string): string | null {
    if (
      clean === 'scholarship name' ||
      clean === 'scholarshipname' ||
      clean === 'name'
    ) {
      return 'scholarshipName';
    }
    if (
      clean === 'provider' ||
      clean === 'provider ministry organization' ||
      clean === 'organization' ||
      clean === 'ministry'
    ) {
      return 'provider';
    }
    if (clean === 'category') return 'category';
    if (clean === 'type' || clean === 'scholarship type') return 'scholarshipType';
    if (
      clean === 'state' ||
      clean === 'state name' ||
      clean === 'state name or code' ||
      clean === 'state code'
    ) {
      return 'state';
    }
    if (clean === 'gender' || clean === 'gender eligibility') return 'gender';
    if (
      clean === 'scholarship amount' ||
      clean === 'amount' ||
      clean === 'grant amount'
    ) {
      return 'amount';
    }
    if (clean === 'tuition coverage' || clean === 'percentage') {
      return 'percentage';
    }
    if (
      clean === 'annual family income limit' ||
      clean === 'family income limit' ||
      clean === 'income limit'
    ) {
      return 'incomeLimit';
    }
    if (
      clean === 'minimum required marks' ||
      clean === 'required marks' ||
      clean === 'min marks'
    ) {
      return 'requiredMarks';
    }
    if (clean === 'eligibility criteria summary' || clean === 'eligibility') {
      return 'eligibility';
    }
    if (clean === 'application mode' || clean === 'mode') {
      return 'applicationMode';
    }
    if (clean === 'application start date' || clean === 'application start') {
      return 'applicationStart';
    }
    if (
      clean === 'application deadline' ||
      clean === 'application end date' ||
      clean === 'application end' ||
      clean === 'deadline'
    ) {
      return 'applicationEnd';
    }
    if (
      clean === 'annual renewal required' ||
      clean === 'renewal required' ||
      clean === 'renewal'
    ) {
      return 'renewalRequired';
    }
    if (clean === 'required documents' || clean === 'documents') {
      return 'requiredDocuments';
    }
    if (
      clean === 'official website url' ||
      clean === 'official website' ||
      clean === 'website'
    ) {
      return 'officialWebsite';
    }
    if (
      clean === 'description benefits overview' ||
      clean === 'description' ||
      clean === 'overview'
    ) {
      return 'description';
    }
    if (clean === 'faqs' || clean === 'faq') return 'faqs';
    if (clean === 'status') return 'status';
    if (clean === 'featured') return 'featured';

    // SEO
    if (clean === 'seo meta title' || clean === 'seo title' || clean === 'meta title') {
      return 'seoTitle';
    }
    if (
      clean === 'seo meta description' ||
      clean === 'seo description' ||
      clean === 'meta description'
    ) {
      return 'seoDescription';
    }
    if (
      clean === 'seo target keywords' ||
      clean === 'seo keywords' ||
      clean === 'keywords'
    ) {
      return 'seoKeywords';
    }
    if (clean === 'seo canonical url' || clean === 'canonical url') {
      return 'canonicalUrl';
    }
    if (clean === 'seo meta robots' || clean === 'meta robots' || clean === 'robots') {
      return 'metaRobots';
    }
    if (clean === 'seo open graph title' || clean === 'og title') {
      return 'ogTitle';
    }
    if (clean === 'seo open graph description' || clean === 'og description') {
      return 'ogDescription';
    }

    // AEO
    if (
      clean.startsWith('aeo direct answer') ||
      clean === 'ai summary' ||
      clean === 'aeo summary'
    ) {
      return 'aiSummary';
    }
    if (clean === 'aeo tl dr one line summary' || clean === 'tldr' || clean === 'tl dr') {
      return 'tldr';
    }
    if (clean === 'aeo key takeaways' || clean === 'key takeaways') {
      return 'keyTakeaways';
    }
    if (
      clean.startsWith('aeo voice') ||
      clean === 'voice queries' ||
      clean === 'people also ask'
    ) {
      return 'voiceQueries';
    }

    // GEO
    if (clean.startsWith('geo citation ready summary') || clean === 'geo summary') {
      return 'geoSummary';
    }
    if (clean === 'geo entity tags' || clean === 'entity tags') {
      return 'geoEntityTags';
    }
    if (clean === 'geo target region' || clean === 'target region') {
      return 'geoTargetRegion';
    }
    if (
      clean === 'geo authoritative citation sources' ||
      clean === 'citations' ||
      clean === 'citation sources'
    ) {
      return 'citations';
    }
    return null;
  }

  private cleanString(val: any): string {
    if (val === null || val === undefined) return '';
    return String(val).trim();
  }

  private parseOptionalNumber(val: any): number | null {
    if (val === null || val === undefined || val === '') return null;
    const cleaned = String(val).replace(/[₹,\s]/g, '');
    const num = Number(cleaned);
    return isNaN(num) || num < 0 ? null : num;
  }

  private parseBoolean(val: any): boolean {
    if (typeof val === 'boolean') return val;
    const s = String(val || '').trim().toLowerCase();
    return s === 'true' || s === 'yes' || s === '1' || s === 'y';
  }

  private parseList(val: any, splitter: RegExp): string[] {
    if (Array.isArray(val)) return val.map((v) => String(v).trim()).filter(Boolean);
    const s = this.cleanString(val);
    if (!s) return [];
    return s
      .split(splitter)
      .map((item) => item.trim())
      .filter(Boolean);
  }

  private parseFaqs(val: any): Array<{ question: string; answer: string }> {
    if (Array.isArray(val)) {
      return val
        .map((f) => ({
          question: String(f?.question || f?.q || '').trim(),
          answer: String(f?.answer || f?.a || '').trim(),
        }))
        .filter((f) => f.question && f.answer);
    }
    const s = this.cleanString(val);
    if (!s) return [];
    if (s.startsWith('[')) {
      try {
        const parsed = JSON.parse(s);
        if (Array.isArray(parsed)) return this.parseFaqs(parsed);
      } catch {
        // Fallback
      }
    }
    return s
      .split('|')
      .map((pair) => {
        const [q, ...rest] = pair.split('::');
        return {
          question: (q || '').trim(),
          answer: rest.join('::').trim(),
        };
      })
      .filter((f) => f.question && f.answer);
  }

  private parseDateField(
    val: any,
    rowNum: number,
    field: string,
    scholarshipName: string,
    rowErrors: string[],
    errors: BulkScholarshipValidationRowError[],
  ): string | null {
    if (val === null || val === undefined || val === '') return null;
    if (val instanceof Date && !isNaN(val.getTime())) {
      return val.toISOString();
    }
    if (typeof val === 'number' && val > 20000 && val < 90000) {
      const parsed = XLSX.SSF.parse_date_code(val);
      if (parsed) {
        const dt = new Date(Date.UTC(parsed.y, parsed.m - 1, parsed.d));
        if (!isNaN(dt.getTime())) return dt.toISOString();
      }
    }
    const str = String(val).trim();
    if (!str) return null;
    const dmy = str.match(/^(\d{1,2})[/\-](\d{1,2})[/\-](\d{4})$/);
    if (dmy) {
      const dt = new Date(
        Date.UTC(Number(dmy[3]), Number(dmy[2]) - 1, Number(dmy[1])),
      );
      if (!isNaN(dt.getTime())) return dt.toISOString();
    }
    const parsed = new Date(str);
    if (!isNaN(parsed.getTime())) return parsed.toISOString();
    const msg = `Invalid date "${str}" for ${field}. Use YYYY-MM-DD (e.g. 2026-10-31).`;
    rowErrors.push(msg);
    errors.push({ row: rowNum, scholarshipName, field, message: msg });
    return null;
  }
}
