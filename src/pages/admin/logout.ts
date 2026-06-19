// /admin/logout — xoá cookie phiên rồi quay về form đăng nhập.
import type { APIRoute } from 'astro';
import { isSecure } from '../../lib/admin';
import { clearCookieHeader } from '../../lib/admin-auth';

export const prerender = false;

export const GET: APIRoute = ({ url }) =>
  new Response(null, {
    status: 302,
    headers: { Location: '/admin/login', 'Set-Cookie': clearCookieHeader({ secure: isSecure(url) }) },
  });
