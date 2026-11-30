import { describe, expect, it } from 'vitest';
import {
  buildLoginRedirectUrl,
  buildRegisterRedirectUrl,
  resolvePostAuthDestination,
  sanitizeAuthRedirectPath,
} from '@/lib/auth-redirect';

describe('auth-redirect utilities', () => {
  it('sanitizes redirect paths to prevent open redirects and auth loops', () => {
    expect(sanitizeAuthRedirectPath('https://evil.example/phish')).toBeNull();
    expect(sanitizeAuthRedirectPath('//evil.example/phish')).toBeNull();
    expect(sanitizeAuthRedirectPath('/\\evil.example')).toBeNull();
    expect(sanitizeAuthRedirectPath('/login?redirect=/student/dashboard')).toBeNull();
    expect(sanitizeAuthRedirectPath('/register')).toBeNull();
    expect(
      sanitizeAuthRedirectPath('/report-issue?assetId=ASSET-SCI-204&building=Science+Building')
    ).toBe('/report-issue?assetId=ASSET-SCI-204&building=Science+Building');
  });

  it('builds encoded login and register redirect URLs', () => {
    const target = '/report-issue?assetId=ASSET-SCI-204&building=Science+Building';
    expect(buildLoginRedirectUrl(target)).toBe(
      `/login?redirect=${encodeURIComponent(target)}`
    );
    expect(buildRegisterRedirectUrl(target)).toBe(
      `/register?redirect=${encodeURIComponent(target)}`
    );
    expect(buildLoginRedirectUrl('https://evil.com')).toBe('/login');
  });

  it('resolves post-auth destination safely for QR and role-scoped routes', () => {
    const qrTarget = '/report-issue?assetId=ASSET-LIB-3F-AC';
    expect(resolvePostAuthDestination('STUDENT', qrTarget)).toBe(qrTarget);
    expect(resolvePostAuthDestination('STAFF', qrTarget)).toBe(qrTarget);
    expect(resolvePostAuthDestination('ADMIN', qrTarget)).toBe(qrTarget);

    expect(
      resolvePostAuthDestination('STUDENT', '/student/report-issue?building=Main+Library')
    ).toBe('/student/report-issue?building=Main+Library');
    expect(resolvePostAuthDestination('STUDENT', '/admin/dashboard')).toBe(
      '/student/dashboard'
    );
    expect(resolvePostAuthDestination('ADMIN', '/student/report-issue?assetId=1')).toBe(
      '/admin/dashboard'
    );
    expect(resolvePostAuthDestination('STUDENT', '//evil.com')).toBe('/student/dashboard');
  });
});
