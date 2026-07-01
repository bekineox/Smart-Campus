# Smart Campus — API Documentation

Detailed API reference for the Smart Campus backend.

**Base URL**: `http://localhost:3001`  
**Swagger UI**: `http://localhost:3001/api/docs`

---

## Authentication

All protected endpoints require a JWT token in the `Authorization` header:

```
Authorization: Bearer <your-jwt-token>
```

Tokens are returned by the `/api/auth/login` and `/api/auth/register` endpoints as an **access token** (`accessToken`) and a **refresh token** (`refreshToken`).

- **Access tokens** are short-lived (15 minutes) and used for all authenticated requests.
- **Refresh tokens** are long-lived (7 days) and used to obtain new access tokens when they expire.
- If a refresh token is reused after being revoked, **all sessions for that user are immediately invalidated** as a security measure.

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
  "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "refreshToken": "a1b2c3d4e5f6...",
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

Authenticate and receive a token pair.

**Request Body:**

| Field      | Type   | Required |
| ---------- | ------ | -------- |
| `email`    | string | ✅       |
| `password` | string | ✅       |

**Success Response (200):**

```json
{
  "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "refreshToken": "a1b2c3d4e5f6...",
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

Exchange a valid refresh token for a new access token + refresh token pair. The old refresh token is revoked as part of rotation.

**Request Body:**

| Field          | Type   | Required | Description               |
| -------------- | ------ | -------- | ------------------------- |
| `refreshToken` | string | ✅       | The refresh token string  |

**Example Request:**

```json
{
  "refreshToken": "a1b2c3d4e5f6..."
}
```

**Success Response (200):**

```json
{
  "accessToken": "eyJhbGciOiJIUzI1NiIs...",
  "refreshToken": "f6e5d4c3b2a1...",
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

**Request Body:**

| Field          | Type   | Required | Description               |
| -------------- | ------ | -------- | ------------------------- |
| `refreshToken` | string | ✅       | The refresh token to revoke |

**Example Request:**

```json
{
  "refreshToken": "a1b2c3d4e5f6..."
}
```

**Success Response (200):**

```json
{
  "success": true
}
```

---

#### `GET /api/auth/profile`

Get the currently authenticated user's profile.

**Headers:** `Authorization: Bearer <token>`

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

### Issues

All issue endpoints require authentication.

---

#### `POST /api/issues`

Create a new issue report.

**Headers:** `Authorization: Bearer <token>`

**Request Body:**

| Field       | Type   | Required | Validation                  |
| ----------- | ------ | -------- | --------------------------- |
| `title`     | string | ✅       | 5–100 characters            |
| `description` | string | ✅     | Min 10 characters           |
| `category`  | enum   | ✅       | See IssueCategory enum      |
| `priority`  | enum   | ❌       | Default: `MEDIUM`           |
| `location`  | string | ✅       | Min 2 characters            |
| `imageUrl`  | string | ❌       | Valid URL                   |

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
  "status": "OPEN",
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

**Headers:** `Authorization: Bearer <token>`

**Success Response (200):**

```json
[
  {
    "id": "uuid",
    "title": "...",
    "description": "...",
    "category": "WATER",
    "status": "OPEN",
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

**Status Values:** `OPEN`, `IN_PROGRESS`, `RESOLVED`, `CLOSED`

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
