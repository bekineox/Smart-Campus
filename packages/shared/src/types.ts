import type { Role } from './permissions.js';

export const ACCESS_TOKEN_COOKIE = 'sc_access_token';
export const REFRESH_TOKEN_COOKIE = 'sc_refresh_token';
export const AUTH_PRESENT_COOKIE = 'sc_auth_present';
export const COOKIE_AUTH_TOKEN_MARKER = '__smart_campus_cookie_auth__';

export interface JwtPayload {
  email: string;
  sub: string;
  role: Role;
  tokenVersion: number;
  iat?: number;
  exp?: number;
}

export interface AuthenticatedUser {
  id: string;
  email: string;
  name: string;
  role: Role;
  departmentId?: string | null;
  isManager?: boolean;
  tokenVersion?: number;
}

export interface ClientSessionUser {
  id: string;
  email: string;
  name: string;
  role: string;
  departmentId?: string | null;
  isManager?: boolean;
}
