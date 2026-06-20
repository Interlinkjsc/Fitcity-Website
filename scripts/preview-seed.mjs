// preview-seed.mjs — Seed D1 (migrations + content) + R2 (ảnh) QUA getPlatformProxy,
// để local preview (astro dev, cũng dùng getPlatformProxy) đọc ĐÚNG store đã seed.
// Vá sharp-edge: `wrangler d1 execute --local` và getPlatformProxy keying khác hash → lệch DB.
// Chỉ dùng cho PREVIEW/DEV local. Deploy thật vẫn dùng provision.mjs (remote, không lệch).
import { getPlatformProxy } from 'wrangler';
import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs';
import { join, relative, basename } from 'node:path';
import matter from 'gray-matter';
import { buildSlots } from '../admin/slots.js';

const ROOT = process.cwd();
const PUB = join(ROOT, 'public');
const esc = (s) => String(s ?? '').replace(/'/g, "''");
const IMG_EXT = { '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.gif': 'image/gif', '.svg': 'image/svg+xml', '.avif': 'image/avif', '.ico': 'image/x-icon' };

const { env, dispose } = await getPlatformProxy();
const DB = env.DB, MEDIA = env.MEDIA;

async function run(sql) {
  const s = sql.trim();
  if (!s || s.startsWith('--')) return;
  try { await DB.prepare(s).run(); }
  catch (e) {
    const m = String(e).toLowerCase();
    if (m.includes('duplicate column') || m.includes('already exists')) return; // idempotent
    throw e;
  }
}
const splitSql = (t) => t.split('\n').filter((l) => !l.trim().startsWith('--')).join('\n').split(';').map((s) => s.trim()).filter(Boolean);

// 1) migrations
for (const f of readdirSync(join(ROOT, 'migrations')).filter((f) => f.endsWith('.sql')).sort())
  for (const stmt of splitSql(readFileSync(join(ROOT, 'migrations', f), 'utf8'))) await run(stmt);
console.log('✓ migrations applied');

// 2) settings + branches + programs + posts (mirror provision.seedContent)
const branches = JSON.parse(readFileSync(join(ROOT, 'src/data/branches.json'), 'utf8'));
const programs = JSON.parse(readFileSync(join(ROOT, 'src/data/programs.json'), 'utf8'));
const SETTINGS = [
  ['hotline', '090.4554.333'], ['email', 'contact@fitcity.vn'],
  ['fb_url', 'https://www.facebook.com/profile.php?id=61573604414502'],
  ['hero_title', 'Vận động khoa học cho trẻ 6–16 tuổi'],
  ['home_hero_heading', 'Vận động khoa học cho trẻ 6–16 tuổi'],
  ['footer_text', 'FitCity — Hệ thống lớp GymKid · BoxingKid · PilatesKid tại Hà Nội & TP.HCM'],
  ['logo_key', 'logo/logo.webp'], ['logo_dark_key', 'logo/logo-dark.webp'],
];
for (const [k, v] of SETTINGS) await run(`INSERT OR REPLACE INTO settings (key, value) VALUES ('${esc(k)}','${esc(v)}')`);
for (let i = 0; i < branches.length; i++) {
  const b = branches[i], isMain = b.type === 'main' ? 1 : 0;
  const imageKey = b.images?.[0] ? b.images[0].replace(/^\/+/, '') : '';
  await run(`INSERT OR REPLACE INTO branches (slug,name,address,city,district,phone,hours,metric,coach,image_key,sort,is_main) VALUES ('${esc(b.slug)}','${esc(b.name)}','${esc(b.address)}','${esc(b.city)}','${esc(b.district)}','${esc(b.phone)}','${esc(b.hours)}','${esc(b.metric)}','${esc(b.coach)}','${esc(imageKey)}',${i},${isMain})`);
}
for (let i = 0; i < programs.length; i++) {
  const p = programs[i], a = p.ages || p.age || '';
  await run(`INSERT OR REPLACE INTO programs (slug,name,age,ages,tagline,summary,body,accent,image_key,sort) VALUES ('${esc(p.slug)}','${esc(p.name)}','${esc(a)}','${esc(a)}','${esc(p.tagline)}','${esc(p.summary || '')}','${esc(p.body || '')}','${esc(p.accent || '')}','',${i})`);
}
const blogDir = join(ROOT, 'src/content/blog');
const isoDate = (v) => { if (!v) return null; const d = v instanceof Date ? v : new Date(v); return isNaN(d.getTime()) ? String(v) : d.toISOString().slice(0, 10); };
let posts = 0;
if (existsSync(blogDir)) for (const f of readdirSync(blogDir).filter((f) => f.endsWith('.md'))) {
  const slug = basename(f, '.md');
  const { data: fm, content } = matter(readFileSync(join(blogDir, f), 'utf8'));
  const status = fm.draft ? 'draft' : 'published';
  const pub = isoDate(fm.pubDate) ?? isoDate(new Date());
  await run(`INSERT INTO posts (slug,title,excerpt,body_md,hero_key,status,published_at,updated_at) VALUES ('${esc(slug)}','${esc(fm.title ?? slug)}','${esc(fm.description ?? '')}','${esc(content.trim())}','','${esc(status)}',${status === 'published' ? `'${esc(pub)}'` : 'NULL'},'${esc(isoDate(fm.updatedDate) ?? pub)}') ON CONFLICT(slug) DO UPDATE SET title=excluded.title, excerpt=excluded.excerpt, body_md=excluded.body_md, status=excluded.status, published_at=excluded.published_at, updated_at=excluded.updated_at`);
  posts++;
}
console.log(`✓ seed D1: settings=${SETTINGS.length} branches=${branches.length} programs=${programs.length} posts=${posts}`);

// 3) R2 images → MEDIA + media rows
function scanImages(dir = join(PUB, 'images'), out = []) {
  if (!existsSync(dir)) return out;
  for (const name of readdirSync(dir)) {
    const abs = join(dir, name), st = statSync(abs);
    if (st.isDirectory()) scanImages(abs, out);
    else { const ext = name.slice(name.lastIndexOf('.')).toLowerCase(); if (IMG_EXT[ext]) {
      const rel = relative(PUB, abs).split('\\').join('/'); const seg = rel.split('/');
      out.push({ key: rel, abs, bytes: st.size, ext, grp: seg.length >= 3 ? seg[1] : 'general', filename: name });
    } }
  }
  return out;
}
const imgs = scanImages();
let up = 0;
for (const it of imgs) {
  await MEDIA.put(it.key, readFileSync(it.abs), { httpMetadata: { contentType: IMG_EXT[it.ext] } });
  await run(`INSERT OR REPLACE INTO media (key,filename,bytes,grp) VALUES ('${esc(it.key)}','${esc(it.filename)}',${it.bytes},'${esc(it.grp)}')`);
  up++;
}
console.log(`✓ R2 images: ${up}/${imgs.length} put`);

// 4) slot_images — seed mặc định: mỗi slot có file tĩnh trong public/images → media_key = chính path đó
// (ảnh đã ở R2 cùng key). OR IGNORE: không đè lựa chọn admin đã lưu. Trang public đọc qua getSlotImages.
let seededSlots = 0;
for (const s of buildSlots()) {
  if (!existsSync(join(PUB, s.file))) continue;
  await run(`INSERT OR IGNORE INTO slot_images (slot_id, media_key) VALUES ('${esc(s.id)}','${esc(s.file)}')`);
  seededSlots++;
}
console.log(`✓ slot_images seed: ${seededSlots} slot có ảnh tĩnh`);

const c = async (t) => (await DB.prepare(`SELECT count(*) c FROM ${t}`).first()).c;
console.log(`VERIFY via proxy → branches=${await c('branches')} programs=${await c('programs')} posts=${await c('posts')} media=${await c('media')} settings=${await c('settings')} slot_images=${await c('slot_images')}`);
await dispose();
