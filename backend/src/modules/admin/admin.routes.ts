import { Router } from "express";
import { authenticate, authorize } from "../../middleware/auth";
import { coursesRouter } from "../courses/courses.routes";
import { dashboardRouter } from "../dashboard/dashboard.routes";
import { studentsRouter } from "../students/students.routes";

export const adminRouter = Router();

// Every route below requires a valid token AND the ADMIN role
adminRouter.use(authenticate, authorize("ADMIN"));

adminRouter.use("/dashboard", dashboardRouter);
adminRouter.use("/students", studentsRouter);
adminRouter.use("/courses", coursesRouter);