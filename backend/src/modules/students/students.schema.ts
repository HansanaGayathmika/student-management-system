import { z } from "zod";
import { paginationSchema } from "../../utils/pagination";

const password = z
  .string()
  .min(8, "Password must be at least 8 characters")
  .regex(/[A-Z]/, "Password needs an uppercase letter")
  .regex(/[0-9]/, "Password needs a number");

export const createStudentSchema = z.object({
  email: z.string().trim().toLowerCase().email(),
  password,
  firstName: z.string().trim().min(1).max(50),
  lastName: z.string().trim().min(1).max(50),
  phone: z.string().trim().max(20).optional(),
  address: z.string().trim().max(200).optional(),
  dateOfBirth: z.coerce.date().optional(),
});

export const updateStudentSchema = z.object({
  email: z.string().trim().toLowerCase().email().optional(),
  password: password.optional(),
  firstName: z.string().trim().min(1).max(50).optional(),
  lastName: z.string().trim().min(1).max(50).optional(),
  phone: z.string().trim().max(20).optional(),
  address: z.string().trim().max(200).optional(),
  dateOfBirth: z.coerce.date().optional(),
  isActive: z.boolean().optional(),
});

export const listStudentsQuery = paginationSchema.extend({
  search: z.string().trim().optional(),
  isActive: z
    .enum(["true", "false"])
    .optional()
    .transform((v) => (v === undefined ? undefined : v === "true")),
  courseId: z.string().uuid().optional(),
  sortBy: z.enum(["createdAt", "firstName", "lastName"]).default("createdAt"),
  order: z.enum(["asc", "desc"]).default("desc"),
});

export type ListStudentsQuery = z.infer<typeof listStudentsQuery>;

export const enrollSchema = z.object({ courseId: z.string().uuid("Invalid course id") });