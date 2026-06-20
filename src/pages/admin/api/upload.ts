// /admin/api/upload — nhận file ảnh (formData) → R2.put + addMedia → trả {key,url}.
// Dùng bởi MediaPicker (tab "Tải ảnh mới"). Bảo vệ bởi middleware (/admin/* cần cookie).
import type { APIRoute } from 'astro';
import { adminEnv, slugify } from '../../../lib/admin';
import { addMedia } from '../../../lib/db';
import { mediaUrl, altFromFilename } from '../../../lib/media';

export const prerender = false;

const GROUPS = ['branches', 'programs', 'blog', 'logo', 'general'];

// Tách đuôi + slugify phần tên để tạo R2 key an toàn (đồng bộ với media.astro).
function safeKey(group: string, filename: string): string {
  const dot = filename.lastIndexOf('.');
  const ext = dot >= 0 ? filename.slice(dot + 1).toLowerCase().replace(/[^a-z0-9]/g, '') : 'bin';
  const base = slugify(dot >= 0 ? filename.slice(0, dot) : filename) || 'file';
  const g = GROUPS.includes(group) ? group : 'general';
  return `${g}/${base}.${ext}`;
}

function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
  });
}

export const POST: APIRoute = async ({ locals, request }) => {
  const env = adminEnv(locals);
  const db = env.DB;
  const bucket = env.MEDIA;
  if (!db) return json({ error: 'DB not available' }, 503);
  if (!bucket) return json({ error: 'Thiếu binding R2 MEDIA' }, 503);

  try {
    const form = await request.formData();
    const file = form.get('file');
    const group = String(form.get('group') ?? 'general');
    if (!file || typeof file === 'string' || (file as File).size === 0) {
      return json({ error: 'Chưa chọn tệp ảnh.' }, 400);
    }
    const f = file as File;
    // Mô tả ảnh không bắt buộc — trống thì tự suy từ tên file.
    const alt = String(form.get('alt') ?? '').trim() || altFromFilename(f.name);
    const key = safeKey(group, f.name);
    const buf = await f.arrayBuffer();
    await bucket.put(key, buf, {
      httpMetadata: { contentType: f.type || 'application/octet-stream' },
    });
    await addMedia(db, { key, filename: f.name, alt, bytes: f.size, group });
    return json({ key, url: mediaUrl(key), filename: f.name, alt, group });
  } catch (err) {
    return json({ error: String((err as Error)?.message ?? err) }, 500);
  }
};
