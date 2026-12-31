import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsUUID } from 'class-validator';

export class DriverUploadUrlDto {
  @ApiProperty()
  @IsUUID()
  driverId!: string;

  @ApiProperty({ example: 'contrat-cheikh-2027.pdf' })
  @IsString()
  fileName!: string;

  @ApiProperty({ example: 'application/pdf' })
  @IsString()
  contentType!: string;
}
