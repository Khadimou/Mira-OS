import { ApiProperty } from '@nestjs/swagger';
import { IsDateString, IsObject, IsOptional, IsString, IsUUID } from 'class-validator';

export class AssignVehicleDto {
  @ApiProperty()
  @IsUUID()
  vehicleId!: string;

  @ApiProperty({ example: 'freelance' })
  @IsString()
  type!: string;

  @ApiProperty({ example: '2026-09-25' })
  @IsDateString()
  startDate!: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsObject()
  terms?: Record<string, unknown>;
}
