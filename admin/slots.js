// slots.js — CATALOG slot ảnh, dựng TỪ data site (branches.json + programs.json) để KHÔNG lệch nguồn.
// Mỗi slot: { id, label, group, ratio, maxW, file } — `file` là path tương đối dưới PUBLIC_DIR
// (đồng bộ convention site: ảnh phục vụ tại /images/...). Output luôn .webp, ghi ĐÈ theo id.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));

function readJson(rel) {
  return JSON.parse(readFileSync(join(__dirname, '..', rel), 'utf8'));
}

// Hero collage (6 tile) — nhãn bám HeroCollage.astro.
const HERO_TILES = ['GymKid', 'Bật nhảy', 'PilatesKid', 'Tư thế', 'Khởi động', 'Nhóm nhỏ'];

export function buildSlots() {
  const branches = readJson('src/data/branches.json');
  const programs = readJson('src/data/programs.json');
  const slots = [];

  // ── Thương hiệu ────────────────────────────────────────────
  // Logo wordmark FitCity (Nav + Footer). Tỉ lệ ngang ~ 256x109.
  slots.push({ id: 'brand-logo', label: 'Logo FitCity (wordmark)', group: 'Thương hiệu', ratio: '256/109', maxW: 512, file: 'images/brand/logo.webp' });
  slots.push({ id: 'brand-logo-dark', label: 'Logo FitCity (nền tối)', group: 'Thương hiệu', ratio: '256/109', maxW: 512, file: 'images/brand/logo-dark.webp' });

  // ── Trang chủ ──────────────────────────────────────────────
  HERO_TILES.forEach((label, i) => {
    slots.push({
      id: `hero-${i + 1}`, label: `Hero collage — ${label}`, group: 'Trang chủ',
      ratio: i % 3 === 0 ? '3/4' : i >= 4 ? '1/1' : '4/3', maxW: 900, file: `images/home/hero-${i + 1}.webp`,
    });
  });
  slots.push({ id: 'home-featured', label: 'Trang chủ — chi nhánh nổi bật', group: 'Trang chủ', ratio: '4/5', maxW: 1400, file: 'images/home/featured.webp' });
  slots.push({ id: 'home-pose-before', label: 'Trang chủ — tư thế (trước)', group: 'Trang chủ', ratio: '3/4', maxW: 1000, file: 'images/home/pose-before.webp' });
  slots.push({ id: 'home-pose-after', label: 'Trang chủ — tư thế (sau)', group: 'Trang chủ', ratio: '3/4', maxW: 1000, file: 'images/home/pose-after.webp' });

  // ── Chi nhánh (×11): hero + 3 gallery ──────────────────────
  for (const b of branches) {
    slots.push({ id: `branch-${b.slug}-hero`, label: `${b.name} — không gian`, group: `Chi nhánh: ${b.name}`, ratio: '16/7', maxW: 1920, file: `images/branches/${b.slug}-hero.webp` });
    for (let g = 1; g <= 3; g++) {
      slots.push({ id: `branch-${b.slug}-g${g}`, label: `${b.name} — gallery ${g}`, group: `Chi nhánh: ${b.name}`, ratio: g === 1 ? '16/9' : '1/1', maxW: 1400, file: `images/branches/${b.slug}-g${g}.webp` });
    }
  }

  // ── Chương trình (×3): ảnh lớp + đo trước/sau ──────────────
  for (const p of programs) {
    slots.push({ id: `program-${p.slug}`, label: `${p.name} — lớp học`, group: `Chương trình: ${p.name}`, ratio: '4/5', maxW: 1400, file: `images/programs/${p.slug}.webp` });
    slots.push({ id: `program-${p.slug}-before`, label: `${p.name} — đo trước`, group: `Chương trình: ${p.name}`, ratio: '3/4', maxW: 1000, file: `images/programs/${p.slug}-before.webp` });
    slots.push({ id: `program-${p.slug}-after`, label: `${p.name} — đo sau`, group: `Chương trình: ${p.name}`, ratio: '3/4', maxW: 1000, file: `images/programs/${p.slug}-after.webp` });
  }

  return slots;
}
