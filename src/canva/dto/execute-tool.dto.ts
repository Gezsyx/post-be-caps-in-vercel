import { IsNotEmpty, IsObject, IsString, MaxLength } from 'class-validator';

export class ExecuteToolDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  toolName: string;

  @IsObject()
  arguments: Record<string, unknown>;
}
