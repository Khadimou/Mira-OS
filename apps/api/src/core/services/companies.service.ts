import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateCompanyDto } from '../dto/create-company.dto';
import { UpdateCompanyDto } from '../dto/update-company.dto';
import { CreateLegalEntityDto } from '../dto/create-legal-entity.dto';

@Injectable()
export class CompaniesService {
  constructor(private readonly prisma: PrismaService) {}

  findAll() {
    return this.prisma.company.findMany({ include: { legalEntities: true } });
  }

  findOne(id: string) {
    return this.prisma.company.findUniqueOrThrow({
      where: { id },
      include: { legalEntities: true, users: true },
    });
  }

  create(dto: CreateCompanyDto) {
    return this.prisma.company.create({ data: dto });
  }

  update(id: string, dto: UpdateCompanyDto) {
    return this.prisma.company.update({ where: { id }, data: dto });
  }

  createLegalEntity(dto: CreateLegalEntityDto) {
    return this.prisma.legalEntity.create({ data: dto });
  }

  legalEntities() {
    return this.prisma.legalEntity.findMany({ include: { company: true } });
  }
}
