import { Body, Controller, Get, Param, Patch, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Roles } from '../../auth/decorators/roles.decorator';
import { CompaniesService } from '../services/companies.service';
import { CreateCompanyDto } from '../dto/create-company.dto';
import { UpdateCompanyDto } from '../dto/update-company.dto';
import { CreateLegalEntityDto } from '../dto/create-legal-entity.dto';

@ApiTags('Companies')
@ApiBearerAuth()
@Controller()
export class CompaniesController {
  constructor(private readonly companiesService: CompaniesService) {}

  @Roles('admin', 'manager')
  @Get('companies')
  findAll() {
    return this.companiesService.findAll();
  }

  @Roles('admin', 'manager')
  @Get('companies/:id')
  findOne(@Param('id') id: string) {
    return this.companiesService.findOne(id);
  }

  @Roles('admin')
  @Post('companies')
  create(@Body() dto: CreateCompanyDto) {
    return this.companiesService.create(dto);
  }

  @Roles('admin')
  @Patch('companies/:id')
  update(@Param('id') id: string, @Body() dto: UpdateCompanyDto) {
    return this.companiesService.update(id, dto);
  }

  @Roles('admin')
  @Post('legal-entities')
  createLegalEntity(@Body() dto: CreateLegalEntityDto) {
    return this.companiesService.createLegalEntity(dto);
  }

  @Roles('admin', 'manager')
  @Get('legal-entities')
  legalEntities() {
    return this.companiesService.legalEntities();
  }
}
