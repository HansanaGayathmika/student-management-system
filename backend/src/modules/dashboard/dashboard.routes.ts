import { Router } from "express";
import * as service from "./dashboard.service";

export const dashboardRouter = Router();

dashboardRouter.get("/", async (_req, res) => {
  res.json({ status: "success", data: await service.getStats() });
});