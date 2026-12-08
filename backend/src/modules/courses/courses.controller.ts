import type { Request, Response } from "express";
import { idParamSchema } from "../../utils/pagination";
import { listCoursesQuery } from "./courses.schema";
import * as service from "./courses.service";

export async function list(req: Request, res: Response) {
  const query = listCoursesQuery.parse(req.query);
  const { items, meta } = await service.listCourses(query);
  res.json({ status: "success", data: items, meta });
}

export async function get(req: Request, res: Response) {
  const { id } = idParamSchema.parse(req.params);
  res.json({ status: "success", data: await service.getCourse(id) });
}

export async function create(req: Request, res: Response) {
  res.status(201).json({ status: "success", data: await service.createCourse(req.body) });
}

export async function update(req: Request, res: Response) {
  const { id } = idParamSchema.parse(req.params);
  res.json({ status: "success", data: await service.updateCourse(id, req.body) });
}

export async function remove(req: Request, res: Response) {
  const { id } = idParamSchema.parse(req.params);
  await service.deleteCourse(id);
  res.status(204).send();
}