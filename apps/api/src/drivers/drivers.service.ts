import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import * as bcrypt from 'bcryptjs';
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
    if (!dto.userId && !dto.user) {
      throw new BadRequestException('userId ou user est requis');
    }

    // Hash hors transaction pour limiter sa duree (latence Neon)
    const passwordHash =
      !dto.userId && dto.user ? await bcrypt.hash(dto.user.password, 10) : undefined;

    return this.prisma.$transaction(
      async (tx) => {
        let userId = dto.userId;

        if (!userId && dto.user) {
          const email = dto.user.email.toLowerCase();
          const existing = await tx.user.findUnique({
            where: { email },
            include: { driver: true },
          });

          if (existing) {
            if (existing.driver) {
              throw new ConflictException('Cet utilisateur est deja chauffeur');
            }
            // Recovery : rattache un compte orphelin (cree sans profil chauffeur)
            userId = existing.id;
          } else {
            const viewerRole = await tx.role.findUnique({ where: { name: 'viewer' } });
            const createdUser = await tx.user.create({
              data: {
                companyId: dto.user.companyId,
                email,
                firstName: dto.user.firstName,
                lastName: dto.user.lastName,
                passwordHash,
                roles: viewerRole ? { create: { roleId: viewerRole.id } } : undefined,
              },
            });
            userId = createdUser.id;
          }
        } else if (userId) {
          const existingDriver = await tx.driver.findUnique({ where: { userId } });
          if (existingDriver) {
            throw new ConflictException('Cet utilisateur est deja chauffeur');
          }
        }

        return tx.driver.create({
          data: {
            userId: userId!,
            licenseNumber: dto.licenseNumber,
            licenseExpiry: new Date(dto.licenseExpiry),
            phone: dto.phone,
            dateOfBirth: dto.dateOfBirth ? new Date(dto.dateOfBirth) : undefined,
            address: dto.address,
            nationalId: dto.nationalId,
            hireDate: dto.hireDate ? new Date(dto.hireDate) : undefined,
            emergencyContact: dto.emergencyContact,
            emergencyPhone: dto.emergencyPhone,
          },
          include: { user: true },
        });
      },
      { timeout: 15000, maxWait: 10000 },
    );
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
        dateOfBirth: dto.dateOfBirth ? new Date(dto.dateOfBirth) : undefined,
        address: dto.address,
        nationalId: dto.nationalId,
        hireDate: dto.hireDate ? new Date(dto.hireDate) : undefined,
        emergencyContact: dto.emergencyContact,
        emergencyPhone: dto.emergencyPhone,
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
