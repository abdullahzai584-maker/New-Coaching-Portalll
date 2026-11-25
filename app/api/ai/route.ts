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

async function withTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | null = null;
  try {
    return await Promise.race([
      promise,
      new Promise<T>((_, reject) => {
        timer = setTimeout(() => reject(new Error(`${label} timed out after ${ms}ms`)), ms);
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function isTemporaryOverload(status: number, errMsg: string) {
  const lower = errMsg.toLowerCase();
  return (
    status === 429 ||
    status === 503 ||
    lower.includes('high demand') ||
    lower.includes('overloaded') ||
    lower.includes('unavailable') ||
    lower.includes('quota')
  );
}

async function callGeminiModel(model: string, apiKey: string, promptText: string) {
  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
      model
    )}:generateContent?key=${encodeURIComponent(apiKey)}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: AbortSignal.timeout(12000),
      body: JSON.stringify({
        contents: [
          {
            role: 'user',
            parts: [{ text: promptText }],
          },
        ],
      }),
    }
  );

  const data = await response.json().catch(() => ({}));
  const errMsg = String(data?.error?.message || `Gemini API error (${response.status})`);
  return { ok: response.ok, status: response.status, data, errMsg };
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

    const primaryModel = String(process.env.GEMINI_MODEL || 'gemini-3.8-flash')
      .trim()
      .replace(/^models\//, '');

    const extraModels = String(process.env.GEMINI_FALLBACK_MODELS || '')
      .split(',')
      .map((m) => m.trim().replace(/^models\//, ''))
      .filter(Boolean);

    const modelsToTry = Array.from(new Set([primaryModel, ...extraModels]));

    const secret = process.env.SESSION_SECRET || 'dev-secret-change-in-prod';
    const session = verifySession(req.cookies.get('oc_session')?.value, secret);
    const role = String(session?.role || body?.role || 'User').trim();
    const workspaceId = String(session?.workspaceId || '').trim();

    let contextSummary = 'Workspace data: Not available (general assistant mode).';

    if (workspaceId) {
      try {
        await withTimeout(connectDB(), 4000, 'DB connection');
        const ws = await withTimeout(
          CoachingData.findOne({ workspaceId }).lean(),
          4000,
          'Workspace query'
        );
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

    const fullPrompt = `${systemInstruction}\nUser Role: ${role}\n${contextSummary}\nUser Prompt: ${cleanPrompt}`;

    let lastError = 'No response received from AI.';

    for (const model of modelsToTry) {
      for (let attempt = 0; attempt < 2; attempt++) {
        const res = await callGeminiModel(model, apiKey, fullPrompt);

        if (res.ok) {
          const replyText =
            res.data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim() ||
            'No response received from AI.';
          return NextResponse.json({ ok: true, reply: replyText });
        }

        lastError = res.errMsg;

        if (!isTemporaryOverload(res.status, res.errMsg)) {
          return NextResponse.json({
            ok: true,
            reply: `AI Error: ${res.errMsg}`,
          });
        }

        if (attempt === 0) {
          await sleep(700);
        }
      }
    }

    return NextResponse.json({
      ok: true,
      reply: `AI Error: ${lastError}`,
    });
  } catch (error: any) {
    console.error('AI_ROUTE_ERROR:', error);
    const isTimeout =
      error?.name === 'TimeoutError' ||
      error?.name === 'AbortError' ||
      String(error?.message || '').toLowerCase().includes('timeout');
    return NextResponse.json({
      ok: true,
      reply: isTimeout
        ? 'AI Error: Request timed out. Please try again.'
        : 'AI Error: AI Assistant is currently unavailable.',
    });
  }
}