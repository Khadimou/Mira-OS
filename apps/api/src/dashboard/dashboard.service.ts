import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

type CacheEntry = { data: unknown; ts: number };
const TTL_MS = 60_000;

@Injectable()
export class DashboardService {
  private cache = new Map<string, CacheEntry>();

  constructor(private readonly prisma: PrismaService) {}

  private cached<T>(key: string, producer: () => Promise<T>): Promise<T> {
    const hit = this.cache.get(key);
    if (hit && Date.now() - hit.ts < TTL_MS) return Promise.resolve(hit.data as T);
    return producer().then((data) => {
      this.cache.set(key, { data, ts: Date.now() });
      return data;
    });
  }

  summary(days = 30) {
    return this.cached(`summary:${days}`, () => this.buildSummary(days));
  }

  private async buildSummary(days: number) {
    const now = new Date();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const windowStart = new Date(now);
    windowStart.setDate(windowStart.getDate() - (days - 1));
    windowStart.setHours(0, 0, 0, 0);
    const in30 = new Date(now);
    in30.setDate(in30.getDate() + 30);

    const [
      monthRevenue, monthExpense,
      activeVehicles, totalVehicles, activeContracts,
      expiringDocs, upcomingMaintenance, openAlerts,
      windowRevenues, windowExpenses,
      recentRevenues, recentExpenses,
    ] = await Promise.all([
      this.prisma.revenueTransaction.aggregate({ where: { date: { gte: monthStart } }, _sum: { amount: true } }),
      this.prisma.expense.aggregate({ where: { date: { gte: monthStart } }, _sum: { amount: true } }),
      this.prisma.vehicle.count({ where: { status: 'ACTIVE' } }),
      this.prisma.vehicle.count(),
      this.prisma.driverContract.count({ where: { isActive: true } }),
      this.prisma.vehicleDocument.findMany({
        where: { expiryDate: { gte: now, lte: in30 } },
        include: { vehicle: { select: { plate: true, brand: true, model: true } } },
        orderBy: { expiryDate: 'asc' },
      }),
      this.prisma.maintenanceOrder.count({ where: { status: { in: ['PLANNED', 'IN_PROGRESS'] } } }),
      this.prisma.alert.count({ where: { acknowledgedAt: null } }),
      this.prisma.revenueTransaction.findMany({ where: { date: { gte: windowStart } }, select: { date: true, amount: true } }),
      this.prisma.expense.findMany({ where: { date: { gte: windowStart } }, select: { date: true, amount: true } }),
      this.prisma.revenueTransaction.findMany({
        orderBy: { date: 'desc' }, take: 6,
        include: { vehicle: { select: { plate: true } } },
      }),
      this.prisma.expense.findMany({
        orderBy: { date: 'desc' }, take: 6,
        include: { vehicle: { select: { plate: true } } },
      }),
    ]);

    const revenue = Number(monthRevenue._sum.amount ?? 0);
    const expense = Number(monthExpense._sum.amount ?? 0);

    const series = this.buildSeries(windowStart, days, windowRevenues, windowExpenses);

    const recent = [
      ...recentRevenues.map((r) => ({
        kind: 'revenue' as const, id: r.id, date: r.date, amount: Number(r.amount),
        label: `Recette ${r.type}`, vehicle: r.vehicle.plate,
      })),
      ...recentExpenses.map((x) => ({
        kind: 'expense' as const, id: x.id, date: x.date, amount: Number(x.amount),
        label: `Dépense ${x.category}`, vehicle: x.vehicle.plate,
      })),
    ].sort((a, b) => b.date.getTime() - a.date.getTime()).slice(0, 8);

    return {
      period: { month: monthStart.toISOString().slice(0, 7), windowDays: days },
      finance: { revenue, expense, margin: revenue - expense },
      fleet: { activeVehicles, totalVehicles, activeContracts },
      alerts: { open: openAlerts, expiringDocsCount: expiringDocs.length, upcomingMaintenance },
      expiringDocs: expiringDocs.map((d) => ({
        id: d.id, type: d.type, fileName: d.fileName, expiryDate: d.expiryDate,
        vehicle: `${d.vehicle.brand} ${d.vehicle.model} · ${d.vehicle.plate}`,
      })),
      series,
      recent,
    };
  }

  private buildSeries(
    start: Date, days: number,
    revenues: { date: Date; amount: unknown }[],
    expenses: { date: Date; amount: unknown }[],
  ) {
    const buckets = new Map<string, { revenue: number; expense: number }>();
    for (let i = 0; i < days; i++) {
      const d = new Date(start);
      d.setDate(d.getDate() + i);
      buckets.set(d.toISOString().slice(0, 10), { revenue: 0, expense: 0 });
    }
    for (const r of revenues) {
      const k = r.date.toISOString().slice(0, 10);
      const b = buckets.get(k);
      if (b) b.revenue += Number(r.amount);
    }
    for (const x of expenses) {
      const k = x.date.toISOString().slice(0, 10);
      const b = buckets.get(k);
      if (b) b.expense += Number(x.amount);
    }
    return [...buckets.entries()].map(([date, v]) => ({ date, ...v }));
  }

  vehicle(id: string, days = 30) {
    return this.cached(`vehicle:${id}:${days}`, async () => {
      const vehicle = await this.prisma.vehicle.findUniqueOrThrow({
        where: { id },
        select: { id: true, brand: true, model: true, plate: true, mileage: true, status: true },
      });
      const now = new Date();
      const windowStart = new Date(now);
      windowStart.setDate(windowStart.getDate() - (days - 1));
      windowStart.setHours(0, 0, 0, 0);
      const [rev, exp, windowRev, windowExp] = await Promise.all([
        this.prisma.revenueTransaction.aggregate({ where: { vehicleId: id }, _sum: { amount: true }, _count: true }),
        this.prisma.expense.aggregate({ where: { vehicleId: id }, _sum: { amount: true }, _count: true }),
        this.prisma.revenueTransaction.findMany({ where: { vehicleId: id, date: { gte: windowStart } }, select: { date: true, amount: true } }),
        this.prisma.expense.findMany({ where: { vehicleId: id, date: { gte: windowStart } }, select: { date: true, amount: true } }),
      ]);
      const revenue = Number(rev._sum.amount ?? 0);
      const expense = Number(exp._sum.amount ?? 0);
      const mileage = vehicle.mileage || 0;
      return {
        vehicle,
        finance: {
          revenue, expense, margin: revenue - expense,
          revenueCount: rev._count, expenseCount: exp._count,
          revenuePerKm: mileage > 0 ? revenue / mileage : null,
          costPerKm: mileage > 0 ? expense / mileage : null,
        },
        series: this.buildSeries(windowStart, days, windowRev, windowExp),
      };
    });
  }
}
