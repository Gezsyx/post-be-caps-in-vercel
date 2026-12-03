import { PartialType } from '@nestjs/mapped-types';
import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsDateString,
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';
import { Platform, PlatformCredentialEnv } from '../../../common/enums.js';

export class CreatePlatformCredentialDto {
  @IsEnum(Platform)
  platform: Platform;

  @IsOptional()
  @IsEnum(PlatformCredentialEnv)
  environment?: PlatformCredentialEnv;

  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  label: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  appId: string;

  // referensi secret (mis. "vault://platform/ig/prod") — bukan nilainya
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  secretRef: string;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(50)
  @IsString({ each: true })
  scopes?: string[];

  @IsOptional()
  @IsDateString()
  expiresAt?: string;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class UpdatePlatformCredentialDto extends PartialType(CreatePlatformCredentialDto) {}

export class RotatePlatformCredentialDto {
  // referensi ke secret baru di vault
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  secretRef: string;

  @IsOptional()
  @IsDateString()
  expiresAt?: string;
}
