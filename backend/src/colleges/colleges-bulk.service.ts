import { Injectable, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { CourseMasterService } from '../courses/course-master.service';
import {
  inferCourseCategory,
  normalizeStudentCreditCardStates,
} from '../courses/course-canonical.util';
import {
  CollegeOwnership,
  CollegeType,
  CollegeStatus,
  CourseCategory,
  CourseLevel,
} from '@prisma/client';
import * as XLSX from 'xlsx';

export interface BulkValidationRowError {
  row: number;
  collegeName?: string;
  field: string;
  message: string;
}

export interface BulkValidationDuplicateItem {
  row: number;
  collegeName: string;
  city: string;
  state: string;
  existingCollegeId: string;
  existingCollegeName: string;
  message: string;
}

export interface BulkValidationResult {
  totalRows: number;
  validRows: number;
  invalidRows: number;
  duplicateRows: number;
  rowsToCreate: number;
  rowsToUpdate: number;
  errors: BulkValidationRowError[];
  existingDuplicates: BulkValidationDuplicateItem[];
  previewRows: Array<{
    rowIndex: number;
    action: 'CREATE' | 'UPDATE' | 'INVALID';
    isExistingDuplicate?: boolean;
    existingCollegeName?: string;
    name: string;
    city: string;
    state: string;
    ownership: string;
    type: string;
    fees?: number | string;
    placementRate?: number | string;
    hasHostel: boolean;
    drccAccepted?: boolean;
    galleryCount: number;
    coursesCount: number;
    status: string;
    errors: string[];
    mediaStatus?: {
      logo: 'VALID' | 'MISSING' | 'INVALID';
      banner: 'VALID' | 'MISSING' | 'INVALID';
      brochure: 'VALID' | 'MISSING' | 'INVALID';
    };
    sanitizedData?: any;
  }>;
}

export interface BulkImportReportItem {
  row: number;
  name: string;
  city: string;
  state: string;
  status: 'CREATED' | 'UPDATED' | 'SKIPPED' | 'FAILED';
  collegeId?: string;
  message?: string;
}

export interface BulkImportSummaryResult {
  totalProcessed: number;
  successfullyCreated: number;
  successfullyUpdated: number;
  skipped: number;
  failed: number;
  duplicateRecords: number;
  items: BulkImportReportItem[];
  reportCsv: string;
}

const TEMPLATE_COLUMNS = [
  {
    key: 'name',
    label: 'College Name *',
    required: true,
    example: 'Delhi Technological University',
  },
  { key: 'city', label: 'City *', required: true, example: 'New Delhi' },
  {
    key: 'district',
    label: 'District (Optional)',
    required: false,
    example: 'New Delhi',
  },
  { key: 'state', label: 'State *', required: true, example: 'Delhi' },
  {
    key: 'establishedYear',
    label: 'Established Year',
    required: false,
    example: '1941',
  },
  {
    key: 'ownership',
    label: 'Ownership (GOVERNMENT/PRIVATE/TRUST/PUBLIC_PRIVATE)',
    required: false,
    example: 'GOVERNMENT',
  },
  {
    key: 'type',
    label: 'Type (GOVERNMENT/PRIVATE/DEEMED/AUTONOMOUS)',
    required: false,
    example: 'GOVERNMENT',
  },
  {
    key: 'university',
    label: 'Affiliated University',
    required: false,
    example: 'Delhi Technological University',
  },
  {
    key: 'accreditation',
    label: 'Accreditation',
    required: false,
    example: 'UGC, AICTE, NBA',
  },
  {
    key: 'approvals',
    label: 'Approvals (Comma Separated)',
    required: false,
    example: 'UGC, AICTE',
  },
  { key: 'ranking', label: 'Ranking', required: false, example: '36' },
  { key: 'nirfRanking', label: 'NIRF Ranking', required: false, example: '35' },
  { key: 'naacGrade', label: 'NAAC Grade', required: false, example: 'A+' },
  { key: 'rating', label: 'Rating (0-5)', required: false, example: '4.6' },
  {
    key: 'shortDescription',
    label: 'Short Description',
    required: false,
    example: 'Premier government engineering university in Delhi.',
  },
  {
    key: 'fullDescription',
    label: 'Full Description',
    required: false,
    example:
      'Delhi Technological University (DTU), formerly known as Delhi College of Engineering, is a premier state university.',
  },
  {
    key: 'address',
    label: 'Address',
    required: false,
    example: 'Shahbad Daulatpur, Main Bawana Road',
  },
  { key: 'pincode', label: 'Pincode', required: false, example: '110042' },
  {
    key: 'website',
    label: 'Official Website',
    required: false,
    example: 'https://dtu.ac.in',
  },
  {
    key: 'email',
    label: 'Official Email',
    required: false,
    example: 'admissions@dtu.ac.in',
  },
  { key: 'phone', label: 'Phone', required: false, example: '+91 11 27871018' },
  {
    key: 'whatsapp',
    label: 'WhatsApp',
    required: false,
    example: '+91 9811000000',
  },
  {
    key: 'contactPerson',
    label: 'Contact Person',
    required: false,
    example: 'Dean Admissions',
  },
  {
    key: 'applicationFee',
    label: 'Application Fee (INR)',
    required: false,
    example: '1500',
  },
  {
    key: 'placementPercentage',
    label: 'Placement Percentage (%)',
    required: false,
    example: '88.5',
  },
  {
    key: 'highestPackage',
    label: 'Highest Package (LPA)',
    required: false,
    example: '64.5',
  },
  {
    key: 'averagePackage',
    label: 'Average Package (LPA)',
    required: false,
    example: '15.3',
  },
  {
    key: 'medianPackage',
    label: 'Median Package (LPA)',
    required: false,
    example: '13.0',
  },
  {
    key: 'placementCompanies',
    label: 'Placement Companies (Comma Separated)',
    required: false,
    example: 'Google, Microsoft, Amazon, Adobe, Goldman Sachs',
  },
  {
    key: 'placementInfo',
    label: 'Placement Summary',
    required: false,
    example:
      'Over 400 top tech and core recruiters participated in the placement drive.',
  },
  {
    key: 'placementYear',
    label: 'Placement Year / Session',
    required: false,
    example: '2024-2025',
  },
  {
    key: 'hostelAvailable',
    label: 'Hostel Available (YES/NO)',
    required: false,
    example: 'YES',
  },
  {
    key: 'boysHostelAvailable',
    label: 'Boys Hostel Available (YES/NO)',
    required: false,
    example: 'YES',
  },
  {
    key: 'girlsHostelAvailable',
    label: 'Girls Hostel Available (YES/NO)',
    required: false,
    example: 'YES',
  },
  {
    key: 'hostelFee',
    label: 'Annual Hostel Fee',
    required: false,
    example: '₹60,000–₹85,000/yr',
  },
  {
    key: 'hostelFacilities',
    label: 'Hostel Facilities (Comma Separated)',
    required: false,
    example: 'Wi-Fi, 24/7 Security, Mess, Gymnasium, Sports Grounds',
  },
  {
    key: 'messInfo',
    label: 'Mess / Food Details',
    required: false,
    example:
      'Hygienic subsidized multi-cuisine vegetarian and non-vegetarian mess',
  },
  {
    key: 'otherFacilities',
    label: 'Other Facilities (Comma Separated)',
    required: false,
    example: 'Central Library, High-performance Computing Lab, Auditorium',
  },
  {
    key: 'transportAvailable',
    label: 'Transport Available (YES/NO)',
    required: false,
    example: 'YES',
  },
  {
    key: 'scholarshipAvailable',
    label: 'Scholarship Available (YES/NO)',
    required: false,
    example: 'YES',
  },
  {
    key: 'drccAccepted',
    label: 'DRCC Accepted (YES/NO)',
    required: false,
    example: 'YES',
  },
  {
    key: 'logo',
    label: 'Logo Image URL',
    required: false,
    example:
      'https://images.unsplash.com/photo-1592280771190-3e2e4d571952?w=200&q=80',
  },
  {
    key: 'banner',
    label: 'Cover / Banner URL',
    required: false,
    example:
      'https://images.unsplash.com/photo-1562774053-701939374585?w=1200&q=80',
  },
  {
    key: 'brochureUrl',
    label: 'Brochure URL',
    required: false,
    example:
      'https://documents.example.com/brochures/college-brochure.pdf',
  },
  {
    key: 'galleryUrls',
    label: 'Gallery URLs (Comma or Semicolon Separated)',
    required: false,
    example:
      'https://images.unsplash.com/photo-1541339907198-e08756dedf3f?w=800;https://images.unsplash.com/photo-1523050854058-8df90110c9f1?w=800',
  },
  {
    key: 'featured',
    label: 'Featured College (YES/NO)',
    required: false,
    example: 'YES',
  },
  {
    key: 'verified',
    label: 'Verified College (YES/NO)',
    required: false,
    example: 'YES',
  },
  {
    key: 'status',
    label: 'Status (PUBLISHED/DRAFT/ACTIVE)',
    required: false,
    example: 'PUBLISHED',
  },
  {
    key: 'seoTitle',
    label: 'SEO Title',
    required: false,
    example:
      'Delhi Technological University Admissions, Fees, Placement, Cutoff',
  },
  {
    key: 'seoDescription',
    label: 'SEO Description',
    required: false,
    example:
      'Complete information about DTU admissions, courses, fees, scholarships, and placements.',
  },
  {
    key: 'seoKeywords',
    label: 'SEO Keywords (Comma Separated)',
    required: false,
    example: 'DTU, Delhi Tech, BTech Admissions, Engineering Delhi',
  },
  {
    key: 'latitude',
    label: 'Latitude',
    required: false,
    example: '28.7501',
  },
  {
    key: 'longitude',
    label: 'Longitude',
    required: false,
    example: '77.1177',
  },
  {
    key: 'campusArea',
    label: 'Campus Area',
    required: false,
    example: '163 Acres',
  },
  {
    key: 'recognitionSummary',
    label: 'Recognition Summary',
    required: false,
    example: 'UGC Section 2(f) & 12(B), NAAC A+ Accredited State University',
  },
  {
    key: 'rankingHighlights',
    label: 'Ranking Highlights (JSON Array)',
    required: false,
    example:
      '[{"agency":"NIRF","rank":"27","year":"2025","category":"Engineering"},{"agency":"India Today","rank":"12","year":"2025","category":"Technical"}]',
  },
  {
    key: 'admissionProcess',
    label: 'Admission Process',
    required: false,
    example:
      '1. Register for JEE Main / JAC Delhi Counseling. 2. Lock campus preferences. 3. Complete document verification and pay seat acceptance fee.',
  },
  {
    key: 'eligibilitySummary',
    label: 'Eligibility Summary',
    required: false,
    example:
      'Candidates must pass 10+2 with Physics, Chemistry, and Mathematics (min 60% aggregate) and hold a valid JEE Main score.',
  },
  {
    key: 'acceptedExams',
    label: 'Accepted Exams (Comma Separated)',
    required: false,
    example: 'JEE Main, GATE, CUET, CAT',
  },
  {
    key: 'importantDates',
    label: 'Important Dates (JSON Array)',
    required: false,
    example:
      '[{"event":"JAC Delhi Counseling Registration","date":"25 May 2026","status":"Upcoming"},{"event":"Round 1 Seat Allotment","date":"18 Jun 2026","status":"Scheduled"}]',
  },
  {
    key: 'cutoffHighlights',
    label: 'Cutoff Highlights',
    required: false,
    example:
      'JEE Main CSE closing rank ~12,500 (General Outside Delhi) and ~4,800 (Home State).',
  },
  {
    key: 'scholarshipDetails',
    label: 'Scholarship Details (JSON Array)',
    required: false,
    example:
      '[{"title":"Merit-Cum-Means Waiver","criteria":"Annual family income below ₹4.5 LPA","benefit":"50% to 100% Tuition Fee Waiver"}]',
  },
  {
    key: 'relatedTags',
    label: 'Related Tags (Comma Separated)',
    required: false,
    example: 'Top Govt Engineering, Delhi NCR, High ROI, JAC Delhi',
  },
  {
    key: 'reviewBreakdown',
    label: 'Review Breakdown (JSON Object)',
    required: false,
    example:
      '{"academics":4.7,"faculty":4.6,"infrastructure":4.5,"placements":4.8,"hostel":4.3}',
  },
  {
    key: 'faqs',
    label: 'College FAQs (JSON Array)',
    required: false,
    example:
      '[{"question":"Does DTU offer hostel facilities to Delhi students?","answer":"Hostels are primarily allotted to outside-Delhi students, with limited seats for NCR commuters based on distance."}]',
  },
  {
    key: 'feeStructureNote',
    label: 'Fee Structure Note',
    required: false,
    example:
      'Annual fee is payable semester-wise; SC/ST/EWS tuition fee concessions apply per Govt of NCT norms.',
  },
  {
    key: 'oneTimeFees',
    label: 'One-Time Admission Fees',
    required: false,
    example: '₹15,000 (Refundable Caution Deposit + Registration Fee)',
  },
  {
    key: 'hostelOverview',
    label: 'Hostel Overview',
    required: false,
    example:
      'Separate gated boys and girls hostels inside campus with 24/7 CCTV, reading rooms, common TV lounge, and resident wardens.',
  },
  {
    key: 'hostelSecurityDeposit',
    label: 'Hostel Security Deposit',
    required: false,
    example: '₹10,000 (One-Time Refundable)',
  },
  {
    key: 'boysHostelCapacity',
    label: 'Boys Hostel Capacity (Beds)',
    required: false,
    example: '2200',
  },
  {
    key: 'girlsHostelCapacity',
    label: 'Girls Hostel Capacity (Beds)',
    required: false,
    example: '1100',
  },
  {
    key: 'hostelRoomTypes',
    label: 'Hostel Room Types (JSON Array)',
    required: false,
    example:
      '[{"roomType":"Triple Seater Non-AC","acType":"Non-AC","annualFee":"₹60,000","notes":"Bed, study table, chair, wardrobe"},{"roomType":"Single Seater AC","acType":"AC","annualFee":"₹85,000","notes":"Attached balcony & Wi-Fi"}]',
  },
  {
    key: 'transportDetails',
    label: 'Transport / Connectivity Details',
    required: false,
    example:
      'Samaypur Badli Metro (Yellow Line) is 2.5 km away; campus e-rickshaws and DTC bus routes connect directly.',
  },
  {
    key: 'totalRecruiters',
    label: 'Total Recruiters',
    required: false,
    example: '420',
  },
  {
    key: 'totalOffers',
    label: 'Total Offers',
    required: false,
    example: '1850',
  },
  {
    key: 'internationalHighestPackage',
    label: 'International Highest Package (LPA)',
    required: false,
    example: '120.5',
  },
  {
    key: 'internshipSupport',
    label: 'Internship Support Details',
    required: false,
    example:
      'Mandatory 6-month / summer internship cell with stipends ranging ₹25,000 to ₹1,50,000/month.',
  },
  {
    key: 'placementSectors',
    label: 'Placement Sectors (Comma Separated)',
    required: false,
    example: 'IT & Software, Core Engineering, Consulting, FinTech, Analytics',
  },
  {
    key: 'placementStats',
    label: 'Year-wise Placement Stats (JSON Array)',
    required: false,
    example:
      '[{"year":"2024-25","placementRate":"88.5%","highestPackage":"64.5 LPA","averagePackage":"15.3 LPA","companiesVisited":"420"}]',
  },
  {
    key: 'academicResources',
    label: 'Academic Resources / Study Materials (JSON Array)',
    required: false,
    example:
      '[{"title":"B.Tech CSE Official Syllabus","type":"Syllabus","fileUrl":"https://documents.example.com/syllabus/dtu-cse.pdf","description":"Complete 8-semester credit & syllabus structure"}]',
  },
  {
    key: 'campusVideoUrl',
    label: 'Featured Campus Video URL',
    required: false,
    example: 'https://www.youtube.com/watch?v=ScMzIvxBSi4',
  },
  {
    key: 'campusVideos',
    label: 'Campus Videos Playlist (JSON Array)',
    required: false,
    example:
      '[{"title":"DTU Full Campus Aerial Tour","videoUrl":"https://www.youtube.com/watch?v=ScMzIvxBSi4","category":"Campus Tour"}]',
  },
  {
    key: 'defaultCourseName',
    label: 'Primary Course Name',
    required: false,
    example: 'B.Tech Computer Science and Engineering',
  },
  {
    key: 'defaultCourseLevel',
    label: 'Course Level (UG/PG/DIPLOMA)',
    required: false,
    example: 'UG',
  },
  {
    key: 'defaultCourseDuration',
    label: 'Course Duration',
    required: false,
    example: '4 Years',
  },
  {
    key: 'defaultCourseFees',
    label: 'Total Course Fees (INR)',
    required: false,
    example: '780000',
  },
  {
    key: 'defaultCourseSeats',
    label: 'Intake / Seats',
    required: false,
    example: '360',
  },
  {
    key: 'defaultCourseEligibility',
    label: 'Course Eligibility',
    required: false,
    example:
      '10+2 with minimum 60% in Physics, Chemistry, Maths & JEE Main Rank',
  },
  {
    key: 'defaultCourseCategory',
    label: 'Primary Course Stream / Category',
    required: false,
    example: 'ENGINEERING',
  },
  {
    key: 'defaultCourseCreditCard',
    label: 'Student Credit Card Available (YES/NO)',
    required: false,
    example: 'YES',
  },
  {
    key: 'defaultCourseBiharCreditCard',
    label: 'Bihar Student Credit Card Yojana (YES/NO)',
    required: false,
    example: 'YES',
  },
  {
    key: 'defaultCourseCreditCardStates',
    label: 'Student Credit Card States (Comma Separated)',
    required: false,
    example: 'Bihar, West Bengal, Jharkhand',
  },
  {
    key: 'defaultCourseCreditCardNote',
    label: 'Student Credit Card Note',
    required: false,
    example: 'Eligible under Bihar Student Credit Card Yojana & State Loan Schemes',
  },
  {
    key: 'defaultCourseFeatured',
    label: 'Popular Primary Course (YES/NO)',
    required: false,
    example: 'YES',
  },
];

@Injectable()
export class CollegesBulkService {
  constructor(
    private prisma: PrismaService,
    private auditService: AuditService,
    private courseMasterService: CourseMasterService,
  ) {}

  /**
   * Robust header key cleaner that strips BOM, zero-width spaces, special characters,
   * collapses whitespace, and provides both cleaned and alphanumeric-only representations.
   */
  cleanHeaderKey(rawKey: string): { cleanKey: string; alphaKey: string } {
    if (!rawKey) return { cleanKey: '', alphaKey: '' };
    const cleanKey = rawKey
      .toString()
      .replace(/^\uFEFF/, '') // Strip UTF-8 BOM
      .replace(/[\u200B-\u200D\uFEFF\u00A0]/g, ' ') // Strip zero-width & non-breaking spaces
      .replace(/[*()/\\#:_–—-]/g, ' ') // Replace punctuation & asterisks with spaces
      .toLowerCase()
      .replace(/\s+/g, ' ') // Collapse multiple whitespace to single space
      .trim(); // TRIM AFTER REPLACING SYMBOLS!

    const alphaKey = cleanKey.replace(/[^a-z0-9]/g, '');
    return { cleanKey, alphaKey };
  }

  /**
   * Normalizes raw row object regardless of whether keys are human labels, case variations, or field keys.
   */
  normalizeRow(raw: any): Record<string, any> {
    if (!raw || typeof raw !== 'object') return {};
    const normalized: Record<string, any> = {};

    for (const [rawKey, val] of Object.entries(raw)) {
      if (val === undefined || val === null) continue;
      const { cleanKey, alphaKey } = this.cleanHeaderKey(rawKey);

      // Clean value string if string
      const cleanVal =
        typeof val === 'string'
          ? val
              .replace(/^\uFEFF/, '')
              .replace(/[\u200B-\u200D\uFEFF\u00A0]/g, ' ')
              .trim()
          : val;

      if (
        cleanKey.includes('college name') ||
        cleanKey === 'name' ||
        cleanKey === 'college' ||
        alphaKey === 'collegename' ||
        alphaKey === 'name' ||
        alphaKey === 'institutionname' ||
        alphaKey === 'institutename'
      ) {
        normalized.name = cleanVal;
        normalized.collegeName = cleanVal;
      } else if (
        cleanKey === 'city' ||
        cleanKey === 'city name' ||
        cleanKey === 'town' ||
        alphaKey === 'city' ||
        alphaKey === 'cityname'
      ) {
        normalized.city = cleanVal;
      } else if (
        cleanKey === 'district' ||
        cleanKey === 'district name' ||
        cleanKey === 'district optional' ||
        cleanKey === 'dist' ||
        cleanKey === 'zila' ||
        alphaKey === 'district' ||
        alphaKey === 'districtname' ||
        alphaKey === 'districtoptional'
      ) {
        normalized.district = cleanVal;
      } else if (
        cleanKey === 'state' ||
        cleanKey === 'state name' ||
        cleanKey === 'province' ||
        alphaKey === 'state' ||
        alphaKey === 'statename'
      ) {
        normalized.state = cleanVal;
      } else if (cleanKey === 'latitude' || alphaKey === 'latitude') {
        normalized.latitude = cleanVal;
      } else if (cleanKey === 'longitude' || alphaKey === 'longitude') {
        normalized.longitude = cleanVal;
      } else if (cleanKey.includes('campus area') || alphaKey === 'campusarea') {
        normalized.campusArea = cleanVal;
      } else if (cleanKey.includes('recognition summary') || alphaKey === 'recognitionsummary') {
        normalized.recognitionSummary = cleanVal;
      } else if (cleanKey.includes('ranking highlight') || alphaKey === 'rankinghighlights') {
        normalized.rankingHighlights = cleanVal;
      } else if (cleanKey.includes('admission process') || alphaKey === 'admissionprocess') {
        normalized.admissionProcess = cleanVal;
      } else if (cleanKey.includes('eligibility summary') || alphaKey === 'eligibilitysummary') {
        normalized.eligibilitySummary = cleanVal;
      } else if (cleanKey.includes('accepted exam') || alphaKey === 'acceptedexams') {
        normalized.acceptedExams = cleanVal;
      } else if (cleanKey.includes('important date') || alphaKey === 'importantdates') {
        normalized.importantDates = cleanVal;
      } else if (cleanKey.includes('cutoff') || alphaKey === 'cutoffhighlights') {
        normalized.cutoffHighlights = cleanVal;
      } else if (cleanKey.includes('scholarship detail') || alphaKey === 'scholarshipdetails') {
        normalized.scholarshipDetails = cleanVal;
      } else if (cleanKey.includes('related tag') || alphaKey === 'relatedtags') {
        normalized.relatedTags = cleanVal;
      } else if (cleanKey.includes('review breakdown') || alphaKey === 'reviewbreakdown') {
        normalized.reviewBreakdown = cleanVal;
      } else if (cleanKey.includes('college faq') || cleanKey === 'faqs' || alphaKey === 'faqs') {
        normalized.faqs = cleanVal;
      } else if (cleanKey.includes('fee structure') || alphaKey === 'feestructurenote') {
        normalized.feeStructureNote = cleanVal;
      } else if (cleanKey.includes('one time fee') || cleanKey.includes('one time admission') || alphaKey === 'onetimefees') {
        normalized.oneTimeFees = cleanVal;
      } else if (cleanKey.includes('hostel overview') || alphaKey === 'hosteloverview') {
        normalized.hostelOverview = cleanVal;
      } else if (cleanKey.includes('hostel security') || alphaKey === 'hostelsecuritydeposit') {
        normalized.hostelSecurityDeposit = cleanVal;
      } else if (cleanKey.includes('boys hostel capacity') || alphaKey === 'boyshostelcapacity') {
        normalized.boysHostelCapacity = cleanVal;
      } else if (cleanKey.includes('girls hostel capacity') || alphaKey === 'girlshostelcapacity') {
        normalized.girlsHostelCapacity = cleanVal;
      } else if (cleanKey.includes('hostel room') || alphaKey === 'hostelroomtypes') {
        normalized.hostelRoomTypes = cleanVal;
      } else if (cleanKey.includes('transport detail') || cleanKey.includes('connectivity') || alphaKey === 'transportdetails') {
        normalized.transportDetails = cleanVal;
      } else if (cleanKey.includes('total recruiter') || alphaKey === 'totalrecruiters') {
        normalized.totalRecruiters = cleanVal;
      } else if (cleanKey.includes('total offer') || alphaKey === 'totaloffers') {
        normalized.totalOffers = cleanVal;
      } else if (cleanKey.includes('international highest package') || alphaKey === 'internationalhighestpackage') {
        normalized.internationalHighestPackage = cleanVal;
      } else if (cleanKey.includes('internship') || alphaKey === 'internshipsupport') {
        normalized.internshipSupport = cleanVal;
      } else if (cleanKey.includes('placement sector') || alphaKey === 'placementsectors') {
        normalized.placementSectors = cleanVal;
      } else if (cleanKey.includes('placement stat') || cleanKey.includes('year wise placement') || alphaKey === 'placementstats') {
        normalized.placementStats = cleanVal;
      } else if (cleanKey.includes('academic resource') || cleanKey.includes('study material') || alphaKey === 'academicresources') {
        normalized.academicResources = cleanVal;
      } else if (cleanKey.includes('featured campus video') || cleanKey.includes('campus video url') || alphaKey === 'campusvideourl') {
        normalized.campusVideoUrl = cleanVal;
      } else if (cleanKey.includes('campus video') || alphaKey === 'campusvideos') {
        normalized.campusVideos = cleanVal;
      } else if (cleanKey.includes('established') || cleanKey.includes('estd') || alphaKey.includes('estd')) {
        normalized.establishedYear = cleanVal;
      } else if (cleanKey.includes('ownership')) {
        normalized.ownership = cleanVal;
      } else if (cleanKey.includes('college type') || cleanKey === 'type' || alphaKey === 'type') {
        normalized.type = cleanVal;
      } else if (cleanKey.includes('university') || cleanKey.includes('affiliated')) {
        normalized.university = cleanVal;
      } else if (cleanKey.includes('accreditation')) {
        normalized.accreditation = cleanVal;
      } else if (cleanKey.includes('approval')) {
        normalized.approvals = cleanVal;
      } else if (cleanKey.includes('nirf')) {
        normalized.nirfRanking = cleanVal;
      } else if (cleanKey === 'ranking' || cleanKey.includes('rank')) {
        normalized.ranking = cleanVal;
      } else if (cleanKey.includes('naac')) {
        normalized.naacGrade = cleanVal;
      } else if (cleanKey === 'rating' || cleanKey.includes('rating')) {
        normalized.rating = cleanVal;
      } else if (cleanKey.includes('short desc')) {
        normalized.shortDescription = cleanVal;
      } else if (cleanKey.includes('full desc') || cleanKey.includes('description')) {
        normalized.fullDescription = cleanVal;
      } else if (cleanKey.includes('address')) {
        normalized.address = cleanVal;
      } else if (cleanKey.includes('pincode') || cleanKey.includes('pin code') || alphaKey.includes('pincode')) {
        normalized.pincode = cleanVal;
      } else if (cleanKey.includes('website')) {
        normalized.website = cleanVal;
      } else if (cleanKey.includes('email')) {
        normalized.email = cleanVal;
      } else if (cleanKey.includes('phone') || cleanKey.includes('contact num') || cleanKey.includes('mobile')) {
        normalized.phone = cleanVal;
      } else if (cleanKey.includes('whatsapp')) {
        normalized.whatsapp = cleanVal;
      } else if (cleanKey.includes('contact person') || cleanKey.includes('contact name')) {
        normalized.contactPerson = cleanVal;
      } else if (cleanKey.includes('application fee')) {
        normalized.applicationFee = cleanVal;
      } else if (cleanKey.includes('placement rate') || cleanKey.includes('placement percentage')) {
        normalized.placementPercentage = cleanVal;
      } else if (cleanKey.includes('highest package')) {
        normalized.highestPackage = cleanVal;
      } else if (cleanKey.includes('average package')) {
        normalized.averagePackage = cleanVal;
      } else if (cleanKey.includes('median package')) {
        normalized.medianPackage = cleanVal;
      } else if (
        cleanKey.includes('recruiter') ||
        cleanKey.includes('placement compan') ||
        cleanKey.includes('top recruiters')
      ) {
        normalized.placementCompanies = cleanVal;
      } else if (cleanKey.includes('placement summary') || cleanKey.includes('placement info')) {
        normalized.placementInfo = cleanVal;
      } else if (cleanKey.includes('placement year') || cleanKey.includes('placement session')) {
        normalized.placementYear = cleanVal;
      } else if (cleanKey.includes('boys hostel')) {
        normalized.boysHostelAvailable = cleanVal;
      } else if (cleanKey.includes('girls hostel')) {
        normalized.girlsHostelAvailable = cleanVal;
      } else if (cleanKey.includes('hostel fee') || cleanKey.includes('hostel structure')) {
        normalized.hostelFee = cleanVal;
      } else if (cleanKey.includes('hostel facilit')) {
        normalized.hostelFacilities = cleanVal;
      } else if (cleanKey.includes('hostel available') || cleanKey === 'hostel') {
        normalized.hostelAvailable = cleanVal;
      } else if (cleanKey.includes('mess') || cleanKey.includes('food')) {
        normalized.messInfo = cleanVal;
      } else if (cleanKey.includes('other facilit')) {
        normalized.otherFacilities = cleanVal;
      } else if (cleanKey.includes('transport')) {
        normalized.transportAvailable = cleanVal;
      } else if (cleanKey.includes('scholarship')) {
        normalized.scholarshipAvailable = cleanVal;
      } else if (cleanKey.includes('drcc')) {
        normalized.drccAccepted = cleanVal;
      } else if (cleanKey === 'logo' || cleanKey.includes('logo image') || cleanKey.includes('logo url')) {
        normalized.logo = cleanVal;
      } else if (cleanKey.includes('banner') || cleanKey.includes('cover')) {
        normalized.banner = cleanVal;
      } else if (cleanKey.includes('brochure') || cleanKey.includes('prospectus')) {
        normalized.brochureUrl = cleanVal;
      } else if (cleanKey.includes('gallery')) {
        normalized.galleryUrls = cleanVal;
      } else if (cleanKey.includes('popular primary course') || cleanKey.includes('popular course')) {
        normalized.defaultCourseFeatured = cleanVal;
      } else if (cleanKey.includes('featured')) {
        normalized.featured = cleanVal;
      } else if (cleanKey.includes('verified')) {
        normalized.verified = cleanVal;
      } else if (cleanKey.includes('status')) {
        normalized.status = cleanVal;
      } else if (cleanKey.includes('seo title')) {
        normalized.seoTitle = cleanVal;
      } else if (cleanKey.includes('seo desc')) {
        normalized.seoDescription = cleanVal;
      } else if (cleanKey.includes('seo keyword')) {
        normalized.seoKeywords = cleanVal;
      } else if (cleanKey.includes('bihar student credit card') || cleanKey.includes('bihar credit card')) {
        normalized.defaultCourseBiharCreditCard = cleanVal;
      } else if (cleanKey.includes('student credit card state') || cleanKey.includes('credit card state')) {
        normalized.defaultCourseCreditCardStates = cleanVal;
      } else if (cleanKey.includes('student credit card note') || cleanKey.includes('credit card note')) {
        normalized.defaultCourseCreditCardNote = cleanVal;
      } else if (cleanKey.includes('student credit card') || cleanKey.includes('credit card available')) {
        normalized.defaultCourseCreditCard = cleanVal;
      } else if (cleanKey.includes('course stream') || cleanKey.includes('course category') || cleanKey.includes('primary course stream')) {
        normalized.defaultCourseCategory = cleanVal;
      } else if (cleanKey.includes('course name') || cleanKey.includes('primary course')) {
        normalized.defaultCourseName = cleanVal;
      } else if (cleanKey.includes('course level') || cleanKey.includes('degree') || cleanKey.includes('level')) {
        normalized.defaultCourseLevel = cleanVal;
      } else if (cleanKey.includes('course duration') || cleanKey.includes('duration')) {
        normalized.defaultCourseDuration = cleanVal;
      } else if (cleanKey.includes('annual fee') || cleanKey.includes('course fee') || cleanKey.includes('fees')) {
        normalized.defaultCourseFees = cleanVal;
      } else if (cleanKey.includes('seat') || cleanKey.includes('intake')) {
        normalized.defaultCourseSeats = cleanVal;
      } else if (cleanKey.includes('eligibility')) {
        normalized.defaultCourseEligibility = cleanVal;
      } else {
        normalized[rawKey] = cleanVal;
      }
    }

    // If spreadsheet only provides District and leaves City blank, use District as City fallback
    if (!normalized.city && normalized.district) {
      normalized.city = normalized.district;
    }

    return normalized;
  }

  /**
   * Constructs a typed, sanitized college record ready for Prisma operations.
   */
  buildSanitizedCollegeData(
    row: Record<string, any>,
    candidateSlug?: string,
    existingMatch?: {
      id: string;
      slug: string;
      stateId?: string | null;
      districtId?: string | null;
    } | null,
    stateId?: string,
    districtId?: string,
  ) {
    const collegeName = (row.name || row.collegeName || '').toString().trim();
    const city = (row.city || '').toString().trim();
    const state = (row.state || '').toString().trim();

    // Map ownership tolerant
    let ownership: CollegeOwnership = CollegeOwnership.PRIVATE;
    if (row.ownership) {
      const oStr = String(row.ownership).trim().toUpperCase();
      if (oStr.includes('GOV') || (oStr.includes('PUBLIC') && !oStr.includes('PRIVATE'))) {
        ownership = CollegeOwnership.GOVERNMENT;
      } else if (oStr.includes('TRUST')) {
        ownership = CollegeOwnership.TRUST;
      } else if (oStr.includes('PUBLIC_PRIVATE') || oStr.includes('PPP')) {
        ownership = CollegeOwnership.PUBLIC_PRIVATE;
      } else {
        ownership = CollegeOwnership.PRIVATE;
      }
    }

    // Map type tolerant
    let type: CollegeType = CollegeType.PRIVATE;
    if (row.type) {
      const tStr = String(row.type).trim().toUpperCase();
      if (tStr.includes('GOV')) {
        type = CollegeType.GOVERNMENT;
      } else if (tStr.includes('DEEMED')) {
        type = CollegeType.DEEMED;
      } else if (tStr.includes('AUTO')) {
        type = CollegeType.AUTONOMOUS;
      } else {
        type = CollegeType.PRIVATE;
      }
    }

    // Map status tolerant
    let status: CollegeStatus = CollegeStatus.PUBLISHED;
    if (row.status) {
      const sStr = String(row.status).trim().toUpperCase();
      if (sStr.includes('DRAFT')) {
        status = CollegeStatus.DRAFT;
      } else if (sStr.includes('ARCHIV')) {
        status = CollegeStatus.ARCHIVED;
      } else {
        status = CollegeStatus.PUBLISHED;
      }
    }

    // Map CourseLevel tolerant
    let courseLevel: CourseLevel = CourseLevel.UG;
    if (row.defaultCourseLevel) {
      const lStr = String(row.defaultCourseLevel).trim().toUpperCase();
      if (lStr.includes('PG') || lStr.includes('POST') || lStr.includes('MASTER')) {
        courseLevel = CourseLevel.PG;
      } else if (lStr.includes('DIP')) {
        courseLevel = CourseLevel.DIPLOMA;
      } else if (lStr.includes('CERT')) {
        courseLevel = CourseLevel.CERTIFICATE;
      } else if (lStr.includes('PHD') || lStr.includes('DOCTOR')) {
        courseLevel = CourseLevel.PHD;
      } else if (lStr.includes('INTEG')) {
        courseLevel = CourseLevel.INTEGRATED;
      } else {
        courseLevel = CourseLevel.UG;
      }
    }

    const slug = candidateSlug || this.generateSlug(collegeName, city);
    const galleryUrls = this.parseStringArray(row.galleryUrls);
    const placementPercentage = this.parseNumber(row.placementPercentage);
    const rating = this.parseNumber(row.rating);

    return {
      name: collegeName,
      slug: existingMatch ? existingMatch.slug : slug,
      existingId: existingMatch ? existingMatch.id : undefined,
      city,
      district: row.district ? String(row.district).trim() : undefined,
      state,
      stateId: stateId || (existingMatch?.stateId ? existingMatch.stateId : undefined),
      districtId: districtId || (existingMatch?.districtId ? existingMatch.districtId : undefined),
      establishedYear: this.parseNumber(row.establishedYear),
      ownership,
      type,
      university: row.university ? String(row.university).trim() : undefined,
      accreditation: row.accreditation ? String(row.accreditation).trim() : undefined,
      approvals: this.parseStringArray(row.approvals),
      ranking: this.parseNumber(row.ranking),
      nirfRanking: this.parseNumber(row.nirfRanking),
      naacGrade: row.naacGrade ? String(row.naacGrade).trim() : undefined,
      rating: rating ?? 4.2,
      shortDescription: row.shortDescription ? String(row.shortDescription).trim() : undefined,
      fullDescription: row.fullDescription ? String(row.fullDescription).trim() : undefined,
      address: row.address ? String(row.address).trim() : undefined,
      pincode: row.pincode ? String(row.pincode).trim() : undefined,
      latitude: this.parseNumber(row.latitude),
      longitude: this.parseNumber(row.longitude),
      website: row.website ? String(row.website).trim() : undefined,
      email: row.email ? String(row.email).trim() : undefined,
      phone: row.phone ? String(row.phone).trim() : undefined,
      whatsapp: row.whatsapp ? String(row.whatsapp).trim() : undefined,
      contactPerson: row.contactPerson ? String(row.contactPerson).trim() : undefined,
      applicationFee: this.parseNumber(row.applicationFee),
      campusArea: row.campusArea ? String(row.campusArea).trim() : undefined,
      recognitionSummary: row.recognitionSummary ? String(row.recognitionSummary).trim() : undefined,
      rankingHighlights: this.parseJsonValue<any[]>(row.rankingHighlights, 'array'),
      admissionProcess: row.admissionProcess ? String(row.admissionProcess).trim() : undefined,
      eligibilitySummary: row.eligibilitySummary ? String(row.eligibilitySummary).trim() : undefined,
      acceptedExams: this.parseStringArray(row.acceptedExams),
      importantDates: this.parseJsonValue<any[]>(row.importantDates, 'array'),
      cutoffHighlights: row.cutoffHighlights ? String(row.cutoffHighlights).trim() : undefined,
      scholarshipDetails: this.parseJsonValue<any[]>(row.scholarshipDetails, 'array'),
      relatedTags: this.parseStringArray(row.relatedTags),
      reviewBreakdown: this.parseJsonValue<Record<string, any>>(row.reviewBreakdown, 'object'),
      faqs: this.parseJsonValue<any[]>(row.faqs, 'array'),
      feeStructureNote: row.feeStructureNote ? String(row.feeStructureNote).trim() : undefined,
      oneTimeFees: row.oneTimeFees ? String(row.oneTimeFees).trim() : undefined,
      placementPercentage,
      highestPackage: this.parseNumber(row.highestPackage),
      averagePackage: this.parseNumber(row.averagePackage),
      medianPackage: this.parseNumber(row.medianPackage),
      totalRecruiters: this.parseNumber(row.totalRecruiters),
      totalOffers: this.parseNumber(row.totalOffers),
      internationalHighestPackage: this.parseNumber(row.internationalHighestPackage),
      internshipSupport: row.internshipSupport ? String(row.internshipSupport).trim() : undefined,
      placementSectors: this.parseStringArray(row.placementSectors),
      placementStats: this.parseJsonValue<any[]>(row.placementStats, 'array'),
      placementCompanies: this.parseStringArray(row.placementCompanies),
      placementInfo: row.placementInfo ? String(row.placementInfo).trim() : undefined,
      placementYear: row.placementYear ? String(row.placementYear).trim() : '2024-2025',
      hostelAvailable: this.parseBoolean(
        row.hostelAvailable || row.boysHostelAvailable || row.girlsHostelAvailable,
      ),
      boysHostelAvailable: this.parseBoolean(row.boysHostelAvailable),
      girlsHostelAvailable: this.parseBoolean(row.girlsHostelAvailable),
      hostelFee: row.hostelFee ? String(row.hostelFee).trim() : undefined,
      hostelOverview: row.hostelOverview ? String(row.hostelOverview).trim() : undefined,
      hostelSecurityDeposit: row.hostelSecurityDeposit ? String(row.hostelSecurityDeposit).trim() : undefined,
      boysHostelCapacity: this.parseNumber(row.boysHostelCapacity),
      girlsHostelCapacity: this.parseNumber(row.girlsHostelCapacity),
      hostelRoomTypes: this.parseJsonValue<any[]>(row.hostelRoomTypes, 'array'),
      hostelFacilities: this.parseStringArray(row.hostelFacilities),
      messInfo: row.messInfo ? String(row.messInfo).trim() : undefined,
      otherFacilities: this.parseStringArray(row.otherFacilities),
      transportAvailable: this.parseBoolean(row.transportAvailable),
      transportDetails: row.transportDetails ? String(row.transportDetails).trim() : undefined,
      scholarshipAvailable: this.parseBoolean(row.scholarshipAvailable),
      drccAccepted:
        this.parseBoolean(row.drccAccepted) ||
        this.parseBoolean(row.defaultCourseBiharCreditCard),
      academicResources: this.parseJsonValue<any[]>(row.academicResources, 'array'),
      campusVideoUrl: row.campusVideoUrl ? String(row.campusVideoUrl).trim() : undefined,
      campusVideos: this.parseJsonValue<any[]>(row.campusVideos, 'array'),
      logo: row.logo ? String(row.logo).trim() : undefined,
      banner: row.banner ? String(row.banner).trim() : undefined,
      brochureUrl: row.brochureUrl ? String(row.brochureUrl).trim() : undefined,
      galleryUrls,
      featured: this.parseBoolean(row.featured),
      verified: this.parseBoolean(row.verified),
      status,
      seoTitle: row.seoTitle ? String(row.seoTitle).trim() : `${collegeName} Admissions, Fees & Placements`,
      seoDescription: row.seoDescription ? String(row.seoDescription).trim() : `Information about ${collegeName}, ${city}, ${state}.`,
      seoKeywords: this.parseStringArray(row.seoKeywords),
      defaultCourse: row.defaultCourseName
        ? (() => {
            const drccFlag =
              this.parseBoolean(row.drccAccepted) ||
              this.parseBoolean(row.defaultCourseBiharCreditCard);
            const ccStates = normalizeStudentCreditCardStates(
              row.defaultCourseCreditCardStates,
              drccFlag,
            );
            const ccAvail =
              this.parseBoolean(row.defaultCourseCreditCard) ||
              drccFlag ||
              ccStates.length > 0;
            const rawCat = row.defaultCourseCategory
              ? String(row.defaultCourseCategory).trim().toUpperCase().replace(/[\s-]+/g, '_')
              : '';
            const mappedCat =
              rawCat === 'SCIENCES'
                ? CourseCategory.SCIENCE
                : rawCat === 'HOMEOPATH' || rawCat === 'HOMOEOPATHY'
                  ? CourseCategory.HOMEOPATHY
                  : rawCat === 'HOSPITALITY'
                    ? CourseCategory.HOTEL_MANAGEMENT
                    : Object.values(CourseCategory).includes(rawCat as CourseCategory)
                      ? (rawCat as CourseCategory)
                      : undefined;
            return {
              name: String(row.defaultCourseName).trim(),
              category: mappedCat,
              level: courseLevel,
              duration: row.defaultCourseDuration ? String(row.defaultCourseDuration).trim() : '4 Years',
              totalFees: this.parseNumber(row.defaultCourseFees),
              seats: this.parseNumber(row.defaultCourseSeats),
              eligibility: row.defaultCourseEligibility ? String(row.defaultCourseEligibility).trim() : undefined,
              studentCreditCardAvailable: ccAvail,
              studentCreditCardStates: ccStates,
              studentCreditCardNote: row.defaultCourseCreditCardNote
                ? String(row.defaultCourseCreditCardNote).trim()
                : undefined,
              featured: this.parseBoolean(row.defaultCourseFeatured),
            };
          })()
        : undefined,
    };
  }

  /**
   * Generates a complete production import template with sample data and guidelines.
   */
  generateTemplate(format: 'csv' | 'xlsx' = 'xlsx'): {
    buffer: Buffer;
    filename: string;
    contentType: string;
  } {
    const headers = TEMPLATE_COLUMNS.map((c) => c.label);

    // Sample rows demonstrating valid data
    const sampleRow1: Record<string, string> = {};
    const sampleRow2: Record<string, string> = {};
    TEMPLATE_COLUMNS.forEach((c) => {
      sampleRow1[c.label] = c.example;
    });

    sampleRow2['College Name *'] = 'BITS Pilani - Birla Institute of Technology & Science';
    sampleRow2['City *'] = 'Pilani';
    sampleRow2['District (Optional)'] = 'Jhunjhunu';
    sampleRow2['State *'] = 'Rajasthan';
    sampleRow2['Established Year'] = '1964';
    sampleRow2['Ownership (GOVERNMENT/PRIVATE/TRUST/PUBLIC_PRIVATE)'] = 'PRIVATE';
    sampleRow2['Type (GOVERNMENT/PRIVATE/DEEMED/AUTONOMOUS)'] = 'DEEMED';
    sampleRow2['Affiliated University'] = 'BITS Pilani Deemed to be University';
    sampleRow2['Accreditation'] = 'NAAC A, UGC';
    sampleRow2['Approvals (Comma Separated)'] = 'UGC, AICTE';
    sampleRow2['Ranking'] = '25';
    sampleRow2['NIRF Ranking'] = '20';
    sampleRow2['NAAC Grade'] = 'A';
    sampleRow2['Rating (0-5)'] = '4.8';
    sampleRow2['Short Description'] =
      'Premier private deemed institute of higher education and research in India.';
    sampleRow2['Full Description'] =
      'Birla Institute of Technology and Science, Pilani is an all-India institute for higher education.';
    sampleRow2['Address'] = 'Vidya Vihar, Pilani';
    sampleRow2['Pincode'] = '333031';
    sampleRow2['Official Website'] = 'https://www.bits-pilani.ac.in';
    sampleRow2['Official Email'] = 'admissions@pilani.bits-pilani.ac.in';
    sampleRow2['Phone'] = '+91 1596 242205';
    sampleRow2['WhatsApp'] = '+91 9829000000';
    sampleRow2['Contact Person'] = 'Registrar';
    sampleRow2['Application Fee (INR)'] = '3400';
    sampleRow2['Placement Percentage (%)'] = '94.0';
    sampleRow2['Highest Package (LPA)'] = '60.75';
    sampleRow2['Average Package (LPA)'] = '19.8';
    sampleRow2['Median Package (LPA)'] = '18.0';
    sampleRow2['Placement Companies (Comma Separated)'] =
      'McKinsey, Apple, Google, Microsoft, Qualcomm, Uber';
    sampleRow2['Placement Summary'] =
      'Outstanding 94% placement with top multinational recruiters.';
    sampleRow2['Placement Year / Session'] = '2024-2025';
    sampleRow2['Hostel Available (YES/NO)'] = 'YES';
    sampleRow2['Boys Hostel Available (YES/NO)'] = 'YES';
    sampleRow2['Girls Hostel Available (YES/NO)'] = 'YES';
    sampleRow2['Annual Hostel Fee'] = '₹75,000–₹1,10,000/yr';
    sampleRow2['Hostel Facilities (Comma Separated)'] =
      'High-Speed Wi-Fi, Single/Double Rooms, Modern Mess, 24/7 Power Backup';
    sampleRow2['Mess / Food Details'] =
      'Multiple student-run messes with vegetarian and non-vegetarian selections';
    sampleRow2['Other Facilities (Comma Separated)'] =
      'Library, Sports Arena, Innovation Center, Student Activity Center';
    sampleRow2['Transport Available (YES/NO)'] = 'YES';
    sampleRow2['Scholarship Available (YES/NO)'] = 'YES';
    sampleRow2['DRCC Accepted (YES/NO)'] = 'YES';
    sampleRow2['Logo Image URL'] =
      'https://images.unsplash.com/photo-1592280771190-3e2e4d571952?w=200&q=80';
    sampleRow2['Cover / Banner URL'] =
      'https://images.unsplash.com/photo-1562774053-701939374585?w=1200&q=80';
    sampleRow2['Brochure URL'] =
      'https://documents.example.com/brochures/bits-pilani-prospectus.pdf';
    sampleRow2['Gallery URLs (Comma or Semicolon Separated)'] =
      'https://images.unsplash.com/photo-1523050854058-8df90110c9f1?w=800;https://images.unsplash.com/photo-1541339907198-e08756dedf3f?w=800';
    sampleRow2['Featured College (YES/NO)'] = 'YES';
    sampleRow2['Verified College (YES/NO)'] = 'YES';
    sampleRow2['Status (PUBLISHED/DRAFT/ACTIVE)'] = 'PUBLISHED';
    sampleRow2['SEO Title'] = 'BITS Pilani Admissions, Cutoff, Fees, Placements';
    sampleRow2['SEO Description'] =
      'Explore BITS Pilani admissions, BITSAT eligibility, programs, fees, and top salary packages.';
    sampleRow2['SEO Keywords (Comma Separated)'] =
      'BITS Pilani, BITSAT, BTech BITS, Top Private Engineering College';
    sampleRow2['Latitude'] = '28.3639';
    sampleRow2['Longitude'] = '75.5870';
    sampleRow2['Campus Area'] = '328 Acres';
    sampleRow2['Recognition Summary'] = 'Institute of Eminence (Govt of India), UGC, NAAC A Grade';
    sampleRow2['Ranking Highlights (JSON Array)'] =
      '[{"agency":"NIRF","rank":"20","year":"2025","category":"Engineering"},{"agency":"QS Asia","rank":"215","year":"2025","category":"Overall"}]';
    sampleRow2['Admission Process'] =
      '1. Appear for BITSAT Computer-Based Test. 2. Apply with 12th marks & campus/branch preferences. 3. Accept iteration offer.';
    sampleRow2['Eligibility Summary'] =
      'Minimum 75% aggregate in Physics, Chemistry & Mathematics with at least 60% in each subject and valid BITSAT score.';
    sampleRow2['Accepted Exams (Comma Separated)'] = 'BITSAT, GATE, CAT';
    sampleRow2['Important Dates (JSON Array)'] =
      '[{"event":"BITSAT Session 1","date":"20 May 2026","status":"Upcoming"},{"event":"Iteration 1 Result","date":"05 Jul 2026","status":"Scheduled"}]';
    sampleRow2['Cutoff Highlights'] =
      'BITSAT CSE Pilani campus cutoff ~327/390 in final iteration.';
    sampleRow2['Scholarship Details (JSON Array)'] =
      '[{"title":"BITS Merit & Merit-Cum-Need","criteria":"Top 1%-10% CGPA holders","benefit":"15% to 100% Tuition Fee Waiver"}]';
    sampleRow2['Related Tags (Comma Separated)'] = 'Institute of Eminence, Zero Attendance Policy, Top Private Engineering';
    sampleRow2['Review Breakdown (JSON Object)'] =
      '{"academics":4.9,"faculty":4.8,"infrastructure":4.8,"placements":4.9,"hostel":4.6}';
    sampleRow2['College FAQs (JSON Array)'] =
      '[{"question":"Is hostel compulsory at BITS Pilani?","answer":"Yes, BITS Pilani is a fully residential campus and all students reside in on-campus hostels."}]';
    sampleRow2['Fee Structure Note'] =
      'Includes semester tuition, student union, and winter/summer term charges as applicable.';
    sampleRow2['One-Time Admission Fees'] = '₹57,100 (Admission Fee + Caution Deposit)';
    sampleRow2['Hostel Overview'] =
      '11 Boys Bhawans and 1 large Girls Bhawan (Meera Bhawan) with high-speed LAN, lawns, and student cooperative stores.';
    sampleRow2['Hostel Security Deposit'] = '₹10,000 (Included in Caution Money)';
    sampleRow2['Boys Hostel Capacity (Beds)'] = '3600';
    sampleRow2['Girls Hostel Capacity (Beds)'] = '1200';
    sampleRow2['Hostel Room Types (JSON Array)'] =
      '[{"roomType":"Single Seater Room","acType":"Non-AC / Cooler","annualFee":"₹75,000","notes":"Spacious single room from 2nd year onwards"}]';
    sampleRow2['Transport / Connectivity Details'] =
      'Loharu Railway Junction is 24 km away; regular buses connect Pilani to Delhi (220 km) & Jaipur (210 km).';
    sampleRow2['Total Recruiters'] = '380';
    sampleRow2['Total Offers'] = '1450';
    sampleRow2['International Highest Package (LPA)'] = '135.0';
    sampleRow2['Internship Support Details'] =
      'Two Practice School (PS-I & PS-II) paid industry internships guaranteed for every student without an interview.';
    sampleRow2['Placement Sectors (Comma Separated)'] = 'Software & AI, FinTech, Management Consulting, Semiconductors';
    sampleRow2['Year-wise Placement Stats (JSON Array)'] =
      '[{"year":"2024-25","placementRate":"94.0%","highestPackage":"60.75 LPA","averagePackage":"19.8 LPA","companiesVisited":"380"}]';
    sampleRow2['Academic Resources / Study Materials (JSON Array)'] =
      '[{"title":"BITS Pilani Academic Bulletin","type":"Prospectus","fileUrl":"https://documents.example.com/bits-bulletin.pdf","description":"Course credits & Practice School guide"}]';
    sampleRow2['Featured Campus Video URL'] = 'https://www.youtube.com/watch?v=ScMzIvxBSi4';
    sampleRow2['Campus Videos Playlist (JSON Array)'] =
      '[{"title":"Life at BITS Pilani Bhawans","videoUrl":"https://www.youtube.com/watch?v=ScMzIvxBSi4","category":"Student Life"}]';
    sampleRow2['Primary Course Name'] = 'B.E. Computer Science';
    sampleRow2['Course Level (UG/PG/DIPLOMA)'] = 'UG';
    sampleRow2['Course Duration'] = '4 Years';
    sampleRow2['Total Course Fees (INR)'] = '2100000';
    sampleRow2['Intake / Seats'] = '180';
    sampleRow2['Course Eligibility'] =
      'Class 12 with 75% aggregate in PCM and valid BITSAT score';
    sampleRow2['Primary Course Stream / Category'] = 'ENGINEERING';
    sampleRow2['Student Credit Card Available (YES/NO)'] = 'YES';
    sampleRow2['Bihar Student Credit Card Yojana (YES/NO)'] = 'YES';
    sampleRow2['Student Credit Card States (Comma Separated)'] = 'Bihar, West Bengal, Jharkhand';
    sampleRow2['Student Credit Card Note'] = 'Eligible under Bihar Student Credit Card Yojana (DRCC) & State Loan Schemes';
    sampleRow2['Popular Primary Course (YES/NO)'] = 'YES';

    if (format === 'csv') {
      const ws = XLSX.utils.json_to_sheet([sampleRow1, sampleRow2], {
        header: headers,
      });
      const csv = XLSX.utils.sheet_to_csv(ws);
      // Prepend UTF-8 BOM so Excel opens it with proper encoding
      const buffer = Buffer.concat([
        Buffer.from([0xef, 0xbb, 0xbf]),
        Buffer.from(csv, 'utf8'),
      ]);
      return {
        buffer,
        filename: `swayam_colleges_bulk_template_${Date.now()}.csv`,
        contentType: 'text/csv; charset=utf-8',
      };
    }

    // Format is Excel (.xlsx)
    const wb = XLSX.utils.book_new();
    const wsTemplate = XLSX.utils.json_to_sheet([sampleRow1, sampleRow2], {
      header: headers,
    });

    // Set auto column widths
    wsTemplate['!cols'] = TEMPLATE_COLUMNS.map((c) => ({
      wch: Math.max(c.key.length, c.label.length, c.example.length, 18),
    }));

    XLSX.utils.book_append_sheet(wb, wsTemplate, 'Colleges Import Template');

    // Guidelines sheet
    const guidelines = TEMPLATE_COLUMNS.map((c, i) => ({
      'S.No': i + 1,
      'Column Key': c.key,
      'Field Name': c.label,
      Required: c.required ? 'YES (MANDATORY)' : 'NO (OPTIONAL)',
      'Allowed Values / Format':
        c.key === 'ownership'
          ? 'PRIVATE, GOVERNMENT, TRUST, PUBLIC_PRIVATE'
          : c.key === 'type'
            ? 'PRIVATE, GOVERNMENT, DEEMED, AUTONOMOUS'
            : c.key === 'status'
              ? 'PUBLISHED, DRAFT, ACTIVE'
              : c.key === 'defaultCourseLevel'
                ? 'UG, PG, DIPLOMA, CERTIFICATE, PHD, INTEGRATED'
                : c.key === 'defaultCourseCategory'
                  ? Object.values(CourseCategory).join(', ')
                  : c.key.includes('Available') ||
                      c.key === 'drccAccepted' ||
                      c.key === 'featured' ||
                      c.key === 'verified' ||
                      c.key === 'defaultCourseCreditCard' ||
                      c.key === 'defaultCourseBiharCreditCard' ||
                      c.key === 'defaultCourseFeatured'
                  ? 'YES, NO, true, false, 1, 0'
                  : [
                        'rankingHighlights',
                        'importantDates',
                        'scholarshipDetails',
                        'faqs',
                        'hostelRoomTypes',
                        'placementStats',
                        'academicResources',
                        'campusVideos',
                      ].includes(c.key)
                    ? 'Valid JSON Array [...] (see Example Value)'
                    : c.key === 'reviewBreakdown'
                      ? 'Valid JSON Object {...} (see Example Value)'
                      : 'Text, Numbers, or URLs as indicated',
      'Example Value': c.example,
    }));

    const wsGuidelines = XLSX.utils.json_to_sheet(guidelines);
    wsGuidelines['!cols'] = [
      { wch: 6 },
      { wch: 22 },
      { wch: 30 },
      { wch: 18 },
      { wch: 40 },
      { wch: 35 },
    ];
    XLSX.utils.book_append_sheet(
      wb,
      wsGuidelines,
      'Guidelines & Allowed Values',
    );

    const buffer = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });
    return {
      buffer,
      filename: `swayam_colleges_bulk_template_${Date.now()}.xlsx`,
      contentType:
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    };
  }

  /**
   * Parse uploaded file buffer (CSV or XLSX) into raw row objects.
   */
  parseFileBuffer(buffer: Buffer): any[] {
    try {
      const wb = XLSX.read(buffer, { type: 'buffer', cellDates: true });
      const firstSheetName = wb.SheetNames[0];
      if (!firstSheetName) {
        throw new BadRequestException(
          'The uploaded file does not contain any sheets.',
        );
      }
      const ws = wb.Sheets[firstSheetName];
      const rows: any[] = XLSX.utils.sheet_to_json(ws, { defval: '' });
      // Filter out trailing empty rows where all cells are blank or whitespace
      return rows.filter((r) => {
        if (!r || typeof r !== 'object') return false;
        return Object.values(r).some(
          (val) => val !== null && val !== undefined && String(val).trim() !== '',
        );
      });
    } catch (err: any) {
      throw new BadRequestException(
        `Failed to parse file: ${err.message || 'Invalid format'}`,
      );
    }
  }

  /**
   * Matches raw state string against registered State master records in database.
   */
  matchState(
    rawState: string,
    states: Array<{ id: string; name: string; code: string }>,
  ): { id: string; name: string; code: string } | null {
    if (!rawState || !rawState.trim()) return null;
    const clean = rawState.trim().toLowerCase();
    const alpha = clean.replace(/[^a-z0-9]/g, '');

    // 1. Exact case-insensitive name match
    const byName = states.find((s) => s.name.trim().toLowerCase() === clean);
    if (byName) return byName;

    // 2. Exact code match (e.g. MH, DL, KA, TN, UP, RJ)
    const byCode = states.find(
      (s) => s.code.trim().toUpperCase() === clean.toUpperCase(),
    );
    if (byCode) return byCode;

    // 3. Alphanumeric match (ignoring spaces & punctuation, e.g. "Jammu & Kashmir")
    const byAlpha = states.find(
      (s) => s.name.toLowerCase().replace(/[^a-z0-9]/g, '') === alpha,
    );
    if (byAlpha) return byAlpha;

    // 4. Known aliases & variants
    const STATE_ALIASES: Record<string, string> = {
      delhinct: 'DL',
      nctofdelhi: 'DL',
      nctdelhi: 'DL',
      newdelhi: 'DL',
      orissa: 'OD',
      pondicherry: 'PY',
      uttaranchal: 'UK',
      jammuandkashmir: 'JK',
      jammukashmir: 'JK',
      andamanandnicobar: 'AN',
      andamanandnicobarislands: 'AN',
      dadraandnagarhaveli: 'DH',
      damandiu: 'DH',
    };
    if (STATE_ALIASES[alpha]) {
      const targetCode = STATE_ALIASES[alpha];
      const byAlias = states.find((s) => s.code === targetCode);
      if (byAlias) return byAlias;
    }

    // 5. StartsWith / Includes
    const byPrefix = states.find(
      (s) =>
        s.name.toLowerCase().startsWith(clean) ||
        clean.startsWith(s.name.toLowerCase()),
    );
    if (byPrefix) return byPrefix;

    return null;
  }

  /**
   * Matches raw city string against registered District master records in database.
   */
  /**
   * Normalizes regional Indian directional spellings and district punctuation
   * so variants like "Pashchim Champaran" match "West Champaran (Bettiah)".
   */
  private normalizeDistrictText(value: string): string {
    return value
      .toLowerCase()
      .replace(/[()[\]{}\/,._-]+/g, ' ')
      .replace(/\b(district|dist)\b/g, ' ')
      .replace(/\b(pashchim|paschim|pashchimi|paschimi)\b/g, 'west')
      .replace(/\b(purbi|poorvi|purba|poorv|purva)\b/g, 'east')
      .replace(/\b(uttar|uttara)\b/g, 'north')
      .replace(/\b(dakshin|dakshina)\b/g, 'south')
      .replace(/\bmadhya\b/g, 'central')
      .replace(/\bpanchmahal\b/g, 'panch mahals')
      .replace(/\bbengaluru\b|\bbangalore\b/g, 'bengaluru')
      .replace(/\bgurugram\b|\bgurgaon\b/g, 'gurugram')
      .replace(/\bpondicherry\b|\bpuducherry\b/g, 'puducherry')
      .replace(/\ballahabad\b|\bprayagraj\b/g, 'prayagraj')
      .replace(/\bfaizabad\b|\bayodhya\b/g, 'ayodhya')
      .replace(/\bhoshangabad\b|\bnarmadapuram\b/g, 'narmadapuram')
      .replace(/\s+/g, ' ')
      .trim();
  }

  /**
   * Extracts normalized comparison keys for a registered district record,
   * including both main name and parenthetical headquarters/city names.
   */
  private extractDistrictVariants(name: string): string[] {
    const variants = new Set<string>();
    const addVariant = (raw: string) => {
      const normalized = this.normalizeDistrictText(raw);
      if (normalized) variants.add(normalized);
    };

    addVariant(name);
    const parenMatches = name.match(/\(([^)]+)\)/g) || [];
    for (const block of parenMatches) {
      const inner = block.slice(1, -1);
      inner.split(/[/,;]+/).forEach((part) => addVariant(part));
    }
    const mainWithoutParens = name.replace(/\([^)]*\)/g, ' ');
    addVariant(mainWithoutParens);

    return Array.from(variants);
  }

  private levenshteinDistance(a: string, b: string): number {
    if (a === b) return 0;
    if (!a.length) return b.length;
    if (!b.length) return a.length;

    const prev = Array.from({ length: b.length + 1 }, (_, i) => i);
    const curr = new Array<number>(b.length + 1);

    for (let i = 1; i <= a.length; i++) {
      curr[0] = i;
      for (let j = 1; j <= b.length; j++) {
        const cost = a[i - 1] === b[j - 1] ? 0 : 1;
        curr[j] = Math.min(curr[j - 1] + 1, prev[j] + 1, prev[j - 1] + cost);
      }
      for (let j = 0; j <= b.length; j++) prev[j] = curr[j];
    }
    return prev[b.length];
  }

  matchDistrict(
    rawCity: string,
    matchedState: { id: string; name: string; code: string } | null,
    districts: Array<{
      id: string;
      name: string;
      code: string | null;
      stateId: string;
    }>,
  ): {
    matched: boolean;
    district?: {
      id: string;
      name: string;
      code: string | null;
      stateId: string;
    };
    otherStateMatched?: boolean;
    message?: string;
  } {
    if (!rawCity || !rawCity.trim()) {
      return { matched: false, message: 'City is required.' };
    }
    const clean = rawCity.trim().toLowerCase();
    const normalizedInput = this.normalizeDistrictText(rawCity);
    const alpha = normalizedInput.replace(/[^a-z0-9]/g, '') || clean.replace(/[^a-z0-9]/g, '');

    const CITY_DISTRICT_ALIASES: Record<string, string> = {
      pilani: 'jhunjhunu',
      mumbai: 'mumbai',
      bombay: 'mumbai',
      calcutta: 'kolkata',
      kolkata: 'kolkata',
      madras: 'chennai',
      chennai: 'chennai',
      bengaluru: 'bengaluru',
      bangalore: 'bengaluru',
      gurgaon: 'gurugram',
      gurugram: 'gurugram',
      noida: 'gautam buddha nagar',
      greaternoida: 'gautam buddha nagar',
      delhi: 'new delhi',
      newdelhi: 'new delhi',
      centraldelhi: 'central delhi',
      southdelhi: 'south delhi',
      northdelhi: 'north delhi',
      cochin: 'ernakulam',
      kochi: 'ernakulam',
      trivandrum: 'thiruvananthapuram',
      allahabad: 'prayagraj',
      prayagraj: 'prayagraj',
      varanasi: 'varanasi',
      kashi: 'varanasi',
      banaras: 'varanasi',
      baroda: 'vadodara',
      vadodara: 'vadodara',
      mysore: 'mysuru',
      mysuru: 'mysuru',
      mangalore: 'dakshina kannada',
      mangaluru: 'dakshina kannada',
      belgaum: 'belagavi',
      gulbarga: 'kalaburagi',
      hubli: 'dharwad',
      dharwad: 'dharwad',
      jamshedpur: 'east singhbhum',
      purbisinghbhum: 'east singhbhum',
      pashchimsinghbhum: 'west singhbhum',
      paschimsinghbhum: 'west singhbhum',
      dhanbad: 'dhanbad',
      bokaro: 'bokaro',
      deoghar: 'deoghar',
      pune: 'pune',
      jaipur: 'jaipur',
      patna: 'patna',
      ranchi: 'ranchi',
      hyderabad: 'hyderabad',
      ahmedabad: 'ahmedabad',
      lucknow: 'lucknow',
      chandigarh: 'chandigarh',
      mohali: 'sas nagar',
      sasnagar: 'sas nagar',
      sahibzadaajitsinghnagar: 'sas nagar',
      ropar: 'rupnagar',
      phagwara: 'kapurthala',
      siliguri: 'darjeeling',
      durgapur: 'paschim bardhaman',
      asansol: 'paschim bardhaman',
      howrah: 'howrah',
      haora: 'howrah',
      coochbehar: 'koch bihar',
      kochbihar: 'koch bihar',
      burdwan: 'purba bardhaman',
      midnapore: 'paschim medinipur',
    };

    const candidateDistricts = matchedState
      ? districts.filter((d) => d.stateId === matchedState.id)
      : districts;

    // 1. Exact raw name match in state
    const exactMatch = candidateDistricts.find(
      (d) => d.name.trim().toLowerCase() === clean,
    );
    if (exactMatch) return { matched: true, district: exactMatch };

    // 2. Normalized & parenthetical-variant exact match (handles "Pashchim Champaran" / "Bettiah" -> "West Champaran (Bettiah)")
    const variantMatch = candidateDistricts.find((d) => {
      const variants = this.extractDistrictVariants(d.name);
      return variants.some(
        (v) => v === normalizedInput || v.replace(/[^a-z0-9]/g, '') === alpha,
      );
    });
    if (variantMatch) return { matched: true, district: variantMatch };

    // 3. Alias match in state
    const alias = CITY_DISTRICT_ALIASES[alpha];
    if (alias) {
      const aliasAlpha = this.normalizeDistrictText(alias).replace(/[^a-z0-9]/g, '');
      const aliasMatch = candidateDistricts.find((d) =>
        this.extractDistrictVariants(d.name).some(
          (v) => v === alias || v.replace(/[^a-z0-9]/g, '') === aliasAlpha,
        ),
      );
      if (aliasMatch) return { matched: true, district: aliasMatch };
    }

    // 4. StartsWith match in state (minimum 4 chars to avoid spurious short matches)
    if (normalizedInput.length >= 4) {
      const prefixMatch = candidateDistricts.find((d) =>
        this.extractDistrictVariants(d.name).some(
          (v) => v.startsWith(normalizedInput) || normalizedInput.startsWith(v),
        ),
      );
      if (prefixMatch) return { matched: true, district: prefixMatch };
    }

    // 5. Bounded fuzzy typo match ONLY within matchedState
    if (matchedState && normalizedInput.length >= 5) {
      let bestMatch: (typeof candidateDistricts)[0] | null = null;
      let bestDist = Infinity;
      const maxDist = normalizedInput.length >= 8 ? 2 : 1;

      for (const d of candidateDistricts) {
        for (const variant of this.extractDistrictVariants(d.name)) {
          if (Math.abs(variant.length - normalizedInput.length) > maxDist) continue;
          const dist = this.levenshteinDistance(normalizedInput, variant);
          if (dist <= maxDist && dist < bestDist) {
            bestDist = dist;
            bestMatch = d;
          }
        }
      }
      if (bestMatch) return { matched: true, district: bestMatch };
    }

    // If not found in matched state, check if location matches a district in another state
    if (matchedState) {
      const globalMatch = districts.find((d) =>
        this.extractDistrictVariants(d.name).some(
          (v) => v === normalizedInput || v.replace(/[^a-z0-9]/g, '') === alpha,
        ),
      );
      if (globalMatch) {
        return {
          matched: false,
          otherStateMatched: true,
          message: `District/City "${rawCity}" belongs to another state, not ${matchedState.name}.`,
        };
      }
    }

    return {
      matched: false,
      otherStateMatched: false,
      message: `City not found: "${rawCity}" does not match any registered District/City.`,
    };
  }

  /**
   * Generates a slug from college name (and optionally city).
   */
  generateSlug(name: string, city?: string): string {
    const base = `${name} ${city || ''}`
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)+/g, '');
    return base || `college-${Date.now()}`;
  }

  /**
   * Normalize boolean value strings.
   */
  private parseBoolean(val: any): boolean {
    if (typeof val === 'boolean') return val;
    if (typeof val === 'number') return val === 1;
    if (!val) return false;
    const str = String(val).trim().toLowerCase();
    return str === 'yes' || str === 'true' || str === '1' || str === 'y';
  }

  /**
   * Normalize comma or semicolon separated array strings.
   */
  private parseStringArray(val: any): string[] {
    if (Array.isArray(val))
      return val.map((v) => String(v).trim()).filter(Boolean);
    if (!val) return [];
    return String(val)
      .split(/[,;]+/)
      .map((s) => s.trim())
      .filter(Boolean);
  }

  /**
   * Normalize numeric value.
   */
  private parseNumber(val: any): number | undefined {
    if (val === undefined || val === null || val === '') return undefined;
    if (typeof val === 'number') return isNaN(val) ? undefined : val;
    const clean = String(val).replace(/[^0-9.-]+/g, '');
    const num = parseFloat(clean);
    return isNaN(num) ? undefined : num;
  }

  /**
   * Safely parses JSON arrays or objects from spreadsheet cells.
   */
  private parseJsonValue<T>(
    val: any,
    expectedType: 'array' | 'object',
  ): T | undefined {
    if (val === undefined || val === null || val === '') return undefined;
    let parsed: any = val;
    if (typeof val === 'string') {
      const trimmed = val.trim();
      if (!trimmed) return undefined;
      try {
        parsed = JSON.parse(trimmed);
      } catch {
        return undefined;
      }
    }
    if (expectedType === 'array') {
      return Array.isArray(parsed) ? (parsed as T) : undefined;
    }
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed)
      ? (parsed as T)
      : undefined;
  }

  /**
   * Validates row data and checks existing college database records for duplication/updates.
   */
  async validateRows(rawRows: any[]): Promise<BulkValidationResult> {
    if (!Array.isArray(rawRows) || rawRows.length === 0) {
      throw new BadRequestException('No rows provided for validation.');
    }

    // Query existing colleges and master state/district records to validate and map IDs
    const [existingColleges, dbStates, dbDistricts] = await Promise.all([
      this.prisma.college.findMany({
        select: {
          id: true,
          name: true,
          slug: true,
          city: true,
          state: true,
          stateId: true,
          districtId: true,
        },
      }),
      this.prisma.state.findMany({
        select: { id: true, name: true, code: true },
      }),
      this.prisma.district.findMany({
        select: { id: true, name: true, code: true, stateId: true },
      }),
    ]);

    const slugMap = new Map<string, (typeof existingColleges)[0]>();
    const nameCityMap = new Map<string, (typeof existingColleges)[0]>();
    const alphaNameCityMap = new Map<string, (typeof existingColleges)[0]>();
    const alphaNameDistrictMap = new Map<string, (typeof existingColleges)[0]>();

    const toAlpha = (v?: string | null) =>
      (v || '').toLowerCase().replace(/[^a-z0-9]/g, '');

    for (const c of existingColleges) {
      slugMap.set(c.slug.toLowerCase(), c);
      const nameCityKey = `${c.name.trim().toLowerCase()}|${c.city.trim().toLowerCase()}`;
      nameCityMap.set(nameCityKey, c);
      const alphaName = toAlpha(c.name);
      const alphaCity = toAlpha(c.city);
      if (alphaName && alphaCity) {
        alphaNameCityMap.set(`${alphaName}|${alphaCity}`, c);
      }
      if (alphaName && c.districtId) {
        alphaNameDistrictMap.set(`${alphaName}|${c.districtId}`, c);
      }
    }

    const errors: BulkValidationRowError[] = [];
    const existingDuplicates: BulkValidationDuplicateItem[] = [];
    const previewRows: BulkValidationResult['previewRows'] = [];
    let invalidRows = 0;
    let duplicateRows = 0;
    let rowsToCreate = 0;
    let rowsToUpdate = 0;

    // Track duplicates within the uploaded file itself
    const seenInBatch = new Set<string>();

    for (let i = 0; i < rawRows.length; i++) {
      const rowIndex = i + 2; // Row number as seen in Excel (header is row 1)
      const raw = rawRows[i];
      const rowErrors: string[] = [];

      // Normalize row keys across various formats
      const row = this.normalizeRow(raw);

      const collegeName = (row.name || row.collegeName || '').toString().trim();
      const city = (row.city || '').toString().trim();
      const state = (row.state || '').toString().trim();

      // Required validations
      if (!collegeName) {
        errors.push({
          row: rowIndex,
          field: 'name',
          message: 'College name is required.',
        });
        rowErrors.push('Missing college name');
      }

      let matchedState: (typeof dbStates)[0] | null = null;
      let matchedDistrict: (typeof dbDistricts)[0] | null = null;

      if (!state) {
        errors.push({
          row: rowIndex,
          collegeName,
          field: 'state',
          message: 'State is required.',
        });
        rowErrors.push('Missing state');
      } else {
        matchedState = this.matchState(state, dbStates);
        if (!matchedState) {
          errors.push({
            row: rowIndex,
            collegeName,
            field: 'state',
            message: `State not found: "${state}" does not match any registered State.`,
          });
          rowErrors.push('State not found');
        }
      }

      const districtInput = (row.district || '').toString().trim();

      if (!city) {
        errors.push({
          row: rowIndex,
          collegeName,
          field: 'city',
          message: 'City is required.',
        });
        rowErrors.push('Missing city');
      } else {
        // Prefer explicit District column if present; otherwise resolve District from City
        const explicitDistrictMatch = districtInput
          ? this.matchDistrict(districtInput, matchedState, dbDistricts)
          : null;
        const cityDistrictMatch =
          !explicitDistrictMatch?.matched
            ? this.matchDistrict(city, matchedState, dbDistricts)
            : null;
        const effectiveMatch = explicitDistrictMatch?.matched
          ? explicitDistrictMatch
          : cityDistrictMatch?.matched
            ? cityDistrictMatch
            : explicitDistrictMatch || cityDistrictMatch;

        if (effectiveMatch?.matched && effectiveMatch.district) {
          matchedDistrict = effectiveMatch.district;
          if (!matchedState && matchedDistrict) {
            matchedState =
              dbStates.find((s) => s.id === matchedDistrict!.stateId) || null;
          }
        } else if (explicitDistrictMatch?.otherStateMatched && matchedState) {
          errors.push({
            row: rowIndex,
            collegeName,
            field: 'district',
            message:
              explicitDistrictMatch.message ||
              `District "${districtInput}" is not registered under ${matchedState.name}.`,
          });
          rowErrors.push('District state mismatch');
        } else if (!matchedState && cityDistrictMatch && !cityDistrictMatch.matched) {
          // State is missing/unrecognized and city couldn't infer a District
          errors.push({
            row: rowIndex,
            collegeName,
            field: 'city',
            message:
              cityDistrictMatch.message ||
              `City not found: "${city}" does not match any registered District/City.`,
          });
          rowErrors.push('City not found');
        }
        // Note: When matchedState IS valid and city is a non-headquarters town/city
        // (e.g., Raxaul / Bihta / Siliguri) with no District master match, keep city
        // intact and leave matchedDistrict = null (College.districtId is optional).
      }

      // Numerical range validations
      const establishedYear = this.parseNumber(row.establishedYear);
      if (
        row.establishedYear &&
        (establishedYear === undefined ||
          establishedYear < 1700 ||
          establishedYear > 2100)
      ) {
        errors.push({
          row: rowIndex,
          collegeName,
          field: 'establishedYear',
          message: 'Invalid established year (must be between 1700 and 2100).',
        });
        rowErrors.push('Invalid established year');
      }

      const placementPercentage = this.parseNumber(row.placementPercentage);
      if (
        row.placementPercentage &&
        (placementPercentage === undefined ||
          placementPercentage < 0 ||
          placementPercentage > 100)
      ) {
        errors.push({
          row: rowIndex,
          collegeName,
          field: 'placementPercentage',
          message: 'Placement percentage must be between 0 and 100.',
        });
        rowErrors.push('Invalid placement percentage');
      }

      const rating = this.parseNumber(row.rating);
      if (row.rating && (rating === undefined || rating < 0 || rating > 5)) {
        errors.push({
          row: rowIndex,
          collegeName,
          field: 'rating',
          message: 'Rating must be between 0 and 5.',
        });
        rowErrors.push('Invalid rating');
      }

      // Media URL Validations and Status Determination
      const validateMediaUrl = (
        urlStr?: string,
        fieldName = 'URL',
      ): { status: 'VALID' | 'MISSING' | 'INVALID'; isValid: boolean } => {
        if (!urlStr || !String(urlStr).trim()) {
          return { status: 'MISSING', isValid: true };
        }
        const clean = String(urlStr).trim();
        if (!clean.startsWith('http://') && !clean.startsWith('https://')) {
          errors.push({
            row: rowIndex,
            collegeName,
            field: fieldName,
            message: `${fieldName} must begin with http:// or https://.`,
          });
          rowErrors.push(`Malformed ${fieldName}`);
          return { status: 'INVALID', isValid: false };
        }
        try {
          const parsed = new URL(clean);
          if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
            errors.push({
              row: rowIndex,
              collegeName,
              field: fieldName,
              message: `${fieldName} has an invalid protocol (http and https only).`,
            });
            rowErrors.push(`Invalid ${fieldName} protocol`);
            return { status: 'INVALID', isValid: false };
          }
          if (!parsed.hostname || parsed.hostname.length < 3) {
            errors.push({
              row: rowIndex,
              collegeName,
              field: fieldName,
              message: `${fieldName} has an invalid domain hostname.`,
            });
            rowErrors.push(`Invalid ${fieldName} host`);
            return { status: 'INVALID', isValid: false };
          }
          const hostLower = parsed.hostname.toLowerCase();
          const dummyHosts = ['dummy', 'fake', 'test', 'invalid', 'null', 'undefined'];
          if (
            dummyHosts.includes(hostLower) ||
            hostLower.startsWith('fake.') ||
            hostLower.startsWith('dummy.')
          ) {
            errors.push({
              row: rowIndex,
              collegeName,
              field: fieldName,
              message: `${fieldName} contains a placeholder/dummy domain and cannot be accepted.`,
            });
            rowErrors.push(`Dummy ${fieldName} URL`);
            return { status: 'INVALID', isValid: false };
          }
          if (!hostLower.includes('.') && hostLower !== 'localhost') {
            errors.push({
              row: rowIndex,
              collegeName,
              field: fieldName,
              message: `${fieldName} must point to a fully qualified domain name.`,
            });
            rowErrors.push(`Invalid ${fieldName} domain`);
            return { status: 'INVALID', isValid: false };
          }
          return { status: 'VALID', isValid: true };
        } catch {
          errors.push({
            row: rowIndex,
            collegeName,
            field: fieldName,
            message: `${fieldName} is a malformed URL.`,
          });
          rowErrors.push(`Malformed ${fieldName}`);
          return { status: 'INVALID', isValid: false };
        }
      };

      const logoCheck = validateMediaUrl(row.logo, 'logo');
      const bannerCheck = validateMediaUrl(row.banner, 'banner');
      const brochureCheck = validateMediaUrl(row.brochureUrl, 'brochureUrl');
      if (row.website) {
        validateMediaUrl(row.website, 'website');
      }

      // Gallery URLs validation
      const galleryUrls = this.parseStringArray(row.galleryUrls);
      for (const gUrl of galleryUrls) {
        validateMediaUrl(gUrl, 'galleryUrls');
      }

      if (row.campusVideoUrl) {
        validateMediaUrl(row.campusVideoUrl, 'campusVideoUrl');
      }

      // Validate optional JSON structured fields if non-empty
      const jsonArrayFields = [
        'rankingHighlights',
        'importantDates',
        'scholarshipDetails',
        'faqs',
        'hostelRoomTypes',
        'placementStats',
        'academicResources',
        'campusVideos',
      ] as const;
      for (const jf of jsonArrayFields) {
        if (row[jf] && String(row[jf]).trim()) {
          const parsed = this.parseJsonValue<any[]>(row[jf], 'array');
          if (!parsed) {
            errors.push({
              row: rowIndex,
              collegeName,
              field: jf,
              message: `${jf} must be a valid JSON array (e.g. [{...}]).`,
            });
            rowErrors.push(`Invalid ${jf} JSON`);
          }
        }
      }
      if (row.reviewBreakdown && String(row.reviewBreakdown).trim()) {
        const parsedObj = this.parseJsonValue<Record<string, any>>(
          row.reviewBreakdown,
          'object',
        );
        if (!parsedObj) {
          errors.push({
            row: rowIndex,
            collegeName,
            field: 'reviewBreakdown',
            message: 'reviewBreakdown must be a valid JSON object (e.g. {"academics":4.5}).',
          });
          rowErrors.push('Invalid reviewBreakdown JSON');
        }
      }

      // Check intra-batch duplicate
      const batchKey = `${collegeName.toLowerCase()}|${city.toLowerCase()}`;
      if (collegeName && city) {
        if (seenInBatch.has(batchKey)) {
          duplicateRows++;
          errors.push({
            row: rowIndex,
            collegeName,
            field: 'duplicate',
            message: 'Duplicate college row found within the same import file.',
          });
          rowErrors.push('Duplicate entry in uploaded file');
        } else {
          seenInBatch.add(batchKey);
        }
      }

      // Check database duplicate / existing match
      const candidateSlug = this.generateSlug(collegeName, city);
      const alphaCollege = toAlpha(collegeName);
      const alphaCityInput = toAlpha(city);
      const existingMatch =
        nameCityMap.get(batchKey) ||
        slugMap.get(candidateSlug.toLowerCase()) ||
        (alphaCollege && alphaCityInput
          ? alphaNameCityMap.get(`${alphaCollege}|${alphaCityInput}`)
          : undefined) ||
        (alphaCollege && matchedDistrict?.id
          ? alphaNameDistrictMap.get(`${alphaCollege}|${matchedDistrict.id}`)
          : undefined);

      const isInvalid = rowErrors.length > 0;
      let action: 'CREATE' | 'UPDATE' | 'INVALID' = 'CREATE';

      if (isInvalid) {
        invalidRows++;
        action = 'INVALID';
      } else if (existingMatch) {
        rowsToUpdate++;
        duplicateRows++;
        action = 'UPDATE';
        existingDuplicates.push({
          row: rowIndex,
          collegeName,
          city,
          state: matchedState?.name || state,
          existingCollegeId: existingMatch.id,
          existingCollegeName: existingMatch.name,
          message: `Already exists on website (${existingMatch.name}, ${existingMatch.city}).`,
        });
      } else {
        rowsToCreate++;
        action = 'CREATE';
      }

      // Build sanitized data object ready for database
      const sanitizedData = !isInvalid
        ? this.buildSanitizedCollegeData(
            row,
            candidateSlug,
            existingMatch,
            matchedState?.id,
            matchedDistrict?.id,
          )
        : undefined;

      previewRows.push({
        rowIndex,
        action,
        isExistingDuplicate: Boolean(existingMatch),
        existingCollegeName: existingMatch?.name,
        name: collegeName || '(Empty Name)',
        city: city || '(Empty City)',
        state: state || '(Empty State)',
        ownership: sanitizedData ? sanitizedData.ownership : (row.ownership || 'PRIVATE'),
        type: sanitizedData ? sanitizedData.type : (row.type || 'PRIVATE'),
        fees: row.defaultCourseFees || row.applicationFee || '-',
        placementRate:
          placementPercentage !== undefined ? `${placementPercentage}%` : '-',
        hasHostel: this.parseBoolean(
          row.hostelAvailable ||
            row.boysHostelAvailable ||
            row.girlsHostelAvailable,
        ),
        drccAccepted: sanitizedData
          ? Boolean(sanitizedData.drccAccepted)
          : this.parseBoolean(row.drccAccepted) ||
            this.parseBoolean(row.defaultCourseBiharCreditCard),
        galleryCount: galleryUrls.length,
        coursesCount: row.defaultCourseName ? 1 : 0,
        status: sanitizedData ? sanitizedData.status : 'PUBLISHED',
        errors: rowErrors,
        mediaStatus: {
          logo: logoCheck.status,
          banner: bannerCheck.status,
          brochure: brochureCheck.status,
        },
        sanitizedData,
      });
    }

    return {
      totalRows: rawRows.length,
      validRows: rawRows.length - invalidRows,
      invalidRows,
      duplicateRows,
      rowsToCreate,
      rowsToUpdate,
      errors,
      existingDuplicates,
      previewRows,
    };
  }

  /**
   * Executes chunked batch import with transaction safety, deduplication, and error reporting.
   */
  async executeImport(
    validatedRows: any[],
    strategy: 'UPDATE_EXISTING' | 'SKIP_EXISTING' = 'SKIP_EXISTING',
    adminId: string,
  ): Promise<BulkImportSummaryResult> {
    if (!Array.isArray(validatedRows) || validatedRows.length === 0) {
      throw new BadRequestException(
        'No validated rows provided for execution.',
      );
    }

    const [dbStates, dbDistricts] = await Promise.all([
      this.prisma.state.findMany({
        select: { id: true, name: true, code: true },
      }),
      this.prisma.district.findMany({
        select: { id: true, name: true, code: true, stateId: true },
      }),
    ]);

    let successfullyCreated = 0;
    let successfullyUpdated = 0;
    let skipped = 0;
    let failed = 0;
    let duplicateRecords = 0;
    const items: BulkImportReportItem[] = [];

    // Process in safe sequential chunks of 50 to avoid connection pool exhaustion and transaction timeouts
    const CHUNK_SIZE = 50;
    for (let i = 0; i < validatedRows.length; i += CHUNK_SIZE) {
      const chunk = validatedRows.slice(i, i + CHUNK_SIZE);

      for (const item of chunk) {
        let row = item.sanitizedData || (item.name ? item : null);
        if (!row) {
          const normalized = this.normalizeRow(item);
          if (normalized.name && normalized.city && normalized.state) {
            row = this.buildSanitizedCollegeData(normalized);
          }
        }
        const rowIndex = item.rowIndex || i + 1;

        if (!row || !row.name || !row.city || !row.state) {
          failed++;
          items.push({
            row: rowIndex,
            name: row?.name || item?.name || 'Unknown',
            city: row?.city || item?.city || 'Unknown',
            state: row?.state || item?.state || 'Unknown',
            status: 'FAILED',
            message:
              'Invalid row data: missing mandatory name, city, or state.',
          });
          continue;
        }

        // Ensure stateId and districtId are resolved from master tables
        if (!row.stateId || !row.districtId) {
          const matchedSt = this.matchState(row.state, dbStates);
          if (matchedSt) {
            row.stateId = matchedSt.id;
            row.state = matchedSt.name;
          }
          const distTarget = row.district
            ? this.matchDistrict(row.district, matchedSt, dbDistricts)
            : { matched: false as const };
          const fallbackTarget = !distTarget.matched
            ? this.matchDistrict(row.city, matchedSt, dbDistricts)
            : distTarget;
          if (fallbackTarget.matched && fallbackTarget.district) {
            row.districtId = fallbackTarget.district.id;
            if (!row.stateId) {
              row.stateId = fallbackTarget.district.stateId;
              const parentState = dbStates.find((s) => s.id === fallbackTarget.district!.stateId);
              if (parentState) row.state = parentState.name;
            }
          }
        }

        try {
          // Check if exists
          let existingCollege: {
            id: string;
            name: string;
            slug: string;
          } | null = null;
          if (row.existingId) {
            existingCollege = await this.prisma.college.findUnique({
              where: { id: row.existingId },
              select: { id: true, name: true, slug: true },
            });
          } else {
            const candidateSlug = row.slug || this.generateSlug(row.name, row.city);
            const orConditions: any[] = [
              { slug: candidateSlug },
              {
                name: { equals: row.name, mode: 'insensitive' },
                city: { equals: row.city, mode: 'insensitive' },
              },
            ];
            if (row.districtId) {
              orConditions.push({
                name: { equals: row.name, mode: 'insensitive' },
                districtId: row.districtId,
              });
            }
            existingCollege = await this.prisma.college.findFirst({
              where: {
                OR: orConditions,
              },
              select: { id: true, name: true, slug: true },
            });
          }

          if (existingCollege) {
            duplicateRecords++;
            if (strategy === 'SKIP_EXISTING') {
              skipped++;
              items.push({
                row: rowIndex,
                name: row.name,
                city: row.city,
                state: row.state,
                status: 'SKIPPED',
                collegeId: existingCollege.id,
                message: `College already exists (${existingCollege.slug}). Skipped per import strategy.`,
              });
              continue;
            }

            // Update existing college
            const updatePayload: any = {
              name: row.name,
              establishedYear: row.establishedYear,
              ownership: row.ownership,
              type: row.type,
              university: row.university,
              accreditation: row.accreditation,
              approvals: row.approvals,
              ranking: row.ranking,
              nirfRanking: row.nirfRanking,
              naacGrade: row.naacGrade,
              rating: row.rating,
              shortDescription: row.shortDescription,
              fullDescription: row.fullDescription,
              city: row.city,
              state: row.state,
              stateId: row.stateId || undefined,
              districtId: row.districtId || undefined,
              address: row.address,
              pincode: row.pincode,
              latitude: row.latitude,
              longitude: row.longitude,
              website: row.website,
              email: row.email,
              phone: row.phone,
              whatsapp: row.whatsapp,
              contactPerson: row.contactPerson,
              applicationFee: row.applicationFee,
              campusArea: row.campusArea,
              recognitionSummary: row.recognitionSummary,
              ...(row.rankingHighlights !== undefined ? { rankingHighlights: row.rankingHighlights } : {}),
              admissionProcess: row.admissionProcess,
              eligibilitySummary: row.eligibilitySummary,
              acceptedExams: row.acceptedExams,
              ...(row.importantDates !== undefined ? { importantDates: row.importantDates } : {}),
              cutoffHighlights: row.cutoffHighlights,
              ...(row.scholarshipDetails !== undefined ? { scholarshipDetails: row.scholarshipDetails } : {}),
              relatedTags: row.relatedTags,
              ...(row.reviewBreakdown !== undefined ? { reviewBreakdown: row.reviewBreakdown } : {}),
              feeStructureNote: row.feeStructureNote,
              oneTimeFees: row.oneTimeFees,
              placementPercentage: row.placementPercentage,
              highestPackage: row.highestPackage,
              averagePackage: row.averagePackage,
              medianPackage: row.medianPackage,
              totalRecruiters: row.totalRecruiters,
              totalOffers: row.totalOffers,
              internationalHighestPackage: row.internationalHighestPackage,
              internshipSupport: row.internshipSupport,
              placementSectors: row.placementSectors,
              ...(row.placementStats !== undefined ? { placementStats: row.placementStats } : {}),
              placementCompanies: row.placementCompanies,
              placementInfo: row.placementInfo,
              placementYear: row.placementYear,
              hostelAvailable: row.hostelAvailable,
              boysHostelAvailable: row.boysHostelAvailable,
              girlsHostelAvailable: row.girlsHostelAvailable,
              hostelFee: row.hostelFee,
              hostelOverview: row.hostelOverview,
              hostelSecurityDeposit: row.hostelSecurityDeposit,
              boysHostelCapacity: row.boysHostelCapacity,
              girlsHostelCapacity: row.girlsHostelCapacity,
              ...(row.hostelRoomTypes !== undefined ? { hostelRoomTypes: row.hostelRoomTypes } : {}),
              hostelFacilities: row.hostelFacilities,
              messInfo: row.messInfo,
              otherFacilities: row.otherFacilities,
              transportAvailable: row.transportAvailable,
              transportDetails: row.transportDetails,
              scholarshipAvailable: row.scholarshipAvailable,
              drccAccepted: Boolean(row.drccAccepted),
              ...(row.academicResources !== undefined ? { academicResources: row.academicResources } : {}),
              campusVideoUrl: row.campusVideoUrl,
              ...(row.campusVideos !== undefined ? { campusVideos: row.campusVideos } : {}),
              logo: row.logo,
              banner: row.banner,
              brochureUrl: row.brochureUrl,
              featured: row.featured,
              verified: row.verified,
              status: row.status,
              seoTitle: row.seoTitle,
              seoDescription: row.seoDescription,
              seoKeywords: row.seoKeywords,
            };

            if (Array.isArray(row.faqs) && row.faqs.length > 0) {
              updatePayload.CollegeFAQ = {
                deleteMany: {},
                create: row.faqs
                  .filter((f: any) => f?.question?.trim() && f?.answer?.trim())
                  .map((f: any, fIdx: number) => ({
                    question: String(f.question).trim(),
                    answer: String(f.answer).trim(),
                    sortOrder: f.sortOrder ?? fIdx,
                  })),
              };
            }

            await this.prisma.college.update({
              where: { id: existingCollege.id },
              data: updatePayload,
            });

            // Update or add gallery images if provided
            if (row.galleryUrls && row.galleryUrls.length > 0) {
              for (let gIdx = 0; gIdx < row.galleryUrls.length; gIdx++) {
                const imgUrl = row.galleryUrls[gIdx];
                const existingImg = await this.prisma.collegeGallery.findFirst({
                  where: { collegeId: existingCollege.id, imageUrl: imgUrl },
                });
                if (!existingImg) {
                  await this.prisma.collegeGallery.create({
                    data: {
                      collegeId: existingCollege.id,
                      imageUrl: imgUrl,
                      caption: `${row.name} Campus View ${gIdx + 1}`,
                      sortOrder: gIdx,
                      isCover: gIdx === 0,
                    },
                  });
                }
              }
            }

            // Update or add default course if provided
            if (row.defaultCourse && row.defaultCourse.name) {
              const inferredCat = inferCourseCategory(
                row.defaultCourse.name,
                row.defaultCourse.category,
              );
              const master = await this.courseMasterService.findOrCreateCanonicalMasterTx(
                this.prisma,
                {
                  name: row.defaultCourse.name,
                  category: inferredCat,
                  level: row.defaultCourse.level || CourseLevel.UG,
                  duration: row.defaultCourse.duration || '4 Years',
                  eligibility: row.defaultCourse.eligibility,
                  studentCreditCardAvailable: row.defaultCourse.studentCreditCardAvailable,
                  studentCreditCardStates: row.defaultCourse.studentCreditCardStates,
                  studentCreditCardNote: row.defaultCourse.studentCreditCardNote,
                  publishMaster: true,
                },
              );
              const baseCourseSlug = `${this.generateSlug(row.defaultCourse.name)}-${existingCollege.id.substring(0, 8)}`;
              const existingCourse = await this.prisma.course.findFirst({
                where: {
                  collegeId: existingCollege.id,
                  OR: [
                    { courseMasterId: master.id },
                    { name: { equals: row.defaultCourse.name, mode: 'insensitive' } },
                  ],
                },
              });
              if (existingCourse) {
                await this.prisma.course.update({
                  where: { id: existingCourse.id },
                  data: {
                    courseMasterId: master.id,
                    category: existingCourse.category === 'OTHER' ? inferredCat : existingCourse.category,
                    totalFees: row.defaultCourse.totalFees,
                    seats: row.defaultCourse.seats,
                    eligibility: row.defaultCourse.eligibility,
                    duration: row.defaultCourse.duration,
                    ...(row.defaultCourse.studentCreditCardAvailable !== undefined
                      ? { studentCreditCardAvailable: row.defaultCourse.studentCreditCardAvailable }
                      : {}),
                    ...(row.defaultCourse.studentCreditCardStates?.length
                      ? { studentCreditCardStates: row.defaultCourse.studentCreditCardStates }
                      : {}),
                    ...(row.defaultCourse.studentCreditCardNote
                      ? { studentCreditCardNote: row.defaultCourse.studentCreditCardNote }
                      : {}),
                    ...(row.defaultCourse.featured ? { featured: true } : {}),
                  },
                });
              } else {
                let finalCourseSlug = baseCourseSlug;
                const existingCourseSlug = await this.prisma.course.findUnique({
                  where: { slug: finalCourseSlug },
                  select: { id: true },
                });
                if (existingCourseSlug) {
                  finalCourseSlug = `${baseCourseSlug}-${Math.random().toString(36).substring(2, 6)}`;
                }
                await this.prisma.course.create({
                  data: {
                    collegeId: existingCollege.id,
                    courseMasterId: master.id,
                    category: inferredCat,
                    name: row.defaultCourse.name,
                    slug: finalCourseSlug,
                    level: row.defaultCourse.level || CourseLevel.UG,
                    duration: row.defaultCourse.duration || '4 Years',
                    totalFees: row.defaultCourse.totalFees,
                    seats: row.defaultCourse.seats,
                    eligibility: row.defaultCourse.eligibility,
                    studentCreditCardAvailable: Boolean(row.defaultCourse.studentCreditCardAvailable),
                    studentCreditCardStates: row.defaultCourse.studentCreditCardStates || [],
                    studentCreditCardNote: row.defaultCourse.studentCreditCardNote,
                    featured: Boolean(row.defaultCourse.featured),
                    status: 'PUBLISHED',
                  },
                });
              }
            }

            successfullyUpdated++;
            items.push({
              row: rowIndex,
              name: row.name,
              city: row.city,
              state: row.state,
              status: 'UPDATED',
              collegeId: existingCollege.id,
              message: 'Successfully updated existing college record.',
            });
          } else {
            // Safe unique slug generation for new college
            let finalSlug = row.slug || this.generateSlug(row.name, row.city);
            const slugCollision = await this.prisma.college.findUnique({
              where: { slug: finalSlug },
              select: { id: true },
            });
            if (slugCollision) {
              finalSlug = `${finalSlug}-${Math.random().toString(36).substring(2, 7)}`;
            }

            // Create new college record
            const createPayload: any = {
              name: row.name,
              slug: finalSlug,
              establishedYear: row.establishedYear,
              ownership: row.ownership,
              type: row.type,
              university: row.university,
              accreditation: row.accreditation,
              approvals: row.approvals || [],
              ranking: row.ranking,
              nirfRanking: row.nirfRanking,
              naacGrade: row.naacGrade,
              rating: row.rating ?? 4.2,
              shortDescription: row.shortDescription,
              fullDescription: row.fullDescription,
              city: row.city,
              state: row.state,
              stateId: row.stateId || undefined,
              districtId: row.districtId || undefined,
              address: row.address,
              pincode: row.pincode,
              latitude: row.latitude,
              longitude: row.longitude,
              website: row.website,
              email: row.email,
              phone: row.phone,
              whatsapp: row.whatsapp,
              contactPerson: row.contactPerson,
              applicationFee: row.applicationFee,
              campusArea: row.campusArea,
              recognitionSummary: row.recognitionSummary,
              ...(row.rankingHighlights !== undefined ? { rankingHighlights: row.rankingHighlights } : {}),
              admissionProcess: row.admissionProcess,
              eligibilitySummary: row.eligibilitySummary,
              acceptedExams: row.acceptedExams || [],
              ...(row.importantDates !== undefined ? { importantDates: row.importantDates } : {}),
              cutoffHighlights: row.cutoffHighlights,
              ...(row.scholarshipDetails !== undefined ? { scholarshipDetails: row.scholarshipDetails } : {}),
              relatedTags: row.relatedTags || [],
              ...(row.reviewBreakdown !== undefined ? { reviewBreakdown: row.reviewBreakdown } : {}),
              feeStructureNote: row.feeStructureNote,
              oneTimeFees: row.oneTimeFees,
              placementPercentage: row.placementPercentage,
              highestPackage: row.highestPackage,
              averagePackage: row.averagePackage,
              medianPackage: row.medianPackage,
              totalRecruiters: row.totalRecruiters,
              totalOffers: row.totalOffers,
              internationalHighestPackage: row.internationalHighestPackage,
              internshipSupport: row.internshipSupport,
              placementSectors: row.placementSectors || [],
              ...(row.placementStats !== undefined ? { placementStats: row.placementStats } : {}),
              placementCompanies: row.placementCompanies || [],
              placementInfo: row.placementInfo,
              placementYear: row.placementYear || '2024-2025',
              hostelAvailable: row.hostelAvailable ?? false,
              boysHostelAvailable: row.boysHostelAvailable ?? false,
              girlsHostelAvailable: row.girlsHostelAvailable ?? false,
              hostelFee: row.hostelFee,
              hostelOverview: row.hostelOverview,
              hostelSecurityDeposit: row.hostelSecurityDeposit,
              boysHostelCapacity: row.boysHostelCapacity,
              girlsHostelCapacity: row.girlsHostelCapacity,
              ...(row.hostelRoomTypes !== undefined ? { hostelRoomTypes: row.hostelRoomTypes } : {}),
              hostelFacilities: row.hostelFacilities || [],
              messInfo: row.messInfo,
              otherFacilities: row.otherFacilities || [],
              transportAvailable: row.transportAvailable ?? false,
              transportDetails: row.transportDetails,
              scholarshipAvailable: row.scholarshipAvailable ?? false,
              drccAccepted: row.drccAccepted ?? false,
              ...(row.academicResources !== undefined ? { academicResources: row.academicResources } : {}),
              campusVideoUrl: row.campusVideoUrl,
              ...(row.campusVideos !== undefined ? { campusVideos: row.campusVideos } : {}),
              logo: row.logo,
              banner: row.banner,
              brochureUrl: row.brochureUrl,
              featured: row.featured ?? false,
              verified: row.verified ?? false,
              status: row.status || CollegeStatus.PUBLISHED,
              seoTitle: row.seoTitle,
              seoDescription: row.seoDescription,
              seoKeywords: row.seoKeywords || [],
            };

            if (Array.isArray(row.faqs) && row.faqs.length > 0) {
              createPayload.CollegeFAQ = {
                create: row.faqs
                  .filter((f: any) => f?.question?.trim() && f?.answer?.trim())
                  .map((f: any, fIdx: number) => ({
                    question: String(f.question).trim(),
                    answer: String(f.answer).trim(),
                    sortOrder: f.sortOrder ?? fIdx,
                  })),
              };
            }

            const created = await this.prisma.college.create({
              data: createPayload,
            });

            // Create gallery items if any
            if (row.galleryUrls && row.galleryUrls.length > 0) {
              await this.prisma.collegeGallery.createMany({
                data: row.galleryUrls.map((imgUrl: string, gIdx: number) => ({
                  collegeId: created.id,
                  imageUrl: imgUrl,
                  caption: `${created.name} Campus View ${gIdx + 1}`,
                  sortOrder: gIdx,
                  isCover: gIdx === 0,
                })),
              });
            }

            // Create default course if provided
            if (row.defaultCourse && row.defaultCourse.name) {
              const inferredCat = inferCourseCategory(
                row.defaultCourse.name,
                row.defaultCourse.category,
              );
              const master = await this.courseMasterService.findOrCreateCanonicalMasterTx(
                this.prisma,
                {
                  name: row.defaultCourse.name,
                  category: inferredCat,
                  level: row.defaultCourse.level || CourseLevel.UG,
                  duration: row.defaultCourse.duration || '4 Years',
                  eligibility: row.defaultCourse.eligibility,
                  studentCreditCardAvailable: row.defaultCourse.studentCreditCardAvailable,
                  studentCreditCardStates: row.defaultCourse.studentCreditCardStates,
                  studentCreditCardNote: row.defaultCourse.studentCreditCardNote,
                  publishMaster: true,
                },
              );
              const baseCourseSlug = `${this.generateSlug(row.defaultCourse.name)}-${created.id.substring(0, 8)}`;
              let finalCourseSlug = baseCourseSlug;
              const existingCourseSlug = await this.prisma.course.findUnique({
                where: { slug: finalCourseSlug },
                select: { id: true },
              });
              if (existingCourseSlug) {
                finalCourseSlug = `${baseCourseSlug}-${Math.random().toString(36).substring(2, 6)}`;
              }
              await this.prisma.course.create({
                data: {
                  collegeId: created.id,
                  courseMasterId: master.id,
                  category: inferredCat,
                  name: row.defaultCourse.name,
                  slug: finalCourseSlug,
                  level: row.defaultCourse.level || CourseLevel.UG,
                  duration: row.defaultCourse.duration || '4 Years',
                  totalFees: row.defaultCourse.totalFees,
                  seats: row.defaultCourse.seats,
                  eligibility: row.defaultCourse.eligibility,
                  studentCreditCardAvailable: Boolean(row.defaultCourse.studentCreditCardAvailable),
                  studentCreditCardStates: row.defaultCourse.studentCreditCardStates || [],
                  studentCreditCardNote: row.defaultCourse.studentCreditCardNote,
                  featured: Boolean(row.defaultCourse.featured),
                  status: 'PUBLISHED',
                },
              });
            }

            successfullyCreated++;
            items.push({
              row: rowIndex,
              name: row.name,
              city: row.city,
              state: row.state,
              status: 'CREATED',
              collegeId: created.id,
              message: 'Successfully created college profile.',
            });
          }
        } catch (itemErr: any) {
          failed++;
          items.push({
            row: rowIndex,
            name: row?.name || 'Unknown',
            city: row?.city || 'Unknown',
            state: row?.state || 'Unknown',
            status: 'FAILED',
            message:
              itemErr.message || 'Database error occurred during import.',
          });
        }
      }
    }

    // Log the bulk action to AuditLog
    await this.auditService.logAction({
      userId: adminId,
      action: 'BULK_IMPORT_COLLEGES',
      entity: 'College',
      description: `Bulk imported colleges. Created: ${successfullyCreated}, Updated: ${successfullyUpdated}, Skipped: ${skipped}, Failed: ${failed}.`,
    });

    // Generate downloadable CSV report
    const reportCsv = this.generateReportCsv(items);

    return {
      totalProcessed: items.length,
      successfullyCreated,
      successfullyUpdated,
      skipped,
      failed,
      duplicateRecords,
      items,
      reportCsv,
    };
  }

  /**
   * Generates a downloadable CSV string representing the complete import report.
   */
  generateReportCsv(items: BulkImportReportItem[]): string {
    const headers = [
      'Row Number',
      'College Name',
      'City',
      'State',
      'Import Status',
      'College ID',
      'Details / Message',
    ];
    const rows = items.map((it) => [
      it.row,
      `"${(it.name || '').replace(/"/g, '""')}"`,
      `"${(it.city || '').replace(/"/g, '""')}"`,
      `"${(it.state || '').replace(/"/g, '""')}"`,
      it.status,
      it.collegeId || '',
      `"${(it.message || '').replace(/"/g, '""')}"`,
    ]);
    return [headers.join(','), ...rows.map((r) => r.join(','))].join('\r\n');
  }
}
