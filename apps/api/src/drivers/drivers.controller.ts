import { Body, Controller, Get, Param, Patch, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Roles } from '../auth/decorators/roles.decorator';
import { DriversService } from './drivers.service';
import { CreateDriverDto } from './dto/create-driver.dto';
import { UpdateDriverDto } from './dto/update-driver.dto';
import { AssignVehicleDto } from './dto/assign-vehicle.dto';

@ApiTags('Drivers')
@ApiBearerAuth()
@Controller('drivers')
export class DriversController {
  constructor(private readonly driversService: DriversService) {}

  @Roles('admin', 'manager')
  @Get()
  findAll() {
    return this.driversService.findAll();
  }

  @Roles('admin', 'manager')
  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.driversService.findOne(id);
  }

  @Roles('admin', 'manager')
  @Post()
  create(@Body() dto: CreateDriverDto) {
    return this.driversService.create(dto);
  }

  @Roles('admin', 'manager')
  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: UpdateDriverDto) {
    return this.driversService.update(id, dto);
  }

  @Roles('admin', 'manager')
  @Post(':id/assign-vehicle')
  assignVehicle(@Param('id') id: string, @Body() dto: AssignVehicleDto) {
    return this.driversService.assignVehicle(id, dto);
  }

  @Roles('admin', 'manager')
  @Post(':id/unassign-vehicle')
  unassignVehicle(@Param('id') id: string) {
    return this.driversService.unassignVehicle(id);
  }
}
