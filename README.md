# FitCity.vn — Web

Lớp vận động & chỉnh tư thế cho trẻ 5–16 tuổi (GymKid · PilatesKid · Chỉnh tư thế). 11 chi nhánh Hà Nội & TP.HCM.

## Tech
- **Astro** (static, SEO-first) + **Tailwind CSS v3** + **Vue islands**
- Motion: **Lenis** (smooth scroll) + **GSAP** (scroll-reveal) + video nền + **Rive** (khi cần) — khuôn cảm giác từ phive.pt
- 11 trang chi nhánh sinh từ `src/data/branches.json` (tránh trùng nội dung)

## Lệnh
```bash
npm install
npm run dev      # http://localhost:4321
npm run build    # → dist/ (HTML tĩnh)
npm run preview
```

## Provision — bàn giao khách (1 lệnh, idempotent)
Cắm Cloudflare API token (scope **D1 + Pages**) rồi chạy 1 lệnh → D1 + R2 đầy đủ content + ảnh, deploy là chạy:
```bash
CLOUDFLARE_API_TOKEN=... npm run provision      # THẬT: tạo D1+bucket + apply migrations + seed + sync ảnh R2
npm run provision:local                          # LOCAL miniflare (KHÔNG cần token) — test/dev
```
- Đọc creds R2 từ env hoặc `/root/.fitcity-r2-secrets` (Access Key/Secret/endpoint/bucket). **KHÔNG echo secret.**
- Idempotent: re-run an toàn (INSERT OR REPLACE / ON CONFLICT / kiểm tồn tại). Seed: `src/data/branches.json` (11) + `programs.json` (4) + `src/content/blog/*.md` (8) + settings. Sync ảnh: quét `public/images/**` → R2 (key giữ path `images/...`) + index bảng `media`.
- Thiếu CF API token (chỉ có token R2) → bỏ tạo D1/bucket (in cảnh báo), vẫn seed/sync nếu hạ tầng có; smoke upload R2 thật chứng minh đường live.

## Cấu trúc
- `src/data/` — branches / programs / timetable / reviews (nguồn dữ liệu)
- `src/layouts/Base.astro` — SEO head + Nav + Footer + motion
- `src/components/` — UI tái dùng
- `src/pages/` — index, chương trình, chi nhánh/[slug], lịch học, blog
- `src/schema/` — JSON-LD (LocalBusiness, Organization)

## Sprint
S1 nền+design ✅ · S2 homepage · S3 chương trình · S4 11 chi nhánh · S5 lịch+form · S6 SEO+perf · S7 blog · S8 QA+launch
