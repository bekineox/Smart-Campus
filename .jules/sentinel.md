## 2024-05-18 - Missing rate limiting on authentication routes
**Vulnerability:** Found that the /api/auth/login endpoint (and other authentication points) were missing rate limiting against brute-force / credential stuffing attacks.
**Learning:** This codebase had excellent baseline security using standard measures (like HttpOnly cookies, bcrypt and parametarized queries), however, rate limiting on critical authentication endpoints was a noticeable missing layer in their defense-in-depth posture.
**Prevention:** Always implement a rate limiting strategy or use a third-party application firewall to defend endpoints like /login and /register.

## 2024-05-20 - Fix Hardcoded Development JWT Secret
**Vulnerability:** A hardcoded `DEV_JWT_SECRET` was being used as a fallback if `process.env.JWT_SECRET` wasn't set (unless running in production).
**Learning:** Hardcoded fallbacks in authentication layers can leak into staging/testing environments and expose standard paths to exploitation (creating forged tokens using a known value from source code).
**Prevention:** Avoid defining default hardcoded secrets in source control. Applications should strictly throw configuration errors when sensitive secrets are missing during startup or instantiation across all environments. Default dummy test secrets should only be explicitly scoped inside test configuration files (`vitest.config.ts`, `playwright.config.ts`), avoiding their presence in library logic.

## 2024-05-22 - Fix Information Exposure vulnerability in user update routes
**Vulnerability:** The API routes for updating a user's profile and user scope returned all user properties (including `password` and `tokenVersion`) by using the `include` relation without a strict selection, and relying on `...result` to strip the password.
**Learning:** Returning objects directly from Prisma update operations can unintentionally expose sensitive properties, especially when relying on dynamic or manually filtered objects.
**Prevention:** Always use Prisma's `select` configuration to explicitly whitelist properties to return, ensuring no sensitive data is leaked when objects are passed to clients.
