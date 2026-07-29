# Smart Campus — API Documentation

Detailed API reference for the Smart Campus backend.

**Base URL**: `/api` (Integrated Next.js App Router API Routes)

---

## Authentication

All protected endpoints require the secure same-origin auth cookies set at login. Legacy `Authorization: Bearer <token>` is still accepted during migration, but new frontend code should rely on cookies.

Authentication uses secure, same-origin cookies set by `/api/auth/login`, `/api/auth/register`, and `/api/auth/refresh`.

- **Access token cookie**: HttpOnly, short-lived (15 minutes), used for authenticated requests.
- **Refresh token cookie**: HttpOnly, long-lived (7 days), used to obtain new access tokens when the access token expires.
- Frontend code should call protected endpoints with same-origin credentials and should not store token secrets in `localStorage`.
- If a refresh token is reused after being revoked, **all sessions for that user are immediately invalidated** as a security measure.
- `JWT_SECRET` is required in production; the development fallback is rejected when `NODE_ENV=production`.

---

## Endpoints

### Auth

---

#### `POST /api/auth/register`

Register a new user account.

**Request Body:**

| Field      | Type   | Required | Validation               |
| ---------- | ------ | -------- | ------------------------ |
| `name`     | string | ✅       | Min 2 characters         |
| `email`    | string | ✅       | Valid email format        |
| `password` | string | ✅       | Min 8 characters         |

**Example Request:**

```json
{
  "name": "Jane Student",
  "email": "jane@university.edu",
  "password": "mypassword123"
}
```

**Success Response (201):**

```json
{
  "user": {
    "id": "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
    "email": "jane@university.edu",
    "name": "Jane Student",
    "role": "STUDENT"
  }
}
```

**Error Responses:**

| Status | Description                       |
| ------ | --------------------------------- |
| 400    | Email already exists              |
| 400    | Validation error (missing fields) |

---

#### `POST /api/auth/login`

Authenticate and receive HttpOnly session cookies.

**Request Body:**

| Field      | Type   | Required |
| ---------- | ------ | -------- |
| `email`    | string | ✅       |
| `password` | string | ✅       |

**Success Response (200):**

```json
{
  "user": {
    "id": "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
    "email": "jane@university.edu",
    "name": "Jane Student",
    "role": "STUDENT"
  }
}
```

**Error Responses:**

| Status | Description        |
| ------ | ------------------ |
| 401    | Invalid credentials |

---

#### `POST /api/auth/refresh`

Exchange the valid HttpOnly refresh cookie for a new access cookie and rotated refresh cookie. The old refresh token is revoked as part of rotation.

Refresh tokens are stored in the database only as **HMAC-SHA256 digests** (keyed by `REFRESH_TOKEN_SECRET`), so a database leak does not expose usable tokens, and lookup is a single indexed query on `tokenHash`. Rotation links each revoked token to its successor via `replacedByTokenId`, and presenting an already-rotated token triggers reuse detection that revokes the user's entire token family.

**Request Body:** none when using cookies. A legacy `refreshToken` body is still accepted during migration.

**Success Response (200):**

```json
{
  "user": {
    "id": "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
    "email": "jane@university.edu",
    "name": "Jane Student",
    "role": "STUDENT"
  }
}
```

**Error Responses:**

| Status | Description                              |
| ------ | ---------------------------------------- |
| 401    | Invalid, expired, or revoked refresh token |
| 401    | Token reuse detected (all sessions revoked) |

---

#### `POST /api/auth/logout`

Revoke the current refresh token, logging out the current session.

**Request Body:** none when using cookies. A legacy `refreshToken` body is still accepted during migration.

**Success Response (200):**

```json
{
  "success": true
}
```

---

#### `GET /api/auth/profile`

Get the currently authenticated user's profile.

**Auth:** same-origin cookies

**Success Response (200):**

```json
{
  "id": "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
  "email": "jane@university.edu",
  "name": "Jane Student",
  "role": "STUDENT"
}
```

---

### Notifications / Realtime

Server-Sent Events are available at `/api/notifications/stream`. The stream sends local in-process notifications immediately and also polls the database for newly-created notifications, so deployments with multiple app instances still deliver events without requiring sticky sessions.

---

### Admin Audit Logs

---

#### `GET /api/audit-logs`

Retrieve recent administrative audit events. Admin only.

**Auth:** same-origin cookies

**Query Parameters:**

| Field | Type | Required | Description |
| ----- | ---- | -------- | ----------- |
| `take` | number | ❌ | Number of logs to return, 1–100. Default: 50 |

Logged actions include admin user-scope changes, department create/delete, announcements, issue updates, and issue deletion.

---

### Issues

All issue endpoints require authentication.

**Issue status values:**

| Status | Meaning |
| ------ | ------- |
| `REPORTED` | Student submitted the issue and it is waiting for routing/triage. |
| `ASSIGNED` | Issue has been assigned to an operational department or staff queue. |
| `IN_PROGRESS` | Staff are actively working on the issue. |
| `VERIFICATION` | Staff marked the issue fixed and the student reporter must confirm. |
| `RESOLVED` | Student/admin confirmed the issue is resolved. |
| `REJECTED` | Issue was rejected/closed without resolution. |

