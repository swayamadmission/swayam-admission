import {
  IsNotEmpty,
  IsString,
  IsOptional,
  IsNumber,
  IsBoolean,
  IsEnum,
  IsArray,
  Min,
  IsInt,
} from 'class-validator';
import { Type } from 'class-transformer';
import {
  CourseCategory,
  CourseLevel,
  CourseDurationType,
  CourseMode,
  CollegeStatus,
  CourseVerificationStatus,
  CourseMetricScope,
} from '@prisma/client';

export class CreateCourseDto {
  // ── Basic ──────────────────────────────────────────────
  @IsNotEmpty()
  @IsString()
  name: string;

  @IsNotEmpty()
  @IsString()
  collegeId: string;

  @IsOptional()
  @IsString()
  courseMasterId?: string;

  @IsOptional()
  @IsString()
  campus?: string;

  @IsOptional()
  @IsString()
  academicSession?: string;

  @IsOptional()
  @IsString()
  programCode?: string;

  @IsOptional()
  @IsString()
  cutoffInfo?: string;

  @IsOptional()
  admissionDates?: any;

  @IsOptional()
  placementStats?: any;

  @IsOptional()
  @IsString()
  outcomeEvidenceUrl?: string;

  @IsOptional()
  @IsString()
  specialization?: string;

  @IsOptional()
  @IsBoolean()
  allowNewMasterCreation?: boolean;

  @IsOptional()
  @IsEnum(CourseCategory)
  category?: CourseCategory;

  @IsOptional()
  @IsEnum(CourseLevel)
  level?: CourseLevel;

  @IsOptional()
  @IsString()
  duration?: string;

  @IsOptional()
  @IsEnum(CourseDurationType)
  durationType?: CourseDurationType;

  @IsOptional()
  @IsEnum(CourseMode)
  mode?: CourseMode;

  @IsOptional()
  @IsBoolean()
  featured?: boolean;

  @IsOptional()
  @IsEnum(CollegeStatus)
  status?: CollegeStatus;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  eligibleLevels?: string[];

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  eligibleStreams?: string[];

  // ── Academic ───────────────────────────────────────────
  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsString()
  eligibility?: string;

  @IsOptional()
  @IsString()
  entranceExam?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  seats?: number;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  syllabus?: string[];

  @IsOptional()
  @IsBoolean()
  allowOtherBranch?: boolean;

  // ── Fee ───────────────────────────────────────────────
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  totalFees?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  semesterFees?: number;

  // ── Career ────────────────────────────────────────────
  @IsOptional()
  @IsString()
  careerScope?: string;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  averageSalary?: number;

  // ── LPU-style Rich Course Offering Details ───────────
  @IsOptional()
  @IsString()
  programmeType?: string;

  @IsOptional()
  @IsString()
  brochureUrl?: string;

  @IsOptional()
  @IsString()
  introVideoUrl?: string;

  @IsOptional()
  @IsString()
  degreeType?: string;

  @IsOptional()
  @IsString()
  stream?: string;

  @IsOptional()
  @IsString()
  language?: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  accreditations?: string[];

  @IsOptional()
  rankingHighlights?: any;

  @IsOptional()
  highlights?: any;

  @IsOptional()
  @IsString()
  minimumMarks?: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  requiredSubjects?: string[];

  @IsOptional()
  @IsString()
  examAuthority?: string;

  @IsOptional()
  @IsString()
  admissionRoute?: string;

  @IsOptional()
  @IsString()
  applicationProcess?: string;

  @IsOptional()
  @IsString()
  counsellingProcess?: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  documentChecklist?: string[];

  @IsOptional()
  importantDates?: any;

  @IsOptional()
  admissionStages?: any;

  @IsOptional()
  @IsString()
  courseStructure?: string;

  @IsOptional()
  semesterDetails?: any;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  electivesOffered?: string[];

  @IsOptional()
  @IsString()
  studyAbroadOptions?: string;

  @IsOptional()
  peos?: any;

  @IsOptional()
  programOutcomes?: any;

  @IsOptional()
  programSpecificOutcomes?: any;

  @IsOptional()
  @IsString()
  practicalTraining?: string;

  @IsOptional()
  @IsString()
  internshipInfo?: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  technicalSkills?: string[];

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  professionalSkills?: string[];

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  certifications?: string[];

  @IsOptional()
  careerProspects?: any;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  industries?: string[];

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  governmentOpportunities?: string[];

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  privateOpportunities?: string[];

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  entrepreneurshipOptions?: string[];

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  higherEducationPaths?: string[];

