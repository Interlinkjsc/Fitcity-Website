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
