import { Controller, Get, Param, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Roles } from '../auth/decorators/roles.decorator';
import { TrackersService } from './trackers.service';

@ApiTags('Trackers')
@ApiBearerAuth()
@Controller('vehicles')
export class VehiclePositionsController {
  constructor(private readonly service: TrackersService) {}

  @Roles('admin', 'manager', 'viewer')
  @Get(':id/trackers')
  trackers(@Param('id') id: string) {
    return this.service.vehicleTrackers(id);
  }

  @Roles('admin', 'manager', 'viewer')
  @Get(':id/positions')
  positions(@Param('id') id: string, @Query('from') from?: string, @Query('to') to?: string, @Query('limit') limit?: string) {
    return this.service.vehiclePositions(id, { from, to, limit: limit ? Number(limit) : undefined });
  }

  @Roles('admin', 'manager', 'viewer')
  @Get(':id/last-position')
  lastPosition(@Param('id') id: string) {
    return this.service.vehicleLastPosition(id);
  }
}
