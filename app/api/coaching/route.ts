import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { connectDB } from '@/lib/mongodb';
import { CoachingData, OwnerSystem, Announcement } from '@/models/CoachingData';
import { getClientIp } from '@/lib/getIp';

const SESSION_SECRET = process.env.SESSION_SECRET || 'our-coaching-super-secret-key-2026';

function verifyToken(token: string) {
  try {
    const crypto = require('crypto');
    const [b64, sig] = token.split('.');
    if (!b64 || !sig) return null;
    const expected = crypto.createHmac('sha256', SESSION_SECRET).update(b64).digest('hex');
    if (sig !== expected) return null;
    return JSON.parse(Buffer.from(b64, 'base64url').toString('utf8'));
  } catch {
    return null;
  }
}

export async function GET() {
  try {
    await connectDB();
    const cookieStore = await cookies();
    const token = cookieStore.get('oc_session')?.value;
    if (!token) return NextResponse.json({ ok: false, message: 'Not authenticated' }, { status: 401 });

    const session = verifyToken(token);
    if (!session) return NextResponse.json({ ok: false, message: 'Invalid session' }, { status: 401 });

    const ip = await getClientIp();
    const sys = await OwnerSystem.findOne({ key: 'MAIN_SYSTEM' });
    const announcements = await Announcement.find().sort({ createdAt: -1 }).limit(10).lean();

    if (session.role === 'Owner') {
      return NextResponse.json({
        ok: true,
        user: session,
        data: { instituteName: 'Our Coaching™ HQ' },
        announcements,
        ip,
      });
    }

    const ws = await CoachingData.findOne({ workspaceId: session.workspaceId });
    if (!ws) return NextResponse.json({ ok: false, message: 'Workspace not found' }, { status: 404 });

    const clientRec = sys?.clients?.find(
      (c: any) => c.clientId === session.workspaceId || c.ownerEmail?.toLowerCase() === session.email?.toLowerCase()
    );

    if (clientRec && ['Killed', 'Suspended', 'Expired'].includes(clientRec.status)) {
      return NextResponse.json({
        ok: false,
        locked: true,
        reason: `Your coaching portal (${clientRec.instituteName}) has been ${clientRec.status.toLowerCase()} by Our Coaching™ administration.`,
      });
    }

    if (session.isTrial && sys?.trialKilled) {
      return NextResponse.json({
        ok: false,
        locked: true,
        reason: '4-day free trial access is currently disabled by Our Coaching™.',
      });
    }

    return NextResponse.json({
      ok: true,
      user: session,
      data: ws,
      announcements,
      ip,
    });
  } catch (err: any) {
    return NextResponse.json({ ok: false, message: err.message || 'Server error' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    await connectDB();
    const cookieStore = await cookies();
    const token = cookieStore.get('oc_session')?.value;
    if (!token) return NextResponse.json({ ok: false, message: 'Unauthorized' }, { status: 401 });

    const session = verifyToken(token);
    if (!session) return NextResponse.json({ ok: false, message: 'Invalid session' }, { status: 401 });

    const body = await req.json();
    const action = body?.action;
    const payload = body?.payload || {};

    const ws = await CoachingData.findOne({ workspaceId: session.workspaceId });
    if (!ws) return NextResponse.json({ ok: false, message: 'Workspace not found' }, { status: 404 });

    if (!Array.isArray(ws.syllabus)) ws.syllabus = [];
    if (!Array.isArray(ws.doubts)) ws.doubts = [];
    if (!Array.isArray(ws.leaves)) ws.leaves = [];

    switch (action) {
      case 'ADD_STUDENT': {
        const limit = Number(ws.studentLimit || 150);
        if ((ws.students || []).length >= limit) {
          return NextResponse.json({ ok: false, message: `Student limit (${limit}) reached! Upgrade plan.` });
        }
        ws.students.push({
          id: 'stu_' + Date.now(),
          name: payload.name,
          guardian: payload.guardian || 'Parent',
          email: payload.email,
          password: payload.password || '123456',
          batch: payload.batch || '10th Science',
          phone: payload.phone || '',
          monthlyFee: Number(payload.monthlyFee || 3500),
          feeStatus: payload.feeStatus || 'Pending',
          todayAttendance: 'Unmarked',
          absentCount: 0,
          lastAbsentDate: '',
        });
        break;
      }

      case 'EDIT_STUDENT': {
        const idx = ws.students.findIndex((s: any) => s.id === payload.id);
        if (idx !== -1) {
          ws.students[idx] = {
            ...ws.students[idx].toObject?.() || ws.students[idx],
            name: payload.name,
            guardian: payload.guardian ?? ws.students[idx].guardian,
            email: payload.email,
            password: payload.password,
            batch: payload.batch,
            phone: payload.phone,
            monthlyFee: Number(payload.monthlyFee ?? ws.students[idx].monthlyFee ?? 3500),
            feeStatus: payload.feeStatus ?? ws.students[idx].feeStatus ?? 'Pending',
          };
        }
        break;
      }

      case 'DELETE_STUDENT': {
        ws.students = ws.students.filter((s: any) => s.id !== payload.id);
        break;
      }

      case 'ADD_BATCH': {
        ws.batches.push({
          id: 'bat_' + Date.now(),
          name: payload.name,
          className: payload.className || '10th Grade',
          timing: payload.timing || '04:00 PM - 06:00 PM',
          days: payload.days || 'Mon - Sat',
          teacher: payload.teacher || 'Staff',
          fee: Number(payload.fee || 3500),
        });
        break;
      }

      case 'EDIT_BATCH': {
        const idx = ws.batches.findIndex((b: any) => b.id === payload.id);
        if (idx !== -1) {
          ws.batches[idx] = {
            ...ws.batches[idx].toObject?.() || ws.batches[idx],
            name: payload.name,
            className: payload.className,
            timing: payload.timing,
            days: payload.days,
            teacher: payload.teacher,
            fee: Number(payload.fee ?? ws.batches[idx].fee ?? 3500),
          };
        }
        break;
      }

      case 'ADD_CHALLAN': {
        ws.challans.push({
          id: 'ch_' + Date.now(),
          studentName: payload.studentName,
          batch: payload.batch || '10th Science',
          amount: Number(payload.amount || 3500),
          status: 'Pending',
          method: payload.method || 'JazzCash / Cash',
          issuedDate: new Date().toISOString().slice(0, 10),
        });
        break;
      }

      case 'EDIT_CHALLAN': {
        const idx = ws.challans.findIndex((c: any) => c.id === payload.id);
        if (idx !== -1) {
          ws.challans[idx] = {
            ...ws.challans[idx].toObject?.() || ws.challans[idx],
            studentName: payload.studentName,
            batch: payload.batch,
            amount: Number(payload.amount),
            status: payload.status,
            method: payload.method || ws.challans[idx].method || 'JazzCash / Cash',
          };
        }
        break;
      }

      case 'MARK_CHALLAN_PAID': {
        const ch = ws.challans.find((c: any) => c.id === payload.id);
        if (ch) {
          ch.status = 'Paid';
          ch.paidDate = new Date().toISOString().slice(0, 10);
        }
        break;
      }

      case 'ADD_TEST': {
        const obt = Number(payload.obtainedMarks ?? 0);
        const tot = Number(payload.totalMarks || 100);
        const pct = tot > 0 ? (obt / tot) * 100 : 0;
        const grade = pct >= 80 ? 'A+' : pct >= 70 ? 'A' : pct >= 60 ? 'B' : pct >= 50 ? 'C' : 'D';
        ws.tests.push({
          id: 'tst_' + Date.now(),
          title: payload.title,
          studentName: payload.studentName || '',
          batch: payload.batch || '10th Science',
          obtainedMarks: obt,
          totalMarks: tot,
          grade,
          date: new Date().toISOString().slice(0, 10),
        });
        break;
      }

      case 'EDIT_TEST': {
        const idx = ws.tests.findIndex((t: any) => t.id === payload.id);
        if (idx !== -1) {
          const obt = Number(payload.obtainedMarks ?? 0);
          const tot = Number(payload.totalMarks || 100);
          const pct = tot > 0 ? (obt / tot) * 100 : 0;
          const grade = pct >= 80 ? 'A+' : pct >= 70 ? 'A' : pct >= 60 ? 'B' : pct >= 50 ? 'C' : 'D';
          ws.tests[idx] = {
            ...ws.tests[idx].toObject?.() || ws.tests[idx],
            title: payload.title,
            studentName: payload.studentName ?? ws.tests[idx].studentName ?? '',
            batch: payload.batch ?? ws.tests[idx].batch,
            obtainedMarks: obt,
            totalMarks: tot,
            grade,
          };
        }
        break;
      }

      case 'ADD_NOTE': {
        ws.notes.push({
          id: 'nt_' + Date.now(),
          title: payload.title,
          type: payload.type || 'Homework',
          batch: payload.batch || '10th Science',
          fileUrl: payload.fileUrl || '',
          dueDate: payload.dueDate || '2026-11-30',
          date: new Date().toISOString().slice(0, 10),
        });
        break;
      }

      case 'ADD_TEACHER': {
        ws.teachers.push({
          id: 'tch_' + Date.now(),
          name: payload.name,
          email: payload.email,
          password: payload.password || '123456',
          subject: payload.subject,
          schedule: payload.schedule || '04:00 PM - 07:00 PM',
          salary: Number(payload.salary ?? 45000),
        });
        break;
      }

      case 'EDIT_TEACHER': {
        const idx = ws.teachers.findIndex((t: any) => t.id === payload.id);
        if (idx !== -1) {
          ws.teachers[idx] = {
            ...ws.teachers[idx].toObject?.() || ws.teachers[idx],
            name: payload.name,
            email: payload.email,
            password: payload.password,
            subject: payload.subject,
            schedule: payload.schedule ?? ws.teachers[idx].schedule ?? '',
            salary: Number(payload.salary ?? ws.teachers[idx].salary ?? 0),
          };
        }
        break;
      }

      case 'ADD_SYLLABUS_TOPIC': {
        ws.syllabus.push({
          id: payload.id || 'syl_' + Date.now(),
          batch: payload.batch || '10th Science',
          subject: payload.subject || 'General',
          topic: payload.topic,
          completed: Boolean(payload.completed),
        });
        break;
      }

      case 'TOGGLE_SYLLABUS_TOPIC': {
        const item = ws.syllabus.find((s: any) => s.id === payload.id);
        if (item) {
          item.completed = !item.completed;
        }
        break;
      }

      case 'ADD_DOUBT': {
        ws.doubts.push({
          id: payload.id || 'db_' + Date.now(),
          studentName: payload.studentName,
          batch: payload.batch || '10th Science',
          question: payload.question,
          reply: payload.reply || '',
        });
        break;
      }

      case 'REPLY_DOUBT': {
        const dbItem = ws.doubts.find((d: any) => d.id === payload.id);
        if (dbItem) {
          dbItem.reply = payload.reply || '';
        }
        break;
      }

      case 'REQUEST_TEACHER_LEAVE': {
        ws.leaves.push({
          id: payload.id || 'lv_' + Date.now(),
          teacherName: payload.teacherName,
          batch: payload.batch || '10th Science',
          date: payload.date || new Date().toISOString().slice(0, 10),
          reason: payload.reason,
          status: payload.status || 'Pending',
        });
        break;
      }

      case 'APPROVE_LEAVE': {
        const lvItem = ws.leaves.find((l: any) => l.id === payload.id);
        if (lvItem) {
          lvItem.status = 'Approved';
        }
        break;
      }

      case 'REQUEST_UPGRADE': {
        ws.upgradeRequested = {
          planName: payload.planName,
          studentLimit: Number(payload.studentLimit || 500),
          requestedBy: session.email,
          date: new Date().toISOString().slice(0, 10),
        };
        break;
      }

      default:
        return NextResponse.json({ ok: false, message: 'Unknown action' }, { status: 400 });
    }

    ws.markModified('students');
    ws.markModified('batches');
    ws.markModified('challans');
    ws.markModified('tests');
    ws.markModified('notes');
    ws.markModified('teachers');
    ws.markModified('syllabus');
    ws.markModified('doubts');
    ws.markModified('leaves');
    ws.markModified('upgradeRequested');
    await ws.save();

    return NextResponse.json({ ok: true, data: ws });
  } catch (err: any) {
    return NextResponse.json({ ok: false, message: err.message || 'Server error' }, { status: 500 });
  }
}