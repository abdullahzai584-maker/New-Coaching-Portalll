import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import { connectDB } from '@/lib/mongodb';
import CoachingData from '@/models/CoachingData';
import SystemState from '@/models/SystemState';
import User from '@/models/User';
import { DEFAULT_CLIENT_MODULES } from '@/app/api/owner/route';

type Role = 'Owner' | 'PlatformOwner' | 'ClientAdmin' | 'Teacher' | 'Student';

interface SessionPayload {
  id: string;
  name: string;
  email?: string;
  role: Role;
  workspaceId: string;
  isTrial?: boolean;
  studentId?: string;
  teacherId?: string;
}

function getSecret() {
  return process.env.SESSION_SECRET || 'dev-secret-change-in-prod';
}

function verifySession(token?: string): SessionPayload | null {
  if (!token || !token.includes('.')) return null;
  const [data, sig] = token.split('.');
  if (!data || !sig) return null;
  const expected = crypto
    .createHmac('sha256', getSecret())
    .update(data)
    .digest('base64url');

  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length) return null;
  if (!crypto.timingSafeEqual(sigBuf, expBuf)) return null;

  try {
    return JSON.parse(Buffer.from(data, 'base64url').toString('utf8'));
  } catch {
    return null;
  }
}

function computeGrade(obtained: number, total: number): string {
  if (!total || total <= 0) return 'N/A';
  const pct = (obtained / total) * 100;
  if (pct >= 80) return 'A+';
  if (pct >= 70) return 'A';
  if (pct >= 60) return 'B';
  if (pct >= 50) return 'C';
  return 'F';
}

const ACTION_MODULE_MAP: Record<string, string> = {
  ADD_STUDENT: 'students',
  EDIT_STUDENT: 'students',
  DELETE_STUDENT: 'students',
  ADD_BATCH: 'batches',
  EDIT_BATCH: 'batches',
  ADD_TEACHER: 'teachers',
  EDIT_TEACHER: 'teachers',
  ADD_CHALLAN: 'fees',
  MARK_CHALLAN_PAID: 'fees',
  ADD_TEST: 'exams',
  ADD_SYLLABUS_TOPIC: 'syllabus',
  EDIT_SYLLABUS_TOPIC: 'syllabus',
  TOGGLE_SYLLABUS_TOPIC: 'syllabus',
  ADD_DOUBT: 'doubts',
  EDIT_DOUBT: 'doubts',
  REPLY_DOUBT: 'doubts',
  REQUEST_TEACHER_LEAVE: 'leaves',
  APPROVE_LEAVE: 'leaves',
};

const TEACHER_ALLOWED_ACTIONS = new Set([
  'EDIT_STUDENT',
  'ADD_SYLLABUS_TOPIC',
  'EDIT_SYLLABUS_TOPIC',
  'TOGGLE_SYLLABUS_TOPIC',
  'ADD_TEST',
  'REPLY_DOUBT',
  'REQUEST_TEACHER_LEAVE',
]);

const STUDENT_ALLOWED_ACTIONS = new Set(['ADD_DOUBT', 'EDIT_DOUBT']);

function resolveEnabledModules(doc: any, sys: any, wsId: string): string[] {
  if (Array.isArray(doc?.enabledModules)) {
    return doc.enabledModules;
  }
  const matchedClient = (sys?.clients || []).find(
    (c: any) => String(c.clientId) === String(wsId)
  );
  if (Array.isArray(matchedClient?.enabledModules)) {
    return matchedClient.enabledModules;
  }
  return [...DEFAULT_CLIENT_MODULES];
}

