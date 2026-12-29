import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

export type FinanceConfig = {
  currency: string;
  commissionRate: number;
  driverSalary: number;
  driverBonus: number;
  vehicleReserve: number;
  otherFixedCharges: number;
};

const DEFAULTS: Record<string, string> = {
  currency: 'FCFA',
  commissionRate: '0.18',
  driverSalary: '120000',
  driverBonus: '30000',
  vehicleReserve: '100000',
  otherFixedCharges: '0',
};

@Injectable()
export class SettingsService {
  constructor(private readonly prisma: PrismaService) {}

  findAll() {
    return this.prisma.setting.findMany({ orderBy: { key: 'asc' } });
  }

  async getMap(): Promise<Record<string, string>> {
    const rows = await this.prisma.setting.findMany();
    const map: Record<string, string> = { ...DEFAULTS };
    for (const r of rows) map[r.key] = r.value;
    return map;
  }

  async getConfig(): Promise<FinanceConfig> {
    const m = await this.getMap();
    return {
      currency: m.currency ?? 'FCFA',
      commissionRate: Number(m.commissionRate ?? 0.18),
      driverSalary: Number(m.driverSalary ?? 0),
      driverBonus: Number(m.driverBonus ?? 0),
      vehicleReserve: Number(m.vehicleReserve ?? 0),
      otherFixedCharges: Number(m.otherFixedCharges ?? 0),
    };
  }

  async update(updates: Record<string, string | number>) {
    const entries = Object.entries(updates).filter(([k]) => k in DEFAULTS);
    await this.prisma.$transaction(
      entries.map(([key, value]) =>
        this.prisma.setting.upsert({
          where: { key },
          update: { value: String(value) },
          create: { key, value: String(value), label: key },
        }),
      ),
    );
    return this.findAll();
  }
}
