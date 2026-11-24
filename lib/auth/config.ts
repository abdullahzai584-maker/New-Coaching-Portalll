import type { UserRole } from "@/models/User";

export type SessionUser = {
  id: string;
  gymId: string;
  name: string;
  email: string;
  role: UserRole;
};

export const ROLE_ACCESS: Record<UserRole, string[]> = {
  OWNER: ["*"],
  MANAGER: ["dashboard", "members", "trainers", "memberships", "attendance", "payments", "reports"],
  RECEPTIONIST: ["dashboard", "members", "memberships", "attendance", "payments"],
  TRAINER: ["dashboard", "members", "workouts", "diet-plans", "progress", "classes"],
  MEMBER: ["dashboard", "attendance", "workouts", "diet-plans", "progress", "classes", "payments"],
  TRIAL: ["dashboard", "memberships", "workouts", "diet-plans"],
};

export function canAccess(role: UserRole, resource: string) {
  return ROLE_ACCESS[role]?.includes("*") || ROLE_ACCESS[role]?.includes(resource) || false;
}
