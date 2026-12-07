import { Router } from "express";
import { validateBody } from "../../middleware/validate";
import * as controller from "./courses.controller";
import { createCourseSchema, updateCourseSchema } from "./courses.schema";

export const coursesRouter = Router();

coursesRouter.get("/", controller.list);
coursesRouter.post("/", validateBody(createCourseSchema), controller.create);
coursesRouter.get("/:id", controller.get);
coursesRouter.patch("/:id", validateBody(updateCourseSchema), controller.update);
coursesRouter.delete("/:id", controller.remove);