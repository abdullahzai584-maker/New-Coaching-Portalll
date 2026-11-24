import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { connectDB } from '@/lib/mongodb';
import { CoachingData } from '@/models/CoachingData';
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
    const ip = await getClientIp();

    const ws = await CoachingData.findOne({ workspaceId: session.workspaceId });
    if (!ws) return NextResponse.json({ ok: false, message: 'Workspace not found' }, { status: 404 });

    if (!ws.ipAttendanceLock) {
      ws.ipAttendanceLock = { enabled: false, allowedCoachingIp: '' };
    }

    if (action === 'TOGGLE_IP_LOCK') {
      if (session.role !== 'Teacher' && session.role !== 'ClientAdmin') {
        return NextResponse.json({ ok: false, message: 'Only Teacher or Coaching Admin can toggle IP lock' }, { status: 403 });
      }
      const nextEnabled = !ws.ipAttendanceLock.enabled;
      ws.ipAttendanceLock.enabled = nextEnabled;
      if (nextEnabled) {
        ws.ipAttendanceLock.allowedCoachingIp = ip;
      }
      ws.markModified('ipAttendanceLock');
      await ws.save();
      return NextResponse.json({
        ok: true,
        message: nextEnabled ? `IP Attendance Lock ON (${ip})` : 'IP Attendance Lock OFF',
        data: ws,
      });
    }

    if (action === 'TEACHER_MARK') {
      if (session.role !== 'Teacher' && session.role !== 'ClientAdmin') {
        return NextResponse.json({ ok: false, message: 'Only Teacher or Coaching Admin can mark attendance' }, { status: 403 });
      }
      if (ws.ipAttendanceLock.enabled && ws.ipAttendanceLock.allowedCoachingIp && ws.ipAttendanceLock.allowedCoachingIp !== ip) {
        return NextResponse.json({
          ok: false,
          message: `Blocked! Your IP (${ip}) does not match allowed coaching IP (${ws.ipAttendanceLock.allowedCoachingIp}).`,
        });
      }

      const student = ws.students.find((s: any) => s.id === body.studentId);
      if (!student) return NextResponse.json({ ok: false, message: 'Student not found' }, { status: 404 });

      const status = body.status === 'Absent' ? 'Absent' : 'Present';
      student.todayAttendance = status;
      student.attendanceMarkedBy = session.name;
      student.attendanceIp = ip;

      if (status === 'Absent') {
        student.absentCount = Number(student.absentCount || 0) + 1;
        student.lastAbsentDate = new Date().toISOString().slice(0, 10);
      }

      ws.attendanceLogs.push({
        studentName: student.name,
        status,
        markedBy: session.name,
        ip,
        time: new Date().toLocaleString(),
      });

      ws.markModified('students');
      ws.markModified('attendanceLogs');
      await ws.save();

      return NextResponse.json({
        ok: true,
        message: `${student.name} marked ${status}`,
        data: ws,
      });
    }

    if (action === 'STUDENT_SELF_PRESENT') {
      if (ws.ipAttendanceLock.enabled && ws.ipAttendanceLock.allowedCoachingIp && ws.ipAttendanceLock.allowedCoachingIp !== ip) {
        return NextResponse.json({
          ok: false,
          message: `Self-present denied! You must be connected to coaching Wi-Fi/IP (${ws.ipAttendanceLock.allowedCoachingIp}). Current IP: ${ip}`,
        });
      }

      const student =
        ws.students.find((s: any) => s.email?.toLowerCase() === session.email?.toLowerCase()) || ws.students[0];

      if (!student) return NextResponse.json({ ok: false, message: 'Student profile not found' }, { status: 404 });

      student.todayAttendance = 'Present';
      student.attendanceMarkedBy = 'Self (IP Verified)';
      student.attendanceIp = ip;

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

    return NextResponse.json({ ok: false, message: 'Invalid attendance action' }, { status: 400 });
  } catch (err: any) {
    return NextResponse.json({ ok: false, message: err.message || 'Server error' }, { status: 500 });
  }
}