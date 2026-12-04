import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import SystemState from '@/models/SystemState';
import User from '@/models/User';
import CoachingData from '@/models/CoachingData';
import {
  sessionFromRequest,
  unauthorized,
  forbidden,
  badRequest,
  safeError,
  hashPassword,
  canManagePlatform,
  isPlatformOwner,
  signSession,
  setSessionCookie,
} from '@/lib/security';
import { ownerSchema, cleanText, cleanEmail, cleanNumber } from '@/lib/validation';

function stripClientSecrets(value: any): any {
  if (Array.isArray(value)) return value.map(stripClientSecrets);
  if (value && typeof value === 'object') {
    const out: Record<string, any> = {};
    for (const [key, val] of Object.entries(value)) {
      if (key === 'ownerPass' || key === 'password') continue;
      out[key] = stripClientSecrets(val);
    }
    return out;
  }
  return value;
}

export const ALL_CLIENT_MODULES = [
  'alerts',
  'students',
  'batches',
  'attendance',
  'syllabus',
  'fees',
  'exams',
  'doubts',
  'weak',
  'teachers',
  'leaves',
  'reports',
  'ai',
] as const;

export const DEFAULT_CLIENT_MODULES: string[] = [...ALL_CLIENT_MODULES];

function normalizeModules(input: unknown): string[] {
  if (!Array.isArray(input)) {
    return [...DEFAULT_CLIENT_MODULES];
  }
  const allowed = new Set<string>(ALL_CLIENT_MODULES);
  const cleaned = Array.from(
    new Set(
      input
        .map((m) => String(m || '').trim().toLowerCase())
        .filter((m) => allowed.has(m))
    )
  );
  return cleaned;
}

async function getOrCreateGlobalSystemState() {
  let sys = await SystemState.findOne({ key: 'global' });
  if (!sys) {
    sys = await SystemState.findOne({});
  }
  if (!sys) {
    sys = await SystemState.create({ key: 'global' });
  }
  return sys;
}

