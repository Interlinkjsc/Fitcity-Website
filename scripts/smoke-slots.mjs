// smoke-slots.mjs — verify UI3 (slot_images) end-to-end qua getPlatformProxy (D1-only, KHÔNG đụng R2).
// 1) seed slot_images mặc định từ ảnh tĩnh; 2) getSlotImages trả key; 3) override 1 slot → đọc lại;
// 4) in vài slot tiêu biểu mỗi nhóm để mắt thường kiểm. Dùng cho preview/dev local.
import { getPlatformProxy } from 'wrangler';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { buildSlots } from '../admin/slots.js';

const ROOT = process.cwd();
const PUB = join(ROOT, 'public');
const esc = (s) => String(s ?? '').replace(/'/g, "''");
const { env, dispose } = await getPlatformProxy();
const DB = env.DB;

// 0) bảng tồn tại?
const tbl = await DB.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='slot_images'").first();
if (!tbl) { console.error('✗ slot_images table KHÔNG tồn tại — chạy migration trước'); await dispose(); process.exit(1); }
console.log('✓ slot_images table tồn tại');

// 1) seed mặc định (OR IGNORE — không đè admin)
const slots = buildSlots();
let seeded = 0;
for (const s of slots) {
  if (!existsSync(join(PUB, s.file))) continue;
  await DB.prepare(`INSERT OR IGNORE INTO slot_images (slot_id, media_key) VALUES ('${esc(s.id)}','${esc(s.file)}')`).run();
  seeded++;
}
console.log(`✓ seed mặc định: ${seeded}/${slots.length} slot có ảnh tĩnh`);

// 2) getSlotImages (mirror lib/db.ts)
const { results } = await DB.prepare("SELECT slot_id, media_key FROM slot_images WHERE media_key != ''").all();
const map = new Map(results.map((r) => [r.slot_id, r.media_key]));
console.log(`✓ getSlotImages → ${map.size} slot có media_key`);

// 3) override 1 slot mỗi NHÓM mục tiêu (gallery cơ sở, before/after chương trình, hero collage trang chủ)
//    → key = ảnh KHÁC đang có, để chứng minh resolveSlot trả /media/<key MỚI>.
const OVERRIDES = [
  ['branch-hoang-cau-g1', 'images/home/featured.webp'],     // gallery cơ sở
  ['program-gymkid-before', 'images/home/pose-after.webp'], // before chương trình
  ['hero-1', 'images/programs/gymkid.webp'],                // collage trang chủ
];
for (const [id, key] of OVERRIDES)
  await DB.prepare(`INSERT INTO slot_images (slot_id, media_key) VALUES ('${esc(id)}','${esc(key)}') ON CONFLICT(slot_id) DO UPDATE SET media_key='${esc(key)}'`).run();

const { results: after } = await DB.prepare(`SELECT slot_id, media_key FROM slot_images WHERE slot_id IN ('branch-hoang-cau-g1','program-gymkid-before','hero-1')`).all();
console.log('✓ override 3 slot →');
for (const r of after) console.log(`   ${r.slot_id} → /media/${r.media_key}`);

// 4) mẫu mỗi nhóm
console.log('— mẫu slot mỗi nhóm —');
for (const id of ['brand-logo', 'home-featured', 'branch-hoang-cau-hero', 'branch-hoang-cau-g2', 'program-gymkid', 'program-gymkid-after']) {
  const k = map.get(id);
  console.log(`   ${id.padEnd(26)} → ${k ? '/media/' + k : '(trống → fallback tĩnh)'}`);
}

await dispose();
console.log('\n✅ smoke-slots OK');
