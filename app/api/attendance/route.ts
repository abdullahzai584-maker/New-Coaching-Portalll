import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import CoachingData from '@/models/CoachingData';
import { getClientIp } from '@/lib/getIp';
import {
  sessionFromRequest,
  unauthorized,
  forbidden,
  badRequest,
  safeError,
  checkRateLimit,
} from '@/lib/security';
import { attendanceSchema } from '@/lib/validation';

export async function POST(req: NextRequest) {
  try {
    const session = sessionFromRequest(req);
    if (!session) return unauthorized();

    const parsed = attendanceSchema.safeParse(await req.json());
    if (!parsed.success) return badRequest('Invalid attendance request.');
    const { action, studentId, status } = parsed.data;

    const rate = await checkRateLimit(
      `attendance:${session.workspaceId}:${session.id}`,
      60,
      10 * 60 * 1000
    );
    if (!rate.allowed) {
      return NextResponse.json(
        { ok: false, message: 'Too many attendance requests. Please slow down.' },
        { status: 429 }
      );
    }

    await connectDB();
    const ip = await getClientIp();
    const ws = await CoachingData.findOne({ workspaceId: session.workspaceId });
    if (!ws) return NextResponse.json({ ok: false, message: 'Workspace not found' }, { status: 404 });

    if (!ws.ipAttendanceLock) {
      ws.ipAttendanceLock = { enabled: false, allowedCoachingIp: '' };
    }

    if (action === 'TOGGLE_IP_LOCK') {
      if (session.role !== 'Teacher' && session.role !== 'ClientAdmin') return forbidden();
      const nextEnabled = !ws.ipAttendanceLock.enabled;
      ws.ipAttendanceLock.enabled = nextEnabled;
      if (nextEnabled) ws.ipAttendanceLock.allowedCoachingIp = ip;
      ws.markModified('ipAttendanceLock');
      await ws.save();
      return NextResponse.json({
        ok: true,
        message: nextEnabled ? `IP Attendance Lock ON (${ip})` : 'IP Attendance Lock OFF',
        data: ws,
      });
    }

    if (action === 'TEACHER_MARK') {
      if (session.role !== 'Teacher' && session.role !== 'ClientAdmin') return forbidden();
      if (
        ws.ipAttendanceLock.enabled &&
        ws.ipAttendanceLock.allowedCoachingIp &&
        ws.ipAttendanceLock.allowedCoachingIp !== ip
      ) {
        return NextResponse.json({
          ok: false,
          message: `Blocked! Your IP (${ip}) does not match allowed coaching IP (${ws.ipAttendanceLock.allowedCoachingIp}).`,
        });
      }

      const students = Array.isArray(ws.students) ? ws.students : [];
      const student = students.find((s: any) => String(s.id) === String(studentId));
      if (!student) return NextResponse.json({ ok: false, message: 'Student not found' }, { status: 404 });

      const mark = status === 'Absent' ? 'Absent' : 'Present';
      student.todayAttendance = mark;
      student.attendanceMarkedBy = session.name;
      student.attendanceIp = ip;

      if (mark === 'Absent') {
        student.absentCount = Number(student.absentCount || 0) + 1;
        student.lastAbsentDate = new Date().toISOString().slice(0, 10);
      }

      ws.attendanceLogs = Array.isArray(ws.attendanceLogs) ? ws.attendanceLogs : [];
      ws.attendanceLogs.push({
        studentName: student.name,
        status: mark,
        markedBy: session.name,
        ip,
        time: new Date().toLocaleString(),
      });

      ws.markModified('students');
      ws.markModified('attendanceLogs');
      await ws.save();

      return NextResponse.json({ ok: true, message: `${student.name} marked ${mark}`, data: ws });
    }

    if (action === 'STUDENT_SELF_PRESENT') {
      if (session.role !== 'Student') return forbidden();
      if (
        ws.ipAttendanceLock.enabled &&
        ws.ipAttendanceLock.allowedCoachingIp &&
        ws.ipAttendanceLock.allowedCoachingIp !== ip
      ) {
        return NextResponse.json({
          ok: false,
          message: `Self-present denied! You must be connected to coaching Wi-Fi/IP (${ws.ipAttendanceLock.allowedCoachingIp}). Current IP: ${ip}`,
        });
      }

      const students = Array.isArray(ws.students) ? ws.students : [];
      const student =
        students.find((s: any) => String(s.id) === String(session.studentId)) ||
        students.find(
          (s: any) =>
            session.email && String(s.email || '').toLowerCase() === String(session.email).toLowerCase()
        );

      if (!student) {
        return NextResponse.json({ ok: false, message: 'Student profile not found' }, { status: 404 });
      }

      student.todayAttendance = 'Present';
      student.attendanceMarkedBy = 'Self (IP Verified)';
      student.attendanceIp = ip;

      ws.attendanceLogs = Array.isArray(ws.attendanceLogs) ? ws.attendanceLogs : [];
      ws.attendanceLogs.push({
        studentName: student.name,
        status: 'Present',
        markedBy: 'Student Self',
        ip,
        time: new Date().toLocaleString(),
      });

      ws.markModified('students');
      ws.markModified('attendanceLogs');
      await ws.save();

      return NextResponse.json({
        ok: true,
        message: 'Your Present attendance has been verified & saved!',
        data: ws,
      });
    }

    return badRequest('Invalid attendance action.');
  } catch (err) {
    return safeError('ATTENDANCE_ROUTE_ERROR:', err);
  }
}
