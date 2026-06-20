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

## T3.2 DONE (2026-06-20)

### Đã làm

**T3.2a — Data-access layer `src/lib/db.ts`**
- Type: `Branch` (với `geo`, `type` derived) + `Program` (`age AS ages`) + `Setting`
- Hàm: `getSettings(db)`, `getBranches(db)`, `getBranch(db, slug)`, `getPrograms(db)`, `getProgram(db, slug)`
- `import type { D1Database } from '@cloudflare/workers-types'`
- TypeScript build pass, compatible với `branchSchema()` + `programServiceSchema()` trong jsonld.ts

**T3.2b — Migration 0002 + seed**
- `migrations/0002_branches_programs_extra.sql`: thêm `district/hours/metric/coach` cho branches; `summary/accent/ages` cho programs
- `scripts/seed-d1-local.mjs`: đọc branches.json + programs.json → INSERT OR REPLACE vào D1 local qua tmp SQL file
- Kết quả verify: branches = 11, programs = 4 ✓

**T3.2c — Refactor trang đọc D1 (SSR, prerender=false)**
- `src/pages/index.astro`: `export const prerender = false`, `getBranches + getPrograms`
- `src/pages/chi-nhanh/index.astro`: `export const prerender = false`, `getBranches`
- `src/pages/chi-nhanh/[slug].astro`: XÓA `prerender=true + getStaticPaths`, SSR slug lookup, 404 nếu không tìm thấy
- `src/pages/chuong-trinh/[program].astro`: XÓA `prerender=true + getStaticPaths`, SSR program lookup, 404 nếu không tìm thấy
- `src/pages/lich-hoc.astro`: `export const prerender = false`, `getBranches`
- `slotImg()` giữ nguyên trong SSR pages: CF worker trả `undefined` (node:fs/existsSync=false) → MediaFrame placeholder. T3.3 sẽ thay bằng R2 URL.
- json tĩnh (`branches.json`, `programs.json`) GIỮ NGUYÊN làm nguồn seed, không xóa.
- Blog pages (`/blog/*`) vẫn `prerender = true` từ markdown content collection — KHÔNG đụng.

**T3.2d — Test verify**
- `npm run build` PASS (zero TypeScript errors)
- `curl /chi-nhanh/hoang-cau` → 200, title "FitCity Hoàng Cầu", meta "P. Ô Chợ Dừa, Hà Nội" — data từ D1 ✓
- `curl /chuong-trinh/gymkid` → 200, title "GymKid — Vận động & phát triển chiều cao", summary từ D1 ✓
- `curl /chi-nhanh/unknown-slug` → 404 ✓
- `curl /chuong-trinh/nonexistent` → 404 ✓

### Lệnh dev local

```bash
# Apply migration + seed D1 local
npx wrangler d1 migrations apply fitcity --local
node scripts/seed-d1-local.mjs

# Verify
npx wrangler d1 execute fitcity --local --command "SELECT count(*) FROM branches"  # 11
npx wrangler d1 execute fitcity --local --command "SELECT count(*) FROM programs"  # 4

# Dev server (platformProxy đọc D1 local)
npm run dev  # :4321
```

### Còn lại cho T3.3 (R2 media/gallery)
- `slotImg()` trong SSR pages hiện trả `undefined` (placeholder) — T3.3 thay bằng `image_key` R2 lookup
- Media upload + gallery grid cho từng chi nhánh
- Logo CMS qua R2

## T3.3 DONE (2026-06-20) — R2 media layer + gallery

### Cơ chế R2 (ảnh sống trong R2, không repo)
- Binding `MEDIA` (R2 bucket `fitcity-media`) đã khai ở `wrangler.jsonc` (T3.1). Bảng `media` (D1) = index gallery, `key` = R2 object key.
- Ảnh thật phục vụ qua route SSR `/media/<key>` — KHÔNG nằm trong dist/repo.

