-- FitCity D1 schema v3 — gán ảnh theo VỊ TRÍ (slot) cho toàn site.
-- Mỗi slot trong admin/slots.js (67 slot) ánh xạ 1 R2 media_key.
-- media_key rỗng = trang fallback ảnh tĩnh public/. Admin "Quản ảnh theo vị trí" ghi bảng này;
-- trang công khai đọc qua getSlotImages + resolveSlot, phục vụ ảnh qua route /media/<key>.
CREATE TABLE IF NOT EXISTS slot_images (
  slot_id   TEXT PRIMARY KEY NOT NULL,
  media_key TEXT NOT NULL DEFAULT ''
);
