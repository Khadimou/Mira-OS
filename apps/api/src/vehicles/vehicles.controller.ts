import { Body, Controller, Delete, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Roles } from '../auth/decorators/roles.decorator';
import { VehiclesService } from './vehicles.service';
import { CreateVehicleDto } from './dto/create-vehicle.dto';
import { UpdateVehicleDto } from './dto/update-vehicle.dto';
import { CreateVehicleDocumentDto } from './dto/create-vehicle-document.dto';

@ApiTags('Vehicles')
@ApiBearerAuth()
@Controller('vehicles')
export class VehiclesController {
  constructor(private readonly vehiclesService: VehiclesService) {}

  @Roles('admin', 'manager', 'viewer')
  @Get()
  findAll() {
    return this.vehiclesService.findAll();
  }

  @Roles('admin', 'manager', 'viewer')
  @Get('documents/expiring')
  documentsExpiring(@Query('days') days?: string) {
    return this.vehiclesService.documentsExpiring(days ? Number(days) : 30);
  }

  @Roles('admin', 'manager', 'viewer')
  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.vehiclesService.findOne(id);
  }

  @Roles('admin', 'manager')
  @Get(':id/economics')
  economics(@Param('id') id: string, @Query('from') from?: string, @Query('to') to?: string) {
    return this.vehiclesService.economics(id, from, to);
  }

  @Roles('admin', 'manager')
  @Post()
  create(@Body() dto: CreateVehicleDto) {
    return this.vehiclesService.create(dto);
  }

  @Roles('admin', 'manager')
  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: UpdateVehicleDto) {
    return this.vehiclesService.update(id, dto);
  }

  @Roles('admin')
  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.vehiclesService.remove(id);
  }

  @Roles('admin', 'manager')
  @Post(':id/documents')
  addDocument(@Param('id') id: string, @Body() dto: CreateVehicleDocumentDto) {
    return this.vehiclesService.addDocument(id, dto);
  }
}