**T3.3a — Media data layer (`src/lib/db.ts`)**
- Type `Media` (khớp cột bảng media: key/filename/alt/width/height/bytes/grp/uploaded_at).
- Hàm: `listMedia(db, group?)`, `getMedia(db, key)`, `addMedia(db, {key,...})` (UPSERT idempotent ON CONFLICT(key)), `deleteMedia(db, key)` (chỉ xoá index row; object R2 do admin T3.5 lo).

**T3.3b — Route serve ảnh `src/pages/media/[...key].ts`**
- `prerender = false`. Đọc `locals.runtime.env.MEDIA.get(key)` → trả ArrayBuffer + Content-Type (metadata R2 hoặc đoán theo đuôi) + `cache-control: public, max-age=31536000, immutable` + etag. 404 nếu không có; 500 nếu thiếu binding.
- ⚠️ Dùng `obj.arrayBuffer()` thay vì stream `obj.body`: stream R2 KHÔNG serialize qua `platformProxy` (astro dev) → DevalueError "Cannot stringify non-POJOs". Buffer chạy đúng cả dev local lẫn CF Worker; ảnh nhỏ nên OK.
- Helper `src/lib/media.ts`: `mediaUrl(key)` → `/media/<key>`; `contentTypeFor(ext)`; `imageKeyUrl(image_key)` (xem T3.3d).

**T3.3c — Component gallery + picker (`src/components/Gallery.astro`)**
- Props: `db`, `group?` (lọc nhóm), `picker?`, `name?`, `selected?`. Render grid thumbnail từ `listMedia()`, ảnh qua `mediaUrl(key)`.
- Chế độ `picker=true` = MediaPicker (dùng lại admin T3.5): click ảnh → cập nhật `<input hidden name>` + bắn `CustomEvent('media:pick', {detail:{key,alt}})`.
- Trang demo `src/pages/gallery-demo.astro` (noindex, loại khỏi sitemap): gallery tất cả + theo nhóm + picker.

**T3.3d — Nối ảnh vào content**
- ⚠️ Convention: `image_key` (branches/programs/settings) = **R2 object key** (vd `branches/cau-giay-hero.webp`, KHÔNG prefix `images/`).
- Seed cũ T3.2 lỡ nhét path slot `images/branches/<slug>-hero.webp` (file tĩnh public/, không phải R2). `imageKeyUrl()` CHỈ trả `/media/<key>` khi key là R2 key thật; giá trị legacy `images/...` → undefined → page fallback `slotImg()` (file tĩnh, không vỡ). KHÔNG bịa ảnh.
- `chi-nhanh/[slug]` + `chuong-trinh/[program]`: hero = `imageKeyUrl(image_key) ?? slotImg(...)`.
- Logo CMS: `settings.logo_key`/`logo_dark_key` → Base → Nav/Footer (prop `logoKey`/`logoDarkKey`, dùng `mediaUrl`, giữ fallback slot F-badge). `index.astro` đọc settings và truyền xuống (mẫu luồng; các trang khác thêm sau khi cần).

**T3.3e — Seed media local + verify**
- `scripts/seed-media-local.mjs` (DEV ONLY): put 5 ảnh test vào R2 local (`wrangler r2 object put fitcity-media/<key> --local`) + media rows + settings logo + set image_key demo (cau-giay, gymkid, pilateskid). KHÔNG migrate toàn bộ (việc của T3.6 provision).

### Verify (astro dev + platformProxy, R2/D1 local miniflare)
- `/media/logo/logo.webp` → 200, `image/webp`, 10606 bytes (đúng file), cache+etag ✓
- `/media/programs/gymkid.webp` → 200, 36438 bytes ✓ · `/media/nope.webp` → 404 ✓
- `/gallery-demo` → 200, render 5 ảnh /media + picker ✓
- `/chi-nhanh/cau-giay` → hero `/media/branches/cau-giay-hero.webp` (R2) ✓
- `/chuong-trinh/gymkid` → `/media/programs/gymkid.webp` (R2) ✓
- `/` → Nav `/media/logo/logo.webp` + Footer `/media/logo/logo-dark.webp` (logo từ settings R2) ✓
- `/chi-nhanh/hoang-cau` (legacy image_key) → hero static `/images/...`, 0 ảnh /media (KHÔNG regression, không trỏ R2 404) ✓
- `npm run build` PASS (zero TS errors).

