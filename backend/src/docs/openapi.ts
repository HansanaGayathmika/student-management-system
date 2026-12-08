const ref = (name: string) => ({ $ref: `#/components/schemas/${name}` });
const json = (schema: object) => ({ "application/json": { schema } });
const body = (schema: object) => ({ required: true, content: json(schema) });

const wrap = (data: object) => ({
  type: "object",
  properties: { status: { type: "string", example: "success" }, data },
});
const wrapList = (item: object) => ({
  type: "object",
  properties: {
    status: { type: "string", example: "success" },
    data: { type: "array", items: item },
    meta: ref("Meta"),
  },
});

const errorText: Record<number, string> = {
  400: "Validation failed or bad request",
  401: "Not authenticated",
  403: "Not allowed for this role",
  404: "Not found",
  409: "Conflict (duplicate value)",
  429: "Too many requests",
};
const errors = (...codes: number[]) =>
  Object.fromEntries(
    codes.map((c) => [String(c), { description: errorText[c], content: json(ref("Error")) }])
  );

const ok = (description: string, schema?: object) => ({
  description,
  ...(schema ? { content: json(schema) } : {}),
});

const bearer = [{ bearerAuth: [] }];
const idParam = {
  name: "id",
  in: "path",
  required: true,
  schema: { type: "string", format: "uuid" },
};
const courseIdParam = { ...idParam, name: "courseId" };
const pageParams = [
  { name: "page", in: "query", schema: { type: "integer", minimum: 1, default: 1 } },
  { name: "limit", in: "query", schema: { type: "integer", minimum: 1, maximum: 100, default: 10 } },
];
const orderParam = {
  name: "order",
  in: "query",
  schema: { type: "string", enum: ["asc", "desc"], default: "desc" },
};
const queryParam = (name: string, description: string, schema: object = { type: "string" }) => ({
  name,
  in: "query",
  description,
  schema,
});

