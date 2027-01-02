import { Module } from '@nestjs/common';
import { ExamsController } from './exams.controller';
import { ExamsService } from './exams.service';
import { ExamsBulkService } from './exams-bulk.service';
import { PrismaModule } from '../prisma/prisma.module';
import { AuditModule } from '../audit/audit.module';
import { NotificationsModule } from '../notifications/notifications.module';

@Module({
  imports: [PrismaModule, AuditModule, NotificationsModule],
  controllers: [ExamsController],
  providers: [ExamsService, ExamsBulkService],
  exports: [ExamsService, ExamsBulkService],
})
export class ExamsModule {}
