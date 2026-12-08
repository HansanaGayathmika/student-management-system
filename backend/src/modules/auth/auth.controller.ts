import type { Request, Response } from "express";
import { env } from "../../config/env";
import { AppError } from "../../utils/AppError";
import * as authService from "./auth.service";

const COOKIE_NAME = "refreshToken";

const cookieOptions = {
  httpOnly: true,
  secure: env.COOKIE_SECURE ? env.COOKIE_SECURE === "true" : env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path: "/api/auth", // cookie is only sent to auth endpoints
};

function setRefreshCookie(res: Response, token: string, expiresAt: Date) {
  res.cookie(COOKIE_NAME, token, { ...cookieOptions, expires: expiresAt });
}

export async function login(req: Request, res: Response) {
  const { email, password } = req.body;
  const result = await authService.login(email, password);
  setRefreshCookie(res, result.refreshToken, result.refreshExpiresAt);
  res.json({
    status: "success",
    data: { accessToken: result.accessToken, user: result.user },
  });
}

export async function refresh(req: Request, res: Response) {
  const oldToken = req.cookies?.[COOKIE_NAME];
  if (!oldToken) throw new AppError(401, "No refresh token");
  const result = await authService.refresh(oldToken);
  setRefreshCookie(res, result.refreshToken, result.refreshExpiresAt);
  res.json({
    status: "success",
    data: { accessToken: result.accessToken, user: result.user },
  });
}

export async function logout(req: Request, res: Response) {
  await authService.logout(req.cookies?.[COOKIE_NAME]);
  res.clearCookie(COOKIE_NAME, cookieOptions);
  res.json({ status: "success", message: "Logged out" });
}

export async function me(req: Request, res: Response) {
  const user = await authService.getMe(req.user!.id);
  res.json({ status: "success", data: user });
}