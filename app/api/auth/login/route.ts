import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import { signToken, getClientIP } from '@/lib/auth';
import { SystemState } from '@/models/SystemState';
import { CoachingData } from '@/models/CoachingData';

const OWNER_EMAIL = 'abdullah.owner@ourcoaching.pk';
const OWNER_PASS = 'abdullah';
const TRIAL_EMAIL = 'trail@ourcoaching.pk';
const TRIAL_PASS = 'trail123';

export async function POST(req: NextRequest) {
  await connectDB();
  const { email, password, username } = await req.json();
  const cleanEmail = (email || '').trim().toLowerCase();
  const ip = getClientIP(req);

  let sys = await SystemState.findOne({ key: 'GLOBAL_CONFIG' });
  if (!sys) {
    sys = await SystemState.create({ key: 'GLOBAL_CONFIG', clients: [], trialIpRegistry: [] });
  }

  // 1. MASTER OWNER LOGIN
  if (cleanEmail === OWNER_EMAIL && password === OWNER_PASS) {
    const token = await signToken({ role: 'Owner', tenantId: 'OWNER_HQ', email: OWNER_EMAIL, name: 'Muhammad Abdullah' });
    const res = NextResponse.json({ ok: true, role: 'Owner', tenantId: 'OWNER_HQ', name: 'Muhammad Abdullah' });
    res.cookies.set('oc_token', token, { httpOnly: true, path: '/', maxAge: 86400 * 7 });
    return res;
  }

  // 2. 4-DAY TRIAL LOGIN (STRICT IP TALLY ACROSS ALL DEVICES ON SAME IP)
  if (cleanEmail === TRIAL_EMAIL && password === TRIAL_PASS) {
    if (sys.trialKilled) {
      return NextResponse.json({ ok: false, locked: true, reason: 'Trial demo has been locked by Our Coaching™ Owner.' }, { status: 403 });
    }

    const now = new Date();
    const FOUR_DAYS_MS = 4 * 24 * 60 * 60 * 1000;
    let ipRecord = sys.trialIpRegistry.find((r: any) => r.ip === ip);

    if (!ipRecord) {
      sys.trialIpRegistry.push({
        ip,
        firstLoginAt: now,
        lastLoginAt: now,
        deviceCount: 1,
        lastUsername: username || 'Trial_Visitor',
      });
      await sys.save();
    } else {
      const elapsed = now.getTime() - new Date(ipRecord.firstLoginAt).getTime();
      ipRecord.lastLoginAt = now;
      ipRecord.deviceCount += 1;
      if (username) ipRecord.lastUsername = username;
      await sys.save();

      if (elapsed >= FOUR_DAYS_MS) {
        return NextResponse.json(
          {
            ok: false,
            locked: true,
            reason: `4-Day Trial Expired for IP (${ip}). First device logged in on ${new Date(ipRecord.firstLoginAt).toLocaleDateString()}. All devices on this network are now locked. Contact abdullah.owner@ourcoaching.pk to buy license.`,
          },
          { status: 403 }
        );
      }
    }

    // Ensure Trial Seed Data exists
    let trialDoc = await CoachingData.findOne({ tenantId: 'TRIAL' });
    if (!trialDoc) {
      trialDoc = await CoachingData.create({
        tenantId: 'TRIAL',
        students: [
          { id: 'STU-101', name: 'Ayan Ahmed', email: 'ayan@student.pk', password: '123', batch: '10th Science Evening', phone: '0300-8214590', feeStatus: 'Paid', monthlyFee: 4000, todayAttendance: 'Present', attendanceMarkedBy: 'Teacher' },
          { id: 'STU-102', name: 'Zainab Fatima', email: 'zainab@student.pk', password: '123', batch: '9th Pre-Medical', phone: '0321-4451290', feeStatus: 'Pending', monthlyFee: 3500, todayAttendance: 'Absent', attendanceMarkedBy: 'Teacher' },
        ],
        teachers: [
          { id: 'TCH-01', name: 'Prof. Aneel Kumar', email: 'aneel@teacher.pk', password: '123', subject: 'Computer & Math', salary: 65000 },
        ],
        batches: [
          { id: 'B-01', name: '10th Science Evening', timing: '04:00 PM - 07:00 PM', teacher: 'Prof. Aneel Kumar', fee: 4000 },
        ],
        tests: [
          { id: 'TST-01', title: 'Grand Physics & Math Mock', batch: '10th Science Evening', totalMarks: 100, date: '2026-11-24', topScorer: 'Ayan Ahmed (96/100)' },
        ],
        notes: [
          { id: 'NT-01', title: 'Chapter 4 Quadratic Equations PDF', batch: '10th Science Evening', fileUrl: '#', uploadedBy: 'Prof. Aneel Kumar', date: '2026-11-22' },
        ],
        challans: [
          { id: 'CHL-01', studentName: 'Ayan Ahmed', batch: '10th Science Evening', amount: 4000, status: 'Paid', method: 'JazzCash', date: '2026-11-05' },
        ],
      });
    }

    const token = await signToken({ role: 'ClientAdmin', tenantId: 'TRIAL', email: TRIAL_EMAIL, name: username || 'Trial Demo', isTrial: true });
    const res = NextResponse.json({ ok: true, role: 'ClientAdmin', tenantId: 'TRIAL', name: username || 'Trial Demo', isTrial: true, ip });
    res.cookies.set('oc_token', token, { httpOnly: true, path: '/', maxAge: 86400 * 4 });
    return res;
  }

  // 3. SOLD CLIENT INSTITUTE OWNER LOGIN
  const client = sys.clients.find((c: any) => c.ownerEmail.toLowerCase() === cleanEmail && c.ownerPass === password);
  if (client) {
    if (client.status === 'Killed') {
      return NextResponse.json({ ok: false, locked: true, reason: client.killReason }, { status: 403 });
    }
    const token = await signToken({ role: 'ClientAdmin', tenantId: client.clientId, email: client.ownerEmail, name: client.instituteName });
    const res = NextResponse.json({ ok: true, role: 'ClientAdmin', tenantId: client.clientId, name: client.instituteName });
    res.cookies.set('oc_token', token, { httpOnly: true, path: '/', maxAge: 86400 * 7 });
    return res;
  }

  // 4. TEACHER OR STUDENT LOGIN (SEARCH ACROSS ALL ACTIVE TENANTS)
  const allTenants = await CoachingData.find({});
  for (const t of allTenants) {
    // Check if tenant is killed
    if (t.tenantId !== 'TRIAL') {
      const parentClient = sys.clients.find((c: any) => c.clientId === t.tenantId);
      if (parentClient && parentClient.status === 'Killed') continue;
    }

    const teacher = t.teachers.find((tch: any) => tch.email?.toLowerCase() === cleanEmail && tch.password === password);
    if (teacher) {
      const token = await signToken({ role: 'Teacher', tenantId: t.tenantId, userId: teacher.id, email: teacher.email, name: teacher.name });
      const res = NextResponse.json({ ok: true, role: 'Teacher', tenantId: t.tenantId, userId: teacher.id, name: teacher.name });
      res.cookies.set('oc_token', token, { httpOnly: true, path: '/', maxAge: 86400 * 7 });
      return res;
    }

    const student = t.students.find((stu: any) => stu.email?.toLowerCase() === cleanEmail && stu.password === password);
    if (student) {
      const token = await signToken({ role: 'Student', tenantId: t.tenantId, userId: student.id, email: student.email, name: student.name });
      const res = NextResponse.json({ ok: true, role: 'Student', tenantId: t.tenantId, userId: student.id, name: student.name });
      res.cookies.set('oc_token', token, { httpOnly: true, path: '/', maxAge: 86400 * 7 });
      return res;
    }
  }

  return NextResponse.json({ ok: false, message: 'Invalid Email or Password!' }, { status: 401 });
}