function sanitizeWorkspaceForRole(doc: any, session: SessionPayload | null, sys: any) {
  const plain = doc?.toObject ? doc.toObject() : { ...(doc || {}) };
  const wsId = plain.workspaceId || session?.workspaceId || 'trial_demo';
  const enabledModules = resolveEnabledModules(plain, sys, wsId);
  const role = session?.role;

  const base = {
    ...plain,
    enabledModules,
  };

  if (role === 'Student') {
    const matchStudent = (base.students || []).find(
      (s: any) =>
        (session?.studentId && String(s.id) === String(session.studentId)) ||
        (session?.email &&
          String(s.email || '').trim().toLowerCase() ===
            String(session.email).trim().toLowerCase()) ||
        (session?.name &&
          String(s.name || '').trim().toLowerCase() ===
            String(session.name).trim().toLowerCase())
    );

    const ownId = matchStudent?.id || session?.studentId || '';
    const ownName = matchStudent?.name || session?.name || 'Student';
    const ownBatch = matchStudent?.batch || '';

    return {
      ...base,
      students: matchStudent ? [matchStudent] : [],
      batches: ownBatch
        ? (base.batches || []).filter(
            (b: any) => String(b.name || '').toLowerCase() === String(ownBatch).toLowerCase()
          )
        : base.batches || [],
      teachers: [],
      leaves: [],
      challans: (base.challans || []).filter(
        (c: any) =>
          (ownId && String(c.studentId || '') === String(ownId)) ||
          String(c.studentName || '').trim().toLowerCase() ===
            String(ownName).trim().toLowerCase()
      ),
      tests: (base.tests || []).filter(
        (t: any) =>
          (ownId && String(t.studentId || '') === String(ownId)) ||
          String(t.studentName || '').trim().toLowerCase() ===
            String(ownName).trim().toLowerCase()
      ),
    };
  }

  if (role === 'Teacher') {
    const matchTeacher = (base.teachers || []).find(
      (t: any) =>
        (session?.teacherId && String(t.id) === String(session.teacherId)) ||
        (session?.email &&
          String(t.email || '').trim().toLowerCase() ===
            String(session.email).trim().toLowerCase()) ||
        (session?.name &&
          String(t.name || '').trim().toLowerCase() ===
            String(session.name).trim().toLowerCase())
    );

    const ownTeacherId = matchTeacher?.id || session?.teacherId || '';
    const ownTeacherName = matchTeacher?.name || session?.name || '';

    return {
      ...base,
      challans: [],
      teachers: matchTeacher ? [matchTeacher] : base.teachers || [],
      leaves: (base.leaves || []).filter(
        (lv: any) =>
          (!ownTeacherId && !ownTeacherName) ||
          (ownTeacherId && String(lv.teacherId || '') === String(ownTeacherId)) ||
          String(lv.teacherName || '').trim().toLowerCase() ===
            String(ownTeacherName).trim().toLowerCase()
      ),
    };
  }

  return base;
}

