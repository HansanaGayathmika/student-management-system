import type { Role } from "@/types/auth";

export const homeFor = (role: Role) => (role === "ADMIN" ? "/admin" : "/student");