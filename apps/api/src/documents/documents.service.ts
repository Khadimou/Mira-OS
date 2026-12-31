import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateDocumentDto } from './dto/create-document.dto';
import { UpdateDocumentDto } from './dto/update-document.dto';
import { UploadUrlDto } from './dto/upload-url.dto';
import { StorageService } from './storage.service';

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
export class DocumentsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: StorageService,
  ) {}

  async findAll(filters: { vehicleId?: string; type?: string; status?: string }) {
    const where: Prisma.VehicleDocumentWhereInput = {};
    if (filters.vehicleId) where.vehicleId = filters.vehicleId;
    if (filters.type) where.type = filters.type;

    const rows = await this.prisma.vehicleDocument.findMany({
      where,
      orderBy: [{ expiryDate: 'asc' }, { createdAt: 'desc' }],
      include: { vehicle: { select: { brand: true, model: true, plate: true } } },
    });

    let items = rows.map((d) => ({ ...d, expiryStatus: expiryStatus(d.expiryDate) }));
    if (filters.status) items = items.filter((d) => d.expiryStatus === filters.status);

    const counts = {
      expired: items.filter((d) => d.expiryStatus === 'expired').length,
      soon: items.filter((d) => d.expiryStatus === 'soon').length,
    };
    return { items, count: items.length, counts };
  }

  async create(dto: CreateDocumentDto) {
    await this.ensureVehicle(dto.vehicleId);
    return this.prisma.vehicleDocument.create({
      data: {
        vehicleId: dto.vehicleId,
        type: dto.type,
        fileName: dto.fileName,
        url: dto.url,
        s3Key: dto.s3Key,
        expiryDate: dto.expiryDate ? new Date(dto.expiryDate) : undefined,
      },
    });
  }

  async update(id: string, dto: UpdateDocumentDto) {
    const current = await this.prisma.vehicleDocument.findUnique({ where: { id } });
    if (!current) throw new NotFoundException('Document not found');
    if (dto.vehicleId) await this.ensureVehicle(dto.vehicleId);
    return this.prisma.vehicleDocument.update({
      where: { id },
      data: {
        vehicleId: dto.vehicleId,
        type: dto.type,
        fileName: dto.fileName,
        url: dto.url,
        s3Key: dto.s3Key,
        expiryDate: dto.expiryDate ? new Date(dto.expiryDate) : undefined,
      },
    });
  }

  async remove(id: string) {
    await this.prisma.vehicleDocument.findUniqueOrThrow({ where: { id } });
    return this.prisma.vehicleDocument.delete({ where: { id } });
  }

  async createUploadUrl(dto: UploadUrlDto) {
    await this.ensureVehicle(dto.vehicleId);
    const s3Key = this.storage.buildKey('vehicles', dto.vehicleId, dto.fileName);
    const uploadUrl = await this.storage.getUploadUrl(s3Key, dto.contentType);
    return { uploadUrl, s3Key };
  }

  async getDownloadUrl(id: string) {
    const doc = await this.prisma.vehicleDocument.findUnique({ where: { id } });
    if (!doc) throw new NotFoundException('Document not found');
    if (!doc.s3Key) throw new BadRequestException('Ce document est un lien externe, pas de fichier stocke.');
    const downloadUrl = await this.storage.getDownloadUrl(doc.s3Key);
    return { downloadUrl };
  }

  storageEnabled() {
    return { enabled: this.storage.isEnabled() };
  }

  private async ensureVehicle(vehicleId: string) {
    const v = await this.prisma.vehicle.findUnique({ where: { id: vehicleId } });
    if (!v) throw new NotFoundException('Vehicle not found');
  }
}
