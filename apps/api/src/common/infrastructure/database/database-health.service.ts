import { Injectable } from '@nestjs/common';

import { PrismaService } from './prisma.service';

@Injectable()
export class DatabaseHealthService {
  constructor(private readonly prisma: PrismaService) {}

  async checkReadiness(): Promise<{ status: 'up' | 'down'; message?: string }> {
    try {
      await this.prisma.$queryRawUnsafe('SELECT 1');
      return { status: 'up' };
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Database readiness check failed';
      return {
        status: 'down',
        message,
      };
    }
  }
}
