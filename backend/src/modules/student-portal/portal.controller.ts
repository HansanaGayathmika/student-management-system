import type { Request, Response } from "express";
import * as service from "./portal.service";

export async function getProfile(req: Request, res: Response) {
  res.json({ status: "success", data: await service.getProfile(req.user!.id) });
}

export async function updateProfile(req: Request, res: Response) {
  const data = await service.updateProfile(req.user!.id, req.body);
  res.json({ status: "success", data });
}

export async function getCourses(req: Request, res: Response) {
  res.json({ status: "success", data: await service.getMyCourses(req.user!.id) });
}

export async function changePassword(req: Request, res: Response) {
  await service.changePassword(
    req.user!.id,
    req.body.currentPassword,
    req.body.newPassword
  );
  res.json({ status: "success", message: "Password changed. Please log in again" });
}