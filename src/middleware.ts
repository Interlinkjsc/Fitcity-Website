// middleware.ts — cổng auth cho /admin/*. Chạy trước mọi route.
// Mọi route admin (trừ /admin/login) yêu cầu cookie fc_admin hợp lệ; thiếu/hết hạn → đẩy về /admin/login.
//
// PROD: nên bọc thêm Cloudflare Access (Zero Trust) trước /admin (miễn phí tới 50 user) — 2 lớp.
//   Dashboard → Zero Trust → Access → Applications → Self-hosted → path /admin/* → policy email anh Quân.
//   Lớp cookie HMAC này vẫn giữ để chạy local (wrangler không có Access).
import { defineMiddleware } from 'astro:middleware';
import { COOKIE_NAME, parseCookie, verifyToken } from './lib/admin-auth';

export const onRequest = defineMiddleware(async (context, next) => {
  const { pathname } = context.url;

  // Chỉ gác nhánh /admin (cho phép base subpath khi preview: dùng includes thay vì startsWith chặt).
  const isAdmin = pathname === '/admin' || pathname.includes('/admin/') || pathname.endsWith('/admin');
  if (!isAdmin) return next();

  // Trang đăng nhập phải vào được khi CHƯA auth (nếu không sẽ vòng lặp redirect).
  if (pathname === '/admin/login' || pathname.endsWith('/admin/login')) return next();

  const env = (context.locals as { runtime?: { env?: Record<string, string> } }).runtime?.env ?? {};
  const secret = env.ADMIN_SECRET || '';
  const token = parseCookie(context.request.headers.get('cookie'), COOKIE_NAME);

  if (!(await verifyToken(token, secret))) {
    return context.redirect(`/admin/login?next=${encodeURIComponent(pathname)}`, 302);
  }
  return next();
});