### Lệnh dev local
```bash
npx wrangler d1 migrations apply fitcity --local   # bảng media (T3.1)
node scripts/seed-media-local.mjs                  # seed ảnh R2 local + media rows
npm run dev                                         # :4321 (platformProxy đọc R2/D1 local)
curl http://localhost:4321/media/logo/logo.webp -o /tmp/x.webp && file /tmp/x.webp
```

### Còn lại cho T3.4 (blog)
- Bảng `posts` đã tạo (T3.1). Cần: data layer posts (list/get) + trang `/blog` list + `/blog/[slug]` detail SSR đọc D1 (hiện blog vẫn prerender từ markdown content collection — sẽ chuyển sang D1).
- Ảnh hero blog: dùng `hero_key` (R2) qua `mediaUrl()` + Gallery/MediaPicker đã có.
- T3.6 provision: migrate TOÀN BỘ `public/images/**` → R2 + set image_key/logo_key đúng R2 key (thay giá trị legacy `images/...`).

## T3.4 DONE (2026-06-20) — Blog sống trong D1 (SSR + render markdown)

### Blog chuyển từ content-collection → D1
Trang blog cũ prerender từ `src/content/blog/*.md` (content collection). T3.4 chuyển sang **đọc bảng `posts` (D1) SSR** (`prerender=false`). Md cũ GIỮ NGUYÊN làm nguồn seed.

**T3.4a — Posts data layer (`src/lib/db.ts`)**
- Type `Post` (khớp cột: id/slug/title/excerpt/body_md/hero_key/status/published_at/updated_at).
- `listPosts(db, {status?})` — không truyền status = tất cả (admin T3.5); `{status:'published'}` cho /blog public. Sắp: `(published_at IS NULL), published_at DESC, updated_at DESC` (draft xuống cuối, bài mới lên đầu).
- `getPost(db, slug)` · `createPost(db, {...})` (UPSERT ON CONFLICT slug, auto-stamp published_at khi publish) · `updatePost(db, slug, patch)` (partial, trả bool theo meta.changes) · `deletePost(db, slug)` (trả bool).

**T3.4b — Trang blog SSR**
- `src/lib/markdown.ts`: `renderMarkdown(body_md)` qua **`marked`** (dep mới `marked@^14`, gfm, sync) → HTML string cho `set:html`.
- `src/pages/blog/index.astro`: `prerender=false`, `listPosts({status:'published'})`, bài mới nhất nổi bật + grid. Thumbnail = `mediaUrl(hero_key)` khi có, fallback RoundIcon. Empty-state khi 0 bài.
- `src/pages/blog/[slug].astro` (THAY `[...slug].astro` cũ — đã xoá): `getPost(slug)`, **404 nếu không có HOẶC status≠published** (draft không lộ). `body_md` → HTML (prose-fc), hero ảnh `mediaUrl(hero_key)`, Article+Breadcrumb schema, "đọc tiếp".

**T3.4c — Seed blog local + verify**
- `scripts/seed-blog-local.mjs`: đọc `src/content/blog/*.md` (gray-matter frontmatter+body) → UPSERT vào `posts` (idempotent ON CONFLICT slug). slug=filename, title=fm.title, excerpt=fm.description, body_md=body, status=published (trừ fm.draft), published_at=fm.pubDate.

### Verify (astro dev + platformProxy, D1 local)
- `node scripts/seed-blog-local.mjs` → `SELECT count(*) FROM posts` = **8** (đủ 8 md cũ), all published ✓.
- `/blog` → 200, hiện 8 bài published, **ẩn bài draft** (chèn draft test → grep 0 trong HTML) ✓.
- `/blog/gu-lung-o-tre` → 200, markdown render `<h2>`+`<ul>`+`<li>`+`<strong>` ✓.
- `/blog/chinh-tu-the-cho-tre` → link markdown `[Chỉnh tư thế](/chuong-trinh/chinh-tu-the)` → `<a href>` ✓ (heading/list/link đủ).
- `/blog/z-draft-test` (draft) → **404** ✓ · `/blog/khong-co-bai-nay` → **404** ✓.
- `npm run build` PASS (zero TS errors).

