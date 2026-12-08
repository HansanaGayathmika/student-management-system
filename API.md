# API Reference

Base URL: `http://localhost:5000/api`
Interactive docs: `http://localhost:5000/api/docs` (Swagger UI)

## Conventions

**Authentication:** protected endpoints need `Authorization: Bearer <accessToken>`. Get the token from `POST /auth/login`. The refresh token is stored in an httpOnly cookie named `refreshToken` (path `/api/auth`).

**Success response:** `{ "status": "success", "data": ... }`. List endpoints also include `"meta": { "total", "page", "limit", "totalPages" }`.

**Error response:** `{ "status": "error", "message": "...", "errors": [{ "field": "...", "message": "..." }] }` (`errors` appears for validation failures).

**Status codes:** `200` OK, `201` created, `204` no content, `400` validation error, `401` not authenticated, `403` wrong role or disabled account, `404` not found, `409` duplicate, `429` rate limited, `500` server error.

**Pagination query params:** `page` (default 1) and `limit` (default 10, max 100).

**Rate limits:** 300 requests per 15 minutes per IP overall. Login allows 10 failed attempts per 15 minutes.

## Endpoints

| Method | Path                                        | Auth           | Description                                  |
| ------ | ------------------------------------------- | -------------- | -------------------------------------------- |
| GET    | `/health`                                   | Public         | Health check                                 |
| POST   | `/auth/login`                               | Public         | Log in                                       |
| POST   | `/auth/refresh`                             | Refresh cookie | Rotate refresh token, get a new access token |
| POST   | `/auth/logout`                              | Refresh cookie | Revoke refresh token, clear cookie           |
| GET    | `/auth/me`                                  | Any user       | Current user                                 |
| GET    | `/admin/dashboard`                          | Admin          | Statistics                                   |
| GET    | `/admin/students`                           | Admin          | List students                                |
| POST   | `/admin/students`                           | Admin          | Create student                               |
| GET    | `/admin/students/:id`                       | Admin          | Student with enrollments                     |
| PATCH  | `/admin/students/:id`                       | Admin          | Update student                               |
| DELETE | `/admin/students/:id`                       | Admin          | Delete student                               |
| POST   | `/admin/students/:id/enrollments`           | Admin          | Enroll in a course                           |
| DELETE | `/admin/students/:id/enrollments/:courseId` | Admin          | Remove from a course                         |
| GET    | `/admin/courses`                            | Admin          | List courses                                 |
| POST   | `/admin/courses`                            | Admin          | Create course                                |
| GET    | `/admin/courses/:id`                        | Admin          | Course with its students                     |
| PATCH  | `/admin/courses/:id`                        | Admin          | Update course                                |
| DELETE | `/admin/courses/:id`                        | Admin          | Delete course                                |
| GET    | `/student/profile`                          | Student        | Own profile                                  |
| PATCH  | `/student/profile`                          | Student        | Update own profile                           |
| GET    | `/student/courses`                          | Student        | Own enrolled courses                         |
| POST   | `/student/change-password`                  | Student        | Change own password                          |

## Auth

### POST /auth/login

Body: `{ "email": "admin@ymba.test", "password": "Admin@12345" }`
200: `{ "status": "success", "data": { "accessToken": "...", "user": { "id", "email", "role" } } }` and sets the `refreshToken` cookie.
Errors: 400 invalid body, 401 wrong credentials, 403 disabled account, 429 too many failed attempts.

### POST /auth/refresh

No body. Needs the `refreshToken` cookie. Returns the same shape as login and sets a new cookie. The old token is revoked. Errors: 401 missing, invalid, expired or reused token; 403 disabled account.

### POST /auth/logout

No body. Revokes the refresh token and clears the cookie. 200: `{ "status": "success", "message": "Logged out" }`.

### GET /auth/me

200: `{ "status": "success", "data": { "id", "email", "role", "student": { "id", "firstName", "lastName" } | null } }`

## Admin: dashboard

### GET /admin/dashboard

200 `data`: `totalStudents`, `activeStudents`, `inactiveStudents`, `totalCourses`, `totalEnrollments`, `recentStudents[]`, `popularCourses[]`.

## Admin: students

### GET /admin/students

Query: `page`, `limit`, `search` (first name, last name or email), `isActive` (`true`/`false`), `courseId` (uuid), `sortBy` (`createdAt` | `firstName` | `lastName`), `order` (`asc` | `desc`).

### POST /admin/students

Body:

```json
{
  "email": "new@ymba.test",
  "password": "Student@123",
  "firstName": "Test",
  "lastName": "User",
  "phone": "0771234567",
  "address": "Colombo",
  "dateOfBirth": "2003-05-20"
}
```

Required: `email`, `password` (min 8 chars, one uppercase, one number), `firstName`, `lastName`. 201 returns the student. Errors: 400, 409 (email exists).

### GET /admin/students/:id

200 returns the student with `enrollments: [{ enrolledAt, course }]`. Errors: 400 (invalid id), 404.

### PATCH /admin/students/:id

Body: any of `email`, `password`, `firstName`, `lastName`, `phone`, `address`, `dateOfBirth`, `isActive`. Setting `isActive: false` or changing the password revokes the student's refresh tokens. Errors: 400, 404, 409.

### DELETE /admin/students/:id

204. Also deletes the user account, enrollments and tokens. Errors: 404.

### POST /admin/students/:id/enrollments

Body: `{ "courseId": "<uuid>" }`. 201 returns the enrollment. Errors: 404 (student or course), 409 (already enrolled).

### DELETE /admin/students/:id/enrollments/:courseId

204. Errors: 404 (enrollment not found).

## Admin: courses

### GET /admin/courses

Query: `page`, `limit`, `search` (code or title), `credits`, `sortBy` (`createdAt` | `code` | `title` | `credits`), `order`.

### POST /admin/courses

Body: `{ "code": "CS301", "title": "Algorithms", "description": "...", "credits": 3 }`. Required: `code`, `title`. The code is stored in uppercase. Errors: 400, 409 (code exists).

### GET /admin/courses/:id

200 returns the course with `enrollments: [{ enrolledAt, student }]`. Errors: 404.

### PATCH /admin/courses/:id

Body: any of `code`, `title`, `description`, `credits`. Errors: 400, 404, 409.

### DELETE /admin/courses/:id

204. Also removes its enrollments. Errors: 404.

## Student portal (STUDENT role only)

### GET /student/profile

200 returns the profile: `id`, `firstName`, `lastName`, `phone`, `address`, `dateOfBirth`, `user.email`.

### PATCH /student/profile

Body: at least one of `firstName`, `lastName`, `phone`, `address`, `dateOfBirth`. Unknown fields (for example `role`, `isActive`, `email`) are rejected with 400.

### GET /student/courses

200: `data` is an array of `{ id, code, title, description, credits, enrolledAt }`.

### POST /student/change-password

Body: `{ "currentPassword": "...", "newPassword": "..." }`. 200 on success, and all refresh tokens are revoked (log in again). Errors: 400 (wrong current password or weak new password).
