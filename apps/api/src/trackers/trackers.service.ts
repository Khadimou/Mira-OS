import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateTrackerDto } from './dto/create-tracker.dto';
import { UpdateTrackerDto } from './dto/update-tracker.dto';
import { IngestPositionDto } from './dto/ingest-position.dto';

@Injectable()
export class TrackersService {
  constructor(private readonly prisma: PrismaService) {}

  findAll() {
    return this.prisma.vehicleTracker.findMany({
      orderBy: { createdAt: 'desc' },
      include: { vehicle: { select: { id: true, brand: true, model: true, plate: true } } },
    });
  }

  findOne(id: string) {
    return this.prisma.vehicleTracker.findUniqueOrThrow({
      where: { id },
      include: {
        vehicle: { select: { id: true, brand: true, model: true, plate: true } },
        positions: { orderBy: { recordedAt: 'desc' }, take: 1 },
      },
    });
  }

  async create(dto: CreateTrackerDto) {
    await this.ensureVehicle(dto.vehicleId);
    return this.prisma.vehicleTracker.create({ data: dto });
  }

  async update(id: string, dto: UpdateTrackerDto) {
    await this.prisma.vehicleTracker.findUniqueOrThrow({ where: { id } });
    if (dto.vehicleId) await this.ensureVehicle(dto.vehicleId);
    return this.prisma.vehicleTracker.update({ where: { id }, data: dto });
  }

  async remove(id: string) {
    await this.prisma.vehicleTracker.findUniqueOrThrow({ where: { id } });
    await this.prisma.position.deleteMany({ where: { trackerId: id } });
    return this.prisma.vehicleTracker.delete({ where: { id } });
  }

  // Ingest a normalized GPS event; persist position + update denormalized tracker fields
  async ingestPosition(trackerId: string, dto: IngestPositionDto) {
    await this.prisma.vehicleTracker.findUniqueOrThrow({ where: { id: trackerId } });
    const recordedAt = new Date(dto.recordedAt);
    const [position] = await this.prisma.$transaction([
      this.prisma.position.create({
        data: {
          trackerId,
          latitude: dto.latitude,
          longitude: dto.longitude,
          speed: dto.speed,
          heading: dto.heading,
          odometer: dto.odometer,
          ignition: dto.ignition,
          battery: dto.battery,
          recordedAt,
        },
      }),
      this.prisma.vehicleTracker.update({
        where: { id: trackerId },
        data: {
          lastSeenAt: recordedAt,
          lastLat: dto.latitude,
          lastLng: dto.longitude,
          status: 'ACTIVE',
        },
      }),
    ]);
    return position;
  }

  async positions(trackerId: string, opts: { from?: string; to?: string; limit?: number }) {
    await this.prisma.vehicleTracker.findUniqueOrThrow({ where: { id: trackerId } });
    const where: { trackerId: string; recordedAt?: { gte?: Date; lte?: Date } } = { trackerId };
    if (opts.from || opts.to) {
      where.recordedAt = {};
      if (opts.from) where.recordedAt.gte = new Date(opts.from);
      if (opts.to) where.recordedAt.lte = new Date(opts.to);
    }
    const items = await this.prisma.position.findMany({
      where,
      orderBy: { recordedAt: 'desc' },
      take: Math.min(opts.limit ?? 500, 2000),
    });
    return { items, count: items.length };
  }

  async lastPosition(trackerId: string) {
    await this.prisma.vehicleTracker.findUniqueOrThrow({ where: { id: trackerId } });
    return this.prisma.position.findFirst({ where: { trackerId }, orderBy: { recordedAt: 'desc' } });
  }

  // Vehicle-centric views (a vehicle may have multiple trackers)
  async vehicleTrackers(vehicleId: string) {
    await this.ensureVehicle(vehicleId);
    return this.prisma.vehicleTracker.findMany({ where: { vehicleId } });
  }

  async vehiclePositions(vehicleId: string, opts: { from?: string; to?: string; limit?: number }) {
    const trackers = await this.prisma.vehicleTracker.findMany({ where: { vehicleId }, select: { id: true } });
    if (!trackers.length) return { items: [], count: 0 };
    const where: { trackerId: { in: string[] }; recordedAt?: { gte?: Date; lte?: Date } } = {
      trackerId: { in: trackers.map((t) => t.id) },
    };
    if (opts.from || opts.to) {
      where.recordedAt = {};
      if (opts.from) where.recordedAt.gte = new Date(opts.from);
      if (opts.to) where.recordedAt.lte = new Date(opts.to);
    }
    const items = await this.prisma.position.findMany({
      where,
      orderBy: { recordedAt: 'asc' },
      take: Math.min(opts.limit ?? 1000, 5000),
    });
    return { items, count: items.length };
  }

  async vehicleLastPosition(vehicleId: string) {
    const trackers = await this.prisma.vehicleTracker.findMany({ where: { vehicleId }, select: { id: true } });
    if (!trackers.length) return null;
    return this.prisma.position.findFirst({
      where: { trackerId: { in: trackers.map((t) => t.id) } },
      orderBy: { recordedAt: 'desc' },
    });
  }

  private async ensureVehicle(vehicleId: string) {
    const v = await this.prisma.vehicle.findUnique({ where: { id: vehicleId } });
    if (!v) throw new NotFoundException('Vehicle not found');
  }
}
