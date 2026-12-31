import { Body, Controller, Delete, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Roles } from '../auth/decorators/roles.decorator';
import { DriverDocumentsService } from './driver-documents.service';
import { CreateDriverDocumentDto } from './dto/create-driver-document.dto';
import { UpdateDriverDocumentDto } from './dto/update-driver-document.dto';
import { DriverUploadUrlDto } from './dto/driver-upload-url.dto';

@ApiTags('DriverDocuments')
@ApiBearerAuth()
@Controller('driver-documents')
export class DriverDocumentsController {
  constructor(private readonly service: DriverDocumentsService) {}

  @Roles('admin', 'manager', 'viewer')
  @Get()
  findAll(
    @Query('driverId') driverId?: string,
    @Query('type') type?: string,
    @Query('status') status?: string,
  ) {
    return this.service.findAll({ driverId, type, status });
  }

  @Roles('admin', 'manager', 'viewer')
  @Get('storage-status')
  storageStatus() {
    return this.service.storageEnabled();
  }

  @Roles('admin', 'manager')
  @Post('upload-url')
  uploadUrl(@Body() dto: DriverUploadUrlDto) {
    return this.service.createUploadUrl(dto);
  }

  @Roles('admin', 'manager', 'viewer')
  @Get(':id/download-url')
  downloadUrl(@Param('id') id: string) {
    return this.service.getDownloadUrl(id);
  }

  @Roles('admin', 'manager')
  @Post()
  create(@Body() dto: CreateDriverDocumentDto) {
    return this.service.create(dto);
  }

  @Roles('admin', 'manager')
  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: UpdateDriverDocumentDto) {
    return this.service.update(id, dto);
  }

  @Roles('admin')
  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.service.remove(id);
  }
}
