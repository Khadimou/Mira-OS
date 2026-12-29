import { ApiProperty } from '@nestjs/swagger';
import { IsDateString, IsInt, IsNumber, IsOptional, IsString, IsUUID, Max, Min } from 'class-validator';

export class CreateDailyLogDto {
  @ApiProperty()
  @IsUUID()
  vehicleId!: string;

  @ApiProperty({ example: '2026-12-29', description: 'YYYY-MM-DD' })
  @IsDateString()
  date!: string;

  @ApiProperty({ example: 25000, description: 'CA brut Yango' })
  @IsNumber()
  @Min(0)
  grossRevenue!: number;

  @ApiProperty({ required: false, example: 0.18, description: 'override du taux global (0-1)' })
  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(1)
  commissionRate?: number;

  @ApiProperty({ required: false, example: 5000 })
  @IsOptional()
  @IsNumber()
  @Min(0)
  fuel?: number;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsNumber()
  @Min(0)
  otherExpenses?: number;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsInt()
  @Min(0)
  kmStart?: number;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsInt()
  @Min(0)
  kmEnd?: number;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsInt()
  @Min(0)
  rides?: number;

  @ApiProperty({ required: false, description: 'Versement recu' })
  @IsOptional()
  @IsNumber()
  @Min(0)
  amountReceived?: number;

  @ApiProperty({ required: false, description: 'Incidents / observations' })
  @IsOptional()
  @IsString()
  notes?: string;
}
