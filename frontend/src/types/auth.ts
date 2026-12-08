export type Role = "ADMIN" | "STUDENT";

export type User = {
  id: string;
  email: string;
  role: Role;
};

export type AuthResult = {
  accessToken: string;
  user: User;
};