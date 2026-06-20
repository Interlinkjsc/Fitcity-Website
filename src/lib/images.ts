// images.ts — phân giải ảnh theo SLOT (build-time). Trả URL nếu file có trong public/, else undefined
// → MediaFrame/HeroCollage hiện placeholder. `file` PHẢI khớp path slot trong admin/slots.js để dashboard
// (admin/) up ảnh khách GHI ĐÈ đúng chỗ. Ảnh phục vụ tĩnh tại /images/... (nginx/Astro copy public/).
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { mediaUrl } from './media';

const PUBLIC = fileURLToPath(new URL('../../public/', import.meta.url));
const base = import.meta.env.BASE_URL.replace(/\/+$/, '');

export function slotImg(file: string): string | undefined {
  const rel = file.replace(/^\/+/, '');
  if (!existsSync(join(PUBLIC, rel))) return undefined;
  return base + '/' + rel;
}

/**
 * Phân giải ảnh 1 SLOT: ưu tiên media_key trong slot_images (admin gán qua /admin/anh-vi-tri,
 * phục vụ /media/<key>), thiếu → fallback ảnh tĩnh public/ (slotImg). Thiếu cả hai → undefined
 * (MediaFrame/HeroCollage hiện placeholder, KHÔNG bịa ảnh).
 * @param map  kết quả getSlotImages(db) — load 1 lần mỗi trang.
 */
export function resolveSlot(
  map: Map<string, string>,
  slotId: string,
  fallbackFile: string,
): string | undefined {
  const key = map.get(slotId);
  if (key) return mediaUrl(key);
  return slotImg(fallbackFile);
}
