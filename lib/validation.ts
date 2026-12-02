import { z } from 'zod';

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().max(254).optional(),
  password: z.string().max(200).optional(),
  username: z.string().trim().max(120).optional(),
});

export const coachingSchema = z.object({
  action: z.string().min(1).max(60),
  payload: z.record(z.string(), z.unknown()).default({}),
});

export const ownerSchema = z.object({
  action: z.string().min(1).max(60),
  payload: z.record(z.string(), z.unknown()).default({}),
});

export const aiSchema = z.object({
  prompt: z.string().trim().min(1).max(1500),
});

export const attendanceSchema = z.object({
  action: z.enum(['TOGGLE_IP_LOCK', 'TEACHER_MARK', 'STUDENT_SELF_PRESENT']),
  studentId: z.string().max(80).optional(),
  status: z.enum(['Present', 'Absent']).optional(),
});

export function cleanText(value: unknown, max = 200): string {
  const s = typeof value === 'string' ? value.trim() : '';
  return s.length > max ? s.slice(0, max) : s;
}

export function cleanEmail(value: unknown): string {
  const s = cleanText(value, 254).toLowerCase();
  return z.string().email().safeParse(s).success ? s : '';
}

export function cleanNumber(
  value: unknown,
  min = 0,
  max = 1_000_000_000
): number {
  const n = Number(value);
  if (!Number.isFinite(n)) return min;
  return Math.min(max, Math.max(min, n));
}
