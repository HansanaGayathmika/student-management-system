import { describe, expect, it } from "vitest";
import {
  hashToken,
  signAccessToken,
  signRefreshToken,
  verifyAccessToken,
  verifyRefreshToken,
} from "../utils/tokens";

describe("token helpers", () => {
  it("access token round trip keeps the user id and role", () => {
    const token = signAccessToken({ sub: "user-1", role: "STUDENT" });
    const payload = verifyAccessToken(token);
    expect(payload.sub).toBe("user-1");
    expect(payload.role).toBe("STUDENT");
  });

  it("a tampered access token is rejected", () => {
    const token = signAccessToken({ sub: "user-1", role: "STUDENT" });
    expect(() => verifyAccessToken(token + "x")).toThrow();
  });

  it("an access token cannot be verified as a refresh token", () => {
    const token = signAccessToken({ sub: "user-1", role: "ADMIN" });
    expect(() => verifyRefreshToken(token)).toThrow();
  });

  it("refresh tokens are unique and expire in the future", () => {
    const a = signRefreshToken("user-1");
    const b = signRefreshToken("user-1");
    expect(a.token).not.toBe(b.token);
    expect(a.expiresAt.getTime()).toBeGreaterThan(Date.now());
    expect(verifyRefreshToken(a.token).sub).toBe("user-1");
  });

  it("hashToken is deterministic and is not the raw token", () => {
    const hash = hashToken("some-token");
    expect(hash).toBe(hashToken("some-token"));
    expect(hash).toMatch(/^[a-f0-9]{64}$/);
    expect(hash).not.toBe("some-token");
  });
});