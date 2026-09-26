import { Injectable, NotFoundException } from '@nestjs/common';
import { AlertSeverity, Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateAlertDto } from './dto/create-alert.dto';

@Injectable()
export class AlertsService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(filters: { severity?: AlertSeverity; type?: string; acknowledged?: string }) {
    const where: Prisma.AlertWhereInput = {};
    if (filters.severity) where.severity = filters.severity;
    if (filters.type) where.type = filters.type;
    if (filters.acknowledged === 'true') where.acknowledgedAt = { not: null };
    if (filters.acknowledged === 'false') where.acknowledgedAt = null;

    const [items, openCount] = await Promise.all([
      this.prisma.alert.findMany({
        where,
        orderBy: [{ acknowledgedAt: 'asc' }, { createdAt: 'desc' }],
        include: { tracker: { include: { vehicle: { select: { brand: true, model: true, plate: true } } } } },
      }),
      this.prisma.alert.count({ where: { acknowledgedAt: null } }),
    ]);
    return { items, count: items.length, openCount };
  }

  findOne(id: string) {
    return this.prisma.alert.findUniqueOrThrow({
      where: { id },
      include: { tracker: { include: { vehicle: true } } },
    });
  }

  async create(dto: CreateAlertDto) {
    if (dto.vehicleTrackerId) {
      const t = await this.prisma.vehicleTracker.findUnique({ where: { id: dto.vehicleTrackerId } });
      if (!t) throw new NotFoundException('Tracker not found');
    }
    return this.prisma.alert.create({ data: dto });
  }

  async acknowledge(id: string) {
    await this.prisma.alert.findUniqueOrThrow({ where: { id } });
    return this.prisma.alert.update({ where: { id }, data: { acknowledgedAt: new Date() } });
  }

  async remove(id: string) {
    await this.prisma.alert.findUniqueOrThrow({ where: { id } });
    return this.prisma.alert.delete({ where: { id } });
  }
}
