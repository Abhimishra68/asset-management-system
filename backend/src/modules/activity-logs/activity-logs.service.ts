import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class ActivityLogsService {
  constructor(private prisma: PrismaService) {}

  /**
   * Record a system activity audit trail
   */
  async createLog(actorId: string, action: string, entityType: string, entityId: string, metadata?: any) {
    return this.prisma.activityLog.create({
      data: {
        actorId,
        action,
        entityType,
        entityId,
        metadata: metadata || null,
      },
    });
  }

  /**
   * Get filterable audit trail
   */
  async listLogs(actorId?: string, entityType?: string, limit = 50) {
    const where: any = {};
    if (actorId) where.actorId = actorId;
    if (entityType) where.entityType = entityType;

    return this.prisma.activityLog.findMany({
      where,
      orderBy: { timestamp: 'desc' },
      take: limit,
    });
  }
}
