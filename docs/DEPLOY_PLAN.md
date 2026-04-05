# Ship-Mate Deployment Plan — Vercel

## Tổng quan

| Hạng mục | Chi tiết |
|---|---|
| Platform | Vercel Hobby (free) |
| Database | Neon PostgreSQL (Singapore) |
| CI/CD | Push `main` → auto deploy |
| Domain | `*.vercel.app` (mặc định) |
| Env | `DATABASE_URL` |
| Migration | Tự động chạy khi build |

---

## Các bước thực hiện

### Bước 1: Chuẩn bị codebase

**1.1 — Thêm auto migration vào build script**

Sửa `package.json`:

```json
"scripts": {
  "build": "drizzle-kit migrate && next build"
}
```

> Khi Vercel chạy `pnpm build`, Drizzle sẽ migrate DB trước, rồi mới build Next.js.
> Nếu migration fail → build fail → không deploy code lỗi.

**1.2 — Tạo file `.env.example`**

```
DATABASE_URL=postgresql://user:password@host/dbname?sslmode=require
```

> Để người khác (hoặc chính bạn sau này) biết cần set env gì. File này KHÔNG chứa giá trị thật.

**1.3 — Kiểm tra build local**

```bash
pnpm build
```

> Đảm bảo build thành công trước khi deploy.

---

### Bước 2: Push code lên GitHub

```bash
git add -A
git commit -m "chore: prepare for Vercel deployment"
git push origin main
```

> Đảm bảo repo đã có trên GitHub (public hoặc private đều được).

---

### Bước 3: Kết nối Vercel

1. Truy cập [vercel.com](https://vercel.com) → đăng nhập bằng GitHub
2. Click **"Add New Project"**
3. Chọn repo **ship-mate**
4. Vercel tự detect **Next.js** → giữ nguyên settings mặc định:
   - Framework Preset: **Next.js**
   - Build Command: `pnpm build` (đã bao gồm migration)
   - Install Command: `pnpm install`
   - Output Directory: `.next` (mặc định)

---

### Bước 4: Set Environment Variables

Trên Vercel dashboard, trước khi deploy lần đầu:

1. Vào **Settings → Environment Variables**
2. Thêm:
   - **Name**: `DATABASE_URL`
   - **Value**: Connection string từ Neon dashboard
   - **Environment**: chọn cả **Production** + **Preview** + **Development**
3. Đảm bảo connection string có `?sslmode=require`

> Lấy connection string từ: Neon Console → Project → Connection Details → chọn "Pooled connection" nếu có.

---

### Bước 5: Set Region

1. Trên Vercel dashboard → **Settings → General → Serverless Function Region**
2. Chọn **Singapore (sin1)**

> Phải match với Neon DB region (Singapore) để giảm latency.

---

### Bước 6: Deploy

1. Click **"Deploy"** trên Vercel
2. Chờ build hoàn tất (xem logs để kiểm tra migration chạy OK)
3. Vercel cung cấp URL dạng: `ship-mate-xxx.vercel.app`

---

### Bước 7: Verify

- [ ] Truy cập URL → trang chủ load OK
- [ ] Thử tạo/xem sản phẩm → DB kết nối OK
- [ ] Thử tạo đơn hàng → API routes hoạt động
- [ ] Kiểm tra Vercel logs → không có error

---

## Sau khi deploy xong

### Auto deploy
Từ giờ mỗi khi push lên `main`, Vercel tự động:
1. Install dependencies (`pnpm install`)
2. Chạy migration (`drizzle-kit migrate`)
3. Build Next.js (`next build`)
4. Deploy lên production

### Preview deployments
- Mỗi PR sẽ tạo preview URL riêng
- Preview dùng chung `DATABASE_URL` (production DB)
- **Lưu ý**: Cẩn thận khi PR có migration — có thể thay đổi schema production

---

## Lưu ý quan trọng

| Lưu ý | Chi tiết |
|---|---|
| **Timeout** | Hobby plan giới hạn 10s cho serverless functions |
| **Bandwidth** | 100GB/tháng (đủ cho app nhỏ) |
| **Migration trong PR** | Preview deploy cũng chạy migration → cẩn thận với destructive migrations |
| **Secrets** | KHÔNG BAO GIỜ commit `.env` files |
| **Rollback** | Nếu deploy lỗi, vào Vercel dashboard → Deployments → chọn bản trước → Promote |
