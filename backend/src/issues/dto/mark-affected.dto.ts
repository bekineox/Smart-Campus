import {
  IsString,
  IsOptional,
  MinLength,
  MaxLength,
} from 'class-validator';

/**
 * DTO for marking a student as affected by an issue.
 */
export class MarkAffectedDto {
  @IsString()
  @IsOptional()
  @MinLength(1)
  @MaxLength(100)
  building?: string;

  @IsString()
  @IsOptional()
  @MinLength(1)
  @MaxLength(50)
  floor?: string;
}
