import bcrypt from "bcrypt";
import type { Prisma } from "@prisma/client";
import { prisma } from "../../lib/prisma";
import { AppError } from "../../utils/AppError";
import { paginationMeta } from "../../utils/pagination";
import type { ListStudentsQuery } from "./students.schema";

const studentSelect = {
  id: true,
  firstName: true,
  lastName: true,
  phone: true,
  address: true,
  dateOfBirth: true,
  createdAt: true,
  user: { select: { id: true, email: true, isActive: true } },
  _count: { select: { enrollments: true } },
} satisfies Prisma.StudentSelect;

export async function listStudents(q: ListStudentsQuery) {
  const where: Prisma.StudentWhereInput = {
    ...(q.search
      ? {
          OR: [
            { firstName: { contains: q.search, mode: "insensitive" } },
            { lastName: { contains: q.search, mode: "insensitive" } },
            { user: { email: { contains: q.search, mode: "insensitive" } } },
          ],
        }
      : {}),
    ...(q.isActive !== undefined ? { user: { isActive: q.isActive } } : {}),
    ...(q.courseId ? { enrollments: { some: { courseId: q.courseId } } } : {}),
  };

  const [items, total] = await prisma.$transaction([
    prisma.student.findMany({
      where,
      select: studentSelect,
      orderBy: { [q.sortBy]: q.order },
      skip: (q.page - 1) * q.limit,
      take: q.limit,
    }),
    prisma.student.count({ where }),
  ]);

  return { items, meta: paginationMeta(total, q.page, q.limit) };
}

export async function getStudent(id: string) {
  const student = await prisma.student.findUnique({
    where: { id },
    select: {
      ...studentSelect,
      enrollments: {
        select: {
          enrolledAt: true,
          course: { select: { id: true, code: true, title: true, credits: true } },
        },
      },
    },
  });
  if (!student) throw new AppError(404, "Student not found");
  return student;
}

export async function createStudent(data: {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  phone?: string | undefined;
  address?: string | undefined;
  dateOfBirth?: Date | undefined;
}) {
  const existing = await prisma.user.findUnique({ where: { email: data.email } });
  if (existing) throw new AppError(409, "A user with this email already exists");

  const { email, password, ...profile } = data;
  const user = await prisma.user.create({
    data: {
      email,
      passwordHash: await bcrypt.hash(password, 12),
      role: "STUDENT",
      student: { create: profile },
    },
    include: { student: { select: studentSelect } },
  });
  return user.student!;
}

export async function updateStudent(
  id: string,
  data: {
    email?: string | undefined;
    password?: string | undefined;
    isActive?: boolean | undefined;
    firstName?: string | undefined;
    lastName?: string | undefined;
    phone?: string | undefined;
    address?: string | undefined;
    dateOfBirth?: Date | undefined;
  }
) {
  const student = await prisma.student.findUnique({ where: { id } });
  if (!student) throw new AppError(404, "Student not found");

  const { email, password, isActive, ...profile } = data;

  if (email) {
    const taken = await prisma.user.findFirst({
      where: { email, NOT: { id: student.userId } },
    });
    if (taken) throw new AppError(409, "A user with this email already exists");
  }

  const userUpdate: Prisma.UserUpdateInput = {};
  if (email) userUpdate.email = email;
  if (isActive !== undefined) userUpdate.isActive = isActive;
  if (password) userUpdate.passwordHash = await bcrypt.hash(password, 12);

  const updated = await prisma.student.update({
    where: { id },
    data: { ...profile, user: { update: userUpdate } },
    select: studentSelect,
  });

  // Disabled or password-reset accounts lose their sessions immediately
  if (isActive === false || password) {
    await prisma.refreshToken.updateMany({
      where: { userId: student.userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }
  return updated;
}

export async function deleteStudent(id: string) {
  const student = await prisma.student.findUnique({ where: { id } });
  if (!student) throw new AppError(404, "Student not found");
  // Deleting the User cascades to the Student, their enrollments and tokens
  await prisma.user.delete({ where: { id: student.userId } });
}

export async function enrollStudent(studentId: string, courseId: string) {
  const [student, course] = await Promise.all([
    prisma.student.findUnique({ where: { id: studentId } }),
    prisma.course.findUnique({ where: { id: courseId } }),
  ]);
  if (!student) throw new AppError(404, "Student not found");
  if (!course) throw new AppError(404, "Course not found");

  const existing = await prisma.enrollment.findUnique({
    where: { studentId_courseId: { studentId, courseId } },
  });
  if (existing) throw new AppError(409, "Student is already enrolled in this course");

  return prisma.enrollment.create({
    data: { studentId, courseId },
    select: {
      id: true,
      enrolledAt: true,
      course: { select: { id: true, code: true, title: true } },
    },
  });
}

export async function unenrollStudent(studentId: string, courseId: string) {
  const existing = await prisma.enrollment.findUnique({
    where: { studentId_courseId: { studentId, courseId } },
  });
  if (!existing) throw new AppError(404, "Enrollment not found");
  await prisma.enrollment.delete({ where: { id: existing.id } });
}