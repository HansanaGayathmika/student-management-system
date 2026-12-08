import type { Prisma } from "@prisma/client";
import { prisma } from "../../lib/prisma";
import { AppError } from "../../utils/AppError";
import { paginationMeta } from "../../utils/pagination";
import type { ListCoursesQuery } from "./courses.schema";

const courseSelect = {
  id: true,
  code: true,
  title: true,
  description: true,
  credits: true,
  createdAt: true,
  _count: { select: { enrollments: true } },
} satisfies Prisma.CourseSelect;

export async function listCourses(q: ListCoursesQuery) {
  const where: Prisma.CourseWhereInput = {
    ...(q.search
      ? {
          OR: [
            { code: { contains: q.search, mode: "insensitive" } },
            { title: { contains: q.search, mode: "insensitive" } },
          ],
        }
      : {}),
    ...(q.credits !== undefined ? { credits: q.credits } : {}),
  };

  const [items, total] = await prisma.$transaction([
    prisma.course.findMany({
      where,
      select: courseSelect,
      orderBy: { [q.sortBy]: q.order },
      skip: (q.page - 1) * q.limit,
      take: q.limit,
    }),
    prisma.course.count({ where }),
  ]);

  return { items, meta: paginationMeta(total, q.page, q.limit) };
}

export async function getCourse(id: string) {
  const course = await prisma.course.findUnique({
    where: { id },
    select: {
      ...courseSelect,
      enrollments: {
        select: {
          enrolledAt: true,
          student: { select: { id: true, firstName: true, lastName: true } },
        },
      },
    },
  });
  if (!course) throw new AppError(404, "Course not found");
  return course;
}

export async function createCourse(data: {
  code: string;
  title: string;
  description?: string | undefined;
  credits: number;
}) {
  const existing = await prisma.course.findUnique({ where: { code: data.code } });
  if (existing) throw new AppError(409, "A course with this code already exists");
  return prisma.course.create({ data, select: courseSelect });
}

export async function updateCourse(
  id: string,
  data: {
    code?: string | undefined;
    title?: string | undefined;
    description?: string | undefined;
    credits?: number | undefined;
  }
) {
  const course = await prisma.course.findUnique({ where: { id } });
  if (!course) throw new AppError(404, "Course not found");

  if (data.code) {
    const taken = await prisma.course.findFirst({
      where: { code: data.code, NOT: { id } },
    });
    if (taken) throw new AppError(409, "A course with this code already exists");
  }
  return prisma.course.update({ where: { id }, data, select: courseSelect });
}

export async function deleteCourse(id: string) {
  const course = await prisma.course.findUnique({ where: { id } });
  if (!course) throw new AppError(404, "Course not found");
  await prisma.course.delete({ where: { id } }); // enrollments cascade
}