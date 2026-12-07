import bcrypt from "bcrypt";
import { prisma } from "../../lib/prisma";
import { AppError } from "../../utils/AppError";
import {
  hashToken,
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
} from "../../utils/tokens";

// Used to keep response time similar when the email doesn't exist
const DUMMY_HASH = bcrypt.hashSync("dummy-password-for-timing", 12);

async function issueTokens(user: { id: string; role: "ADMIN" | "STUDENT" }) {
  const accessToken = signAccessToken({ sub: user.id, role: user.role });
  const refresh = signRefreshToken(user.id);

  await prisma.refreshToken.create({
    data: {
      tokenHash: hashToken(refresh.token),
      userId: user.id,
      expiresAt: refresh.expiresAt,
    },
  });

  return { accessToken, refreshToken: refresh.token, refreshExpiresAt: refresh.expiresAt };
}

export async function login(email: string, password: string) {
  const user = await prisma.user.findUnique({ where: { email } });

  const valid = await bcrypt.compare(password, user?.passwordHash ?? DUMMY_HASH);
  if (!user || !valid) throw new AppError(401, "Invalid email or password");
  if (!user.isActive) throw new AppError(403, "This account is disabled");

  const tokens = await issueTokens(user);
  return {
    ...tokens,
    user: { id: user.id, email: user.email, role: user.role },
  };
}

export async function refresh(oldToken: string) {
  let userId: string;
  try {
    userId = verifyRefreshToken(oldToken).sub;
  } catch {
    throw new AppError(401, "Invalid or expired refresh token");
  }

  const stored = await prisma.refreshToken.findUnique({
    where: { tokenHash: hashToken(oldToken) },
    include: { user: true },
  });

  if (!stored) throw new AppError(401, "Invalid refresh token");

  // A revoked token being used again means it may have been stolen
  if (stored.revokedAt) {
    await prisma.refreshToken.updateMany({
      where: { userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
    throw new AppError(401, "Refresh token reuse detected. Please log in again");
  }

  if (stored.expiresAt < new Date()) throw new AppError(401, "Refresh token expired");
  if (!stored.user.isActive) throw new AppError(403, "This account is disabled");

  // Rotate: revoke the old token, issue a new pair
  await prisma.refreshToken.update({
    where: { id: stored.id },
    data: { revokedAt: new Date() },
  });

  const tokens = await issueTokens(stored.user);
  return {
    ...tokens,
    user: { id: stored.user.id, email: stored.user.email, role: stored.user.role },
  };
}

export async function logout(token: string | undefined) {
  if (!token) return;
  await prisma.refreshToken.updateMany({
    where: { tokenHash: hashToken(token), revokedAt: null },
    data: { revokedAt: new Date() },
  });
}

export async function getMe(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      email: true,
      role: true,
      student: { select: { id: true, firstName: true, lastName: true } },
    },
  });
  if (!user) throw new AppError(404, "User not found");
  return user;
}