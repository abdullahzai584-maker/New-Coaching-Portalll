/**
 * CAPTCHA / bot check for public forms.
 *
 * Always applies a honeypot + minimum fill-time check (no external keys).
 * If TURNSTILE_SECRET_KEY is configured, also verifies a Cloudflare Turnstile
 * token. When no provider is configured, honeypot + timing still blocks bots.
 */

const MIN_FILL_MS = 700;

export async function verifyCaptcha(input: {
  honeypot?: unknown;        // hidden field; must stay empty
  formStartedAt?: unknown;   // ms epoch when form was rendered
  token?: unknown;           // turnstile response token
  ip?: string;
}): Promise<boolean> {
  // Honeypot: real users never fill hidden fields.
  const hp = typeof input.honeypot === 'string' ? input.honeypot.trim() : '';
  if (hp) return false;

  // Timing: bots submit instantly.
  const started = Number(input.formStartedAt);
  if (Number.isFinite(started) && started > 0) {
    if (Date.now() - started < MIN_FILL_MS) return false;
  }

  // Optional Cloudflare Turnstile verification.
  const secret = process.env.TURNSTILE_SECRET_KEY;
  if (secret) {
    const token = typeof input.token === 'string' ? input.token : '';
    if (!token) return false;
    try {
      const body = new URLSearchParams({ secret, response: token });
      if (input.ip) body.append('remoteip', input.ip);
      const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body,
      });
      const data = await res.json().catch(() => ({}));
      if (!data?.success) return false;
    } catch {
      return false;
    }
  }

  return true;
}
