import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsNumber, IsOptional, IsString } from 'class-validator';

export class CreateCompanyDto {
  @ApiProperty({ example: 'MIRA STUDIO SASU' })
  @IsString()
  name!: string;

  @ApiProperty({ required: false, example: 'MIRA Mobility' })
  @IsOptional()
  @IsString()
  commercialName?: string;

  @ApiProperty({ required: false, example: 'SASU a capital variable' })
  @IsOptional()
  @IsString()
  legalForm?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  siren?: string;

  @ApiProperty({ required: false, example: 'SN DKR 2026 B 2269' })
  @IsOptional()
  @IsString()
  rccm?: string;

  @ApiProperty({ required: false, example: '012763282' })
  @IsOptional()
  @IsString()
  ninea?: string;

  @ApiProperty({ required: false, example: 300000 })
  @IsOptional()
  @IsNumber()
  capital?: number;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  president?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  phone?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsEmail()
  email?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  address?: string;

  @ApiProperty({ required: false, example: 'Senegal' })
  @IsOptional()
  @IsString()
  country?: string;

  @ApiProperty({ required: false, example: 'FCFA' })
  @IsOptional()
  @IsString()
  currency?: string;
}
