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

export interface Post {
  id: number;
  slug: string;
  title: string;
  excerpt: string;
  body_md: string;       // nội dung markdown
  hero_key: string;      // R2 image key (qua mediaUrl)
  status: 'draft' | 'published';
  published_at: string | null;  // ISO-8601, null khi draft
  updated_at: string;           // ISO-8601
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

// ─── Slot images (gán ảnh theo vị trí — bảng slot_images) ────────────────────
// slot_id = id slot trong admin/slots.js; media_key = R2 key (qua /media/<key>).
// Public pages load 1 lần qua getSlotImages → resolveSlot (lib/images.ts).

/** Map slot_id → media_key. CHỈ trả slot có media_key thật (bỏ row trống → caller fallback tĩnh). */
export async function getSlotImages(db: D1Database): Promise<Map<string, string>> {
  const { results } = await db
    .prepare("SELECT slot_id, media_key FROM slot_images WHERE media_key != ''")
    .all<{ slot_id: string; media_key: string }>();
  return new Map((results ?? []).map((r) => [r.slot_id, r.media_key]));
}

/** Gán (hoặc xoá nếu key rỗng) ảnh cho 1 slot. UPSERT idempotent theo slot_id. */
export async function setSlotImage(db: D1Database, slotId: string, mediaKey: string): Promise<void> {
  await db
    .prepare(
      'INSERT INTO slot_images (slot_id, media_key) VALUES (?, ?) ON CONFLICT(slot_id) DO UPDATE SET media_key = excluded.media_key',
    )
    .bind(slotId, mediaKey ?? '')
    .run();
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

// ─── Posts (blog / cẩm nang) ─────────────────────────────────────────────────
// body_md = markdown; render → HTML ở page (marked). hero_key = R2 key (mediaUrl).

const POST_COLS = 'id, slug, title, excerpt, body_md, hero_key, status, published_at, updated_at';

/**
 * List bài viết. Mặc định trả TẤT CẢ (cho admin T3.5); truyền {status:'published'}
 * để chỉ lấy bài đã đăng (trang /blog public). Sắp mới nhất trước:
 * published_at DESC (NULL — draft chưa đăng — xuống cuối), rồi updated_at DESC.
 */
export async function listPosts(
  db: D1Database,
  opts: { status?: 'draft' | 'published' } = {},
): Promise<Post[]> {
  const order = 'ORDER BY (published_at IS NULL), published_at DESC, updated_at DESC';
  const stmt = opts.status
    ? db.prepare(`SELECT ${POST_COLS} FROM posts WHERE status = ? ${order}`).bind(opts.status)
    : db.prepare(`SELECT ${POST_COLS} FROM posts ${order}`);
  const { results } = await stmt.all<Post>();
  return results ?? [];
}

export async function getPost(db: D1Database, slug: string): Promise<Post | null> {
  return db
    .prepare(`SELECT ${POST_COLS} FROM posts WHERE slug = ?`)
    .bind(slug)
    .first<Post>();
}

export async function createPost(
  db: D1Database,
  p: {
    slug: string;
    title: string;
    excerpt?: string;
    body_md?: string;
    hero_key?: string;
    status?: 'draft' | 'published';
    published_at?: string | null;
  },
): Promise<void> {
  // published_at: nếu publish mà chưa truyền → datetime('now'); draft → NULL.
  const status = p.status ?? 'draft';
  const publishedAt =
    p.published_at !== undefined ? p.published_at : status === 'published' ? null : null;
  await db
    .prepare(
      `INSERT INTO posts (slug, title, excerpt, body_md, hero_key, status, published_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, COALESCE(?, CASE WHEN ? = 'published' THEN datetime('now') ELSE NULL END), datetime('now'))
       ON CONFLICT(slug) DO UPDATE SET
         title        = excluded.title,
         excerpt      = excluded.excerpt,
         body_md      = excluded.body_md,
         hero_key     = excluded.hero_key,
         status       = excluded.status,
         published_at = excluded.published_at,
         updated_at   = datetime('now')`,
    )
    .bind(
      p.slug,
      p.title,
      p.excerpt ?? '',
      p.body_md ?? '',
      p.hero_key ?? '',
      status,
      publishedAt,
      status,
    )
    .run();
}

/** Update theo slug. Chỉ ghi field được truyền (partial). Trả false nếu không có bài. */
export async function updatePost(
  db: D1Database,
  slug: string,
  patch: Partial<{
    title: string;
    excerpt: string;
    body_md: string;
    hero_key: string;
    status: 'draft' | 'published';
    published_at: string | null;
  }>,
): Promise<boolean> {
  const sets: string[] = [];
  const vals: (string | null)[] = [];
  for (const col of ['title', 'excerpt', 'body_md', 'hero_key', 'status', 'published_at'] as const) {
    if (patch[col] !== undefined) {
      sets.push(`${col} = ?`);
      vals.push(patch[col] as string | null);
    }
  }
  // Auto-stamp published_at khi chuyển sang published mà caller chưa set tay.
  if (patch.status === 'published' && patch.published_at === undefined) {
    sets.push(`published_at = COALESCE(published_at, datetime('now'))`);
  }
  sets.push(`updated_at = datetime('now')`);
  const res = await db
    .prepare(`UPDATE posts SET ${sets.join(', ')} WHERE slug = ?`)
    .bind(...vals, slug)
    .run();
  return (res.meta?.changes ?? 0) > 0;
}

export async function deletePost(db: D1Database, slug: string): Promise<boolean> {
  const res = await db.prepare('DELETE FROM posts WHERE slug = ?').bind(slug).run();
  return (res.meta?.changes ?? 0) > 0;
}

// ─── Admin CRUD (T3.5) ───────────────────────────────────────────────────────
// Hàm ghi cho admin panel. Public pages dùng các getter ở trên (chỉ đọc).

// Settings — ghi 1 key hoặc nhiều key (UPSERT idempotent).
export async function setSetting(db: D1Database, key: string, value: string): Promise<void> {
  await db
    .prepare('INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value')
    .bind(key, value ?? '')
    .run();
}

export async function setSettings(db: D1Database, entries: Record<string, string>): Promise<void> {
  const stmts = Object.entries(entries).map(([k, v]) =>
    db
      .prepare('INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value')
      .bind(k, v ?? ''),
  );
  if (stmts.length) await db.batch(stmts);
}

// Branches CRUD — id-based (cho phép đổi slug). saveBranch: có id = UPDATE, không = INSERT.
export interface BranchInput {
  id?: number;
  slug: string;
  name: string;
  address?: string;
  city?: string;
  district?: string;
  phone?: string;
  hours?: string;
  metric?: string;
  coach?: string;
  image_key?: string;
  sort?: number;
  is_main?: number;
}

export async function getBranchById(db: D1Database, id: number): Promise<Branch | null> {
  const row = await db
    .prepare('SELECT id, slug, name, address, city, district, phone, hours, metric, coach, image_key, sort, is_main FROM branches WHERE id = ?')
    .bind(id)
    .first<Omit<Branch, 'geo' | 'type'> & { is_main: number }>();
  return row ? mapBranch(row) : null;
}

export async function saveBranch(db: D1Database, b: BranchInput): Promise<void> {
  const v = [
    b.slug, b.name, b.address ?? '', b.city ?? '', b.district ?? '', b.phone ?? '',
    b.hours ?? '', b.metric ?? '', b.coach ?? '', b.image_key ?? '', b.sort ?? 0, b.is_main ? 1 : 0,
  ] as const;
  if (b.id) {
    await db
      .prepare(
        `UPDATE branches SET slug=?, name=?, address=?, city=?, district=?, phone=?, hours=?, metric=?, coach=?, image_key=?, sort=?, is_main=? WHERE id=?`,
      )
      .bind(...v, b.id)
      .run();
  } else {
    await db
      .prepare(
        `INSERT INTO branches (slug, name, address, city, district, phone, hours, metric, coach, image_key, sort, is_main) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`,
      )
      .bind(...v)
      .run();
  }
}

export async function deleteBranch(db: D1Database, id: number): Promise<boolean> {
  const res = await db.prepare('DELETE FROM branches WHERE id = ?').bind(id).run();
  return (res.meta?.changes ?? 0) > 0;
}

// Programs CRUD — id-based.
export interface ProgramInput {
  id?: number;
  slug: string;
  name: string;
  age?: string;
  tagline?: string;
  summary?: string;
  body?: string;
  accent?: string;
  image_key?: string;
  sort?: number;
}

export async function getProgramById(db: D1Database, id: number): Promise<Program | null> {
  return db
    .prepare('SELECT id, slug, name, age, age AS ages, tagline, summary, body, accent, image_key, sort FROM programs WHERE id = ?')
    .bind(id)
    .first<Program>();
}

export async function saveProgram(db: D1Database, p: ProgramInput): Promise<void> {
  const v = [
    p.slug, p.name, p.age ?? '', p.tagline ?? '', p.summary ?? '', p.body ?? '', p.accent ?? '', p.image_key ?? '', p.sort ?? 0,
  ] as const;
  if (p.id) {
    await db
      .prepare(`UPDATE programs SET slug=?, name=?, age=?, tagline=?, summary=?, body=?, accent=?, image_key=?, sort=? WHERE id=?`)
      .bind(...v, p.id)
      .run();
  } else {
    await db
      .prepare(`INSERT INTO programs (slug, name, age, tagline, summary, body, accent, image_key, sort) VALUES (?,?,?,?,?,?,?,?,?)`)
      .bind(...v)
      .run();
  }
}

export async function deleteProgram(db: D1Database, id: number): Promise<boolean> {
  const res = await db.prepare('DELETE FROM programs WHERE id = ?').bind(id).run();
  return (res.meta?.changes ?? 0) > 0;
}

// Posts CRUD id-based (cho admin — cho phép đổi slug; published_at auto-stamp khi publish).
export async function getPostById(db: D1Database, id: number): Promise<Post | null> {
  return db.prepare(`SELECT ${POST_COLS} FROM posts WHERE id = ?`).bind(id).first<Post>();
}

export async function savePost(
  db: D1Database,
  p: { id?: number; slug: string; title: string; excerpt?: string; body_md?: string; hero_key?: string; status?: 'draft' | 'published' },
): Promise<void> {
  const status = p.status ?? 'draft';
  if (p.id) {
    await db
      .prepare(
        `UPDATE posts SET slug=?, title=?, excerpt=?, body_md=?, hero_key=?, status=?,
           published_at = CASE WHEN ? = 'published' THEN COALESCE(published_at, datetime('now')) ELSE published_at END,
           updated_at = datetime('now')
         WHERE id = ?`,
      )
      .bind(p.slug, p.title, p.excerpt ?? '', p.body_md ?? '', p.hero_key ?? '', status, status, p.id)
      .run();
  } else {
    await db
      .prepare(
        `INSERT INTO posts (slug, title, excerpt, body_md, hero_key, status, published_at, updated_at)
         VALUES (?,?,?,?,?,?, CASE WHEN ? = 'published' THEN datetime('now') ELSE NULL END, datetime('now'))`,
      )
      .bind(p.slug, p.title, p.excerpt ?? '', p.body_md ?? '', p.hero_key ?? '', status, status)
      .run();
  }
}

export async function deletePostById(db: D1Database, id: number): Promise<boolean> {
  const res = await db.prepare('DELETE FROM posts WHERE id = ?').bind(id).run();
  return (res.meta?.changes ?? 0) > 0;
}
