#!/usr/bin/env node
// provision.mjs — ⭐ 1 LỆNH idempotent: D1 + R2 + seed content + sync ẢNH (FITCITY-3.6).
// Bàn giao khách: cắm Cloudflare API token → `npm run provision` → D1+R2 đầy đủ
// content + ảnh, deploy là chạy. KHÔNG thao tác tay.
//
// Chế độ:
//   node provision.mjs --local     # miniflare local, KHÔNG cần token (test/dev)
//   node provision.mjs             # THẬT (remote): đọc creds env + /root/.fitcity-r2-secrets
//   node provision.mjs --dry       # chỉ in kế hoạch, không ghi
//
// Idempotent: mọi bước re-run an toàn (INSERT OR REPLACE / ON CONFLICT / kiểm tồn tại).
// KHÔNG echo secret (chỉ in "đã nạp creds R2").

import { execFileSync } from 'node:child_process';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import {
  readFileSync, writeFileSync, unlinkSync, existsSync, statSync, readdirSync,
} from 'node:fs';
import { join, dirname, basename, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { tmpdir } from 'node:os';
import crypto from 'node:crypto';
import matter from 'gray-matter';
import { buildSlots } from './admin/slots.js';

const execFileP = promisify(execFile);
const ROOT = dirname(fileURLToPath(import.meta.url));
const PUB = join(ROOT, 'public');
const DB_NAME = 'fitcity';
const R2_BINDING_BUCKET = 'fitcity-media';

// ── args ────────────────────────────────────────────────────────────────────
const ARGS = process.argv.slice(2);
const LOCAL = ARGS.includes('--local');
const DRY = ARGS.includes('--dry');
const MODE = LOCAL ? 'local' : 'remote';

const log = (...a) => console.log(...a);
const warn = (...a) => console.warn('⚠️ ', ...a);
const step = (s) => console.log(`\n━━ ${s}`);

log(`\n┏━ FitCity provision — chế độ: ${MODE}${DRY ? ' (DRY)' : ''}`);

// ── load creds (KHÔNG echo value) ────────────────────────────────────────────
function parseDotenv(path) {
  const out = {};
  if (!existsSync(path)) return out;
  for (const line of readFileSync(path, 'utf8').split('\n')) {
    const t = line.trim();
    if (!t || t.startsWith('#')) continue;
    const eq = t.indexOf('=');
    if (eq < 0) continue;
    const k = t.slice(0, eq).trim();
    let v = t.slice(eq + 1).trim();
    if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) v = v.slice(1, -1);
    out[k] = v;
  }
  return out;
}

// Thứ tự ưu tiên: env > /root/.fitcity-r2-secrets > .dev.vars (chỉ local)
const SECRETS_FILE = process.env.FITCITY_R2_SECRETS || '/root/.fitcity-r2-secrets';
const fileSecrets = parseDotenv(SECRETS_FILE);
const devVars = LOCAL ? parseDotenv(join(ROOT, '.dev.vars')) : {};
const cred = (k) => process.env[k] || fileSecrets[k] || devVars[k] || '';

const CF_API_TOKEN = cred('CLOUDFLARE_API_TOKEN');
const CF_ACCOUNT_ID = cred('CLOUDFLARE_ACCOUNT_ID');
const R2 = {
  accountId: CF_ACCOUNT_ID,
  bucket: cred('R2_BUCKET'),            // bucket THẬT để smoke (vd: newone)
  endpoint: cred('R2_ENDPOINT'),
  accessKey: cred('R2_ACCESS_KEY_ID'),
  secret: cred('R2_SECRET_ACCESS_KEY'),
};
const hasR2 = !!(R2.accountId && R2.accessKey && R2.secret && (R2.bucket || R2.endpoint));

if (!LOCAL) {
  if (CF_API_TOKEN) log('   ✅ đã nạp Cloudflare API token (D1/Pages scope)');
  else warn('CHƯA có CLOUDFLARE_API_TOKEN (D1+Pages) → KHÔNG tạo được D1/bucket; sẽ chỉ seed/sync nếu hạ tầng đã có.');
  if (hasR2) log('   ✅ đã nạp creds R2 (Access Key/Secret/endpoint)');
  else warn('CHƯA đủ creds R2 → bỏ smoke upload R2 thật.');
}

