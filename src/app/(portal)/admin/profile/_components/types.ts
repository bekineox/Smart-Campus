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

export type AuditingLevel = 'MINIMAL' | 'NORMAL' | 'VERBOSE';

export interface SystemConfigData {
  id: string;
  maintenanceMode: boolean;
  maintenanceMessage: string | null;
  auditingLevel: AuditingLevel;
  updatedAt: string | null;
  updatedBy: string | null;
}

export interface SystemDiagnosticsData {
  dbStatus: 'Healthy' | 'Degraded';
  dbLatencyMs: number | null;
  jwtConfigured: boolean;
  refreshSecretConfigured: boolean;
  cronConfigured: boolean;
  cloudinaryConfigured: boolean;
  activeSessions: number;
  activeUsers: number;
  checkedAt: string;
}

export interface SystemSettingsPayload {
  config: SystemConfigData;
  diagnostics: SystemDiagnosticsData;
}
