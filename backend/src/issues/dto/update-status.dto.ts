import {
  IsString,
  IsNotEmpty,
  IsIn,
} from 'class-validator';

/**
 * DTO for updating an issue's status with validation.
 */
export class UpdateStatusDto {
  @IsString()
  @IsNotEmpty()
  @IsIn([
    'REPORTED',
    'ASSIGNED',
    'IN_PROGRESS',
    'VERIFICATION',
    'RESOLVED',
    'REJECTED',
  ])
  status: string;
}
