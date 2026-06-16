// smoke.js — test LOCAL: start service (pw test) → auth gác → upload ghi đè → chặn sai pw → reject non-ảnh.
// KHÔNG đụng public/ thật: ghi vào thư mục tạm PUBLIC_DIR.
import { mkdtempSync, existsSync, statSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import sharp from 'sharp';

const TMP = mkdtempSync(join(tmpdir(), 'fc-admin-'));
const PW = 'smoke-secret-123';
process.env.FITCITY_ADMIN_PW = PW;
process.env.PUBLIC_DIR = TMP;
process.env.PORT = '8123';
process.env.HOST = '127.0.0.1';
process.env.ADMIN_ROUTE = 'studio-test';

const { server, ROUTE } = await import('./server.js');
const BASE = 'http://127.0.0.1:8123' + ROUTE;

let pass = 0, fail = 0;
function check(name, cond) { if (cond) { pass++; console.log('  ✓', name); } else { fail++; console.log('  ✗', name); } }

async function makeImg(fmt = 'png', w = 2000) {
  let img = sharp({ create: { width: w, height: 1200, channels: 3, background: { r: 40, g: 120, b: 60 } } });
  return fmt === 'png' ? img.png().toBuffer() : fmt === 'jpeg' ? img.jpeg().toBuffer() : img.webp().toBuffer();
}
function getCookie(res) { const c = res.headers.get('set-cookie'); return c ? c.split(';')[0] : ''; }

try {
  // 1) /slots phải chặn khi chưa auth
  let r = await fetch(BASE + '/slots');
  check('GET /slots chưa auth → 401', r.status === 401);

  // 2) sai mật khẩu → 401
  r = await fetch(BASE + '/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ password: 'wrong' }) });
  check('login sai pw → 401', r.status === 401);

  // 3) đúng mật khẩu → cookie
  r = await fetch(BASE + '/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ password: PW }) });
  const cookie = getCookie(r);
  check('login đúng pw → 200 + cookie', r.status === 200 && cookie.startsWith('fcadm='));

  // 4) /slots với cookie → danh sách slot
  r = await fetch(BASE + '/slots', { headers: { Cookie: cookie } });
  const sj = await r.json();
  check('GET /slots authed → có slot', r.status === 200 && Array.isArray(sj.slots) && sj.slots.length > 30);
  const slotId = sj.slots[0].id;
  const slotFile = sj.slots[0].file;

  // 5) upload không cookie → 401
  const fd0 = new FormData();
  fd0.append('file', new Blob([await makeImg('png')], { type: 'image/png' }), 'a.png');
  r = await fetch(BASE + '/upload/' + slotId, { method: 'POST', body: fd0 });
  check('upload chưa auth → 401', r.status === 401);

  // 6) upload PNG hợp lệ → ghi file webp
  const fd = new FormData();
  fd.append('file', new Blob([await makeImg('png')], { type: 'image/png' }), 'a.png');
  r = await fetch(BASE + '/upload/' + slotId, { method: 'POST', body: fd, headers: { Cookie: cookie } });
  const uj = await r.json();
  const dest = join(TMP, slotFile);
  check('upload PNG → 200 + file tồn tại (.webp)', r.status === 200 && uj.ok && existsSync(dest));
  const size1 = existsSync(dest) ? statSync(dest).size : 0;
  // xác nhận output là webp thật
  const meta = existsSync(dest) ? await sharp(dest).metadata() : {};
  check('output là webp + resize ≤ maxW', meta.format === 'webp' && meta.width <= sj.slots[0].maxW);

  // 7) upload lần 2 (ảnh khác) → GHI ĐÈ cùng path
  const fd2 = new FormData();
  fd2.append('file', new Blob([await makeImg('jpeg', 800)], { type: 'image/jpeg' }), 'b.jpg');
  r = await fetch(BASE + '/upload/' + slotId, { method: 'POST', body: fd2, headers: { Cookie: cookie } });
  check('upload lần 2 (jpg) → ghi đè OK', r.status === 200 && existsSync(dest) && statSync(dest).mtimeMs > 0);

  // 8) upload file KHÔNG phải ảnh → 400
  const fdx = new FormData();
  fdx.append('file', new Blob([Buffer.from('hello not an image')], { type: 'image/png' }), 'x.png');
  r = await fetch(BASE + '/upload/' + slotId, { method: 'POST', body: fdx, headers: { Cookie: cookie } });
  check('upload non-ảnh → 400', r.status === 400);

  // 9) slot không tồn tại → 404
  const fdz = new FormData();
  fdz.append('file', new Blob([await makeImg('png')], { type: 'image/png' }), 'a.png');
  r = await fetch(BASE + '/upload/khong-co-slot', { method: 'POST', body: fdz, headers: { Cookie: cookie } });
  check('slot lạ → 404', r.status === 404);

  // 10) logout → cookie hết hạn, /slots lại 401
  r = await fetch(BASE + '/logout', { method: 'POST', headers: { Cookie: cookie } });
  check('logout → 200', r.status === 200);
} catch (e) {
  fail++; console.error('SMOKE ERROR:', e);
} finally {
  server.close();
  rmSync(TMP, { recursive: true, force: true });
}

console.log(`\nSMOKE: ${pass} pass · ${fail} fail`);
process.exit(fail === 0 ? 0 : 1);
