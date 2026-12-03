import { PartialType } from '@nestjs/mapped-types';
import {
  ArrayMaxSize,
  IsArray,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsNumberString,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { ContentRuleAction, RuleState } from '../../../common/enums.js';

export class CreateContentRuleDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  name: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(30)
  type: string;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(1000)
  @IsString({ each: true })
  patterns?: string[];

  @IsOptional()
  @IsNumberString()
  threshold?: string;

  @IsEnum(ContentRuleAction)
  action: ContentRuleAction;

  @IsOptional()
  @IsEnum(RuleState)
  state?: RuleState;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(10000)
  priority?: number;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  notes?: string;
}

export class UpdateContentRuleDto extends PartialType(CreateContentRuleDto) {}
