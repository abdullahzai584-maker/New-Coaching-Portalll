import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import CoachingData from '@/models/CoachingData';
import SystemState from '@/models/SystemState';
import User from '@/models/User';
import { DEFAULT_CLIENT_MODULES } from '@/app/api/owner/route';
import {
  sessionFromRequest,
  unauthorized,
  badRequest,
  forbidden,
  safeError,
  hashPassword,
  type SessionPayload,
} from '@/lib/security';
import { coachingSchema, cleanText, cleanEmail, cleanNumber } from '@/lib/validation';
import { ensureTrialDemoSeed } from '@/lib/demo';

function stripSecrets(value: any): any {
  if (Array.isArray(value)) return value.map(stripSecrets);
  if (value && typeof value === 'object') {
    const out: Record<string, any> = {};
    for (const [key, val] of Object.entries(value)) {
      if (key === 'password' || key === 'ownerPass' || key === 'ownerPassHash') continue;
      out[key] = stripSecrets(val);
    }
    return out;
  }
  return value;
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
    const session = sessionFromRequest(req);
    if (!session) return unauthorized();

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
        planName: matchedClient?.planName || (session.isTrial ? '2-Day Trial' : 'Pro Coaching'),
        studentLimit: Number(matchedClient?.studentLimit || (session.isTrial ? 150 : 300)),
        isTrial: Boolean(session.isTrial),
        enabledModules: defaultMods,
      });
    }

    // Trial/demo accounts always have demo data; normal users are never seeded.
    await ensureTrialDemoSeed(wsDoc, Boolean(session.isTrial));

    return NextResponse.json({
      ok: true,
      user: stripSecrets(session),
      data: stripSecrets(sanitizeWorkspaceForRole(wsDoc, session, sys)),
      announcements: sys?.announcements || [],
    });
  } catch (err) {
    return safeError('COACHING_GET_ERROR:', err);
  }
}

