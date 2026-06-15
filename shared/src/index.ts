import { z } from 'zod';

// Enums (Mirrored from Prisma Schema)
export const RoleEnum = z.enum(['STUDENT', 'ADMIN', 'STAFF']);
export const PriorityEnum = z.enum(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']);
export const IssueCategoryEnum = z.enum([
  'DORMITORY',
  'WATER',
  'ELECTRICITY',
  'CLASSROOM',
  'CAFETERIA',
  'ENVIRONMENT',
  'SECURITY',
]);
export const IssueStatusEnum = z.enum([
  'REPORTED',
  'ASSIGNED',
  'IN_PROGRESS',
  'VERIFICATION',
  'RESOLVED',
  'REJECTED',
]);

// Auth Schemas
export const RegisterSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  name: z.string().min(2),
  role: RoleEnum.optional(),
  departmentId: z.string().uuid().optional(),
});
export type RegisterDto = z.infer<typeof RegisterSchema>;

export const LoginSchema = z.object({
  email: z.string().email(),
  password: z.string(),
});
export type LoginDto = z.infer<typeof LoginSchema>;

// Issue Schemas
export const CreateIssueSchema = z.object({
  title: z.string().min(5).max(100),
  description: z.string().min(10),
  category: IssueCategoryEnum,
  priority: PriorityEnum.optional().default('MEDIUM'),
  location: z.string().min(2),
  imageUrl: z.string().optional(),
  affectedStudents: z.number().int().min(0).optional().default(0),
});
export type CreateIssueDto = z.infer<typeof CreateIssueSchema>;

export const UpdateIssueSchema = z.object({
  status: IssueStatusEnum.optional(),
  priority: PriorityEnum.optional(),
  assignedDepartmentId: z.string().uuid().optional(),
  assignedStaffId: z.string().uuid().optional(),
  affectedStudents: z.number().int().min(0).optional(),
});
export type UpdateIssueDto = z.infer<typeof UpdateIssueSchema>;
