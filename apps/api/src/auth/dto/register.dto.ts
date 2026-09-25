import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsString, IsUUID, MinLength } from 'class-validator';

export class RegisterDto {
  @ApiProperty()
  @IsUUID()
  companyId!: string;

  @ApiProperty({ example: 'user@mira.studio' })
  @IsEmail()
  email!: string;

  @ApiProperty({ example: 'Khadimod' })
  @IsString()
  firstName!: string;

  @ApiProperty({ example: 'Diop' })
  @IsString()
  lastName!: string;

  @ApiProperty({ example: 'StrongPassword2026!' })
  @IsString()
  @MinLength(8)
  password!: string;
}
