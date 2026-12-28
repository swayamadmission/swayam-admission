import {
  IsNotEmpty,
  IsString,
  IsOptional,
  IsInt,
  IsNumber,
  IsBoolean,
  IsEnum,
  IsArray,
  Min,
  IsEmail,
  Max,
} from 'class-validator';
import { Type } from 'class-transformer';
import { CollegeOwnership, CollegeType, CollegeStatus } from '@prisma/client';

export class CreateCollegeDto {
  @IsNotEmpty()
  @IsString()
  name: string;

  @IsOptional()
  @IsString()
  shortDescription?: string;

  @IsOptional()
  @IsString()
  fullDescription?: string;

  // Media
  @IsOptional()
  @IsString()
  logo?: string;

  @IsOptional()
  @IsString()
  banner?: string;

  @IsOptional()
  @IsString()
  brochureUrl?: string;

  // Identity
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1800)
  @Max(2100)
  establishedYear?: number;

  @IsOptional()
  @IsEnum(CollegeOwnership)
  ownership?: CollegeOwnership;

  @IsOptional()
  @IsEnum(CollegeType)
  type?: CollegeType;

  @IsOptional()
  @IsString()
  university?: string;

  @IsOptional()
  @IsString()
  accreditation?: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  approvals?: string[];

  // Rankings
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  ranking?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  nirfRanking?: number;

  @IsOptional()
  @IsString()
  naacGrade?: string;

  // Location
  @IsNotEmpty()
  @IsString()
  city: string;

  @IsNotEmpty()
  @IsString()
  state: string;

  @IsOptional()
  @IsString()
  stateId?: string;

  @IsOptional()
  @IsString()
  districtId?: string;

  @IsOptional()
  @IsString()
  address?: string;

  @IsOptional()
  @IsString()
  pincode?: string;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  latitude?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  longitude?: number;

  // Contact
  @IsOptional()
  @IsString()
  website?: string;

  @IsOptional()
  @IsEmail()
  email?: string;

  @IsOptional()
  @IsString()
  phone?: string;

  @IsOptional()
  @IsString()
  whatsapp?: string;

  // Placements
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  @Max(100)
  placementPercentage?: number;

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
  @IsArray()
  @IsString({ each: true })
  placementCompanies?: string[];

  @IsOptional()
  @IsString()
  placementInfo?: string;

  @IsOptional()
  @IsString()
  placementYear?: string;

  // Extended Overview, Admissions, Eligibility, Rankings, Scholarships & Reviews
  @IsOptional()
  @IsString()
  campusArea?: string;

  @IsOptional()
  @IsString()
  recognitionSummary?: string;

  @IsOptional()
  @IsArray()
  rankingHighlights?: {
    agency: string;
    rank: string;
    year?: string;
    category?: string;
  }[];

  @IsOptional()
  @IsString()
  admissionProcess?: string;

  @IsOptional()
  @IsString()
  eligibilitySummary?: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  acceptedExams?: string[];

  @IsOptional()
  @IsArray()
  importantDates?: {
    event: string;
    date: string;
    status?: string;
  }[];

  @IsOptional()
  @IsString()
  cutoffHighlights?: string;

  @IsOptional()
  @IsArray()
  scholarshipDetails?: {
    title: string;
    criteria: string;
    benefit: string;
  }[];

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  relatedTags?: string[];

  @IsOptional()
  reviewBreakdown?: {
    academics?: number;
    faculty?: number;
    infrastructure?: number;
    placements?: number;
    hostel?: number;
  };

  // Extended Courses & Fees metadata
  @IsOptional()
  @IsString()
  feeStructureNote?: string;

  @IsOptional()
  @IsString()
  oneTimeFees?: string;

  // Extended Hostel details
  @IsOptional()
  @IsString()
  hostelOverview?: string;

  @IsOptional()
  @IsString()
  hostelSecurityDeposit?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  boysHostelCapacity?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  girlsHostelCapacity?: number;

  @IsOptional()
  @IsArray()
  hostelRoomTypes?: {
    roomType: string;
    acType?: string;
    annualFee: string;
    notes?: string;
  }[];

  @IsOptional()
  @IsString()
  transportDetails?: string;

  // Extended Placement metrics & trends
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  totalRecruiters?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  totalOffers?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  internationalHighestPackage?: number;

  @IsOptional()
  @IsString()
  internshipSupport?: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  placementSectors?: string[];

  @IsOptional()
  @IsArray()
  placementStats?: {
    year: string;
    placementRate?: string;
    highestPackage?: string;
    averagePackage?: string;
    companiesVisited?: string;
  }[];

  // Extended Study Materials / Academic Resources
  @IsOptional()
  @IsArray()
  academicResources?: {
    title: string;
    type?: string;
    fileUrl: string;
    description?: string;
  }[];

  // Extended Gallery & Campus Videos
  @IsOptional()
  @IsString()
  campusVideoUrl?: string;

  @IsOptional()
  @IsArray()
  campusVideos?: {
    title: string;
    videoUrl: string;
    category?: string;
  }[];

  // Facilities & Hostel
  @IsOptional()
  @IsBoolean()
  hostelAvailable?: boolean;

  @IsOptional()
  @IsBoolean()
  boysHostelAvailable?: boolean;

  @IsOptional()
  @IsBoolean()
  girlsHostelAvailable?: boolean;

  @IsOptional()
  @IsString()
  hostelFee?: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  hostelFacilities?: string[];

  @IsOptional()
  @IsString()
  messInfo?: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  otherFacilities?: string[];

  @IsOptional()
  @IsBoolean()
  transportAvailable?: boolean;

  @IsOptional()
  @IsBoolean()
  scholarshipAvailable?: boolean;

  @IsOptional()
  @IsBoolean()
  drccAccepted?: boolean;

  // Overview additions
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  rating?: number;

  @IsOptional()
  @IsString()
  contactPerson?: string;

  // Admin
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  applicationFee?: number;

  @IsOptional()
  @IsBoolean()
  featured?: boolean;

  @IsOptional()
  @IsBoolean()
  verified?: boolean;

  @IsOptional()
  @IsEnum(CollegeStatus)
  status?: CollegeStatus;

  // SEO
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

  // Gallery (create inline)
  @IsOptional()
  @IsArray()
  gallery?: {
    imageUrl: string;
    caption?: string;
    category?: string;
    sortOrder?: number;
    isCover?: boolean;
  }[];

  // College FAQs (create inline -> CollegeFAQ)
  @IsOptional()
  @IsArray()
  faqs?: { question: string; answer: string; sortOrder?: number }[];

  @IsOptional()
  @IsArray()
  CollegeFAQ?: { question: string; answer: string; sortOrder?: number }[];

  // Courses (create inline/nested)
  @IsOptional()
  @IsArray()
  courses?: any[];
}
