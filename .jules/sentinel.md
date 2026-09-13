## 2023-10-27 - Security Policy Bypass in Change Password Route
**Vulnerability:** The password change API route (`src/app/api/auth/change-password/route.ts`) allowed users to bypass password complexity/length requirements because it failed to validate the `newPassword` field, even though the primary registration flow correctly enforced a minimum length of 8 characters.
**Learning:** Security policies must be enforced consistently across all mutation endpoints that handle sensitive data, not just the initial entry point. Auxiliary routes often lack the strict schema validation applied during registration.
**Prevention:** Use a shared validation schema (e.g., Zod) for all authentication-related mutations, or explicitly duplicate the critical validation rules in every route handling password updates to prevent security policy bypass.

## 2024-05-24 - Information Exposure in Error Responses
**Vulnerability:** The API routes were catching generic errors and frequently returning `error.message` directly to the client on 500 status codes (e.g., `NextResponse.json({ message: error.message || 'Error' }, { status: 500 })`).
**Learning:** Returning unhandled or generic `error.message` strings directly to the client can inadvertently expose sensitive information, such as database schema details, file paths, or internal service configurations.
**Prevention:** Catch blocks in API routes should explicitly return generic, safe fallback messages (e.g., 'Internal Server Error' or 'Failed to process request') unless the error is a known, safe custom error class explicitly designed for client consumption.