export const openApiSpec = {
  openapi: "3.0.3",
  info: {
    title: "Student Management System API",
    version: "1.0.0",
    description:
      "REST API with JWT authentication (access + refresh tokens) and role-based access (ADMIN, STUDENT).\n\n" +
      "To try protected endpoints: call **POST /auth/login**, copy the `accessToken`, click **Authorize** and paste it.\n\n" +
      "Test accounts: `admin@ymba.test` / `Admin@12345` and `student1@ymba.test` / `Student@12345`.",
  },
  servers: [{ url: "/api" }],
  tags: [
    { name: "System" },
    { name: "Auth" },
    { name: "Admin - Dashboard" },
    { name: "Admin - Students" },
    { name: "Admin - Courses" },
    { name: "Student portal" },
  ],
  paths: {
    "/health": {
      get: {
        tags: ["System"],
        summary: "Health check",
        responses: {
          "200": ok("API is running", {
            type: "object",
            properties: { status: { type: "string", example: "ok" } },
          }),
        },
      },
    },

    // ---------- Auth ----------
    "/auth/login": {
      post: {
        tags: ["Auth"],
        summary: "Log in",
        description:
          "Returns an access token in the body and sets the refresh token as an httpOnly cookie. Failed attempts are rate limited (10 per 15 minutes).",
        requestBody: body(ref("LoginBody")),
        responses: {
          "200": ok("Logged in", wrap(ref("AuthResult"))),
          ...errors(400, 401, 403, 429),
        },
      },
    },
    "/auth/refresh": {
      post: {
        tags: ["Auth"],
        summary: "Get a new access token",
        description:
          "Uses the httpOnly `refreshToken` cookie. The refresh token is rotated: the old one is revoked. Reusing a revoked token revokes all of the user's tokens.",
        security: [{ cookieAuth: [] }],
        responses: {
          "200": ok("New token pair issued", wrap(ref("AuthResult"))),
          ...errors(401, 403),
        },
      },
    },
    "/auth/logout": {
      post: {
        tags: ["Auth"],
        summary: "Log out",
        description: "Revokes the refresh token and clears the cookie.",
        responses: {
          "200": ok("Logged out", {
            type: "object",
            properties: {
              status: { type: "string", example: "success" },
              message: { type: "string", example: "Logged out" },
            },
          }),
        },
      },
    },
    "/auth/me": {
      get: {
        tags: ["Auth"],
        summary: "Current user",
        security: bearer,
        responses: { "200": ok("Current user", wrap(ref("Me"))), ...errors(401, 404) },
      },
    },

    // ---------- Admin: dashboard ----------
    "/admin/dashboard": {
      get: {
        tags: ["Admin - Dashboard"],
        summary: "Dashboard statistics",
        security: bearer,
        responses: { "200": ok("Statistics", wrap(ref("DashboardStats"))), ...errors(401, 403) },
      },
    },

    // ---------- Admin: students ----------
    "/admin/students": {
      get: {
        tags: ["Admin - Students"],
        summary: "List students",
        description: "Search, filter, sort and paginate.",
        security: bearer,
        parameters: [
          ...pageParams,
          queryParam("search", "Matches first name, last name or email (case-insensitive)"),
          queryParam("isActive", "Filter by account status", { type: "string", enum: ["true", "false"] }),
          queryParam("courseId", "Only students enrolled in this course", {
            type: "string",
            format: "uuid",
          }),
          queryParam("sortBy", "Sort field", {
            type: "string",
            enum: ["createdAt", "firstName", "lastName"],
            default: "createdAt",
          }),
          orderParam,
        ],
        responses: { "200": ok("Paginated students", wrapList(ref("Student"))), ...errors(400, 401, 403) },
      },
      post: {
        tags: ["Admin - Students"],
        summary: "Create a student (user + profile)",
        security: bearer,
        requestBody: body(ref("CreateStudentBody")),
        responses: { "201": ok("Created", wrap(ref("Student"))), ...errors(400, 401, 403, 409) },
      },
    },
    "/admin/students/{id}": {
      get: {
        tags: ["Admin - Students"],
        summary: "Get a student with enrollments",
        security: bearer,
        parameters: [idParam],
        responses: { "200": ok("Student", wrap(ref("StudentDetail"))), ...errors(400, 401, 403, 404) },
      },
      patch: {
        tags: ["Admin - Students"],
        summary: "Update a student",
        description:
          "Setting `isActive` to false or changing the password revokes the student's refresh tokens.",
        security: bearer,
        parameters: [idParam],
        requestBody: body(ref("UpdateStudentBody")),
        responses: { "200": ok("Updated", wrap(ref("Student"))), ...errors(400, 401, 403, 404, 409) },
      },
      delete: {
        tags: ["Admin - Students"],
        summary: "Delete a student",
        description: "Also deletes the user account, enrollments and tokens.",
        security: bearer,
        parameters: [idParam],
        responses: { "204": ok("Deleted"), ...errors(400, 401, 403, 404) },
      },
    },
    "/admin/students/{id}/enrollments": {
      post: {
        tags: ["Admin - Students"],
        summary: "Enroll a student in a course",
        security: bearer,
        parameters: [idParam],
        requestBody: body(ref("EnrollBody")),
        responses: { "201": ok("Enrolled", wrap(ref("Enrollment"))), ...errors(400, 401, 403, 404, 409) },
      },
    },
    "/admin/students/{id}/enrollments/{courseId}": {
      delete: {
        tags: ["Admin - Students"],
        summary: "Remove a student from a course",
        security: bearer,
        parameters: [idParam, courseIdParam],
        responses: { "204": ok("Removed"), ...errors(400, 401, 403, 404) },
      },
    },

    // ---------- Admin: courses ----------
    "/admin/courses": {
      get: {
        tags: ["Admin - Courses"],
        summary: "List courses",
        description: "Search, filter, sort and paginate.",
        security: bearer,
        parameters: [
          ...pageParams,
          queryParam("search", "Matches code or title (case-insensitive)"),
          queryParam("credits", "Exact number of credits", { type: "integer" }),
          queryParam("sortBy", "Sort field", {
            type: "string",
            enum: ["createdAt", "code", "title", "credits"],
            default: "createdAt",
          }),
          orderParam,
        ],
        responses: { "200": ok("Paginated courses", wrapList(ref("Course"))), ...errors(400, 401, 403) },
      },
      post: {
        tags: ["Admin - Courses"],
        summary: "Create a course",
        security: bearer,
        requestBody: body(ref("CourseBody")),
        responses: { "201": ok("Created", wrap(ref("Course"))), ...errors(400, 401, 403, 409) },
      },
    },
    "/admin/courses/{id}": {
      get: {
        tags: ["Admin - Courses"],
        summary: "Get a course with its students",
        security: bearer,
        parameters: [idParam],
        responses: { "200": ok("Course", wrap(ref("Course"))), ...errors(400, 401, 403, 404) },
      },
      patch: {
        tags: ["Admin - Courses"],
        summary: "Update a course",
        security: bearer,
        parameters: [idParam],
        requestBody: body(ref("CourseBody")),
        responses: { "200": ok("Updated", wrap(ref("Course"))), ...errors(400, 401, 403, 404, 409) },
      },
      delete: {
        tags: ["Admin - Courses"],
        summary: "Delete a course",
        description: "Also removes its enrollments.",
        security: bearer,
        parameters: [idParam],
        responses: { "204": ok("Deleted"), ...errors(400, 401, 403, 404) },
      },
    },

    // ---------- Student portal ----------
    "/student/profile": {
      get: {
        tags: ["Student portal"],
        summary: "View my profile",
        security: bearer,
        responses: { "200": ok("Profile", wrap(ref("Student"))), ...errors(401, 403, 404) },
      },
      patch: {
        tags: ["Student portal"],
        summary: "Update my profile",
        description: "Unknown fields such as `role`, `isActive` or `email` are rejected with 400.",
        security: bearer,
        requestBody: body(ref("UpdateProfileBody")),
        responses: { "200": ok("Updated", wrap(ref("Student"))), ...errors(400, 401, 403, 404) },
      },
    },
    "/student/courses": {
      get: {
        tags: ["Student portal"],
        summary: "My enrolled courses",
        security: bearer,
        responses: {
          "200": ok("Courses", {
            type: "object",
            properties: {
              status: { type: "string", example: "success" },
              data: { type: "array", items: ref("Course") },
            },
          }),
          ...errors(401, 403, 404),
        },
      },
    },
    "/student/change-password": {
      post: {
        tags: ["Student portal"],
        summary: "Change my password",
        description: "All of the student's refresh tokens are revoked afterwards.",
        security: bearer,
        requestBody: body(ref("ChangePasswordBody")),
        responses: {
          "200": ok("Password changed"),
          ...errors(400, 401, 403, 404),
        },
      },
    },
  },

  components: {
    securitySchemes: {
      bearerAuth: { type: "http", scheme: "bearer", bearerFormat: "JWT" },
      cookieAuth: { type: "apiKey", in: "cookie", name: "refreshToken" },
    },
    schemas: {
      Error: {
        type: "object",
        properties: {
          status: { type: "string", example: "error" },
          message: { type: "string", example: "Validation failed" },
          errors: {
            type: "array",
            items: {
              type: "object",
              properties: { field: { type: "string" }, message: { type: "string" } },
            },
          },
        },
      },
      Meta: {
        type: "object",
        properties: {
          total: { type: "integer" },
          page: { type: "integer" },
          limit: { type: "integer" },
          totalPages: { type: "integer" },
        },
      },
      LoginBody: {
        type: "object",
        required: ["email", "password"],
        properties: {
          email: { type: "string", format: "email", example: "admin@ymba.test" },
          password: { type: "string", example: "Admin@12345" },
        },
      },
      AuthResult: {
        type: "object",
        properties: {
          accessToken: { type: "string" },
          user: {
            type: "object",
            properties: {
              id: { type: "string", format: "uuid" },
              email: { type: "string" },
              role: { type: "string", enum: ["ADMIN", "STUDENT"] },
            },
          },
        },
      },
      Me: {
        type: "object",
        properties: {
          id: { type: "string", format: "uuid" },
          email: { type: "string" },
          role: { type: "string", enum: ["ADMIN", "STUDENT"] },
          student: {
            nullable: true,
            type: "object",
            properties: {
              id: { type: "string" },
              firstName: { type: "string" },
              lastName: { type: "string" },
            },
          },
        },
      },
      Student: {
        type: "object",
        properties: {
          id: { type: "string", format: "uuid" },
          firstName: { type: "string" },
          lastName: { type: "string" },
          phone: { type: "string", nullable: true },
          address: { type: "string", nullable: true },
          dateOfBirth: { type: "string", format: "date-time", nullable: true },
          createdAt: { type: "string", format: "date-time" },
          user: {
            type: "object",
            properties: {
              id: { type: "string" },
              email: { type: "string" },
              isActive: { type: "boolean" },
            },
          },
          _count: { type: "object", properties: { enrollments: { type: "integer" } } },
        },
      },
      StudentDetail: {
        allOf: [
          ref("Student"),
          {
            type: "object",
            properties: {
              enrollments: {
                type: "array",
                items: {
                  type: "object",
                  properties: {
                    enrolledAt: { type: "string", format: "date-time" },
                    course: ref("Course"),
                  },
                },
              },
            },
          },
        ],
      },
      CreateStudentBody: {
        type: "object",
        required: ["email", "password", "firstName", "lastName"],
        properties: {
          email: { type: "string", format: "email", example: "new@ymba.test" },
          password: {
            type: "string",
            description: "Min 8 characters, one uppercase letter, one number",
            example: "Student@123",
          },
          firstName: { type: "string", example: "Test" },
          lastName: { type: "string", example: "User" },
          phone: { type: "string" },
          address: { type: "string" },
          dateOfBirth: { type: "string", format: "date" },
        },
      },
      UpdateStudentBody: {
        type: "object",
        description: "All fields optional",
        properties: {
          email: { type: "string", format: "email" },
          password: { type: "string" },
          firstName: { type: "string" },
          lastName: { type: "string" },
          phone: { type: "string" },
          address: { type: "string" },
          dateOfBirth: { type: "string", format: "date" },
          isActive: { type: "boolean" },
        },
      },
      EnrollBody: {
        type: "object",
        required: ["courseId"],
        properties: { courseId: { type: "string", format: "uuid" } },
      },
      Enrollment: {
        type: "object",
        properties: {
          id: { type: "string", format: "uuid" },
          enrolledAt: { type: "string", format: "date-time" },
          course: ref("Course"),
        },
      },
      Course: {
        type: "object",
        properties: {
          id: { type: "string", format: "uuid" },
          code: { type: "string", example: "CS101" },
          title: { type: "string" },
          description: { type: "string", nullable: true },
          credits: { type: "integer", example: 3 },
          createdAt: { type: "string", format: "date-time" },
          _count: { type: "object", properties: { enrollments: { type: "integer" } } },
        },
      },
      CourseBody: {
        type: "object",
        description: "Required on create; all fields optional on update",
        required: ["code", "title"],
        properties: {
          code: { type: "string", example: "CS301" },
          title: { type: "string", example: "Algorithms" },
          description: { type: "string" },
          credits: { type: "integer", minimum: 1, maximum: 10, default: 3 },
        },
      },
      UpdateProfileBody: {
        type: "object",
        description: "At least one field is required",
        additionalProperties: false,
        properties: {
          firstName: { type: "string" },
          lastName: { type: "string" },
          phone: { type: "string" },
          address: { type: "string" },
          dateOfBirth: { type: "string", format: "date" },
        },
      },
      ChangePasswordBody: {
        type: "object",
        required: ["currentPassword", "newPassword"],
        properties: {
          currentPassword: { type: "string" },
          newPassword: { type: "string", description: "Min 8 characters, one uppercase letter, one number" },
        },
      },
      DashboardStats: {
        type: "object",
        properties: {
          totalStudents: { type: "integer" },
          activeStudents: { type: "integer" },
          inactiveStudents: { type: "integer" },
          totalCourses: { type: "integer" },
          totalEnrollments: { type: "integer" },
          recentStudents: { type: "array", items: { type: "object" } },
          popularCourses: { type: "array", items: { type: "object" } },
        },
      },
    },
  },
};