export async function GET(req: NextRequest) {
  try {
    const session = sessionFromRequest(req);
    if (!session) return unauthorized();
    if (!canManagePlatform(session.role)) return forbidden();

    await connectDB();
    const sys = await getOrCreateGlobalSystemState();
    const workspacesCount = await CoachingData.countDocuments();
    const safeSys = stripClientSecrets(sys.toObject ? sys.toObject() : sys);

    return NextResponse.json({
      ok: true,
      sys: safeSys,
      systemState: safeSys,
      workspacesCount,
      availableModules: [...ALL_CLIENT_MODULES],
    });
  } catch (err) {
    return safeError('OWNER_GET_ERROR:', err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = sessionFromRequest(req);
    if (!session) return unauthorized();
    if (!canManagePlatform(session.role)) return forbidden();

    const parsed = ownerSchema.safeParse(await req.json());
    if (!parsed.success) return badRequest('Invalid request.');
    const { action } = parsed.data;
    const payload = (parsed.data.payload || {}) as Record<string, unknown>;

    await connectDB();
    const sys = await getOrCreateGlobalSystemState();

    // Owner-only actions are NOT available to PortalManager.
    const OWNER_ONLY_ACTIONS = new Set(['DELETE_CLIENT', 'TOGGLE_TRIAL_KILL', 'RESET_TRIAL_IPS']);
    if (OWNER_ONLY_ACTIONS.has(action) && !isPlatformOwner(session.role)) {
      return forbidden('This action is restricted to the platform owner.');
    }

    if (action === 'CREATE_CLIENT') {
      const {
        instituteName,
        ownerEmail,
        ownerPass,
        whatsapp,
        planName,
        studentLimit,
        monthlyFeeAmount,
        status,
        enabledModules,
      } = payload || {};

      const clientEmail = cleanEmail(ownerEmail);
      const rawPass = cleanText(ownerPass, 200);
      if (rawPass.length < 6) return badRequest('Password must be at least 6 characters.');
      const ownerPassHash = await hashPassword(rawPass);
      const feeAmt = cleanNumber(monthlyFeeAmount, 0, 100_000_000) || 15000;
      const limitNum = cleanNumber(studentLimit, 1, 100000) || 300;
      const clientStatus = cleanText(status, 30) || 'Active';
      const clientId = `client_${Date.now()}`;
      const modulesList = normalizeModules(enabledModules);

      sys.clients = Array.isArray(sys.clients) ? sys.clients : [];
      sys.clients.push({
        clientId,
        instituteName: cleanText(instituteName, 150),
        ownerEmail: clientEmail,
        ownerPass: ownerPassHash,
        whatsapp: cleanText(whatsapp, 40),
        planName: cleanText(planName, 80) || 'Pro Coaching',
        studentLimit: limitNum,
        monthlyFee: `PKR ${feeAmt.toLocaleString()}`,
        monthlyFeeAmount: feeAmt,
        status: clientStatus,
        billingStatus: clientStatus === 'Trial' ? 'Trial' : 'Paid',
        trialDaysLeft: clientStatus === 'Trial' ? 2 : 0,
        enabledModules: modulesList,
      });
      sys.markModified('clients');
      await sys.save();

      if (clientEmail) {
        await User.findOneAndUpdate(
          { email: clientEmail },
          {
            $set: {
              name: cleanText(instituteName, 150) || clientEmail,
              email: clientEmail,
              password: ownerPassHash,
              role: 'ClientAdmin',
              workspaceId: clientId,
            },
          },
          { upsert: true }
        ).catch(() => {});
      }

      await CoachingData.findOneAndUpdate(
        { workspaceId: clientId },
        {
          $set: {
            workspaceId: clientId,
            tenantId: clientId,
            instituteName: String(instituteName || '').trim(),
            planName: String(planName || 'Pro Coaching'),
            studentLimit: limitNum,
            isTrial: clientStatus === 'Trial',
            enabledModules: modulesList,
          },
        },
        { upsert: true }
      ).catch(() => {});
    } else if (action === 'EDIT_CLIENT') {
      const {
        clientId,
        instituteName,
        ownerEmail,
        ownerPass,
        whatsapp,
        planName,
        studentLimit,
        monthlyFeeAmount,
        status,
        enabledModules,
      } = payload || {};

      const idx = (sys.clients || []).findIndex((c: any) => c.clientId === clientId);
      if (idx !== -1) {
        const oldClient = sys.clients[idx];
        const clientEmail = cleanEmail(ownerEmail ?? oldClient.ownerEmail ?? '');
        const providedPass = cleanText(ownerPass, 200);
        const ownerPassHash = providedPass
          ? /^\$2[aby]\$/.test(providedPass)
            ? providedPass
            : await hashPassword(providedPass)
          : String(oldClient.ownerPass || '');
        const feeAmt = cleanNumber(monthlyFeeAmount ?? oldClient.monthlyFeeAmount, 0, 100_000_000) || 15000;
        const limitNum = cleanNumber(studentLimit ?? oldClient.studentLimit, 1, 100000) || 300;
        const updatedName = cleanText(instituteName ?? oldClient.instituteName, 150);
        const updatedPlan = cleanText(planName ?? oldClient.planName, 80) || 'Pro Coaching';
        const updatedStatus = cleanText(status ?? oldClient.status, 30) || 'Active';
        const updatedModules =
          enabledModules !== undefined
            ? normalizeModules(enabledModules)
            : normalizeModules(oldClient.enabledModules);

        sys.clients[idx] = {
          ...oldClient,
          instituteName: updatedName,
          ownerEmail: clientEmail,
          ownerPass: ownerPassHash,
          whatsapp: cleanText(whatsapp ?? oldClient.whatsapp, 40),
          planName: updatedPlan,
          studentLimit: limitNum,
          monthlyFee: `PKR ${feeAmt.toLocaleString()}`,
          monthlyFeeAmount: feeAmt,
          status: updatedStatus,
          enabledModules: updatedModules,
        };
        sys.markModified('clients');
        await sys.save();

        await User.updateOne(
          { workspaceId: clientId },
          {
            $set: {
              name: updatedName,
              email: clientEmail,
              ...(ownerPassHash ? { password: ownerPassHash } : {}),
            },
          }
        ).catch(() => {});

        await CoachingData.updateOne(
          { workspaceId: clientId },
          {
            $set: {
              instituteName: updatedName,
              planName: updatedPlan,
              studentLimit: limitNum,
              isTrial: updatedStatus === 'Trial',
              enabledModules: updatedModules,
            },
          }
        ).catch(() => {});
      }
    } else if (action === 'DELETE_CLIENT') {
      const { clientId } = payload || {};
      const targetClient = (sys.clients || []).find((c: any) => c.clientId === clientId);
      sys.clients = (sys.clients || []).filter((c: any) => c.clientId !== clientId);
      sys.markModified('clients');
      await sys.save();

      await User.deleteMany({
        $or: [
          ...(clientId ? [{ workspaceId: clientId }] : []),
          ...(targetClient?.ownerEmail
            ? [{ email: String(targetClient.ownerEmail).trim().toLowerCase() }]
            : []),
        ],
      }).catch(() => {});
    } else if (action === 'PREVIEW_CLIENT') {
      const { clientId } = payload || {};
      const targetClient = (sys.clients || []).find((c: any) => c.clientId === clientId);
      if (!targetClient) {
        return NextResponse.json(
          { ok: false, message: 'Client not found' },
          { status: 404 }
        );
      }

      const wsId = String(targetClient.clientId);
      const clientModules = normalizeModules(targetClient.enabledModules);
      let workspace = await CoachingData.findOne({ workspaceId: wsId });
      if (!workspace) {
        workspace = await CoachingData.create({
          workspaceId: wsId,
          tenantId: wsId,
          instituteName: targetClient.instituteName || 'Coaching Institute',
          planName: targetClient.planName || 'Pro Coaching',
          studentLimit: Number(targetClient.studentLimit || 300),
          isTrial: targetClient.status === 'Trial',
          enabledModules: clientModules,
        });
      } else if (!Array.isArray(workspace.enabledModules)) {
        workspace.enabledModules = clientModules;
        workspace.markModified('enabledModules');
        await workspace.save();
      }

      const previewUser = {
        id: wsId,
        name: targetClient.instituteName || targetClient.ownerEmail || 'Client Preview',
        email: targetClient.ownerEmail || '',
        role: 'ClientAdmin',
        workspaceId: wsId,
        isTrial: targetClient.status === 'Trial',
      };

      const token = signSession(previewUser as any);
      const workspacesCount = await CoachingData.countDocuments();
      const safeSys = stripClientSecrets(sys.toObject ? sys.toObject() : sys);

      const res = NextResponse.json({
        ok: true,
        sys: safeSys,
        systemState: safeSys,
        workspacesCount,
        previewUser: stripClientSecrets(previewUser),
        previewData: stripClientSecrets(workspace),
        announcements: sys.announcements || [],
      });

      setSessionCookie(res, token);

      return res;
    } else if (action === 'SET_CLIENT_STATUS') {
      const { clientId, status } = payload || {};
      const nextStatus = cleanText(status, 30);
      sys.clients = (sys.clients || []).map((c: any) =>
        c.clientId === clientId ? { ...c, status: nextStatus } : c
      );
      sys.markModified('clients');
      await sys.save();
    } else if (action === 'TOGGLE_BILLING_STATUS') {
      const { clientId } = payload || {};
      sys.clients = (sys.clients || []).map((c: any) =>
        c.clientId === clientId
          ? { ...c, billingStatus: c.billingStatus === 'Paid' ? 'Unpaid' : 'Paid' }
          : c
      );
      sys.markModified('clients');
      await sys.save();
    } else if (action === 'EXTEND_CLIENT_TRIAL') {
      const { clientId, days } = payload || {};
      const addDays = cleanNumber(days, 0, 365);
      sys.clients = (sys.clients || []).map((c: any) =>
        c.clientId === clientId
          ? { ...c, trialDaysLeft: Number(c.trialDaysLeft || 0) + addDays }
          : c
      );
      sys.markModified('clients');
      await sys.save();
    } else if (action === 'TOGGLE_TRIAL_KILL') {
      sys.trialKilled = !sys.trialKilled;
      await sys.save();
    } else if (action === 'EXTEND_GLOBAL_TRIAL') {
      sys.trialExtraDays = cleanNumber(sys.trialExtraDays, 0, 10000) + cleanNumber(payload?.days, 0, 365);
      await sys.save();
    } else if (action === 'RESET_TRIAL_IPS') {
      sys.trialIpRegistry = [];
      sys.markModified('trialIpRegistry');
      await sys.save();
    } else if (action === 'SEND_ANNOUNCEMENT') {
      const title = cleanText(payload?.title, 120) || 'Notice';
      const msg = cleanText(payload?.message, 2000);
      if (msg) {
        sys.announcements = Array.isArray(sys.announcements) ? sys.announcements : [];
        sys.announcements.unshift({
          id: `ann_${Date.now()}`,
          title,
          message: msg,
          date: new Date().toISOString().slice(0, 10),
        });
        sys.markModified('announcements');
        await sys.save();
      }
    }

    const workspacesCount = await CoachingData.countDocuments();

    // Audit admin + billing actions (who changed what and when); never logs secrets.
    try {
      const { recordAudit } = await import('@/lib/audit');
      await recordAudit({
        institutionId: String((payload as any)?.clientId || ''),
        userId: session.id,
        actor: session.name || session.email || '',
        role: session.role,
        action: `OWNER_${action}`,
        resourceType: 'platform',
        resourceId: String((payload as any)?.clientId || ''),
        success: true,
        metadata: stripClientSecrets(payload),
      });
    } catch {
      // audit must never break the request
    }

    const safeSys = stripClientSecrets(sys.toObject ? sys.toObject() : sys);
    return NextResponse.json({
      ok: true,
      sys: safeSys,
      systemState: safeSys,
      workspacesCount,
    });
  } catch (err) {
    return safeError('OWNER_ROUTE_ERROR:', err);
  }
}