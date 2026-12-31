import { Module } from '@nestjs/common';
import { DocumentsModule } from '../documents/documents.module';
import { DriverDocumentsController } from './driver-documents.controller';
import { DriverDocumentsService } from './driver-documents.service';

@Module({
  imports: [DocumentsModule],
  controllers: [DriverDocumentsController],
  providers: [DriverDocumentsService],
})
export class DriverDocumentsModule {}
