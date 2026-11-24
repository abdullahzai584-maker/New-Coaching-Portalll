import { NextRequest, NextResponse } from 'next/server';

export async function POST(req: NextRequest) {
  const { message, role, stats } = await req.json();
  const q = (message || '').toLowerCase();

  // Optional Gemini API integration if GEMINI_API_KEY is set
  if (process.env.GEMINI_API_KEY) {
    try {
      const resp = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${process.env.GEMINI_API_KEY}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [{ text: `You are Our Coaching AI Assistant. User role: ${role}. Stats: ${JSON.stringify(stats)}. Reply helpfully in Roman Urdu/English concisely to: ${message}` }] }],
          }),
        }
      );
      const json = await resp.json();
      const aiText = json?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (aiText) return NextResponse.json({ reply: aiText });
    } catch {}
  }

  // Fast Built-in Coaching Helper Fallback
  let reply = `Assalam-o-Alaikum! Main Our Coaching™ AI Assistant hoon. Aap abhi ${role} portal mein hain.`;
  if (q.includes('ip') || q.includes('attendance') || q.includes('present')) {
    reply = '📍 IP Attendance Lock: Teacher jab "IP Safety Lock" ON karti hain to coaching WiFi ki IP save ho jati hai. Phir student sirf coaching center aa kar hi apni Present laga sakta hai!';
  } else if (q.includes('kill') || q.includes('owner')) {
    reply = '⚡ Owner Kill-Switch: Owner dashboard se kisi bhi unpaid coaching center ka portal 1 click mein lock/unlock kiya ja sakta hai.';
  } else if (q.includes('fee') || q.includes('challan')) {
    reply = `💰 Abhi portal mein ${stats?.students || 0} students aur ${stats?.pendingFees || 0} pending fee challans hain. Fees tab se WhatsApp reminder bhi bhej sakte hain.`;
  } else if (q.includes('trail') || q.includes('trial')) {
    reply = '⏳ 4-Day Trial: Ek IP address se chahe 15 devices login hon, pehle login ke 4 din baad sab devices automatically lock ho jayenge.';
  }

  return NextResponse.json({ reply });
}