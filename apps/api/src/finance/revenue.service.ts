import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateRevenueDto } from './dto/create-revenue.dto';
import { UpdateRevenueDto } from './dto/update-revenue.dto';

@Injectable()
export class RevenueService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(filters: { vehicleId?: string; from?: string; to?: string }) {
    const where: Prisma.RevenueTransactionWhereInput = {};
    if (filters.vehicleId) where.vehicleId = filters.vehicleId;
    if (filters.from || filters.to) {
      where.date = {};
      if (filters.from) where.date.gte = new Date(filters.from);
      if (filters.to) where.date.lte = new Date(filters.to);
    }
    const [items, sum] = await Promise.all([
      this.prisma.revenueTransaction.findMany({
        where,
        orderBy: { date: 'desc' },
        include: { vehicle: { select: { brand: true, model: true, plate: true } } },
      }),
      this.prisma.revenueTransaction.aggregate({ where, _sum: { amount: true } }),
    ]);
    return { items, total: Number(sum._sum.amount ?? 0), count: items.length };
  }

  findOne(id: string) {
    return this.prisma.revenueTransaction.findUniqueOrThrow({
      where: { id },
      include: { vehicle: { select: { brand: true, model: true, plate: true } } },
    });
  }

  async create(dto: CreateRevenueDto) {
    await this.ensureVehicle(dto.vehicleId);
    this.ensureNotFuture(dto.date);
    return this.prisma.revenueTransaction.create({
      data: { ...dto, date: new Date(dto.date) },
    });
  }

  async update(id: string, dto: UpdateRevenueDto) {
    await this.prisma.revenueTransaction.findUniqueOrThrow({ where: { id } });
    if (dto.vehicleId) await this.ensureVehicle(dto.vehicleId);
    if (dto.date) this.ensureNotFuture(dto.date);
    return this.prisma.revenueTransaction.update({
      where: { id },
      data: { ...dto, date: dto.date ? new Date(dto.date) : undefined },
    });
  }

  async remove(id: string) {
    await this.prisma.revenueTransaction.findUniqueOrThrow({ where: { id } });
    return this.prisma.revenueTransaction.delete({ where: { id } });
  }

  private async ensureVehicle(vehicleId: string) {
    const v = await this.prisma.vehicle.findUnique({ where: { id: vehicleId } });
    if (!v) throw new NotFoundException('Vehicle not found');
  }

  private ensureNotFuture(date: string) {
    if (new Date(date) > new Date()) throw new BadRequestException('Date cannot be in the future');
  }
}
