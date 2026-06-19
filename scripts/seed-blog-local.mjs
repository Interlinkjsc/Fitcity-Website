#!/usr/bin/env node
// seed-blog-local.mjs — Seed bảng `posts` (D1 LOCAL) từ src/content/blog/*.md (DEV).
// Idempotent: INSERT ... ON CONFLICT(slug) DO UPDATE. Chạy sau khi migrations apply.
// Dùng: node scripts/seed-blog-local.mjs
//
// Nguồn md cũ (content collection) GIỮ NGUYÊN làm seed. Provision thật (remote) = T3.6.

import { execSync } from 'node:child_process';
import { readFileSync, readdirSync, writeFileSync, unlinkSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join, dirname, basename } from 'node:path';
import { tmpdir } from 'node:os';
import matter from 'gray-matter';

const __dir = dirname(fileURLToPath(import.meta.url));
const root = join(__dir, '..');
const blogDir = join(root, 'src/content/blog');

function d1file(sql) {
  const tmp = join(tmpdir(), `fitcity-blog-seed-${process.pid}.sql`);
  writeFileSync(tmp, sql, 'utf8');
  try {
    execSync(`npx wrangler d1 execute fitcity --local --file "${tmp}"`, { cwd: root, stdio: 'inherit' });
  } finally {
    try { unlinkSync(tmp); } catch {}
  }
}

const esc = (s) => String(s ?? '').replace(/'/g, "''");

// pubDate/updatedDate có thể là Date (YAML tự parse) hoặc string → chuẩn hoá ISO 'YYYY-MM-DD'.
function isoDate(v) {
  if (!v) return null;
  if (v instanceof Date) return v.toISOString().slice(0, 10);
  const d = new Date(v);
  return isNaN(d.getTime()) ? String(v) : d.toISOString().slice(0, 10);
}

const files = readdirSync(blogDir).filter((f) => f.endsWith('.md'));
if (files.length === 0) {
  console.error('[seed-blog] KHÔNG tìm thấy .md trong', blogDir);
  process.exit(1);
}

const rows = files.map((f) => {
  const slug = basename(f, '.md');
  const raw = readFileSync(join(blogDir, f), 'utf8');
  const { data: fm, content } = matter(raw);
  const published = isoDate(fm.pubDate) ?? isoDate(new Date());
  const updated = isoDate(fm.updatedDate) ?? published;
  // draft frontmatter → vẫn seed nhưng status=draft (giữ đúng ý nghĩa). Mặc định published.
  const status = fm.draft ? 'draft' : 'published';
  return { slug, title: fm.title ?? slug, excerpt: fm.description ?? '', body_md: content.trim(), status, published, updated };
});

const sql = rows
  .map(
    (r) => `INSERT INTO posts (slug, title, excerpt, body_md, hero_key, status, published_at, updated_at)
VALUES ('${esc(r.slug)}', '${esc(r.title)}', '${esc(r.excerpt)}', '${esc(r.body_md)}', '',
        '${esc(r.status)}', ${r.status === 'published' ? `'${esc(r.published)}'` : 'NULL'}, '${esc(r.updated)}')
ON CONFLICT(slug) DO UPDATE SET
  title=excluded.title, excerpt=excluded.excerpt, body_md=excluded.body_md,
  status=excluded.status, published_at=excluded.published_at, updated_at=excluded.updated_at;`,
  )
  .join('\n\n');

console.log(`[seed-blog] ${rows.length} bài → posts (D1 local)`);
d1file(sql);

console.log('[seed-blog] DONE — verify:');
console.log('  npx wrangler d1 execute fitcity --local --command "SELECT count(*) FROM posts"');
console.log('  npx wrangler d1 execute fitcity --local --command "SELECT slug,status FROM posts"');
