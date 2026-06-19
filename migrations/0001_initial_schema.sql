-- FitCity D1 schema v1
-- Khớp với design doc mục 3 (fitcity-task3-cloudflare-cms-design.md)

-- 1. settings: key-value cho logo, màu brand, social links, hero/footer text
CREATE TABLE IF NOT EXISTS settings (
  key   TEXT PRIMARY KEY NOT NULL,
  value TEXT NOT NULL DEFAULT ''
);

-- 2. branches: 11 cơ sở FitCity
CREATE TABLE IF NOT EXISTS branches (
  id        INTEGER PRIMARY KEY AUTOINCREMENT,
  slug      TEXT    NOT NULL UNIQUE,
  name      TEXT    NOT NULL,
  address   TEXT    NOT NULL DEFAULT '',
  city      TEXT    NOT NULL DEFAULT '',
  phone     TEXT    NOT NULL DEFAULT '',
  image_key TEXT    NOT NULL DEFAULT '',  -- R2 object key
  sort      INTEGER NOT NULL DEFAULT 0,
  is_main   INTEGER NOT NULL DEFAULT 0    -- 1 = chi nhánh chính (là chủ nhượng quyền)
);
CREATE INDEX IF NOT EXISTS idx_branches_sort ON branches(sort);

-- 3. programs: 3-4 chương trình (GymKid, PilatesKid, BoxingKid, Chỉnh tư thế)
CREATE TABLE IF NOT EXISTS programs (
  id        INTEGER PRIMARY KEY AUTOINCREMENT,
  slug      TEXT    NOT NULL UNIQUE,
  name      TEXT    NOT NULL,
  age       TEXT    NOT NULL DEFAULT '',   -- VD: "5-16 tuổi"
  tagline   TEXT    NOT NULL DEFAULT '',
  body      TEXT    NOT NULL DEFAULT '',   -- markdown body
  image_key TEXT    NOT NULL DEFAULT '',
  sort      INTEGER NOT NULL DEFAULT 0
);

-- 4. posts: blog / cẩm nang
CREATE TABLE IF NOT EXISTS posts (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  slug         TEXT    NOT NULL UNIQUE,
  title        TEXT    NOT NULL,
  excerpt      TEXT    NOT NULL DEFAULT '',
  body_md      TEXT    NOT NULL DEFAULT '',  -- markdown content
  hero_key     TEXT    NOT NULL DEFAULT '',  -- R2 image key
  status       TEXT    NOT NULL DEFAULT 'draft' CHECK(status IN ('draft', 'published')),
  published_at TEXT,   -- ISO-8601
  updated_at   TEXT    NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_posts_status     ON posts(status);
CREATE INDEX IF NOT EXISTS idx_posts_published  ON posts(published_at DESC);

-- 5. media: gallery index (R2 objects)
CREATE TABLE IF NOT EXISTS media (
  key         TEXT    PRIMARY KEY NOT NULL,   -- R2 object key
  filename    TEXT    NOT NULL DEFAULT '',
  alt         TEXT    NOT NULL DEFAULT '',
  width       INTEGER NOT NULL DEFAULT 0,
  height      INTEGER NOT NULL DEFAULT 0,
  bytes       INTEGER NOT NULL DEFAULT 0,
  grp         TEXT    NOT NULL DEFAULT 'general',  -- nhóm: branches/programs/blog/logo
  uploaded_at TEXT    NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_media_grp ON media(grp);