// ── wrangler helpers ─────────────────────────────────────────────────────────
const wEnv = { ...process.env };
if (CF_API_TOKEN) wEnv.CLOUDFLARE_API_TOKEN = CF_API_TOKEN;
if (CF_ACCOUNT_ID) wEnv.CLOUDFLARE_ACCOUNT_ID = CF_ACCOUNT_ID;

function wrangler(args, opts = {}) {
  return execFileSync('npx', ['wrangler', ...args], {
    cwd: ROOT, env: wEnv, stdio: opts.stdio || ['ignore', 'pipe', 'pipe'],
  }).toString();
}
function wranglerTry(args, opts = {}) {
  try { return { ok: true, out: wrangler(args, opts) }; }
  catch (e) { return { ok: false, out: (e.stdout?.toString() || '') + (e.stderr?.toString() || e.message) }; }
}

const D1_SCOPE = LOCAL ? '--local' : '--remote';

function d1exec(sql) {
  const tmp = join(tmpdir(), `fitcity-provision-${process.pid}-${sqlCounter++}.sql`);
  writeFileSync(tmp, sql, 'utf8');
  try {
    return wrangler(['d1', 'execute', DB_NAME, D1_SCOPE, '--file', tmp], { stdio: ['ignore', 'pipe', 'pipe'] });
  } finally { try { unlinkSync(tmp); } catch {} }
}
let sqlCounter = 0;

