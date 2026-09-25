import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { ExpenseCategory, Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateExpenseDto } from './dto/create-expense.dto';
import { UpdateExpenseDto } from './dto/update-expense.dto';

@Injectable()
export class ExpenseService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(filters: { vehicleId?: string; category?: ExpenseCategory; from?: string; to?: string }) {
    const where: Prisma.ExpenseWhereInput = {};
    if (filters.vehicleId) where.vehicleId = filters.vehicleId;
    if (filters.category) where.category = filters.category;
    if (filters.from || filters.to) {
      where.date = {};
      if (filters.from) where.date.gte = new Date(filters.from);
      if (filters.to) where.date.lte = new Date(filters.to);
    }
    const [items, sum] = await Promise.all([
      this.prisma.expense.findMany({
        where,
        orderBy: { date: 'desc' },
        include: {
          vehicle: { select: { brand: true, model: true, plate: true } },
          supplier: { select: { id: true, name: true } },
        },
      }),
      this.prisma.expense.aggregate({ where, _sum: { amount: true } }),
    ]);
    return { items, total: Number(sum._sum.amount ?? 0), count: items.length };
  }

  findOne(id: string) {
    return this.prisma.expense.findUniqueOrThrow({
      where: { id },
      include: { vehicle: true, supplier: true },
    });
  }

  async create(dto: CreateExpenseDto) {
    await this.ensureVehicle(dto.vehicleId);
    if (dto.supplierId) await this.ensureSupplier(dto.supplierId);
    this.ensureNotFuture(dto.date);
    return this.prisma.expense.create({
      data: { ...dto, date: new Date(dto.date) },
    });
  }

  async update(id: string, dto: UpdateExpenseDto) {
    await this.prisma.expense.findUniqueOrThrow({ where: { id } });
    if (dto.vehicleId) await this.ensureVehicle(dto.vehicleId);
    if (dto.supplierId) await this.ensureSupplier(dto.supplierId);
    if (dto.date) this.ensureNotFuture(dto.date);
    return this.prisma.expense.update({
      where: { id },
      data: { ...dto, date: dto.date ? new Date(dto.date) : undefined },
    });
  }

  async remove(id: string) {
    await this.prisma.expense.findUniqueOrThrow({ where: { id } });
    return this.prisma.expense.delete({ where: { id } });
  }

  private async ensureVehicle(vehicleId: string) {
    const v = await this.prisma.vehicle.findUnique({ where: { id: vehicleId } });
    if (!v) throw new NotFoundException('Vehicle not found');
  }

  private async ensureSupplier(supplierId: string) {
    const s = await this.prisma.supplier.findUnique({ where: { id: supplierId } });
    if (!s) throw new NotFoundException('Supplier not found');
  }

  private ensureNotFuture(date: string) {
    if (new Date(date) > new Date()) throw new BadRequestException('Date cannot be in the future');
  }
}
