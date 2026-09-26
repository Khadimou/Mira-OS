import { ApiProperty } from '@nestjs/swagger';
import { TrackerStatus } from '@prisma/client';
import { IsEnum, IsOptional, IsString, IsUUID } from 'class-validator';

export class CreateTrackerDto {
  @ApiProperty()
  @IsUUID()
  vehicleId!: string;

  @ApiProperty({ example: 'teltonika', description: 'vendor-agnostic provider name' })
  @IsString()
  provider!: string;

  @ApiProperty({ example: 'FMB920-0001' })
  @IsString()
  deviceId!: string;

  @ApiProperty({ required: false, example: '356938035643809' })
  @IsOptional()
  @IsString()
  imei?: string;

  @ApiProperty({ enum: TrackerStatus, required: false })
  @IsOptional()
  @IsEnum(TrackerStatus)
  status?: TrackerStatus;
}
