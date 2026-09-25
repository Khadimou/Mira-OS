import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateDriverDto } from './dto/create-driver.dto';
import { UpdateDriverDto } from './dto/update-driver.dto';
import { AssignVehicleDto } from './dto/assign-vehicle.dto';

@Injectable()
export class DriversService {
  constructor(private readonly prisma: PrismaService) {}

  findAll() {
    return this.prisma.driver.findMany({
      include: {
        user: true,
        contracts: { where: { isActive: true }, include: { vehicle: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  findOne(id: string) {
    return this.prisma.driver.findUniqueOrThrow({
      where: { id },
      include: {
        user: true,
        contracts: { include: { vehicle: true }, orderBy: { startDate: 'desc' } },
      },
    });
  }

  async create(dto: CreateDriverDto) {
    return this.prisma.driver.create({
      data: {
        userId: dto.userId,
        licenseNumber: dto.licenseNumber,
        licenseExpiry: new Date(dto.licenseExpiry),
        phone: dto.phone,
      },
      include: { user: true },
    });
  }

  async update(id: string, dto: UpdateDriverDto) {
    const driver = await this.prisma.driver.findUnique({ where: { id } });
    if (!driver) throw new NotFoundException('Driver not found');

    return this.prisma.driver.update({
      where: { id },
      data: {
        licenseNumber: dto.licenseNumber,
        licenseExpiry: dto.licenseExpiry ? new Date(dto.licenseExpiry) : undefined,
        phone: dto.phone,
      },
      include: { user: true },
    });
  }

  async assignVehicle(driverId: string, dto: AssignVehicleDto) {
    const driver = await this.prisma.driver.findUnique({ where: { id: driverId } });
    if (!driver) throw new NotFoundException('Driver not found');

    const activeForVehicle = await this.prisma.driverContract.findFirst({
      where: { vehicleId: dto.vehicleId, isActive: true },
    });
    if (activeForVehicle) throw new ConflictException('Vehicle already has an active driver');

    await this.prisma.driverContract.updateMany({
      where: { driverId, isActive: true },
      data: { isActive: false, endDate: new Date() },
    });

    return this.prisma.driverContract.create({
      data: {
        driverId,
        vehicleId: dto.vehicleId,
        type: dto.type,
        startDate: new Date(dto.startDate),
        terms: dto.terms as any,
        isActive: true,
      },
      include: { vehicle: true, driver: { include: { user: true } } },
    });
  }

  async unassignVehicle(driverId: string) {
    const result = await this.prisma.driverContract.updateMany({
      where: { driverId, isActive: true },
      data: { isActive: false, endDate: new Date() },
    });
    return { updated: result.count };
  }
}
