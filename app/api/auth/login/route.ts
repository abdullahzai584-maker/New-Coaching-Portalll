import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import dbConnect from '@/lib/mongodb';
import User from '@/models/User';
import CoachingData from '@/models/CoachingData';
import SystemState from '@/models/SystemState';
import { getClientIp } from '@/lib/getIp';

function signSession(payload: object, secret: string) {
  const data = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto.createHmac('sha256', secret).update(data).digest('base64url');
  return `${data}.${sig}`;
}

export async function POST(req: NextRequest) {
  try {
    await dbConnect();
    const body = await req.json();
    const ip = getClientIp(req);
    const emailInput = String(body.email || '').trim().toLowerCase();
    const passwordInput = String(body.password || '');
    const trialUsername = String(body.username || '').trim();

    let sys = await SystemState.findOne({ key: 'global' });
    if (!sys) {
      sys = await SystemState.create({ key: 'global' });
    }

    if (sys.trialKilled && emailInput.includes('trail')) {
      return NextResponse.json({
        ok: false,
        locked: true,
        reason: 'Free Trial access has been disabled by the platform owner.',
      });
    }

    // 4-Day Free Trial login
    if (trialUsername || emailInput === 'trail@ourcoaching.pk' || emailInput.startsWith('trial')) {
      const displayName = trialUsername || 'Trial Coaching';
      const workspaceId = `trial_${displayName.toLowerCase().replace(/[^a-z0-9]/g, '_') || 'demo'}`;

      let workspace = await CoachingData.findOne({ workspaceId });
      if (!workspace) {
        workspace = await CoachingData.create({
          workspaceId,
          instituteName: displayName,
          planName: '4-Day Trial',
          studentLimit: 150,
          trialExtraDays: sys.trialExtraDays || 0,
        });
      }

      const sessionUser = {
        id: workspaceId,
        name: displayName,
        email: emailInput || 'trail@ourcoaching.pk',
        role: 'ClientAdmin',
        workspaceId,
        isTrial: true,
      };

      const secret = process.env.SESSION_SECRET || 'dev-secret-change-in-prod';
      const token = signSession(sessionUser, secret);

      const res = NextResponse.json({
        ok: true,
        user: sessionUser,
        data: workspace,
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
    }

    // Normal DB / Owner / Staff / Student login
    const dbUser = await User.findOne({ email: emailInput });
    if (!dbUser || (dbUser.password && dbUser.password !== passwordInput)) {
      return NextResponse.json({ ok: false, message: 'Invalid email or password' }, { status: 401 });
    }

    const clientDoc = (sys.clients || []).find((c: any) => c.clientId === dbUser.workspaceId);
    if (clientDoc && (clientDoc.status === 'Suspended' || clientDoc.status === 'Killed')) {
      return NextResponse.json({
        ok: false,
        locked: true,
        reason: `Account is ${clientDoc.status}. Contact support to reactivate.`,
      });
    }

    const workspaceId = dbUser.workspaceId || 'default_workspace';
    let workspace = await CoachingData.findOne({ workspaceId });
    if (!workspace) {
      workspace = await CoachingData.create({
        workspaceId,
        instituteName: clientDoc?.instituteName || 'Our Coaching™',
        planName: clientDoc?.planName || 'Starter Coaching',
        studentLimit: clientDoc?.studentLimit || 150,
      });
    }

    sys.activityLogs = sys.activityLogs || [];
    sys.activityLogs.push({
      time: new Date().toISOString(),
      actor: `${dbUser.name} (${dbUser.role})`,
      action: 'Logged in',
      ip,
    });
    sys.markModified('activityLogs');
    await sys.save();

    const sessionUser = {
      id: String(dbUser._id),
      name: dbUser.name,
      email: dbUser.email,
      role: dbUser.role,
      workspaceId,
      isTrial: false,
    };

    const secret = process.env.SESSION_SECRET || 'dev-secret-change-in-prod';
    const token = signSession(sessionUser, secret);

    const res = NextResponse.json({
      ok: true,
      user: sessionUser,
      data: workspace,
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
  } catch (err: any) {
    return NextResponse.json({ ok: false, message: err?.message || 'Server login error' }, { status: 500 });
  }
}