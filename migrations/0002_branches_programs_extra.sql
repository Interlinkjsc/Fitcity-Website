-- FitCity D1 schema v2 — thêm cột từ branches.json + programs.json chưa có trong v1

-- branches: thêm district, hours, metric, coach (cần cho trang chi nhánh + SEO schema)
ALTER TABLE branches ADD COLUMN district TEXT NOT NULL DEFAULT '';
ALTER TABLE branches ADD COLUMN hours    TEXT NOT NULL DEFAULT '';
ALTER TABLE branches ADD COLUMN metric   TEXT NOT NULL DEFAULT '';
ALTER TABLE branches ADD COLUMN coach    TEXT NOT NULL DEFAULT '';

-- programs: thêm summary (mô tả ngắn card), accent (màu tag), ages (alias cho age)
ALTER TABLE programs ADD COLUMN summary TEXT NOT NULL DEFAULT '';
ALTER TABLE programs ADD COLUMN accent  TEXT NOT NULL DEFAULT '';
ALTER TABLE programs ADD COLUMN ages    TEXT NOT NULL DEFAULT '';
