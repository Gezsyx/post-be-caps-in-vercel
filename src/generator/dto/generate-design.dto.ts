import {
  ArrayMaxSize,
  IsArray,
  IsIn,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
} from 'class-validator';

export class GenerateDesignDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(3000)
  @Matches(/\S/, { message: 'Prompt tidak boleh hanya spasi' })
  prompt: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  designType?: string;

  @IsOptional()
  @IsString()
  @MaxLength(300)
  targetAudience?: string;

  @IsOptional()
  @IsString()
  @IsIn(['Realistic', 'Illustration', 'Minimal', 'Vibrant'])
  preferredStyle?: string;

  @IsOptional()
  @IsString()
  @IsIn(['Professional', 'Casual', 'Playful'])
  tone?: string;

  @IsOptional()
  @IsString()
  @IsIn(['Landscape', 'Portrait'])
  orientation?: string;

  @IsOptional()
  @IsString()
  @IsIn(['1:1', '4:5', '9:16', '5:4', '16:9'])
  aspectRatio?: string;

  @IsOptional()
  @IsString()
  @MaxLength(255)
  brandKitId?: string;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(10)
  @IsString({ each: true })
  @MaxLength(2048, { each: true })
  references?: string[];
}
