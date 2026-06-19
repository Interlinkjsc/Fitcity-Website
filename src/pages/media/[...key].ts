// /media/<key> — phục vụ object ảnh từ R2 (binding MEDIA), + cache header. 404 nếu không có.
// SSR thuần (prerender=false): mỗi request đọc tươi R2, không bundle vào static.
import type { APIRoute } from 'astro';
import { contentTypeFor } from '../../lib/media';

export const prerender = false;

export const GET: APIRoute = async ({ params, locals }) => {
  const key = params.key;
  if (!key) return new Response('Not found', { status: 404 });

  const env = (locals as any).runtime?.env;
  const bucket = env?.MEDIA;
  if (!bucket) return new Response('R2 binding MEDIA missing', { status: 500 });

  const obj = await bucket.get(key);
  if (!obj) return new Response('Not found', { status: 404 });

  // Đọc ArrayBuffer thay vì stream obj.body: stream R2 không serialize qua platformProxy (astro dev)
  // → DevalueError. Buffer chạy đúng cả dev local lẫn CF Worker thật; ảnh nhỏ nên chi phí không đáng kể.
  const body = await obj.arrayBuffer();

  const headers = new Headers();
  // Content-Type: ưu tiên metadata R2, fallback đoán theo đuôi file.
  const ct = obj.httpMetadata?.contentType;
  headers.set('content-type', ct || contentTypeFor(key));
  if (obj.httpEtag) headers.set('etag', obj.httpEtag);
  // Ảnh R2 = content-addressed theo key; cache mạnh, đổi ảnh = đổi key.
  headers.set('cache-control', 'public, max-age=31536000, immutable');

  return new Response(body, { headers });
};
