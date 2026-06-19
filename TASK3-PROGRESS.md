# TASK3 — Cloudflare SSR + D1 Progress

## T3.1 DONE (2026-06-20)

### Đã dựng

**T3.1a — Astro SSR adapter**
- `@astrojs/cloudflare@11.2.0` (compat với astro^4.x; v12+ cần Astro v6)
- `astro.config.mjs`: `output: 'server'` + `adapter: cloudflare({ platformProxy: { enabled: true } })`
- `vite.ssr.external: ['node:fs', 'node:path', 'node:url', 'node:os']` — tránh bundle node built-ins vào CF Worker
- Noop image service (Sharp không compat CF)
- `export const prerender = true` cho: chi-nhanh/[slug], chuong-trinh/[program], blog/[...slug], blog/index
- Build SSR: 11 chi nhánh + 4 chương trình + 5 blog + dynamic SSR pages — PASS

**T3.1b — wrangler.jsonc**
- `wrangler.jsonc`: bind `DB` (D1 fitcity) + `MEDIA` (R2 fitcity-media)
- `compatibility_flags: ["nodejs_compat"]`, date `2024-09-23`
- `database_id` placeholder `00000000-...` → thay bằng id thật sau provision (T3.6)
- `.dev.vars` gitignored cho local secrets
- `.wrangler/` gitignored (local state miniflare)

**T3.1c — D1 schema migrations**
- `migrations/0001_initial_schema.sql`: 5 bảng đầy đủ:
  - `settings(key PK, value)`
  - `branches(id, slug, name, address, city, phone, image_key, sort, is_main)`
  - `programs(id, slug, name, age, tagline, body, image_key, sort)`
  - `posts(id, slug, title, excerpt, body_md, hero_key, status, published_at, updated_at)`
  - `media(key PK, filename, alt, width, height, bytes, grp, uploaded_at)`
- `wrangler d1 migrations apply fitcity --local` → 10 cmds OK, 5 tables verified

**T3.1d — Smoke /healthz**
- `src/pages/healthz.astro`: SSR page đọc `Astro.locals.runtime.env.DB`
- Seed test: 4 settings + 2 branches
- Verified via `astro dev` (platformProxy): `settings(4) + branches(2)` render HTML OK

### Lệnh dev local

```bash
# Dev với platformProxy (đọc wrangler D1 state, migrations apply được)
npm run dev  # astro dev --port 4321

# Apply migrations vào D1 local
npx wrangler d1 migrations apply fitcity --local

# Seed data
npx wrangler d1 execute fitcity --local --command "INSERT INTO settings..."

# Verify tables
npx wrangler d1 execute fitcity --local --command "SELECT name FROM sqlite_master WHERE type='table'"

# Smoke test
curl http://localhost:4321/healthz
```

### Lưu ý kỹ thuật

- `astro dev` với `platformProxy` đọc D1 từ `.wrangler/state/v3/d1/` — cùng state với `wrangler d1` commands
- `wrangler pages dev dist --d1 DB=fitcity` dùng miniflare state riêng (`.wrangler/state/v3/d1/miniflare-D1DatabaseObject/`) — cần apply migration SQL trực tiếp vào sqlite file đó hoặc rebuild trước khi chạy
- `slotImg()` trong `images.ts` dùng `node:fs` → chỉ chạy ở build time, externalize trong vite.ssr

## T3.2 — Việc làm tiếp (Content layer)

Mục tiêu: refactor các trang SSR đọc từ D1 thay vì json tĩnh.

### Ưu tiên:
1. `src/pages/index.astro` — đọc `branches` + `programs` + `settings` từ D1
2. `src/pages/chi-nhanh/index.astro` — danh sách branches từ D1
3. `src/pages/dang-ky.astro` + `src/pages/lich-hoc.astro` — settings từ D1 (hotline, etc.)

### Pattern SSR đọc D1:
```astro
---
const env = (Astro.locals as { runtime?: { env: { DB: D1Database } } }).runtime?.env;
const branches = await env.DB.prepare('SELECT * FROM branches ORDER BY sort').all();
---
```

### Giữ nguyên (prerender từ json):
- `chi-nhanh/[slug].astro` — GIỮ prerender từ branches.json (T3.2 sẽ chuyển sang D1 dynamic)
- `chuong-trinh/[program].astro` — tương tự
- `blog/` — chuyển sang D1 posts (T3.4)

### Seed đầy đủ cần T3.6:
- `provision.mjs` đọc `src/data/branches.json` + `programs.json` + blog md → INSERT D1
