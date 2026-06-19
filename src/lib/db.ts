// db.ts — Data-access layer cho D1 (Cloudflare).
// Mỗi hàm nhận D1Database từ locals.runtime.env.DB và trả typed object.
import type { D1Database } from '@cloudflare/workers-types';

// ─── Types ───────────────────────────────────────────────────────────────────

export interface Branch {
  id: number;
  slug: string;
  name: string;
  address: string;
  city: string;
  district: string;
  phone: string;
  hours: string;
  metric: string;
  coach: string;
  image_key: string;
  sort: number;
  is_main: number;
  // Compat fields: geo luôn null (chưa có tọa độ thật), type derived từ is_main
  geo: { lat: null; lng: null };
  type: 'main' | 'franchise';
}

export interface Program {
  id: number;
  slug: string;
  name: string;
  age: string;    // cột gốc trong D1
  ages: string;   // alias — dùng trong templates (khớp programs.json)
  tagline: string;
  summary: string;
  body: string;
  accent: string;
  image_key: string;
  sort: number;
}

export interface Setting {
  key: string;
  value: string;
}

export interface Media {
  key: string;          // R2 object key (PK)
  filename: string;
  alt: string;
  width: number;
  height: number;
  bytes: number;
  grp: string;          // nhóm: branches/programs/blog/logo/general
  uploaded_at: string;
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

function mapBranch(row: Omit<Branch, 'geo' | 'type'> & { is_main: number }): Branch {
  return { ...row, geo: { lat: null, lng: null }, type: row.is_main === 1 ? 'main' : 'franchise' };
}

// ─── Settings ────────────────────────────────────────────────────────────────

export async function getSettings(db: D1Database): Promise<Record<string, string>> {
  const { results } = await db
    .prepare('SELECT key, value FROM settings ORDER BY key')
    .all<Setting>();
  return Object.fromEntries((results ?? []).map((r) => [r.key, r.value]));
}

// ─── Branches ────────────────────────────────────────────────────────────────

export async function getBranches(db: D1Database): Promise<Branch[]> {
  const { results } = await db
    .prepare('SELECT id, slug, name, address, city, district, phone, hours, metric, coach, image_key, sort, is_main FROM branches ORDER BY sort')
    .all<Omit<Branch, 'geo' | 'type'> & { is_main: number }>();
  return (results ?? []).map(mapBranch);
}

export async function getBranch(db: D1Database, slug: string): Promise<Branch | null> {
  const row = await db
    .prepare('SELECT id, slug, name, address, city, district, phone, hours, metric, coach, image_key, sort, is_main FROM branches WHERE slug = ?')
    .bind(slug)
    .first<Omit<Branch, 'geo' | 'type'> & { is_main: number }>();
  return row ? mapBranch(row) : null;
}

// ─── Programs ────────────────────────────────────────────────────────────────

export async function getPrograms(db: D1Database): Promise<Program[]> {
  const { results } = await db
    .prepare('SELECT id, slug, name, age, age AS ages, tagline, summary, body, accent, image_key, sort FROM programs ORDER BY sort')
    .all<Program>();
  return results ?? [];
}

export async function getProgram(db: D1Database, slug: string): Promise<Program | null> {
  return db
    .prepare('SELECT id, slug, name, age, age AS ages, tagline, summary, body, accent, image_key, sort FROM programs WHERE slug = ?')
    .bind(slug)
    .first<Program>();
}

// ─── Media (index R2 trong bảng `media` D1) ──────────────────────────────────
// `key` = R2 object key; file thật ở R2 (binding MEDIA), bảng này chỉ là index gallery.

const MEDIA_COLS = 'key, filename, alt, width, height, bytes, grp, uploaded_at';

export async function listMedia(db: D1Database, group?: string): Promise<Media[]> {
  const stmt = group
    ? db.prepare(`SELECT ${MEDIA_COLS} FROM media WHERE grp = ? ORDER BY uploaded_at DESC, key`).bind(group)
    : db.prepare(`SELECT ${MEDIA_COLS} FROM media ORDER BY uploaded_at DESC, key`);
  const { results } = await stmt.all<Media>();
  return results ?? [];
}

export async function getMedia(db: D1Database, key: string): Promise<Media | null> {
  return db
    .prepare(`SELECT ${MEDIA_COLS} FROM media WHERE key = ?`)
    .bind(key)
    .first<Media>();
}

export async function addMedia(
  db: D1Database,
  m: { key: string; filename?: string; alt?: string; width?: number; height?: number; bytes?: number; group?: string },
): Promise<void> {
  // INSERT OR REPLACE: gọi lại cùng key = cập nhật metadata (idempotent, hợp re-upload).
  await db
    .prepare(
      `INSERT INTO media (key, filename, alt, width, height, bytes, grp)
       VALUES (?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(key) DO UPDATE SET
         filename = excluded.filename,
         alt      = excluded.alt,
         width    = excluded.width,
         height   = excluded.height,
         bytes    = excluded.bytes,
         grp      = excluded.grp`,
    )
    .bind(
      m.key,
      m.filename ?? '',
      m.alt ?? '',
      m.width ?? 0,
      m.height ?? 0,
      m.bytes ?? 0,
      m.group ?? 'general',
    )
    .run();
}

export async function deleteMedia(db: D1Database, key: string): Promise<void> {
  // Chỉ xoá index row. Xoá object R2 thật do caller (admin T3.5) lo qua MEDIA.delete(key).
  await db.prepare('DELETE FROM media WHERE key = ?').bind(key).run();
}
