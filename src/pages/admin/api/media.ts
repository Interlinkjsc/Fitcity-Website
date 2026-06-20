// /admin/api/media — JSON list ảnh cho MediaPicker (Vue island).
// Bảo vệ bởi middleware (/admin/* cần cookie). Query ?group=branches để lọc nhóm.
import type { APIRoute } from 'astro';
import { adminEnv } from '../../../lib/admin';
import { listMedia } from '../../../lib/db';
import { mediaUrl } from '../../../lib/media';

export const prerender = false;

export const GET: APIRoute = async ({ locals, url }) => {
  const env = adminEnv(locals);
  const db = env.DB;
  if (!db) return json({ error: 'DB not available' }, 503);

  const group = url.searchParams.get('group') || undefined;
  try {
    const items = await listMedia(db, group);
    const out = items.map((m) => ({
      key: m.key,
      url: mediaUrl(m.key),
      group: m.grp,
      filename: m.filename,
      alt: m.alt,
    }));
    return json(out);
  } catch (err) {
    return json({ error: String((err as Error)?.message ?? err) }, 500);
  }
};

function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
  });
}
