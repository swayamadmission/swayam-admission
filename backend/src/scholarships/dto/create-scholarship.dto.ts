import {
  IsNotEmpty,
  IsString,
  IsOptional,
  IsNumber,
  IsBoolean,
  IsArray,
  Min,
} from 'class-validator';
import { Type } from 'class-transformer';

export class CreateScholarshipDto {
  @IsNotEmpty()
  @IsString()
  scholarshipName: string;

  @IsOptional()
  @IsString()
  provider?: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsString()
  scholarshipType?: string; // Merit Based, Need Based, Minority, Sports, Special Ability, General

  @IsOptional()
  @IsString()
  category?: string; // Central, State, Private, Corporate, NGO, University

  @IsOptional()
  @IsString()
  gender?: string; // ALL, MALE, FEMALE, OTHER

  @IsOptional()
  @IsString()
  state?: string;

  @IsOptional()
  @IsString()
  stateId?: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  states?: string[];

  @IsOptional()
  @IsString()
  country?: string;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  incomeLimit?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  requiredMarks?: number;

  @IsOptional()
  @IsString()
  eligibility?: string;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  amount?: number;

  @IsOptional()
  @IsString()
  currency?: string;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  percentage?: number;

  @IsOptional()
  @IsString()
  applicationMode?: string; // ONLINE, OFFLINE, HYBRID

  @IsOptional()
  @IsString()
  applicationStart?: string;

  @IsOptional()
  @IsString()
  applicationEnd?: string;

  @IsOptional()
  @IsBoolean()
  renewalRequired?: boolean;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  requiredDocuments?: string[];

  @IsOptional()
  @IsString()
  officialWebsite?: string;

  @IsOptional()
  faqs?: any;

  // ── SEO Fields ────────────────────────────────────────────────────────────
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
  metaRobots?: string;

  @IsOptional()
  @IsString()
  ogTitle?: string;

  @IsOptional()
  @IsString()
  ogDescription?: string;

  @IsOptional()
  @IsString()
  ogImage?: string;

  @IsOptional()
  @IsString()
  twitterCard?: string;

  @IsOptional()
  @IsBoolean()
  sitemapInclusion?: boolean;

  // ── AEO Fields ────────────────────────────────────────────────────────────
  @IsOptional()
  @IsString()
  aiSummary?: string;

  @IsOptional()
  @IsString()
  tldr?: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  keyTakeaways?: string[];

  @IsOptional()
  aeoQuickAnswers?: any;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  voiceQueries?: string[];

  // ── GEO Fields ────────────────────────────────────────────────────────────
  @IsOptional()
  @IsString()
  geoSummary?: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  geoEntityTags?: string[];

  @IsOptional()
  @IsString()
  geoTargetRegion?: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  citations?: string[];

  @IsOptional()
  @IsBoolean()
  autoOptimizeSeo?: boolean;

  @IsOptional()
  @IsBoolean()
  featured?: boolean;

  @IsOptional()
  @IsString()
  status?: string; // PUBLISHED, DRAFT, ARCHIVED
}
