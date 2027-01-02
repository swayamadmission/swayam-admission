import { Module } from '@nestjs/common';
import { ScholarshipsController } from './scholarships.controller';
import { ScholarshipsService } from './scholarships.service';
import { ScholarshipsBulkService } from './scholarships-bulk.service';
import { PrismaModule } from '../prisma/prisma.module';
import { AuditModule } from '../audit/audit.module';
import { NotificationsModule } from '../notifications/notifications.module';

@Module({
  imports: [PrismaModule, AuditModule, NotificationsModule],
  controllers: [ScholarshipsController],
  providers: [ScholarshipsService, ScholarshipsBulkService],
  exports: [ScholarshipsService, ScholarshipsBulkService],
})
export class ScholarshipsModule {}
