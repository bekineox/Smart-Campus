import {
  IsString,
  IsNotEmpty,
  MinLength,
  MaxLength,
  IsIn,
  IsOptional,
} from 'class-validator';

/**
 * DTO for creating a new issue report.
 *
 * Validated by NestJS ValidationPipe at the controller boundary.
 */
export class CreateIssueDto {
  @IsString()
  @IsNotEmpty()
  @MinLength(5)
  @MaxLength(100)
  title: string;

  @IsString()
  @IsNotEmpty()
  @MinLength(10)
  description: string;

  @IsString()
  @IsIn([
    'DORMITORY',
    'WATER',
    'ELECTRICITY',
    'CLASSROOM',
    'CAFETERIA',
    'ENVIRONMENT',
    'SECURITY',
  ])
  category: string;

  @IsString()
  @IsOptional()
  @IsIn(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'])
  priority?: string;

  @IsString()
  @IsNotEmpty()
  @MinLength(2)
  location: string;
}
