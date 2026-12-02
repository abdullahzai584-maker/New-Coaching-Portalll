import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import RateLimit from '@/models/RateLimit';

export type Role =
  | 'Owner'
  | 'PlatformOwner'
  | 'ClientAdmin'
  | 'PortalManager'
  | 'Teacher'
  | 'Student'
  | 'User';

export interface SessionPayload {
  id: string;
  name: string;
  email?: string;
  role: Role;
  workspaceId: string;
  isTrial?: boolean;
  studentId?: string;
  teacherId?: string;
  iat?: number;
  exp?: number;
  sid?: string;
}

export const SESSION_COOKIE = 'oc_session';
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7;

/**
 * Secrets are read from the server environment only.
 * If SESSION_SECRET is absent we derive a stable key from MONGODB_URI (also an
 * env secret) so production keeps working. Set SESSION_SECRET explicitly in
 * Vercel for proper key separation. Nothing is hardcoded in source or bundle.
 */
export function getSessionSecret(): string {
  const explicit = process.env.SESSION_SECRET;
  if (explicit && explicit.length >= 16) return explicit;

  const uri = process.env.MONGODB_URI;
  if (uri) {
    return crypto
      .createHmac('sha256', uri)
      .update('our-coaching-session-v1')
      .digest('base64url');
  }

  throw new Error('SESSION_SECRET or MONGODB_URI must be configured');
}

export function signSession(
  payload: Omit<SessionPayload, 'iat' | 'exp' | 'sid'>
): string {
  const now = Math.floor(Date.now() / 1000);
  const full: SessionPayload = {
    ...payload,
    iat: now,
    exp: now + SESSION_TTL_SECONDS,
    sid: crypto.randomUUID(),
  };
  const data = Buffer.from(JSON.stringify(full)).toString('base64url');
  const sig = crypto
    .createHmac('sha256', getSessionSecret())
    .update(data)
    .digest('base64url');
  return `${data}.${sig}`;
}

export function verifySession(token?: string | null): SessionPayload | null {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [data, sig] = parts;
  if (!data || !sig) return null;

  const expected = crypto
    .createHmac('sha256', getSessionSecret())
    .update(data)
    .digest('base64url');
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;

  try {
    const parsed = JSON.parse(
      Buffer.from(data, 'base64url').toString('utf8')
    ) as SessionPayload;
    if (!parsed || typeof parsed !== 'object') return null;
    if (!parsed.workspaceId || !parsed.role) return null;
    if (typeof parsed.exp === 'number' && parsed.exp <= Math.floor(Date.now() / 1000)) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function sessionFromRequest(req: NextRequest): SessionPayload | null {
  return verifySession(req.cookies.get(SESSION_COOKIE)?.value);
}

export function setSessionCookie(res: NextResponse, token: string) {
  res.cookies.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: SESSION_TTL_SECONDS,
  });
}

export function clearSessionCookie(res: NextResponse) {
  res.cookies.set(SESSION_COOKIE, '', {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 0,
  });
}

export function isOwnerRole(role?: string): boolean {
  return role === 'PlatformOwner' || role === 'Owner';
}

/** Full tenant-admin capability, excluding platform-owner-only endpoints. */
export function canAdmin(role?: string): boolean {
  return isOwnerRole(role) || role === 'ClientAdmin' || role === 'PortalManager';
}

/** Platform-level portal management (owner modules), minus owner-only actions. */
export function canManagePlatform(role?: string): boolean {
  return isOwnerRole(role) || role === 'PortalManager';
}

export function isPlatformOwner(role?: string): boolean {
  return isOwnerRole(role);
}

export function unauthorized() {
  return NextResponse.json(
    { ok: false, message: 'Authentication required.' },
    { status: 401 }
  );
}

export function forbidden(message = 'You do not have permission for this action.') {
  return NextResponse.json({ ok: false, message }, { status: 403 });
}

export function badRequest(message = 'Invalid input.') {
  return NextResponse.json({ ok: false, message }, { status: 400 });
}

/** Log details on the server, return a safe generic message to the client. */
export function safeError(label: string, err: unknown) {
  console.error(label, err);
  return NextResponse.json(
    { ok: false, message: 'Server error. Please try again.' },
    { status: 500 }
  );
}

export async function hashPassword(plain: string): Promise<string> {
  return bcrypt.hash(plain, 10);
}

export function isHashed(value: string): boolean {
  return /^\$2[aby]\$\d{2}\$/.test(value);
}

/**
 * Legacy plaintext values are accepted only to let existing accounts log in
 * once and be upgraded. All new writes use bcrypt hashes.
 */
export async function verifyPassword(plain: string, stored: string): Promise<boolean> {
  if (!stored) return false;
  if (isHashed(stored)) {
    try {
      return await bcrypt.compare(plain, stored);
    } catch {
      return false;
    }
  }
  return stored === plain;
}

export async function checkRateLimit(
  key: string,
  limit: number,
  windowMs: number
): Promise<{ allowed: boolean; remaining: number }> {
  await connectDB();
  const now = Date.now();

  const rec = await RateLimit.findOneAndUpdate(
    { key },
    { $setOnInsert: { key, count: 0, resetAt: now + windowMs } },
    { upsert: true, returnDocument: 'after' }
  ).lean();

  if (!rec) return { allowed: true, remaining: limit - 1 };

  if (Number(rec.resetAt) <= now) {
    await RateLimit.updateOne(
      { _id: rec._id },
      { $set: { count: 1, resetAt: now + windowMs } }
    );
    return { allowed: true, remaining: limit - 1 };
  }

  const count = Number(rec.count || 0);
  if (count >= limit) return { allowed: false, remaining: 0 };

  await RateLimit.updateOne({ _id: rec._id }, { $inc: { count: 1 } });
  return { allowed: true, remaining: limit - count - 1 };
}

export async function clearRateLimit(key: string) {
  await connectDB();
  await RateLimit.deleteOne({ key });
}
