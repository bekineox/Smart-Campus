export interface LoginHistoryEntry {
  id: string;
  ipAddress: string;
  userAgent: string | null;
  timestamp: string;
}

export interface SecurityInfo {
  accountCreated: string | null;
  lastPasswordChange: string | null;
  activeSessions: number;
  loginHistory: LoginHistoryEntry[];
}
