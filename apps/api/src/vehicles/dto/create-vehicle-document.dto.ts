import { ApiProperty } from '@nestjs/swagger';
import { IsDateString, IsOptional, IsString } from 'class-validator';

export class CreateVehicleDocumentDto {
  @ApiProperty({ example: 'insurance' })
  @IsString()
  type!: string;

  @ApiProperty({ example: 'assurance-megane-001.pdf' })
  @IsString()
  fileName!: string;

  @ApiProperty({ required: false, example: 'vehicles/megane-001/assurance.pdf' })
  @IsOptional()
  @IsString()
  s3Key?: string;

  @ApiProperty({ required: false, description: 'Lien externe' })
  @IsOptional()
  @IsString()
  url?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsDateString()
  expiryDate?: string;
}
