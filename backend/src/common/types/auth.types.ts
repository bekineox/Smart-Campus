import { Request } from 'express';

/**
 * Represents the authenticated user attached to the request
 * by the JWT strategy after successful validation.
 */
export interface AuthenticatedUser {
  id: string;
  email: string;
  name: string;
  role: string;
  departmentId?: string | null;
  isManager?: boolean;
  tokenVersion?: number;
  twoFactorEnabled?: boolean;
  createdAt?: Date;
  updatedAt?: Date;
}

/**
 * Express Request extended with the authenticated user.
 */
export interface AuthenticatedRequest extends Request {
  user: AuthenticatedUser;
}

/**
 * JWT payload structure signed by the auth service.
 */
export interface JwtPayload {
  sub: string;
  email: string;
  role: string;
  tokenVersion?: number;
}
