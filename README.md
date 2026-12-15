# GreenTruck Platform

Nền tảng phân loại rác, theo dõi 14 ngày và tích điểm đổi quà. Team HighFiveFlyHigh.

## Chạy trên máy (Node.js 22)

```bash
npm install
npm run dev
```

Mở http://localhost:3000 và đăng nhập bằng mã `G5GREEN` hoặc `GREEN-2026`.

## Đưa lên GitHub

Tạo repository trống trên https://github.com/new, sau đó chạy trong thư mục này:

```bash
git init
git add .
git commit -m "GreenTruck Platform"
git branch -M main
git remote add origin https://github.com/TEN-CUA-BAN/truckgreen-platform.git
git push -u origin main
```

## Liên kết với Vercel

1. Vào https://vercel.com/new và đăng nhập bằng GitHub.
2. Chọn repository `truckgreen-platform` rồi bấm **Import**.
3. Giữ nguyên cấu hình mặc định và bấm **Deploy**.

Từ lần sau, mỗi lần `git push`, Vercel tự cập nhật trang web.

## Lưu dữ liệu lâu dài (nên làm)

Nếu không có cơ sở dữ liệu, điểm, lịch thu gom và voucher sẽ thỉnh thoảng bị đặt lại.

1. Trong project trên Vercel, mở **Storage** (hoặc **Marketplace**), chọn **Upstash → Redis**.
2. Tạo database và kết nối với project.
3. **Redeploy** project.

## Lưu ý

- Phần "AI quét rác" hiện là mô phỏng: ảnh nào cũng được trả về là rác tái chế.
- Mã đăng nhập nằm trong `server/app.ts`. Nếu repository để công khai, ai cũng đọc được.