const esc = (s) => String(s ?? '').replace(/'/g, "''");

// ══════════════════════════════════════════════════════════════════════════════
// T3.6b — Tạo hạ tầng (D1 + R2 bucket) + apply migrations
// ══════════════════════════════════════════════════════════════════════════════
function ensureInfra() {
  step('T3.6b — Hạ tầng D1 + R2 bucket');

  if (LOCAL) {
    log('   • local miniflare: D1/R2 dựng tự động khi apply/put (không cần tạo).');
  } else if (!CF_API_TOKEN) {
    warn('bỏ qua tạo D1/bucket — cần CF API token (D1+Pages). Tiếp tục seed/sync trên hạ tầng có sẵn.');
  } else {
    // D1: tạo nếu chưa có → ghi database_id vào wrangler.jsonc
    const list = wranglerTry(['d1', 'list', '--json']);
    let dbId = null;
    if (list.ok) {
      try {
        const arr = JSON.parse(list.out);
        const found = arr.find((d) => d.name === DB_NAME);
        if (found) dbId = found.uuid || found.database_id || found.id;
      } catch {}
    }
    if (!dbId) {
      log(`   • tạo D1 '${DB_NAME}'…`);
      const cr = wranglerTry(['d1', 'create', DB_NAME]);
      const m = cr.out.match(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/);
      if (m) dbId = m[0];
      else warn('không tạo/parse được D1 id:\n' + cr.out.split('\n').slice(0, 4).join('\n'));
    } else {
      log(`   • D1 '${DB_NAME}' đã tồn tại (id …${dbId.slice(-6)}).`);
    }
    if (dbId && !DRY) writeDbId(dbId);

    // R2 bucket
    const bl = wranglerTry(['r2', 'bucket', 'list']);
    if (bl.ok && bl.out.includes(R2_BINDING_BUCKET)) {
      log(`   • R2 bucket '${R2_BINDING_BUCKET}' đã tồn tại.`);
    } else {
      log(`   • tạo R2 bucket '${R2_BINDING_BUCKET}'…`);
      const cr = wranglerTry(['r2', 'bucket', 'create', R2_BINDING_BUCKET]);
      if (!cr.ok && !/already (exists|owned)/i.test(cr.out)) warn('tạo bucket lỗi:\n' + cr.out.split('\n').slice(0, 3).join('\n'));
    }
  }

  // Apply migrations (idempotent: migrations dùng IF NOT EXISTS + wrangler theo dõi đã apply)
  if (DRY) { log('   • (dry) bỏ qua apply migrations.'); return; }
  if (!LOCAL && !CF_API_TOKEN) { warn('bỏ qua apply migrations (cần CF API token).'); return; }
  log('   • apply migrations…');
  const mg = wranglerTry(['d1', 'migrations', 'apply', DB_NAME, D1_SCOPE], { stdio: ['ignore', 'pipe', 'pipe'] });
  if (mg.ok) log('     ✅ migrations applied.');
  else warn('apply migrations:\n' + mg.out.split('\n').slice(-6).join('\n'));
}

function writeDbId(dbId) {
  const p = join(ROOT, 'wrangler.jsonc');
  const cur = readFileSync(p, 'utf8');
  if (cur.includes(`"${dbId}"`)) { log('     • wrangler.jsonc đã có database_id đúng.'); return; }
  const next = cur.replace(/("database_id":\s*)"[^"]*"/, `$1"${dbId}"`);
  if (next !== cur) { writeFileSync(p, next); log('     ✅ ghi database_id vào wrangler.jsonc.'); }
  else warn('không tìm thấy trường database_id trong wrangler.jsonc để ghi.');
}

// ══════════════════════════════════════════════════════════════════════════════
// T3.6c — Seed content (settings / branches / programs / posts) vào D1
// ══════════════════════════════════════════════════════════════════════════════
function seedContent() {
  step('T3.6c — Seed content vào D1');
  if (!LOCAL && !CF_API_TOKEN) { warn('bỏ qua seed D1 (cần CF API token để chạm remote D1).'); return null; }

  const branches = JSON.parse(readFileSync(join(ROOT, 'src/data/branches.json'), 'utf8'));
  const programs = JSON.parse(readFileSync(join(ROOT, 'src/data/programs.json'), 'utf8'));

  // settings: hero/footer/hotline/email/FB (acceptance) + logo keys
  const SETTINGS = [
    ['hotline', '090.4554.333'],
    ['email', 'contact@fitcity.vn'],
    ['fb_url', 'https://www.facebook.com/profile.php?id=61573604414502'],
    ['hero_title', 'Vận động khoa học cho trẻ 6–16 tuổi'],
    ['home_hero_heading', 'Vận động khoa học cho trẻ 6–16 tuổi'],
    ['footer_text', 'FitCity — Hệ thống lớp GymKid · BoxingKid · PilatesKid tại Hà Nội & TP.HCM'],
    ['logo_key', 'logo/logo.webp'],
    ['logo_dark_key', 'logo/logo-dark.webp'],
  ];

  const stmts = [];
  for (const [k, v] of SETTINGS)
    stmts.push(`INSERT OR REPLACE INTO settings (key, value) VALUES ('${esc(k)}', '${esc(v)}');`);

  for (let i = 0; i < branches.length; i++) {
    const b = branches[i];
    const isMain = b.type === 'main' ? 1 : 0;
    const imageKey = b.images?.[0] ? b.images[0].replace(/^\/+/, '') : '';
    stmts.push(
      `INSERT OR REPLACE INTO branches (slug, name, address, city, district, phone, hours, metric, coach, image_key, sort, is_main)
VALUES ('${esc(b.slug)}','${esc(b.name)}','${esc(b.address)}','${esc(b.city)}','${esc(b.district)}',` +
      `'${esc(b.phone)}','${esc(b.hours)}','${esc(b.metric)}','${esc(b.coach)}','${esc(imageKey)}',${i},${isMain});`);
  }

  for (let i = 0; i < programs.length; i++) {
    const p = programs[i];
    stmts.push(
      `INSERT OR REPLACE INTO programs (slug, name, age, ages, tagline, summary, body, accent, image_key, sort)
VALUES ('${esc(p.slug)}','${esc(p.name)}','${esc(p.ages || p.age || '')}','${esc(p.ages || p.age || '')}',` +
      `'${esc(p.tagline)}','${esc(p.summary || '')}','${esc(p.body || '')}','${esc(p.accent || '')}','',${i});`);
  }

  // posts: từ src/content/blog/*.md
  const blogDir = join(ROOT, 'src/content/blog');
  const isoDate = (v) => {
    if (!v) return null;
    if (v instanceof Date) return v.toISOString().slice(0, 10);
    const d = new Date(v); return isNaN(d.getTime()) ? String(v) : d.toISOString().slice(0, 10);
  };
  const blogFiles = existsSync(blogDir) ? readdirSync(blogDir).filter((f) => f.endsWith('.md')) : [];
  for (const f of blogFiles) {
    const slug = basename(f, '.md');
    const { data: fm, content } = matter(readFileSync(join(blogDir, f), 'utf8'));
    const status = fm.draft ? 'draft' : 'published';
    const published = isoDate(fm.pubDate) ?? isoDate(new Date());
    const updated = isoDate(fm.updatedDate) ?? published;
    stmts.push(
      `INSERT INTO posts (slug, title, excerpt, body_md, hero_key, status, published_at, updated_at)
VALUES ('${esc(slug)}','${esc(fm.title ?? slug)}','${esc(fm.description ?? '')}','${esc(content.trim())}','',` +
      `'${esc(status)}',${status === 'published' ? `'${esc(published)}'` : 'NULL'},'${esc(updated)}')
ON CONFLICT(slug) DO UPDATE SET title=excluded.title, excerpt=excluded.excerpt, body_md=excluded.body_md,
  status=excluded.status, published_at=excluded.published_at, updated_at=excluded.updated_at;`);
  }

  // slot_images — seed mặc định: slot có ảnh tĩnh trong public/images → media_key = chính path đó
  // (ảnh đã sync R2 cùng key). OR IGNORE để KHÔNG đè lựa chọn admin đã lưu khi re-provision.
  let slotSeed = 0;
  for (const s of buildSlots()) {
    if (!existsSync(join(PUB, s.file))) continue;
    stmts.push(`INSERT OR IGNORE INTO slot_images (slot_id, media_key) VALUES ('${esc(s.id)}', '${esc(s.file)}');`);
    slotSeed++;
  }

  log(`   • settings=${SETTINGS.length} · branches=${branches.length} · programs=${programs.length} · posts=${blogFiles.length} · slot_images=${slotSeed}`);
  if (DRY) { log('   • (dry) bỏ qua ghi D1.'); return { branches: branches.length, programs: programs.length, posts: blogFiles.length }; }
  d1exec(stmts.join('\n'));
  log('   ✅ seed content xong.');
  return { branches: branches.length, programs: programs.length, posts: blogFiles.length };
}

// ══════════════════════════════════════════════════════════════════════════════
// T3.6d — Sync ẢNH lên R2 (local: wrangler --local · thật: S3 SigV4)
// ══════════════════════════════════════════════════════════════════════════════
const IMG_EXT = { '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.gif': 'image/gif', '.svg': 'image/svg+xml', '.avif': 'image/avif', '.ico': 'image/x-icon' };

function scanImages() {
  const dir = join(PUB, 'images');
  const out = [];
  const walk = (d) => {
    if (!existsSync(d)) return;
    for (const name of readdirSync(d)) {
      const abs = join(d, name);
      const st = statSync(abs);
      if (st.isDirectory()) walk(abs);
      else {
        const ext = name.slice(name.lastIndexOf('.')).toLowerCase();
        if (!IMG_EXT[ext]) continue;
        const rel = relative(PUB, abs).split('\\').join('/'); // images/branches/x.webp
        const seg = rel.split('/');
        const grp = seg.length >= 3 ? seg[1] : 'general'; // images/<grp>/...
        out.push({ key: rel, abs, bytes: st.size, ext, grp, filename: name });
      }
    }
  };
  walk(dir);
  return out;
}

async function pool(items, limit, fn) {
  const res = []; let i = 0;
  const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (i < items.length) { const idx = i++; res[idx] = await fn(items[idx], idx); }
  });
  await Promise.all(workers);
  return res;
}

