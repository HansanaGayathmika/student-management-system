# Student Management System

![CI](https://github.com/HansanaGayathmika/student-management-system/actions/workflows/ci.yml/badge.svg)

A full-stack web application where users sign in with JWT authentication and admins manage students and courses through an admin panel. Built for the YMBA FutureGen technical assessment.

## Features

- **Authentication:** JWT access and refresh tokens, bcrypt password hashing, logout, refresh token rotation with reuse detection
- **Role-based access (enforced on the server):** `ADMIN` and `STUDENT`
- **Admin panel:** dashboard statistics, student and course CRUD with search, filters, sorting and pagination, enrolling students in courses
- **Student portal:** view and update own profile, see own courses, change password
- **Backend:** REST API with Zod validation, central error handling, PostgreSQL with Prisma migrations and seed data
- **Extras:** Swagger/OpenAPI docs, rate limiting, Docker setup, automated tests and a GitHub Actions CI pipeline

## Tech stack

| Layer          | Technology                                       |
| -------------- | ------------------------------------------------ |
| Frontend       | Next.js (App Router), TypeScript, Tailwind CSS   |
| Backend        | Node.js, Express 5, TypeScript, Zod              |
| Database       | PostgreSQL 16, Prisma ORM                        |
| Auth           | JSON Web Tokens, bcrypt, httpOnly refresh cookie |
| DevOps         | Docker, Docker Compose                           |
| Testing and CI | Vitest, Supertest, GitHub Actions                |

## Quick start with Docker

Requirements: Docker Desktop.

```bash
git clone https://github.com/HansanaGayathmika/student-management-system.git
cd student-management-system
cp .env.example .env        # Windows PowerShell: Copy-Item .env.example .env
docker compose up --build
```

When the logs show `API running`, open **http://localhost:3000** in your browser. Log in with the test credentials below.

| What                 | URL                              |
| -------------------- | -------------------------------- |
| Web app (start here) | http://localhost:3000            |
| API health check     | http://localhost:5000/api/health |
| Swagger docs         | http://localhost:5000/api/docs   |

Open the app as `localhost`, not `127.0.0.1` (CORS and cookies are tied to the hostname).

To reset everything, including the database: `docker compose down -v`

## Test login credentials

| Role    | Email                | Password        |
| ------- | -------------------- | --------------- |
| Admin   | `admin@ymba.test`    | `Admin@12345`   |
| Student | `student1@ymba.test` | `Student@12345` |
| Student | `student2@ymba.test` | `Student@12345` |
| Student | `student3@ymba.test` | `Student@12345` |

Seed data: 1 admin, 3 students, 4 courses and 5 enrollments.

## Environment variables

Copy `.env.example` to `.env` in the repo root (used by Docker Compose). Never commit `.env`.

| Variable                                              | Description                                          | Default                                        |
| ----------------------------------------------------- | ---------------------------------------------------- | ---------------------------------------------- |
| `POSTGRES_USER` / `POSTGRES_PASSWORD` / `POSTGRES_DB` | Database credentials                                 | `postgres` / `postgres` / `student_management` |
| `CORS_ORIGIN`                                         | Allowed frontend origin                              | `http://localhost:3000`                        |
| `COOKIE_SECURE`                                       | Set `true` when serving over HTTPS                   | `false`                                        |
| `JWT_ACCESS_SECRET`                                   | Secret for access tokens (min 32 chars)              | placeholder, **change in production**          |
| `JWT_REFRESH_SECRET`                                  | Secret for refresh tokens (min 32 chars)             | placeholder, **change in production**          |
| `JWT_ACCESS_EXPIRES_IN`                               | Access token lifetime                                | `15m`                                          |
| `JWT_REFRESH_EXPIRES_DAYS`                            | Refresh token lifetime in days                       | `7`                                            |
| `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD`            | Seeded admin account                                 | `admin@ymba.test` / `Admin@12345`              |
| `NEXT_PUBLIC_API_URL`                                 | API URL used by the browser (baked in at build time) | `http://localhost:5000/api`                    |

The backend also has its own `backend/.env.example` for local development, and the frontend has `frontend/.env.example`.

## Local development (without Docker for the app)

Requirements: Node.js 22+ and a PostgreSQL database.

```bash
# 1. Database (example using Docker, on port 5433)
docker run --name sms-postgres -e POSTGRES_USER=postgres -e POSTGRES_PASSWORD=postgres \
  -e POSTGRES_DB=student_management -p 5433:5432 -d postgres:16

# 2. Backend
cd backend
cp .env.example .env         # then set DATABASE_URL port to 5433 and add real JWT secrets
npm install
npx prisma migrate dev
npm run db:seed
npm run dev                  # http://localhost:5000

# 3. Frontend (new terminal)
cd frontend
cp .env.example .env.local
npm install
npm run dev                  # http://localhost:3000
```

Generate a secret with: `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`

## API documentation

- **Interactive Swagger UI:** http://localhost:5000/api/docs (click **Authorize** and paste an access token from `POST /api/auth/login`)
- **Raw OpenAPI JSON:** http://localhost:5000/api/docs.json (importable into Postman)
- **Plain text reference:** [API.md](./API.md)

## Tests and CI

The backend has automated tests (Vitest and Supertest) that cover the security rules: authentication is required (401), roles are enforced (403), invalid input is rejected (400), a student cannot change `role` or `isActive`, and the token helpers behave correctly. The tests need no database.

```bash
cd backend
npm test
```

A GitHub Actions workflow (`.github/workflows/ci.yml`) runs on every push and pull request to `main` and `develop`:

| Job      | Checks                                                 |
| -------- | ------------------------------------------------------ |
| Backend  | install, Prisma generate, type check, build, run tests |
| Frontend | install, type check, lint, production build            |
| Docker   | builds both images with `docker compose build`         |

## Project structure

```
.
├── .github/
│   └── workflows/
│       └── ci.yml            CI pipeline (GitHub Actions)
├── backend/
│   ├── prisma/
│   │   ├── migrations/       database migrations
│   │   ├── schema.prisma     data model
│   │   └── seed.ts           seed data (admin, students, courses)
│   ├── src/
│   │   ├── config/           validated environment config
│   │   ├── docs/             OpenAPI specification (Swagger)
│   │   ├── lib/              Prisma client
│   │   ├── middleware/       auth, validation, errors, rate limits
│   │   ├── modules/
│   │   │   ├── auth/         login, refresh, logout, me
│   │   │   ├── admin/        admin-only route group
│   │   │   ├── students/     student CRUD and enrollment
│   │   │   ├── courses/      course CRUD
│   │   │   ├── dashboard/    statistics
│   │   │   └── student-portal/  own profile, courses, password
│   │   ├── tests/            automated API and token tests
│   │   ├── utils/            tokens, pagination, AppError
│   │   ├── app.ts            Express app
│   │   └── server.ts         server startup
│   ├── Dockerfile
│   ├── prisma.config.ts
│   └── vitest.config.mts
├── frontend/
│   ├── src/
│   │   ├── app/
│   │   │   ├── login/        login page
│   │   │   ├── admin/        dashboard, students, courses
│   │   │   └── student/      my courses, my profile
│   │   ├── components/       forms, modal, pagination, guards
│   │   ├── context/          auth context
│   │   ├── lib/              API client, helpers
│   │   └── types/            TypeScript types
│   └── Dockerfile
├── API.md                    API reference
├── docker-compose.yml        full stack: database, backend, frontend
└── .env.example              environment variables for Docker
├── API.md                    API reference
├── README.md                 setup steps, credentials, environment variables
├── docker-compose.yml        full stack: database, backend, frontend
└── .env.example              environment variables for Docker

## Security design

- Passwords are hashed with bcrypt (cost 12). Login gives the same error for a wrong email or password.
- **Access token:** 15 minutes, kept only in browser memory (never in localStorage).
- **Refresh token:** 7 days, in an `httpOnly` cookie, stored in the database as a SHA-256 hash, rotated on every refresh and revoked on logout. Reusing a revoked token revokes all of that user's tokens.
- Roles are enforced on the server with `authenticate` and `authorize(...)` middleware. Frontend guards are for user experience only.
- Student endpoints have no id in the URL, so data is always scoped to the logged-in user. The profile update schema is strict and rejects fields such as `role` and `isActive`.
- All input is validated with Zod. Query limits are capped. Helmet, CORS restrictions, a JSON body size limit and rate limiting (general plus failed-login limit) are enabled.
- No secrets are committed. Only `.env.example` files are in the repo.

## Git workflow

- `main`: stable code
- `develop`: integration branch
- `feature/*`: one branch per feature, merged into `develop` through pull requests with descriptive commit messages (`feat:`, `fix:`, `chore:`, `docs:`)

## Known limitations

- Phone and address cannot be cleared in the admin student form (empty optional fields are not sent).
- Rate limit counters are stored in memory, so they reset when the server restarts and are not shared between multiple instances.
```
