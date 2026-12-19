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
import { CoursesService } from './courses.service';
import { CourseMasterService } from './course-master.service';
import { CoursesBulkService } from './courses-bulk.service';
import {
  CreateCourseDto,
  UpdateCourseDto,
  CourseQueryDto,
  CreateBranchDto,
  UpdateBranchDto,
  BranchQueryDto,
  CheckDuplicateCourseDto,
  CreateCourseMasterDto,
  UpdateCourseMasterDto,
  CreateAnnualMetricDto,
  UpdateAnnualMetricDto,
  CreateDataSourceDto,
  CurateRecommendedCollegeDto,
  CreateCourseMasterRequestDto,
  ReviewCourseMasterRequestDto,
} from './course.dto';
import { GovernanceRequestStatus } from '@prisma/client';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';

@ApiTags('Courses')
@Controller('courses')
export class CoursesController {
  constructor(
    private readonly coursesService: CoursesService,
    private readonly courseMasterService: CourseMasterService,
    private readonly coursesBulkService: CoursesBulkService,
  ) {}

  // ── Dashboard Stats ───────────────────────────────────────────────────────
  @Get('stats')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN', 'SUPER_ADMIN')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get course dashboard statistics' })
  getDashboardStats() {
    return this.coursesService.getDashboardStats();
  }

  // ── Export CSV ────────────────────────────────────────────────────────────
  @Get('export')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN', 'SUPER_ADMIN')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Export courses as CSV' })
  async exportCsv(
    @Query() query: CourseQueryDto,
    @Res() res: Response,
  ): Promise<void> {
    const filters = parseQueryFilters(query);
    const data = await this.coursesService.getExportData(filters);

    const headers = [
      'ID',
      'Name',
      'College',
      'Category',
      'Level',
      'Mode',
      'Duration',
      'Seats',
      'Total Fee',
      'Semester Fee',
      'Eligibility',
      'Entrance Exam',
      'Average Salary',
      'Status',
      'Featured',
      'Created At',
    ];

    const rows = data.map((c) => {
      const college = c.college as { name?: string } | null;
      return [
        c.id,
        `"${c.name}"`,
        `"${college?.name ?? ''}"`,
        c.category,
        c.level,
        c.mode,
        `${c.duration} ${c.durationType}`,
        c.seats ?? '',
        c.totalFees ?? '',
        c.semesterFees ?? '',
        `"${c.eligibility ?? ''}"`,
        `"${c.entranceExam ?? ''}"`,
        c.averageSalary ?? '',
        c.status,
        c.featured,
        new Date(c.createdAt).toLocaleDateString('en-IN'),
      ].join(',');
    });

    const csv = [headers.join(','), ...rows].join('\n');

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="courses_${Date.now()}.csv"`,
    );
    res.send(csv);
  }

  // ── Bulk Upload Courses (.xlsx / .csv) ───────────────────────────────────
  @Get('bulk/template')
  @ApiOperation({ summary: 'Download official bulk course import template (.xlsx or .csv)' })
  async downloadBulkTemplate(
    @Query('format') format: 'xlsx' | 'csv' = 'xlsx',
    @Query('collegeId') collegeId?: string,
    @Res() res?: Response,
  ) {
    const safeFormat = format === 'csv' ? 'csv' : 'xlsx';
    const template = await this.coursesBulkService.generateTemplate(safeFormat, collegeId);
    res!.setHeader('Content-Type', template.mimeType);
    res!.setHeader(
      'Content-Disposition',
      `attachment; filename="${template.filename}"`,
    );
    return res!.send(template.buffer);
  }

  @Post('bulk/validate')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN', 'SUPER_ADMIN', 'CONTENT_MANAGER')
  @UseInterceptors(
    FileInterceptor('file', { limits: { fileSize: 25 * 1024 * 1024 } }),
  )
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Validate bulk course .xlsx/.csv file and preview canonical matches' })
  async validateBulkUpload(
    @UploadedFile() file?: Express.Multer.File,
    @Body('rows') jsonRows?: any[],
    @Body('collegeId') bodyCollegeId?: string,
    @Query('collegeId') queryCollegeId?: string,
  ) {
    if (!file && (!Array.isArray(jsonRows) || jsonRows.length === 0)) {
      throw new BadRequestException(
        'Please upload an Excel (.xlsx) or CSV file to validate.',
      );
    }
    const result = await this.coursesBulkService.validateUpload(
      file || jsonRows!,
      bodyCollegeId || queryCollegeId,
    );
    return { success: true, data: result };
  }

  @Post('bulk/import')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN', 'SUPER_ADMIN', 'CONTENT_MANAGER')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Execute bulk course import linking offerings to canonical CourseMasters' })
  async executeBulkImport(
    @Body()
    dto: {
      rows: any[];
      updateStrategy?: 'UPDATE_EXISTING' | 'SKIP_EXISTING';
      collegeId?: string;
    },
    @Request() req: { user: { id: string } },
  ) {
    const result = await this.coursesBulkService.executeImport(
      dto.rows,
      dto.updateStrategy || 'UPDATE_EXISTING',
      req.user.id,
      dto.collegeId,
    );
    return { success: true, data: result };
  }

  // ── List ──────────────────────────────────────────────────────────────────
  @Get()
  @ApiOperation({ summary: 'List all courses with filters and pagination' })
  findAll(@Query() query: CourseQueryDto) {
    return this.coursesService.findAll(parseQueryFilters(query));
  }

  // ── Streams by Education Level ────────────────────────────────────────────
  @Get('streams')
  @ApiOperation({ summary: 'Get stream disciplines by education level' })
  getStreams(@Query('educationLevel') educationLevel?: string) {
    return this.coursesService.getStreamsByEducationLevel(educationLevel);
  }

  // ── Admin Offerings List (College-level offerings view) ──────────────────
  @Get('offerings')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN', 'SUPER_ADMIN', 'CONTENT_MANAGER', 'COLLEGE_MANAGER')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'List individual college course offerings (Admin)' })
  findAllOfferings(
    @Query() query: CourseQueryDto,
    @Query('courseMasterId') courseMasterId?: string,
  ) {
    return this.coursesService.findAllOfferings({
      ...parseQueryFilters(query),
      courseMasterId,
    });
  }

  // ── Canonical Course Masters & Intelligence Endpoints ────────────────────
  @Get('masters')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN', 'SUPER_ADMIN', 'CONTENT_MANAGER', 'SEO_MANAGER')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Admin list of canonical Course Masters' })
  findAdminMasters(
    @Query('q') q?: string,
    @Query('category') category?: string,
    @Query('level') level?: string,
    @Query('status') status?: string,
    @Query('verificationStatus') verificationStatus?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.courseMasterService.findAllAdminMasters({
      q,
      category,
      level,
      status,
      verificationStatus,
      page: page ? Number(page) : 1,
      limit: limit ? Number(limit) : 20,
    });
  }

  @Get('masters/compare')
  @ApiOperation({ summary: 'Compare 2 to 4 canonical Course Masters side-by-side' })
  compareMasters(@Query('ids') ids?: string) {
    if (!ids) return [];
    return this.courseMasterService.compareMasters(ids.split(','));
  }

  @Post('masters/check-duplicate')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(
    'ADMIN',
    'SUPER_ADMIN',
    'CONTENT_MANAGER',
    'COLLEGE_ADMIN',
    'COLLEGE_ADMISSION_OFFICER',
    'COLLEGE_MANAGER',
  )
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Check duplicate or near-duplicate canonical courses' })
  checkDuplicate(@Body() dto: CheckDuplicateCourseDto) {
    return this.courseMasterService.checkDuplicate(dto);
  }

  @Post('masters')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN', 'SUPER_ADMIN', 'CONTENT_MANAGER', 'SEO_MANAGER')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Create a canonical Course Master' })
  createMaster(
    @Body() dto: CreateCourseMasterDto,
    @Request() req: { user: { id: string } },
  ) {
    return this.courseMasterService.createMaster(dto, req.user.id);
  }

  @Post('masters/merge')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN', 'SUPER_ADMIN')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Merge duplicate Course Master into canonical target' })
  mergeMaster(
    @Body() body: { sourceMasterId: string; targetMasterId: string },
    @Request() req: { user: { id: string } },
  ) {
    return this.courseMasterService.mergeDuplicateMaster(
      body.sourceMasterId,
      body.targetMasterId,
      req.user.id,
    );
  }

  @Get('masters/:idOrSlug/colleges')
  @ApiOperation({ summary: 'Find all published colleges offering this canonical course' })
  findCollegesForMaster(
    @Param('idOrSlug') idOrSlug: string,
    @Query('q') q?: string,
    @Query('state') state?: string,
    @Query('city') city?: string,
    @Query('ownership') ownership?: string,
    @Query('type') type?: string,
    @Query('feeMin') feeMin?: string,
    @Query('feeMax') feeMax?: string,
    @Query('mode') mode?: string,
    @Query('entranceExam') entranceExam?: string,
    @Query('hasSeats') hasSeats?: string,
    @Query('sortBy') sortBy?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.courseMasterService.findCollegesForMaster(idOrSlug, {
      q,
      state,
      city,
      ownership,
      type,
      feeMin: feeMin ? Number(feeMin) : undefined,
      feeMax: feeMax ? Number(feeMax) : undefined,
      mode,
      entranceExam,
      hasSeats: hasSeats === 'true',
      sortBy,
      page: page ? Number(page) : 1,
      limit: limit ? Number(limit) : 20,
    });
  }

  @Get('masters/:idOrSlug')
  @ApiOperation({ summary: 'Get full Course Intelligence detail by ID or slug' })
  findMasterByIdOrSlug(
    @Param('idOrSlug') idOrSlug: string,
    @Query('state') state?: string,
    @Query('city') city?: string,
    @Query('budgetMax') budgetMax?: string,
    @Query('ownership') ownership?: string,
  ) {
    return this.courseMasterService.findMasterByIdOrSlug(idOrSlug, {
      includeUnverified: false,
      state,
      city,
      budgetMax: budgetMax ? Number(budgetMax) : undefined,
      ownership,
    });
  }

  @Get('masters/:id/admin-detail')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN', 'SUPER_ADMIN', 'CONTENT_MANAGER', 'SEO_MANAGER')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get full CourseMaster detail including draft/pending metrics' })
  findMasterAdminDetail(@Param('id') id: string) {
    return this.courseMasterService.findMasterByIdOrSlug(id, {
      includeUnverified: true,
    });
  }

  @Patch('masters/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN', 'SUPER_ADMIN', 'CONTENT_MANAGER', 'SEO_MANAGER')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update canonical Course Master' })
  updateMaster(
    @Param('id') id: string,
    @Body() dto: UpdateCourseMasterDto,
    @Request() req: { user: { id: string } },
  ) {
    return this.courseMasterService.updateMaster(id, dto, req.user.id);
  }

  @Delete('masters/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN', 'SUPER_ADMIN')
  @ApiBearerAuth()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Archive canonical Course Master' })
  archiveMaster(
    @Param('id') id: string,
    @Request() req: { user: { id: string } },
  ) {
    return this.courseMasterService.archiveMaster(id, req.user.id);
  }

  // ── Annual Metrics & Data Sources Governance ─────────────────────────────
  @Post('masters/:id/metrics')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(
    'ADMIN',
    'SUPER_ADMIN',
    'CONTENT_MANAGER',
    'COLLEGE_ADMIN',
    'COLLEGE_ADMISSION_OFFICER',
  )
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Add annual enrollment/placement metric record' })
  createMetric(
    @Param('id') id: string,
    @Body() dto: CreateAnnualMetricDto,
    @Request() req: { user: { id: string; role?: string } },
  ) {
    const isAdmin = ['ADMIN', 'SUPER_ADMIN', 'CONTENT_MANAGER'].includes(
      String(req.user.role || ''),
    );
    return this.courseMasterService.createAnnualMetric(
      id,
      dto,
      req.user.id,
      isAdmin,
    );
  }

  @Patch('masters/metrics/:metricId')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN', 'SUPER_ADMIN', 'CONTENT_MANAGER')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update or verify/publish annual metric record' })
  updateMetric(
    @Param('metricId') metricId: string,
    @Body() dto: UpdateAnnualMetricDto,
    @Request() req: { user: { id: string } },
  ) {
    return this.courseMasterService.updateAnnualMetric(metricId, dto, req.user.id);
  }

  @Delete('masters/metrics/:metricId')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN', 'SUPER_ADMIN')
  @ApiBearerAuth()
  deleteMetric(@Param('metricId') metricId: string) {
    return this.courseMasterService.deleteAnnualMetric(metricId);
  }

  @Post('masters/:id/sources')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN', 'SUPER_ADMIN', 'CONTENT_MANAGER')
  @ApiBearerAuth()
  addDataSource(
    @Param('id') id: string,
    @Body() dto: CreateDataSourceDto,
    @Request() req: { user: { id: string } },
  ) {
    return this.courseMasterService.addDataSource(id, dto, req.user.id);
  }

  @Delete('masters/sources/:sourceId')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN', 'SUPER_ADMIN')
  @ApiBearerAuth()
  deleteDataSource(@Param('sourceId') sourceId: string) {
    return this.courseMasterService.deleteDataSource(sourceId);
  }

  @Post('masters/:id/recommendations')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN', 'SUPER_ADMIN')
  @ApiBearerAuth()
  upsertCuratedRecommendation(
    @Param('id') id: string,
    @Body() dto: CurateRecommendedCollegeDto,
  ) {
    return this.courseMasterService.upsertCuratedRecommendation(id, dto);
  }

  @Delete('masters/recommendations/:recId')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN', 'SUPER_ADMIN')
  @ApiBearerAuth()
  deleteCuratedRecommendation(@Param('recId') recId: string) {
    return this.courseMasterService.deleteCuratedRecommendation(recId);
  }

  // ── Partner Catalog & New CourseMaster Request Governance ─────────────────
  @Get('partner/catalog')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(
    'ADMIN',
    'SUPER_ADMIN',
    'CONTENT_MANAGER',
    'COLLEGE_MANAGER',
    'COLLEGE_ADMIN',
    'COLLEGE_ADMISSION_OFFICER',
    'COLLEGE_FINANCE_OFFICER',
    'COLLEGE_REPORTING_OFFICER',
    'COLLEGE_COUNSELOR',
    'COLLEGE_VIEWER',
  )
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Search approved canonical Course Masters for partner offerings' })
  searchPartnerCatalog(
    @Query('q') q?: string,
    @Query('category') category?: string,
    @Query('level') level?: string,
    @Query('limit') limit?: string,
  ) {
    return this.courseMasterService.searchPartnerCatalog({
      q,
      category,
      level,
      limit: limit ? Number(limit) : 100,
    });
  }

  @Post('partner/requests')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(
    'ADMIN',
    'SUPER_ADMIN',
    'COLLEGE_MANAGER',
    'COLLEGE_ADMIN',
    'COLLEGE_ADMISSION_OFFICER',
    'COLLEGE_COUNSELOR',
  )
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Submit a new canonical course request (checks duplicates)' })
  createMasterRequest(
    @Body() dto: CreateCourseMasterRequestDto,
    @Request() req: { user: { id: string } },
  ) {
    return this.courseMasterService.createMasterRequest(dto, req.user.id);
  }

  @Get('requests')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(
    'ADMIN',
    'SUPER_ADMIN',
    'CONTENT_MANAGER',
    'COLLEGE_ADMIN',
    'COLLEGE_ADMISSION_OFFICER',
    'COLLEGE_COUNSELOR',
  )
  @ApiBearerAuth()
  @ApiOperation({ summary: 'List CourseMasterRequests (Admin sees all; Partner sees own college)' })
  findMasterRequests(
    @Query('status') status?: GovernanceRequestStatus,
    @Request() req?: { user: { id: string } },
  ) {
    return this.courseMasterService.findMasterRequests(status, req?.user?.id);
  }

  @Patch('requests/:id/review')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN', 'SUPER_ADMIN', 'CONTENT_MANAGER')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Approve, link existing, or reject a CourseMasterRequest' })
  reviewMasterRequest(
    @Param('id') id: string,
    @Body() dto: ReviewCourseMasterRequestDto,
    @Request() req: { user: { id: string } },
  ) {
    return this.courseMasterService.reviewMasterRequest(id, dto, req.user.id);
  }

  // ── Detail ────────────────────────────────────────────────────────────────
  @Get(':id')
  @ApiOperation({ summary: 'Get course by ID' })
  findById(@Param('id') id: string) {
    return this.coursesService.findById(id);
  }

  // ── Create ────────────────────────────────────────────────────────────────
  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN', 'SUPER_ADMIN')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Create a new course' })
  create(
    @Body() dto: CreateCourseDto,
    @Request() req: { user: { id: string } },
  ) {
    return this.coursesService.create(dto, req.user.id);
  }

  // ── Update ────────────────────────────────────────────────────────────────
  @Patch(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN', 'SUPER_ADMIN')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update a course' })
  update(
    @Param('id') id: string,
    @Body() dto: UpdateCourseDto,
    @Request() req: { user: { id: string } },
  ) {
    return this.coursesService.update(id, dto, req.user.id);
  }

  // ── Soft Delete ───────────────────────────────────────────────────────────
  @Delete(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN', 'SUPER_ADMIN')
  @ApiBearerAuth()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Soft delete a course' })
  softDelete(
    @Param('id') id: string,
    @Request() req: { user: { id: string } },
  ) {
    return this.coursesService.softDelete(id, req.user.id);
  }

  // ── Public: Get Branches for Course ───────────────────────────────────────
  @Get(':courseId/branches')
  @ApiOperation({ summary: 'Get active branches for a course' })
  getBranches(
    @Param('courseId') courseId: string,
    @Query() query: BranchQueryDto,
  ) {
    return this.coursesService.getBranchesForCourse(courseId, query.status);
  }

  // ── Admin: Create Branch ──────────────────────────────────────────────────
  @Post(':courseId/branches')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN', 'SUPER_ADMIN')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Create a new branch for a course' })
  createBranch(
    @Param('courseId') courseId: string,
    @Body() dto: CreateBranchDto,
    @Request() req: { user: { id: string } },
  ) {
    return this.coursesService.createBranch(courseId, dto, req.user.id);
  }

  // ── Admin: Update Branch ──────────────────────────────────────────────────
  @Patch(':courseId/branches/:branchId')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN', 'SUPER_ADMIN')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update a branch for a course' })
  updateBranch(
    @Param('courseId') courseId: string,
    @Param('branchId') branchId: string,
    @Body() dto: UpdateBranchDto,
    @Request() req: { user: { id: string } },
  ) {
    return this.coursesService.updateBranch(courseId, branchId, dto, req.user.id);
  }

  // ── Admin: Delete Branch ──────────────────────────────────────────────────
  @Delete(':courseId/branches/:branchId')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN', 'SUPER_ADMIN')
  @ApiBearerAuth()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Delete a branch if no leads/applications reference it' })
  deleteBranch(
    @Param('courseId') courseId: string,
    @Param('branchId') branchId: string,
    @Request() req: { user: { id: string } },
  ) {
    return this.coursesService.deleteBranch(courseId, branchId, req.user.id);
  }
}

// ─── Pure helper (no class needed) ──────────────────────────────────────────
function parseOptionalBool(val: unknown): boolean | undefined {
  if (val === 'true' || val === true) return true;
  if (val === 'false' || val === false) return false;
  return undefined;
}

function parseOptionalNumber(val: unknown): number | undefined {
  if (val === undefined || val === null || val === '') return undefined;
  const num = Number(val);
  return Number.isFinite(num) ? num : undefined;
}

function parseQueryFilters(query: CourseQueryDto) {
  return {
    q: query.q,
    page: query.page ? Number(query.page) : undefined,
    limit: query.limit ? Number(query.limit) : undefined,
    category: query.category,
    level: query.level,
    mode: query.mode,
    collegeId: query.collegeId,
    state: query.state,
    status: query.status,
    featured: parseOptionalBool(query.featured),
    popular: parseOptionalBool(query.popular),
    creditCardAvailable: parseOptionalBool(query.creditCardAvailable),
    creditCardState: query.creditCardState,
    biharCreditCard: parseOptionalBool(query.biharCreditCard),
    educationLevel: query.educationLevel,
    stream: query.stream,
    entryType: query.entryType,
    feeRange: query.feeRange,
    minBudget: parseOptionalNumber(query.minBudget),
    maxBudget: parseOptionalNumber(query.maxBudget),
    duration: query.duration,
    sortBy: query.sortBy,
    sortOrder: query.sortOrder,
  };
}
