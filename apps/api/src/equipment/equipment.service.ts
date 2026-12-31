import { Injectable, NotFoundException } from '@nestjs/common';
import { EquipmentStatus, Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateEquipmentDto } from './dto/create-equipment.dto';
import { UpdateEquipmentDto } from './dto/update-equipment.dto';

@Injectable()
export class EquipmentService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(filters: { status?: EquipmentStatus; vehicleId?: string }) {
    const where: Prisma.EquipmentWhereInput = {};
    if (filters.status) where.status = filters.status;
    if (filters.vehicleId) where.assignedVehicleId = filters.vehicleId;
    const items = await this.prisma.equipment.findMany({
      where,
      orderBy: [{ createdAt: 'desc' }],
      include: { assignedVehicle: { select: { brand: true, model: true, plate: true } } },
    });
    const cost = await this.prisma.equipment.aggregate({ where, _sum: { acquisitionCost: true } });
    return { items, totalCost: Number(cost._sum.acquisitionCost ?? 0), count: items.length };
  }

  findOne(id: string) {
    return this.prisma.equipment.findUniqueOrThrow({
      where: { id },
      include: { assignedVehicle: true, company: { select: { name: true } } },
    });
  }

  async create(dto: CreateEquipmentDto) {
    await this.ensureCompany(dto.companyId);
    if (dto.assignedVehicleId) await this.ensureVehicle(dto.assignedVehicleId);
    return this.prisma.equipment.create({
      data: {
        companyId: dto.companyId,
        name: dto.name,
        category: dto.category,
        serialNumber: dto.serialNumber,
        acquisitionDate: dto.acquisitionDate ? new Date(dto.acquisitionDate) : undefined,
        acquisitionCost: dto.acquisitionCost,
        status: dto.status,
        assignedVehicleId: dto.assignedVehicleId,
        notes: dto.notes,
      },
    });
  }

  async update(id: string, dto: UpdateEquipmentDto) {
    const current = await this.prisma.equipment.findUnique({ where: { id } });
    if (!current) throw new NotFoundException('Equipment not found');
    if (dto.companyId) await this.ensureCompany(dto.companyId);
    if (dto.assignedVehicleId) await this.ensureVehicle(dto.assignedVehicleId);
    return this.prisma.equipment.update({
      where: { id },
      data: {
        companyId: dto.companyId,
        name: dto.name,
        category: dto.category,
        serialNumber: dto.serialNumber,
        acquisitionDate: dto.acquisitionDate ? new Date(dto.acquisitionDate) : undefined,
        acquisitionCost: dto.acquisitionCost,
        status: dto.status,
        assignedVehicleId: dto.assignedVehicleId,
        notes: dto.notes,
      },
    });
  }

  async remove(id: string) {
    await this.prisma.equipment.findUniqueOrThrow({ where: { id } });
    return this.prisma.equipment.delete({ where: { id } });
  }

  private async ensureCompany(companyId: string) {
    const c = await this.prisma.company.findUnique({ where: { id: companyId } });
    if (!c) throw new NotFoundException('Company not found');
  }

  private async ensureVehicle(vehicleId: string) {
    const v = await this.prisma.vehicle.findUnique({ where: { id: vehicleId } });
    if (!v) throw new NotFoundException('Vehicle not found');
  }
}
