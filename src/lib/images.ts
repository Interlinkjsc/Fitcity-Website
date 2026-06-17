// images.ts — phân giải ảnh theo SLOT (build-time). Trả URL nếu file có trong public/, else undefined
// → MediaFrame/HeroCollage hiện placeholder. `file` PHẢI khớp path slot trong admin/slots.js để dashboard
// (admin/) up ảnh khách GHI ĐÈ đúng chỗ. Ảnh phục vụ tĩnh tại /images/... (nginx/Astro copy public/).
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';

const PUBLIC = fileURLToPath(new URL('../../public/', import.meta.url));
const base = import.meta.env.BASE_URL.replace(/\/+$/, '');

export function slotImg(file: string): string | undefined {
  const rel = file.replace(/^\/+/, '');
  if (!existsSync(join(PUBLIC, rel))) return undefined;
  return base + '/' + rel;
}
