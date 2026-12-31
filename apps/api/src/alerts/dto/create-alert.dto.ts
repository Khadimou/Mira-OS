import { ApiProperty } from '@nestjs/swagger';
import { AlertSeverity } from '@prisma/client';
import { IsEnum, IsOptional, IsString, IsUUID } from 'class-validator';

export class CreateAlertDto {
  @ApiProperty({ example: 'maintenance_due', description: 'overspeed, disconnect, geofence_exit, maintenance_due, doc_expiry' })
  @IsString()
  type!: string;

  @ApiProperty({ example: "Révision à prévoir sous 500 km" })
  @IsString()
  message!: string;

  @ApiProperty({ enum: AlertSeverity, required: false })
  @IsOptional()
  @IsEnum(AlertSeverity)
  severity?: AlertSeverity;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsUUID()
  vehicleTrackerId?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsUUID()
  vehicleId?: string;
}
