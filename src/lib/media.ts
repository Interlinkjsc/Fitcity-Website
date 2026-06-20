// media.ts — helper URL ảnh R2 (runtime-safe, KHÔNG dùng node:fs như images.ts).
// Ảnh thật phục vụ qua route /media/<key> (đọc R2 binding MEDIA). Dùng ở page/component SSR.
const base = import.meta.env.BASE_URL.replace(/\/+$/, '');

/** Trả URL phục vụ object R2 theo key, vd mediaUrl('branches/hoang-cau.webp') → '/media/branches/hoang-cau.webp' */
export function mediaUrl(key: string): string {
  return base + '/media/' + key.replace(/^\/+/, '');
}

/**
 * Convention: image_key của branches/programs/settings = R2 object key (vd 'branches/cau-giay-hero.webp').
 * Dữ liệu seed cũ (T3.2) lỡ nhét path slot tĩnh kiểu 'images/branches/...' → KHÔNG phải R2 object.
 * Hàm này CHỈ trả /media/<key> khi key là R2 key thật (không prefix 'images/'); ngược lại trả undefined
 * để caller fallback slotImg (file tĩnh public/). KHÔNG bịa ảnh.
 */
export function imageKeyUrl(imageKey?: string | null): string | undefined {
  const k = (imageKey ?? '').replace(/^\/+/, '');
  if (!k || k.startsWith('images/')) return undefined;
  // Nếu là full URL (từ ERP API), trả thẳng.
  if (k.startsWith('http://') || k.startsWith('https://')) return k;
  return mediaUrl(k);
}

/**
 * Suy "mô tả ảnh ngắn" (alt) từ tên file khi người dùng để trống.
 * vd 'cau-giay-hero.webp' → 'Cau giay hero'. KHÔNG bắt người không-code phải nhập alt.
 */
export function altFromFilename(filename?: string | null): string {
  const name = (filename ?? '').split('/').pop() ?? '';
  const dot = name.lastIndexOf('.');
  const base = dot > 0 ? name.slice(0, dot) : name;
  const words = base.replace(/[_-]+/g, ' ').replace(/\s+/g, ' ').trim();
  if (!words) return 'Ảnh FitCity';
  return words.charAt(0).toUpperCase() + words.slice(1);
}

/** Đoán Content-Type từ đuôi file cho route /media (R2 metadata có thể trống). */
export function contentTypeFor(key: string): string {
  const ext = key.toLowerCase().split('.').pop() ?? '';
  switch (ext) {
    case 'webp': return 'image/webp';
    case 'png':  return 'image/png';
    case 'jpg':
    case 'jpeg': return 'image/jpeg';
    case 'gif':  return 'image/gif';
    case 'svg':  return 'image/svg+xml';
    case 'avif': return 'image/avif';
    case 'mp4':  return 'video/mp4';
    case 'webm': return 'video/webm';
    default:     return 'application/octet-stream';
  }
}