  @IsOptional()
  scholarshipSlabs?: any;

  @IsOptional()
  placementHighlights?: any;

  @IsOptional()
  researchHighlights?: any;

  @IsOptional()
  @IsString()
  registrationFeeNote?: string;

  @IsOptional()
  @IsString()
  examFeeNote?: string;

  @IsOptional()
  @IsString()
  hostelCostNote?: string;

  @IsOptional()
  feeBreakdown?: any;

  @IsOptional()
  @IsString()
  educationLoanInfo?: string;

  @IsOptional()
  @IsBoolean()
  studentCreditCardAvailable?: boolean;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  studentCreditCardStates?: string[];

  @IsOptional()
  @IsString()
  studentCreditCardNote?: string;

  @IsOptional()
  faqs?: any;
}

export class UpdateCourseDto {
  @IsOptional()
  @IsString()
  name?: string;

  @IsOptional()
  @IsString()
  collegeId?: string;

  @IsOptional()
  @IsEnum(CourseCategory)
  category?: CourseCategory;

  @IsOptional()
  @IsEnum(CourseLevel)
  level?: CourseLevel;

  @IsOptional()
  @IsString()
  duration?: string;

  @IsOptional()
  @IsEnum(CourseDurationType)
  durationType?: CourseDurationType;

  @IsOptional()
  @IsEnum(CourseMode)
  mode?: CourseMode;

  @IsOptional()
  @IsBoolean()
  featured?: boolean;

  @IsOptional()
  @IsEnum(CollegeStatus)
  status?: CollegeStatus;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  eligibleLevels?: string[];

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  eligibleStreams?: string[];

  @IsOptional()
  @IsBoolean()
  allowOtherBranch?: boolean;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsString()
  eligibility?: string;

  @IsOptional()
  @IsString()
  entranceExam?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  seats?: number;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  syllabus?: string[];

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  totalFees?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  semesterFees?: number;

  @IsOptional()
  @IsString()
  careerScope?: string;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  averageSalary?: number;

  @IsOptional()
  @IsString()
  courseMasterId?: string;

  @IsOptional()
  @IsString()
  campus?: string;

  @IsOptional()
  @IsString()
  academicSession?: string;

  @IsOptional()
  @IsString()
  programCode?: string;

  @IsOptional()
  @IsString()
  cutoffInfo?: string;

  @IsOptional()
  admissionDates?: any;

  @IsOptional()
  placementStats?: any;

  @IsOptional()
  @IsString()
  outcomeEvidenceUrl?: string;

  @IsOptional()
  @IsString()
  specialization?: string;

  @IsOptional()
  @IsString()
  programmeType?: string;

  @IsOptional()
  @IsString()
  brochureUrl?: string;

  @IsOptional()
  @IsString()
  introVideoUrl?: string;

  @IsOptional()
  @IsString()
  degreeType?: string;

  @IsOptional()
  @IsString()
  stream?: string;

  @IsOptional()
  @IsString()
  language?: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  accreditations?: string[];

  @IsOptional()
  rankingHighlights?: any;

  @IsOptional()
  highlights?: any;

  @IsOptional()
  @IsString()
  minimumMarks?: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  requiredSubjects?: string[];

  @IsOptional()
  @IsString()
  examAuthority?: string;

  @IsOptional()
  @IsString()
  admissionRoute?: string;

  @IsOptional()
  @IsString()
  applicationProcess?: string;

  @IsOptional()
  @IsString()
  counsellingProcess?: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  documentChecklist?: string[];

  @IsOptional()
  importantDates?: any;

  @IsOptional()
  admissionStages?: any;

  @IsOptional()
  @IsString()
  courseStructure?: string;

  @IsOptional()
  semesterDetails?: any;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  electivesOffered?: string[];

  @IsOptional()
  @IsString()
  studyAbroadOptions?: string;

  @IsOptional()
  peos?: any;

  @IsOptional()
  programOutcomes?: any;

  @IsOptional()
  programSpecificOutcomes?: any;

  @IsOptional()
  @IsString()
  practicalTraining?: string;

  @IsOptional()
  @IsString()
  internshipInfo?: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  technicalSkills?: string[];

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  professionalSkills?: string[];

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  certifications?: string[];

  @IsOptional()
  careerProspects?: any;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  industries?: string[];

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  governmentOpportunities?: string[];

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  privateOpportunities?: string[];

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  entrepreneurshipOptions?: string[];

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  higherEducationPaths?: string[];

