import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { StorageService } from '../documents/storage.service';
import { CreateDriverDocumentDto } from './dto/create-driver-document.dto';
import { UpdateDriverDocumentDto } from './dto/update-driver-document.dto';
import { DriverUploadUrlDto } from './dto/driver-upload-url.dto';

const SOON_DAYS = 30;

export type ExpiryStatus = 'expired' | 'soon' | 'ok' | 'none';

function expiryStatus(expiryDate: Date | null): ExpiryStatus {
  if (!expiryDate) return 'none';
  const now = new Date();
  const soon = new Date();
  soon.setDate(soon.getDate() + SOON_DAYS);
  if (expiryDate < now) return 'expired';
  if (expiryDate <= soon) return 'soon';
  return 'ok';
}

@Injectable()
export class DriverDocumentsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: StorageService,
  ) {}

  async findAll(filters: { driverId?: string; type?: string; status?: string }) {
    const where: Prisma.DriverDocumentWhereInput = {};
    if (filters.driverId) where.driverId = filters.driverId;
    if (filters.type) where.type = filters.type;

    const rows = await this.prisma.driverDocument.findMany({
      where,
      orderBy: [{ expiryDate: 'asc' }, { createdAt: 'desc' }],
      include: { driver: { include: { user: { select: { firstName: true, lastName: true } } } } },
    });

    let items = rows.map((d) => ({
      ...d,
      driverName: `${d.driver.user.firstName} ${d.driver.user.lastName}`,
      expiryStatus: expiryStatus(d.expiryDate),
    }));
    if (filters.status) items = items.filter((d) => d.expiryStatus === filters.status);

    const counts = {
      expired: items.filter((d) => d.expiryStatus === 'expired').length,
      soon: items.filter((d) => d.expiryStatus === 'soon').length,
    };
    return { items, count: items.length, counts };
  }

  async create(dto: CreateDriverDocumentDto) {
    await this.ensureDriver(dto.driverId);
    return this.prisma.driverDocument.create({
      data: {
        driverId: dto.driverId,
        type: dto.type,
        fileName: dto.fileName,
        url: dto.url,
        s3Key: dto.s3Key,
        expiryDate: dto.expiryDate ? new Date(dto.expiryDate) : undefined,
      },
    });
  }

  async update(id: string, dto: UpdateDriverDocumentDto) {
    const current = await this.prisma.driverDocument.findUnique({ where: { id } });
    if (!current) throw new NotFoundException('Document not found');
    if (dto.driverId) await this.ensureDriver(dto.driverId);
    return this.prisma.driverDocument.update({
      where: { id },
      data: {
        driverId: dto.driverId,
        type: dto.type,
        fileName: dto.fileName,
        url: dto.url,
        s3Key: dto.s3Key,
        expiryDate: dto.expiryDate ? new Date(dto.expiryDate) : undefined,
      },
    });
  }

  async remove(id: string) {
    await this.prisma.driverDocument.findUniqueOrThrow({ where: { id } });
    return this.prisma.driverDocument.delete({ where: { id } });
  }

  async createUploadUrl(dto: DriverUploadUrlDto) {
    await this.ensureDriver(dto.driverId);
    const s3Key = this.storage.buildKey('drivers', dto.driverId, dto.fileName);
    const uploadUrl = await this.storage.getUploadUrl(s3Key, dto.contentType);
    return { uploadUrl, s3Key };
  }

  async getDownloadUrl(id: string) {
    const doc = await this.prisma.driverDocument.findUnique({ where: { id } });
    if (!doc) throw new NotFoundException('Document not found');
    if (!doc.s3Key) throw new BadRequestException('Ce document est un lien externe, pas de fichier stocke.');
    const downloadUrl = await this.storage.getDownloadUrl(doc.s3Key);
    return { downloadUrl };
  }

  storageEnabled() {
    return { enabled: this.storage.isEnabled() };
  }

  private async ensureDriver(driverId: string) {
    const d = await this.prisma.driver.findUnique({ where: { id: driverId } });
    if (!d) throw new NotFoundException('Driver not found');
  }
}
