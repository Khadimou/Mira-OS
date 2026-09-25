import { ApiProperty } from '@nestjs/swagger';
import { IsOptional, IsString, IsUUID } from 'class-validator';

export class CreateLegalEntityDto {
  @ApiProperty()
  @IsUUID()
  companyId!: string;

  @ApiProperty({ example: 'MIRA Mobility' })
  @IsString()
  name!: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  siret?: string;

  @ApiProperty({ example: 'SASU', required: false })
  @IsOptional()
  @IsString()
  type?: string;
}
