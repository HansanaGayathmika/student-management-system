import { Router } from "express";
import { validateBody } from "../../middleware/validate";
import * as controller from "./students.controller";
import {
  createStudentSchema,
  updateStudentSchema,
  enrollSchema,
} from "./students.schema";

export const studentsRouter = Router();

studentsRouter.get("/", controller.list);
studentsRouter.post("/", validateBody(createStudentSchema), controller.create);
studentsRouter.get("/:id", controller.get);
studentsRouter.patch("/:id", validateBody(updateStudentSchema), controller.update);
studentsRouter.delete("/:id", controller.remove);

studentsRouter.post("/:id/enrollments", validateBody(enrollSchema), controller.enroll);
studentsRouter.delete("/:id/enrollments/:courseId", controller.unenroll);