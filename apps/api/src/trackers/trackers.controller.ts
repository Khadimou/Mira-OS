import { Body, Controller, Delete, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Roles } from '../auth/decorators/roles.decorator';
import { TrackersService } from './trackers.service';
import { CreateTrackerDto } from './dto/create-tracker.dto';
import { UpdateTrackerDto } from './dto/update-tracker.dto';
import { IngestPositionDto } from './dto/ingest-position.dto';

@ApiTags('Trackers')
@ApiBearerAuth()
@Controller('trackers')
export class TrackersController {
  constructor(private readonly service: TrackersService) {}

  @Roles('admin', 'manager', 'viewer')
  @Get()
  findAll() {
    return this.service.findAll();
  }

  @Roles('admin', 'manager', 'viewer')
  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.service.findOne(id);
  }

  @Roles('admin', 'manager')
  @Post()
  create(@Body() dto: CreateTrackerDto) {
    return this.service.create(dto);
  }

  @Roles('admin', 'manager')
  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: UpdateTrackerDto) {
    return this.service.update(id, dto);
  }

  @Roles('admin')
  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.service.remove(id);
  }

  @Roles('admin', 'manager')
  @Post(':id/positions')
  ingest(@Param('id') id: string, @Body() dto: IngestPositionDto) {
    return this.service.ingestPosition(id, dto);
  }

  @Roles('admin', 'manager', 'viewer')
  @Get(':id/positions')
  positions(@Param('id') id: string, @Query('from') from?: string, @Query('to') to?: string, @Query('limit') limit?: string) {
    return this.service.positions(id, { from, to, limit: limit ? Number(limit) : undefined });
  }

  @Roles('admin', 'manager', 'viewer')
  @Get(':id/last-position')
  lastPosition(@Param('id') id: string) {
    return this.service.lastPosition(id);
  }
}
