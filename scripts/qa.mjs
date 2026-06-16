#!/usr/bin/env node
// QA tĩnh sau build (S8) — chạy: `node scripts/qa.mjs` (sau `npm run build`).
// Kiểm: (1) JSON-LD parse được toàn site; (2) 404.html + sitemap + robots tồn tại;
// (3) cảnh báo placeholder ảnh chưa có alt địa danh / link rỗng. Thoát 1 nếu có LỖI cứng.
import { readdir, readFile, stat } from 'node:fs/promises';
import { join, relative } from 'node:path';

const DIST = new URL('../dist/', import.meta.url).pathname;
const errors = [];
const warns = [];

async function walk(dir) {
  const out = [];
  for (const name of await readdir(dir)) {
    const p = join(dir, name);
    const s = await stat(p);
    if (s.isDirectory()) out.push(...(await walk(p)));
    else out.push(p);
  }
  return out;
}

async function exists(rel) {
  try { await stat(join(DIST, rel)); return true; } catch { return false; }
}

const files = await walk(DIST);
const htmls = files.filter((f) => f.endsWith('.html'));
if (!htmls.length) { console.error('✗ Không thấy dist/*.html — chạy `npm run build` trước.'); process.exit(1); }

let ldCount = 0;
const ldRe = /<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;

for (const f of htmls) {
  const html = await readFile(f, 'utf8');
  const rel = relative(DIST, f);
  let m;
  while ((m = ldRe.exec(html))) {
    ldCount++;
    try {
      const obj = JSON.parse(m[1].trim());
      if (!obj['@context']) warns.push(`${rel}: JSON-LD thiếu @context`);
    } catch (e) {
      errors.push(`${rel}: JSON-LD KHÔNG parse được — ${e.message}`);
    }
  }
  // title trống
  const title = (html.match(/<title>([\s\S]*?)<\/title>/i) || [, ''])[1].trim();
  if (!title) errors.push(`${rel}: thiếu <title>`);
  // meta description (on-page SEO)
  const desc = (html.match(/<meta\s+name=["']description["']\s+content=["']([\s\S]*?)["']/i) || [, ''])[1].trim();
  if (!desc) errors.push(`${rel}: thiếu meta description`);
  // chính xác MỘT <h1> mỗi trang (T6.6 on-page)
  const h1n = (html.match(/<h1\b/gi) || []).length;
  if (h1n === 0) warns.push(`${rel}: không có <h1>`);
  else if (h1n > 1) errors.push(`${rel}: có ${h1n} <h1> (chỉ nên 1)`);
  // canonical
  if (!/rel=["']canonical["']/.test(html)) warns.push(`${rel}: thiếu <link rel="canonical">`);
  // ảnh thật thiếu alt
  for (const im of html.match(/<img\b[^>]*>/gi) || []) {
    if (!/\balt=/.test(im)) errors.push(`${rel}: <img> thiếu alt`);
    else if (/\balt=["']["']/.test(im)) warns.push(`${rel}: <img> alt rỗng (cần mô tả có địa danh)`);
  }
  // anchor chết: href="#" hoặc href="" (cảnh báo — link mạng XH chờ URL thật)
  const deadHref = (html.match(/<a\b[^>]*\bhref=["'](#|)["'][^>]*>/gi) || []).length;
  if (deadHref) warns.push(`${rel}: ${deadHref} <a> href rỗng/"#" (link tạm, cần URL thật)`);
}

// Tài nguyên bắt buộc
for (const need of ['404.html', 'robots.txt', 'og-cover.svg']) {
  if (!(await exists(need))) errors.push(`Thiếu dist/${need}`);
}
const hasSitemap = (await exists('sitemap-index.xml')) || (await exists('sitemap-0.xml'));
if (!hasSitemap) errors.push('Thiếu sitemap (sitemap-index.xml / sitemap-0.xml)');

console.log(`\n— QA FitCity —`);
console.log(`Trang HTML: ${htmls.length} · khối JSON-LD: ${ldCount} · sitemap: ${hasSitemap ? 'OK' : 'THIẾU'}`);
if (warns.length) { console.log(`\n⚠ Cảnh báo (${warns.length}):`); warns.forEach((w) => console.log('  - ' + w)); }
if (errors.length) {
  console.error(`\n✗ LỖI (${errors.length}):`);
  errors.forEach((e) => console.error('  - ' + e));
  process.exit(1);
}
console.log('\n✓ QA PASS — JSON-LD parse sạch, tài nguyên SEO đủ.\n');
