## 2024-05-18 - Missing rate limiting on authentication routes
**Vulnerability:** Found that the /api/auth/login endpoint (and other authentication points) were missing rate limiting against brute-force / credential stuffing attacks.
**Learning:** This codebase had excellent baseline security using standard measures (like HttpOnly cookies, bcrypt and parametarized queries), however, rate limiting on critical authentication endpoints was a noticeable missing layer in their defense-in-depth posture.
**Prevention:** Always implement a rate limiting strategy or use a third-party application firewall to defend endpoints like /login and /register.