  @IsOptional()
  scholarshipSlabs?: any;

  @IsOptional()
  placementHighlights?: any;

  @IsOptional()
  researchHighlights?: any;

  @IsOptional()
  @IsString()
  registrationFeeNote?: string;

  @IsOptional()
  @IsString()
  examFeeNote?: string;

  @IsOptional()
  @IsString()
  hostelCostNote?: string;

  @IsOptional()
  feeBreakdown?: any;

  @IsOptional()
  @IsString()
  educationLoanInfo?: string;

  @IsOptional()
  @IsBoolean()
  studentCreditCardAvailable?: boolean;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  studentCreditCardStates?: string[];

  @IsOptional()
  @IsString()
  studentCreditCardNote?: string;

  @IsOptional()
  faqs?: any;
}

export class CourseQueryDto {
  @IsOptional()
  @IsString()
  q?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  limit?: number;

  @IsOptional()
  @IsString()
  category?: string;

  @IsOptional()
  @IsString()
  level?: string;

  @IsOptional()
  @IsString()
  mode?: string;

  @IsOptional()
  @IsString()
  collegeId?: string;

  @IsOptional()
  @IsString()
  state?: string;

  @IsOptional()
  @IsString()
  status?: string;

  @IsOptional()
  @IsString()
  featured?: string;

  @IsOptional()
  @IsString()
  educationLevel?: string;

  @IsOptional()
  @IsString()
  stream?: string;

  @IsOptional()
  @IsString()
  entryType?: string;

  @IsOptional()
  @IsString()
  feeRange?: string;

  @IsOptional()
  @IsString()
  minBudget?: string;

  @IsOptional()
  @IsString()
  maxBudget?: string;

  @IsOptional()
  @IsString()
  creditCardAvailable?: string;

  @IsOptional()
  @IsString()
  creditCardState?: string;

  @IsOptional()
  @IsString()
  biharCreditCard?: string;

  @IsOptional()
  @IsString()
  popular?: string;

  @IsOptional()
  @IsString()
  duration?: string;

  @IsOptional()
  @IsString()
  sortBy?: string;

  @IsOptional()
  @IsString()
  sortOrder?: string;
}

// ── Branch / Specialization DTOs ──────────────────────────────────────────

export class CreateBranchDto {
  @IsNotEmpty()
  @IsString()
  name: string;

  @IsOptional()
  @IsString()
  code?: string;

  @IsOptional()
  @IsString()
  slug?: string;

  @IsOptional()
  @IsString()
  type?: string; // BRANCH | SPECIALIZATION | MAJOR | CONCENTRATION

  @IsOptional()
  @IsString()
  eligibility?: string;

  @IsOptional()
  @IsString()
  status?: string; // ACTIVE | DISABLED | ARCHIVED

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  order?: number;
}

export class UpdateBranchDto {
  @IsOptional()
  @IsString()
  name?: string;

  @IsOptional()
  @IsString()
  code?: string;

  @IsOptional()
  @IsString()
  slug?: string;

  @IsOptional()
  @IsString()
  type?: string;

  @IsOptional()
  @IsString()
  eligibility?: string;

  @IsOptional()
  @IsString()
  status?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  order?: number;
}

export class BranchQueryDto {
  @IsOptional()
  @IsString()
  status?: string;

  @IsOptional()
  @IsString()
  type?: string;
}

// ── Course Master & Course Intelligence DTOs ──────────────────────────────

export class CheckDuplicateCourseDto {
  @IsNotEmpty()
  @IsString()
  name: string;

  @IsOptional()
  @IsString()
  level?: string;

  @IsOptional()
  @IsString()
  category?: string;

  @IsOptional()
  @IsString()
  specialization?: string;

  @IsOptional()
  @IsString()
  degreeType?: string;
}

export class CreateCourseMasterDto {
  @IsNotEmpty()
  @IsString()
  name: string;

  @IsOptional()
  @IsString()
  slug?: string;

  @IsOptional()
  @IsString()
  code?: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  aliases?: string[];

  @IsOptional()
  @IsEnum(CourseCategory)
  category?: CourseCategory;

  @IsOptional()
  @IsEnum(CourseLevel)
  level?: CourseLevel;

  @IsOptional()
  @IsString()
  stream?: string;

  @IsOptional()
  @IsString()
  specialization?: string;

  @IsOptional()
  @IsString()
  degreeType?: string;

  @IsOptional()
  @IsString()
  duration?: string;