export async function GET(req: NextRequest) {
  try {
    await connectDB();
    const token = req.cookies.get('oc_session')?.value;
    const session = verifySession(token);

    if (!session) {
      return NextResponse.json({ ok: false, user: null }, { status: 401 });
    }

    const sys =
      (await SystemState.findOne({ key: 'global' })) || (await SystemState.findOne({}));
    const wsId = session.workspaceId || 'trial_demo';
    const matchedClient = (sys?.clients || []).find(
      (c: any) => String(c.clientId) === String(wsId)
    );
    const defaultMods = Array.isArray(matchedClient?.enabledModules)
      ? matchedClient.enabledModules
      : [...DEFAULT_CLIENT_MODULES];

    let wsDoc = await CoachingData.findOne({ workspaceId: wsId });
    if (!wsDoc) {
      wsDoc = await CoachingData.create({
        workspaceId: wsId,
        tenantId: wsId,
        instituteName: matchedClient?.instituteName || session.name || 'Coaching Academy',
        planName: matchedClient?.planName || (session.isTrial ? '4-Day Trial' : 'Pro Coaching'),
        studentLimit: Number(matchedClient?.studentLimit || (session.isTrial ? 150 : 300)),
        isTrial: Boolean(session.isTrial),
        enabledModules: defaultMods,
      });
    }

    return NextResponse.json({
      ok: true,
      user: session,
      data: sanitizeWorkspaceForRole(wsDoc, session, sys),
      announcements: sys?.announcements || [],
    });
  } catch (err: any) {
    console.error('COACHING_GET_ERROR:', err);
    return NextResponse.json(
      { ok: false, message: err?.message || 'Failed to load workspace' },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    await connectDB();
    const token = req.cookies.get('oc_session')?.value;
    const session = verifySession(token);
    const body = await req.json();
    const action = String(body?.action || '');
    const payload = body?.payload || {};

    const workspaceId = String(session?.workspaceId || payload?.workspaceId || 'trial_demo');

    if (session?.role === 'Teacher' && !TEACHER_ALLOWED_ACTIONS.has(action)) {
      return NextResponse.json(
        { ok: false, message: 'Teachers do not have permission for this action.' },
        { status: 403 }
      );
    }

    if (session?.role === 'Student' && !STUDENT_ALLOWED_ACTIONS.has(action)) {
      return NextResponse.json(
        { ok: false, message: 'Students do not have permission for this action.' },
        { status: 403 }
      );
    }

    const sys =
      (await SystemState.findOne({ key: 'global' })) || (await SystemState.findOne({}));
    const matchedClient = (sys?.clients || []).find(
      (c: any) => String(c.clientId) === String(workspaceId)
    );
    const defaultMods = Array.isArray(matchedClient?.enabledModules)
      ? matchedClient.enabledModules
      : [...DEFAULT_CLIENT_MODULES];

    let doc = await CoachingData.findOne({ workspaceId });
    if (!doc) {
      doc = await CoachingData.create({
        workspaceId,
        tenantId: workspaceId,
        instituteName: matchedClient?.instituteName || session?.name || 'Coaching Academy',
        planName: matchedClient?.planName || '4-Day Trial',
        studentLimit: Number(matchedClient?.studentLimit || 150),
        enabledModules: defaultMods,
      });
    }

    const activeModules = resolveEnabledModules(doc, sys, workspaceId);
    const requiredModule = ACTION_MODULE_MAP[action];
    if (requiredModule && !activeModules.includes(requiredModule)) {
      return NextResponse.json(
        {
          ok: false,
          message: `Module "${requiredModule}" is not enabled for this workspace.`,
        },
        { status: 403 }
      );
    }

    doc.students = Array.isArray(doc.students) ? doc.students : [];
    doc.batches = Array.isArray(doc.batches) ? doc.batches : [];
    doc.teachers = Array.isArray(doc.teachers) ? doc.teachers : [];
    doc.challans = Array.isArray(doc.challans) ? doc.challans : [];
    doc.tests = Array.isArray(doc.tests) ? doc.tests : [];
    doc.syllabus = Array.isArray(doc.syllabus) ? doc.syllabus : [];
    doc.doubts = Array.isArray(doc.doubts) ? doc.doubts : [];
    doc.leaves = Array.isArray(doc.leaves) ? doc.leaves : [];

    if (action === 'ADD_STUDENT') {
      const stuId = payload.id || `stu_${Date.now()}`;
      const cleanEmail = String(payload.email || '')
        .trim()
        .toLowerCase();
      const cleanPass = String(payload.password || '123456').trim() || '123456';

      doc.students.push({
        id: stuId,
        name: String(payload.name || '').trim(),
        fatherName: String(payload.fatherName || '').trim(),
        email: cleanEmail,
        password: cleanPass,
        batch: String(payload.batch || '10th Science').trim(),
        phone: String(payload.phone || '').trim(),
        absentCount: 0,
        todayAttendance: 'Present',
      });
      doc.markModified('students');

      if (cleanEmail) {
        await User.findOneAndUpdate(
          { email: cleanEmail },
          {
            $set: {
              name: String(payload.name || cleanEmail).trim(),
              email: cleanEmail,
              password: cleanPass,
              role: 'Student',
              workspaceId,
              studentId: stuId,
            },
          },
          { upsert: true }
        ).catch(() => {});
      }
    } else if (action === 'EDIT_STUDENT') {
      doc.students = doc.students.map((s: any) =>
        String(s.id) === String(payload.id)
          ? {
              ...s,
              ...(payload.name !== undefined ? { name: payload.name } : {}),
              ...(payload.fatherName !== undefined ? { fatherName: payload.fatherName } : {}),
              ...(payload.batch !== undefined ? { batch: payload.batch } : {}),
              ...(payload.phone !== undefined ? { phone: payload.phone } : {}),
              ...(payload.todayAttendance !== undefined
                ? { todayAttendance: payload.todayAttendance }
                : {}),
              ...(payload.absentCount !== undefined
                ? { absentCount: Number(payload.absentCount) }
                : {}),
            }
          : s
      );
      doc.markModified('students');
    } else if (action === 'DELETE_STUDENT') {
      const target = doc.students.find((s: any) => String(s.id) === String(payload.id));
      doc.students = doc.students.filter((s: any) => String(s.id) !== String(payload.id));
      doc.markModified('students');
      if (target?.email) {
        await User.deleteOne({
          email: String(target.email).trim().toLowerCase(),
          role: 'Student',
          workspaceId,
        }).catch(() => {});
      }
    } else if (action === 'ADD_BATCH') {
      doc.batches.push({
        id: payload.id || `bat_${Date.now()}`,
        name: String(payload.name || '').trim(),
        teacherId: payload.teacherId || '',
        teacher: String(payload.teacher || '').trim(),
        schedule: String(payload.schedule || '').trim(),
        fee: Number(payload.fee || 0),
      });
      doc.markModified('batches');
    } else if (action === 'EDIT_BATCH') {
      doc.batches = doc.batches.map((b: any) =>
        String(b.id) === String(payload.id)
          ? {
              ...b,
              name: String(payload.name ?? b.name ?? '').trim(),
              teacherId: payload.teacherId ?? b.teacherId ?? '',
              teacher: String(payload.teacher ?? b.teacher ?? '').trim(),
              schedule: String(payload.schedule ?? b.schedule ?? '').trim(),
              fee: Number(payload.fee ?? b.fee ?? 0),
            }
          : b
      );
      doc.markModified('batches');
    } else if (action === 'ADD_TEACHER') {
      const tchId = payload.id || `tch_${Date.now()}`;
      const cleanEmail = String(payload.email || '')
        .trim()
        .toLowerCase();
      const cleanPass = String(payload.password || 'teacher123').trim() || 'teacher123';

      doc.teachers.push({
        id: tchId,
        name: String(payload.name || '').trim(),
        subject: String(payload.subject || '').trim(),
        phone: String(payload.phone || '').trim(),
        email: cleanEmail,
        password: cleanPass,
        salary: Number(payload.salary || 0),
      });
      doc.markModified('teachers');

      if (cleanEmail) {
        await User.findOneAndUpdate(
          { email: cleanEmail },
          {
            $set: {
              name: String(payload.name || cleanEmail).trim(),
              email: cleanEmail,
              password: cleanPass,
              role: 'Teacher',
              workspaceId,
              teacherId: tchId,
            },
          },
          { upsert: true }
        ).catch(() => {});
      }
    } else if (action === 'EDIT_TEACHER') {
      doc.teachers = doc.teachers.map((t: any) =>
        String(t.id) === String(payload.id)
          ? {
              ...t,
              name: String(payload.name ?? t.name ?? '').trim(),
              subject: String(payload.subject ?? t.subject ?? '').trim(),
              phone: String(payload.phone ?? t.phone ?? '').trim(),
              salary: Number(payload.salary ?? t.salary ?? 0),
            }
          : t
      );
      doc.markModified('teachers');
    } else if (action === 'ADD_CHALLAN') {
      doc.challans.push({
        id: payload.id || `fee_${Date.now()}`,
        studentId: payload.studentId || '',
        studentName: String(payload.studentName || 'Student').trim(),
        month: String(payload.month || '').trim(),
        amount: Number(payload.amount || 0),
        dueDate: String(payload.dueDate || '').trim(),
        status: payload.status || 'Pending',
      });
      doc.markModified('challans');
    } else if (action === 'MARK_CHALLAN_PAID') {
      doc.challans = doc.challans.map((c: any) =>
        String(c.id) === String(payload.id) ? { ...c, status: 'Paid' } : c
      );
      doc.markModified('challans');
    } else if (action === 'ADD_TEST') {
      const obt = Number(payload.obtainedMarks || 0);
      const tot = Number(payload.totalMarks || 100);
      doc.tests.push({
        id: payload.id || `tst_${Date.now()}`,
        title: String(payload.title || '').trim(),
        subject: String(payload.subject || '').trim(),
        studentId: payload.studentId || '',
        studentName: String(payload.studentName || 'Student').trim(),
        obtainedMarks: obt,
        totalMarks: tot,
        grade: computeGrade(obt, tot),
      });
      doc.markModified('tests');
    } else if (action === 'ADD_SYLLABUS_TOPIC') {
      doc.syllabus.push({
        id: payload.id || `syl_${Date.now()}`,
        subject: String(payload.subject || '').trim(),
        chapter: String(payload.chapter || '').trim(),
        topic: String(payload.topic || '').trim(),
        completed: Boolean(payload.completed),
      });
      doc.markModified('syllabus');
    } else if (action === 'EDIT_SYLLABUS_TOPIC') {
      doc.syllabus = doc.syllabus.map((item: any) =>
        String(item.id) === String(payload.id)
          ? {
              ...item,
              subject: String(payload.subject ?? item.subject ?? '').trim(),
              chapter: String(payload.chapter ?? item.chapter ?? '').trim(),
              topic: String(payload.topic ?? item.topic ?? '').trim(),
            }
          : item
      );
      doc.markModified('syllabus');
    } else if (action === 'TOGGLE_SYLLABUS_TOPIC') {
      doc.syllabus = doc.syllabus.map((item: any) =>
        String(item.id) === String(payload.id) ? { ...item, completed: !item.completed } : item
      );
      doc.markModified('syllabus');
    } else if (action === 'ADD_DOUBT') {
      doc.doubts.push({
        id: payload.id || `dbt_${Date.now()}`,
        subject: String(payload.subject || '').trim(),
        question: String(payload.question || '').trim(),
        askedBy: session?.name || payload.askedBy || 'Student',
        reply: '',
      });
      doc.markModified('doubts');
    } else if (action === 'EDIT_DOUBT') {
      doc.doubts = doc.doubts.map((db: any) =>
        String(db.id) === String(payload.id)
          ? {
              ...db,
              subject: String(payload.subject ?? db.subject ?? '').trim(),
              question: String(payload.question ?? db.question ?? '').trim(),
            }
          : db
      );
      doc.markModified('doubts');
    } else if (action === 'REPLY_DOUBT') {
      doc.doubts = doc.doubts.map((db: any) =>
        String(db.id) === String(payload.id)
          ? { ...db, reply: String(payload.reply || '').trim() }
          : db
      );
      doc.markModified('doubts');
    } else if (action === 'REQUEST_TEACHER_LEAVE') {
      doc.leaves.push({
        id: payload.id || `lv_${Date.now()}`,
        teacherId: payload.teacherId || session?.teacherId || '',
        teacherName: String(payload.teacherName || session?.name || 'Teacher').trim(),
        date: String(payload.date || '').trim(),
        reason: String(payload.reason || '').trim(),
        status: 'Pending',
      });
      doc.markModified('leaves');
    } else if (action === 'APPROVE_LEAVE') {
      doc.leaves = doc.leaves.map((lv: any) =>
        String(lv.id) === String(payload.id) ? { ...lv, status: 'Approved' } : lv
      );
      doc.markModified('leaves');
    } else if (action === 'REQUEST_UPGRADE') {
      const nextPlan = String(payload.planName || doc.planName || 'Pro Coaching');
      const nextIsTrial = /trial/i.test(nextPlan);
      doc.planName = nextPlan;
      doc.studentLimit = Number(payload.studentLimit || doc.studentLimit || 300);
      doc.isTrial = nextIsTrial;
    }

    await doc.save();

    return NextResponse.json({
      ok: true,
      data: sanitizeWorkspaceForRole(doc, session, sys),
    });
  } catch (err: any) {
    console.error('COACHING_POST_ERROR:', err);
    return NextResponse.json(
      { ok: false, message: err?.message || 'Failed to save action' },
      { status: 500 }
    );
  }
}