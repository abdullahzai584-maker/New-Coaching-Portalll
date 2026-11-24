import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import { verifyToken, getClientIP } from '@/lib/auth';
import { SystemState } from '@/models/SystemState';
import { CoachingData } from '@/models/CoachingData';

export async function GET(req: NextRequest) {
  const token = req.cookies.get('oc_token')?.value;
  const user: any = token ? await verifyToken(token) : null;
  if (!user || user.role !== 'Owner') return NextResponse.json({ ok: false }, { status: 403 });

  await connectDB();
  const sys = await SystemState.findOne({ key: 'GLOBAL_CONFIG' });
  const allWorkspaces = await CoachingData.find({});
  return NextResponse.json({ ok: true, sys, workspacesCount: allWorkspaces.length });
}

export async function POST(req: NextRequest) {
  const token = req.cookies.get('oc_token')?.value;
  const user: any = token ? await verifyToken(token) : null;
  if (!user || user.role !== 'Owner') return NextResponse.json({ ok: false }, { status: 403 });

  await connectDB();
  const { action, payload } = await req.json();
  const ip = getClientIP(req);
  const sys = await SystemState.findOne({ key: 'GLOBAL_CONFIG' });

  if (action === 'CREATE_CLIENT') {
    const clientId = 'CLT-' + Math.floor(1000 + Math.random() * 9000);
    const feeNum = Number(payload.monthlyFeeAmount || 15000);
    sys.clients.unshift({
      clientId,
      instituteName: payload.instituteName,
      ownerEmail: payload.ownerEmail.trim().toLowerCase(),
      ownerPass: payload.ownerPass,
      whatsapp: payload.whatsapp,
      planName: payload.planName || 'Pro Coaching',
      studentLimit: Number(payload.studentLimit || 300),
      monthlyFeeAmount: feeNum,
      monthlyFee: `PKR ${feeNum.toLocaleString()}`,
      billingStatus: payload.billingStatus || 'Paid',
      status: payload.status || 'Active',
      trialDaysLeft: Number(payload.trialDaysLeft || 4),
    });
    await CoachingData.create({
      tenantId: clientId,
      planName: payload.planName || 'Pro Coaching',
      studentLimit: Number(payload.studentLimit || 300),
    });
  } else if (action === 'SET_CLIENT_STATUS') {
    const clt = sys.clients.find((c: any) => c.clientId === payload.clientId);
    if (clt) clt.status = payload.status;
  } else if (action === 'EXTEND_CLIENT_TRIAL') {
    const clt = sys.clients.find((c: any) => c.clientId === payload.clientId);
    if (clt) clt.trialDaysLeft = (clt.trialDaysLeft || 0) + Number(payload.days || 4);
  } else if (action === 'TOGGLE_BILLING_STATUS') {
    const clt = sys.clients.find((c: any) => c.clientId === payload.clientId);
    if (clt) clt.billingStatus = clt.billingStatus === 'Paid' ? 'Unpaid' : 'Paid';
  } else if (action === 'UPDATE_PLAN_LIMIT') {
    const clt = sys.clients.find((c: any) => c.clientId === payload.clientId);
    if (clt) {
      clt.planName = payload.planName;
      clt.studentLimit = Number(payload.studentLimit);
    }
    await CoachingData.updateOne(
      { tenantId: payload.clientId },
      { $set: { planName: payload.planName, studentLimit: Number(payload.studentLimit) } }
    );
  } else if (action === 'EXTEND_GLOBAL_TRIAL') {
    sys.trialExtraDays = (sys.trialExtraDays || 0) + Number(payload.days || 2);
    sys.trialKilled = false;
  } else if (action === 'TOGGLE_TRIAL_KILL') {
    sys.trialKilled = !sys.trialKilled;
  } else if (action === 'RESET_TRIAL_IPS') {
    sys.trialIpRegistry = [];
    sys.trialKilled = false;
  } else if (action === 'SEND_ANNOUNCEMENT') {
    sys.announcements.unshift({
      id: 'ANN-' + Date.now(),
      title: payload.title,
      message: payload.message,
      date: new Date().toISOString().slice(0, 10),
    });
  }

  sys.activityLogs.push({
    time: new Date().toLocaleString(),
    actor: 'Owner (Abdullah)',
    action: `${action} (${payload?.clientId || payload?.title || ''})`,
    ip,
  });
  if (sys.activityLogs.length > 50) sys.activityLogs = sys.activityLogs.slice(-50);

  await sys.save();
  const allWorkspaces = await CoachingData.find({});
  return NextResponse.json({ ok: true, sys, workspacesCount: allWorkspaces.length });
}