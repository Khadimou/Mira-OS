import { ApiProperty } from '@nestjs/swagger';
import { IsDateString, IsOptional, IsString, IsUUID } from 'class-validator';

export class CreateDriverDocumentDto {
  @ApiProperty()
  @IsUUID()
  driverId!: string;

  @ApiProperty({ example: 'contract', description: 'contract, license, id_card, medical, other' })
  @IsString()
  type!: string;

  @ApiProperty({ example: 'contrat-cheikh-2027.pdf' })
  @IsString()
  fileName!: string;

  @ApiProperty({ required: false, description: 'Lien externe (Drive, etc.) a defaut de fichier S3' })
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
