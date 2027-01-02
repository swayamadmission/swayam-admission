import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  Request,
  Res,
  HttpCode,
  HttpStatus,
  UseInterceptors,
  UploadedFile,
  BadRequestException,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import type { Response } from 'express';
import { ExamsService } from './exams.service';
import { ExamsBulkService } from './exams-bulk.service';
import { CreateExamDto } from './dto/create-exam.dto';
import { UpdateExamDto } from './dto/update-exam.dto';
import { ExamQueryDto } from './dto/exam-query.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';

interface ExportExamItem {
  id: string;
  examName: string;
  slug: string;
  category: string;
  level: string;
  state?: { name: string; code: string } | null;
  examMode?: string | null;
  conductedBy?: string | null;
  applicationStart?: Date | string | null;
  applicationEnd?: Date | string | null;
  examDate?: Date | string | null;
  resultDate?: Date | string | null;
  applicationFee?: number | null;
  officialWebsite?: string | null;
  seoTitle?: string | null;
  seoDescription?: string | null;
  seoScore?: number;
  aeoScore?: number;
  geoScore?: number;
  featured: boolean;
  status: string;
  createdAt: Date | string;
}

@ApiTags('Exams')
@Controller('exams')
export class ExamsController {
  constructor(
    private readonly examsService: ExamsService,
    private readonly examsBulkService: ExamsBulkService,
  ) {}

