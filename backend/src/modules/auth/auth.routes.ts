import { Router } from "express";
import { authenticate } from "../../middleware/auth";
import { validateBody } from "../../middleware/validate";
import * as controller from "./auth.controller";
import { loginSchema } from "./auth.schema";
import { loginLimiter } from "../../middleware/rateLimit";

export const authRouter = Router();

authRouter.post("/login", validateBody(loginSchema), controller.login);
authRouter.post("/refresh", controller.refresh);
authRouter.post("/logout", controller.logout);
authRouter.get("/me", authenticate, controller.me);
authRouter.post("/login", loginLimiter, validateBody(loginSchema), controller.login);