async function syncImages() {
  step('T3.6d — Sync ảnh public/images/** → R2');
  const imgs = scanImages();
  log(`   • quét được ${imgs.length} ảnh.`);
  if (imgs.length === 0) { warn('không có ảnh để sync.'); return { count: 0 }; }
  if (DRY) { log('   • (dry) bỏ qua upload + media rows.'); return { count: imgs.length }; }

  let uploaded = 0;
  if (LOCAL) {
    // wrangler r2 object put fitcity-media/<key> --local --file <abs>  (pool 6)
    await pool(imgs, 6, async (it) => {
      try {
        await execFileP('npx', ['wrangler', 'r2', 'object', 'put', `${R2_BINDING_BUCKET}/${it.key}`, '--local', '--file', it.abs],
          { cwd: ROOT, env: wEnv });
        uploaded++;
      } catch (e) { warn(`R2 local put lỗi ${it.key}: ${(e.stderr || e.message || '').toString().slice(0, 120)}`); }
    });
    log(`   ✅ R2 local: upload ${uploaded}/${imgs.length} ảnh.`);
  } else {
    // THẬT: S3 PUT lên bucket binding (fitcity-media) qua SigV4 — chỉ khi đủ creds R2
    if (!hasR2) { warn('bỏ qua upload R2 thật (thiếu creds R2). Vẫn ghi media index để deploy sau sync được.'); }
    else {
      await pool(imgs, 6, async (it) => {
        try {
          const r = await r2Put(R2_BINDING_BUCKET, it.key, readFileSync(it.abs), IMG_EXT[it.ext]);
          if (r.ok) uploaded++; else warn(`R2 PUT ${it.key} → HTTP ${r.status}`);
        } catch (e) { warn(`R2 PUT lỗi ${it.key}: ${e.message}`); }
      });
      log(`   ✅ R2 thật: upload ${uploaded}/${imgs.length} ảnh lên '${R2_BINDING_BUCKET}'.`);
    }
  }

  // media index (D1) — INSERT OR REPLACE
  if (LOCAL || CF_API_TOKEN) {
    const stmts = imgs.map((it) =>
      `INSERT INTO media (key, filename, alt, width, height, bytes, grp) VALUES ` +
      `('${esc(it.key)}','${esc(it.filename)}','',0,0,${it.bytes},'${esc(it.grp)}') ` +
      `ON CONFLICT(key) DO UPDATE SET filename=excluded.filename, bytes=excluded.bytes, grp=excluded.grp;`);
    d1exec(stmts.join('\n'));
    log(`   ✅ media index: ${imgs.length} rows.`);
  } else {
    warn('bỏ qua ghi media index (cần CF API token chạm remote D1).');
  }
  return { count: imgs.length, uploaded };
}