### Lệnh dev local
```bash
npx wrangler d1 migrations apply fitcity --local   # bảng posts (T3.1)
node scripts/seed-blog-local.mjs                   # 8 bài md → posts
npm run dev                                          # :4321
curl http://localhost:4321/blog                      # list published
curl http://localhost:4321/blog/gu-lung-o-tre        # detail render markdown
```

### Còn lại
- **T3.5 admin**: CRUD posts qua UI (dùng createPost/updatePost/deletePost + MediaPicker chọn hero_key).
- **T3.6 provision**: đổ md cũ + ảnh hero thật vào D1/R2 remote (seed-blog là bản local; provision migrate toàn bộ).

## T3.5 DONE (2026-06-20) — Admin panel /admin (anh Quân tự quản content)

Thay dashboard cũ (`admin/server.js` :8790 chỉ đổi ảnh). Quản TEXT + cơ sở + chương trình + blog + ảnh/logo, ghi thẳng D1/R2, site SSR cập nhật ngay (không build).

### T3.5a — Auth gate
- `src/lib/admin-auth.ts`: cookie phiên KÝ HMAC-SHA256 (Web Crypto, chạy CF Worker + dev). token=`${exp}.${hmac(exp, ADMIN_SECRET)}`, hết hạn 12h. `checkPassword` so ADMIN_PASSWORD hằng-thời-gian.
- `src/middleware.ts`: gác mọi `/admin/*` (trừ `/admin/login`); thiếu/sai/hết hạn cookie → 302 về `/admin/login?next=`.
- `src/pages/admin/login.astro` (GET form / POST verify → Set-Cookie), `logout.ts` (xoá cookie). Cookie `HttpOnly; SameSite=Lax; Path=/admin`, `Secure` khi https.
- Secret ở `.dev.vars` (gitignored): `ADMIN_PASSWORD` + `ADMIN_SECRET`. PROD: `wrangler secret put` + comment hướng dẫn bọc Cloudflare Access (Zero Trust) trước `/admin`.
- **Verify:** no-cookie→302 login · form 200 · sai pw→"Mật khẩu không đúng" · đúng pw→303+cookie · có cookie→200 · cookie giả `999.deadbeef`→302 (chữ ký fail) · logout→302. ✓

### T3.5b — Settings + branches + programs
- `db.ts` thêm: `setSetting/setSettings` · `getBranchById/saveBranch/deleteBranch` (id-based, cho đổi slug) · `getProgramById/saveProgram/deleteProgram`.
- `/admin/settings`: form text (hero heading trang chủ, slogan, hotline, email, FB, footer tagline) → ghi settings D1.
- `/admin/branches`, `/admin/programs`: list + form thêm/sửa/xoá + sort + MediaPicker (Gallery picker → đổ key vào ô image_key qua event `media:pick`). slug trống = tự sinh (`slugify` bỏ dấu tiếng Việt).
- Wire `settings.home_hero_heading` vào `index.astro` (fallback giữ bản gốc) để chứng minh sửa text→public đổi ngay.
- **Verify:** sửa `home_hero_heading`→`/` đổi ngay (SSR, không build) ✓ · thêm cơ sở→hiện `/chi-nhanh` + slug auto `co-so-kiem-thu-zz` 200 ✓ · sửa tên→phản ánh ✓ · xoá→trang 404 ✓.