  @IsOptional()
  @IsEnum(CourseDurationType)
  durationType?: CourseDurationType;

  @IsOptional()
  @IsEnum(CourseMode)
  mode?: CourseMode;

  @IsOptional()
  @IsString()
  language?: string;

  @IsOptional()
  @IsString()
  programmeType?: string;

  @IsOptional()
  @IsString()
  brochureUrl?: string;

  @IsOptional()
  @IsString()
  introVideoUrl?: string;

  @IsOptional()
  highlights?: any;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  accreditations?: string[];

  @IsOptional()
  rankingHighlights?: any;

  @IsOptional()
  @IsString()
  shortDescription?: string;

  @IsOptional()
  @IsString()
  overview?: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  eligibleLevels?: string[];

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  eligibleStreams?: string[];

  @IsOptional()
  @IsString()
  eligibilitySummary?: string;

  @IsOptional()
  @IsString()
  minimumQualification?: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  requiredSubjects?: string[];

  @IsOptional()
  @IsString()
  minimumMarks?: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  entranceExams?: string[];

  @IsOptional()
  @IsString()
  examAuthority?: string;

  @IsOptional()
  @IsString()
  admissionRoute?: string;

  @IsOptional()
  @IsString()
  applicationProcess?: string;

  @IsOptional()
  @IsString()
  counsellingProcess?: string;

  @IsOptional()
  @IsString()
  reservationNotes?: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  documentChecklist?: string[];

  @IsOptional()
  admissionStages?: any;

  @IsOptional()
  importantDates?: any;

  @IsOptional()
  @IsString()
  regulatoryNotes?: string;

  @IsOptional()
  @IsString()
  courseStructure?: string;

  @IsOptional()
  semesterDetails?: any;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  coreSubjects?: string[];

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  syllabus?: string[];

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  electivesOffered?: string[];

  @IsOptional()
  @IsString()
  studyAbroadOptions?: string;

  @IsOptional()
  peos?: any;

  @IsOptional()
  programOutcomes?: any;

  @IsOptional()
  programSpecificOutcomes?: any;

  @IsOptional()
  @IsString()
  practicalTraining?: string;

  @IsOptional()
  @IsString()
  internshipInfo?: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  technicalSkills?: string[];

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  professionalSkills?: string[];

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  certifications?: string[];

  @IsOptional()
  @IsString()
  academicEvidenceUrl?: string;

  @IsOptional()
  @IsString()
  careerOverview?: string;

  @IsOptional()
  @IsString()
  careerScope?: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  careerPaths?: string[];

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  industries?: string[];

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  governmentOpportunities?: string[];

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  privateOpportunities?: string[];

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  entrepreneurshipOptions?: string[];

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  higherEducationPaths?: string[];

  @IsOptional()
  jobRoles?: any;

  @IsOptional()
  careerProspects?: any;

  @IsOptional()
  placementHighlights?: any;

  @IsOptional()
  researchHighlights?: any;

  @IsOptional()
  @IsString()
  futureOpportunities?: string;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  indicativeTuitionFee?: number;

  @IsOptional()
  @IsString()
  feeRangeNote?: string;

  @IsOptional()
  @IsString()
  registrationFeeNote?: string;

  @IsOptional()
  @IsString()
  examFeeNote?: string;

  @IsOptional()
  @IsString()
  hostelCostNote?: string;

  @IsOptional()
  feeBreakdown?: any;

  @IsOptional()
  scholarships?: any;

  @IsOptional()
  scholarshipSlabs?: any;

  @IsOptional()
  @IsString()
  educationLoanInfo?: string;

  @IsOptional()
  @IsString()
  financialAidNotes?: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  relatedCourseSlugs?: string[];

  @IsOptional()
  progressionPathways?: any;

  @IsOptional()
  faqs?: any;

  @IsOptional()
  @IsString()
  seoTitle?: string;

  @IsOptional()
  @IsString()
  seoDescription?: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  seoKeywords?: string[];

  @IsOptional()
  @IsString()
  canonicalUrl?: string;

  @IsOptional()
  @IsString()
  ogImage?: string;

  @IsOptional()
  @IsString()
  thumbnailUrl?: string;

  @IsOptional()
  @IsString()
  altText?: string;

  @IsOptional()
  @IsString()
  methodologySummary?: string;

  @IsOptional()
  @IsString()
  disclaimer?: string;

  @IsOptional()
  @IsBoolean()
  studentCreditCardAvailable?: boolean;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  studentCreditCardStates?: string[];

