import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import { connectDB } from '@/lib/mongodb';
import CoachingData from '@/models/CoachingData';

function verifySession(token: string | undefined, secret: string) {
  if (!token) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [data, sig] = parts;
  const expected = crypto.createHmac('sha256', secret).update(data).digest('base64url');
  if (sig.length !== expected.length) return null;
  if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null;
  try {
    return JSON.parse(Buffer.from(data, 'base64url').toString('utf8'));
  } catch {
    return null;
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const cleanPrompt = String(body?.prompt || '').trim();

    if (!cleanPrompt) {
      return NextResponse.json(
        { ok: false, reply: 'Please enter a prompt.' },
        { status: 400 }
      );
    }

    if (cleanPrompt.length > 1500) {
      return NextResponse.json(
        { ok: false, reply: 'Prompt is too long. Please keep it under 1500 characters.' },
        { status: 400 }
      );
    }

    const apiKey = String(process.env.GEMINI_API_KEY || '').trim();
    if (!apiKey) {
      return NextResponse.json({
        ok: true,
        reply:
          'AI Assistant is not configured yet. Add GEMINI_API_KEY in environment variables to enable live AI replies.',
      });
    }

    const modelName = String(process.env.GEMINI_MODEL || 'gemini-3.8-flash')
      .trim()
      .replace(/^models\//, '');

    const secret = process.env.SESSION_SECRET || 'dev-secret-change-in-prod';
    const session = verifySession(req.cookies.get('oc_session')?.value, secret);
    const role = String(session?.role || body?.role || 'User').trim();
    const workspaceId = String(session?.workspaceId || '').trim();

    let contextSummary = 'Workspace data: Not available (general assistant mode).';

    if (workspaceId) {
      try {
        await connectDB();
        const ws = await CoachingData.findOne({ workspaceId }).lean();
        if (ws) {
          const students = Array.isArray((ws as any).students) ? (ws as any).students : [];
          const batches = Array.isArray((ws as any).batches) ? (ws as any).batches : [];
          const teachers = Array.isArray((ws as any).teachers) ? (ws as any).teachers : [];
          const challans = Array.isArray((ws as any).challans) ? (ws as any).challans : [];
          const syllabus = Array.isArray((ws as any).syllabus) ? (ws as any).syllabus : [];

          const weakCount = students.filter(
            (s: any) => Number(s?.absentCount || 0) >= 3 || s?.todayAttendance === 'Absent'
          ).length;

          const pendingFees = challans
            .filter((c: any) => c?.status !== 'Paid')
            .reduce((acc: number, c: any) => acc + Number(c?.amount || 0), 0);

          const completedTopics = syllabus.filter((item: any) => Boolean(item?.completed)).length;

          contextSummary = [
            `Institute: ${(ws as any).instituteName || 'Coaching Institute'}`,
            `Plan: ${(ws as any).planName || '4-Day Trial'} (Limit: ${(ws as any).studentLimit || 150})`,
            `Total Students: ${students.length}, Weak/Absent Alerts: ${weakCount}`,
            `Total Batches: ${batches.length}, Total Teachers: ${teachers.length}`,
            `Pending Fees: PKR ${pendingFees.toLocaleString()}`,
            `Syllabus Progress: ${completedTopics}/${syllabus.length} topics completed`,
          ].join(' | ');
        }
      } catch {
        contextSummary = 'Workspace data: Temporarily unavailable.';
      }
    }

    const systemInstruction = [
      'You are a smart, helpful AI Assistant built inside a Coaching Management ERP portal.',
      'Only use the provided workspace summary for institute-specific counts or status; never invent or reference other institutes.',
      'Give practical, clear, and concise responses tailored to the user role.',
      'If the user writes in Roman Urdu/Hinglish, reply naturally in clear Hinglish; if in English, reply in English.',
    ].join(' ');

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
        modelName
      )}:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [
            {
              role: 'user',
              parts: [
                {
                  text: `${systemInstruction}\nUser Role: ${role}\n${contextSummary}\nUser Prompt: ${cleanPrompt}`,
                },
              ],
            },
          ],
        }),
      }
    );

    const data = await response.json();

    if (!response.ok) {
      const apiErrMsg = data?.error?.message || `Gemini API error (${response.status})`;
      return NextResponse.json({
        ok: true,
        reply: `AI Error: ${apiErrMsg}`,
      });
    }

    const replyText =
      data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim() ||
      'No response received from AI.';

    return NextResponse.json({ ok: true, reply: replyText });
  } catch (error: any) {
    console.error('AI_ROUTE_ERROR:', error);
    return NextResponse.json(
      { ok: false, reply: 'AI Assistant is currently unavailable.' },
      { status: 500 }
    );
  }
}