### T3.5c — CRUD blog
- `db.ts` thêm: `getPostById/savePost/deletePostById` (id-based, đổi slug được, auto-stamp `published_at` khi publish). `savePost` UPDATE-by-id hoặc INSERT.
- `/admin/posts`: list + form (title/slug/excerpt/body_md textarea/hero/status) + xem trước Markdown (`renderMarkdown`) + MediaPicker hero.
- **Verify:** tạo draft→KHÔNG hiện `/blog`, trang draft 404 ✓ · đổi published→hiện `/blog`, trang 200 ✓ · xoá→404 ✓.

### T3.5d — Upload + gallery + logo
- `/admin/media`: form upload multipart → `env.MEDIA.put(key, arrayBuffer, {httpMetadata})` + `addMedia()`; key tự sinh `nhóm/<slug-tên>.<ext>` (hoặc override). Gallery grid + nút Xoá (R2.delete + deleteMedia). Đổi logo → `settings.logo_key`/`logo_dark_key` (+ picker nhóm logo).
- Chưa resize tự động (Sharp không chạy CF) — note nhắc nén ảnh ≤~300KB.
- **Verify:** upload PNG→media row + `/media/branches/test.png` 200 image/png + hiện gallery ✓ · set logo→Nav `/` dùng `/media/...` ✓ · xoá→`/media/...` 404 ✓.

### T3.5e — Dọn "Chi nhánh" → "Cơ sở" (nợ T2B.5)
- `chi-nhanh/[slug].astro` breadcrumb name + `404.astro` chip + `BranchCarousel.vue` aria-label → "Cơ sở". Route `/chi-nhanh` GIỮ NGUYÊN.
- Nav/Footer đã là "Hệ thống cơ sở" từ trước.
- **Verify (HTML render live, SSR):** `/chi-nhanh/cau-giay` 0 "Chi nhánh", JSON-LD BreadcrumbList name="Cơ sở" ✓ · homepage 0 "Chi nhánh" (carousel aria-label="Cơ sở FitCity") ✓.

### Lệnh dev local
```bash
# .dev.vars cần ADMIN_PASSWORD + ADMIN_SECRET (gitignored)
npm run dev                      # :4321 (platformProxy đọc D1/R2/.dev.vars local)
# /admin → form login → nhập ADMIN_PASSWORD → quản nội dung
npm run build                    # PASS (SSR + admin routes)
```

### Còn lại
- **T3.6 provision**: tạo D1+R2 remote, đổ toàn bộ branches/programs/posts/ảnh; `wrangler secret put ADMIN_PASSWORD ADMIN_SECRET`.
- **T3.7 deploy**: Cloudflare Pages + bọc Cloudflare Access trước `/admin` (lớp 2, miễn phí).

## T3.6 DONE (2026-06-20) — ⭐ provision.mjs (setup phát chạy phát)

1 lệnh idempotent để bàn giao khách: cắm CF API token → `npm run provision` → D1+R2 đầy đủ content+ẢNH, deploy là chạy. KHÔNG thao tác tay.

### `provision.mjs` (root project) + `npm run provision` / `provision:local`
- **Chế độ:** `node provision.mjs --local` (miniflare, KHÔNG cần token) · `node provision.mjs` (THẬT, remote) · `--dry` (chỉ in kế hoạch).
- **Creds (KHÔNG echo secret):** env > `/root/.fitcity-r2-secrets` (R2 Access Key/Secret/endpoint/bucket + CLOUDFLARE_ACCOUNT_ID) > `.dev.vars` (chỉ local). Chỉ in "đã nạp creds R2".
- **Idempotent:** settings/branches/programs = `INSERT OR REPLACE`; posts/media = `ON CONFLICT … DO UPDATE`; D1/bucket kiểm tồn tại trước khi tạo; migrations dùng `IF NOT EXISTS` + wrangler theo dõi đã-apply. Re-run cho count y hệt.

**T3.6b — Hạ tầng + schema**
- Có CF API token (D1/Pages): `wrangler d1 list/create fitcity` → parse `database_id` ghi vào `wrangler.jsonc`; `wrangler r2 bucket list/create fitcity-media`; apply migrations.
- ⚠️ Token R2-only hiện có KHÔNG tạo được D1/bucket → IN cảnh báo rõ "cần CF API token (D1+Pages)", BỎ tạo, vẫn chạy seed/sync nếu hạ tầng có. `--local` dựng D1/R2 local đầy đủ.

