import { ApiProperty } from '@nestjs/swagger';
import { EquipmentStatus } from '@prisma/client';
import { IsDateString, IsEnum, IsNumber, IsOptional, IsString, IsUUID, Min } from 'class-validator';

export class CreateEquipmentDto {
  @ApiProperty()
  @IsUUID()
  companyId!: string;

  @ApiProperty({ example: 'Telephone TECNO Spark 40' })
  @IsString()
  name!: string;

  @ApiProperty({ example: 'phone', description: 'phone, keys, computer, gps, tool, other' })
  @IsString()
  category!: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  serialNumber?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsDateString()
  acquisitionDate?: string;

  @ApiProperty({ required: false, example: 100000 })
  @IsOptional()
  @IsNumber()
  @Min(0)
  acquisitionCost?: number;

  @ApiProperty({ enum: EquipmentStatus, required: false })
  @IsOptional()
  @IsEnum(EquipmentStatus)
  status?: EquipmentStatus;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsUUID()
  assignedVehicleId?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  notes?: string;
}
