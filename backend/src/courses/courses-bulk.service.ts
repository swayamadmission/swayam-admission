import { Injectable, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { CourseMasterService } from './course-master.service';
import {
  analyzeCanonicalCourse,
  buildCourseSlug,
  findDuplicateCourseCandidates,
  inferCourseCategory,
} from './course-canonical.util';
import {
  CollegeStatus,
  CourseCategory,
  CourseDurationType,
  CourseLevel,
  CourseMode,
} from '@prisma/client';
import * as XLSX from 'xlsx';

export interface BulkCoursePreviewRow {
  rowIndex: number;
  action: 'CREATE' | 'UPDATE' | 'INVALID';
  collegeInput: string;
  collegeId?: string;
  collegeName?: string;
  courseName: string;
  canonicalMasterName: string;
  existingMasterId?: string;
  isNewMaster: boolean;
  category: CourseCategory;
  level: CourseLevel;
  duration: string;
  durationType: CourseDurationType;
  mode: CourseMode;
  totalFees?: number | null;
  seats?: number | null;
  status: CollegeStatus;
  errors: string[];
  sanitizedData?: any;
}

export interface BulkCourseValidationResult {
  totalRows: number;
  validRows: number;
  invalidRows: number;
  rowsToCreate: number;
  rowsToUpdate: number;
  uniqueMastersCount: number;
  errors: Array<{ row: number; field: string; message: string }>;
  previewRows: BulkCoursePreviewRow[];
}

export interface BulkCourseImportResult {
  totalProcessed: number;
  successfullyCreated: number;
  successfullyUpdated: number;
  skipped: number;
  failed: number;
  uniqueMastersLinked: number;
  items: Array<{
    row: number;
    collegeName: string;
    courseName: string;
    canonicalCourseName: string;
    status: 'CREATED' | 'UPDATED' | 'SKIPPED' | 'FAILED';
    courseId?: string;
    courseMasterId?: string;
    message?: string;
  }>;
  reportCsv: string;
}

const COURSE_TEMPLATE_COLUMNS = [
  {
    key: 'college',
    label: 'College Name or ID *',
    example: 'Government Medical College, Bharatpur',
  },
  { key: 'name', label: 'Course Name *', example: 'MBBS' },
  {
    key: 'courseMasterId',
    label: 'Course Master ID (Optional)',
    example: '',
  },
  {
    key: 'category',
    label: 'Category (ENGINEERING/MANAGEMENT/MEDICAL/LAW/ARTS/SCIENCE/COMMERCE/PHARMACY/NURSING/OTHER)',
    example: 'MEDICAL',
  },
  {
    key: 'level',
    label: 'Level (UG/PG/DIPLOMA/CERTIFICATE/PHD/INTEGRATED)',
    example: 'UG',
  },
  { key: 'degreeType', label: 'Degree Type', example: 'MBBS' },
  { key: 'stream', label: 'Stream', example: 'Medical & Health Sciences' },
  { key: 'specialization', label: 'Specialization', example: 'General Medicine' },
  { key: 'duration', label: 'Duration *', example: '5.5' },
  {
    key: 'durationType',
    label: 'Duration Type (YEARS/MONTHS/SEMESTERS)',
    example: 'YEARS',
  },
  {
    key: 'mode',
    label: 'Mode (FULL_TIME/PART_TIME/DISTANCE/ONLINE/HYBRID)',
    example: 'FULL_TIME',
  },
  { key: 'campus', label: 'Campus (Optional)', example: 'Main Campus' },
  { key: 'academicSession', label: 'Academic Session', example: '2026-27' },
  { key: 'programCode', label: 'Program Code', example: 'MED-101' },
  { key: 'totalFees', label: 'Total / Annual Fees (INR)', example: '120000' },
  { key: 'semesterFees', label: 'Semester Fees (INR)', example: '60000' },
  { key: 'applicationFee', label: 'Application Fee (INR)', example: '1500' },
  { key: 'seats', label: 'Seats / Intake', example: '150' },
  {
    key: 'eligibility',
    label: 'Eligibility Criteria',
    example: '10+2 PCB with 50% marks + NEET-UG qualified',
  },
  { key: 'entranceExam', label: 'Entrance Exam', example: 'NEET-UG' },
  { key: 'cutoffInfo', label: 'Cutoff Info', example: '620+ NEET Score' },
  { key: 'admissionDates', label: 'Admission Dates / Window', example: 'June - August 2026' },
  {
    key: 'description',
    label: 'Course Description',
    example: 'Undergraduate medical program with 1 year compulsory rotating internship.',
  },
  {
    key: 'syllabus',
    label: 'Core Subjects / Syllabus (Comma Separated)',
    example: 'Anatomy, Physiology, Biochemistry, Pathology, Pharmacology',
  },
  {
    key: 'careerScope',
    label: 'Career Scope / Opportunities',
    example: 'Medical Officer, Resident Doctor, General Physician, PG Medical Specialization',
  },
  { key: 'averageSalary', label: 'Average Salary (LPA)', example: '10.5' },
  {
    key: 'scholarshipInfo',
    label: 'Scholarship Info',
    example: 'Merit & State Govt Post-Matric Scholarship Eligible',
  },
  {
    key: 'placementStats',
    label: 'Placement / Outcome Summary',
    example: '100% Internship & Residency Placement',
  },
  { key: 'outcomeEvidenceUrl', label: 'Outcome Evidence URL', example: '' },
  {
    key: 'eligibleLevels',
    label: 'Eligible Education Levels (Comma Separated)',
    example: '12th',
  },
  {
    key: 'eligibleStreams',
    label: 'Eligible Streams (Comma Separated)',
    example: 'Science - PCB',
  },
  {
    key: 'status',
    label: 'Status (PUBLISHED/DRAFT/ARCHIVED)',
    example: 'PUBLISHED',
  },
  { key: 'featured', label: 'Featured (TRUE/FALSE)', example: 'FALSE' },
];

const COURSE_EXAMPLE_ROW_2: Record<string, string> = {
  college: 'Delhi Technological University',
  name: 'B.Tech Computer Science and Engineering',
  courseMasterId: '',
  category: 'ENGINEERING',
  level: 'UG',
  degreeType: 'B.Tech',
  stream: 'Computer Science & Engineering',
  specialization: 'Computer Science',
  duration: '4',
  durationType: 'YEARS',
  mode: 'FULL_TIME',
  campus: 'Main Campus',
  academicSession: '2026-27',
  programCode: 'CSE-401',
  totalFees: '236000',
  semesterFees: '118000',
  applicationFee: '1500',
  seats: '480',
  eligibility: '10+2 PCM with 60% marks + JEE Main',
  entranceExam: 'JEE Main',
  cutoffInfo: 'JAC Delhi Round 1-4 Cutoff',
  admissionDates: 'May - July 2026',
  description: 'Four-year undergraduate degree in computer science, algorithms, systems, and AI.',
  syllabus: 'Data Structures, Algorithms, Operating Systems, DBMS, Computer Networks, AI/ML',
  careerScope: 'Software Engineer, ML Engineer, Cloud Architect, Systems Engineer',
  averageSalary: '15.2',
  scholarshipInfo: 'Tuition Fee Waiver & Merit Scholarships Available',
  placementStats: '92% Placement Rate',
  outcomeEvidenceUrl: '',
  eligibleLevels: '12th, Diploma',
  eligibleStreams: 'Science - PCM',
  status: 'PUBLISHED',
  featured: 'TRUE',
};

const VALID_CATEGORIES = new Set<string>(Object.values(CourseCategory));
const VALID_LEVELS = new Set<string>(Object.values(CourseLevel));
const VALID_DURATION_TYPES = new Set<string>(Object.values(CourseDurationType));
const VALID_MODES = new Set<string>(Object.values(CourseMode));

@Injectable()
export class CoursesBulkService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
    private readonly courseMasterService: CourseMasterService,
  ) {}

  async generateTemplate(format: 'xlsx' | 'csv' = 'xlsx'): Promise<{
    buffer: Buffer;
    filename: string;
    mimeType: string;
  }> {
    const headers = COURSE_TEMPLATE_COLUMNS.map((c) => c.label);
    const example1 = COURSE_TEMPLATE_COLUMNS.map((c) => c.example);
    const example2 = COURSE_TEMPLATE_COLUMNS.map(
      (c) => COURSE_EXAMPLE_ROW_2[c.key] ?? '',
    );

    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.aoa_to_sheet([headers, example1, example2]);
    ws['!cols'] = COURSE_TEMPLATE_COLUMNS.map((c) => ({
      wch: Math.max(c.label.length + 4, 22),
    }));
    XLSX.utils.book_append_sheet(wb, ws, 'Courses Import');

    if (format === 'csv') {
      const csvStr = XLSX.utils.sheet_to_csv(ws);
      return {
        buffer: Buffer.from(csvStr, 'utf-8'),
        filename: 'swayam_courses_bulk_template.csv',
        mimeType: 'text/csv',
      };
    }

    const [colleges, masters] = await Promise.all([
      this.prisma.college.findMany({
        where: { status: { not: CollegeStatus.ARCHIVED } },
        select: { id: true, name: true, city: true, state: true, slug: true },
        orderBy: { name: 'asc' },
        take: 150,
      }),
      this.prisma.courseMaster.findMany({
        where: { status: { not: CollegeStatus.ARCHIVED } },
        select: { id: true, name: true, slug: true, level: true, category: true },
        orderBy: { name: 'asc' },
        take: 150,
      }),
    ]);

    const refRows: any[][] = [
      ['VALID OPTIONS & REFERENCE', 'Allowed Values / Reference List'],
      ['Category', Object.values(CourseCategory).join(', ')],
      ['Level', Object.values(CourseLevel).join(', ')],
      ['Duration Type', Object.values(CourseDurationType).join(', ')],
      ['Mode', Object.values(CourseMode).join(', ')],
      ['Status', 'PUBLISHED, DRAFT, ARCHIVED'],
      ['Note', 'Same Course Name across multiple colleges automatically links to ONE Canonical CourseMaster (zero duplicate courses on website).'],
      [],
      ['COLLEGES DIRECTORY REFERENCE (Use Name or ID in College Name or ID * column)'],
      ['College ID', 'College Name', 'City', 'State'],
      ...colleges.map((c) => [c.id, c.name, c.city, c.state]),
      [],
      ['CANONICAL COURSE MASTERS REFERENCE'],
      ['Course Master ID', 'Canonical Name', 'Category', 'Level', 'Slug'],
      ...masters.map((m) => [m.id, m.name, m.category, m.level, m.slug]),
    ];

    const refSheet = XLSX.utils.aoa_to_sheet(refRows);
    refSheet['!cols'] = [
      { wch: 30 },
      { wch: 46 },
      { wch: 24 },
      { wch: 22 },
      { wch: 34 },
    ];
    XLSX.utils.book_append_sheet(wb, refSheet, 'Valid Options & Reference');

    const buffer = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' }) as Buffer;
    return {
      buffer,
      filename: 'swayam_courses_bulk_template.xlsx',
      mimeType:
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    };
  }

  private normalizeHeaderKey(header: string): string {
    const clean = String(header || '')
      .toLowerCase()
      .replace(/\*|\(.*?\)/g, '')
      .replace(/[^a-z0-9]+/g, ' ')
      .trim();

    if (clean === 'college' || clean === 'college name' || clean === 'college id' || clean === 'college name or id' || clean === 'institution') {
      return 'college';
    }
    if (clean === 'course name' || clean === 'name' || clean === 'course' || clean === 'program name') {
      return 'name';
    }
    if (clean === 'course master id' || clean === 'master id') return 'courseMasterId';
    if (clean === 'category' || clean === 'stream category') return 'category';
    if (clean === 'level' || clean === 'course level') return 'level';
    if (clean === 'degree type' || clean === 'degree') return 'degreeType';
    if (clean === 'stream' || clean === 'discipline') return 'stream';
    if (clean === 'specialization' || clean === 'branch') return 'specialization';
    if (clean === 'duration') return 'duration';
    if (clean === 'duration type' || clean === 'duration unit') return 'durationType';
    if (clean === 'mode' || clean === 'study mode') return 'mode';
    if (clean === 'campus') return 'campus';
    if (clean === 'academic session' || clean === 'session') return 'academicSession';
    if (clean === 'program code' || clean === 'course code' || clean === 'code') return 'programCode';
    if (clean === 'total fees' || clean === 'total annual fees' || clean === 'annual fees' || clean === 'fees' || clean === 'fee') return 'totalFees';
    if (clean === 'semester fees' || clean === 'semester fee') return 'semesterFees';
    if (clean === 'application fee' || clean === 'app fee') return 'applicationFee';
    if (clean === 'seats' || clean === 'seats intake' || clean === 'intake') return 'seats';
    if (clean === 'eligibility' || clean === 'eligibility criteria') return 'eligibility';
    if (clean === 'entrance exam' || clean === 'exam' || clean === 'exams') return 'entranceExam';
    if (clean === 'cutoff info' || clean === 'cutoff') return 'cutoffInfo';
    if (clean === 'admission dates' || clean === 'admission dates window') return 'admissionDates';
    if (clean === 'course description' || clean === 'description') return 'description';
    if (clean === 'syllabus' || clean === 'core subjects syllabus' || clean === 'core subjects') return 'syllabus';
    if (clean === 'career scope' || clean === 'career scope opportunities' || clean === 'career opportunities') return 'careerScope';
    if (clean === 'average salary' || clean === 'avg salary') return 'averageSalary';
    if (clean === 'scholarship info' || clean === 'scholarships') return 'scholarshipInfo';
    if (clean === 'placement stats' || clean === 'placement outcome summary' || clean === 'placements') return 'placementStats';
    if (clean === 'outcome evidence url' || clean === 'evidence url') return 'outcomeEvidenceUrl';
    if (clean === 'eligible levels' || clean === 'eligible education levels') return 'eligibleLevels';
    if (clean === 'eligible streams') return 'eligibleStreams';
    if (clean === 'status') return 'status';
    if (clean === 'featured') return 'featured';

    return clean.replace(/\s+/g, '');
  }

  private parseNumberOrNull(val: any): number | null {
    if (val === undefined || val === null || String(val).trim() === '') return null;
    const cleaned = String(val).replace(/[₹,\s]/g, '');
    const n = Number(cleaned);
    return Number.isFinite(n) ? n : NaN;
  }

  private normalizeCategory(raw: any, courseName: string): CourseCategory {
    const text = String(raw || '')
      .trim()
      .toUpperCase()
      .replace(/[\s-]+/g, '_');
    if (text === 'HOSPITALITY' || text === 'HOTEL_MGMT') {
      return CourseCategory.HOTEL_MANAGEMENT;
    }
    if (text === 'COMPUTER_APPS' || text === 'IT') {
      return CourseCategory.COMPUTER_APPLICATIONS;
    }
    if (VALID_CATEGORIES.has(text)) return text as CourseCategory;
    return inferCourseCategory(courseName);
  }

  private normalizeLevel(raw: any, defaultLevel: CourseLevel): CourseLevel {
    const text = String(raw || '').trim().toUpperCase();
    if (text === 'UNDERGRADUATE') return CourseLevel.UG;
    if (text === 'POSTGRADUATE') return CourseLevel.PG;
    if (text === 'POLYTECHNIC') return CourseLevel.DIPLOMA;
    if (VALID_LEVELS.has(text)) return text as CourseLevel;
    return defaultLevel;
  }

  private normalizeDurationType(raw: any): CourseDurationType {
    const text = String(raw || '').trim().toUpperCase();
    if (text.startsWith('MONTH')) return CourseDurationType.MONTHS;
    if (text.startsWith('SEM')) return CourseDurationType.SEMESTERS;
    if (VALID_DURATION_TYPES.has(text)) return text as CourseDurationType;
    return CourseDurationType.YEARS;
  }

  private normalizeMode(raw: any): CourseMode {
    const text = String(raw || '')
      .trim()
      .toUpperCase()
      .replace(/[\s-]+/g, '_');
    if (VALID_MODES.has(text)) return text as CourseMode;
    return CourseMode.FULL_TIME;
  }

  private normalizeStatus(raw: any): CollegeStatus {
    const text = String(raw || '').trim().toUpperCase();
    if (text === 'DRAFT') return CollegeStatus.DRAFT;
    if (text === 'ARCHIVED') return CollegeStatus.ARCHIVED;
    return CollegeStatus.PUBLISHED;
  }

  private parseRowsFromFile(file: Express.Multer.File): any[] {
    if (!file || !file.buffer) {
      throw new BadRequestException('Spreadsheet file is required.');
    }
    const workbook = XLSX.read(file.buffer, { type: 'buffer' });
    const sheetName = workbook.SheetNames[0];
    if (!sheetName) {
      throw new BadRequestException('Workbook contains no sheets.');
    }
    const sheet = workbook.Sheets[sheetName];
    const rawMatrix = XLSX.utils.sheet_to_json<any[]>(sheet, { header: 1 });
    if (!rawMatrix || rawMatrix.length < 2) {
      throw new BadRequestException(
        'Spreadsheet must include a header row and at least one course row.',
      );
    }

    const headerRow = rawMatrix[0].map((h) => this.normalizeHeaderKey(String(h || '')));
    const rows: any[] = [];
    for (let i = 1; i < rawMatrix.length; i++) {
      const cells = rawMatrix[i];
      if (!cells || cells.every((c) => c === undefined || c === null || String(c).trim() === '')) {
        continue;
      }
      const obj: Record<string, any> = {};
      headerRow.forEach((key, colIdx) => {
        if (key) obj[key] = cells[colIdx];
      });
      rows.push(obj);
    }
    return rows;
  }

  async validateUpload(
    fileOrRows: Express.Multer.File | any[],
  ): Promise<BulkCourseValidationResult> {
    const rawRows = Array.isArray(fileOrRows)
      ? fileOrRows
      : this.parseRowsFromFile(fileOrRows);

    if (!rawRows.length) {
      throw new BadRequestException('No non-empty course rows found in file.');
    }

    const [colleges, existingMasters, existingCourses] = await Promise.all([
      this.prisma.college.findMany({
        where: { status: { not: CollegeStatus.ARCHIVED } },
        select: { id: true, name: true, slug: true },
      }),
      this.prisma.courseMaster.findMany({
        where: { status: { not: CollegeStatus.ARCHIVED } },
        select: {
          id: true,
          name: true,
          slug: true,
          normalizedName: true,
          canonicalKey: true,
          level: true,
          category: true,
          degreeType: true,
          specialization: true,
          aliases: true,
        },
      }),
      this.prisma.course.findMany({
        where: { status: { not: CollegeStatus.ARCHIVED } },
        select: { id: true, collegeId: true, courseMasterId: true, name: true, campus: true },
      }),
    ]);

    const collegeById = new Map(colleges.map((c) => [c.id, c]));
    const collegeBySlug = new Map(colleges.map((c) => [c.slug.toLowerCase(), c]));
    const collegeByName = new Map(
      colleges.map((c) => [c.name.trim().toLowerCase(), c]),
    );

    const masterById = new Map(existingMasters.map((m) => [m.id, m]));
    const masterBySlug = new Map(existingMasters.map((m) => [m.slug.toLowerCase(), m]));

    const previewRows: BulkCoursePreviewRow[] = [];
    const flatErrors: Array<{ row: number; field: string; message: string }> = [];
    const seenMasterKeys = new Set<string>();

    for (let idx = 0; idx < rawRows.length; idx++) {
      const r = rawRows[idx];
      const rowNumber = idx + 2;
      const errors: string[] = [];

      const collegeInput = String(r.college ?? r.collegeId ?? r.collegeName ?? '').trim();
      const courseName = String(r.name ?? r.courseName ?? '').trim();
      const rawDuration = String(r.duration ?? '3').trim();

      if (!collegeInput) {
        errors.push('College Name or ID is required');
        flatErrors.push({ row: rowNumber, field: 'college', message: 'College Name or ID is required' });
      }
      if (!courseName || courseName.length < 2) {
        errors.push('Course Name is required');
        flatErrors.push({ row: rowNumber, field: 'name', message: 'Course Name is required' });
      }

      const resolvedCollege =
        collegeById.get(collegeInput) ||
        collegeBySlug.get(collegeInput.toLowerCase()) ||
        collegeByName.get(collegeInput.toLowerCase());

      if (collegeInput && !resolvedCollege) {
        errors.push(`College "${collegeInput}" not found in directory`);
        flatErrors.push({
          row: rowNumber,
          field: 'college',
          message: `College "${collegeInput}" not found`,
        });
      }

      const explicitMasterIdRaw = String(r.courseMasterId ?? '').trim();
      const explicitMaster = explicitMasterIdRaw
        ? masterById.get(explicitMasterIdRaw) || masterBySlug.get(explicitMasterIdRaw.toLowerCase())
        : undefined;

      const analysis = analyzeCanonicalCourse({
        name: courseName || 'Course',
        category: r.category ? this.normalizeCategory(r.category, courseName) : undefined,
        level: r.level ? this.normalizeLevel(r.level, CourseLevel.UG) : undefined,
        specialization: r.specialization ? String(r.specialization).trim() : undefined,
        degreeType: r.degreeType ? String(r.degreeType).trim() : undefined,
      });

      const dup = findDuplicateCourseCandidates(
        {
          name: courseName || 'Course',
          level: analysis.level,
          category: analysis.category,
          specialization: analysis.specialization,
          degreeType: analysis.degreeType,
        },
        existingMasters,
      );

      const matchedMaster = explicitMaster || dup.exactMatch || null;
      const canonicalMasterName = matchedMaster?.name || analysis.canonicalName;
      seenMasterKeys.add(matchedMaster?.canonicalKey || analysis.canonicalKey);

      const totalFees = this.parseNumberOrNull(r.totalFees);
      const semesterFees = this.parseNumberOrNull(r.semesterFees);
      const applicationFee = this.parseNumberOrNull(r.applicationFee);
      const seatsRaw = this.parseNumberOrNull(r.seats);
      const averageSalary = this.parseNumberOrNull(r.averageSalary);

      if (Number.isNaN(totalFees)) {
        errors.push('Total Fees must be a valid number');
        flatErrors.push({ row: rowNumber, field: 'totalFees', message: 'Invalid number' });
      }
      if (Number.isNaN(semesterFees)) {
        errors.push('Semester Fees must be a valid number');
        flatErrors.push({ row: rowNumber, field: 'semesterFees', message: 'Invalid number' });
      }
      if (Number.isNaN(seatsRaw)) {
        errors.push('Seats must be a valid integer');
        flatErrors.push({ row: rowNumber, field: 'seats', message: 'Invalid number' });
      }
      if (Number.isNaN(averageSalary)) {
        errors.push('Average Salary must be a valid number');
        flatErrors.push({ row: rowNumber, field: 'averageSalary', message: 'Invalid number' });
      }

      const category = r.category
        ? this.normalizeCategory(r.category, courseName)
        : (matchedMaster?.category as CourseCategory) || analysis.category;
      const level = r.level
        ? this.normalizeLevel(r.level, analysis.level)
        : (matchedMaster?.level as CourseLevel) || analysis.level;
      const durationType = this.normalizeDurationType(r.durationType);
      const mode = this.normalizeMode(r.mode);
      const status = this.normalizeStatus(r.status);
      const campus = r.campus ? String(r.campus).trim() : undefined;

      const existingOffering = resolvedCollege
        ? existingCourses.find((c) => {
            if (c.collegeId !== resolvedCollege.id) return false;
            const sameCampus = (c.campus || '').toLowerCase() === (campus || '').toLowerCase();
            if (!sameCampus) return false;
            if (matchedMaster && c.courseMasterId === matchedMaster.id) return true;
            return c.name.trim().toLowerCase() === courseName.toLowerCase();
          })
        : undefined;

      const action: 'CREATE' | 'UPDATE' | 'INVALID' =
        errors.length > 0 ? 'INVALID' : existingOffering ? 'UPDATE' : 'CREATE';

      const csvSplit = (val: any) =>
        String(val || '')
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean);

      const sanitizedData =
        errors.length === 0 && resolvedCollege
          ? {
              rowIndex: rowNumber,
              collegeId: resolvedCollege.id,
              collegeName: resolvedCollege.name,
              courseMasterId: matchedMaster?.id,
              existingCourseId: existingOffering?.id,
              name: courseName,
              degreeType: r.degreeType ? String(r.degreeType).trim() : analysis.degreeType || undefined,
              stream: r.stream ? String(r.stream).trim() : analysis.stream,
              specialization: r.specialization ? String(r.specialization).trim() : analysis.specialization || undefined,
              category,
              level,
              duration: rawDuration || '3',
              durationType,
              mode,
              campus,
              academicSession: r.academicSession ? String(r.academicSession).trim() : undefined,
              programCode: r.programCode ? String(r.programCode).trim() : undefined,
              totalFees,
              semesterFees,
              applicationFee,
              seats: seatsRaw !== null ? Math.round(seatsRaw) : null,
              eligibility: r.eligibility ? String(r.eligibility).trim() : undefined,
              entranceExam: r.entranceExam ? String(r.entranceExam).trim() : undefined,
              cutoffInfo: r.cutoffInfo ? String(r.cutoffInfo).trim() : undefined,
              admissionDates: r.admissionDates ? String(r.admissionDates).trim() : undefined,
              description: r.description ? String(r.description).trim() : undefined,
              syllabus: csvSplit(r.syllabus),
              careerScope: r.careerScope ? String(r.careerScope).trim() : undefined,
              averageSalary,
              scholarshipInfo: r.scholarshipInfo ? String(r.scholarshipInfo).trim() : undefined,
              placementStats: r.placementStats ? String(r.placementStats).trim() : undefined,
              outcomeEvidenceUrl: r.outcomeEvidenceUrl ? String(r.outcomeEvidenceUrl).trim() : undefined,
              eligibleLevels: csvSplit(r.eligibleLevels),
              eligibleStreams: csvSplit(r.eligibleStreams),
              status,
              featured: ['TRUE', 'YES', '1'].includes(String(r.featured || '').trim().toUpperCase()),
            }
          : undefined;

      previewRows.push({
        rowIndex: rowNumber,
        action,
        collegeInput,
        collegeId: resolvedCollege?.id,
        collegeName: resolvedCollege?.name,
        courseName,
        canonicalMasterName,
        existingMasterId: matchedMaster?.id,
        isNewMaster: !matchedMaster,
        category,
        level,
        duration: rawDuration || '3',
        durationType,
        mode,
        totalFees: Number.isNaN(totalFees) ? null : totalFees,
        seats: Number.isNaN(seatsRaw) ? null : seatsRaw,
        status,
        errors,
        sanitizedData,
      });
    }

    return {
      totalRows: previewRows.length,
      validRows: previewRows.filter((p) => p.action !== 'INVALID').length,
      invalidRows: previewRows.filter((p) => p.action === 'INVALID').length,
      rowsToCreate: previewRows.filter((p) => p.action === 'CREATE').length,
      rowsToUpdate: previewRows.filter((p) => p.action === 'UPDATE').length,
      uniqueMastersCount: seenMasterKeys.size,
      errors: flatErrors,
      previewRows,
    };
  }

  async executeImport(
    rows: any[],
    updateStrategy: 'UPDATE_EXISTING' | 'SKIP_EXISTING' = 'UPDATE_EXISTING',
    adminId: string,
  ): Promise<BulkCourseImportResult> {
    if (!Array.isArray(rows) || rows.length === 0) {
      throw new BadRequestException('No rows provided for import.');
    }

    const items: BulkCourseImportResult['items'] = [];
    const linkedMasters = new Set<string>();
    let successfullyCreated = 0;
    let successfullyUpdated = 0;
    let skipped = 0;
    let failed = 0;

    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      const rowNumber = row.rowIndex || i + 2;

      try {
        const result = await this.prisma.$transaction(async (tx) => {
          const master = await this.courseMasterService.findOrCreateCanonicalMasterTx(
            tx,
            {
              name: row.name,
              courseMasterId: row.courseMasterId,
              category: row.category,
              level: row.level,
              duration: row.duration,
              durationType: row.durationType,
              mode: row.mode,
              specialization: row.specialization,
              degreeType: row.degreeType,
              description: row.description,
              eligibility: row.eligibility,
              entranceExam: row.entranceExam,
              syllabus: row.syllabus || [],
              eligibleLevels: row.eligibleLevels || [],
              eligibleStreams: row.eligibleStreams || [],
              careerScope: row.careerScope,
              publishMaster: (row.status || CollegeStatus.PUBLISHED) === CollegeStatus.PUBLISHED,
              allowNewMasterCreation: true,
            },
          );

          const existing = row.existingCourseId
            ? await tx.course.findUnique({ where: { id: row.existingCourseId } })
            : await tx.course.findFirst({
                where: {
                  collegeId: row.collegeId,
                  status: { not: CollegeStatus.ARCHIVED },
                  OR: [
                    { courseMasterId: master.id },
                    { name: { equals: row.name, mode: 'insensitive' } },
                  ],
                },
              });

          if (existing) {
            if (updateStrategy === 'SKIP_EXISTING') {
              return { status: 'SKIPPED' as const, courseId: existing.id, master };
            }
            const updated = await tx.course.update({
              where: { id: existing.id },
              data: {
                courseMasterId: master.id,
                name: row.name,
                category: row.category,
                level: row.level,
                duration: row.duration,
                durationType: row.durationType,
                mode: row.mode,
                campus: row.campus ?? existing.campus,
                academicSession: row.academicSession ?? existing.academicSession,
                programCode: row.programCode ?? existing.programCode,
                totalFees: row.totalFees ?? existing.totalFees,
                semesterFees: row.semesterFees ?? existing.semesterFees,
                applicationFee: row.applicationFee ?? existing.applicationFee,
                seats: row.seats ?? existing.seats,
                eligibility: row.eligibility ?? existing.eligibility,
                entranceExam: row.entranceExam ?? existing.entranceExam,
                cutoffInfo: row.cutoffInfo ?? existing.cutoffInfo,
                description: row.description ?? existing.description,
                syllabus: row.syllabus?.length ? row.syllabus : existing.syllabus,
                careerScope: row.careerScope ?? existing.careerScope,
                averageSalary: row.averageSalary ?? existing.averageSalary,
                scholarshipInfo: row.scholarshipInfo ?? existing.scholarshipInfo,
                outcomeEvidenceUrl: row.outcomeEvidenceUrl ?? existing.outcomeEvidenceUrl,
                specialization: row.specialization ?? existing.specialization,
                eligibleLevels: row.eligibleLevels?.length ? row.eligibleLevels : existing.eligibleLevels,
                eligibleStreams: row.eligibleStreams?.length ? row.eligibleStreams : existing.eligibleStreams,
                featured: row.featured ?? existing.featured,
                status: row.status ?? existing.status,
              },
            });
            return { status: 'UPDATED' as const, courseId: updated.id, master };
          }

          let slug = `${buildCourseSlug(row.name)}-${String(row.collegeId).slice(-6)}`;
          let counter = 1;
          while (await tx.course.findUnique({ where: { slug } })) {
            slug = `${buildCourseSlug(row.name)}-${String(row.collegeId).slice(-6)}-${counter++}`;
          }

          const created = await tx.course.create({
            data: {
              collegeId: row.collegeId,
              courseMasterId: master.id,
              name: row.name,
              slug,
              category: row.category,
              level: row.level,
              duration: row.duration,
              durationType: row.durationType,
              mode: row.mode,
              campus: row.campus,
              academicSession: row.academicSession,
              programCode: row.programCode,
              totalFees: row.totalFees,
              semesterFees: row.semesterFees,
              applicationFee: row.applicationFee,
              seats: row.seats,
              eligibility: row.eligibility,
              entranceExam: row.entranceExam,
              cutoffInfo: row.cutoffInfo,
              admissionDates: row.admissionDates ? { window: row.admissionDates } : undefined,
              description: row.description,
              syllabus: row.syllabus || [],
              careerScope: row.careerScope,
              averageSalary: row.averageSalary,
              scholarshipInfo: row.scholarshipInfo,
              placementStats: row.placementStats ? { summary: row.placementStats } : undefined,
              outcomeEvidenceUrl: row.outcomeEvidenceUrl,
              specialization: row.specialization,
              eligibleLevels: row.eligibleLevels || [],
              eligibleStreams: row.eligibleStreams || [],
              featured: Boolean(row.featured),
              status: row.status || CollegeStatus.PUBLISHED,
            },
          });

          return { status: 'CREATED' as const, courseId: created.id, master };
        });

        linkedMasters.add(result.master.id);
        if (result.status === 'CREATED') successfullyCreated++;
        else if (result.status === 'UPDATED') successfullyUpdated++;
        else skipped++;

        items.push({
          row: rowNumber,
          collegeName: row.collegeName || row.collegeId,
          courseName: row.name,
          canonicalCourseName: result.master.name,
          status: result.status,
          courseId: result.courseId,
          courseMasterId: result.master.id,
          message:
            result.status === 'CREATED'
              ? `Linked offering under canonical "${result.master.name}"`
              : result.status === 'UPDATED'
                ? `Updated offering under canonical "${result.master.name}"`
                : 'Skipped existing offering',
        });
      } catch (err: any) {
        failed++;
        items.push({
          row: rowNumber,
          collegeName: row.collegeName || row.collegeId || 'Unknown',
          courseName: row.name || 'Unknown',
          canonicalCourseName: row.name || 'Unknown',
          status: 'FAILED',
          message: err?.message || 'Import error',
        });
      }
    }

    await this.auditService.logAction({
      userId: adminId,
      action: 'BULK_IMPORT_COURSES',
      entity: 'Course',
      entityId: 'bulk',
      newValue: {
        totalProcessed: rows.length,
        successfullyCreated,
        successfullyUpdated,
        skipped,
        failed,
        uniqueMastersLinked: linkedMasters.size,
      },
    });

    const csvHeader = ['Row', 'College', 'Course', 'Canonical Master', 'Status', 'Message'];
    const csvLines = [
      csvHeader.join(','),
      ...items.map((it) =>
        [
          it.row,
          `"${(it.collegeName || '').replace(/"/g, '""')}"`,
          `"${(it.courseName || '').replace(/"/g, '""')}"`,
          `"${(it.canonicalCourseName || '').replace(/"/g, '""')}"`,
          it.status,
          `"${(it.message || '').replace(/"/g, '""')}"`,
        ].join(','),
      ),
    ];

    return {
      totalProcessed: rows.length,
      successfullyCreated,
      successfullyUpdated,
      skipped,
      failed,
      uniqueMastersLinked: linkedMasters.size,
      items,
      reportCsv: csvLines.join('\n'),
    };
  }
}