**T3.6c — Seed content → D1**
- Đọc `src/data/branches.json` (11) + `programs.json` (**4** — file thực có 4, spec ghi 3) + `src/content/blog/*.md` (8, gray-matter) + settings text → INSERT OR REPLACE.
- ✅ Acceptance (local): `branches=11 · programs=4 · posts=8 · settings=8` (settings có hero_title/footer_text/hotline/email/fb_url + logo keys).

**T3.6d — ⭐ Sync ẢNH → R2 (tự động)**
- Quét `public/images/**` (104 ảnh thật + logo) → upload theo key giữ path (`images/<grp>/...`) + INSERT OR REPLACE `media(key,filename,bytes,grp)` (grp = thư mục con: branches/programs/home/brand).
- **Local:** `wrangler r2 object put fitcity-media/<key> --local` (pool 6). **Thật:** S3 PUT qua **AWS SigV4 tự ký bằng `node:crypto`** (KHÔNG thêm dependency `@aws-sdk/*`).
- ✅ Acceptance (local): R2 local có 104 object (verify `wrangler r2 object get` 1 key → byte khớp 49634, WebP hợp lệ); `SELECT count(*) FROM media` = **104**.
- ✅ **Smoke THẬT** (creds R2 có): upload 3 ảnh lên bucket `newone` + ListObjectsV2 → 3 object, HTTP 200 → **đường R2 live CHẠY**. Lỗi mạng/creds → cảnh báo, KHÔNG fail task.
- ⚠️ Lưu ý: `wrangler r2 object list` không tồn tại ở wrangler 3.114 (chỉ get/put/delete) → verify object bằng `get`.

### Lệnh
```bash
npm run provision:local                       # local: migrations + seed + sync 104 ảnh + verify
CLOUDFLARE_API_TOKEN=... npm run provision     # THẬT: tạo D1+bucket + seed + sync R2 (cần token D1+Pages)
node provision.mjs --dry                       # chỉ in kế hoạch
```

### Còn lại
- **T3.7 deploy** (CUỐI): Cloudflare Pages + `wrangler secret put ADMIN_PASSWORD ADMIN_SECRET` + bọc Cloudflare Access trước `/admin`. CẦN **CF API token scope D1+Pages** (token R2-only hiện tại KHÔNG đủ) + **chủ nhân duyệt**.

---

## FITCITY-UI-1 — MediaPicker trực quan (chọn ảnh bằng thumbnail, KHÔNG còn "R2 key") ✅

Vấn đề cũ: admin bắt nhập/dán "R2 key" hoặc bung `<details>` copy key → người không-code (anh Quân) chịu chết.
Đã thay bằng **MediaPicker trực quan, end-to-end** — click thumbnail là chọn, upload ngay trong picker, không bao giờ thấy key/đường dẫn.

**UI1.1 — API JSON cho picker** (bảo vệ sẵn bởi middleware `/admin/*`)
- `src/pages/admin/api/media.ts` (GET): trả `[{key,url:'/media/'+key,group,filename,alt}]`; `?group=` lọc nhóm.
- `src/pages/admin/api/upload.ts` (POST formData `file`+`group`): safeKey (slugify giữ đuôi) → `MEDIA.put` → `addMedia` → `{key,url}`. Lỗi → `{error}`.

**UI1.2 — `src/components/MediaPicker.vue`** (Vue island, scoped style theme tối, nút brand cam)
- Props `name`/`group`/`value`; 1 `<input type="hidden" :name :value="current">` cho form submit (backend GIỮ NGUYÊN).
- Có value → thumbnail + "Đổi ảnh"/"Xoá chọn"; chưa → khung trống + "Chọn ảnh".
- MODAL 2 tab: **Thư viện** (grid thumbnail từ `/admin/api/media?group=`, click = chọn + đóng, ảnh đang chọn viền cam) · **Tải ảnh mới** (file + preview → POST upload → vào grid + tự chọn). Đóng bằng X / Esc / click nền.

