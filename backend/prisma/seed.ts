import "dotenv/config";
import bcrypt from "bcrypt";
import { PrismaClient, Role } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const adminEmail = process.env.SEED_ADMIN_EMAIL ?? "admin@ymba.test";
  const adminPassword = process.env.SEED_ADMIN_PASSWORD ?? "Admin@12345";

  // Admin account
  await prisma.user.upsert({
    where: { email: adminEmail },
    update: {},
    create: {
      email: adminEmail,
      passwordHash: await bcrypt.hash(adminPassword, 12),
      role: Role.ADMIN,
    },
  });

  // Courses
  const courseData = [
    { code: "CS101", title: "Introduction to Programming", credits: 4 },
    { code: "CS201", title: "Data Structures", credits: 4 },
    { code: "MA101", title: "Calculus I", credits: 3 },
    { code: "BU101", title: "Business Fundamentals", credits: 3 },
  ];
  const courses = [];
  for (const c of courseData) {
    courses.push(
      await prisma.course.upsert({
        where: { code: c.code },
        update: {},
        create: c,
      })
    );
  }

  // Students
  const studentData = [
    { email: "student1@ymba.test", firstName: "Nimal", lastName: "Perera" },
    { email: "student2@ymba.test", firstName: "Kavindi", lastName: "Silva" },
    { email: "student3@ymba.test", firstName: "Ravi", lastName: "Fernando" },
  ];
  const studentPassword = await bcrypt.hash("Student@12345", 12);
  const students = [];
  for (const s of studentData) {
    const user = await prisma.user.upsert({
      where: { email: s.email },
      update: {},
      create: {
        email: s.email,
        passwordHash: studentPassword,
        role: Role.STUDENT,
        student: { create: { firstName: s.firstName, lastName: s.lastName } },
      },
      include: { student: true },
    });
    students.push(user.student!);
  }

  // Enrollments
  const pairs = [
    [0, 0], [0, 2],
    [1, 0], [1, 1],
    [2, 3],
  ] as const;
  for (const [si, ci] of pairs) {
    await prisma.enrollment.upsert({
      where: {
        studentId_courseId: { studentId: students[si]!.id, courseId: courses[ci]!.id },
      },
      update: {},
      create: { studentId: students[si]!.id, courseId: courses[ci]!.id },
    });
  }

  console.log("Seed complete.");
  console.log(`Admin login: ${adminEmail} / ${adminPassword}`);
  console.log("Student login: student1@ymba.test / Student@12345");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());