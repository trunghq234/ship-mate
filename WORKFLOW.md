# WORKFLOW - Ship Mate Implementation Plan

---

## Phase 1: Foundation (Setup + Database + Product CRUD)

### 1.1 Project Init
- [ ] Init Next.js 15 (App Router) + TypeScript + pnpm
- [ ] Install & config Tailwind CSS + shadcn/ui
- [ ] Setup Drizzle ORM + Neon PostgreSQL connection
- [ ] Tạo file `.env.local` (DATABASE_URL)
- [ ] Tạo `src/lib/constants.ts` (company info, VAT rate)
- [ ] Config `drizzle.config.ts`

**Checkpoint**: `pnpm dev` chạy được, connect DB thành công

### 1.2 Database Schema
- [ ] Tạo schema `products`: id, sku (unique), product_code, name, unit, price, stock, created_at, updated_at
- [ ] Tạo schema `customers`: id, name, phone, address, created_at, updated_at
- [ ] Tạo schema `orders`: id, customer_id (FK), order_date, vat_rate, subtotal, vat_amount, total, note, created_at
- [ ] Tạo schema `order_items`: id, order_id (FK), sku, product_name, unit, quantity, unit_price, amount
- [ ] Run `drizzle-kit push` để tạo tables

**Checkpoint**: Tất cả tables tạo thành công trên Neon

### 1.3 Product CRUD
- [ ] Server Actions: createProduct, updateProduct, deleteProduct, getProducts, searchProducts
- [ ] Trang `/products` — danh sách sản phẩm (DataTable + search + pagination)
- [ ] Dialog tạo/sửa sản phẩm (form validation với Zod)
- [ ] Nút xoá sản phẩm (confirm dialog)
- [ ] Search theo SKU / tên sản phẩm (debounce < 200ms)

**Checkpoint**: CRUD Product hoạt động đầy đủ

### 1.4 Import Excel
- [ ] Component upload file Excel (.xls, .xlsx)
- [ ] Parse file với SheetJS — map cột: SKU, mã SP, tên, đơn vị, đơn giá, tồn kho
- [ ] Preview data trước khi import
- [ ] Validate: không trùng SKU, không null required fields
- [ ] Bulk insert vào DB
- [ ] Hiển thị kết quả (thành công / lỗi)

**Checkpoint**: Import file Excel vào products table thành công

---

## Phase 2: Customer + Order (Core Feature)

### 2.1 Customer CRUD
- [ ] Server Actions: createCustomer, updateCustomer, deleteCustomer, getCustomers, searchCustomers
- [ ] Trang `/customers` — danh sách khách hàng (DataTable + search)
- [ ] Dialog tạo/sửa khách hàng
- [ ] Search nhanh theo tên / SĐT

**Checkpoint**: CRUD Customer hoạt động đầy đủ

### 2.2 Create Order (Core UX)
- [ ] Trang `/orders/new` — form tạo đơn hàng
- [ ] Dropdown chọn khách hàng (Combobox search)
- [ ] Bảng nhập sản phẩm:
  - [ ] Cột: STT, SKU, Tên SP, ĐVT, SL, Đơn giá, Thành tiền, Action (xoá)
  - [ ] Nhập SKU → auto-fill: tên, ĐVT, đơn giá (API call < 200ms)
  - [ ] Đơn giá có thể sửa tay
  - [ ] Thành tiền = SL x Đơn giá (auto calculate)
  - [ ] SKU không tồn tại → hiện error inline
- [ ] UX nhanh:
  - [ ] Enter ở ô SL → thêm dòng mới, auto focus SKU
  - [ ] Nút thêm dòng / xoá dòng
  - [ ] Tab navigation giữa các ô
- [ ] Tính tổng: Subtotal, VAT 8%, Total
- [ ] Validate: SKU tồn tại, SL > 0, ít nhất 1 sản phẩm, đủ tồn kho
- [ ] Submit → lưu order + order_items + trừ tồn kho (transaction)

**Checkpoint**: Tạo đơn hàng thành công, tồn kho bị trừ, data đúng

---

## Phase 3: Export + History + Polish

### 3.1 Export Excel
- [ ] Tạo file Excel theo format mẫu `ship_statement.xls`:
  - [ ] Header: tên công ty, địa chỉ, SĐT
  - [ ] Tiêu đề: "PHIẾU GIAO HÀNG"
  - [ ] Thông tin KH: tên, địa chỉ
  - [ ] Bảng SP: STT, Mã hàng, Sản phẩm, Đơn vị, Số lượng, Đơn giá, Thành tiền
  - [ ] Footer: Tổng, VAT 8%, Thành tiền
  - [ ] Thành tiền viết bằng chữ (tiếng Việt)
  - [ ] Ngày, chữ ký người nhận / người lập
- [ ] Styling: border, bold header, font size, column width
- [ ] Download file tự động

**Checkpoint**: File Excel export giống mẫu, mở đúng trong Excel/Google Sheets

### 3.2 Order History
- [ ] Trang `/orders` — danh sách đơn hàng
  - [ ] Hiển thị: khách hàng, ngày tạo, tổng SP, tổng tiền
  - [ ] Search / filter
- [ ] Trang `/orders/[id]` — chi tiết đơn hàng
  - [ ] Thông tin KH + bảng SP
  - [ ] Nút Export lại Excel
- [ ] Xoá đơn hàng → hoàn tồn kho (transaction)

**Checkpoint**: Xem, export lại, xoá đơn hàng hoạt động đúng

### 3.3 UI Polish
- [ ] Layout chung: sidebar navigation (Products, Customers, Orders)
- [ ] Responsive (desktop-first, hoạt động trên tablet)
- [ ] Loading states, error handling
- [ ] Toast notifications (thành công/lỗi)
- [ ] Keyboard shortcuts tổng thể

**Checkpoint**: App hoạt động mượt, UX tốt

---

## Phase 4: Deploy

- [ ] Push code lên GitHub
- [ ] Tạo Neon PostgreSQL database (production)
- [ ] Connect Vercel project → GitHub repo
- [ ] Set environment variables trên Vercel
- [ ] Deploy & test production

**Checkpoint**: App live trên Vercel, mọi chức năng hoạt động

---

## Dependency Map

```
Phase 1.1 (Init)
  └→ Phase 1.2 (Schema)
       ├→ Phase 1.3 (Product CRUD)
       │    └→ Phase 1.4 (Import Excel)
       ├→ Phase 2.1 (Customer CRUD)
       └→ Phase 2.2 (Create Order) ← depends on 1.3 + 2.1
            └→ Phase 3.1 (Export Excel)
            └→ Phase 3.2 (Order History)
                 └→ Phase 3.3 (UI Polish)
                      └→ Phase 4 (Deploy)
```

## Tech Dependencies (packages)

```json
{
  "dependencies": {
    "next": "^15",
    "react": "^19",
    "react-dom": "^19",
    "drizzle-orm": "latest",
    "@neondatabase/serverless": "latest",
    "zod": "latest",
    "xlsx": "latest",
    "exceljs": "latest",
    "tailwindcss": "^4",
    "@tailwindcss/postcss": "latest"
  },
  "devDependencies": {
    "drizzle-kit": "latest",
    "typescript": "^5",
    "@types/node": "latest",
    "@types/react": "latest"
  }
}
```

shadcn/ui components cần: Button, Input, Dialog, Table, Command (Combobox), Select, Toast, DropdownMenu, Label, Card
