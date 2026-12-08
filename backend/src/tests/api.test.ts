import request from "supertest";
import { describe, expect, it } from "vitest";
import { app } from "../app";
import { signAccessToken } from "../utils/tokens";

const adminToken = signAccessToken({
  sub: "00000000-0000-0000-0000-000000000001",
  role: "ADMIN",
});
const studentToken = signAccessToken({
  sub: "00000000-0000-0000-0000-000000000002",
  role: "STUDENT",
});

describe("system", () => {
  it("GET /api/health returns ok", async () => {
    const res = await request(app).get("/api/health");
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: "ok" });
  });

  it("unknown routes return a JSON 404", async () => {
    const res = await request(app).get("/api/does-not-exist");
    expect(res.status).toBe(404);
    expect(res.body.status).toBe("error");
  });

  it("malformed JSON returns 400, not a crash", async () => {
    const res = await request(app)
      .post("/api/auth/login")
      .set("Content-Type", "application/json")
      .send("{bad json");
    expect(res.status).toBe(400);
    expect(res.body.message).toBe("Invalid JSON in request body");
  });
});

describe("input validation", () => {
  it("login with an invalid body returns 400 with field errors", async () => {
    const res = await request(app)
      .post("/api/auth/login")
      .send({ email: "not-an-email", password: "" });
    expect(res.status).toBe(400);
    expect(res.body.message).toBe("Validation failed");
    expect(Array.isArray(res.body.errors)).toBe(true);
  });
});

describe("authentication", () => {
  it("GET /api/auth/me without a token returns 401", async () => {
    const res = await request(app).get("/api/auth/me");
    expect(res.status).toBe(401);
  });

  it("a garbage token returns 401", async () => {
    const res = await request(app)
      .get("/api/admin/dashboard")
      .set("Authorization", "Bearer not.a.real.token");
    expect(res.status).toBe(401);
  });

  it("admin routes return 401 without a token", async () => {
    const res = await request(app).get("/api/admin/students");
    expect(res.status).toBe(401);
  });
});

describe("role-based access control", () => {
  it("a STUDENT token gets 403 on admin routes", async () => {
    const res = await request(app)
      .get("/api/admin/dashboard")
      .set("Authorization", `Bearer ${studentToken}`);
    expect(res.status).toBe(403);
  });

  it("an ADMIN token gets 403 on student routes", async () => {
    const res = await request(app)
      .get("/api/student/profile")
      .set("Authorization", `Bearer ${adminToken}`);
    expect(res.status).toBe(403);
  });

  it("student routes return 401 without a token", async () => {
    const res = await request(app).get("/api/student/courses");
    expect(res.status).toBe(401);
  });
});

describe("mass assignment protection", () => {
  it("a student cannot send role or isActive in a profile update", async () => {
    const res = await request(app)
      .patch("/api/student/profile")
      .set("Authorization", `Bearer ${studentToken}`)
      .send({ role: "ADMIN", isActive: true });
    expect(res.status).toBe(400);
  });
});