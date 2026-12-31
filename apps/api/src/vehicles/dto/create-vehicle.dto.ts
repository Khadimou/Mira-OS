import { ApiProperty } from '@nestjs/swagger';
import { VehicleStatus } from '@prisma/client';
import { IsDateString, IsEnum, IsInt, IsNumber, IsOptional, IsString, IsUUID, Length, Min } from 'class-validator';

export class CreateVehicleDto {
  @ApiProperty()
  @IsUUID()
  legalEntityId!: string;

  @ApiProperty({ example: 'Renault' })
  @IsString()
  brand!: string;

  @ApiProperty({ example: 'Mégane E-Tech' })
  @IsString()
  model!: string;

  @ApiProperty({ example: 2024 })
  @IsInt()
  @Min(1900)
  year!: number;

  @ApiProperty({ example: 'VF1RFB00X00000001' })
  @IsString()
  @Length(17, 17)
  vin!: string;

  @ApiProperty({ example: 'AA-001-AA' })
  @IsString()
  plate!: string;

  @ApiProperty({ example: 12500, required: false })
  @IsOptional()
  @IsInt()
  @Min(0)
  mileage?: number;

  @ApiProperty({ enum: VehicleStatus, required: false })
  @IsOptional()
  @IsEnum(VehicleStatus)
  status?: VehicleStatus;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsDateString()
  acquisitionDate?: string;

  @ApiProperty({ example: 35000, required: false })
  @IsOptional()
  @IsNumber()
  @Min(0)
  acquisitionCost?: number;

  @ApiProperty({ required: false, example: 'MIR-VEH-001' })
  @IsOptional()
  @IsString()
  internalId?: string;

  @ApiProperty({ required: false, example: '1.5 dCi Diesel' })
  @IsOptional()
  @IsString()
  fuelType?: string;

  @ApiProperty({ required: false, example: 'Manuelle' })
  @IsOptional()
  @IsString()
  transmission?: string;

  @ApiProperty({ required: false, example: 'DL-9337-E' })
  @IsOptional()
  @IsString()
  previousPlate?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsDateString()
  firstRegistrationDate?: string;

  @ApiProperty({ required: false, example: 'SenFlote' })
  @IsOptional()
  @IsString()
  gpsProvider?: string;
}
