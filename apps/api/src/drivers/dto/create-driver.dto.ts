import { ApiProperty } from '@nestjs/swagger';
import { IsDateString, IsOptional, IsString, IsUUID } from 'class-validator';

export class CreateDriverDto {
  @ApiProperty()
  @IsUUID()
  userId!: string;

  @ApiProperty({ example: 'FR123456789' })
  @IsString()
  licenseNumber!: string;

  @ApiProperty({ example: '2030-12-31' })
  @IsDateString()
  licenseExpiry!: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  phone?: string;
}