Department/staff write permissions are enforced server-side:

- Admins can update any issue.
- Department managers can update issues assigned to their own department.
- Non-manager staff can update only issues assigned directly to them.

---

#### `POST /api/issues`

Create a new issue report.

**Auth:** same-origin cookies

**Request Body:**

| Field       | Type   | Required | Validation                  |
| ----------- | ------ | -------- | --------------------------- |
| `title`     | string | ✅       | 5–100 characters            |
| `description` | string | ✅     | Min 10 characters           |
| `category`  | enum   | ✅       | See IssueCategory enum      |
| `priority`  | enum   | ❌       | Default: `MEDIUM`           |
| `location`  | string | ✅       | Min 2 characters            |
| `latitude`  | number | ❌       | Optional map pin latitude (-90 to 90) |
| `longitude` | number | ❌       | Optional map pin longitude (-180 to 180) |
| `imageUrl`  | string | ❌       | Valid URL                   |

Uploads are limited to JPEG, PNG, WebP, or GIF images. Issue reports can include up to 5 images, 5MB each.

**Category Values:** `DORMITORY`, `WATER`, `ELECTRICITY`, `CLASSROOM`, `CAFETERIA`, `ENVIRONMENT`, `SECURITY`

**Priority Values:** `LOW`, `MEDIUM`, `HIGH`, `CRITICAL`

**Example Request:**

```json
{
  "title": "Water leak in Dorm A bathroom",
  "description": "There is a persistent water leak under the sink in room 205 bathroom. The floor is constantly wet and slippery.",
  "category": "WATER",
  "priority": "HIGH",
  "location": "Dormitory A, 2nd Floor, Room 205",
  "imageUrl": "https://example.com/leak-photo.jpg"
}
```

**Success Response (201):**

```json
{
  "id": "b2c3d4e5-f6a7-8901-bcde-f23456789012",
  "title": "Water leak in Dorm A bathroom",
  "description": "There is a persistent water leak...",
  "category": "WATER",
  "status": "REPORTED",
  "priority": "HIGH",
  "location": "Dormitory A, 2nd Floor, Room 205",
  "imageUrl": "https://example.com/leak-photo.jpg",
  "authorId": "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
  "author": {
    "name": "Jane Student",
    "email": "jane@university.edu"
  },
  "createdAt": "2026-06-15T12:30:00.000Z",
  "updatedAt": "2026-06-15T12:30:00.000Z"
}
```

---

#### `GET /api/issues`

Retrieve all issues, sorted by newest first.

**Auth:** same-origin cookies

**Success Response (200):**

```json
[
  {
    "id": "uuid",
    "title": "...",
    "description": "...",
    "category": "WATER",
    "status": "REPORTED",
    "priority": "HIGH",
    "location": "...",
    "author": { "name": "...", "email": "..." },
    "assignedDepartment": null,
    "createdAt": "...",
    "updatedAt": "..."
  }
]
```

---

#### `GET /api/issues/duplicates`

Find similar active reports before a student submits a new issue.

**Auth:** same-origin cookies

**Query parameters:** `title`, `description`, `category`, `location`, optional `latitude`, optional `longitude`

**Success Response (200):** Array of likely duplicate issue objects with `duplicateScore`, `duplicateReasons`, and optional `distanceMeters`.

---

#### `GET /api/issues/:id`

Retrieve a single issue by its UUID.

**Success Response (200):** Single issue object (same shape as above)

**Error Response (404):** `Issue with ID <id> not found`

---

#### `PATCH /api/issues/:id`

Update an issue's status, priority, or assignment.

**Request Body (all optional):**

| Field                   | Type   | Description             |
| ----------------------- | ------ | ----------------------- |
| `status`                | enum   | New status              |
| `priority`              | enum   | New priority            |
| `assignedDepartmentId`  | string | UUID of department      |
| `assignedStaffId`       | string | UUID of assigned staff  |

**Status Values:** `REPORTED`, `ASSIGNED`, `IN_PROGRESS`, `VERIFICATION`, `RESOLVED`, `REJECTED`

---

#### `DELETE /api/issues/:id`

Delete an issue by its UUID.

**Success Response (200):** Deleted issue object

**Error Response (404):** `Issue with ID <id> not found`

---

## Shared Validation Schemas

All request validation is done using [Zod](https://zod.dev/) schemas defined in `@smart-campus/shared`:

| Schema                | Used By                      |
| --------------------- | ---------------------------- |
| `RegisterSchema`      | POST /api/auth/register      |
| `LoginSchema`         | POST /api/auth/login         |
| `RefreshTokenSchema`  | POST /api/auth/refresh       |
| `LogoutSchema`        | POST /api/auth/logout        |
| `CreateIssueSchema`   | POST /api/issues             |
| `UpdateIssueSchema`   | PATCH /api/issues/:id        |

These schemas are shared between the frontend (client-side validation) and backend (server-side validation), ensuring consistent validation rules across the entire stack.
