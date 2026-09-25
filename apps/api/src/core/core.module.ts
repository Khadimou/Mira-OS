import { Module } from '@nestjs/common';
import { CompaniesController } from './controllers/companies.controller';
import { UsersController } from './controllers/users.controller';
import { RolesController } from './controllers/roles.controller';
import { AuditLogsController } from './controllers/audit-logs.controller';
import { CompaniesService } from './services/companies.service';
import { UsersService } from './services/users.service';
import { RolesService } from './services/roles.service';
import { AuditLogsService } from './services/audit-logs.service';

@Module({
  controllers: [CompaniesController, UsersController, RolesController, AuditLogsController],
  providers: [CompaniesService, UsersService, RolesService, AuditLogsService],
  exports: [AuditLogsService],
})
export class CoreModule {}
