import { z } from "zod";
import { paginationSchema } from "../../utils/pagination";

export const createCourseSchema = z.object({
  code: z.string().trim().toUpperCase().min(2).max(20),
  title: z.string().trim().min(1).max(100),
  description: z.string().trim().max(1000).optional(),
  credits: z.number().int().min(1).max(10).default(3),
});

export const updateCourseSchema = createCourseSchema.partial();

export const listCoursesQuery = paginationSchema.extend({
  search: z.string().trim().optional(),
  credits: z.coerce.number().int().optional(),
  sortBy: z.enum(["createdAt", "code", "title", "credits"]).default("createdAt"),
  order: z.enum(["asc", "desc"]).default("desc"),
});

export type ListCoursesQuery = z.infer<typeof listCoursesQuery>;