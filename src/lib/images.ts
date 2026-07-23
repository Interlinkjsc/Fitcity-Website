// images.ts — phân giải ảnh tĩnh từ public/. Không còn slot_images từ admin.
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';

const PUBLIC = fileURLToPath(new URL('../../public/', import.meta.url));
const base = (typeof process !== 'undefined' ? process.env.PREVIEW_BASE : undefined) ?? import.meta.env.BASE_URL ?? '';

export function slotImg(file: string): string | undefined {
  const rel = file.replace(/^\/+/, '');
  if (!existsSync(join(PUBLIC, rel))) return undefined;
  return base.replace(/\/+$/, '') + '/' + rel;
}

export function resolveSlot(
  map: Map<string, string>,
  slotId: string,
  fallbackFile: string,
): string | undefined {
  const key = map.get(slotId);
  if (key) return mediaUrl(key);
  return slotImg(fallbackFile);
}

// Bug 6/7 #W2: admin dán LINK (http/https, kể cả Google Drive) thay vì key file.
// Link Drive dạng /file/d/<id>/view không nhúng <img> được → đổi sang thumbnail endpoint.
function normalizeAbsoluteImageUrl(url: string): string {
  const drive = /drive\.google\.com\/(?:file\/d\/([\w-]+)|open\?id=([\w-]+))/.exec(url);
  if (drive) {
    const id = drive[1] || drive[2];
    return `https://drive.google.com/thumbnail?id=${id}&sz=w1600`;
  }
  return url;
}

export function mediaUrl(key?: string | null): string | undefined {
  if (!key) return undefined;
  // Link tuyệt đối (kể cả Google Drive) → chuẩn hoá, không ghép base.
  if (/^https?:\/\//i.test(key)) return normalizeAbsoluteImageUrl(key);
  // Bug 23/7 W1-W3: key bắt đầu bằng '/' là ĐƯỜNG DẪN TĨNH của site (Astro phục vụ),
  // KHÔNG phải key trong R2/uploads → trả nguyên, tránh biến /images/... thành /uploads/images/...
  if (key.startsWith('/')) return key;
  const mediaBase = (typeof process !== 'undefined' ? process.env.PUBLIC_MEDIA_URL : undefined)
    ?? import.meta.env.PUBLIC_MEDIA_URL
    ?? '/uploads';
  return mediaBase.replace(/\/+$/, '') + '/' + key.replace(/^\/+/, '');
}

export function imageKeyUrl(key?: string | null): string | undefined {
  return mediaUrl(key);
}
