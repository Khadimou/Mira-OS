import { Body, Controller, Get, Patch } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Roles } from '../auth/decorators/roles.decorator';
import { SettingsService } from './settings.service';

@ApiTags('Settings')
@ApiBearerAuth()
@Controller('settings')
export class SettingsController {
  constructor(private readonly service: SettingsService) {}

  @Roles('admin', 'manager', 'viewer')
  @Get()
  findAll() {
    return this.service.findAll();
  }

  @Roles('admin', 'manager', 'viewer')
  @Get('config')
  config() {
    return this.service.getConfig();
  }

  @Roles('admin', 'manager')
  @Patch()
  update(@Body() body: Record<string, string | number>) {
    return this.service.update(body);
  }
}
