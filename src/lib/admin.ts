// admin.ts — tiện ích dùng chung cho các trang /admin (SSR).
import type { D1Database } from '@cloudflare/workers-types';

export interface AdminEnv {
  DB?: D1Database;
  MEDIA?: any; // R2Bucket
  ADMIN_PASSWORD?: string;
  ADMIN_SECRET?: string;
  [k: string]: any;
}

/** Lấy env Cloudflare (DB/MEDIA/secrets) từ Astro.locals.runtime.env. */
export function adminEnv(locals: unknown): AdminEnv {
  return (locals as { runtime?: { env?: AdminEnv } }).runtime?.env ?? {};
}

/** Cookie Secure chỉ khi https (prod). Local http → không Secure (nếu không trình duyệt bỏ cookie). */
export function isSecure(url: URL): boolean {
  return url.protocol === 'https:';
}

/** Slugify hỗ trợ tiếng Việt: bỏ dấu, thường hoá, gạch nối. */
export function slugify(s: string): string {
  return (s || '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[đĐ]/g, 'd')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}
