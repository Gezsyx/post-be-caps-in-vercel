import {
  IsDefined,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
} from 'class-validator';

const KEY_PATTERN = /^[a-z][a-z0-9_.]*$/;

export class UpsertSystemSettingDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(80)
  @Matches(KEY_PATTERN, { message: 'key: huruf kecil, angka, titik, underscore; mulai huruf' })
  key: string;

  // sengaja tanpa validasi tipe — jsonb apa saja
  @IsDefined()
  value: unknown;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  description?: string;
}
