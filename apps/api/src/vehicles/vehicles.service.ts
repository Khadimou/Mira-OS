import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateVehicleDto } from './dto/create-vehicle.dto';
import { UpdateVehicleDto } from './dto/update-vehicle.dto';
import { CreateVehicleDocumentDto } from './dto/create-vehicle-document.dto';

@Injectable()
export class VehiclesService {
  constructor(private readonly prisma: PrismaService) {}

  findAll() {
    return this.prisma.vehicle.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        legalEntity: true,
        trackers: true,
        driverContracts: { where: { isActive: true }, include: { driver: { include: { user: true } } } },
      },
    });
  }

  findOne(id: string) {
    return this.prisma.vehicle.findUniqueOrThrow({
      where: { id },
      include: {
        legalEntity: { include: { company: true } },
        documents: { orderBy: { createdAt: 'desc' } },
        trackers: true,
        driverContracts: { include: { driver: { include: { user: true } } }, orderBy: { startDate: 'desc' } },
        revenues: { orderBy: { date: 'desc' }, take: 20 },
        expenses: { orderBy: { date: 'desc' }, take: 20 },
        maintenanceOrders: { orderBy: { createdAt: 'desc' }, take: 20 },
      },
    });
  }

  async create(dto: CreateVehicleDto) {
    await this.ensureUnique(dto.vin, dto.plate);
    return this.prisma.vehicle.create({
      data: {
        ...dto,
        acquisitionDate: dto.acquisitionDate ? new Date(dto.acquisitionDate) : undefined,
        acquisitionCost: dto.acquisitionCost,
        firstRegistrationDate: dto.firstRegistrationDate ? new Date(dto.firstRegistrationDate) : undefined,
      },
    });
  }

  async update(id: string, dto: UpdateVehicleDto) {
    const vehicle = await this.prisma.vehicle.findUnique({ where: { id } });
    if (!vehicle) throw new NotFoundException('Vehicle not found');

    if ((dto.vin && dto.vin !== vehicle.vin) || (dto.plate && dto.plate !== vehicle.plate)) {
      await this.ensureUnique(dto.vin ?? vehicle.vin, dto.plate ?? vehicle.plate, id);
    }

    return this.prisma.vehicle.update({
      where: { id },
      data: {
        ...dto,
        acquisitionDate: dto.acquisitionDate ? new Date(dto.acquisitionDate) : undefined,
        firstRegistrationDate: dto.firstRegistrationDate ? new Date(dto.firstRegistrationDate) : undefined,
      },
    });
  }

  remove(id: string) {
    return this.prisma.vehicle.delete({ where: { id } });
  }

  addDocument(vehicleId: string, dto: CreateVehicleDocumentDto) {
    return this.prisma.vehicleDocument.create({
      data: {
        vehicleId,
        type: dto.type,
        fileName: dto.fileName,
        s3Key: dto.s3Key,
        url: dto.url,
        expiryDate: dto.expiryDate ? new Date(dto.expiryDate) : undefined,
      },
    });
  }

  documentsExpiring(days = 30) {
    const until = new Date();
    until.setDate(until.getDate() + days);
    return this.prisma.vehicleDocument.findMany({
      where: { expiryDate: { lte: until } },
      include: { vehicle: true },
      orderBy: { expiryDate: 'asc' },
    });
  }

  async economics(id: string, from?: string, to?: string) {
    const vehicle = await this.prisma.vehicle.findUnique({ where: { id } });
    if (!vehicle) throw new NotFoundException('Vehicle not found');

    const dateFilter = {
      gte: from ? new Date(from) : undefined,
      lte: to ? new Date(to) : undefined,
    };

    const [revenues, expenses] = await Promise.all([
      this.prisma.revenueTransaction.aggregate({
        where: { vehicleId: id, date: dateFilter },
        _sum: { amount: true },
        _count: true,
      }),
      this.prisma.expense.aggregate({
        where: { vehicleId: id, date: dateFilter },
        _sum: { amount: true },
        _count: true,
      }),
    ]);

    const revenue = Number(revenues._sum.amount ?? 0);
    const expense = Number(expenses._sum.amount ?? 0);
    const mileage = vehicle.mileage || 0;

    return {
      vehicleId: id,
      revenue,
      expense,
      margin: revenue - expense,
      revenueCount: revenues._count,
      expenseCount: expenses._count,
      mileage,
      revenuePerKm: mileage > 0 ? revenue / mileage : null,
      costPerKm: mileage > 0 ? expense / mileage : null,
    };
  }

  private async ensureUnique(vin: string, plate: string, excludeId?: string) {
    const existing = await this.prisma.vehicle.findFirst({
      where: {
        OR: [{ vin }, { plate }],
        NOT: excludeId ? { id: excludeId } : undefined,
      },
    });
    if (existing) throw new ConflictException('VIN or plate already exists');
  }
}
