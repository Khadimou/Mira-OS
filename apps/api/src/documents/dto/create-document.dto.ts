import { ApiProperty } from '@nestjs/swagger';
import { IsDateString, IsOptional, IsString, IsUUID } from 'class-validator';

export class CreateDocumentDto {
  @ApiProperty()
  @IsUUID()
  vehicleId!: string;

  @ApiProperty({ example: 'insurance', description: 'insurance, registration, technical_control, tax, other' })
  @IsString()
  type!: string;

  @ApiProperty({ example: 'assurance-megane-2027.pdf' })
  @IsString()
  fileName!: string;

  @ApiProperty({ required: false, description: 'Lien externe (Drive, etc.) tant que le stockage S3 n est pas actif' })
  @IsOptional()
  @IsString()
  url?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  s3Key?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsDateString()
  expiryDate?: string;
}
