# FitCity Admin — dashboard đổi ảnh (ẩn)

Service Node nhỏ (Express + multer + sharp) cho **khách FitCity tự đổi ảnh** mà không cần dev / không cần build lại site.

- Trang quản lý ở **route ẨN** + **mật khẩu** (env `FITCITY_ADMIN_PW`). Service **từ chối start** nếu chưa set pw.
- Kéo-thả ảnh vào từng ô (hero · 11 chi nhánh · chương trình) → validate (jpg/png/webp ≤4MB) → `sharp` resize + nén `.webp` → **ghi đè** thẳng vào `public/images/...`.
- Site phục vụ ảnh tại `/images/...`. Đổi ảnh **không cần rebuild** (xem mục "Đi live" cách trỏ ảnh sống).

## Chạy local (thử)
```bash
cd admin
npm install
FITCITY_ADMIN_PW='matkhau-it-nhat-6-ky-tu' npm start
# mở http://127.0.0.1:8790/studio-fitcity
```

## Smoke test
```bash
cd admin && npm run smoke      # 11 check: auth gác, upload ghi đè, chặn sai pw / non-ảnh
```

## Cấu hình (env)
| Env | Mặc định | Ý nghĩa |
|---|---|---|
| `FITCITY_ADMIN_PW` | — (**bắt buộc**, ≥6 ký tự) | Mật khẩu đăng nhập. KHÔNG hardcode. |
| `ADMIN_ROUTE` | `studio-fitcity` | Đoạn path ẩn (đổi cho khó đoán). |
| `PORT` | `8790` | Cổng nội bộ. |
| `HOST` | `127.0.0.1` | Chỉ localhost (mở ra ngoài qua nginx). |
| `PUBLIC_DIR` | `../public` | Thư mục site phục vụ ảnh (xem mục đi live). |

## Đi live (Bill làm — KHÔNG tự chạy)
1. **Đặt mật khẩu mạnh** + route ẩn:
   ```bash
   export FITCITY_ADMIN_PW='...'        # đặt trong file env riêng, không commit
   export ADMIN_ROUTE='quan-ly-7x9k'    # path khó đoán
   ```
2. **Trỏ `PUBLIC_DIR` vào nơi nginx đang phục vụ ảnh sống** (để đổi ảnh KHÔNG cần rebuild):
   - Tách thư mục ảnh động: nginx `location /images/ { root /var/www/fitcity-media; }`, đặt `PUBLIC_DIR=/var/www/fitcity-media` (tạo sẵn `/var/www/fitcity-media/images`).
   - Trong `astro.config`/component, slot nào có ảnh thật thì truyền `src="/images/<file>.webp"` cho `MediaFrame` — id ↔ path xem `slots.js`.
3. **pm2:**
   ```bash
   pm2 start npm --name fitcity-admin -- start   # trong thư mục admin/, env đã export
   pm2 save
   ```
4. **nginx route ẩn (chỉ proxy đúng path):**
   ```nginx
   location /quan-ly-7x9k/ { proxy_pass http://127.0.0.1:8790; }
   ```
   Nên thêm 1 lớp bảo vệ nữa (Basic auth nginx / allow IP) vì đây là khu quản trị.

## Bảo mật
- Mật khẩu chỉ qua env; cookie phiên là HMAC(pw), so sánh hằng-thời-gian, HttpOnly + SameSite=Strict.
- Validate ảnh bằng `sharp` (không tin mime client), chặn path traversal (ghi trong `PUBLIC_DIR`).
- Không log/echo mật khẩu. Không tự expose ra public.

## Danh mục slot
Sinh tự động từ `src/data/branches.json` + `src/data/programs.json` (xem `slots.js`): hero collage ×6 · trang chủ featured + tư thế trước/sau · mỗi chi nhánh (hero + 3 gallery) ×11 · mỗi chương trình (lớp + đo trước/sau) ×3. Thêm chi nhánh/chương trình trong data → slot tự xuất hiện.
