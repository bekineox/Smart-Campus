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
  const forwardedHeader = req.headers['x-forwarded-for'];
  const forwarded = Array.isArray(forwardedHeader) ? forwardedHeader[0] : forwardedHeader;
  if (forwarded) {
    const ips = forwarded
      .split(',')
      .map((ip) => ip.trim())
      .filter(Boolean);
    if (ips.length > 0) {
      return ips[ips.length - 1];
    }
  }

  const realIpHeader = req.headers['x-real-ip'];
  const realIp = Array.isArray(realIpHeader) ? realIpHeader[0] : realIpHeader;
  if (realIp) {
    return realIp.trim();
  }

  return req.ip || 'unknown';
}

export function getUserAgent(req: Request): string | null {
  const ua = req.headers['user-agent'];
  if (!ua) return null;
  return Array.isArray(ua) ? ua[0] ?? null : ua;
}
