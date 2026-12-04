import { NextRequest, NextResponse } from 'next/server';
import mongoose from 'mongoose';
import { connectDB } from '@/lib/mongodb';
import User from '@/models/User';
import CoachingData from '@/models/CoachingData';
import SystemState from '@/models/SystemState';
import { getClientIp } from '@/lib/getIp';
import { loginSchema, cleanText, normalizeEmailDomain } from '@/lib/validation';
import { ensureTrialDemoSeed } from '@/lib/demo';
import {
  checkRateLimit,
  clearRateLimit,
  hashPassword,
  isHashed,
  safeError,
  setSessionCookie,
  signSession,
  verifyPassword,
} from '@/lib/security';

const OWNER_EMAIL = 'abdullah.owner@our-service.pk';
const SEED_CLIENT_EMAIL = 'missmuzna@our-service.pk';

async function safeGetIp(req: NextRequest): Promise<string> {
  const cfIp = req.headers.get('cf-connecting-ip')?.trim();
  const realIp = req.headers.get('x-real-ip')?.trim();
  const xff = req.headers
    .get('x-forwarded-for')
    ?.split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  let helperIp = '';
  try {
    const ipFn = getClientIp as unknown as (r?: NextRequest) => Promise<string>;
    helperIp = String((await ipFn(req)) || '').trim();
  } catch {
    helperIp = '';
  }

  const candidate =
    cfIp || realIp || (xff && xff.length > 0 ? xff[0] : '') || helperIp || '127.0.0.1';
  return candidate.replace(/^::ffff:/, '').trim() || '127.0.0.1';
}

function sanitizeIpForId(ip: string): string {
  return ip.replace(/[^a-zA-Z0-9]/g, '_').toLowerCase() || 'unknown_ip';
}

async function createWorkspaceSafe(doc: Record<string, unknown>) {
  try {
    return await CoachingData.create(doc);
  } catch (err: any) {
    const msg = String(err?.message || '');
    if (err?.code === 11000 && msg.includes('tenantId_1')) {
      const col = mongoose.connection.collection('coachingdatas');
      await col.dropIndex('tenantId_1').catch(() => {});
      return await CoachingData.create(doc);
    }
    throw err;
  }
}

/**
 * Seeds the permanent demo client from environment configuration only.
 * No password literal lives in source code. When the env value is absent the
 * account is simply not (re)created; an existing account still works.
 */
async function ensurePermanentClientSeed(sys: any) {
  const seedPassword = process.env.SEED_CLIENT_PASSWORD || '';
  sys.clients = Array.isArray(sys.clients) ? sys.clients : [];

  const existingIndex = sys.clients.findIndex(
    (c: any) =>
      String(c?.ownerEmail || '').trim().toLowerCase() === SEED_CLIENT_EMAIL ||
      String(c?.clientId || '').trim() === 'client_miss_muzna'
  );

  if (existingIndex === -1) {
    sys.clients.push({
      clientId: 'client_miss_muzna',
      instituteName: 'Miss Muzna Coaching Academy',
      ownerEmail: SEED_CLIENT_EMAIL,
      ownerPass: seedPassword ? await hashPassword(seedPassword) : '',
      whatsapp: '',
      planName: 'Pro Coaching',
      studentLimit: 300,
      monthlyFee: 'PKR 15,000',
      monthlyFeeAmount: 15000,
      status: 'Active',
      billingStatus: 'Paid',
      trialDaysLeft: 0,
    });
    sys.markModified('clients');
    await sys.save();
  }

  const existingUser = await User.findOne({ email: SEED_CLIENT_EMAIL });
  if (!existingUser && seedPassword) {
    await User.create({
      name: 'Miss Muzna',
      email: SEED_CLIENT_EMAIL,
      password: await hashPassword(seedPassword),
      role: 'ClientAdmin',
      workspaceId: 'client_miss_muzna',
    }).catch(() => {});
  }

  const existingWorkspace = await CoachingData.findOne({
    workspaceId: 'client_miss_muzna',
  });
  if (!existingWorkspace) {
    await createWorkspaceSafe({
      workspaceId: 'client_miss_muzna',
      tenantId: 'client_miss_muzna',
      instituteName: 'Miss Muzna Coaching Academy',
      planName: 'Pro Coaching',
      studentLimit: 300,
    }).catch(() => {});
  }
}

