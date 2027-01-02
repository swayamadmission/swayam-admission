import { BadRequestException, Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { COMPLETE_INDIAN_GEOGRAPHY } from '../organization/india-geography.data';
import * as XLSX from 'xlsx';
import {
  buildExamDedupeKey,
  buildExamSeoAeoGeoBundle,
  generateExamSlugBase,
  isCentralOrNationalLevel,
  isDuplicateExamScope,
  normalizeExamLevel,
  normalizeExamName,
} from './exam-seo-geo.util';

export interface BulkExamValidationRowError {
  row: number;
  examName?: string;
  field: string;
  message: string;
}

export interface BulkExamDuplicateItem {
  row: number;
  examName: string;
  level: string;
  stateName?: string | null;
  existingExamId?: string;
  existingExamName: string;
  duplicateOfRow?: number;
  source: 'FILE' | 'DATABASE';
  message: string;
}

export interface BulkExamPreviewRow {
  rowIndex: number;
  action: 'CREATE' | 'UPDATE' | 'DUPLICATE' | 'INVALID';
  isExistingDuplicate?: boolean;
  duplicateOfRow?: number;
  existingExamName?: string;
  examName: string;
  category: string;
  level: string;
  stateName?: string | null;
  examMode: string;
  conductedBy?: string;
  examDate?: string | null;
  applicationFee?: number | null;
  status: string;
  seoScore: number;
  aeoScore: number;
  geoScore: number;
  overallSeoScore: number;
  errors: string[];
  sanitizedData?: any;
}

export interface BulkExamValidationResult {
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
  errors: BulkExamValidationRowError[];
  duplicates: BulkExamDuplicateItem[];
  previewRows: BulkExamPreviewRow[];
}

export interface BulkExamImportItem {
  row: number;
  examName: string;
  level: string;
  stateName?: string | null;
  status: 'CREATED' | 'UPDATED' | 'SKIPPED' | 'FAILED';
  examId?: string;
  slug?: string;
  seoScore?: number;
  aeoScore?: number;
  geoScore?: number;
  message?: string;
}

export interface BulkExamImportResult {
  totalProcessed: number;
  successfullyCreated: number;
  successfullyUpdated: number;
  skipped: number;
  failed: number;
  duplicateRecords: number;
  items: BulkExamImportItem[];
  reportCsv: string;
}

const VALID_CATEGORIES = new Set([
  'ENGINEERING',
  'MEDICAL',
  'MANAGEMENT',
  'LAW',
  'ARTS',
  'SCIENCE',
  'COMMERCE',
  'PHARMACY',
  'EDUCATION',
  'DESIGN',
  'AGRICULTURE',
  'COMPUTER_APPLICATIONS',
  'HOTEL_MANAGEMENT',
  'NURSING',
  'ARCHITECTURE',
  'OTHER',
]);

const VALID_MODES = new Set(['ONLINE', 'OFFLINE', 'HYBRID']);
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

export const EXAM_TEMPLATE_COLUMNS: Array<{
  key: string;
  label: string;
  required?: boolean;
  example1: string;
  example2: string;
  example3: string;
}> = [
  {
    key: 'examName',
    label: 'Exam Name *',
    required: true,
    example1: 'JEE Main',
    example2: 'NEET UG',
    example3: 'BCECE',
  },
  {
    key: 'category',
    label: 'Category * (ENGINEERING/MEDICAL/MANAGEMENT/LAW/PHARMACY/SCIENCE/ARTS/COMMERCE/AGRICULTURE/NURSING/DESIGN/EDUCATION/COMPUTER_APPLICATIONS/HOTEL_MANAGEMENT/OTHER)',
    required: true,
    example1: 'ENGINEERING',
    example2: 'MEDICAL',
    example3: 'ENGINEERING',
  },
  {
    key: 'level',
    label: 'Level * (CENTRAL/NATIONAL/STATE/PRIVATE/UG/PG)',
    required: true,
    example1: 'CENTRAL',
    example2: 'NATIONAL',
    example3: 'STATE',
  },
  {
    key: 'state',
    label: 'State Name or Code (Required for STATE level; leave blank or All India for CENTRAL/NATIONAL)',
    required: false,
    example1: 'All India',
    example2: 'All India',
    example3: 'Bihar',
  },
  {
    key: 'conductedBy',
    label: 'Conducted By',
    example1: 'National Testing Agency (NTA)',
    example2: 'National Testing Agency (NTA)',
    example3: 'Bihar Combined Entrance Competitive Examination Board (BCECEB)',
  },
  {
    key: 'examMode',
    label: 'Exam Mode (ONLINE/OFFLINE/HYBRID)',
    example1: 'ONLINE',
    example2: 'OFFLINE',
    example3: 'OFFLINE',
  },
  {
    key: 'officialWebsite',
    label: 'Official Website',
    example1: 'https://jeemain.nta.nic.in',
    example2: 'https://exams.nta.ac.in/NEET',
    example3: 'https://bceceboard.bihar.gov.in',
  },
  {
    key: 'description',
    label: 'Description & Overview',
    example1:
      'Joint Entrance Examination (JEE Main) is a premier central-level engineering entrance test for admission to NITs, IIITs, CFTIs, and eligibility for JEE Advanced.',
    example2:
      'National Eligibility cum Entrance Test (NEET UG) is the single-window national entrance exam for MBBS, BDS, BAMS, BHMS, and BUMS admissions across India.',
    example3:
      'Bihar Combined Entrance Competitive Examination (BCECE) is a state-level entrance test for admission to Engineering, Pharmacy, Agriculture, and Medical-allied colleges in Bihar.',
  },
  {
    key: 'applicationStart',
    label: 'Application Start Date (YYYY-MM-DD)',
    example1: '2026-11-01',
    example2: '2027-02-07',
    example3: '2027-04-15',
  },
  {
    key: 'applicationEnd',
    label: 'Application End Date (YYYY-MM-DD)',
    example1: '2026-11-30',
    example2: '2027-03-07',
    example3: '2027-05-15',
  },
  {
    key: 'examDate',
    label: 'Exam Date (YYYY-MM-DD)',
    example1: '2027-01-22',
    example2: '2027-05-02',
    example3: '2027-06-12',
  },
  {
    key: 'resultDate',
    label: 'Result Date (YYYY-MM-DD)',
    example1: '2027-02-12',
    example2: '2027-06-14',
    example3: '2027-07-05',
  },
  {
    key: 'counsellingDate',
    label: 'Counselling Start Date (YYYY-MM-DD)',
    example1: '2027-06-10',
    example2: '2027-07-20',
    example3: '2027-07-25',
  },
  {
    key: 'eligibility',
    label: 'Eligibility Criteria',
    example1: 'Passed or appearing in 10+2 with Physics, Chemistry, and Mathematics from a recognized board.',
    example2: 'Passed 10+2 with Physics, Chemistry, Biology/Biotechnology and English (min 50% PCB for General).',
    example3: '10+2 passed with PCM/PCB/Agriculture and Bihar State domicile criteria as per BCECEB norms.',
  },
  {
    key: 'qualification',
    label: 'Minimum Qualification',
    example1: '10+2 (PCM)',
    example2: '10+2 (PCB)',
    example3: '10+2 (PCM / PCB / Agriculture)',
  },
  {
    key: 'ageLimit',
    label: 'Age Limit',
    example1: 'No upper age limit',
    example2: 'Minimum 17 years as on 31 Dec of admission year',
    example3: 'Minimum 17 years for Medical/Agriculture streams',
  },
  {
    key: 'applicationFee',
    label: 'Application Fee (INR)',
    example1: '1000',
    example2: '1700',
    example3: '1000',
  },
  {
    key: 'pattern',
    label: 'Exam Pattern',
    example1: '90 Questions (Physics, Chemistry, Mathematics) - MCQ & Numerical Value (+4 / -1)',
    example2: '180 Compulsory MCQs across Physics, Chemistry, Botany & Zoology (+4 / -1)',
    example3: '100 Objective MCQs per subject group (Physics, Chemistry, Maths/Biology/Agri) (+4 / -1)',
  },
  {
    key: 'totalMarks',
    label: 'Total Marks',
    example1: '300',
    example2: '720',
    example3: '1200',
  },
  {
    key: 'duration',
    label: 'Duration',
    example1: '3 Hours (180 Minutes)',
    example2: '3 Hours (180 Minutes)',
    example3: '1.5 Hours per Subject Paper',
  },
  {
    key: 'syllabus',
    label: 'Syllabus Topics (Comma or | Separated)',
    example1: 'Mechanics, Thermodynamics, Electrochemistry, Organic Chemistry, Calculus, Coordinate Geometry',
    example2: 'Human Physiology, Genetics, Chemical Bonding, Thermodynamics, Optics, Ecology',
    example3: 'Class 11 & 12 Physics, Chemistry, Mathematics, Biology, Agricultural Science',
  },
  {
    key: 'preparationTips',
    label: 'Preparation Tips',
    example1: 'Master NCERT fundamentals, solve last 10 years NTA papers, and take weekly CBT mock tests.',
    example2: 'Focus 90% on NCERT Biology line-by-line, practice timed OMR bubbling, and revise formulas daily.',
    example3: 'Cover BSEB/NCERT Class 11-12 textbooks thoroughly and practice speed-based MCQ sets.',
  },
  {
    key: 'importantBooks',
    label: 'Important Books (Comma Separated)',
    example1: 'HC Verma Concepts of Physics, NCERT Class 11-12, RD Sharma Objective',
    example2: 'NCERT Biology Class 11 & 12, DC Pandey Physics, MS Chouhan Organic Chemistry',
    example3: 'NCERT PCM/PCB Textbooks, Arihant BCECE Complete Guide',
  },
  {
    key: 'faqs',
    label: 'FAQs (Question :: Answer | Question :: Answer)',
    example1:
      'How many times is JEE Main held? :: NTA conducts JEE Main twice a year in January and April sessions. | Is negative marking applicable? :: Yes, 1 mark is deducted for each wrong answer.',
    example2:
      'Is NEET UG mandatory for MBBS in India? :: Yes, NEET UG is mandatory for all government, private, and deemed MBBS seats. | What is the exam mode? :: Offline pen-and-paper OMR mode.',
    example3:
      'Who can apply for BCECE? :: Candidates satisfying Bihar domicile and 10+2 subject requirements. | Which courses are covered? :: B.Tech, B.Pharm, B.Sc Agriculture, and Paramedical courses in Bihar.',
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
    example3: 'FALSE',
  },

  // ── HIGH-LEVEL SEO COLUMNS ────────────────────────────────────────────────
  {
    key: 'seoTitle',
    label: 'SEO Meta Title (50-65 chars)',
    example1: 'JEE Main 2027: Exam Date, Eligibility, Syllabus & Pattern',
    example2: 'NEET UG 2027: Exam Date, Syllabus, Eligibility & Cutoffs',
    example3: 'BCECE 2027 Bihar: Exam Date, Form, Syllabus & Counselling',
  },
  {
    key: 'seoDescription',
    label: 'SEO Meta Description (120-160 chars)',
    example1:
      'Get complete JEE Main 2027 details: NTA exam dates, registration fee, 10+2 eligibility, CBT pattern, syllabus & top NIT/IIIT colleges.',
    example2:
      'Complete NEET UG 2027 guide: NTA exam schedule, 720 marks pattern, NCERT syllabus, MBBS eligibility, fee & top medical colleges.',
    example3:
      'Check BCECE 2027 Bihar exam dates, BCECEB application form, eligibility, syllabus & state counselling for Engineering, Pharmacy & Agri.',
  },
  {
    key: 'seoKeywords',
    label: 'SEO Target Keywords (Comma Separated)',
    example1: 'JEE Main 2027, NTA JEE Main, JEE Main syllabus, NIT admission exam',
    example2: 'NEET UG 2027, NTA NEET MBBS, NEET eligibility, medical entrance India',
    example3: 'BCECE 2027, Bihar entrance exam, BCECEB counselling, Bihar BTech admission',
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
    example1: 'JEE Main 2027 Complete Guide | Dates, Syllabus & Colleges',
    example2: 'NEET UG 2027 Complete Guide | MBBS & Medical Admissions',
    example3: 'BCECE 2027 Bihar State Entrance Exam | Complete Guide',
  },
  {
    key: 'ogDescription',
    label: 'SEO Open Graph Description (Social Share)',
    example1: 'Official schedule, syllabus, marking scheme and college predictor for JEE Main 2027.',
    example2: 'Official NTA NEET UG 2027 schedule, NCERT syllabus, cutoffs and medical colleges.',
    example3: 'Complete Bihar BCECE 2027 dates, application process, eligibility and state colleges.',
  },

  // ── HIGH-LEVEL AEO COLUMNS (Answer Engine Optimization) ───────────────────
  {
    key: 'aiSummary',
    label: 'AEO Direct Answer / AI Summary (40-60 words for Featured Snippets)',
    example1:
      'JEE Main is a central-level online (CBT) engineering entrance exam conducted by NTA twice yearly for 300 marks. Candidates passing 10+2 with PCM can apply to secure B.Tech/B.E. admission into NITs, IIITs, CFTIs, and qualify for JEE Advanced.',
    example2:
      'NEET UG is India’s single national-level medical entrance test conducted by NTA in offline OMR mode for 720 marks. 10+2 PCB students aged 17+ qualify through NEET UG for MBBS, BDS, AYUSH, and nursing seats nationwide.',
    example3:
      'BCECE is a Bihar state-level entrance exam conducted by BCECEB for admission to B.Tech, B.Pharm, B.Sc Agriculture, B.Sc Nursing, and Paramedical seats in Bihar government and private colleges.',
  },
  {
    key: 'tldr',
    label: 'AEO TL;DR One-Line Summary',
    example1: 'Central CBT exam by NTA | 300 Marks | 3 Hours | Gateway to NITs, IIITs & IITs (via JEE Adv).',
    example2: 'National OMR medical exam by NTA | 720 Marks | 180 MCQs | Mandatory for MBBS & BDS in India.',
    example3: 'Bihar State Entrance Exam by BCECEB | 10+2 PCM/PCB/Agri | State Engineering, Pharmacy & Agri seats.',
  },
  {
    key: 'keyTakeaways',
    label: 'AEO Key Takeaways (| Separated Bullet Points)',
    example1:
      'Conducted twice a year by NTA in CBT mode | 300 total marks with +4/-1 marking | Mandatory gateway for NITs, IIITs & JEE Advanced',
    example2:
      'Single national exam for 1 Lakh+ MBBS & BDS seats | 720 marks based strictly on NCERT Class 11-12 | Offline pen-and-paper OMR mode',
    example3:
      'Conducted by BCECEB for Bihar state institutions | Covers Engineering, Pharmacy, Agriculture & Paramedical | Supports Bihar Student Credit Card colleges',
  },
  {
    key: 'voiceQueries',
    label: 'AEO Voice & People-Also-Ask Queries (| Separated)',
    example1:
      'When is JEE Main 2027 exam date? | Who conducts JEE Main exam? | What is the minimum 12th percentage for JEE Main?',
    example2:
      'Is NEET UG 2027 online or offline? | How many marks are needed for govt MBBS in NEET? | What is NEET UG age limit?',
    example3:
      'How to apply for Bihar BCECE 2027? | Which colleges accept BCECE rank in Bihar? | What is BCECE application fee?',
  },

  // ── HIGH-LEVEL GEO COLUMNS (Generative Engine Optimization) ──────────────
  {
    key: 'geoSummary',
    label: 'GEO Citation-Ready Summary (For ChatGPT / Gemini / Perplexity)',
    example1:
      'According to the National Testing Agency (NTA), JEE Main serves as India’s central standardized engineering assessment across 300+ test cities, determining admission to 31 NITs, 26 IIITs, and 38 GFTIs.',
    example2:
      'Under NMC and NTA regulations, NEET UG is the unified All-India medical entrance assessment governing admissions across AIIMS, JIPMER, state medical colleges, and deemed universities.',
    example3:
      'Administered by BCECEB (Patna, Bihar), BCECE regulates merit-based state quota admissions across Bihar engineering, agricultural, pharmacy, and allied health institutes.',
  },
  {
    key: 'geoEntityTags',
    label: 'GEO Entity Tags (Comma Separated Knowledge Graph Entities)',
    example1: 'JEE Main, National Testing Agency, NITs, IIITs, B.Tech, All India',
    example2: 'NEET UG, National Testing Agency, NMC, MBBS, BDS, All India',
    example3: 'BCECE, BCECEB, Bihar, Patna, B.Pharm, B.Sc Agriculture, Engineering',
  },
  {
    key: 'geoTargetRegion',
    label: 'GEO Target Region (e.g. All India / Bihar, Eastern India)',
    example1: 'All India (Central / National)',
    example2: 'All India (National)',
    example3: 'Bihar, Eastern India',
  },
  {
    key: 'citations',
    label: 'GEO Authoritative Citation Sources (| or Comma Separated)',
    example1: 'https://jeemain.nta.nic.in | National Testing Agency (NTA) Information Bulletin',
    example2: 'https://exams.nta.ac.in/NEET | National Medical Commission (NMC) Guidelines',
    example3: 'https://bceceboard.bihar.gov.in | BCECEB Official Prospectus Patna',
  },
];

@Injectable()
export class ExamsBulkService {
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
    const headers = EXAM_TEMPLATE_COLUMNS.map((c) => c.label);
    const row1 = EXAM_TEMPLATE_COLUMNS.map((c) => c.example1);
    const row2 = EXAM_TEMPLATE_COLUMNS.map((c) => c.example2);
    const row3 = EXAM_TEMPLATE_COLUMNS.map((c) => c.example3);

    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.aoa_to_sheet([headers, row1, row2, row3]);
    ws['!cols'] = EXAM_TEMPLATE_COLUMNS.map((c) => ({
      wch: Math.min(Math.max(c.label.length + 2, 26), 52),
    }));
    XLSX.utils.book_append_sheet(wb, ws, 'Exams Import');

    if (format === 'csv') {
      const csvStr = XLSX.utils.sheet_to_csv(ws);
      return {
        buffer: Buffer.from('\ufeff' + csvStr, 'utf-8'),
        filename: 'swayam_entrance_exams_bulk_template.csv',
        mimeType: 'text/csv; charset=utf-8',
      };
    }

    // Sheet 2: States & Reference Guide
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
      ['SWAYAM ADMISSION — BULK ENTRANCE EXAM IMPORT GUIDE', '', ''],
      ['Rule 1 (Zero Duplicates)', 'Each exam can only be added ONCE per scope. Duplicate rows in the sheet or already in the database are automatically flagged and skipped.', ''],
      ['Rule 2 (Central vs State Level)', 'For Central/National exams, set Level = CENTRAL or NATIONAL and leave State blank or "All India". For State exams, set Level = STATE and enter a valid State Name or Code from the list below.', ''],
      ['Rule 3 (High-Level SEO / AEO / GEO)', 'Fill SEO, AEO & GEO columns for custom optimization. Any blank SEO/AEO/GEO fields will be auto-enriched with high-level Schema.org JSON-LD, Speakable AEO, and GEO citations on import.', ''],
      ['Valid Categories', Array.from(VALID_CATEGORIES).join(', '), ''],
      ['Valid Levels', 'CENTRAL, NATIONAL, STATE, PRIVATE, UG, PG', ''],
      ['Valid Exam Modes', 'ONLINE, OFFLINE, HYBRID', ''],
      ['', '', ''],
      ['VALID INDIAN STATES & UNION TERRITORIES', 'State Code', 'Type'],
      ...statesList.map((s) => [s.name, s.code, s.type]),
    ];

    const guideWs = XLSX.utils.aoa_to_sheet(guideRows);
    guideWs['!cols'] = [{ wch: 44 }, { wch: 65 }, { wch: 20 }];
    XLSX.utils.book_append_sheet(wb, guideWs, 'States & Level Guide');

    const buffer = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' }) as Buffer;
    return {
      buffer,
      filename: 'swayam_entrance_exams_bulk_template.xlsx',
      mimeType:
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    };
  }

  // ─────────────────────────────────────────────────────────────────────────
  // PARSE FILE BUFFER
  // ─────────────────────────────────────────────────────────────────────────

  parseFileBuffer(buffer: Buffer): any[] {
    try {
      const wb = XLSX.read(buffer, { type: 'buffer', cellDates: true });
      const sheetName =
        wb.SheetNames.find((n) => n.toLowerCase().includes('exam')) ||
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
  ): Promise<BulkExamValidationResult> {
    const autoEnrichSeo = options?.autoEnrichSeo !== false;
    const rawRows = Array.isArray(fileOrRows)
      ? fileOrRows
      : this.parseFileBuffer(fileOrRows.buffer);

    if (!rawRows.length) {
      throw new BadRequestException(
        'The uploaded file contains no data rows. Please add at least one entrance exam.',
      );
    }

    const [states, existingExams] = await Promise.all([
      this.prisma.state.findMany({
        select: { id: true, name: true, code: true },
      }),
      this.prisma.exam.findMany({
        where: { status: { not: 'ARCHIVED' } },
        select: {
          id: true,
          examName: true,
          slug: true,
          stateId: true,
          level: true,
        },
      }),
    ]);

    const stateLookup = this.buildStateLookup(states);
    const errors: BulkExamValidationRowError[] = [];
    const duplicates: BulkExamDuplicateItem[] = [];
    const previewRows: BulkExamPreviewRow[] = [];

    // Track in-file duplicates by normalized scope key
    const seenInFile = new Map<
      string,
      { rowIndex: number; examName: string; stateId: string | null }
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
      const rowNum = idx + 2; // Excel row index (1-based + header)
      const norm = this.normalizeRowKeys(rawRow);
      const rowErrors: string[] = [];

      const examName = this.cleanString(norm.examName);
      if (!examName) {
        rowErrors.push('Exam Name is required.');
        errors.push({
          row: rowNum,
          examName: '',
          field: 'examName',
          message: 'Exam Name is required.',
        });
      }

      // Category
      let category = this.cleanString(norm.category || 'OTHER')
        .toUpperCase()
        .replace(/[\s-]+/g, '_');
      if (category === 'MBA') category = 'MANAGEMENT';
      if (category === 'COMPUTER_APPS' || category === 'BCA_MCA') {
        category = 'COMPUTER_APPLICATIONS';
      }
      if (!VALID_CATEGORIES.has(category)) {
        category = 'OTHER';
      }

      // State & Level resolution
      const rawStateInput = this.cleanString(norm.state);
      const isExplicitAllIndia =
        !rawStateInput ||
        ['all india', 'national', 'central', 'pan india', 'none', 'na', 'n/a', '-'].includes(
          rawStateInput.toLowerCase(),
        );

      let resolvedState: { id: string; name: string; code: string } | null = null;
      if (!isExplicitAllIndia) {
        resolvedState = this.resolveState(rawStateInput, stateLookup);
        if (!resolvedState) {
          const msg = `Unknown state "${rawStateInput}". Use an official Indian State Name or Code (e.g. Bihar, BR, Maharashtra, MH) or leave blank for Central/National.`;
          rowErrors.push(msg);
          errors.push({ row: rowNum, examName, field: 'state', message: msg });
        }
      }

      const rawLevelInput = this.cleanString(norm.level);
      const level = normalizeExamLevel(rawLevelInput, Boolean(resolvedState));

      if (level === 'STATE' && !resolvedState) {
        const msg =
          'State Name or Code is required when Level is STATE.';
        rowErrors.push(msg);
        errors.push({ row: rowNum, examName, field: 'state', message: msg });
      }

      if (isCentralOrNationalLevel(level) && resolvedState) {
        const msg = `Level "${level}" is Central/National, so State ("${resolvedState.name}") must be blank/All India — or set Level to STATE.`;
        rowErrors.push(msg);
        errors.push({ row: rowNum, examName, field: 'level', message: msg });
      }

      // Mode & Status
      let examMode = this.cleanString(norm.examMode || 'ONLINE').toUpperCase();
      if (examMode === 'CBT') examMode = 'ONLINE';
      if (examMode === 'PEN AND PAPER' || examMode === 'PEN-PAPER') {
        examMode = 'OFFLINE';
      }
      if (!VALID_MODES.has(examMode)) examMode = 'ONLINE';

      let status = this.cleanString(norm.status || 'PUBLISHED').toUpperCase();
      if (!VALID_STATUSES.has(status)) status = 'PUBLISHED';

      // Dates
      const applicationStart = this.parseDateField(
        norm.applicationStart,
        rowNum,
        'applicationStart',
        examName,
        rowErrors,
        errors,
      );
      const applicationEnd = this.parseDateField(
        norm.applicationEnd,
        rowNum,
        'applicationEnd',
        examName,
        rowErrors,
        errors,
      );
      const examDate = this.parseDateField(
        norm.examDate,
        rowNum,
        'examDate',
        examName,
        rowErrors,
        errors,
      );
      const resultDate = this.parseDateField(
        norm.resultDate,
        rowNum,
        'resultDate',
        examName,
        rowErrors,
        errors,
      );
      const counsellingDate = this.parseDateField(
        norm.counsellingDate,
        rowNum,
        'counsellingDate',
        examName,
        rowErrors,
        errors,
      );

      // Numbers & Booleans & Arrays
      const applicationFee = this.parseOptionalNumber(norm.applicationFee);
      const totalMarks = this.parseOptionalInt(norm.totalMarks);
      const featured = this.parseBoolean(norm.featured);
      const syllabus = this.parseList(norm.syllabus, /[,|;]+/);
      const importantBooks = this.parseList(norm.importantBooks, /[,|;]+/);
      const previousYearPapers = this.parseList(
        norm.previousYearPapers,
        /[,|;]+/,
      );
      const faqs = this.parseFaqs(norm.faqs);

      // SEO / AEO / GEO inputs
      const seoKeywords = this.parseList(norm.seoKeywords, /[,|;]+/);
      const keyTakeaways = this.parseList(norm.keyTakeaways, /[|;]+/);
      const voiceQueries = this.parseList(norm.voiceQueries, /[|;]+/);
      const geoEntityTags = this.parseList(norm.geoEntityTags, /[,|;]+/);
      const citations = this.parseList(norm.citations, /[|,;]+/);

      const slugBase = generateExamSlugBase(examName || 'exam');
      const seoBundle = examName
        ? buildExamSeoAeoGeoBundle(
            {
              examName,
              slug: slugBase,
              category,
              level,
              stateName: resolvedState?.name || null,
              stateCode: resolvedState?.code || null,
              conductedBy: this.cleanString(norm.conductedBy) || null,
              examMode,
              eligibility: this.cleanString(norm.eligibility) || null,
              qualification: this.cleanString(norm.qualification) || null,
              ageLimit: this.cleanString(norm.ageLimit) || null,
              applicationStart,
              applicationEnd,
              examDate,
              resultDate,
              counsellingDate,
              totalMarks,
              duration: this.cleanString(norm.duration) || null,
              applicationFee,
              officialWebsite: this.cleanString(norm.officialWebsite) || null,
              description: this.cleanString(norm.description) || null,
              pattern: this.cleanString(norm.pattern) || null,
              syllabus,
              preparationTips: this.cleanString(norm.preparationTips) || null,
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

      // Duplicate Check 1: Within uploaded file
      let action: BulkExamPreviewRow['action'] =
        rowErrors.length > 0 ? 'INVALID' : 'CREATE';
      let isExistingDuplicate = false;
      let duplicateOfRow: number | undefined;
      let existingExamName: string | undefined;
      let existingExamId: string | undefined;

      if (rowErrors.length === 0 && examName) {
        const stateId = resolvedState?.id || null;
        // Check against any earlier row in this sheet
        for (const prior of seenInFile.values()) {
          if (
            isDuplicateExamScope(
              { examName, stateId },
              { examName: prior.examName, stateId: prior.stateId },
            )
          ) {
            action = 'DUPLICATE';
            duplicateOfRow = prior.rowIndex;
            existingExamName = prior.examName;
            duplicates.push({
              row: rowNum,
              examName,
              level,
              stateName: resolvedState?.name || null,
              existingExamName: prior.examName,
              duplicateOfRow: prior.rowIndex,
              source: 'FILE',
              message: `Duplicate of Row ${prior.rowIndex} ("${prior.examName}") in uploaded sheet. Only the first occurrence will be processed.`,
            });
            break;
          }
        }

        if (action !== 'DUPLICATE') {
          seenInFile.set(buildExamDedupeKey(examName, stateId), {
            rowIndex: rowNum,
            examName,
            stateId,
          });

          // Check against existing DB records
          const dbMatch = existingExams.find((ex) =>
            isDuplicateExamScope(
              { examName, stateId },
              { examName: ex.examName, stateId: ex.stateId },
            ),
          );

          if (dbMatch) {
            action = 'DUPLICATE';
            isExistingDuplicate = true;
            existingExamId = dbMatch.id;
            existingExamName = dbMatch.examName;
            duplicates.push({
              row: rowNum,
              examName,
              level,
              stateName: resolvedState?.name || null,
              existingExamId: dbMatch.id,
              existingExamName: dbMatch.examName,
              source: 'DATABASE',
              message: `Exam "${dbMatch.examName}" already exists in database (slug: ${dbMatch.slug}).`,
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
        if (isCentralOrNationalLevel(level)) centralCount++;
        else if (level === 'STATE') stateCount++;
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
              existingExamId,
              examName,
              category,
              level,
              stateId: resolvedState?.id || null,
              stateName: resolvedState?.name || null,
              conductedBy: this.cleanString(norm.conductedBy) || null,
              examMode,
              officialWebsite: this.cleanString(norm.officialWebsite) || null,
              description: this.cleanString(norm.description) || null,
              applicationStart,
              applicationEnd,
              examDate,
              resultDate,
              counsellingDate,
              eligibility: this.cleanString(norm.eligibility) || null,
              qualification: this.cleanString(norm.qualification) || null,
              ageLimit: this.cleanString(norm.ageLimit) || null,
              applicationFee,
              pattern: this.cleanString(norm.pattern) || null,
              totalMarks,
              duration: this.cleanString(norm.duration) || null,
              syllabus,
              preparationTips: this.cleanString(norm.preparationTips) || null,
              importantBooks,
              previousYearPapers,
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
        existingExamName,
        examName: examName || `(Row ${rowNum})`,
        category,
        level,
        stateName: resolvedState?.name || null,
        examMode,
        conductedBy: this.cleanString(norm.conductedBy) || undefined,
        examDate: examDate ? examDate.split('T')[0] : null,
        applicationFee,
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
  ): Promise<BulkExamImportResult> {
    if (!Array.isArray(rows) || rows.length === 0) {
      throw new BadRequestException('No valid exam rows provided for import.');
    }

    const existingExams = await this.prisma.exam.findMany({
      where: { status: { not: 'ARCHIVED' } },
      select: {
        id: true,
        examName: true,
        slug: true,
        stateId: true,
        level: true,
      },
    });

    const processedBatch: Array<{ examName: string; stateId: string | null }> =
      [];
    const items: BulkExamImportItem[] = [];
    let successfullyCreated = 0;
    let successfullyUpdated = 0;
    let skipped = 0;
    let failed = 0;
    let duplicateRecords = 0;

    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      const rowNum = row?.rowIndex || i + 2;
      const examName = this.cleanString(row?.examName);
      const stateId =
        row?.stateId && String(row.stateId).trim()
          ? String(row.stateId).trim()
          : null;
      const level = normalizeExamLevel(row?.level, Boolean(stateId));

      if (!examName) {
        failed++;
        items.push({
          row: rowNum,
          examName: `(Row ${rowNum})`,
          level,
          stateName: row?.stateName || null,
          status: 'FAILED',
          message: 'Missing examName',
        });
        continue;
      }

      // In-batch duplicate guard
      const inBatchDup = processedBatch.some((p) =>
        isDuplicateExamScope(
          { examName, stateId },
          { examName: p.examName, stateId: p.stateId },
        ),
      );
      if (inBatchDup) {
        skipped++;
        duplicateRecords++;
        items.push({
          row: rowNum,
          examName,
          level,
          stateName: row?.stateName || null,
          status: 'SKIPPED',
          message: 'Skipped duplicate row inside import batch.',
        });
        continue;
      }

      try {
        const dbMatch = existingExams.find((ex) =>
          isDuplicateExamScope(
            { examName, stateId },
            { examName: ex.examName, stateId: ex.stateId },
          ),
        );

        if (dbMatch) {
          duplicateRecords++;
          if (updateStrategy === 'SKIP_EXISTING') {
            skipped++;
            processedBatch.push({ examName, stateId });
            items.push({
              row: rowNum,
              examName,
              level,
              stateName: row?.stateName || null,
              status: 'SKIPPED',
              examId: dbMatch.id,
              slug: dbMatch.slug,
              message: `Already exists ("${dbMatch.examName}"). Skipped to prevent duplicate.`,
            });
            continue;
          }

          // UPDATE_EXISTING updates the single existing record (never creates a duplicate)
          const bundle = buildExamSeoAeoGeoBundle(
            {
              id: dbMatch.id,
              examName,
              slug: dbMatch.slug,
              category: row.category || 'OTHER',
              level,
              stateName: row.stateName || null,
              conductedBy: row.conductedBy,
              examMode: row.examMode,
              eligibility: row.eligibility,
              qualification: row.qualification,
              ageLimit: row.ageLimit,
              applicationStart: row.applicationStart,
              applicationEnd: row.applicationEnd,
              examDate: row.examDate,
              resultDate: row.resultDate,
              counsellingDate: row.counsellingDate,
              totalMarks: row.totalMarks,
              duration: row.duration,
              applicationFee: row.applicationFee,
              officialWebsite: row.officialWebsite,
              description: row.description,
              pattern: row.pattern,
              syllabus: row.syllabus,
              preparationTips: row.preparationTips,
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

          await this.prisma.exam.update({
            where: { id: dbMatch.id },
            data: {
              category: row.category || 'OTHER',
              level,
              stateId,
              conductedBy: row.conductedBy ?? null,
              examMode: row.examMode ?? 'ONLINE',
              officialWebsite: row.officialWebsite ?? null,
              description: row.description ?? null,
              applicationStart: row.applicationStart
                ? new Date(row.applicationStart)
                : null,
              applicationEnd: row.applicationEnd
                ? new Date(row.applicationEnd)
                : null,
              examDate: row.examDate ? new Date(row.examDate) : null,
              resultDate: row.resultDate ? new Date(row.resultDate) : null,
              counsellingDate: row.counsellingDate
                ? new Date(row.counsellingDate)
                : null,
              eligibility: row.eligibility ?? null,
              qualification: row.qualification ?? null,
              ageLimit: row.ageLimit ?? null,
              applicationFee:
                row.applicationFee !== undefined ? row.applicationFee : null,
              pattern: row.pattern ?? null,
              totalMarks:
                row.totalMarks !== undefined ? row.totalMarks : null,
              duration: row.duration ?? null,
              syllabus: Array.isArray(row.syllabus) ? row.syllabus : [],
              preparationTips: row.preparationTips ?? null,
              importantBooks: Array.isArray(row.importantBooks)
                ? row.importantBooks
                : [],
              previousYearPapers: Array.isArray(row.previousYearPapers)
                ? row.previousYearPapers
                : [],
              faqs:
                Array.isArray(row.faqs) && row.faqs.length > 0
                  ? row.faqs
                  : bundle.aeoQuickAnswers,
              seoTitle: bundle.seoTitle,
              seoDescription: bundle.seoDescription,
              status: row.status || 'PUBLISHED',
              featured: Boolean(row.featured),
            },
          });

          await this.upsertSeoMetadataSafe(dbMatch.id, bundle);
          processedBatch.push({ examName, stateId });
          successfullyUpdated++;
          items.push({
            row: rowNum,
            examName,
            level,
            stateName: row?.stateName || null,
            status: 'UPDATED',
            examId: dbMatch.id,
            slug: dbMatch.slug,
            seoScore: bundle.scores.seoScore,
            aeoScore: bundle.scores.aeoScore,
            geoScore: bundle.scores.geoScore,
            message: 'Updated existing exam record (no duplicate created).',
          });
          continue;
        }

        // Create new unique exam
        const baseSlug = generateExamSlugBase(examName) || 'exam';
        const slug = await this.generateUniqueSlug(baseSlug);

        const bundle = buildExamSeoAeoGeoBundle(
          {
            examName,
            slug,
            category: row.category || 'OTHER',
            level,
            stateName: row.stateName || null,
            conductedBy: row.conductedBy,
            examMode: row.examMode,
            eligibility: row.eligibility,
            qualification: row.qualification,
            ageLimit: row.ageLimit,
            applicationStart: row.applicationStart,
            applicationEnd: row.applicationEnd,
            examDate: row.examDate,
            resultDate: row.resultDate,
            counsellingDate: row.counsellingDate,
            totalMarks: row.totalMarks,
            duration: row.duration,
            applicationFee: row.applicationFee,
            officialWebsite: row.officialWebsite,
            description: row.description,
            pattern: row.pattern,
            syllabus: row.syllabus,
            preparationTips: row.preparationTips,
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

        const created = await this.prisma.exam.create({
          data: {
            examName,
            slug,
            category: row.category || 'OTHER',
            level,
            stateId,
            conductedBy: row.conductedBy ?? null,
            examMode: row.examMode ?? 'ONLINE',
            officialWebsite: row.officialWebsite ?? null,
            description: row.description ?? null,
            applicationStart: row.applicationStart
              ? new Date(row.applicationStart)
              : null,
            applicationEnd: row.applicationEnd
              ? new Date(row.applicationEnd)
              : null,
            examDate: row.examDate ? new Date(row.examDate) : null,
            resultDate: row.resultDate ? new Date(row.resultDate) : null,
            counsellingDate: row.counsellingDate
              ? new Date(row.counsellingDate)
              : null,
            eligibility: row.eligibility ?? null,
            qualification: row.qualification ?? null,
            ageLimit: row.ageLimit ?? null,
            applicationFee:
              row.applicationFee !== undefined ? row.applicationFee : null,
            pattern: row.pattern ?? null,
            totalMarks: row.totalMarks !== undefined ? row.totalMarks : null,
            duration: row.duration ?? null,
            syllabus: Array.isArray(row.syllabus) ? row.syllabus : [],
            preparationTips: row.preparationTips ?? null,
            importantBooks: Array.isArray(row.importantBooks)
              ? row.importantBooks
              : [],
            previousYearPapers: Array.isArray(row.previousYearPapers)
              ? row.previousYearPapers
              : [],
            faqs:
              Array.isArray(row.faqs) && row.faqs.length > 0
                ? row.faqs
                : bundle.aeoQuickAnswers,
            seoTitle: bundle.seoTitle,
            seoDescription: bundle.seoDescription,
            status: row.status || 'PUBLISHED',
            featured: Boolean(row.featured),
          },
        });

        await this.upsertSeoMetadataSafe(created.id, bundle);

        existingExams.push({
          id: created.id,
          examName: created.examName,
          slug: created.slug,
          stateId: created.stateId,
          level: created.level,
        });
        processedBatch.push({ examName, stateId });
        successfullyCreated++;

        items.push({
          row: rowNum,
          examName,
          level,
          stateName: row?.stateName || null,
          status: 'CREATED',
          examId: created.id,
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
          examName,
          level,
          stateName: row?.stateName || null,
          status: 'FAILED',
          message: err?.message || 'Unexpected error during import',
        });
      }
    }

    await this.auditService.logAction({
      userId: adminId,
      action: 'BULK_IMPORT_EXAMS',
      entity: 'Exam',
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
      'Row,Exam Name,Level,State,Status,Slug,SEO Score,AEO Score,GEO Score,Message',
      ...items.map((it) =>
        [
          it.row,
          `"${String(it.examName || '').replace(/"/g, '""')}"`,
          it.level,
          `"${String(it.stateName || 'All India / Central').replace(/"/g, '""')}"`,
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
    examId: string,
    bundle: ReturnType<typeof buildExamSeoAeoGeoBundle>,
  ) {
    try {
      await this.prisma.seoMetadata.upsert({
        where: {
          entityType_entityId: { entityType: 'EXAM', entityId: examId },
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
      // Non-fatal fallback
    }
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
    const lower = clean.toLowerCase();
    if (lookup.byName.has(lower)) return lookup.byName.get(lower)!;
    const alias = STATE_NAME_ALIASES[lower];
    if (alias && lookup.byName.has(alias)) return lookup.byName.get(alias)!;
    // Strip trailing "(BR)" code in parentheses if user copied from dropdown
    const withoutCode = lower.replace(/\s*\([a-z]{2}\)\s*$/i, '').trim();
    if (lookup.byName.has(withoutCode)) return lookup.byName.get(withoutCode)!;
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
      const mappedKey = this.mapHeaderToKey(clean);
      if (mappedKey && (out[mappedKey] === undefined || out[mappedKey] === '')) {
        out[mappedKey] = v;
      }
    }
    return out;
  }

  private mapHeaderToKey(clean: string): string | null {
    if (clean === 'exam name' || clean === 'examname' || clean === 'name') {
      return 'examName';
    }
    if (clean === 'category') return 'category';
    if (clean === 'level' || clean === 'exam level') return 'level';
    if (
      clean === 'state' ||
      clean === 'state name' ||
      clean === 'state name or code' ||
      clean === 'assigned state' ||
      clean === 'state code'
    ) {
      return 'state';
    }
    if (clean === 'conducted by' || clean === 'conducting body') {
      return 'conductedBy';
    }
    if (clean === 'exam mode' || clean === 'mode') return 'examMode';
    if (clean === 'official website' || clean === 'website') {
      return 'officialWebsite';
    }
    if (
      clean === 'description' ||
      clean === 'description overview' ||
      clean === 'overview'
    ) {
      return 'description';
    }
    if (clean === 'application start date' || clean === 'application start') {
      return 'applicationStart';
    }
    if (
      clean === 'application end date' ||
      clean === 'application end' ||
      clean === 'application deadline'
    ) {
      return 'applicationEnd';
    }
    if (clean === 'exam date') return 'examDate';
    if (clean === 'result date') return 'resultDate';
    if (clean === 'counselling start date' || clean === 'counselling date') {
      return 'counsellingDate';
    }
    if (clean === 'eligibility criteria' || clean === 'eligibility') {
      return 'eligibility';
    }
    if (clean === 'minimum qualification' || clean === 'qualification') {
      return 'qualification';
    }
    if (clean === 'age limit') return 'ageLimit';
    if (clean === 'application fee' || clean === 'fee') {
      return 'applicationFee';
    }
    if (clean === 'exam pattern' || clean === 'pattern') return 'pattern';
    if (clean === 'total marks') return 'totalMarks';
    if (clean === 'duration' || clean === 'exam duration') return 'duration';
    if (clean === 'syllabus topics' || clean === 'syllabus') return 'syllabus';
    if (clean === 'preparation tips') return 'preparationTips';
    if (clean === 'important books') return 'importantBooks';
    if (clean === 'previous year papers') return 'previousYearPapers';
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
    if (clean === 'og image' || clean === 'seo og image') return 'ogImage';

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

  private parseOptionalInt(val: any): number | null {
    const num = this.parseOptionalNumber(val);
    return num === null ? null : Math.round(num);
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
        // Fallback to delimiter parsing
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
    examName: string,
    rowErrors: string[],
    errors: BulkExamValidationRowError[],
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

    // Handle DD/MM/YYYY or DD-MM-YYYY
    const dmy = str.match(/^(\d{1,2})[/\-](\d{1,2})[/\-](\d{4})$/);
    if (dmy) {
      const dt = new Date(
        Date.UTC(Number(dmy[3]), Number(dmy[2]) - 1, Number(dmy[1])),
      );
      if (!isNaN(dt.getTime())) return dt.toISOString();
    }

    const parsed = new Date(str);
    if (!isNaN(parsed.getTime())) {
      return parsed.toISOString();
    }

    const msg = `Invalid date "${str}" for ${field}. Use YYYY-MM-DD (e.g. 2027-01-22).`;
    rowErrors.push(msg);
    errors.push({ row: rowNum, examName, field, message: msg });
    return null;
  }
}
