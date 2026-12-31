import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsDateString,
  IsEmail,
  IsOptional,
  IsString,
  IsUUID,
  MinLength,
  ValidateNested,
} from 'class-validator';

export class NewDriverUserDto {
  @ApiProperty()
  @IsUUID()
  companyId!: string;

  @ApiProperty({ example: 'chauffeur@mira.studio' })
  @IsEmail()
  email!: string;

  @ApiProperty({ example: 'Cheikh' })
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

export class CreateDriverDto {
  @ApiProperty({ required: false, description: 'ID d un utilisateur existant' })
  @IsOptional()
  @IsUUID()
  userId?: string;

  @ApiProperty({ required: false, type: NewDriverUserDto, description: 'Creer un nouvel utilisateur en meme temps que le chauffeur' })
  @IsOptional()
  @ValidateNested()
  @Type(() => NewDriverUserDto)
  user?: NewDriverUserDto;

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
