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

export function mediaUrl(key?: string | null): string | undefined {
  if (!key) return undefined;
  const mediaBase = (typeof process !== 'undefined' ? process.env.PUBLIC_MEDIA_URL : undefined)
    ?? import.meta.env.PUBLIC_MEDIA_URL
    ?? '/uploads';
  return mediaBase.replace(/\/+$/, '') + '/' + key;
}

export function imageKeyUrl(key?: string | null): string | undefined {
  if (!key) return undefined;
  const mediaBase = (typeof process !== 'undefined' ? process.env.PUBLIC_MEDIA_URL : undefined)
    ?? import.meta.env.PUBLIC_MEDIA_URL
    ?? '/uploads';
  return mediaBase.replace(/\/+$/, '') + '/' + key;
}
