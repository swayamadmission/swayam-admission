import { Injectable, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { CourseMasterService } from './course-master.service';
import {
  analyzeCanonicalCourse,
  buildCourseSlug,
  findDuplicateCourseCandidates,
  inferCourseCategory,
  normalizeStudentCreditCardStates,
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
  action: 'CREATE' | 'UPDATE' | 'DUPLICATE' | 'INVALID';
  duplicateOfRow?: number;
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
  duplicateRows: number;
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
  { key: 'status', label: 'Status (PUBLISHED/DRAFT/ARCHIVED)', example: 'PUBLISHED' },
  { key: 'featured', label: 'Featured (TRUE/FALSE)', example: 'FALSE' },
  {
    key: 'programmeType',
    label: 'Programme Type (Regular / Hons. / Integrated / Global Immersion)',
    example: 'Regular',
  },
  { key: 'brochureUrl', label: 'Brochure PDF URL', example: '' },
  { key: 'introVideoUrl', label: 'Intro Video URL', example: '' },
  {
    key: 'accreditations',
    label: 'Accreditations (Comma Separated)',
    example: 'NMC, UGC',
  },
  {
    key: 'highlights',
    label: 'Salient Highlights (Title: Description | ...)',
    example: 'Clinical Exposure: 1200+ bed teaching hospital rotations | Simulation Labs: Modern anatomy & skill labs',
  },
  {
    key: 'electivesOffered',
    label: 'Electives / Open Minors (Comma Separated)',
    example: 'Public Health, Medical Informatics, Clinical Research',
  },
  {
    key: 'studyAbroadOptions',
    label: 'Study Abroad / International Transfer Options',
    example: 'Global clinical observerships & exchange pathways',
  },
  {
    key: 'peos',
    label: 'Programme Educational Objectives - PEOs (| Separated)',
    example: 'Deliver ethical patient care | Excel in postgraduate medical research',
  },
  {
    key: 'programOutcomes',
    label: 'Programme Outcomes - POs (Title: Description | ...)',
    example: 'Clinical Diagnosis: Perform structured patient history and physical examinations | Medical Ethics: Follow ICMR/NMC ethical protocols',
  },
  {
    key: 'programSpecificOutcomes',
    label: 'Programme Specific Outcomes - PSOs (Title: Description | ...)',
    example: 'Community Health: Manage primary & emergency healthcare cases effectively',
  },
  {
    key: 'primaryCareerProspects',
    label: 'Primary Career Prospects (Core Industry Roles)',
    example: 'Junior Resident, Medical Officer, General Physician, Hospital Duty Doctor',
  },
  {
    key: 'secondaryCareerProspects',
    label: 'Secondary Career Prospects (Higher Studies / Research)',
    example: 'MD / MS Postgraduate Specialization, DNB, ICMR / Clinical Research',
  },
  {
    key: 'tertiaryCareerProspects',
    label: 'Tertiary Career Prospects (Entrepreneurship / Consultancy)',
    example: 'Independent Clinic Practice, Telemedicine & Healthcare Diagnostics Startups',
  },
  {
    key: 'industries',
    label: 'Hiring Industries & Sectors (Comma Separated)',
    example: 'Healthcare, Multi-Specialty Hospitals, Government Health Services, Pharma R&D',
  },
  {
    key: 'governmentOpportunities',
    label: 'Government Opportunities (Comma Separated)',
    example: 'UPSC CMS, State Medical Officer, Armed Forces Medical Services (AFMS), AIIMS Residency',
  },
  {
    key: 'privateOpportunities',
    label: 'Private Opportunities (Comma Separated)',
    example: 'Apollo Hospitals, Fortis, Max Healthcare, Medanta',
  },
  {
    key: 'entrepreneurshipOptions',
    label: 'Entrepreneurship Options (Comma Separated)',
    example: 'Private Polyclinic, Diagnostic Lab Venture, HealthTech Consulting',
  },
  {
    key: 'higherEducationPaths',
    label: 'Higher Education Pathways (Comma Separated)',
    example: 'MD / MS via NEET-PG, DNB, MPH, USMLE / PLAB',
  },
  {
    key: 'technicalSkills',
    label: 'Technical Skills (Comma Separated)',
    example: 'Clinical Diagnostics, ECG Interpretation, Emergency Trauma Care, Pharmacology',
  },
  {
    key: 'professionalSkills',
    label: 'Professional Skills (Comma Separated)',
    example: 'Patient Communication, Medical Ethics, Crisis Triage, Team Leadership',
  },
  {
    key: 'certifications',
    label: 'Certifications (Comma Separated)',
    example: 'BLS / ACLS Certification, Basic Clinical Research Training',
  },
  { key: 'highestPackage', label: 'Highest Reported Package (e.g. 64 LPA)', example: '18 LPA' },
  {
    key: 'averageTop10Package',
    label: 'Top 10% Average Package (e.g. 14.9 LPA)',
    example: '12.5 LPA',
  },
  { key: 'totalRecruiters', label: 'Total Recruiters / Hospitals (e.g. 500+)', example: '120+' },
  {
    key: 'researchPublications',
    label: 'Research / Patents & Achievements Summary',
    example: 'Annual ICMR STS Undergraduate Research Grants & Peer-Reviewed Clinical Case Publications',
  },
  {
    key: 'scholarshipSlabs',
    label: 'Scholarship Slabs (Category | Cutoff | Waiver ; ...)',
    example: 'State Merit Slab | Top 5% NEET State Rank | 50% Tuition Support ; Reserved Category Aid | State Post-Matric Norms | 100% Tuition Reimbursement',
  },
  { key: 'registrationFeeNote', label: 'Registration / Uniform Fee Note', example: 'One-time admission & kit fee as per state counselling' },
  { key: 'examFeeNote', label: 'Examination Fee Note', example: 'University exam fee payable per professional year' },
  { key: 'hostelCostNote', label: 'Hostel & Mess Cost Note', example: 'AC/Non-AC hostel + mess ₹45,000 - ₹95,000/year' },
  { key: 'educationLoanInfo', label: 'Education Loan Info', example: 'Eligible under PM-Vidyalaxmi & SBI Scholar Education Loan' },
  {
    key: 'studentCreditCardAvailable',
    label: 'Student Credit Card Available (TRUE/FALSE)',
    example: 'TRUE',
  },
  {
    key: 'biharStudentCreditCard',
    label: 'Bihar Student Credit Card Yojana (TRUE/FALSE)',
    example: 'TRUE',
  },
  {
    key: 'studentCreditCardStates',
    label: 'Student Credit Card States (Comma Separated)',
    example: 'Bihar, West Bengal, Jharkhand',
  },
  {
    key: 'studentCreditCardNote',
    label: 'Student Credit Card Note',
    example: 'Eligible under Bihar Student Credit Card Yojana (up to ₹4 Lakhs @ 4% simple interest)',
  },
  {
    key: 'importantDates',
    label: 'Important Dates (Label: Date | ...)',
    example: 'NEET-UG Counselling Registration: June 2026 | Academic Session Begins: August 2026',
  },
  {
    key: 'admissionStages',
    label: 'How to Apply Stages (Title: Description | ...)',
    example: 'Qualify NEET-UG: Appear & secure qualifying percentile | Central/State Counselling: Lock college choices & verify documents',
  },
  {
    key: 'faqs',
    label: 'FAQs (Question :: Answer | ...)',
    example: 'Is 1 year internship mandatory? :: Yes, NMC mandates a 12-month Compulsory Rotating Medical Internship.',
  },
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
  programmeType: 'Standard Regular / Hons.',
  brochureUrl: '',
  introVideoUrl: '',
  accreditations: 'NAAC A++, NBA, AICTE, UGC',
  highlights:
    'Contemporary Curriculum: Updated yearly with AI, Cloud & Systems tracks | Capstone Projects: Mandatory industry-mentored final year project',
  electivesOffered: 'Generative AI, Cloud Architecture, Cyber Security, Blockchain, FinTech',
  studyAbroadOptions: '2+2 International Credit Transfer & Semester Exchange with Partner Universities',
  peos:
    'Architect scalable software & AI systems | Lead engineering teams globally with ethical rigor',
  programOutcomes:
    'Engineering Knowledge: Apply algorithms, discrete math, and CS fundamentals | Problem Analysis: Design fault-tolerant distributed software',
  programSpecificOutcomes:
    'Full-Stack & AI Delivery: Build production cloud-native and ML-powered applications',
  primaryCareerProspects:
    'Software Development Engineer, Data Scientist, Cloud Architect, Full-Stack Developer, DevOps Engineer',
  secondaryCareerProspects:
    'M.Tech / MS in Computer Science, MBA Tech Management, PhD in Machine Learning',
  tertiaryCareerProspects:
    'SaaS Startup Founder, Open-Source Maintainer, Independent Security Consultant',
  industries: 'Information Technology, SaaS & Cloud, FinTech, E-Commerce, AI Research Labs',
  governmentOpportunities: 'ISRO Scientist, DRDO, NIC, PSU IT Officer (GATE)',
  privateOpportunities: 'Microsoft, Google, Amazon, Palo Alto Networks, TCS Digital, Infosys',
  entrepreneurshipOptions: 'Tech Incubator SaaS Startup, AI Product Studio',
  higherEducationPaths: 'M.Tech (GATE), MS Abroad (GRE), MBA (CAT)',
  technicalSkills: 'Python, C++, Java, TypeScript, React, Kubernetes, AWS, SQL, PyTorch',
  professionalSkills: 'System Design, Agile Collaboration, Technical Communication',
  certifications: 'AWS Solutions Architect, Google Cloud Associate, Oracle Java',
  highestPackage: '64 LPA',
  averageTop10Package: '14.97 LPA',
  totalRecruiters: '2225+',
  researchPublications: '4500+ Publications & 1200+ Patents Filed in CSE & AI Domains',
  scholarshipSlabs:
    'Category I Merit | >= 95% 12th / Top Entrance Rank | 40% Tuition Fee Waiver ; Category II Merit | 85%-94.9% 12th | 25% Tuition Fee Waiver',
  registrationFeeNote: '₹1,500 Counseling / Uniform Fee Extra',
  examFeeNote: '₹4,500 Per Semester Examination Fee',
  hostelCostNote: 'Hostel + Mess ₹1,10,000 - ₹1,65,000/year',
  educationLoanInfo: '100% Education Loan Assistance via Nationalized & Private Partner Banks',
  studentCreditCardAvailable: 'TRUE',
  biharStudentCreditCard: 'TRUE',
  studentCreditCardStates: 'Bihar, West Bengal, Odisha',
  studentCreditCardNote: 'Covered under Bihar Student Credit Card Yojana (DRCC) & State Loan Schemes',
  importantDates:
    'Application Last Date: 30 April 2026 | Entrance / Merit List: May 2026 | Classes Start: August 2026',
  admissionStages:
    'Signup & Profile: Complete online admission form | Entrance / Merit Evaluation: Appear in JEE Main / University Test | Seat Allotment: Upload documents & lock seat',
  faqs:
    'Are Coding Bootcamps & Placements Included? :: Yes, dedicated placement readiness and competitive coding labs run from Semester 3.',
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

  async generateTemplate(
    format: 'xlsx' | 'csv' = 'xlsx',
    collegeId?: string,
  ): Promise<{
    buffer: Buffer;
    filename: string;
    mimeType: string;
  }> {
    let targetCollege: { id: string; name: string; slug: string } | null = null;
    if (collegeId && collegeId.trim()) {
      targetCollege = await this.prisma.college.findFirst({
        where: { id: collegeId.trim(), status: { not: CollegeStatus.ARCHIVED } },
        select: { id: true, name: true, slug: true },
      });
    }

    const headers = COURSE_TEMPLATE_COLUMNS.map((c) => c.label);
    const example1 = COURSE_TEMPLATE_COLUMNS.map((c) =>
      c.key === 'college' && targetCollege ? targetCollege.name : c.example,
    );
    const example2 = COURSE_TEMPLATE_COLUMNS.map((c) =>
      c.key === 'college' && targetCollege
        ? targetCollege.name
        : (COURSE_EXAMPLE_ROW_2[c.key] ?? ''),
    );

    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.aoa_to_sheet([headers, example1, example2]);
    ws['!cols'] = COURSE_TEMPLATE_COLUMNS.map((c) => ({
      wch: Math.max(c.label.length + 4, 22),
    }));
    XLSX.utils.book_append_sheet(wb, ws, 'Courses Import');

    const safeCollegeSlug = targetCollege
      ? `_${targetCollege.slug.replace(/[^a-z0-9-_]/gi, '_')}`
      : '';

    if (format === 'csv') {
      const csvStr = XLSX.utils.sheet_to_csv(ws);
      return {
        buffer: Buffer.from(csvStr, 'utf-8'),
        filename: `swayam${safeCollegeSlug}_courses_bulk_template.csv`,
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
      ...(targetCollege
        ? [
            ['Target College', `${targetCollege.name} (ID: ${targetCollege.id})`],
            [
              'College Scope Note',
              'College-specific fees, highlights, placements, scholarships & FAQs save ONLY on this college course. Common CourseMaster stays clean and duplicate-free.',
            ],
          ]
        : []),
      ['Category', Object.values(CourseCategory).join(', ')],
      ['Streams Supported', 'DENTAL, MEDICAL, ENGINEERING, MANAGEMENT, VETERINARY, AYURVEDA, UNANI, HOMEOPATHY (or Homeopath), PHARMACY, PARAMEDICAL, AGRICULTURE, NURSING, LAW, SCIENCE (or Sciences), COMPUTER_APPLICATIONS, HOTEL_MANAGEMENT, EDUCATION, COMMERCE, ARTS, DESIGN, OTHER'],
      ['Student Credit Card', 'Set Student Credit Card Available = TRUE and list eligible states in Student Credit Card States (e.g. "Bihar, West Bengal"). Set Bihar Student Credit Card Yojana = TRUE for automatic Bihar BSCCY tagging.'],
      ['Level', Object.values(CourseLevel).join(', ')],
      ['Duration Type', Object.values(CourseDurationType).join(', ')],
      ['Mode', Object.values(CourseMode).join(', ')],
      ['Status', 'PUBLISHED, DRAFT, ARCHIVED'],
      ['Note', 'Same Course Name across multiple colleges automatically links to ONE Canonical CourseMaster (zero duplicate courses per college or on website).'],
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
      filename: `swayam${safeCollegeSlug}_courses_bulk_template.xlsx`,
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
    if (clean === 'programme type' || clean === 'program type') return 'programmeType';
    if (clean === 'brochure pdf url' || clean === 'brochure url' || clean === 'brochure') return 'brochureUrl';
    if (clean === 'intro video url' || clean === 'video url' || clean === 'video') return 'introVideoUrl';
    if (clean === 'accreditations' || clean === 'accreditation') return 'accreditations';
    if (clean === 'salient highlights' || clean === 'highlights' || clean === 'programme highlights') return 'highlights';
    if (clean === 'electives open minors' || clean === 'electives' || clean === 'electives offered') return 'electivesOffered';
    if (clean === 'study abroad international transfer options' || clean === 'study abroad options' || clean === 'study abroad') return 'studyAbroadOptions';
    if (clean === 'programme educational objectives peos' || clean === 'peos' || clean === 'peo') return 'peos';
    if (clean === 'programme outcomes pos' || clean === 'program outcomes' || clean === 'pos') return 'programOutcomes';
    if (clean === 'programme specific outcomes psos' || clean === 'program specific outcomes' || clean === 'psos') return 'programSpecificOutcomes';
    if (clean === 'primary career prospects') return 'primaryCareerProspects';
    if (clean === 'secondary career prospects') return 'secondaryCareerProspects';
    if (clean === 'tertiary career prospects') return 'tertiaryCareerProspects';
    if (clean === 'hiring industries sectors' || clean === 'industries' || clean === 'sectors') return 'industries';
    if (clean === 'government opportunities' || clean === 'govt opportunities') return 'governmentOpportunities';
    if (clean === 'private opportunities') return 'privateOpportunities';
    if (clean === 'entrepreneurship options' || clean === 'entrepreneurship') return 'entrepreneurshipOptions';
    if (clean === 'higher education pathways' || clean === 'higher education') return 'higherEducationPaths';
    if (clean === 'technical skills') return 'technicalSkills';
    if (clean === 'professional skills') return 'professionalSkills';
    if (clean === 'certifications') return 'certifications';
    if (clean === 'highest reported package' || clean === 'highest package') return 'highestPackage';
    if (clean === 'top 10 average package' || clean === 'average top 10 package' || clean === 'top 10 package') return 'averageTop10Package';
    if (clean === 'total recruiters hospitals' || clean === 'total recruiters') return 'totalRecruiters';
    if (clean === 'research patents achievements summary' || clean === 'research highlights') return 'researchPublications';
    if (clean === 'scholarship slabs') return 'scholarshipSlabs';
    if (clean === 'registration uniform fee note' || clean === 'registration fee note') return 'registrationFeeNote';
    if (clean === 'examination fee note' || clean === 'exam fee note') return 'examFeeNote';
    if (clean === 'hostel mess cost note' || clean === 'hostel cost note') return 'hostelCostNote';
    if (clean === 'education loan info' || clean === 'loan info') return 'educationLoanInfo';
    if (clean === 'bihar student credit card yojana' || clean === 'bihar student credit card' || clean === 'bihar credit card' || clean === 'bsccy') {
      return 'biharStudentCreditCard';
    }
    if (clean === 'student credit card states' || clean === 'credit card states' || clean === 'student credit card state' || clean === 'credit card state') {
      return 'studentCreditCardStates';
    }
    if (clean === 'student credit card note' || clean === 'credit card note') {
      return 'studentCreditCardNote';
    }
    if (clean === 'student credit card available' || clean === 'student credit card' || clean === 'credit card available' || clean === 'credit card') {
      return 'studentCreditCardAvailable';
    }
    if (clean === 'important dates') return 'importantDates';
    if (clean === 'how to apply stages' || clean === 'admission stages') return 'admissionStages';
    if (clean === 'faqs' || clean === 'faq') return 'faqs';

    return clean.replace(/\s+/g, '');
  }

  private parseStructuredItems(
    raw: any,
    mode: 'titleDesc' | 'labelDate' | 'faq' | 'peo',
  ): any[] {
    if (raw === undefined || raw === null) return [];
    if (Array.isArray(raw)) return raw;
    const str = String(raw).trim();
    if (!str) return [];
    if (str.startsWith('[')) {
      try {
        const parsed = JSON.parse(str);
        if (Array.isArray(parsed)) return parsed;
      } catch {
        // Fallback to delimited text
      }
    }
    const entries = str
      .split(/\s*\|\s*|\r?\n/)
      .map((s) => s.trim())
      .filter(Boolean);

    if (mode === 'faq') {
      return entries.map((e) => {
        const [q, ...rest] = e.split('::');
        return {
          question: (q || '').trim(),
          answer: rest.join('::').trim() || 'Details available with admissions counseling team.',
        };
      });
    }
    if (mode === 'peo') {
      return entries.map((e, i) => {
        const colonIdx = e.indexOf(':');
        if (colonIdx > 0 && colonIdx < 48) {
          return {
            code: `PEO-${i + 1}`,
            title: e.slice(0, colonIdx).trim(),
            description: e.slice(colonIdx + 1).trim(),
          };
        }
        return { code: `PEO-${i + 1}`, description: e };
      });
    }
    if (mode === 'labelDate') {
      return entries.map((e) => {
        const colonIdx = e.indexOf(':');
        if (colonIdx > 0) {
          return {
            label: e.slice(0, colonIdx).trim(),
            date: e.slice(colonIdx + 1).trim(),
          };
        }
        return { label: e, date: 'TBA' };
      });
    }
    return entries.map((e) => {
      const colonIdx = e.indexOf(':');
      if (colonIdx > 0 && colonIdx < 60) {
        return {
          title: e.slice(0, colonIdx).trim(),
          description: e.slice(colonIdx + 1).trim(),
        };
      }
      return { title: e, description: '' };
    });
  }

  private parseScholarshipSlabs(raw: any): any[] {
    if (raw === undefined || raw === null) return [];
    if (Array.isArray(raw)) return raw;
    const str = String(raw).trim();
    if (!str) return [];
    if (str.startsWith('[')) {
      try {
        const parsed = JSON.parse(str);
        if (Array.isArray(parsed)) return parsed;
      } catch {
        // Fallback to semicolon delimited format
      }
    }
    return str
      .split(/\s*;\s*|\r?\n/)
      .map((item) => item.trim())
      .filter(Boolean)
      .map((item) => {
        const parts = item.split('|').map((p) => p.trim());
        return {
          category: parts[0] || 'Merit Slab',
          cutoffOrCriteria: parts[1] || 'As per institutional norms',
          waiverText: parts[2] || 'Eligible Tuition Support',
          netFeeNote: parts[3] || '',
        };
      });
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
    if (text === 'SCIENCES') {
      return CourseCategory.SCIENCE;
    }
    if (text === 'HOMEOPATH' || text === 'HOMOEOPATHY' || text === 'HOMOEOPATH') {
      return CourseCategory.HOMEOPATHY;
    }
    if (text === 'MEDICAL_AND_ALLIED') {
      return CourseCategory.MEDICAL;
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
    targetCollegeId?: string,
  ): Promise<BulkCourseValidationResult> {
    const rawRows = Array.isArray(fileOrRows)
      ? fileOrRows
      : this.parseRowsFromFile(fileOrRows);

    if (!rawRows.length) {
      throw new BadRequestException('No non-empty course rows found in file.');
    }

    const scopedCollegeId = targetCollegeId?.trim() || undefined;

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
        where: {
          status: { not: CollegeStatus.ARCHIVED },
          ...(scopedCollegeId ? { collegeId: scopedCollegeId } : {}),
        },
        select: { id: true, collegeId: true, courseMasterId: true, name: true, campus: true },
      }),
    ]);

    const collegeById = new Map(colleges.map((c) => [c.id, c]));
    const collegeBySlug = new Map(colleges.map((c) => [c.slug.toLowerCase(), c]));
    const collegeByName = new Map(
      colleges.map((c) => [c.name.trim().toLowerCase(), c]),
    );

    const lockedCollege = scopedCollegeId ? collegeById.get(scopedCollegeId) : undefined;
    if (scopedCollegeId && !lockedCollege) {
      throw new BadRequestException(`Target college "${scopedCollegeId}" not found or is archived.`);
    }

    const masterById = new Map(existingMasters.map((m) => [m.id, m]));
    const masterBySlug = new Map(existingMasters.map((m) => [m.slug.toLowerCase(), m]));

    const previewRows: BulkCoursePreviewRow[] = [];
    const flatErrors: Array<{ row: number; field: string; message: string }> = [];
    const seenMasterKeys = new Set<string>();
    const seenCourseInFile = new Map<string, number>();

    for (let idx = 0; idx < rawRows.length; idx++) {
      const r = rawRows[idx];
      const rowNumber = idx + 2;
      const errors: string[] = [];

      const rawCollegeInput = String(r.college ?? r.collegeId ?? r.collegeName ?? '').trim();
      const collegeInput = rawCollegeInput || (lockedCollege ? lockedCollege.name : '');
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

      const matchedFromInput =
        collegeById.get(collegeInput) ||
        collegeBySlug.get(collegeInput.toLowerCase()) ||
        collegeByName.get(collegeInput.toLowerCase());

      let resolvedCollege = matchedFromInput;
      if (lockedCollege) {
        if (rawCollegeInput && matchedFromInput && matchedFromInput.id !== lockedCollege.id) {
          errors.push(`Row targets "${matchedFromInput.name}", but this upload is scoped to "${lockedCollege.name}"`);
          flatErrors.push({
            row: rowNumber,
            field: 'college',
            message: `College mismatch (expected ${lockedCollege.name})`,
          });
          resolvedCollege = undefined;
        } else if (rawCollegeInput && !matchedFromInput) {
          errors.push(`College "${rawCollegeInput}" does not match "${lockedCollege.name}"`);
          flatErrors.push({
            row: rowNumber,
            field: 'college',
            message: `College mismatch (expected ${lockedCollege.name})`,
          });
          resolvedCollege = undefined;
        } else {
          resolvedCollege = lockedCollege;
        }
      } else if (collegeInput && !resolvedCollege) {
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
      const canonicalDedupKey = matchedMaster?.id || analysis.canonicalKey;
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
            const existingCampus = (c.campus || '').trim().toLowerCase();
            const incomingCampus = (campus || '').trim().toLowerCase();
            const campusCompatible =
              existingCampus === incomingCampus || !existingCampus || !incomingCampus;
            if (!campusCompatible) return false;
            if (matchedMaster && c.courseMasterId === matchedMaster.id) return true;
            if (c.name.trim().toLowerCase() === courseName.toLowerCase()) return true;
            return (
              analyzeCanonicalCourse({ name: c.name }).canonicalKey === analysis.canonicalKey
            );
          })
        : undefined;

      const fileDedupKey = resolvedCollege
        ? `${resolvedCollege.id}::${canonicalDedupKey}::${(campus || '').toLowerCase()}`
        : undefined;
      const firstRowInFile = fileDedupKey ? seenCourseInFile.get(fileDedupKey) : undefined;
      const isDuplicateInFile = Boolean(
        errors.length === 0 && fileDedupKey && firstRowInFile !== undefined,
      );
      if (errors.length === 0 && fileDedupKey && firstRowInFile === undefined) {
        seenCourseInFile.set(fileDedupKey, rowNumber);
      }
      if (isDuplicateInFile) {
        errors.push(
          `Duplicate course in file (first listed at Row ${firstRowInFile}). Only listed once.`,
        );
      }

      const action: 'CREATE' | 'UPDATE' | 'DUPLICATE' | 'INVALID' = isDuplicateInFile
        ? 'DUPLICATE'
        : errors.length > 0
          ? 'INVALID'
          : existingOffering
            ? 'UPDATE'
            : 'CREATE';

      const csvSplit = (val: any) =>
        String(val || '')
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean);

      const sanitizedData =
        errors.length === 0 && !isDuplicateInFile && resolvedCollege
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
              programmeType: r.programmeType ? String(r.programmeType).trim() : undefined,
              brochureUrl: r.brochureUrl ? String(r.brochureUrl).trim() : undefined,
              introVideoUrl: r.introVideoUrl ? String(r.introVideoUrl).trim() : undefined,
              accreditations: csvSplit(r.accreditations),
              highlights: this.parseStructuredItems(r.highlights, 'titleDesc'),
              electivesOffered: csvSplit(r.electivesOffered),
              studyAbroadOptions: r.studyAbroadOptions ? String(r.studyAbroadOptions).trim() : undefined,
              peos: this.parseStructuredItems(r.peos, 'peo'),
              programOutcomes: this.parseStructuredItems(r.programOutcomes, 'titleDesc'),
              programSpecificOutcomes: this.parseStructuredItems(r.programSpecificOutcomes, 'titleDesc'),
              careerProspects:
                r.primaryCareerProspects || r.secondaryCareerProspects || r.tertiaryCareerProspects
                  ? {
                      primary: r.primaryCareerProspects ? String(r.primaryCareerProspects).trim() : undefined,
                      secondary: r.secondaryCareerProspects ? String(r.secondaryCareerProspects).trim() : undefined,
                      tertiary: r.tertiaryCareerProspects ? String(r.tertiaryCareerProspects).trim() : undefined,
                    }
                  : undefined,
              industries: csvSplit(r.industries),
              governmentOpportunities: csvSplit(r.governmentOpportunities),
              privateOpportunities: csvSplit(r.privateOpportunities),
              entrepreneurshipOptions: csvSplit(r.entrepreneurshipOptions),
              higherEducationPaths: csvSplit(r.higherEducationPaths),
              technicalSkills: csvSplit(r.technicalSkills),
              professionalSkills: csvSplit(r.professionalSkills),
              certifications: csvSplit(r.certifications),
              placementHighlights:
                r.highestPackage || r.averageTop10Package || r.totalRecruiters
                  ? {
                      highestPackage: r.highestPackage ? String(r.highestPackage).trim() : undefined,
                      averageTop10Package: r.averageTop10Package ? String(r.averageTop10Package).trim() : undefined,
                      totalRecruiters: r.totalRecruiters ? String(r.totalRecruiters).trim() : undefined,
                    }
                  : undefined,
              researchHighlights: r.researchPublications
                ? { publications: String(r.researchPublications).trim() }
                : undefined,
              scholarshipSlabs: this.parseScholarshipSlabs(r.scholarshipSlabs),
              registrationFeeNote: r.registrationFeeNote ? String(r.registrationFeeNote).trim() : undefined,
              examFeeNote: r.examFeeNote ? String(r.examFeeNote).trim() : undefined,
              hostelCostNote: r.hostelCostNote ? String(r.hostelCostNote).trim() : undefined,
              educationLoanInfo: r.educationLoanInfo ? String(r.educationLoanInfo).trim() : undefined,
              studentCreditCardStates: normalizeStudentCreditCardStates(
                r.studentCreditCardStates,
                ['TRUE', 'YES', '1'].includes(
                  String(r.biharStudentCreditCard || '').trim().toUpperCase(),
                ),
              ),
              studentCreditCardAvailable:
                ['TRUE', 'YES', '1'].includes(
                  String(r.studentCreditCardAvailable || '').trim().toUpperCase(),
                ) ||
                ['TRUE', 'YES', '1'].includes(
                  String(r.biharStudentCreditCard || '').trim().toUpperCase(),
                ) ||
                normalizeStudentCreditCardStates(r.studentCreditCardStates).length > 0,
              studentCreditCardNote: r.studentCreditCardNote
                ? String(r.studentCreditCardNote).trim()
                : undefined,
              importantDates: this.parseStructuredItems(r.importantDates, 'labelDate'),
              admissionStages: this.parseStructuredItems(r.admissionStages, 'titleDesc'),
              faqs: this.parseStructuredItems(r.faqs, 'faq'),
            }
          : undefined;

      previewRows.push({
        rowIndex: rowNumber,
        action,
        duplicateOfRow: firstRowInFile,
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
      validRows: previewRows.filter((p) => p.action === 'CREATE' || p.action === 'UPDATE').length,
      invalidRows: previewRows.filter((p) => p.action === 'INVALID').length,
      duplicateRows: previewRows.filter((p) => p.action === 'DUPLICATE').length,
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
    targetCollegeId?: string,
  ): Promise<BulkCourseImportResult> {
    if (!Array.isArray(rows) || rows.length === 0) {
      throw new BadRequestException('No rows provided for import.');
    }

    const scopedCollegeId = targetCollegeId?.trim() || undefined;
    const items: BulkCourseImportResult['items'] = [];
    const linkedMasters = new Set<string>();
    const processedCourseKeys = new Set<string>();
    let successfullyCreated = 0;
    let successfullyUpdated = 0;
    let skipped = 0;
    let failed = 0;

    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      const rowNumber = row.rowIndex || i + 2;

      try {
        const effectiveCollegeId = scopedCollegeId || row.collegeId;
        if (!effectiveCollegeId) {
          throw new BadRequestException('College ID is required for import.');
        }
        if (scopedCollegeId && row.collegeId && row.collegeId !== scopedCollegeId) {
          throw new BadRequestException('Row college does not match target college.');
        }

        const analysis = analyzeCanonicalCourse({
          name: row.name,
          category: row.category,
          level: row.level,
          specialization: row.specialization,
          degreeType: row.degreeType,
        });
        const batchDedupKey = `${effectiveCollegeId}::${row.courseMasterId || analysis.canonicalKey}::${(row.campus || '').trim().toLowerCase()}`;
        if (processedCourseKeys.has(batchDedupKey)) {
          skipped++;
          items.push({
            row: rowNumber,
            collegeName: row.collegeName || effectiveCollegeId,
            courseName: row.name,
            canonicalCourseName: analysis.canonicalName,
            status: 'SKIPPED',
            message: 'Duplicate course in batch skipped to prevent duplicate listing',
          });
          continue;
        }
        processedCourseKeys.add(batchDedupKey);

        const result = await this.prisma.$transaction(async (tx) => {
          // Common page CourseMaster receives ONLY canonical common identity fields
          // and never overwrites an existing master with college-specific details.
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
              studentCreditCardAvailable: row.studentCreditCardAvailable,
              studentCreditCardStates: row.studentCreditCardStates,
              studentCreditCardNote: row.studentCreditCardNote,
              enrichMissingFields: false,
              publishMaster: (row.status || CollegeStatus.PUBLISHED) === CollegeStatus.PUBLISHED,
              allowNewMasterCreation: true,
            },
          );

          const masterDedupKey = `${effectiveCollegeId}::${master.id}::${(row.campus || '').trim().toLowerCase()}`;
          if (masterDedupKey !== batchDedupKey && processedCourseKeys.has(masterDedupKey)) {
            return { status: 'SKIPPED' as const, courseId: undefined, master };
          }
          processedCourseKeys.add(masterDedupKey);

          const incomingCampus = (row.campus || '').trim().toLowerCase();
          const candidateOfferings = await tx.course.findMany({
            where: {
              collegeId: effectiveCollegeId,
              status: { not: CollegeStatus.ARCHIVED },
              OR: [
                ...(row.existingCourseId ? [{ id: row.existingCourseId }] : []),
                { courseMasterId: master.id },
                { name: { equals: row.name, mode: 'insensitive' } },
              ],
            },
          });

          const existing =
            candidateOfferings.find((c) => c.id === row.existingCourseId) ||
            candidateOfferings.find((c) => {
              const existingCampus = (c.campus || '').trim().toLowerCase();
              return (
                existingCampus === incomingCampus ||
                !existingCampus ||
                !incomingCampus
              );
            }) ||
            candidateOfferings[0];

          const collegeSpecificLpuFields = {
            degreeType: row.degreeType ?? existing?.degreeType,
            stream: row.stream ?? existing?.stream,
            accreditations: row.accreditations?.length
              ? row.accreditations
              : existing?.accreditations,
            electivesOffered: row.electivesOffered?.length
              ? row.electivesOffered
              : existing?.electivesOffered,
            studyAbroadOptions: row.studyAbroadOptions ?? existing?.studyAbroadOptions,
            peos: row.peos?.length ? row.peos : existing?.peos,
            programOutcomes: row.programOutcomes?.length
              ? row.programOutcomes
              : existing?.programOutcomes,
            programSpecificOutcomes: row.programSpecificOutcomes?.length
              ? row.programSpecificOutcomes
              : existing?.programSpecificOutcomes,
            careerProspects: row.careerProspects ?? existing?.careerProspects,
            industries: row.industries?.length ? row.industries : existing?.industries,
            governmentOpportunities: row.governmentOpportunities?.length
              ? row.governmentOpportunities
              : existing?.governmentOpportunities,
            privateOpportunities: row.privateOpportunities?.length
              ? row.privateOpportunities
              : existing?.privateOpportunities,
            entrepreneurshipOptions: row.entrepreneurshipOptions?.length
              ? row.entrepreneurshipOptions
              : existing?.entrepreneurshipOptions,
            higherEducationPaths: row.higherEducationPaths?.length
              ? row.higherEducationPaths
              : existing?.higherEducationPaths,
            technicalSkills: row.technicalSkills?.length
              ? row.technicalSkills
              : existing?.technicalSkills,
            professionalSkills: row.professionalSkills?.length
              ? row.professionalSkills
              : existing?.professionalSkills,
            certifications: row.certifications?.length
              ? row.certifications
              : existing?.certifications,
            researchHighlights: row.researchHighlights ?? existing?.researchHighlights,
            registrationFeeNote: row.registrationFeeNote ?? existing?.registrationFeeNote,
            examFeeNote: row.examFeeNote ?? existing?.examFeeNote,
            hostelCostNote: row.hostelCostNote ?? existing?.hostelCostNote,
            educationLoanInfo: row.educationLoanInfo ?? existing?.educationLoanInfo,
            studentCreditCardAvailable:
              row.studentCreditCardAvailable !== undefined
                ? Boolean(row.studentCreditCardAvailable) ||
                  Boolean(row.studentCreditCardStates?.length)
                : existing?.studentCreditCardAvailable,
            studentCreditCardStates: row.studentCreditCardStates?.length
              ? row.studentCreditCardStates
              : existing?.studentCreditCardStates ?? [],
            studentCreditCardNote:
              row.studentCreditCardNote ?? existing?.studentCreditCardNote,
            importantDates: row.importantDates?.length
              ? row.importantDates
              : existing?.importantDates,
            admissionStages: row.admissionStages?.length
              ? row.admissionStages
              : existing?.admissionStages,
            faqs: row.faqs?.length ? row.faqs : existing?.faqs,
          };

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
                admissionDates: row.admissionDates
                  ? { window: row.admissionDates }
                  : existing.admissionDates ?? undefined,
                description: row.description ?? existing.description,
                syllabus: row.syllabus?.length ? row.syllabus : existing.syllabus,
                careerScope: row.careerScope ?? existing.careerScope,
                averageSalary: row.averageSalary ?? existing.averageSalary,
                scholarshipInfo: row.scholarshipInfo ?? existing.scholarshipInfo,
                placementStats: row.placementStats
                  ? { summary: row.placementStats }
                  : existing.placementStats ?? undefined,
                outcomeEvidenceUrl: row.outcomeEvidenceUrl ?? existing.outcomeEvidenceUrl,
                specialization: row.specialization ?? existing.specialization,
                eligibleLevels: row.eligibleLevels?.length ? row.eligibleLevels : existing.eligibleLevels,
                eligibleStreams: row.eligibleStreams?.length ? row.eligibleStreams : existing.eligibleStreams,
                featured: row.featured ?? existing.featured,
                status: row.status ?? existing.status,
                programmeType: row.programmeType ?? existing.programmeType,
                brochureUrl: row.brochureUrl ?? existing.brochureUrl,
                introVideoUrl: row.introVideoUrl ?? existing.introVideoUrl,
                highlights: row.highlights?.length ? row.highlights : existing.highlights ?? undefined,
                scholarshipSlabs: row.scholarshipSlabs?.length
                  ? row.scholarshipSlabs
                  : existing.scholarshipSlabs ?? undefined,
                placementHighlights: row.placementHighlights ?? existing.placementHighlights ?? undefined,
                ...collegeSpecificLpuFields,
              },
            });
            return { status: 'UPDATED' as const, courseId: updated.id, master };
          }

          let slug = `${buildCourseSlug(row.name)}-${String(effectiveCollegeId).slice(-6)}`;
          let counter = 1;
          while (await tx.course.findUnique({ where: { slug } })) {
            slug = `${buildCourseSlug(row.name)}-${String(effectiveCollegeId).slice(-6)}-${counter++}`;
          }

          const created = await tx.course.create({
            data: {
              collegeId: effectiveCollegeId,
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
              programmeType: row.programmeType,
              brochureUrl: row.brochureUrl,
              introVideoUrl: row.introVideoUrl,
              highlights: row.highlights?.length ? row.highlights : undefined,
              scholarshipSlabs: row.scholarshipSlabs?.length ? row.scholarshipSlabs : undefined,
              placementHighlights: row.placementHighlights,
              ...collegeSpecificLpuFields,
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