**UI1.3 — Wire vào MỌI form** (bỏ ô "R2 key" + `<details>` copy-key + script `media:pick`)
- `branches.astro` → `image_key` group=branches · `programs.astro` → `image_key` group=programs · `posts.astro` → `hero_key` group=blog · `media.astro` → 2 logo (`logo_key`,`logo_dark_key`) group=logo.

**UI1.4 — Polish** (`Admin.astro`): nút chính lime chói `#c3d500` → brand cam `#ec6b25` (button/tab active/focus/link/brand-span); label tiếng Việt rõ ("Ảnh đại diện", "Logo"); bỏ field "Key tuỳ chỉnh" + chữ "R2 key" khắp nơi.

**UI1.5 — Verify (preview pm2 `fitcity-preview` :8793)**
- `npm run build` ✅ 0 error (MediaPicker chunk 5.18 kB).
- GET `/admin/api/media?group=branches` → 84 ảnh; no-cookie → 302 (auth guard OK).
- POST upload pixel test → `{key:general/test-pixel.png,url}` → servable 200 image/png → có trong list → đã xoá dọn (end-to-end OK).
- 4 form admin: `grep -ci "R2 key"` = **0**; MediaPicker island + hidden input render đúng (media có đủ 2 logo picker).

---

## FITCITY-UI-2 — Admin TỰ GIẢI THÍCH (bỏ jargon "Alt", chỉ rõ "là gì + ở đâu") — XONG 2026-06-20

**UI2.1 — Bỏ jargon "Alt" + không bắt buộc**
- `src/lib/media.ts`: `altFromFilename()` — alt trống → suy từ tên tệp (vd `cau-giay-hero.webp` → "Cau giay hero"), không ép người không-code.
- `upload.ts` + `media.astro` (action upload): `alt = giá trị nhập || altFromFilename(file.name)` → bỏ trống vẫn lưu.
- `media.astro` form: label "Mô tả ảnh (alt)" → **"Mô tả ảnh ngắn (giúp Google & người khiếm thị hiểu — không bắt buộc)"** + placeholder ví dụ + hint "để trống cũng được". Verify: `grep -c "Mô tả ảnh (alt)"` = **0**.

**UI2.2 — Mỗi nhóm field hiện "hiện ở đâu" + link "Xem trên web ↗"** (class `.a-where`/`.a-hint` ở `Admin.astro`, dùng `href()` base-aware, `target=_blank`)
- branches → `/chi-nhanh/<slug>` (slug đang sửa) · programs → `/chuong-trinh/<slug>` · posts → `/blog/<slug>` · settings hero/footer/hotline/email/FB → `/` (+ hint từng field) · media logo → `/` (nav+footer).

**UI2.3 — MediaPicker nói rõ ảnh CHO CHỖ NÀO**
- `MediaPicker.vue`: prop `label` → tiêu đề modal "Chọn ảnh cho: <label>". Wire: "Ảnh đại diện cơ sở/chương trình", "Ảnh hero bài viết", "Logo nền sáng/trắng". Verify: chuỗi "Chọn ảnh cho" + prop "label" có trong bundle island.

**UI2.4 — Admin index: card "Hướng dẫn nhanh"**
- `index.astro`: liệt kê "đổi logo→Ảnh, màu→Màu, cơ sở→Cơ sở, chương trình→Chương trình, blog→Cẩm nang, hotline/email→Cấu hình".

**UI2.5 — Verify (preview pm2 `fitcity-preview` :8793, `astro dev` live source)**
- `npm run build` ✅ 0 error (4 lần qua các phase).
- Login HMAC cookie OK → curl render thật: where-box (branches/programs/posts), per-field hint (settings), alt-label mới + logo where (media), guide (index) — tất cả render đúng.
- Commit RIÊNG từng phần (UI2.1 / UI2.3 / UI2.2 / UI2.4), KHÔNG push.

