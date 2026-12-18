import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit {
  private readonly logger = new Logger(PrismaService.name);

  onModuleInit() {
    // Connect in background so app.listen() binds PORT immediately on cloud cold starts
    void this.$connect()
      .then(() => {
        console.log('✅ PostgreSQL Connected');
      })
      .catch((err) => {
        this.logger.warn(
          `Deferred PostgreSQL warmup notice: ${err?.message || err}`,
        );
      });
  }
}
