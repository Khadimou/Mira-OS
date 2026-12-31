import { Body, Controller, Delete, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Roles } from '../auth/decorators/roles.decorator';
import { DocumentsService } from './documents.service';
import { CreateDocumentDto } from './dto/create-document.dto';
import { UpdateDocumentDto } from './dto/update-document.dto';
import { UploadUrlDto } from './dto/upload-url.dto';

@ApiTags('Documents')
@ApiBearerAuth()
@Controller('documents')
export class DocumentsController {
  constructor(private readonly service: DocumentsService) {}

  @Roles('admin', 'manager', 'viewer')
  @Get()
  findAll(
    @Query('vehicleId') vehicleId?: string,
    @Query('type') type?: string,
    @Query('status') status?: string,
  ) {
    return this.service.findAll({ vehicleId, type, status });
  }

  @Roles('admin', 'manager', 'viewer')
  @Get('storage-status')
  storageStatus() {
    return this.service.storageEnabled();
  }

  @Roles('admin', 'manager')
  @Post('upload-url')
  uploadUrl(@Body() dto: UploadUrlDto) {
    return this.service.createUploadUrl(dto);
  }

  @Roles('admin', 'manager', 'viewer')
  @Get(':id/download-url')
  downloadUrl(@Param('id') id: string) {
    return this.service.getDownloadUrl(id);
  }

  @Roles('admin', 'manager')
  @Post()
  create(@Body() dto: CreateDocumentDto) {
    return this.service.create(dto);
  }

  @Roles('admin', 'manager')
  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: UpdateDocumentDto) {
    return this.service.update(id, dto);
  }

  @Roles('admin')
  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.service.remove(id);
  }
}