  @IsOptional()
  @IsString()
  studentCreditCardNote?: string;

  @IsOptional()
  @IsBoolean()
  featured?: boolean;

  @IsOptional()
  @IsEnum(CollegeStatus)
  status?: CollegeStatus;

  @IsOptional()
  @IsEnum(CourseVerificationStatus)
  verificationStatus?: CourseVerificationStatus;
}

export class UpdateCourseMasterDto extends CreateCourseMasterDto {}

export class CreateAnnualMetricDto {
  @IsNotEmpty()
  @IsString()
  academicYear: string;

  @IsOptional()
  @IsEnum(CourseMetricScope)
  scope?: CourseMetricScope;

  @IsOptional()
  @IsString()
  region?: string;

  @IsOptional()
  @IsString()
  collegeId?: string;

  @IsOptional()
  @IsString()
  collegeNameOverride?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  enrolledStudents?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  graduatesCount?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  eligibleGraduates?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  studentsPlaced?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  placementRate?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  highestPackage?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  averagePackage?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  medianPackage?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  entrySalaryMin?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  entrySalaryMax?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  experiencedSalaryMin?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  experiencedSalaryMax?: number;

  @IsOptional()
  @IsString()
  salaryMeasureType?: string;

  @IsOptional()
  @IsString()
  govtSalaryNote?: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  majorRecruiters?: string[];

  @IsNotEmpty()
  @IsString()
  sourceName: string;

  @IsOptional()
  @IsString()
  sourceUrl?: string;

  @IsOptional()
  @IsString()
  sourceDocumentUrl?: string;

  @IsOptional()
  @IsString()
  sourcePublicationDate?: string;

  @IsOptional()
  @IsString()
  reportingPeriod?: string;

  @IsOptional()
  @IsString()
  methodologyNotes?: string;

  @IsOptional()
  @IsEnum(CourseVerificationStatus)
  verificationStatus?: CourseVerificationStatus;
}

export class UpdateAnnualMetricDto extends CreateAnnualMetricDto {
  @IsOptional()
  @IsString()
  rejectionReason?: string;
}

export class CreateDataSourceDto {
  @IsNotEmpty()
  @IsString()
  sourceName: string;

  @IsOptional()
  @IsString()
  sourceType?: string;

  @IsOptional()
  @IsString()
  publicationYear?: string;

  @IsOptional()
  @IsString()
  sourceUrl?: string;

  @IsOptional()
  @IsString()
  documentUrl?: string;

  @IsOptional()
  @IsString()
  lastVerifiedDate?: string;

  @IsOptional()
  @IsString()
  methodologyNotes?: string;

  @IsOptional()
  @IsString()
  limitations?: string;

  @IsOptional()
  @IsEnum(CourseVerificationStatus)
  verificationStatus?: CourseVerificationStatus;
}

export class CurateRecommendedCollegeDto {
  @IsNotEmpty()
  @IsString()
  collegeId: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  priority?: number;

  @IsOptional()
  @IsString()
  reason?: string;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @IsOptional()
  @IsString()
  validFrom?: string;

  @IsOptional()
  @IsString()
  validUntil?: string;
}

export class CreateCourseMasterRequestDto {
  @IsNotEmpty()
  @IsString()
  requestedName: string;

  @IsOptional()
  @IsEnum(CourseCategory)
  category?: CourseCategory;

  @IsOptional()
  @IsEnum(CourseLevel)
  level?: CourseLevel;

  @IsOptional()
  @IsString()
  stream?: string;

  @IsOptional()
  @IsString()
  specialization?: string;

  @IsOptional()
  @IsString()
  degreeType?: string;

  @IsOptional()
  @IsString()
  duration?: string;

  @IsOptional()
  @IsEnum(CourseDurationType)
  durationType?: CourseDurationType;

  @IsOptional()
  @IsEnum(CourseMode)
  mode?: CourseMode;

  @IsOptional()
  @IsString()
  shortDescription?: string;

  @IsOptional()
  @IsString()
  eligibilitySummary?: string;

  @IsOptional()
  @IsString()
  collegeId?: string;

  @IsOptional()
  proposedOfferingData?: any;
}

export class ReviewCourseMasterRequestDto {
  @IsNotEmpty()
  @IsString()
  decision: 'APPROVE_NEW' | 'LINK_EXISTING' | 'REJECT';

  @IsOptional()
  @IsString()
  existingCourseMasterId?: string;

  @IsOptional()
  @IsString()
  reviewNotes?: string;
}
