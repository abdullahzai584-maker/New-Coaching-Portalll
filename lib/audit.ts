import crypto from 'crypto';
import { connectDB } from '@/lib/mongodb';
import AuditLog from '@/models/AuditLog';

const SENSITIVE_KEYS = /password|token|secret|apikey|api_key|ownerpass|key/i;

function sanitize(value: unknown, depth = 0): unknown {
  if (depth > 4) return '[truncated]';
  if (Array.isArray(value)) return value.map((v) => sanitize(v, depth + 1));
  if (value && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (SENSITIVE_KEYS.test(k)) continue; // never log secrets
      out[k] = sanitize(v, depth + 1);
    }
    return out;
  }
  if (typeof value === 'string' && value.length > 500) return value.slice(0, 500) + '…';
  return value;
}

export async function recordAudit(input: {
  institutionId?: string;
  userId?: string;
  actor?: string;
  role?: string;
  action: string;
  resourceType?: string;
  resourceId?: string;
  ip?: string;
  success?: boolean;
  metadata?: unknown;
}): Promise<void> {
  try {
    await connectDB();
    await AuditLog.create({
      eventId: crypto.randomUUID(),
      institutionId: input.institutionId || '',
      userId: input.userId || '',
      actor: input.actor || '',
      role: input.role || '',
      action: input.action,
      resourceType: input.resourceType || '',
      resourceId: input.resourceId || '',
      ip: input.ip || '',
      success: input.success !== false,
      metadata: sanitize(input.metadata ?? {}),
    });
  } catch {
    // Audit logging must never break the request.
  }
}
