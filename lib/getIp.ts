import { headers } from 'next/headers';

export async function getClientIp(): Promise<string> {
  try {
    const h = await headers();
    const forwardedFor = h.get('x-forwarded-for');
    if (forwardedFor) {
      const firstIp = forwardedFor.split(',')[0]?.trim();
      if (firstIp) return firstIp;
    }

    const realIp = h.get('x-real-ip')?.trim();
    if (realIp) return realIp;

    const cfConnectingIp = h.get('cf-connecting-ip')?.trim();
    if (cfConnectingIp) return cfConnectingIp;

    return '127.0.0.1';
  } catch {
    return '127.0.0.1';
  }
}