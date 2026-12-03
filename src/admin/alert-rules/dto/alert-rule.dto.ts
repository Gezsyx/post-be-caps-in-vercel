import { PartialType } from '@nestjs/mapped-types';
import {
  ArrayMaxSize,
  IsArray,
  IsEnum,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { AlertChannel, RuleState } from '../../../common/enums.js';

const PRIORITIES = ['low', 'medium', 'high', 'critical'] as const;

export class CreateAlertRuleDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  name: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(80)
  event: string;

  @IsOptional()
  @IsString()
  @MaxLength(255)
  condition?: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(1440)
  debounceMinutes?: number;

  @IsOptional()
  @IsIn(PRIORITIES as unknown as string[])
  priority?: string;

  @IsEnum(AlertChannel)
  channel: AlertChannel;

  @IsOptional()
  @IsString()
  @MaxLength(255)
  target?: string;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(50)
  @IsUUID('4', { each: true })
  recipients?: string[];

  @IsOptional()
  @IsEnum(RuleState)
  state?: RuleState;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  notes?: string;
}

export class UpdateAlertRuleDto extends PartialType(CreateAlertRuleDto) {}
