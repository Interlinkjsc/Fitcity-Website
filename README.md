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

## Cấu trúc
- `src/data/` — branches / programs / timetable / reviews (nguồn dữ liệu)
- `src/layouts/Base.astro` — SEO head + Nav + Footer + motion
- `src/components/` — UI tái dùng
- `src/pages/` — index, chương trình, chi nhánh/[slug], lịch học, blog
- `src/schema/` — JSON-LD (LocalBusiness, Organization)

## Sprint
S1 nền+design ✅ · S2 homepage · S3 chương trình · S4 11 chi nhánh · S5 lịch+form · S6 SEO+perf · S7 blog · S8 QA+launch
