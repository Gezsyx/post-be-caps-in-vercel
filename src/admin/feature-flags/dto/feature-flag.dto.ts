import { PartialType } from '@nestjs/mapped-types';
import {
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsObject,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { FeatureFlagState } from '../../../common/enums.js';

const KEY_PATTERN = /^[a-z][a-z0-9_]*$/;

export class CreateFeatureFlagDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(80)
  @Matches(KEY_PATTERN, { message: 'key hanya huruf kecil, angka, underscore; mulai huruf' })
  key: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  label: string;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  description?: string;

  @IsOptional()
  @IsEnum(FeatureFlagState)
  state?: FeatureFlagState;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(100)
  rolloutPercent?: number;

  @IsOptional()
  @IsObject()
  audience?: Record<string, unknown>;

  @IsOptional()
  @IsString()
  @MaxLength(20)
  badge?: string;
}

export class UpdateFeatureFlagDto extends PartialType(CreateFeatureFlagDto) {}
