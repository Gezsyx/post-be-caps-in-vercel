import { PartialType } from '@nestjs/mapped-types';
import {
  IsBoolean,
  IsNotEmpty,
  IsNumberString,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';

export class CreateAiModelDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  modelId: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  displayName: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(50)
  provider: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(50)
  useCase: string;

  // dikirim sebagai string ("0.012") agar aman untuk decimal; divalidasi numerik.
  @IsNumberString({ no_symbols: false })
  costPer1k: string;

  @IsOptional()
  @IsNumberString()
  monthlyCapUsd?: string;

  @IsOptional()
  @IsBoolean()
  isEnabled?: boolean;

  @IsOptional()
  @IsBoolean()
  isDefault?: boolean;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  notes?: string;
}

export class UpdateAiModelDto extends PartialType(CreateAiModelDto) {}
