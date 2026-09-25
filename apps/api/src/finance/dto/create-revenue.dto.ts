import { ApiProperty } from '@nestjs/swagger';
import { IsDateString, IsNumber, IsOptional, IsString, IsUUID, Min } from 'class-validator';

export class CreateRevenueDto {
  @ApiProperty()
  @IsUUID()
  vehicleId!: string;

  @ApiProperty({ example: '2026-09-25' })
  @IsDateString()
  date!: string;

  @ApiProperty({ example: 120.5 })
  @IsNumber()
  @Min(0.01)
  amount!: number;

  @ApiProperty({ example: 'trip', description: 'trip, rental, other' })
  @IsString()
  type!: string;

  @ApiProperty({ required: false, example: 'uber' })
  @IsOptional()
  @IsString()
  platform?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  tripRef?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  notes?: string;
}
