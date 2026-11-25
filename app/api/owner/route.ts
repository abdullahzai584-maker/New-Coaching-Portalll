import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import SystemState from '@/models/SystemState';
import CoachingData from '@/models/CoachingData';
import User from '@/models/User';
import { getClientIp } from '@/lib/getIp';

export async function GET() {
  try {
    await connectDB();
    let sys = await SystemState.findOne({ key: 'global' });
    if (!sys) {
      sys = await SystemState.create({ key: 'global' });
    }
    const workspacesCount = await CoachingData.countDocuments();
    return NextResponse.json({
      ok: true,
      sys,
      workspacesCount,
    });
  } catch (err: any) {
    return NextResponse.json({ ok: false, message: err?.message || 'Owner load error' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    await connectDB();
    const body = await req.json();
    const action = String(body.action || '');
    const payload = body.payload || {};
    const ip = getClientIp();

    let sys = await SystemState.findOne({ key: 'global' });
    if (!sys) {
      sys = await SystemState.create({ key: 'global' });
    }

    sys.clients = sys.clients || [];
    sys.activityLogs = sys.activityLogs || [];
    sys.announcements = sys.announcements || [];
    sys.trialIpRegistry = sys.trialIpRegistry || [];

    if (action === 'CREATE_CLIENT') {
      const clientId = 'clt_' + Date.now();
      const email = String(payload.ownerEmail || '').trim().toLowerCase();
      const password = String(payload.ownerPass || '123456');
      const instituteName = String(payload.instituteName || 'Coaching Institute').trim();
      const monthlyFeeAmount = Number(payload.monthlyFeeAmount || 15000);
      const studentLimit = Number(payload.studentLimit || 300);

      const newClient = {
        clientId,
        instituteName,
        ownerEmail: email,
        ownerPass: password,
        whatsapp: String(payload.whatsapp || ''),
        planName: String(payload.planName || 'Pro Coaching'),
        studentLimit,
        monthlyFee: `PKR ${monthlyFeeAmount.toLocaleString()}`,
        monthlyFeeAmount,
        status: String(payload.status || 'Active'),
        billingStatus: String(payload.billingStatus || 'Paid'),
        trialDaysLeft: String(payload.status || 'Active') === 'Trial' ? 4 : 0,
      };

      sys.clients.push(newClient);

      if (email) {
        const existingUser = await User.findOne({ email });
        if (!existingUser) {
          await User.create({
            name: instituteName,
            email,
            password,
            role: 'ClientAdmin',
            workspaceId: clientId,
          });
        }
      }

      await CoachingData.findOneAndUpdate(
        { workspaceId: clientId },
        {
          $setOnInsert: {
            workspaceId: clientId,
            instituteName,
            planName: newClient.planName,
            studentLimit,
          },
        },
        { upsert: true, new: true }
      );

      sys.activityLogs.push({
        time: new Date().toISOString(),
        actor: 'Owner',
        action: `Created client: ${instituteName}`,
        ip,
      });
    } else if (action === 'SET_CLIENT_STATUS') {
      sys.clients = sys.clients.map((c: any) =>
        c.clientId === payload.clientId ? { ...c, status: payload.status } : c
      );
    } else if (action === 'TOGGLE_BILLING_STATUS') {
      sys.clients = sys.clients.map((c: any) =>
        c.clientId === payload.clientId
          ? { ...c, billingStatus: c.billingStatus === 'Paid' ? 'Unpaid' : 'Paid' }
          : c
      );
    } else if (action === 'UPDATE_PLAN_LIMIT') {
      sys.clients = sys.clients.map((c: any) =>
        c.clientId === payload.clientId
          ? {
              ...c,
              planName: payload.planName || c.planName,
              studentLimit: Number(payload.studentLimit || c.studentLimit),
            }
          : c
      );
    } else if (action === 'EXTEND_GLOBAL_TRIAL') {
      sys.trialExtraDays = Number(sys.trialExtraDays || 0) + Number(payload.days || 2);
    } else if (action === 'TOGGLE_TRIAL_KILL') {
      sys.trialKilled = !sys.trialKilled;
    } else if (action === 'EXTEND_CLIENT_TRIAL') {
      const addDays = Number(payload.days || 4);
      sys.clients = sys.clients.map((c: any) =>
        c.clientId === payload.clientId
          ? { ...c, trialDaysLeft: Number(c.trialDaysLeft || 0) + addDays }
          : c
      );
    } else if (action === 'RESET_TRIAL_IPS') {
      sys.trialIpRegistry = [];
    } else if (action === 'SEND_ANNOUNCEMENT') {
      sys.announcements.unshift({
        id: 'ann_' + Date.now(),
        title: String(payload.title || 'Notice'),
        message: String(payload.message || ''),
        date: new Date().toISOString().slice(0, 10),
      });
    } else {
      return NextResponse.json({ ok: false, message: 'Unknown owner action' }, { status: 400 });
    }

    sys.markModified('clients');
    sys.markModified('activityLogs');
    sys.markModified('announcements');
    sys.markModified('trialIpRegistry');
    await sys.save();

    const workspacesCount = await CoachingData.countDocuments();
    return NextResponse.json({
      ok: true,
      sys,
      workspacesCount,
    });
  } catch (err: any) {
    return NextResponse.json({ ok: false, message: err?.message || 'Owner action error' }, { status: 500 });
  }
}