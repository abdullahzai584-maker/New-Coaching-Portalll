import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import { connectDB } from '@/lib/mongodb';
import CoachingData from '@/models/CoachingData';
import SystemState from '@/models/SystemState';

function verifySession(cookieVal: string | undefined, secret: string) {
  if (!cookieVal) return null;
  const parts = cookieVal.split('.');
  if (parts.length !== 2) return null;
  const [data, sig] = parts;
  const expected = crypto.createHmac('sha256', secret).update(data).digest('base64url');
  if (sig !== expected) return null;
  try {
    return JSON.parse(Buffer.from(data, 'base64url').toString('utf8'));
  } catch {
    return null;
  }
}

export async function GET(req: NextRequest) {
  try {
    await connectDB();
    const secret = process.env.SESSION_SECRET || 'dev-secret-change-in-prod';
    const cookieVal = req.cookies.get('oc_session')?.value;
    const sessionUser = verifySession(cookieVal, secret);
    const sys = await SystemState.findOne({ key: 'global' });

    const workspaceId =
      sessionUser?.workspaceId ||
      req.nextUrl.searchParams.get('workspaceId') ||
      'trial_demo';

    let doc = await CoachingData.findOne({ workspaceId });
    if (!doc) {
      doc = await CoachingData.create({ workspaceId });
    }

    return NextResponse.json({
      ok: true,
      user: sessionUser || {
        id: workspaceId,
        name: 'Trial User',
        role: 'ClientAdmin',
        workspaceId,
        isTrial: true,
      },
      data: doc,
      announcements: sys?.announcements || [],
    });
  } catch (err: any) {
    return NextResponse.json({ ok: false, message: err?.message || 'Load error' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    await connectDB();
    const secret = process.env.SESSION_SECRET || 'dev-secret-change-in-prod';
    const cookieVal = req.cookies.get('oc_session')?.value;
    let sessionUser = verifySession(cookieVal, secret);

    const body = await req.json();
    const action = String(body.action || '');
    const payload = body.payload || {};
    const workspaceId = String(
      sessionUser?.workspaceId || payload.workspaceId || 'trial_demo'
    );

    if (!sessionUser) {
      sessionUser = {
        id: workspaceId,
        name: 'Trial User',
        role: 'ClientAdmin',
        workspaceId,
        isTrial: true,
      };
    }

    let doc = await CoachingData.findOne({ workspaceId });
    if (!doc) {
      doc = await CoachingData.create({ workspaceId });
    }

    doc.students = doc.students || [];
    doc.batches = doc.batches || [];
    doc.teachers = doc.teachers || [];
    doc.challans = doc.challans || [];
    doc.tests = doc.tests || [];
    doc.notes = doc.notes || [];
    doc.syllabus = doc.syllabus || [];
    doc.doubts = doc.doubts || [];
    doc.leaves = doc.leaves || [];

    if (action === 'ADD_STUDENT') {
      doc.students.push({
        id: 'stu_' + Date.now(),
        ...payload,
        absentCount: 0,
        todayAttendance: 'Present',
      });
    } else if (action === 'EDIT_STUDENT') {
      doc.students = doc.students.map((s: any) => (s.id === payload.id ? { ...s, ...payload } : s));
    } else if (action === 'DELETE_STUDENT') {
      doc.students = doc.students.filter((s: any) => s.id !== payload.id);
    } else if (action === 'ADD_BATCH') {
      doc.batches.push({ id: 'bat_' + Date.now(), ...payload });
    } else if (action === 'EDIT_BATCH') {
      doc.batches = doc.batches.map((b: any) => (b.id === payload.id ? { ...b, ...payload } : b));
    } else if (action === 'ADD_TEACHER') {
      doc.teachers.push({ id: 'tch_' + Date.now(), ...payload });
    } else if (action === 'EDIT_TEACHER') {
      doc.teachers = doc.teachers.map((t: any) => (t.id === payload.id ? { ...t, ...payload } : t));
    } else if (action === 'ADD_CHALLAN') {
      doc.challans.push({ id: 'fee_' + Date.now(), ...payload });
    } else if (action === 'EDIT_CHALLAN') {
      doc.challans = doc.challans.map((c: any) => (c.id === payload.id ? { ...c, ...payload } : c));
    } else if (action === 'MARK_CHALLAN_PAID') {
      doc.challans = doc.challans.map((c: any) => (c.id === payload.id ? { ...c, status: 'Paid' } : c));
    } else if (action === 'ADD_TEST') {
      const tot = Number(payload.totalMarks || 100);
      const obt = Number(payload.obtainedMarks || 0);
      const pct = tot > 0 ? (obt / tot) * 100 : 0;
      const grade = pct >= 80 ? 'A+' : pct >= 70 ? 'A' : pct >= 60 ? 'B' : pct >= 50 ? 'C' : 'F';
      doc.tests.push({ id: 'tst_' + Date.now(), ...payload, grade });
    } else if (action === 'EDIT_TEST') {
      const tot = Number(payload.totalMarks || 100);
      const obt = Number(payload.obtainedMarks || 0);
      const pct = tot > 0 ? (obt / tot) * 100 : 0;
      const grade = pct >= 80 ? 'A+' : pct >= 70 ? 'A' : pct >= 60 ? 'B' : pct >= 50 ? 'C' : 'F';
      doc.tests = doc.tests.map((t: any) => (t.id === payload.id ? { ...t, ...payload, grade } : t));
    } else if (action === 'ADD_NOTE') {
      doc.notes.push({
        id: 'nt_' + Date.now(),
        ...payload,
        date: new Date().toISOString().slice(0, 10),
      });
    } else if (action === 'ADD_SYLLABUS_TOPIC') {
      doc.syllabus.push(payload);
    } else if (action === 'TOGGLE_SYLLABUS_TOPIC') {
      doc.syllabus = doc.syllabus.map((item: any) =>
        item.id === payload.id ? { ...item, completed: !item.completed } : item
      );
    } else if (action === 'ADD_DOUBT') {
      doc.doubts.push(payload);
    } else if (action === 'REPLY_DOUBT') {
      doc.doubts = doc.doubts.map((db: any) =>
        db.id === payload.id ? { ...db, reply: payload.reply } : db
      );
    } else if (action === 'REQUEST_TEACHER_LEAVE') {
      doc.leaves.push(payload);
    } else if (action === 'APPROVE_LEAVE') {
      doc.leaves = doc.leaves.map((lv: any) =>
        lv.id === payload.id ? { ...lv, status: 'Approved' } : lv
      );
    } else if (action === 'REQUEST_UPGRADE') {
      doc.planName = payload.planName || doc.planName;
      doc.studentLimit = Number(payload.studentLimit || doc.studentLimit);
    } else {
      return NextResponse.json({ ok: false, message: 'Unknown action' }, { status: 400 });
    }

    doc.markModified('students');
    doc.markModified('batches');
    doc.markModified('teachers');
    doc.markModified('challans');
    doc.markModified('tests');
    doc.markModified('notes');
    doc.markModified('syllabus');
    doc.markModified('doubts');
    doc.markModified('leaves');
    await doc.save();

    return NextResponse.json({ ok: true, data: doc });
  } catch (err: any) {
    return NextResponse.json({ ok: false, message: err?.message || 'Action error' }, { status: 500 });
  }
}