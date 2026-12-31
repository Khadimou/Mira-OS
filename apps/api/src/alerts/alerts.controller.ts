import { Body, Controller, Delete, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { AlertSeverity } from '@prisma/client';
import { Roles } from '../auth/decorators/roles.decorator';
import { AlertsService } from './alerts.service';
import { CreateAlertDto } from './dto/create-alert.dto';

@ApiTags('Alerts')
@ApiBearerAuth()
@Controller('alerts')
export class AlertsController {
  constructor(private readonly service: AlertsService) {}

  @Roles('admin', 'manager', 'viewer')
  @Get()
  findAll(
    @Query('severity') severity?: AlertSeverity,
    @Query('type') type?: string,
    @Query('acknowledged') acknowledged?: string,
  ) {
    return this.service.findAll({ severity, type, acknowledged });
  }

  @Roles('admin', 'manager', 'viewer')
  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.service.findOne(id);
  }

  @Roles('admin', 'manager')
  @Post()
  create(@Body() dto: CreateAlertDto) {
    return this.service.create(dto);
  }

  @Roles('admin', 'manager')
  @Post('scan-documents')
  scanDocuments() {
    return this.service.scanDocuments();
  }

  @Roles('admin', 'manager')
  @Patch(':id/acknowledge')
  acknowledge(@Param('id') id: string) {
    return this.service.acknowledge(id);
  }

  @Roles('admin')
  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.service.remove(id);
  }
}
