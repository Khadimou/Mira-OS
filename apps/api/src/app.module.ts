import { Module } from '@nestjs/common';
import { APP_INTERCEPTOR } from '@nestjs/core';
import { ConfigModule } from '@nestjs/config';
import { PrismaModule } from './prisma/prisma.module';
import { AuthModule } from './auth/auth.module';
import { CoreModule } from './core/core.module';
import { VehiclesModule } from './vehicles/vehicles.module';
import { DriversModule } from './drivers/drivers.module';
import { FinanceModule } from './finance/finance.module';
import { DashboardModule } from './dashboard/dashboard.module';
import { MaintenanceModule } from './maintenance/maintenance.module';
import { AlertsModule } from './alerts/alerts.module';
import { TrackersModule } from './trackers/trackers.module';
import { SettingsModule } from './settings/settings.module';
import { JournalModule } from './journal/journal.module';
import { EquipmentModule } from './equipment/equipment.module';
import { DocumentsModule } from './documents/documents.module';
import { DriverDocumentsModule } from './driver-documents/driver-documents.module';
import { AuditInterceptor } from './core/interceptors/audit.interceptor';
import { HealthController } from './health.controller';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['.env', '../../.env'],
    }),
    PrismaModule,
    AuthModule,
    CoreModule,
    VehiclesModule,
    DriversModule,
    FinanceModule,
    DashboardModule,
    MaintenanceModule,
    AlertsModule,
    TrackersModule,
    SettingsModule,
    JournalModule,
    EquipmentModule,
    DocumentsModule,
    DriverDocumentsModule,
  ],
  controllers: [HealthController],
  providers: [{ provide: APP_INTERCEPTOR, useClass: AuditInterceptor }],
})
export class AppModule {}
