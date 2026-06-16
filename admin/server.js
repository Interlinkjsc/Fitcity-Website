// server.js — FitCity admin dashboard (HƯỚNG B): route ẨN + mật khẩu → up/đổi ảnh → sharp resize → ghi ĐÈ /images/.
// KHÔNG hardcode/echo mật khẩu. TỪ CHỐI start nếu thiếu FITCITY_ADMIN_PW.
// Đổi ảnh KHÔNG cần rebuild: ghi thẳng vào PUBLIC_DIR/images/ (site phục vụ tại /images/).
import express from 'express';
import multer from 'multer';
import sharp from 'sharp';
import crypto from 'node:crypto';
import { dirname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { mkdirSync } from 'node:fs';
import { buildSlots } from './slots.js';

const __dirname = dirname(fileURLToPath(import.meta.url));

// ── Config (env) ───────────────────────────────────────────
const PW = process.env.FITCITY_ADMIN_PW;
if (!PW || PW.trim().length < 6) {
  console.error('[fitcity-admin] TỪ CHỐI START: cần env FITCITY_ADMIN_PW (≥6 ký tự). KHÔNG hardcode.');
  process.exit(1);
}
const PORT = Number(process.env.PORT || 8790);
const HOST = process.env.HOST || '127.0.0.1'; // mặc định CHỈ localhost — Bill mở qua nginx route ẩn khi go-live.
const PUBLIC_DIR = process.env.PUBLIC_DIR || join(__dirname, '..', 'public');
// Route ẩn: mặc định 1 path khó đoán; Bill đổi qua env ADMIN_ROUTE khi go-live.
const ROUTE = ('/' + (process.env.ADMIN_ROUTE || 'studio-fitcity').replace(/^\/+|\/+$/g, ''));
const MAX_BYTES = 4 * 1024 * 1024; // 4MB

const SLOTS = buildSlots();
const SLOT_BY_ID = new Map(SLOTS.map((s) => [s.id, s]));

// Cookie token = HMAC(pw) — không lưu pw, so sánh hằng-thời-gian.
const TOKEN = crypto.createHmac('sha256', PW).update('fitcity-admin-v1').digest('hex');
const COOKIE = 'fcadm';

function parseCookies(req) {
  const out = {};
  (req.headers.cookie || '').split(';').forEach((p) => {
    const i = p.indexOf('=');
    if (i > 0) out[p.slice(0, i).trim()] = decodeURIComponent(p.slice(i + 1).trim());
  });
  return out;
}
function authed(req) {
  const t = parseCookies(req)[COOKIE];
  if (!t || t.length !== TOKEN.length) return false;
  try { return crypto.timingSafeEqual(Buffer.from(t), Buffer.from(TOKEN)); } catch { return false; }
}

const app = express();
app.disable('x-powered-by');
app.use(express.urlencoded({ extended: false }));
app.use(express.json());

const router = express.Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: MAX_BYTES, files: 1 } });

// ── Auth routes ────────────────────────────────────────────
router.post('/login', (req, res) => {
  const pw = (req.body && req.body.password) || '';
  let ok = false;
  try { ok = pw.length === PW.length && crypto.timingSafeEqual(Buffer.from(pw), Buffer.from(PW)); } catch { ok = false; }
  if (!ok) return res.status(401).json({ ok: false, error: 'Sai mật khẩu' });
  res.setHeader('Set-Cookie', `${COOKIE}=${TOKEN}; HttpOnly; SameSite=Strict; Path=${ROUTE}; Max-Age=43200`);
  res.json({ ok: true });
});
router.post('/logout', (req, res) => {
  res.setHeader('Set-Cookie', `${COOKIE}=; HttpOnly; SameSite=Strict; Path=${ROUTE}; Max-Age=0`);
  res.json({ ok: true });
});

// Gác auth cho mọi route phía dưới.
function gate(req, res, next) {
  if (!authed(req)) return res.status(401).json({ ok: false, error: 'Chưa đăng nhập' });
  next();
}

router.get('/slots', gate, (req, res) => {
  res.json({ ok: true, route: ROUTE, slots: SLOTS.map((s) => ({ ...s, url: '/' + s.file })) });
});

router.post('/upload/:id', gate, upload.single('file'), async (req, res) => {
  const slot = SLOT_BY_ID.get(req.params.id);
  if (!slot) return res.status(404).json({ ok: false, error: 'Slot không tồn tại' });
  if (!req.file) return res.status(400).json({ ok: false, error: 'Thiếu file' });
  // Validate THẬT bằng sharp (không tin mime client).
  let meta;
  try { meta = await sharp(req.file.buffer).metadata(); } catch { return res.status(400).json({ ok: false, error: 'File không phải ảnh hợp lệ' }); }
  if (!['jpeg', 'png', 'webp'].includes(meta.format)) {
    return res.status(400).json({ ok: false, error: `Định dạng ${meta.format} không hỗ trợ (chỉ jpg/png/webp)` });
  }
  // Path an toàn — chặn traversal: bắt buộc nằm trong PUBLIC_DIR.
  const dest = normalize(join(PUBLIC_DIR, slot.file));
  if (!dest.startsWith(PUBLIC_DIR + sep)) return res.status(400).json({ ok: false, error: 'Path không hợp lệ' });
  try {
    mkdirSync(dirname(dest), { recursive: true });
    await sharp(req.file.buffer)
      .rotate() // tôn trọng EXIF orientation
      .resize({ width: slot.maxW, withoutEnlargement: true })
      .webp({ quality: 82 })
      .toFile(dest); // GHI ĐÈ
  } catch (e) {
    return res.status(500).json({ ok: false, error: 'Lỗi xử lý ảnh: ' + e.message });
  }
  res.json({ ok: true, id: slot.id, url: '/' + slot.file + '?v=' + Date.now() });
});

app.use(ROUTE, router);

// Serve UI tĩnh + (tiện preview) ảnh đã up — CHỈ sau auth-gated UI; ảnh phục vụ read-only.
app.use(ROUTE, express.static(join(__dirname, 'public')));
app.use('/images', express.static(join(PUBLIC_DIR, 'images')));

// 404 mọi path khác (giữ route ẩn — không lộ gì).
app.use((req, res) => res.status(404).send('Not found'));

const server = app.listen(PORT, HOST, () => {
  console.log(`[fitcity-admin] live http://${HOST}:${PORT}${ROUTE}  ·  ${SLOTS.length} slot  ·  PUBLIC_DIR=${PUBLIC_DIR}`);
});

export { app, server, ROUTE, SLOTS };
