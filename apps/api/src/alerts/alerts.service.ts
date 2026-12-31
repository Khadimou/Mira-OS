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
        include: {
          tracker: { include: { vehicle: { select: { brand: true, model: true, plate: true } } } },
          vehicle: { select: { brand: true, model: true, plate: true } },
        },
      }),
      this.prisma.alert.count({ where: { acknowledgedAt: null } }),
    ]);
    return { items, count: items.length, openCount };
  }

  findOne(id: string) {
    return this.prisma.alert.findUniqueOrThrow({
      where: { id },
      include: { tracker: { include: { vehicle: true } }, vehicle: true },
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

  // Genere des alertes doc_expiry idempotentes pour les documents vehicule et permis
  // chauffeur expirant sous 30 jours. Declencheur externe (cron/GitHub Actions)
  // car Render free dort apres 15 min.
  async scanDocuments() {
    const now = new Date();
    const horizon = new Date();
    horizon.setDate(horizon.getDate() + 30);

    const existing = await this.prisma.alert.findMany({
      where: { type: 'doc_expiry', acknowledgedAt: null },
      select: { message: true },
    });
    const seen = new Set(existing.map((a) => a.message));

    const docs = await this.prisma.vehicleDocument.findMany({
      where: { expiryDate: { not: null, lte: horizon } },
      include: { vehicle: { select: { id: true, plate: true } } },
    });
    const drivers = await this.prisma.driver.findMany({
      where: { licenseExpiry: { lte: horizon } },
      include: { user: { select: { firstName: true, lastName: true } } },
    });
    const driverDocs = await this.prisma.driverDocument.findMany({
      where: { expiryDate: { not: null, lte: horizon } },
      include: { driver: { include: { user: { select: { firstName: true, lastName: true } } } } },
    });

    const toCreate: { type: string; message: string; severity: 'WARNING' | 'CRITICAL'; vehicleId?: string; driverId?: string }[] = [];

    for (const d of docs) {
      const expired = d.expiryDate! < now;
      const date = d.expiryDate!.toLocaleDateString('fr-FR');
      const message = `${d.type} - ${d.vehicle.plate} ${expired ? 'expire' : 'expire'} le ${date} (${d.fileName})`;
      if (!seen.has(message)) {
        toCreate.push({ type: 'doc_expiry', message, severity: expired ? 'CRITICAL' : 'WARNING', vehicleId: d.vehicle.id });
        seen.add(message);
      }
    }
    for (const dr of drivers) {
      const expired = dr.licenseExpiry < now;
      const date = dr.licenseExpiry.toLocaleDateString('fr-FR');
      const message = `permis - ${dr.user.firstName} ${dr.user.lastName} expire le ${date}`;
      if (!seen.has(message)) {
        toCreate.push({ type: 'doc_expiry', message, severity: expired ? 'CRITICAL' : 'WARNING' });
        seen.add(message);
      }
    }

    for (const dd of driverDocs) {
      const expired = dd.expiryDate! < now;
      const date = dd.expiryDate!.toLocaleDateString('fr-FR');
      const name = `${dd.driver.user.firstName} ${dd.driver.user.lastName}`;
      const message = `${dd.type} - ${name} expire le ${date} (${dd.fileName})`;
      if (!seen.has(message)) {
        toCreate.push({ type: 'doc_expiry', message, severity: expired ? 'CRITICAL' : 'WARNING', driverId: dd.driverId });
        seen.add(message);
      }
    }

    for (const a of toCreate) {
      await this.prisma.alert.create({ data: a });
    }
    return { created: toCreate.length, scannedDocuments: docs.length, scannedDrivers: drivers.length, scannedDriverDocuments: driverDocs.length };
  }

  async remove(id: string) {
    await this.prisma.alert.findUniqueOrThrow({ where: { id } });
    return this.prisma.alert.delete({ where: { id } });
  }
}
