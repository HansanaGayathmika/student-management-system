export type Meta = {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
};

export type Paginated<T> = {
  status: string;
  data: T[];
  meta: Meta;
};

export type Student = {
  id: string;
  firstName: string;
  lastName: string;
  phone: string | null;
  address: string | null;
  dateOfBirth: string | null;
  createdAt: string;
  user: { id: string; email: string; isActive: boolean };
  _count: { enrollments: number };
};

export type Course = {
  id: string;
  code: string;
  title: string;
  description: string | null;
  credits: number;
  createdAt: string;
  _count: { enrollments: number };
};

export type DashboardStats = {
  totalStudents: number;
  activeStudents: number;
  inactiveStudents: number;
  totalCourses: number;
  totalEnrollments: number;
  recentStudents: {
    id: string;
    firstName: string;
    lastName: string;
    createdAt: string;
    user: { email: string };
  }[];
  popularCourses: {
    id: string;
    code: string;
    title: string;
    _count: { enrollments: number };
  }[];
};

export type StudentDetail = Student & {
  enrollments: {
    enrolledAt: string;
    course: { id: string; code: string; title: string; credits: number };
  }[];
};

export type StudentProfile = {
  id: string;
  firstName: string;
  lastName: string;
  phone: string | null;
  address: string | null;
  dateOfBirth: string | null;
  createdAt: string;
  user: { email: string };
  _count: { enrollments: number };
};

export type MyCourse = {
  id: string;
  code: string;
  title: string;
  description: string | null;
  credits: number;
  enrolledAt: string;
};