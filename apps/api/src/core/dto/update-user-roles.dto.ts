import { ApiProperty } from '@nestjs/swagger';
import { IsArray, IsString } from 'class-validator';

export class UpdateUserRolesDto {
  @ApiProperty({ example: ['admin'] })
  @IsArray()
  @IsString({ each: true })
  roles!: string[];
}
