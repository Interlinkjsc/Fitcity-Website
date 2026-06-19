#!/usr/bin/env node
// seed-d1-local.mjs — Seed D1 LOCAL từ branches.json + programs.json (DEV tiện ích).
// Idempotent: dùng INSERT OR REPLACE. Chạy sau khi migrations apply.
// Dùng: node scripts/seed-d1-local.mjs
//
// Provision thật (remote D1) dùng T3.6 provision.mjs.

import { execSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join, dirname } from 'node:path';

const __dir = dirname(fileURLToPath(import.meta.url));
const root = join(__dir, '..');

const branches = JSON.parse(readFileSync(join(root, 'src/data/branches.json'), 'utf8'));
const programs = JSON.parse(readFileSync(join(root, 'src/data/programs.json'), 'utf8'));

function d1(sql) {
  const escaped = sql.replace(/'/g, "''");  // D1 CLI không cần escape thêm — dùng exec với --command
  execSync(
    `npx wrangler d1 execute fitcity --local --command "${sql.replace(/"/g, '\\"')}"`,
    { cwd: root, stdio: 'pipe' }
  );
}

// Dùng file SQL thay vì inline command (tránh vấn đề shell escaping với text dài / dấu nháy)
import { writeFileSync, unlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join as j2 } from 'node:path';

function d1file(sql) {
  const tmp = j2(tmpdir(), `fitcity-seed-${Date.now()}.sql`);
  writeFileSync(tmp, sql, 'utf8');
  try {
    execSync(
      `npx wrangler d1 execute fitcity --local --file "${tmp}"`,
      { cwd: root, stdio: 'inherit' }
    );
  } finally {
    try { unlinkSync(tmp); } catch {}
  }
}

// ─── Settings seed ────────────────────────────────────────────────────────────
const SETTINGS = [
  ['hotline',    '090.4554.333'],
  ['email',      'contact@fitcity.vn'],
  ['fb_url',     'https://www.facebook.com/profile.php?id=61573604414502'],
  ['hero_title', 'Vận động khoa học cho trẻ 6–16 tuổi'],
  ['footer_text','FitCity — Hệ thống lớp GymKid · BoxingKid · PilatesKid tại Hà Nội & TP.HCM'],
];

const settingsSql = SETTINGS.map(([k, v]) => {
  const key = k.replace(/'/g, "''");
  const val = v.replace(/'/g, "''");
  return `INSERT OR REPLACE INTO settings (key, value) VALUES ('${key}', '${val}');`;
}).join('\n');

console.log(`[seed] settings: ${SETTINGS.length} rows`);
d1file(settingsSql);

// ─── Branches seed ────────────────────────────────────────────────────────────
const esc = (s) => String(s ?? '').replace(/'/g, "''");

const branchesSql = branches.map((b, i) => {
  const isMain = b.type === 'main' ? 1 : 0;
  const imageKey = b.images?.[0] ? b.images[0].replace(/^\/+/, '') : '';
  return `INSERT OR REPLACE INTO branches (slug, name, address, city, district, phone, hours, metric, coach, image_key, sort, is_main)
VALUES ('${esc(b.slug)}', '${esc(b.name)}', '${esc(b.address)}', '${esc(b.city)}', '${esc(b.district)}',
        '${esc(b.phone)}', '${esc(b.hours)}', '${esc(b.metric)}', '${esc(b.coach)}',
        '${esc(imageKey)}', ${i}, ${isMain});`;
}).join('\n');

console.log(`[seed] branches: ${branches.length} rows`);
d1file(branchesSql);

// ─── Programs seed ────────────────────────────────────────────────────────────
const programsSql = programs.map((p, i) => {
  return `INSERT OR REPLACE INTO programs (slug, name, age, ages, tagline, summary, body, accent, image_key, sort)
VALUES ('${esc(p.slug)}', '${esc(p.name)}', '${esc(p.ages || p.age || '')}', '${esc(p.ages || p.age || '')}',
        '${esc(p.tagline)}', '${esc(p.summary)}', '${esc(p.body || '')}',
        '${esc(p.accent || '')}', '', ${i});`;
}).join('\n');

console.log(`[seed] programs: ${programs.length} rows`);
d1file(programsSql);

console.log('[seed] DONE — verify:');
console.log('  npx wrangler d1 execute fitcity --local --command "SELECT count(*) FROM branches"');
console.log('  npx wrangler d1 execute fitcity --local --command "SELECT count(*) FROM programs"');
