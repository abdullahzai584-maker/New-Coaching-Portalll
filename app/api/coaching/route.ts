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
      const cleanPass = cleanText(payload.password, 200);
      if (cleanPass.length < 6) return badRequest('Password must be at least 6 characters.');
      const stuId = `stu_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
      const stuEmail = cleanEmail(payload.email);
      const passwordHash = await hashPassword(cleanPass);

      doc.students.push({
        id: stuId,
        name: cleanText(payload.name, 120),
        fatherName: cleanText(payload.fatherName, 120),
        email: stuEmail,
        password: passwordHash,
        batch: cleanText(payload.batch, 80) || '10th Science',
        phone: cleanText(payload.phone, 40),
        absentCount: 0,
        todayAttendance: 'Present',
      });
      doc.markModified('students');

      if (stuEmail) {
        await User.findOneAndUpdate(
          { email: stuEmail },
          {
            $set: {
              name: cleanText(payload.name, 120) || stuEmail,
              email: stuEmail,
              password: passwordHash,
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
              ...(payload.name !== undefined ? { name: cleanText(payload.name, 120) } : {}),
              ...(payload.fatherName !== undefined
                ? { fatherName: cleanText(payload.fatherName, 120) }
                : {}),
              ...(payload.batch !== undefined ? { batch: cleanText(payload.batch, 80) } : {}),
              ...(payload.phone !== undefined ? { phone: cleanText(payload.phone, 40) } : {}),
              ...(payload.todayAttendance !== undefined
                ? { todayAttendance: cleanText(payload.todayAttendance, 20) }
                : {}),
              ...(payload.absentCount !== undefined
                ? { absentCount: cleanNumber(payload.absentCount, 0, 10000) }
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
        id: `bat_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
        name: cleanText(payload.name, 120),
        teacherId: cleanText(payload.teacherId, 80),
        teacher: cleanText(payload.teacher, 120),
        schedule: cleanText(payload.schedule, 200),
        fee: cleanNumber(payload.fee, 0, 10_000_000),
      });
      doc.markModified('batches');
    } else if (action === 'EDIT_BATCH') {
      doc.batches = doc.batches.map((b: any) =>
        String(b.id) === String(payload.id)
          ? {
              ...b,
              name: cleanText(payload.name ?? b.name, 120),
              teacherId: cleanText(payload.teacherId ?? b.teacherId, 80),
              teacher: cleanText(payload.teacher ?? b.teacher, 120),
              schedule: cleanText(payload.schedule ?? b.schedule, 200),
              fee: cleanNumber(payload.fee ?? b.fee, 0, 10_000_000),
            }
          : b
      );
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
        id: `fee_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
        studentId: cleanText(payload.studentId, 80),
        studentName: cleanText(payload.studentName, 120) || 'Student',
        month: cleanText(payload.month, 40),
        amount: cleanNumber(payload.amount, 0, 100_000_000),
        dueDate: cleanText(payload.dueDate, 40),
        status: cleanText(payload.status, 20) || 'Pending',
      });
      doc.markModified('challans');
    } else if (action === 'MARK_CHALLAN_PAID') {
      doc.challans = doc.challans.map((c: any) =>
        String(c.id) === String(payload.id) ? { ...c, status: 'Paid' } : c
      );
      doc.markModified('challans');
    } else if (action === 'ADD_TEST') {
      const obt = cleanNumber(payload.obtainedMarks, 0, 100000);
      const tot = cleanNumber(payload.totalMarks, 1, 100000) || 100;
      doc.tests.push({
        id: `tst_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
        title: cleanText(payload.title, 120),
        subject: cleanText(payload.subject, 80),
        studentId: cleanText(payload.studentId, 80),
        studentName: cleanText(payload.studentName, 120) || 'Student',
        obtainedMarks: obt,
        totalMarks: tot,
        grade: computeGrade(obt, tot),
      });
      doc.markModified('tests');
    } else if (action === 'ADD_SYLLABUS_TOPIC') {
      doc.syllabus.push({
        id: `syl_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
        subject: cleanText(payload.subject, 80),
        chapter: cleanText(payload.chapter, 120),
        topic: cleanText(payload.topic, 200),
        completed: Boolean(payload.completed),
      });
      doc.markModified('syllabus');
    } else if (action === 'EDIT_SYLLABUS_TOPIC') {
      doc.syllabus = doc.syllabus.map((item: any) =>
        String(item.id) === String(payload.id)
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
      doc.syllabus = doc.syllabus.map((item: any) =>
        String(item.id) === String(payload.id) ? { ...item, completed: !item.completed } : item
      );
      doc.markModified('syllabus');
    } else if (action === 'ADD_DOUBT') {
      doc.doubts.push({
        id: `dbt_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
        subject: cleanText(payload.subject, 80),
        question: cleanText(payload.question, 2000),
        askedBy: cleanText(session?.name || payload.askedBy, 120) || 'Student',
        reply: '',
      });
      doc.markModified('doubts');
    } else if (action === 'EDIT_DOUBT') {
      doc.doubts = doc.doubts.map((db: any) =>
        String(db.id) === String(payload.id)
          ? {
              ...db,
              subject: cleanText(payload.subject ?? db.subject, 80),
              question: cleanText(payload.question ?? db.question, 2000),
            }
          : db
      );
      doc.markModified('doubts');
    } else if (action === 'REPLY_DOUBT') {
      doc.doubts = doc.doubts.map((db: any) =>
        String(db.id) === String(payload.id)
          ? { ...db, reply: cleanText(payload.reply, 2000) }
          : db
      );
      doc.markModified('doubts');
    } else if (action === 'REQUEST_TEACHER_LEAVE') {
      doc.leaves.push({
        id: `lv_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
        teacherId: cleanText(payload.teacherId || session?.teacherId, 80),
        teacherName: cleanText(payload.teacherName || session?.name, 120) || 'Teacher',
        date: cleanText(payload.date, 40),
        reason: cleanText(payload.reason, 1000),
        status: 'Pending',
      });
      doc.markModified('leaves');
    } else if (action === 'APPROVE_LEAVE') {
      doc.leaves = doc.leaves.map((lv: any) =>
        String(lv.id) === String(payload.id) ? { ...lv, status: 'Approved' } : lv
      );
      doc.markModified('leaves');
    } else if (action === 'REQUEST_UPGRADE') {
      const prevPlan = doc.planName;
      const nextPlan = cleanText(payload.planName || doc.planName, 80) || 'Pro Coaching';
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