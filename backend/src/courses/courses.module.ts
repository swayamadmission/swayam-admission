import { Module } from '@nestjs/common';
import { CoursesController } from './courses.controller';
import { CoursesService } from './courses.service';
import { CourseMasterService } from './course-master.service';
import { CoursesBulkService } from './courses-bulk.service';
import { PrismaModule } from '../prisma/prisma.module';
import { AuditModule } from '../audit/audit.module';

@Module({
  imports: [PrismaModule, AuditModule],
  controllers: [CoursesController],
  providers: [CoursesService, CourseMasterService, CoursesBulkService],
  exports: [CoursesService, CourseMasterService, CoursesBulkService],
})
export class CoursesModule {}
