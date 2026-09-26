import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { MaintenanceStatus, Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateMaintenanceDto } from './dto/create-maintenance.dto';
import { UpdateMaintenanceDto } from './dto/update-maintenance.dto';

@Injectable()
export class MaintenanceService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(filters: { vehicleId?: string; status?: MaintenanceStatus }) {
    const where: Prisma.MaintenanceOrderWhereInput = {};
    if (filters.vehicleId) where.vehicleId = filters.vehicleId;
    if (filters.status) where.status = filters.status;
    const items = await this.prisma.maintenanceOrder.findMany({
      where,
      orderBy: [{ scheduledAt: 'asc' }, { createdAt: 'desc' }],
      include: { vehicle: { select: { brand: true, model: true, plate: true } } },
    });
    const cost = await this.prisma.maintenanceOrder.aggregate({ where, _sum: { totalCost: true } });
    return { items, totalCost: Number(cost._sum.totalCost ?? 0), count: items.length };
  }

  findOne(id: string) {
    return this.prisma.maintenanceOrder.findUniqueOrThrow({
      where: { id },
      include: { vehicle: true },
    });
  }

  async create(dto: CreateMaintenanceDto) {
    await this.ensureVehicle(dto.vehicleId);
    this.validateStatusDates(dto.status, dto.completedAt);
    return this.prisma.maintenanceOrder.create({
      data: {
        ...dto,
        scheduledAt: dto.scheduledAt ? new Date(dto.scheduledAt) : undefined,
        completedAt: dto.completedAt ? new Date(dto.completedAt) : undefined,
      },
    });
  }

  async update(id: string, dto: UpdateMaintenanceDto) {
    const current = await this.prisma.maintenanceOrder.findUnique({ where: { id } });
    if (!current) throw new NotFoundException('Maintenance order not found');
    if (dto.vehicleId) await this.ensureVehicle(dto.vehicleId);

    const nextStatus = dto.status ?? current.status;
    const nextCompletedAt = dto.completedAt !== undefined ? dto.completedAt : current.completedAt?.toISOString();
    // Auto-stamp completion date when moving to COMPLETED without an explicit date
    const completedAt =
      nextStatus === 'COMPLETED' && !nextCompletedAt
        ? new Date()
        : dto.completedAt
          ? new Date(dto.completedAt)
          : undefined;

    return this.prisma.maintenanceOrder.update({
      where: { id },
      data: {
        ...dto,
        scheduledAt: dto.scheduledAt ? new Date(dto.scheduledAt) : undefined,
        completedAt,
      },
    });
  }

  async remove(id: string) {
    await this.prisma.maintenanceOrder.findUniqueOrThrow({ where: { id } });
    return this.prisma.maintenanceOrder.delete({ where: { id } });
  }

  private async ensureVehicle(vehicleId: string) {
    const v = await this.prisma.vehicle.findUnique({ where: { id: vehicleId } });
    if (!v) throw new NotFoundException('Vehicle not found');
  }

  private validateStatusDates(status?: MaintenanceStatus, completedAt?: string) {
    if (completedAt && status && status !== 'COMPLETED') {
      throw new BadRequestException('completedAt only allowed when status is COMPLETED');
    }
  }
}
