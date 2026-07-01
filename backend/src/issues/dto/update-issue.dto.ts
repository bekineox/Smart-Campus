import {
  IsString,
  IsOptional,
  IsIn,
  IsUUID,
} from 'class-validator';

/**
 * DTO for updating an existing issue.
 *
 * All fields are optional — only provided fields are updated.
 */
export class UpdateIssueDto {
  @IsString()
  @IsOptional()
  @IsIn([
    'REPORTED',
    'ASSIGNED',
    'IN_PROGRESS',
    'VERIFICATION',
    'RESOLVED',
    'REJECTED',
  ])
  status?: string;

  @IsString()
  @IsOptional()
  @IsIn(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'])
  priority?: string;

  @IsString()
  @IsOptional()
  @IsUUID()
  assignedDepartmentId?: string;

  @IsString()
  @IsOptional()
  @IsUUID()
  assignedStaffId?: string;

  @IsString()
  @IsOptional()
  internalNotes?: string | null;
}
