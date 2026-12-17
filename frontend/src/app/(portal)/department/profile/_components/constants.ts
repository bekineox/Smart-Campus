import type { StaffAvailability } from '@smart-campus/shared';

export interface Profile {
  id: string;
  name: string;
  email: string;
  departmentId?: string | null;
  department?: {
    name: string;
  } | null;
  isManager?: boolean;
  availability?: StaffAvailability;
  specialty?: string | null;
}
