import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { SettingsService } from '../settings/settings.service';
import { CreateDailyLogDto } from './dto/create-daily-log.dto';
import { UpdateDailyLogDto } from './dto/update-daily-log.dto';

const VEHICLE_SELECT = { id: true, brand: true, model: true, plate: true };

function dec(v: unknown): number {
  return v == null ? 0 : Number(v);
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

@Injectable()
export class JournalService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly settings: SettingsService,
  ) {}

  private enrich(log: any, defaultRate: number) {
    const rate = log.commissionRate != null ? Number(log.commissionRate) : defaultRate;
    const grossRevenue = dec(log.grossRevenue);
    const fuel = dec(log.fuel);
    const otherExpenses = dec(log.otherExpenses);
    const commissionAmount = round2(grossRevenue * rate);
    const revenueAfterCommission = round2(grossRevenue - commissionAmount);
    const marginBeforeFixed = round2(revenueAfterCommission - fuel - otherExpenses);
    const kmDriven =
      log.kmStart != null && log.kmEnd != null ? Number(log.kmEnd) - Number(log.kmStart) : null;
    const amountReceived = log.amountReceived != null ? Number(log.amountReceived) : null;
    const discrepancy = amountReceived != null ? round2(amountReceived - revenueAfterCommission) : null;
    return {
      ...log,
      grossRevenue,
      fuel,
      otherExpenses,
      amountReceived,
      commissionRate: rate,
      commissionAmount,
      revenueAfterCommission,
      marginBeforeFixed,
      kmDriven,
      discrepancy,
    };
  }

  private monthRange(month: string) {
    const [y, m] = month.split('-').map(Number);
    return { gte: new Date(Date.UTC(y, m - 1, 1)), lt: new Date(Date.UTC(y, m, 1)) };
  }

  async list(params: { vehicleId?: string; month?: string }) {
    const where: Record<string, unknown> = {};
    if (params.vehicleId) where.vehicleId = params.vehicleId;
    if (params.month) where.date = this.monthRange(params.month);
    const cfg = await this.settings.getConfig();
    const logs = await this.prisma.dailyLog.findMany({
      where,
      orderBy: { date: 'asc' },
      include: { vehicle: { select: VEHICLE_SELECT } },
    });
    return logs.map((l) => this.enrich(l, cfg.commissionRate));
  }

  async findOne(id: string) {
    const log = await this.prisma.dailyLog.findUnique({
      where: { id },
      include: { vehicle: { select: VEHICLE_SELECT } },
    });
    if (!log) throw new NotFoundException('Journee introuvable');
    const cfg = await this.settings.getConfig();
    return this.enrich(log, cfg.commissionRate);
  }

  async create(dto: CreateDailyLogDto) {
    try {
      const log = await this.prisma.dailyLog.create({
        data: { ...dto, date: new Date(dto.date) },
        include: { vehicle: { select: VEHICLE_SELECT } },
      });
      const cfg = await this.settings.getConfig();
      return this.enrich(log, cfg.commissionRate);
    } catch (e: any) {
      if (e?.code === 'P2002') throw new ConflictException('Une journee existe deja pour ce vehicule a cette date');
      throw e;
    }
  }

  async update(id: string, dto: UpdateDailyLogDto) {
    const data: Record<string, unknown> = { ...dto };
    if (dto.date) data.date = new Date(dto.date);
    try {
      const log = await this.prisma.dailyLog.update({
        where: { id },
        data,
        include: { vehicle: { select: VEHICLE_SELECT } },
      });
      const cfg = await this.settings.getConfig();
      return this.enrich(log, cfg.commissionRate);
    } catch (e: any) {
      if (e?.code === 'P2025') throw new NotFoundException('Journee introuvable');
      if (e?.code === 'P2002') throw new ConflictException('Conflit de date pour ce vehicule');
      throw e;
    }
  }

  async remove(id: string) {
    try {
      await this.prisma.dailyLog.delete({ where: { id } });
      return { deleted: true };
    } catch (e: any) {
      if (e?.code === 'P2025') throw new NotFoundException('Journee introuvable');
      throw e;
    }
  }

  async synthesis(params: { month: string; vehicleId?: string }) {
    const logs = await this.list(params);
    const cfg = await this.settings.getConfig();
    const sum = (f: string) => logs.reduce((a, l: any) => a + (Number(l[f]) || 0), 0);

    const caBrut = round2(sum('grossRevenue'));
    const commission = round2(sum('commissionAmount'));
    const caApresCommission = round2(caBrut - commission);
    const carburant = round2(sum('fuel'));
    const autresDepenses = round2(sum('otherExpenses'));
    const margeAvantChargesFixes = round2(caApresCommission - carburant - autresDepenses);
    const salaire = cfg.driverSalary;
    const prime = cfg.driverBonus;
    const reserve = cfg.vehicleReserve;
    const autresChargesFixes = cfg.otherFixedCharges;
    const resultatEstime = round2(
      margeAvantChargesFixes - salaire - prime - reserve - autresChargesFixes,
    );
    const kilometres = logs.reduce((a, l: any) => a + (l.kmDriven || 0), 0);
    const courses = sum('rides');
    const versements = round2(logs.reduce((a, l: any) => a + (l.amountReceived || 0), 0));

    return {
      month: params.month,
      vehicleId: params.vehicleId ?? null,
      currency: cfg.currency,
      daysLogged: logs.length,
      caBrut,
      commission,
      caApresCommission,
      carburant,
      autresDepenses,
      margeAvantChargesFixes,
      salaire,
      prime,
      reserve,
      autresChargesFixes,
      resultatEstime,
      kilometres,
      courses,
      versements,
    };
  }
}
