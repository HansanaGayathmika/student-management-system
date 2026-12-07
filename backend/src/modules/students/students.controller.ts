import type { Request, Response } from "express";
import { idParamSchema } from "../../utils/pagination";
import { listStudentsQuery } from "./students.schema";
import * as service from "./students.service";

export async function list(req: Request, res: Response) {
  const query = listStudentsQuery.parse(req.query);
  const { items, meta } = await service.listStudents(query);
  res.json({ status: "success", data: items, meta });
}

export async function get(req: Request, res: Response) {
  const { id } = idParamSchema.parse(req.params);
  res.json({ status: "success", data: await service.getStudent(id) });
}

export async function create(req: Request, res: Response) {
  const student = await service.createStudent(req.body);
  res.status(201).json({ status: "success", data: student });
}

export async function update(req: Request, res: Response) {
  const { id } = idParamSchema.parse(req.params);
  res.json({ status: "success", data: await service.updateStudent(id, req.body) });
}

export async function remove(req: Request, res: Response) {
  const { id } = idParamSchema.parse(req.params);
  await service.deleteStudent(id);
  res.status(204).send();
}

export async function enroll(req: Request, res: Response) {
  const { id } = idParamSchema.parse(req.params);
  const enrollment = await service.enrollStudent(id, req.body.courseId);
  res.status(201).json({ status: "success", data: enrollment });
}

export async function unenroll(req: Request, res: Response) {
  const { id, courseId } = req.params as { id: string; courseId: string };
  idParamSchema.parse({ id });
  idParamSchema.parse({ id: courseId });
  await service.unenrollStudent(id, courseId);
  res.status(204).send();
}