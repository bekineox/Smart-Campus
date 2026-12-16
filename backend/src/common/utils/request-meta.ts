import type { Request } from 'express';

export function isHttpsRequest(req?: Request): boolean {
  if (!req) {
    return process.env.FORCE_HTTPS === 'true' || process.env.VERCEL === '1';
  }
  const forwardedHeader = req.headers['x-forwarded-proto'];
  const forwardedProto = (Array.isArray(forwardedHeader) ? forwardedHeader[0] : forwardedHeader)
    ?.split(',')[0]
    ?.trim()
    .toLowerCase();
  if (forwardedProto) {
    return forwardedProto === 'https';
  }
  return req.protocol === 'https' || req.secure;
}

export function getClientIp(req: Request): string {
  const candidate = req.ip || req.socket?.remoteAddress;
  if (typeof candidate === 'string') {
    const trimmed = candidate.trim();
    if (trimmed) {
      return trimmed.slice(0, 64);
    }
  }
  return 'unknown';
}

export function getUserAgent(req: Request): string | null {
  const ua = req.headers['user-agent'];
  if (!ua) return null;
  const raw = Array.isArray(ua) ? ua[0] ?? null : ua;
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  return trimmed ? trimmed.slice(0, 512) : null;
}
