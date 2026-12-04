/**
 * WhatsApp notification for plan-apply events.
 *
 * Auto-generates a message about the chosen plan and sends it to the platform
 * owner's WhatsApp number. A real automatic send requires a WhatsApp provider
 * (Twilio / Meta WhatsApp Cloud API) configured via env; otherwise a prefilled
 * click-to-chat `wa.me` URL is produced so nothing is lost.
 */

export const OWNER_WHATSAPP_NUMBER = process.env.OWNER_WHATSAPP_NUMBER || '03213091550';

function digitsOnly(n: string): string {
  return n.replace(/[^0-9]/g, '');
}

/** Pakistan local mobile -> international (e.g. 0321... -> 92321...). */
export function toInternationalPk(local: string): string {
  const d = digitsOnly(local);
  if (d.startsWith('92')) return d;
  if (d.startsWith('0')) return '92' + d.slice(1);
  if (d.startsWith('3')) return '92' + d;
  return d;
}

export function buildPlanWhatsAppMessage(input: {
  instituteName?: string;
  contactEmail?: string;
  planName?: string;
  studentLimit?: number | string;
  currentPlan?: string;
  workspaceId?: string;
}): string {
  const lines = [
    '🆕 *Plan Apply Request*',
    `Institute: ${input.instituteName || 'N/A'}`,
    `Contact: ${input.contactEmail || 'N/A'}`,
    `Selected Plan: ${input.planName || 'N/A'}`,
    `Student Limit: ${input.studentLimit ?? 'N/A'}`,
    `Current Plan: ${input.currentPlan || 'N/A'}`,
    `Workspace: ${input.workspaceId || 'N/A'}`,
    `Time: ${new Date().toISOString()}`,
    '',
    'Please review and confirm this plan upgrade.',
  ];
  return lines.join('\n');
}

export function whatsAppClickUrl(message: string, to = OWNER_WHATSAPP_NUMBER): string {
  return `https://wa.me/${toInternationalPk(to)}?text=${encodeURIComponent(message)}`;
}

/** Best-effort automatic send. No-op (returns sent:false) when not configured. */
export async function sendWhatsAppAuto(message: string, to = OWNER_WHATSAPP_NUMBER): Promise<{ sent: boolean; provider: string }> {
  const intl = toInternationalPk(to);
  try {
    // Generic provider (e.g. a small relay) — only used if explicitly configured.
    const apiUrl = process.env.WHATSAPP_API_URL;
    const apiToken = process.env.WHATSAPP_API_TOKEN;
    if (apiUrl && apiToken) {
      const res = await fetch(apiUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiToken}` },
        body: JSON.stringify({ to: intl, message }),
      });
      return { sent: res.ok, provider: 'custom' };
    }

    // Twilio WhatsApp — only used if explicitly configured.
    const sid = process.env.TWILIO_ACCOUNT_SID;
    const token = process.env.TWILIO_AUTH_TOKEN;
    const from = process.env.TWILIO_WHATSAPP_FROM;
    if (sid && token && from) {
      const body = new URLSearchParams({
        To: `whatsapp:+${intl}`,
        From: from,
        Body: message,
      });
      const res = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`, {
        method: 'POST',
        headers: {
          Authorization: 'Basic ' + Buffer.from(`${sid}:${token}`).toString('base64'),
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body,
      });
      return { sent: res.ok, provider: 'twilio' };
    }
  } catch {
    return { sent: false, provider: 'error' };
  }
  return { sent: false, provider: 'none' };
}
