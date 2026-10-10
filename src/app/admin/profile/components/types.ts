export interface AdminProfile {
  id: string;
  name: string;
  email: string;
  role?: string;
}

export type AuditLog = {
  id: string;
  action: string;
  targetType: string;
  targetId?: string | null;
  createdAt: string;
  actor?: { name?: string | null; email?: string | null } | null;
};
