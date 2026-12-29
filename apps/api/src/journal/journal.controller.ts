import { Body, Controller, Delete, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Roles } from '../auth/decorators/roles.decorator';
import { JournalService } from './journal.service';
import { CreateDailyLogDto } from './dto/create-daily-log.dto';
import { UpdateDailyLogDto } from './dto/update-daily-log.dto';

function currentMonth(): string {
  const d = new Date();
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
}

@ApiTags('Journal')
@ApiBearerAuth()
@Controller('journal')
export class JournalController {
  constructor(private readonly service: JournalService) {}

  @Roles('admin', 'manager', 'viewer')
  @Get()
  list(@Query('vehicleId') vehicleId?: string, @Query('month') month?: string) {
    return this.service.list({ vehicleId, month });
  }

  @Roles('admin', 'manager', 'viewer')
  @Get('synthesis')
  synthesis(@Query('month') month?: string, @Query('vehicleId') vehicleId?: string) {
    return this.service.synthesis({ month: month || currentMonth(), vehicleId });
  }

  @Roles('admin', 'manager', 'viewer')
  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.service.findOne(id);
  }

  @Roles('admin', 'manager')
  @Post()
  create(@Body() dto: CreateDailyLogDto) {
    return this.service.create(dto);
  }

  @Roles('admin', 'manager')
  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: UpdateDailyLogDto) {
    return this.service.update(id, dto);
  }

  @Roles('admin', 'manager')
  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.service.remove(id);
  }
}