export async function POST(req: NextRequest) {
  try {
    await connectDB();
    const session = sessionFromRequest(req);
    if (!session) return unauthorized();

    const parsed = coachingSchema.safeParse(await req.json());
    if (!parsed.success) return badRequest('Invalid request.');
    const action = parsed.data.action;
    const payload = (parsed.data.payload || {}) as Record<string, unknown>;

    // Tenant id always comes from the verified session, never from the client.
    const workspaceId = session.workspaceId;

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
        planName: matchedClient?.planName || '2-Day Trial',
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
      const stuName = cleanText(payload.name, 120);
      if (!stuName) return badRequest('Student name is required.');
      const cleanPass = cleanText(payload.password, 200);
      if (cleanPass.length < 6) return badRequest('Password must be at least 6 characters.');
      const rawEmail = cleanText(payload.email, 254);
      const stuEmail = cleanEmail(rawEmail);
      if (rawEmail && !stuEmail) return badRequest('Student email is invalid.');
      const stuPhone = cleanText(payload.phone, 20);
      if (stuPhone && !/^[0-9+\-() ]{7,20}$/.test(stuPhone)) {
        return badRequest('Student phone number is invalid.');
      }
      const stuId = `stu_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
      const passwordHash = await hashPassword(cleanPass);

      doc.students.push({
        id: stuId,
        name: stuName,
        fatherName: cleanText(payload.fatherName, 120),
        email: stuEmail,
        password: passwordHash,
        batch: cleanText(payload.batch, 80) || '10th Science',
        phone: stuPhone,
        absentCount: 0,
        todayAttendance: 'Present',
      });
      doc.markModified('students');

      if (stuEmail) {
        try {
          await User.findOneAndUpdate(
            { email: stuEmail },
            {
              $set: {
                name: stuName,
                email: stuEmail,
                password: passwordHash,
                role: 'Student',
                workspaceId,
                studentId: stuId,
              },
            },
            { upsert: true }
          );
        } catch (e: any) {
          if (e?.code === 11000) return badRequest('This email is already in use.');
          throw e;
        }
      }
    } else if (action === 'EDIT_STUDENT') {
      const stuId = cleanText(payload.id, 80);
      if (!stuId) return badRequest('Student id is required.');
      const target = doc.students.find((s: any) => String(s.id) === stuId);
      if (!target) return badRequest('Student not found.');

      if (payload.name !== undefined && !cleanText(payload.name, 120)) {
        return badRequest('Student name cannot be empty.');
      }
      if (
        payload.todayAttendance !== undefined &&
        !['Present', 'Absent'].includes(String(payload.todayAttendance))
      ) {
        return badRequest('Attendance must be Present or Absent.');
      }

      const nextEmailRaw = payload.email !== undefined ? cleanText(payload.email, 254) : undefined;
      const nextEmail = nextEmailRaw !== undefined ? cleanEmail(nextEmailRaw) : undefined;
      if (nextEmailRaw && !nextEmail) return badRequest('Student email is invalid.');
      const newPassword = cleanText(payload.newPassword, 200);
      if (newPassword && newPassword.length < 6) {
        return badRequest('Password must be at least 6 characters.');
      }

      doc.students = doc.students.map((s: any) => {
        if (String(s.id) !== stuId) return s;
        const nextAttendance =
          payload.todayAttendance !== undefined ? String(payload.todayAttendance) : s.todayAttendance;
        const becameAbsent = nextAttendance === 'Absent' && s.todayAttendance !== 'Absent';
        return {
          ...s,
          ...(payload.name !== undefined ? { name: cleanText(payload.name, 120) } : {}),
          ...(payload.fatherName !== undefined
            ? { fatherName: cleanText(payload.fatherName, 120) }
            : {}),
          ...(payload.batch !== undefined ? { batch: cleanText(payload.batch, 80) } : {}),
          ...(payload.phone !== undefined ? { phone: cleanText(payload.phone, 20) } : {}),
          ...(nextEmail !== undefined ? { email: nextEmail } : {}),
          todayAttendance: nextAttendance,
          // Server-derived, atomic: count a new absence only on the transition.
          absentCount: Number(s.absentCount || 0) + (becameAbsent ? 1 : 0),
        };
      });
      doc.markModified('students');

      if (target?.email || nextEmail !== undefined || newPassword) {
        const userEmail = nextEmail !== undefined ? nextEmail : String(target?.email || '').toLowerCase();
        if (userEmail) {
          try {
            const update: Record<string, unknown> = {};
            if (nextEmail !== undefined) update.email = nextEmail;
            if (newPassword) update.password = await hashPassword(newPassword);
            if (payload.name !== undefined) update.name = cleanText(payload.name, 120);
            if (Object.keys(update).length > 0) {
              await User.updateOne({ email: String(target?.email || '').toLowerCase(), role: 'Student' }, { $set: update });
            }
          } catch (e: any) {
            if (e?.code === 11000) return badRequest('This email is already in use.');
            throw e;
          }
        }
      }
    } else if (action === 'DELETE_STUDENT') {
      const stuId = cleanText(payload.id, 80);
      if (!stuId) return badRequest('Student id is required.');
      const target = doc.students.find((s: any) => String(s.id) === stuId);
      if (!target) return badRequest('Student not found.');

      doc.students = doc.students.filter((s: any) => String(s.id) !== stuId);
      doc.markModified('students');
      await doc.save();

      if (target?.email) {
        try {
          await User.deleteOne({
            email: String(target.email).trim().toLowerCase(),
            role: 'Student',
            workspaceId,
          });
        } catch (e) {
          console.error('DELETE_STUDENT_USER_ERROR:', e);
          return NextResponse.json({
            ok: true,
            warning: 'Student removed, but its login account could not be deleted. Please retry.',
            data: stripSecrets(sanitizeWorkspaceForRole(doc, session, sys)),
          });
        }
      }
    } else if (action === 'ADD_BATCH') {
      const batchName = cleanText(payload.name, 120);
      if (!batchName) return badRequest('Batch name is required.');
      const batchTeacherId = cleanText(payload.teacherId, 80);
      if (batchTeacherId && !doc.teachers.some((t: any) => String(t.id) === batchTeacherId)) {
        return badRequest('Selected teacher does not exist.');
      }
      doc.batches.push({
        id: `bat_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
        name: batchName,
        teacherId: batchTeacherId,
        teacher: cleanText(payload.teacher, 120),
        schedule: cleanText(payload.schedule, 200),
        fee: cleanNumber(payload.fee, 0, 10_000_000),
      });
      doc.markModified('batches');
    } else if (action === 'EDIT_BATCH') {
      const batchId = cleanText(payload.id, 80);
      if (!batchId) return badRequest('Batch id is required.');
      if (!doc.batches.some((b: any) => String(b.id) === batchId)) {
        return badRequest('Batch not found.');
      }
      if (payload.name !== undefined && !cleanText(payload.name, 120)) {
        return badRequest('Batch name cannot be empty.');
      }
      doc.batches = doc.batches.map((b: any) => {
        if (String(b.id) !== batchId) return b;
        // Only override keys actually provided; never blank existing values.
        const next: any = { ...b };
        if (payload.name !== undefined) next.name = cleanText(payload.name, 120);
        if (payload.teacherId !== undefined && cleanText(payload.teacherId, 80)) {
          next.teacherId = cleanText(payload.teacherId, 80);
        }
        if (payload.teacher !== undefined && cleanText(payload.teacher, 120)) {
          next.teacher = cleanText(payload.teacher, 120);
        }
        if (payload.schedule !== undefined) next.schedule = cleanText(payload.schedule, 200);
        if (payload.fee !== undefined && Number.isFinite(Number(payload.fee))) {
          next.fee = cleanNumber(payload.fee, 0, 10_000_000);
        }
        return next;
      });
      doc.markModified('batches');
    } else if (action === 'ADD_TEACHER') {
      const cleanPass = cleanText(payload.password, 200);
      if (cleanPass.length < 6) return badRequest('Password must be at least 6 characters.');
      const tchId = `tch_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
      const tchEmail = cleanEmail(payload.email);
      const passwordHash = await hashPassword(cleanPass);

      doc.teachers.push({
        id: tchId,
        name: cleanText(payload.name, 120),
        subject: cleanText(payload.subject, 80),
        phone: cleanText(payload.phone, 40),
        email: tchEmail,
        password: passwordHash,
        salary: cleanNumber(payload.salary, 0, 10_000_000),
      });
      doc.markModified('teachers');

      if (tchEmail) {
        try {
          await User.findOneAndUpdate(
            { email: tchEmail },
            {
              $set: {
                name: cleanText(payload.name, 120) || tchEmail,
                email: tchEmail,
                password: passwordHash,
                role: 'Teacher',
                workspaceId,
                teacherId: tchId,
              },
            },
            { upsert: true }
          );
        } catch (e: any) {
          if (e?.code === 11000) return badRequest('This email is already in use.');
          throw e;
        }
      }
    } else if (action === 'EDIT_TEACHER') {
      const tchId = cleanText(payload.id, 80);
      if (!tchId) return badRequest('Teacher id is required.');
      if (!doc.teachers.some((t: any) => String(t.id) === tchId)) {
        return badRequest('Teacher not found.');
      }
      if (payload.name !== undefined && !cleanText(payload.name, 120)) {
        return badRequest('Teacher name cannot be empty.');
      }
      doc.teachers = doc.teachers.map((t: any) =>
        String(t.id) === tchId
          ? {
              ...t,
              ...(payload.name !== undefined ? { name: cleanText(payload.name, 120) } : {}),
              ...(payload.subject !== undefined ? { subject: cleanText(payload.subject, 80) } : {}),
              ...(payload.phone !== undefined ? { phone: cleanText(payload.phone, 20) } : {}),
              ...(payload.salary !== undefined && Number.isFinite(Number(payload.salary))
                ? { salary: cleanNumber(payload.salary, 0, 10_000_000) }
                : {}),
            }
          : t
      );
      doc.markModified('teachers');
    } else if (action === 'ADD_CHALLAN') {
      const challanMonth = cleanText(payload.month, 40);
      if (!challanMonth) return badRequest('Fee month is required.');
      const challanStudentId = cleanText(payload.studentId, 80);
      if (challanStudentId && !doc.students.some((s: any) => String(s.id) === challanStudentId)) {
        return badRequest('Selected student does not exist.');
      }
      const challanDue = cleanText(payload.dueDate, 40);
      if (challanDue && !/^\d{4}-\d{2}-\d{2}$/.test(challanDue)) {
        return badRequest('Due date must be YYYY-MM-DD.');
      }
      doc.challans.push({
        id: `fee_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
        studentId: challanStudentId,
        studentName: cleanText(payload.studentName, 120) || 'Student',
        month: challanMonth,
        amount: cleanNumber(payload.amount, 0, 100_000_000),
        dueDate: challanDue,
        // Status is always Pending on creation; only MARK_CHALLAN_PAID sets Paid.
        status: 'Pending',
      });
      doc.markModified('challans');
    } else if (action === 'MARK_CHALLAN_PAID') {
      const challanId = cleanText(payload.id, 80);
      if (!challanId) return badRequest('Challan id is required.');
      if (!doc.challans.some((c: any) => String(c.id) === challanId)) {
        return badRequest('Challan not found.');
      }
      doc.challans = doc.challans.map((c: any) =>
        String(c.id) === challanId ? { ...c, status: 'Paid' } : c
      );
      doc.markModified('challans');
    } else if (action === 'ADD_TEST') {
      const testTitle = cleanText(payload.title, 120);
      if (!testTitle) return badRequest('Test title is required.');
      const obt = cleanNumber(payload.obtainedMarks, 0, 100000);
      const tot = cleanNumber(payload.totalMarks, 1, 100000) || 100;
      if (obt > tot) return badRequest('Obtained marks cannot be greater than total marks.');
      const testStudentId = cleanText(payload.studentId, 80);
      if (testStudentId && !doc.students.some((s: any) => String(s.id) === testStudentId)) {
        return badRequest('Selected student does not exist.');
      }
      doc.tests.push({
        id: `tst_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
        title: testTitle,
        subject: cleanText(payload.subject, 80),
        studentId: testStudentId,
        studentName: cleanText(payload.studentName, 120) || 'Student',
        obtainedMarks: obt,
        totalMarks: tot,
        grade: computeGrade(obt, tot),
      });
      doc.markModified('tests');
    } else if (action === 'ADD_SYLLABUS_TOPIC') {
      const sylTopic = cleanText(payload.topic, 200);
      if (!sylTopic) return badRequest('Topic is required.');
      doc.syllabus.push({
        id: `syl_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
        subject: cleanText(payload.subject, 80),
        chapter: cleanText(payload.chapter, 120),
        topic: sylTopic,
        completed: Boolean(payload.completed),
      });
      doc.markModified('syllabus');
    } else if (action === 'EDIT_SYLLABUS_TOPIC') {
      const sylId = cleanText(payload.id, 80);
      if (!sylId) return badRequest('Syllabus topic id is required.');
      if (!doc.syllabus.some((item: any) => String(item.id) === sylId)) {
        return badRequest('Syllabus topic not found.');
      }
      doc.syllabus = doc.syllabus.map((item: any) =>
        String(item.id) === sylId
          ? {
              ...item,
              subject: cleanText(payload.subject ?? item.subject, 80),
              chapter: cleanText(payload.chapter ?? item.chapter, 120),
              topic: cleanText(payload.topic ?? item.topic, 200),
            }
          : item
      );
      doc.markModified('syllabus');
    } else if (action === 'TOGGLE_SYLLABUS_TOPIC') {
      const sylId = cleanText(payload.id, 80);
      if (!sylId) return badRequest('Syllabus topic id is required.');
      if (!doc.syllabus.some((item: any) => String(item.id) === sylId)) {
        return badRequest('Syllabus topic not found.');
      }
      doc.syllabus = doc.syllabus.map((item: any) =>
        String(item.id) === sylId ? { ...item, completed: !item.completed } : item
      );
      doc.markModified('syllabus');
    } else if (action === 'ADD_DOUBT') {
      const doubtQuestion = cleanText(payload.question, 2000);
      if (!doubtQuestion) return badRequest('Question is required.');
      doc.doubts.push({
        id: `dbt_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
        subject: cleanText(payload.subject, 80),
        question: doubtQuestion,
        askedBy: cleanText(session?.name, 120) || 'Student',
        askedById: session?.id || '',
        reply: '',
      });
      doc.markModified('doubts');
    } else if (action === 'EDIT_DOUBT') {
      const doubtId = cleanText(payload.id, 80);
      if (!doubtId) return badRequest('Doubt id is required.');
      const target = doc.doubts.find((db: any) => String(db.id) === doubtId);
      if (!target) return badRequest('Doubt not found.');
      if (session.role === 'Student') {
        const owns =
          (target.askedById && String(target.askedById) === String(session.id)) ||
          String(target.askedBy || '').trim().toLowerCase() ===
            String(session.name || '').trim().toLowerCase();
        if (!owns) return forbidden('You can only edit your own doubts.');
      }
      if (payload.question !== undefined && !cleanText(payload.question, 2000)) {
        return badRequest('Question cannot be empty.');
      }
      doc.doubts = doc.doubts.map((db: any) =>
        String(db.id) === doubtId
          ? {
              ...db,
              subject: cleanText(payload.subject ?? db.subject, 80),
              question: cleanText(payload.question ?? db.question, 2000),
            }
          : db
      );
      doc.markModified('doubts');
    } else if (action === 'REPLY_DOUBT') {
      const doubtId = cleanText(payload.id, 80);
      if (!doubtId) return badRequest('Doubt id is required.');
      if (!doc.doubts.some((db: any) => String(db.id) === doubtId)) {
        return badRequest('Doubt not found.');
      }
      doc.doubts = doc.doubts.map((db: any) =>
        String(db.id) === doubtId
          ? { ...db, reply: cleanText(payload.reply, 2000) }
          : db
      );
      doc.markModified('doubts');
    } else if (action === 'REQUEST_TEACHER_LEAVE') {
      const leaveReason = cleanText(payload.reason, 1000);
      if (!leaveReason) return badRequest('Leave reason is required.');
      const leaveDate = cleanText(payload.date, 40);
      if (leaveDate && !/^\d{4}-\d{2}-\d{2}$/.test(leaveDate)) {
        return badRequest('Leave date must be YYYY-MM-DD.');
      }
      const leaveTeacherId = cleanText(payload.teacherId || session?.teacherId, 80);
      if (leaveTeacherId && !doc.teachers.some((t: any) => String(t.id) === leaveTeacherId)) {
        return badRequest('Teacher does not exist.');
      }
      doc.leaves.push({
        id: `lv_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
        teacherId: leaveTeacherId,
        teacherName: cleanText(payload.teacherName || session?.name, 120) || 'Teacher',
        date: leaveDate,
        reason: leaveReason,
        status: 'Pending',
      });
      doc.markModified('leaves');
    } else if (action === 'APPROVE_LEAVE') {
      const leaveId = cleanText(payload.id, 80);
      if (!leaveId) return badRequest('Leave id is required.');
      const targetLeave = doc.leaves.find((lv: any) => String(lv.id) === leaveId);
      if (!targetLeave) return badRequest('Leave not found.');
      if (targetLeave.status !== 'Pending') {
        return NextResponse.json(
          { ok: false, message: 'This leave is already processed.' },
          { status: 409 }
        );
      }
      doc.leaves = doc.leaves.map((lv: any) =>
        String(lv.id) === leaveId ? { ...lv, status: 'Approved' } : lv
      );
      doc.markModified('leaves');
    } else if (action === 'REQUEST_UPGRADE') {
      const prevPlan = doc.planName;
      const nextPlan = cleanText(payload.planName || doc.planName, 80) || 'Pro Coaching';
      const allowedPlans = ['Starter Coaching', 'Pro Coaching', 'Enterprise Campus'];
      if (!allowedPlans.includes(nextPlan) && !/trial/i.test(nextPlan)) {
        return badRequest('Invalid plan selected.');
      }
      const nextIsTrial = /trial/i.test(nextPlan);
      doc.planName = nextPlan;
      doc.studentLimit = cleanNumber(payload.studentLimit || doc.studentLimit, 1, 100000) || 300;
      doc.isTrial = nextIsTrial;

      await doc.save();

      // Notify platform owner on WhatsApp + audit (billing/admin action).
      try {
        const { buildPlanWhatsAppMessage, whatsAppClickUrl, sendWhatsAppAuto, OWNER_WHATSAPP_NUMBER } =
          await import('@/lib/whatsapp');
        const message = buildPlanWhatsAppMessage({
          instituteName: doc.instituteName,
          contactEmail: session.email,
          planName: nextPlan,
          studentLimit: doc.studentLimit,
          currentPlan: prevPlan,
          workspaceId,
        });
        const whatsappUrl = whatsAppClickUrl(message, OWNER_WHATSAPP_NUMBER);
        const auto = await sendWhatsAppAuto(message, OWNER_WHATSAPP_NUMBER);
        const { recordAudit } = await import('@/lib/audit');
        await recordAudit({
          institutionId: workspaceId,
          userId: session.id,
          actor: session.name,
          role: session.role,
          action: 'REQUEST_UPGRADE',
          resourceType: 'plan',
          resourceId: nextPlan,
          success: true,
          metadata: { planName: nextPlan, studentLimit: doc.studentLimit, whatsappSent: auto.sent, provider: auto.provider },
        });

        return NextResponse.json({
          ok: true,
          data: stripSecrets(sanitizeWorkspaceForRole(doc, session, sys)),
          whatsapp: { sent: auto.sent, provider: auto.provider, url: whatsappUrl, message },
        });
      } catch {
        // notification must never break the action
      }
    }

    await doc.save();

    return NextResponse.json({
      ok: true,
      data: stripSecrets(sanitizeWorkspaceForRole(doc, session, sys)),
    });
  } catch (err) {
    return safeError('COACHING_POST_ERROR:', err);
  }
}