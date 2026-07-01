import {
  IsBoolean,
  IsNotEmpty,
  IsString,
  IsOptional,
  IsNumber,
  Min,
  Max,
} from 'class-validator';

/**
 * DTO for verifying an issue's resolution.
 */
export class VerifyIssueDto {
  @IsBoolean()
  @IsNotEmpty()
  resolved: boolean;

  @IsString()
  @IsOptional()
  reason?: string;

  @IsNumber()
  @IsOptional()
  @Min(1)
  @Max(5)
  rating?: number;

  @IsString()
  @IsOptional()
  feedback?: string;
}
