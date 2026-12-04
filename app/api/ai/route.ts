import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import CoachingData from '@/models/CoachingData';
import {
  sessionFromRequest,
  unauthorized,
  badRequest,
  safeError,
  checkRateLimit,
} from '@/lib/security';
import { aiSchema } from '@/lib/validation';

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


function offlineAssistant(prompt: string, contextSummary: string): string {
  const base = contextSummary && !contextSummary.startsWith("Workspace data:")
    ? `Your workspace snapshot: ${contextSummary}\n\n`
    : "";
  return `${base}(Live AI is not configured right now. Add GEMINI_API_KEY in environment variables for full AI.)\n\nFor "${prompt.trim().slice(0, 200)}", a quick tip: review pending fees, mark attendance daily, track weak students, and keep syllabus updated.`;
}
async function callGeminiModel(model: string, apiKey: string, promptText: string) {
  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
      model
    )}:generateContent?key=${encodeURIComponent(apiKey)}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: AbortSignal.timeout(8000),
      body: JSON.stringify({
        contents: [{ role: 'user', parts: [{ text: promptText }] }],
      }),
    }
  );

  const data = await response.json().catch(() => ({}));
  const errMsg = String(data?.error?.message || `Gemini API error (${response.status})`);
  return { ok: response.ok, status: response.status, data, errMsg };
}

export async function POST(req: NextRequest) {
  try {
    const session = sessionFromRequest(req);
    if (!session) return unauthorized();

    const parsed = aiSchema.safeParse(await req.json());
    if (!parsed.success) return badRequest('Invalid prompt.');
    const cleanPrompt = parsed.data.prompt;

    const forwarded = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim();
    const ip = forwarded || req.headers.get('x-real-ip')?.trim() || 'unknown_ip';
    const rate = await checkRateLimit(
      `ai:${session.workspaceId}:${ip.replace(/[^a-zA-Z0-9]/g, '_')}`,
      20,
      10 * 60 * 1000
    );
    if (!rate.allowed) {
      return NextResponse.json(
        { ok: false, reply: 'Too many AI requests. Please try again in 10 minutes.' },
        { status: 429 }
      );
    }

    const apiKey = String(process.env.GEMINI_API_KEY || '').trim();
    if (!apiKey) {
      return NextResponse.json({ ok: true, reply: offlineAssistant(cleanPrompt, 'Workspace data available in portal.') });
    }

    const primaryModel = String(process.env.GEMINI_MODEL || 'gemini-2.5-flash')
      .trim()
      .replace(/^models\//, '');
    const extraModels = String(process.env.GEMINI_FALLBACK_MODELS || '')
      .split(',')
      .map((m) => m.trim().replace(/^models\//, ''))
      .filter(Boolean);
    const modelsToTry = Array.from(new Set([primaryModel, ...extraModels]));

    // Role and tenant come from the verified session; body values are ignored.
    const role = session.role;
    const workspaceId = session.workspaceId;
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
            `Plan: ${(ws as any).planName || '2-Day Trial'} (Limit: ${(ws as any).studentLimit || 150})`,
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
        if (!isTemporaryOverload(res.status, res.errMsg)) break;
        if (attempt === 0) await sleep(700);
      }
    }

    return NextResponse.json({ ok: true, reply: offlineAssistant(cleanPrompt, contextSummary) });
  } catch (err) {
    return safeError('AI_ROUTE_ERROR:', err);
  }
}
