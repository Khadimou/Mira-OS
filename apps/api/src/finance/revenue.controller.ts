import { Body, Controller, Delete, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Roles } from '../auth/decorators/roles.decorator';
import { RevenueService } from './revenue.service';
import { CreateRevenueDto } from './dto/create-revenue.dto';
import { UpdateRevenueDto } from './dto/update-revenue.dto';

@ApiTags('Finance / Revenues')
@ApiBearerAuth()
@Controller('revenues')
export class RevenueController {
  constructor(private readonly service: RevenueService) {}

  @Roles('admin', 'manager')
  @Get()
  findAll(@Query('vehicleId') vehicleId?: string, @Query('from') from?: string, @Query('to') to?: string) {
    return this.service.findAll({ vehicleId, from, to });
  }

  @Roles('admin', 'manager')
  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.service.findOne(id);
  }

  @Roles('admin', 'manager')
  @Post()
  create(@Body() dto: CreateRevenueDto) {
    return this.service.create(dto);
  }

  @Roles('admin', 'manager')
  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: UpdateRevenueDto) {
    return this.service.update(id, dto);
  }

  @Roles('admin', 'manager')
  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.service.remove(id);
  }
}
