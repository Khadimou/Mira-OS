import { Controller, Get, Param, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Roles } from '../auth/decorators/roles.decorator';
import { DashboardService } from './dashboard.service';

@ApiTags('Dashboard')
@ApiBearerAuth()
@Controller('dashboard')
export class DashboardController {
  constructor(private readonly service: DashboardService) {}

  @Roles('admin', 'manager')
  @Get('summary')
  summary(@Query('days') days?: string) {
    return this.service.summary(days ? Number(days) : 30);
  }

  @Roles('admin', 'manager')
  @Get('vehicle/:id')
  vehicle(@Param('id') id: string, @Query('days') days?: string) {
    return this.service.vehicle(id, days ? Number(days) : 30);
  }
}
