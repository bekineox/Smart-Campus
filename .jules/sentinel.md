## 2024-05-18 - Missing rate limiting on authentication routes
**Vulnerability:** Found that the /api/auth/login endpoint (and other authentication points) were missing rate limiting against brute-force / credential stuffing attacks.
**Learning:** This codebase had excellent baseline security using standard measures (like HttpOnly cookies, bcrypt and parametarized queries), however, rate limiting on critical authentication endpoints was a noticeable missing layer in their defense-in-depth posture.
**Prevention:** Always implement a rate limiting strategy or use a third-party application firewall to defend endpoints like /login and /register.

## 2024-05-20 - Fix Hardcoded Development JWT Secret
**Vulnerability:** A hardcoded `DEV_JWT_SECRET` was being used as a fallback if `process.env.JWT_SECRET` wasn't set (unless running in production).
**Learning:** Hardcoded fallbacks in authentication layers can leak into staging/testing environments and expose standard paths to exploitation (creating forged tokens using a known value from source code).
**Prevention:** Avoid defining default hardcoded secrets in source control. Applications should strictly throw configuration errors when sensitive secrets are missing during startup or instantiation across all environments. Default dummy test secrets should only be explicitly scoped inside test configuration files (`vitest.config.ts`, `playwright.config.ts`), avoiding their presence in library logic.