export async function POST(req: NextRequest) {
  try {
    const parsed = loginSchema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json({ ok: false, message: 'Invalid login input.' }, { status: 400 });
    }

    await connectDB();
    const ip = await safeGetIp(req);
    const { email: rawEmail = '', password: passwordInput = '', username: trialUsername = '' } =
      parsed.data;
    // Every account email is name@our-service.pk
    const emailInput = normalizeEmailDomain(rawEmail);

    // CAPTCHA / bot check on public login + trial forms.
    const { verifyCaptcha } = await import('@/lib/captcha');
    const captchaOk = await verifyCaptcha({
      honeypot: (parsed.data as any)?.hp,
      formStartedAt: (parsed.data as any)?.ts,
      token: (parsed.data as any)?.captchaToken,
      ip,
    });
    if (!captchaOk) {
      return NextResponse.json({ ok: false, message: 'Verification failed. Please try again.' }, { status: 400 });
    }

    const isTrialAttempt =
      Boolean(trialUsername) ||
      emailInput === 'trail@ourcoaching.pk' ||
      emailInput === 'trial@ourcoaching.pk' ||
      emailInput === 'trail@our-service.pk' ||
      emailInput === 'trial@our-service.pk' ||
      emailInput.startsWith('trial') ||
      emailInput.startsWith('trail');

    const rateKey = `login:${sanitizeIpForId(ip)}:${isTrialAttempt ? 'trial' : emailInput || 'unknown'}`;
    const limit = await checkRateLimit(rateKey, 5, 15 * 60 * 1000);
    if (!limit.allowed) {
      return NextResponse.json(
        {
          ok: false,
          locked: true,
          reason: 'Too many login attempts. Please try again in 15 minutes.',
        },
        { status: 429 }
      );
    }

    const sys = (await SystemState.findOne({ key: 'global' })) ||
      (await SystemState.create({ key: 'global' }));

    await ensurePermanentClientSeed(sys);

    if (sys.trialKilled && isTrialAttempt) {
      return NextResponse.json({
        ok: false,
        locked: true,
        reason: 'Free Trial access has been disabled by the platform owner.',
      });
    }

    if (isTrialAttempt) {
      const displayName = trialUsername || 'Trial Coaching';
      const workspaceId = `trial_ip_${sanitizeIpForId(ip)}`;

      let workspace = await CoachingData.findOne({ workspaceId });
      if (!workspace) {
        workspace = await createWorkspaceSafe({
          workspaceId,
          tenantId: workspaceId,
          instituteName: cleanText(displayName, 120),
          planName: '2-Day Trial',
          studentLimit: 150,
          isTrial: true,
          trialExtraDays: sys.trialExtraDays || 0,
        });
      }

      // Trial/demo accounts always get demo data; normal users are never seeded.
      await ensureTrialDemoSeed(workspace, true);

      sys.activityLogs = Array.isArray(sys.activityLogs) ? sys.activityLogs : [];
      sys.activityLogs.push({
        time: new Date().toISOString(),
        actor: `${cleanText(displayName, 120)} (Trial)`,
        action: `Trial login (${workspaceId})`,
        ip,
      });
      sys.markModified('activityLogs');

      sys.trialIpRegistry = Array.isArray(sys.trialIpRegistry) ? sys.trialIpRegistry : [];
      if (!sys.trialIpRegistry.includes(ip)) {
        sys.trialIpRegistry.push(ip);
        sys.markModified('trialIpRegistry');
      }
      await sys.save();
      await clearRateLimit(rateKey);

      const sessionUser = {
        id: workspaceId,
        name: cleanText(displayName, 120),
        email: emailInput || 'trial@our-service.pk',
        role: 'ClientAdmin' as const,
        workspaceId,
        isTrial: true,
      };

      const res = NextResponse.json({
        ok: true,
        user: sessionUser,
        data: workspace,
        announcements: sys.announcements || [],
      });
      setSessionCookie(res, signSession(sessionUser));
      return res;
    }

    if (!emailInput) {
      return NextResponse.json({ ok: false, message: 'Email is required.' }, { status: 400 });
    }

    const dbUser = await User.findOne({ email: emailInput });
    const matchedClientDoc = (sys.clients || []).find(
      (c: any) => String(c?.ownerEmail || '').trim().toLowerCase() === emailInput
    );

    let storedPassword = dbUser?.password || matchedClientDoc?.ownerPass || '';

    // Secure bootstrap for the platform owner: configured via env, never via
    // a client-supplied password (the old self-service role escalation was removed).
    if (emailInput === OWNER_EMAIL && !dbUser) {
      const ownerPassword = process.env.PLATFORM_OWNER_PASSWORD || '';
      if (!ownerPassword || !passwordInput) {
        return NextResponse.json(
          { ok: false, message: 'Invalid email or password.' },
          { status: 401 }
        );
      }
      await User.create({
        name: 'Platform Owner',
        email: OWNER_EMAIL,
        password: await hashPassword(ownerPassword),
        role: 'PlatformOwner',
        workspaceId: 'owner_workspace',
      });
      storedPassword = await hashPassword(ownerPassword);
    }

    const passwordOk =
      Boolean(passwordInput) && Boolean(storedPassword) &&
      (await verifyPassword(passwordInput, storedPassword));

    if (!passwordOk) {
      return NextResponse.json(
        { ok: false, message: 'Invalid email or password.' },
        { status: 401 }
      );
    }

    const clientDoc =
      matchedClientDoc ||
      (sys.clients || []).find((c: any) => c.clientId === dbUser?.workspaceId);

    if (clientDoc && (clientDoc.status === 'Suspended' || clientDoc.status === 'Killed')) {
      return NextResponse.json({
        ok: false,
        locked: true,
        reason: `Account is ${clientDoc.status}. Contact support to reactivate.`,
      });
    }

    // Upgrade legacy plaintext values to bcrypt on successful login.
    if (dbUser && !isHashed(String(dbUser.password || ''))) {
      dbUser.password = await hashPassword(passwordInput);
      await dbUser.save().catch(() => {});
    }
    if (matchedClientDoc && matchedClientDoc.ownerPass && !isHashed(String(matchedClientDoc.ownerPass))) {
      matchedClientDoc.ownerPass = await hashPassword(passwordInput);
      sys.markModified('clients');
      await sys.save().catch(() => {});
    }

    const workspaceId = dbUser?.workspaceId || clientDoc?.clientId || 'default_workspace';
    let workspace = await CoachingData.findOne({ workspaceId });
    if (!workspace) {
      workspace = await createWorkspaceSafe({
        workspaceId,
        tenantId: workspaceId,
        instituteName: clientDoc?.instituteName || 'Our Coaching™',
        planName: clientDoc?.planName || 'Starter Coaching',
        studentLimit: Number(clientDoc?.studentLimit || 150),
      });
    }

    const actorName = dbUser?.name || clientDoc?.instituteName || emailInput;
    const actorRole = dbUser?.role || 'ClientAdmin';

    sys.activityLogs = Array.isArray(sys.activityLogs) ? sys.activityLogs : [];
    sys.activityLogs.push({
      time: new Date().toISOString(),
      actor: `${cleanText(String(actorName), 120)} (${actorRole})`,
      action: 'Logged in',
      ip,
    });
    sys.markModified('activityLogs');
    await sys.save();
    await clearRateLimit(rateKey);

    const sessionUser = {
      id: dbUser ? String(dbUser._id) : workspaceId,
      name: cleanText(String(actorName), 120),
      email: emailInput,
      role: actorRole,
      workspaceId,
      isTrial: false,
    };

    const res = NextResponse.json({
      ok: true,
      user: sessionUser,
      data: workspace,
      announcements: sys.announcements || [],
    });
    setSessionCookie(res, signSession(sessionUser as any));
    return res;
  } catch (err) {
    return safeError('LOGIN_ROUTE_ERROR:', err);
  }
}
