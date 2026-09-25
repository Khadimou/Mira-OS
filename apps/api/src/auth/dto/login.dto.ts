import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsString, MinLength } from 'class-validator';

export class LoginDto {
  @ApiProperty({ example: 'admin@mira.studio' })
  @IsEmail()
  email!: string;

  @ApiProperty({ example: 'MiraAdmin2026!' })
  @IsString()
  @MinLength(8)
  password!: string;
}
