import { prisma } from "../../lib/prisma";

export async function getStats() {
  const [
    totalStudents,
    activeStudents,
    totalCourses,
    totalEnrollments,
    recentStudents,
    popularCourses,
  ] = await Promise.all([
    prisma.student.count(),
    prisma.student.count({ where: { user: { isActive: true } } }),
    prisma.course.count(),
    prisma.enrollment.count(),
    prisma.student.findMany({
      orderBy: { createdAt: "desc" },
      take: 5,
      select: {
        id: true,
        firstName: true,
        lastName: true,
        createdAt: true,
        user: { select: { email: true } },
      },
    }),
    prisma.course.findMany({
      orderBy: { enrollments: { _count: "desc" } },
      take: 5,
      select: {
        id: true,
        code: true,
        title: true,
        _count: { select: { enrollments: true } },
      },
    }),
  ]);

  return {
    totalStudents,
    activeStudents,
    inactiveStudents: totalStudents - activeStudents,
    totalCourses,
    totalEnrollments,
    recentStudents,
    popularCourses,
  };
}