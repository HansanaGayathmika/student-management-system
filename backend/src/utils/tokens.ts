import crypto from "crypto";
import jwt, { type SignOptions } from "jsonwebtoken";
import type { Role } from "@prisma/client";
import { env } from "../config/env";

export type AccessPayload = { sub: string; role: Role };

export function signAccessToken(payload: AccessPayload): string {
  return jwt.sign(payload, env.JWT_ACCESS_SECRET, {
    algorithm: "HS256",
    expiresIn: env.JWT_ACCESS_EXPIRES_IN as SignOptions["expiresIn"],
  });
}

export function verifyAccessToken(token: string): AccessPayload {
  return jwt.verify(token, env.JWT_ACCESS_SECRET, {
    algorithms: ["HS256"],
  }) as unknown as AccessPayload;
}

export function signRefreshToken(userId: string) {
  const expiresAt = new Date(
    Date.now() + env.JWT_REFRESH_EXPIRES_DAYS * 24 * 60 * 60 * 1000
  );
  const token = jwt.sign({ sub: userId }, env.JWT_REFRESH_SECRET, {
    algorithm: "HS256",
    expiresIn: `${env.JWT_REFRESH_EXPIRES_DAYS}d`,
    jwtid: crypto.randomUUID(), // makes every refresh token unique
  });
  return { token, expiresAt };
}

export function verifyRefreshToken(token: string): { sub: string } {
  return jwt.verify(token, env.JWT_REFRESH_SECRET, {
    algorithms: ["HS256"],
  }) as unknown as { sub: string };
}

// We never store raw refresh tokens, only this hash
export function hashToken(token: string): string {
  return crypto.createHash("sha256").update(token).digest("hex");
}