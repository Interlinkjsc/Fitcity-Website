// admin-auth.ts — phiên đăng nhập admin bằng cookie KÝ HMAC-SHA256 (Web Crypto, chạy trên CF Worker + dev).
// KHÔNG lưu DB: token = `${exp}.${hmac(exp, ADMIN_SECRET)}`. Hết hạn = client gửi exp quá khứ → fail.
// Mật khẩu (ADMIN_PASSWORD) chỉ so ở route /admin/login; cookie chỉ chứng minh "đã qua cổng".

export const COOKIE_NAME = 'fc_admin';
const DEFAULT_TTL_MS = 1000 * 60 * 60 * 12; // 12h

const enc = new TextEncoder();

async function hmacHex(secret: string, msg: string): Promise<string> {
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign('HMAC', key, enc.encode(msg));
  return [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

// So sánh hằng-thời-gian (chống timing attack trên chữ ký).
function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let out = 0;
  for (let i = 0; i < a.length; i++) out |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return out === 0;
}

/** So mật khẩu nhập với ADMIN_PASSWORD (hằng-thời-gian). */
export function checkPassword(input: string, expected: string): boolean {
  if (!expected) return false;
  return timingSafeEqual(input ?? '', expected);
}

export async function makeToken(secret: string, ttlMs = DEFAULT_TTL_MS): Promise<string> {
  const exp = Date.now() + ttlMs;
  const sig = await hmacHex(secret, String(exp));
  return `${exp}.${sig}`;
}

export async function verifyToken(token: string | undefined | null, secret: string): Promise<boolean> {
  if (!token || !secret) return false;
  const i = token.lastIndexOf('.');
  if (i < 0) return false;
  const exp = token.slice(0, i);
  const sig = token.slice(i + 1);
  const expNum = Number(exp);
  if (!Number.isFinite(expNum) || Date.now() > expNum) return false; // hết hạn → chặn lại
  const expect = await hmacHex(secret, exp);
  return timingSafeEqual(sig, expect);
}

export function parseCookie(header: string | null, name: string): string | undefined {
  if (!header) return undefined;
  for (const part of header.split(';')) {
    const eq = part.indexOf('=');
    if (eq < 0) continue;
    const k = part.slice(0, eq).trim();
    if (k === name) return decodeURIComponent(part.slice(eq + 1).trim());
  }
  return undefined;
}

// Set-Cookie. Path=/admin (chỉ gửi khi vào admin). Secure khi https (prod). HttpOnly + SameSite=Lax.
export function setCookieHeader(token: string, opts: { secure?: boolean; ttlMs?: number } = {}): string {
  const maxAge = Math.floor((opts.ttlMs ?? DEFAULT_TTL_MS) / 1000);
  const flags = ['Path=/admin', 'HttpOnly', 'SameSite=Lax', `Max-Age=${maxAge}`];
  if (opts.secure) flags.push('Secure');
  return `${COOKIE_NAME}=${encodeURIComponent(token)}; ${flags.join('; ')}`;
}

export function clearCookieHeader(opts: { secure?: boolean } = {}): string {
  const flags = ['Path=/admin', 'HttpOnly', 'SameSite=Lax', 'Max-Age=0'];
  if (opts.secure) flags.push('Secure');
  return `${COOKIE_NAME}=; ${flags.join('; ')}`;
}
