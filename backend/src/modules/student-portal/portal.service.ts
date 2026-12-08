import bcrypt from "bcrypt";
import type { Prisma } from "@prisma/client";
import { prisma } from "../../lib/prisma";
import { AppError } from "../../utils/AppError";

const profileSelect = {
  id: true,
  firstName: true,
  lastName: true,
  phone: true,
  address: true,
  dateOfBirth: true,
  createdAt: true,
  user: { select: { email: true } },
  _count: { select: { enrollments: true } },
} satisfies Prisma.StudentSelect;

export async function getProfile(userId: string) {
  const student = await prisma.student.findUnique({
    where: { userId },
    select: profileSelect,
  });
  if (!student) throw new AppError(404, "Student profile not found");
  return student;
}

export async function updateProfile(
  userId: string,
  data: {
    firstName?: string | undefined;
    lastName?: string | undefined;
    phone?: string | undefined;
    address?: string | undefined;
    dateOfBirth?: Date | undefined;
  }
) {
  const student = await prisma.student.findUnique({ where: { userId } });
  if (!student) throw new AppError(404, "Student profile not found");

  return prisma.student.update({
    where: { userId },
    data,
    select: profileSelect,
  });
}

export async function getMyCourses(userId: string) {
  const student = await prisma.student.findUnique({ where: { userId } });
  if (!student) throw new AppError(404, "Student profile not found");

  const enrollments = await prisma.enrollment.findMany({
    where: { studentId: student.id },
    orderBy: { enrolledAt: "desc" },
    select: {
      enrolledAt: true,
      course: {
        select: { id: true, code: true, title: true, description: true, credits: true },
      },
    },
  });

  return enrollments.map((e) => ({ ...e.course, enrolledAt: e.enrolledAt }));
}

export async function changePassword(
  userId: string,
  currentPassword: string,
  newPassword: string
) {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) throw new AppError(404, "User not found");

  const valid = await bcrypt.compare(currentPassword, user.passwordHash);
  if (!valid) throw new AppError(400, "Current password is incorrect");

  await prisma.user.update({
    where: { id: userId },
    data: { passwordHash: await bcrypt.hash(newPassword, 12) },
  });

  // Log out all other sessions after a password change
  await prisma.refreshToken.updateMany({
    where: { userId, revokedAt: null },
    data: { revokedAt: new Date() },
  });
}