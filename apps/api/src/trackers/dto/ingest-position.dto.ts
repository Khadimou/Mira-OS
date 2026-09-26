import { ApiProperty } from '@nestjs/swagger';
import { IsBoolean, IsDateString, IsInt, IsNumber, IsOptional, Max, Min } from 'class-validator';

// Vendor-agnostic normalized GPS event (matches plan 5.1 GPSEventNormalized)
export class IngestPositionDto {
  @ApiProperty({ example: 45.764043 })
  @IsNumber()
  @Min(-90)
  @Max(90)
  latitude!: number;

  @ApiProperty({ example: 4.835659 })
  @IsNumber()
  @Min(-180)
  @Max(180)
  longitude!: number;

  @ApiProperty({ required: false, example: 52.4, description: 'km/h' })
  @IsOptional()
  @IsNumber()
  @Min(0)
  speed?: number;

  @ApiProperty({ required: false, example: 180, description: '0-360' })
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(360)
  heading?: number;

  @ApiProperty({ required: false, description: 'odometer in km' })
  @IsOptional()
  @IsInt()
  @Min(0)
  odometer?: number;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsBoolean()
  ignition?: boolean;

  @ApiProperty({ required: false, description: 'volts' })
  @IsOptional()
  @IsNumber()
  battery?: number;

  @ApiProperty({ example: '2026-09-26T08:30:00.000Z' })
  @IsDateString()
  recordedAt!: string;
}