  // ── Dashboard Stats ───────────────────────────────────────────────────────
  @Get('stats')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN', 'SUPER_ADMIN', 'COUNSELOR')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get entrance exam dashboard statistics' })
  getDashboardStats() {
    return this.examsService.getDashboardStats();
  }

  // ── Bulk Upload Entrance Exams (.xlsx / .csv) ─────────────────────────────
  @Get('bulk/template')
  @ApiOperation({
    summary:
      'Download official bulk entrance exam import template (.xlsx or .csv) with Central/State & SEO/AEO/GEO fields',
  })
  async downloadBulkTemplate(
    @Query('format') format: 'xlsx' | 'csv' = 'xlsx',
    @Res() res: Response,
  ) {
    const safeFormat = format === 'csv' ? 'csv' : 'xlsx';
    const template = await this.examsBulkService.generateTemplate(safeFormat);
    res.setHeader('Content-Type', template.mimeType);
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="${template.filename}"`,
    );
    return res.send(template.buffer);
  }

  @Post('bulk/validate')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN', 'SUPER_ADMIN', 'CONTENT_MANAGER')
  @UseInterceptors(
    FileInterceptor('file', { limits: { fileSize: 25 * 1024 * 1024 } }),
  )
  @ApiBearerAuth()
  @ApiOperation({
    summary:
      'Validate bulk entrance exam .xlsx/.csv file, check duplicates, resolve Central/State levels & score SEO/AEO/GEO',
  })
  async validateBulkUpload(
    @UploadedFile() file?: Express.Multer.File,
    @Body('rows') jsonRows?: any[],
    @Body('autoEnrichSeo') autoEnrichSeo?: string | boolean,
  ) {
    if (!file && (!Array.isArray(jsonRows) || jsonRows.length === 0)) {
      throw new BadRequestException(
        'Please upload an Excel (.xlsx) or CSV file to validate.',
      );
    }
    const autoEnrich =
      autoEnrichSeo === undefined
        ? true
        : autoEnrichSeo === true || autoEnrichSeo === 'true';
    const result = await this.examsBulkService.validateUpload(
      file || jsonRows!,
      { autoEnrichSeo: autoEnrich },
    );
    return { success: true, data: result };
  }

  @Post('bulk/import')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN', 'SUPER_ADMIN', 'CONTENT_MANAGER')
  @ApiBearerAuth()
  @ApiOperation({
    summary:
      'Execute bulk entrance exam import with strict duplicate prevention and SEO/AEO/GEO enrichment',
  })
  async executeBulkImport(
    @Body()
    dto: {
      rows: any[];
      updateStrategy?: 'SKIP_EXISTING' | 'UPDATE_EXISTING';
      autoEnrichSeo?: boolean;
    },
    @Request() req: { user: { id: string } },
  ) {
    const result = await this.examsBulkService.executeImport(
      dto.rows,
      dto.updateStrategy || 'SKIP_EXISTING',
      req.user.id,
      dto.autoEnrichSeo !== false,
    );
    return { success: true, data: result };
  }

  // ── Export CSV ────────────────────────────────────────────────────────────
  @Get('export')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN', 'SUPER_ADMIN', 'COUNSELOR')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Export entrance exams as CSV' })
  async exportCsv(
    @Query() query: ExamQueryDto,
    @Res() res: Response,
  ): Promise<void> {
    const data = (await this.examsService.getExportData(
      query,
    )) as unknown as ExportExamItem[];

    const headers = [
      'ID',
      'Exam Name',
      'Slug',
      'Category',
      'Level',
      'State',
      'Exam Mode',
      'Conducted By',
      'Application Start',
      'Application End',
      'Exam Date',
      'Result Date',
      'Application Fee',
      'Official Website',
      'SEO Title',
      'SEO Score',
      'AEO Score',
      'GEO Score',
      'Featured',
      'Status',
      'Created At',
    ];

    const rows = data.map((e) =>
      [
        e.id,
        `"${e.examName}"`,
        e.slug,
        e.category,
        e.level,
        `"${e.state?.name ?? 'All India / Central'}"`,
        e.examMode ?? '',
        `"${e.conductedBy ?? ''}"`,
        e.applicationStart
          ? new Date(e.applicationStart).toLocaleDateString('en-IN')
          : '',
        e.applicationEnd
          ? new Date(e.applicationEnd).toLocaleDateString('en-IN')
          : '',
        e.examDate ? new Date(e.examDate).toLocaleDateString('en-IN') : '',
        e.resultDate ? new Date(e.resultDate).toLocaleDateString('en-IN') : '',
        e.applicationFee ?? '',
        `"${e.officialWebsite ?? ''}"`,
        `"${(e.seoTitle ?? '').replace(/"/g, '""')}"`,
        e.seoScore ?? '',
        e.aeoScore ?? '',
        e.geoScore ?? '',
        e.featured,
        e.status,
        new Date(e.createdAt).toLocaleDateString('en-IN'),
      ].join(','),
    );

    const csv = [headers.join(','), ...rows].join('\n');

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="exams_${Date.now()}.csv"`,
    );
    res.send(csv);
  }

  // ── List ──────────────────────────────────────────────────────────────────
  @Get()
  @ApiOperation({
    summary: 'List entrance exams with filtering and pagination',
  })
  findAll(@Query() query: ExamQueryDto) {
    return this.examsService.findAll(query);
  }

  // ── Detail (ID or Slug) ───────────────────────────────────────────────────
  @Get(':id')
  @ApiOperation({ summary: 'Get entrance exam details by ID or slug' })
  findById(@Param('id') id: string) {
    return this.examsService.findById(id);
  }

  // ── Create ────────────────────────────────────────────────────────────────
  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN', 'SUPER_ADMIN')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Create a new entrance exam' })
  create(@Body() dto: CreateExamDto, @Request() req: { user: { id: string } }) {
    return this.examsService.create(dto, req.user.id);
  }

  // ── Update ────────────────────────────────────────────────────────────────
  @Patch(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN', 'SUPER_ADMIN')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update an entrance exam' })
  update(
    @Param('id') id: string,
    @Body() dto: UpdateExamDto,
    @Request() req: { user: { id: string } },
  ) {
    return this.examsService.update(id, dto, req.user.id);
  }

  // ── Soft Delete ───────────────────────────────────────────────────────────
  @Delete(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN', 'SUPER_ADMIN')
  @ApiBearerAuth()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Soft delete (archive) an entrance exam' })
  softDelete(
    @Param('id') id: string,
    @Request() req: { user: { id: string } },
  ) {
    return this.examsService.softDelete(id, req.user.id);
  }
}
