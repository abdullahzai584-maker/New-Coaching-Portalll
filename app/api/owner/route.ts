import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import { connectDB } from '@/lib/mongodb';
import SystemState from '@/models/SystemState';
import User from '@/models/User';
import CoachingData from '@/models/CoachingData';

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

function signSession(payload: object, secret: string) {
  const data = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto.createHmac('sha256', secret).update(data).digest('base64url');
  return `${data}.${sig}`;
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

export async function GET() {
  try {
    await connectDB();
    const sys = await getOrCreateGlobalSystemState();
    const workspacesCount = await CoachingData.countDocuments();

    return NextResponse.json({
      ok: true,
      sys,
      systemState: sys,
      workspacesCount,
      availableModules: [...ALL_CLIENT_MODULES],
    });
  } catch (err: any) {
    console.error('OWNER_GET_ERROR:', err);
    return NextResponse.json(
      { ok: false, message: err?.message || 'Failed to load owner data' },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    await connectDB();
    const { action, payload } = await req.json();
    const sys = await getOrCreateGlobalSystemState();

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

      const cleanEmail = String(ownerEmail || '')
        .trim()
        .toLowerCase();
      const cleanPass = String(ownerPass || '').trim() || 'client123';
      const feeAmt = Number(monthlyFeeAmount || 15000);
      const limitNum = Number(studentLimit || 300);
      const clientStatus = String(status || 'Active');
      const clientId = `client_${Date.now()}`;
      const modulesList = normalizeModules(enabledModules);

      sys.clients = Array.isArray(sys.clients) ? sys.clients : [];
      sys.clients.push({
        clientId,
        instituteName: String(instituteName || '').trim(),
        ownerEmail: cleanEmail,
        ownerPass: cleanPass,
        whatsapp: String(whatsapp || '').trim(),
        planName: String(planName || 'Pro Coaching'),
        studentLimit: limitNum,
        monthlyFee: `PKR ${feeAmt.toLocaleString()}`,
        monthlyFeeAmount: feeAmt,
        status: clientStatus,
        billingStatus: clientStatus === 'Trial' ? 'Trial' : 'Paid',
        trialDaysLeft: clientStatus === 'Trial' ? 4 : 0,
        enabledModules: modulesList,
      });
      sys.markModified('clients');
      await sys.save();

      if (cleanEmail) {
        await User.findOneAndUpdate(
          { email: cleanEmail },
          {
            $set: {
              name: String(instituteName || cleanEmail).trim(),
              email: cleanEmail,
              password: cleanPass,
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
        const cleanEmail = String(ownerEmail ?? oldClient.ownerEmail ?? '')
          .trim()
          .toLowerCase();
        const cleanPass = String(ownerPass ?? oldClient.ownerPass ?? '');
        const feeAmt = Number(monthlyFeeAmount ?? oldClient.monthlyFeeAmount ?? 15000);
        const limitNum = Number(studentLimit ?? oldClient.studentLimit ?? 300);
        const updatedName = String(instituteName ?? oldClient.instituteName ?? '').trim();
        const updatedPlan = String(planName ?? oldClient.planName ?? 'Pro Coaching');
        const updatedStatus = String(status ?? oldClient.status ?? 'Active');
        const updatedModules =
          enabledModules !== undefined
            ? normalizeModules(enabledModules)
            : normalizeModules(oldClient.enabledModules);

        sys.clients[idx] = {
          ...oldClient,
          instituteName: updatedName,
          ownerEmail: cleanEmail,
          ownerPass: cleanPass,
          whatsapp: String(whatsapp ?? oldClient.whatsapp ?? '').trim(),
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
              email: cleanEmail,
              ...(cleanPass ? { password: cleanPass } : {}),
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

      const secret = process.env.SESSION_SECRET || 'dev-secret-change-in-prod';
      const token = signSession(previewUser, secret);
      const workspacesCount = await CoachingData.countDocuments();

      const res = NextResponse.json({
        ok: true,
        sys,
        systemState: sys,
        workspacesCount,
        previewUser,
        previewData: workspace,
        announcements: sys.announcements || [],
      });

      res.cookies.set('oc_session', token, {
        httpOnly: true,
        sameSite: 'lax',
        secure: process.env.NODE_ENV === 'production',
        path: '/',
        maxAge: 60 * 60 * 24 * 7,
      });

      return res;
    } else if (action === 'SET_CLIENT_STATUS') {
      const { clientId, status } = payload || {};
      sys.clients = (sys.clients || []).map((c: any) =>
        c.clientId === clientId ? { ...c, status } : c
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
      const addDays = Number(days || 4);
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
      sys.trialExtraDays = Number(sys.trialExtraDays || 0) + Number(payload?.days || 4);
      await sys.save();
    } else if (action === 'RESET_TRIAL_IPS') {
      sys.trialIpRegistry = [];
      sys.markModified('trialIpRegistry');
      await sys.save();
    } else if (action === 'SEND_ANNOUNCEMENT') {
      const title = String(payload?.title || 'Notice').trim();
      const msg = String(payload?.message || '').trim();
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
    return NextResponse.json({
      ok: true,
      sys,
      systemState: sys,
      workspacesCount,
    });
  } catch (err: any) {
    console.error('OWNER_ROUTE_ERROR:', err);
    return NextResponse.json(
      { ok: false, message: err?.message || 'Owner action failed' },
      { status: 500 }
    );
  }
}