---

## FITCITY-UI-3 — Vá triệt để: MỌI ảnh sửa được qua admin theo vị trí — XONG 2026-06-20

50/67 slot trước đây static (`slotImg`) → khách không sửa được. Giờ TẤT CẢ qua bảng `slot_images` (D1) + admin "Ảnh theo vị trí", giữ fallback tĩnh.

**UI3.1 — Bảng + helper**
- `migrations/0003_slot_images.sql`: `slot_images(slot_id TEXT PK, media_key TEXT NOT NULL DEFAULT '')`.
- `src/lib/db.ts`: `getSlotImages(db)→Map<slot_id,media_key>` (bỏ row trống), `setSlotImage(db,id,key)` (UPSERT).
- `src/lib/images.ts`: `resolveSlot(map,slotId,fallbackFile)` → `mediaUrl(key)` nếu có, else `slotImg(fallback)`, else undefined (placeholder, KHÔNG bịa).

**UI3.2 — Thay slotImg→resolveSlot ở MỌI trang** (load `getSlotImages` 1 lần/trang)
- `index.astro`: hero collage 6 (truyền `images` prop xuống `HeroCollage.astro`), featured, pose before/after, carousel branch hero.
- `chi-nhanh/[slug].astro`: hero + gallery g1/g2/g3.
- `chuong-trinh/[program].astro`: lớp + đo trước/sau.
- `HeroCollage.astro`: thêm prop `images?` (thiếu → fallback slotImg, tương thích ngược).

**UI3.3 — Admin `/admin/anh-vi-tri`** (tab "Ảnh theo vị trí" trong `Admin.astro`)
- `buildSlots()` → 67 slot nhóm theo group (Thương hiệu / Trang chủ / 11 Chi nhánh / 4 Chương trình), mỗi slot 1 `MediaPicker` (group theo path, value = slot_images). POST lưu mỗi slot qua `setSlotImage`. Hint "đổi ở đây hiện ngay đúng chỗ" + link "Xem trên web ↗".

**UI3.4 — Đồng bộ hero cơ sở**: carousel trang chủ + trang chi tiết CÙNG nguồn `imageKeyUrl(branch.image_key) ?? resolveSlot('branch-<slug>-hero') ?? tĩnh` → đổi 1 chỗ cả 2 đổi.

**UI3.5 — Seed slot_images**: `provision.mjs` + `scripts/preview-seed.mjs` seed mặc định từ ảnh tĩnh public/images (media_key = path, vì ảnh đã ở R2 cùng key), `INSERT OR IGNORE` không đè lựa chọn admin. 65/67 slot có ảnh (2 BoxingKid không có ảnh tĩnh — đúng chủ đích).

**UI3.6 — Verify (preview pm2 `fitcity-preview` :8793, astro dev live source)**
- `npm run build` ✅ 0 error.
- `scripts/smoke-slots.mjs`: table OK, seed 65/67, getSlotImages 65 key, override 3 slot đọc lại đúng.
- E2E curl: override `hero-1`/`branch-hoang-cau-g1`/`program-gymkid-before` → trang công khai render `/media/<key mới>`; reset → về mặc định.
- Admin authed: trang render đủ **67 label + 67 MediaPicker** (139 astro-island), đủ 13 nhóm. POST save `program-gymkid-after` → `/chuong-trinh/gymkid` đổi ngay (303), reset OK.
- Commit RIÊNG từng phần (UI3.1 → UI3.6), KHÔNG push.

⚠️ Ghi chú env: `preview-seed.mjs` bước R2 put (`MEDIA.put(buffer)`) crash devalue trên miniflare/wrangler bản hiện tại (pre-existing, KHÔNG do UI3) — D1+migration+slot_images vẫn seed xong trước đó; ảnh R2 đã có sẵn từ lần seed trước nên `/media/` vẫn phục vụ. `smoke-slots.mjs` seed slot_images D1-only né được lỗi này.
