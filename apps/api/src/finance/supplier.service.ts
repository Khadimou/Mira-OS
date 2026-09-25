import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateSupplierDto } from './dto/create-supplier.dto';
import { UpdateSupplierDto } from './dto/update-supplier.dto';

@Injectable()
export class SupplierService {
  constructor(private readonly prisma: PrismaService) {}

  findAll() {
    return this.prisma.supplier.findMany({
      orderBy: { name: 'asc' },
      include: { _count: { select: { expenses: true } } },
    });
  }

  findOne(id: string) {
    return this.prisma.supplier.findUniqueOrThrow({
      where: { id },
      include: { expenses: { orderBy: { date: 'desc' }, take: 20, include: { vehicle: { select: { plate: true } } } } },
    });
  }

  create(dto: CreateSupplierDto) {
    return this.prisma.supplier.create({ data: dto });
  }

  async update(id: string, dto: UpdateSupplierDto) {
    await this.prisma.supplier.findUniqueOrThrow({ where: { id } });
    return this.prisma.supplier.update({ where: { id }, data: dto });
  }

  async remove(id: string) {
    await this.prisma.supplier.findUniqueOrThrow({ where: { id } });
    return this.prisma.supplier.delete({ where: { id } });
  }
}
