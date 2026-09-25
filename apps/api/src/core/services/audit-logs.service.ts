import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class AuditLogsService {
  constructor(private readonly prisma: PrismaService) {}

  findAll(query: { entityType?: string; userId?: string; take?: string }) {
    return this.prisma.auditLog.findMany({
      where: {
        entityType: query.entityType,
        userId: query.userId,
      },
      take: query.take ? Number(query.take) : 100,
      orderBy: { createdAt: 'desc' },
      include: { user: { select: { email: true, firstName: true, lastName: true } } },
    });
  }

  create(data: {
    userId?: string;
    action: string;
    entityType: string;
    entityId: string;
    before?: unknown;
    after?: unknown;
    metadata?: unknown;
  }) {
    return this.prisma.auditLog.create({ data: data as any });
  }
}