// ── AWS SigV4 cho R2 (S3 API) — không cần thêm dependency ─────────────────────
const sha256hex = (d) => crypto.createHash('sha256').update(d).digest('hex');
const hmac = (key, msg) => crypto.createHmac('sha256', key).update(msg).digest();
const enc = (s) => encodeURIComponent(s).replace(/[!'()*]/g, (c) => '%' + c.charCodeAt(0).toString(16).toUpperCase());
const encPath = (p) => p.split('/').map(enc).join('/');

function r2Host() {
  if (R2.endpoint) return R2.endpoint.replace(/^https?:\/\//, '').replace(/\/+$/, '');
  return `${R2.accountId}.r2.cloudflarestorage.com`;
}

async function r2Request(method, bucket, key, query, body) {
  const host = r2Host();
  const now = new Date();
  const amzdate = now.toISOString().replace(/[:-]|\.\d{3}/g, '');     // YYYYMMDDTHHMMSSZ
  const datestamp = amzdate.slice(0, 8);
  const region = 'auto', service = 's3';
  const canonicalUri = '/' + bucket + (key ? '/' + encPath(key) : '');
  const canonicalQuery = Object.keys(query || {}).sort()
    .map((k) => `${enc(k)}=${enc(query[k])}`).join('&');
  const payloadHash = body ? sha256hex(body) : sha256hex('');
  const headers = {
    host,
    'x-amz-content-sha256': payloadHash,
    'x-amz-date': amzdate,
  };
  const signedHeaders = Object.keys(headers).sort().join(';');
  const canonicalHeaders = Object.keys(headers).sort().map((k) => `${k}:${headers[k]}\n`).join('');
  const canonicalRequest = [method, canonicalUri, canonicalQuery, canonicalHeaders, signedHeaders, payloadHash].join('\n');
  const scope = `${datestamp}/${region}/${service}/aws4_request`;
  const stringToSign = ['AWS4-HMAC-SHA256', amzdate, scope, sha256hex(canonicalRequest)].join('\n');
  const kDate = hmac('AWS4' + R2.secret, datestamp);
  const kRegion = hmac(kDate, region);
  const kService = hmac(kRegion, service);
  const kSigning = hmac(kService, 'aws4_request');
  const signature = crypto.createHmac('sha256', kSigning).update(stringToSign).digest('hex');
  headers['Authorization'] = `AWS4-HMAC-SHA256 Credential=${R2.accessKey}/${scope}, SignedHeaders=${signedHeaders}, Signature=${signature}`;
  const url = `https://${host}${canonicalUri}${canonicalQuery ? '?' + canonicalQuery : ''}`;
  const resp = await fetch(url, { method, headers, body });
  return resp;
}

async function r2Put(bucket, key, body, contentType) {
  const host = r2Host();
  const now = new Date();
  const amzdate = now.toISOString().replace(/[:-]|\.\d{3}/g, '');
  const datestamp = amzdate.slice(0, 8);
  const region = 'auto', service = 's3';
  const canonicalUri = '/' + bucket + '/' + encPath(key);
  const payloadHash = sha256hex(body);
  const headers = {
    'content-type': contentType || 'application/octet-stream',
    host,
    'x-amz-content-sha256': payloadHash,
    'x-amz-date': amzdate,
  };
  const signedHeaders = Object.keys(headers).sort().join(';');
  const canonicalHeaders = Object.keys(headers).sort().map((k) => `${k}:${headers[k]}\n`).join('');
  const canonicalRequest = ['PUT', canonicalUri, '', canonicalHeaders, signedHeaders, payloadHash].join('\n');
  const scope = `${datestamp}/${region}/${service}/aws4_request`;
  const stringToSign = ['AWS4-HMAC-SHA256', amzdate, scope, sha256hex(canonicalRequest)].join('\n');
  const kSigning = hmac(hmac(hmac(hmac('AWS4' + R2.secret, datestamp), region), service), 'aws4_request');
  const signature = crypto.createHmac('sha256', kSigning).update(stringToSign).digest('hex');
  headers['Authorization'] = `AWS4-HMAC-SHA256 Credential=${R2.accessKey}/${scope}, SignedHeaders=${signedHeaders}, Signature=${signature}`;
  const resp = await fetch(`https://${host}${canonicalUri}`, { method: 'PUT', headers, body });
  return { ok: resp.ok, status: resp.status };
}

// Smoke THẬT: upload 2-3 ảnh lên bucket R2 THẬT (R2_BUCKET, vd 'newone') + list lại.
async function r2Smoke() {
  step('T3.6d — Smoke R2 THẬT (chứng minh đường live)');
  if (DRY) { log('   • (dry) bỏ qua smoke upload.'); return; }
  if (!hasR2 || !R2.bucket) { warn('bỏ smoke R2 thật (thiếu creds hoặc R2_BUCKET).'); return; }
  const imgs = scanImages().slice(0, 3);
  if (imgs.length === 0) { warn('không có ảnh để smoke.'); return; }
  const prefix = 'fitcity-smoke/';
  let ok = 0;
  for (const it of imgs) {
    try {
      const r = await r2Put(R2.bucket, prefix + it.key, readFileSync(it.abs), IMG_EXT[it.ext]);
      if (r.ok) { ok++; log(`   ✅ PUT s3://${R2.bucket}/${prefix}${it.key} (${it.bytes}B) → ${r.status}`); }
      else warn(`PUT ${it.key} → HTTP ${r.status}`);
    } catch (e) { warn(`smoke PUT lỗi: ${e.message}`); }
  }
  // list lại để chứng minh
  try {
    const resp = await r2Request('GET', R2.bucket, '', { 'list-type': '2', prefix });
    const xml = await resp.text();
    const keys = [...xml.matchAll(/<Key>([^<]+)<\/Key>/g)].map((m) => m[1]);
    log(`   ✅ LIST s3://${R2.bucket}/${prefix} → ${keys.length} object(s): ${keys.join(', ') || '(rỗng)'}`);
  } catch (e) { warn(`list lỗi: ${e.message}`); }
  log(`   → smoke: ${ok}/${imgs.length} upload OK (đường R2 thật ${ok ? 'CHẠY ✓' : 'CHƯA xác nhận'}).`);
}

// ══════════════════════════════════════════════════════════════════════════════
// Verify (local) — đếm sau seed/sync
// ══════════════════════════════════════════════════════════════════════════════
function verifyLocal() {
  step('Verify (local) — đếm D1');
  const q = (sql) => {
    try {
      const out = wrangler(['d1', 'execute', DB_NAME, '--local', '--json', '--command', sql]);
      const j = JSON.parse(out);
      const rows = j[0]?.results || j.results || [];
      return rows[0] ? Object.values(rows[0])[0] : '?';
    } catch (e) { return 'ERR'; }
  };
  log(`   branches=${q('SELECT count(*) FROM branches')} · programs=${q('SELECT count(*) FROM programs')} · ` +
      `posts=${q('SELECT count(*) FROM posts')} · media=${q('SELECT count(*) FROM media')} · ` +
      `settings=${q('SELECT count(*) FROM settings')}`);
}

// ══════════════════════════════════════════════════════════════════════════════
// MAIN
// ══════════════════════════════════════════════════════════════════════════════
(async () => {
  ensureInfra();
  seedContent();
  await syncImages();
  if (!LOCAL) await r2Smoke();
  if (LOCAL) verifyLocal();
  log('\n┗━ provision XONG.\n');
})().catch((e) => { console.error('💥 provision lỗi:', e); process.exit(1); });
