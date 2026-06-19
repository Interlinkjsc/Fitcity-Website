#!/usr/bin/env node
// seed-media-local.mjs — DEV ONLY. Seed vài ảnh test vào R2 local (miniflare) + media rows D1 local.
// KHÔNG migrate toàn bộ ảnh (việc đó ở T3.6 provision.mjs). Chỉ đủ để verify route /media + gallery + wiring.
//
// Chạy: node scripts/seed-media-local.mjs
// Yêu cầu: đã `npx wrangler d1 migrations apply fitcity --local` (bảng media tồn tại).
import { execFileSync } from 'node:child_process';
import { statSync, writeFileSync, existsSync, mkdtempSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const PUB = join(ROOT, 'public');
const BUCKET = 'fitcity-media';

// [ R2 key , file nguồn (rel public/) , group , alt , gắn vào ]
const ITEMS = [
  { key: 'logo/logo.webp',                 file: 'images/brand/logo.webp',         grp: 'logo',     alt: 'FitCity logo' },
  { key: 'logo/logo-dark.webp',            file: 'images/brand/logo-dark.webp',    grp: 'logo',     alt: 'FitCity logo trắng' },
  { key: 'branches/cau-giay-hero.webp',    file: 'images/branches/cau-giay-hero.webp', grp: 'branches', alt: 'FitCity Cầu Giấy — không gian phòng tập' },
  { key: 'programs/gymkid.webp',           file: 'images/programs/gymkid.webp',    grp: 'programs', alt: 'Lớp GymKid' },
  { key: 'programs/pilateskid.webp',       file: 'images/programs/pilateskid.webp',grp: 'programs', alt: 'Lớp PilatesKid' },
];

// Gán key vào content để verify wiring (T3.3d)
const BRANCH_IMAGE = { slug: 'cau-giay', key: 'branches/cau-giay-hero.webp' };
const PROGRAM_IMAGES = [
  { slug: 'gymkid', key: 'programs/gymkid.webp' },
  { slug: 'pilateskid', key: 'programs/pilateskid.webp' },
];
const SETTINGS = [
  ['logo_key', 'logo/logo.webp'],
  ['logo_dark_key', 'logo/logo-dark.webp'],
];

function sh(cmd, args) {
  return execFileSync(cmd, args, { cwd: ROOT, stdio: ['ignore', 'pipe', 'pipe'] }).toString();
}
function sql(s) { return String(s).replace(/'/g, "''"); }

const rows = [];
for (const it of ITEMS) {
  const abs = join(PUB, it.file);
  if (!existsSync(abs)) { console.warn(`⚠️  bỏ qua (không có file): ${it.file}`); continue; }
  const bytes = statSync(abs).size;
  // 1. Put object vào R2 local
  sh('npx', ['wrangler', 'r2', 'object', 'put', `${BUCKET}/${it.key}`, '--local', '--file', abs]);
  console.log(`✅ R2 put  ${it.key}  (${bytes} bytes)`);
  rows.push({ ...it, bytes });
}

// 2. Dựng SQL: media rows + settings + image_key
const stmts = [];
for (const r of rows) {
  stmts.push(
    `INSERT INTO media (key, filename, alt, width, height, bytes, grp) VALUES ` +
    `('${sql(r.key)}', '${sql(r.file.split('/').pop())}', '${sql(r.alt)}', 0, 0, ${r.bytes}, '${sql(r.grp)}') ` +
    `ON CONFLICT(key) DO UPDATE SET filename=excluded.filename, alt=excluded.alt, bytes=excluded.bytes, grp=excluded.grp;`,
  );
}
for (const [k, v] of SETTINGS) {
  stmts.push(`INSERT INTO settings (key, value) VALUES ('${sql(k)}', '${sql(v)}') ON CONFLICT(key) DO UPDATE SET value=excluded.value;`);
}
// chỉ set image_key nếu key đó thực sự được seed (object có trong R2)
const seeded = new Set(rows.map((r) => r.key));
if (seeded.has(BRANCH_IMAGE.key)) {
  stmts.push(`UPDATE branches SET image_key='${sql(BRANCH_IMAGE.key)}' WHERE slug='${sql(BRANCH_IMAGE.slug)}';`);
}
for (const p of PROGRAM_IMAGES) {
  if (seeded.has(p.key)) stmts.push(`UPDATE programs SET image_key='${sql(p.key)}' WHERE slug='${sql(p.slug)}';`);
}

const tmp = join(mkdtempSync(join(tmpdir(), 'fc-media-')), 'seed.sql');
writeFileSync(tmp, stmts.join('\n'));
sh('npx', ['wrangler', 'd1', 'execute', 'fitcity', '--local', '--file', tmp]);
console.log(`✅ D1 seed: ${rows.length} media rows + ${SETTINGS.length} settings + image_key (1 branch, ${PROGRAM_IMAGES.length} programs)`);
console.log('→ Verify: npm run dev rồi mở /gallery-demo, /media/logo/logo.webp, /chi-nhanh/cau-giay');
