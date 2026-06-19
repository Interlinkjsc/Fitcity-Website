// seed-images.mjs — đổ ẢNH THẬT (placeholder) từ web FitCity cũ (ladicdn) vào public/images/ ĐÚNG path slot.
// Nguồn: /root/lucy-workspace/fitcity-oldsite-assets.md (scrape 2026-06-17). Ảnh thật = placeholder;
// dashboard (admin/) up ảnh khách sẽ GHI ĐÈ đúng path slot này (admin/slots.js cùng convention).
// Chạy: node scripts/seed-images.mjs  (cần ảnh nguồn ở /tmp/fc-src/src_<name>, tải bằng curl trước).
import sharp from 'sharp';
import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildSlots } from '../admin/slots.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, '..');
const PUBLIC = join(ROOT, 'public');
const SRC = process.env.FC_SRC_DIR || '/tmp/fc-src';

// ── Ảnh nguồn theo ngữ cảnh (tên = src_<key> trong SRC) ──────────────────
// Pool branch-hero: KHÔNG GIAN phòng tập / mặt tiền (ảnh rộng).
const POOL_HERO = ['z5', 'kiemtra', 'z4', 'chuyenmon2', 'staff3', 'pose4', 'staff2', 'staff6', 'chuyenmon1', 'staff1', 'pose2'];
// Pool gallery: hoạt động tập luyện + cộng đồng + nhóm nhỏ.
const POOL_GAL = ['pose1', 'pose3', 'pose2', 'kiemtra', 'pose4', 'z4', 'staff1', 'staff6', 'staff5', 'giaichay1', 'giaichay2', 'z1', 'z2', 'staff7', 'staff8', 'chuyenmon1', 'staff2', 'staff5'];

// Map TƯỜNG MINH cho slot trang chủ + chương trình (ảnh hợp ngữ cảnh từng slot).
const EXPLICIT = {
  // Logo wordmark THẬT từ web cũ (fit-favicon: chữ FIT trắng/cam + CITY trắng/xanh).
  // Nguồn: https://static.ladipage.net/5938d6181deeeec1a5d3ffaf/fit-favicon-20241102060702-c9ork.png
  'brand-logo': 'favicon',
  // Hero collage 6 tile — ảnh trẻ tập THẬT (không dùng graphic chữ).
  'hero-1': 'z4',       // GymKid (tập luyện phòng gym)
  'hero-2': 'pose2',    // Bật nhảy (đu xà)
  'hero-3': 'pose3',    // PilatesKid (bóng pilates)
  'hero-4': 'pose1',    // Tư thế (thảm)
  'hero-5': 'pose4',    // Khởi động
  'hero-6': 'staff6',   // Nhóm nhỏ
  'home-featured': 'z5',          // chi nhánh nổi bật — không gian phòng tập
  'home-pose-before': 'cond-spine', // tư thế trước — khám cột sống
  'home-pose-after': 'g3',          // tư thế sau — đứng thẳng (lưới đo)
  // Chương trình — ảnh lớp THẬT từ web cũ.
  'program-gymkid': 'pose1',          // coach + trẻ tập gym
  'program-gymkid-before': 'cond-suydd',
  'program-gymkid-after': 'g5',
  // BoxingKid = nội dung MỚI (web cũ chưa có) → KHÔNG có ảnh boxing thật.
  // Để trống có chủ đích → slotImg trả undefined → card hiện PLACEHOLDER rõ ràng.
  // 'program-boxingkid': (chưa có ảnh thật — chờ chủ nhân cấp)
  'program-pilateskid': 'pose3',      // pilates bóng + vòng
  'program-pilateskid-before': 'cond-beophi',
  'program-pilateskid-after': 'g7',
  'program-chinh-tu-the': 'pose2',    // pilates cadillac (lộ trình chỉnh tư thế)
  'program-chinh-tu-the-before': 'cond-spine',
  'program-chinh-tu-the-after': 'g6',
};

// Slug chi nhánh theo THỨ TỰ branches.json → index ổn định.
const branches = JSON.parse(readFileSync(join(ROOT, 'src/data/branches.json'), 'utf8'));

function srcPath(key) {
  return join(SRC, 'src_' + key);
}

// Quyết định ảnh nguồn cho 1 slot.
function pickSource(slot, branchIndex) {
  if (EXPLICIT[slot.id]) return EXPLICIT[slot.id];
  // branch hero
  let m = slot.id.match(/^branch-(.+)-hero$/);
  if (m) return POOL_HERO[branchIndex % POOL_HERO.length];
  // branch gallery gN
  m = slot.id.match(/^branch-(.+)-g(\d)$/);
  if (m) {
    const g = Number(m[2]);
    return POOL_GAL[(branchIndex * 3 + (g - 1)) % POOL_GAL.length];
  }
  return null;
}

function branchIndexOfSlot(slot) {
  const m = slot.id.match(/^branch-([a-z0-9-]+?)-(?:hero|g\d)$/);
  if (!m) return -1;
  return branches.findIndex((b) => b.slug === m[1]);
}

const slots = buildSlots();
let ok = 0, miss = 0, skipped = [];
for (const slot of slots) {
  const bi = branchIndexOfSlot(slot);
  const key = pickSource(slot, bi < 0 ? 0 : bi);
  if (!key) { skipped.push(slot.id + ' (no-map)'); continue; }
  const sp = srcPath(key);
  if (!existsSync(sp)) { miss++; skipped.push(slot.id + ' (src missing: ' + key + ')'); continue; }
  const dest = join(PUBLIC, slot.file);
  mkdirSync(dirname(dest), { recursive: true });
  await sharp(sp)
    .rotate()
    .resize({ width: slot.maxW, withoutEnlargement: true })
    .webp({ quality: 82 })
    .toFile(dest);
  ok++;
}
console.log(`[seed-images] wrote ${ok} ảnh, miss ${miss}, total slot ${slots.length}`);
if (skipped.length) console.log('skipped:\n  ' + skipped.join('\n  '));
