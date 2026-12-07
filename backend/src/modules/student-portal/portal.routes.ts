import { Router } from "express";
import { authenticate, authorize } from "../../middleware/auth";
import { validateBody } from "../../middleware/validate";
import * as controller from "./portal.controller";
import { changePasswordSchema, updateProfileSchema } from "./portal.schema";

export const portalRouter = Router();

// Student-only: valid token AND the STUDENT role
portalRouter.use(authenticate, authorize("STUDENT"));

portalRouter.get("/profile", controller.getProfile);
portalRouter.patch("/profile", validateBody(updateProfileSchema), controller.updateProfile);
portalRouter.get("/courses", controller.getCourses);
portalRouter.post("/change-password", validateBody(changePasswordSchema), controller.changePassword);