# WORKFLOW V2 — Ship Mate Enhancement Plan

> Phase 1-3 (Foundation) đã DONE. Đây là plan cho 11 features mới (A, B, C).

---

## Phase 5: Core Business (Features #1-3)

### 5.1 Dashboard (`#1`)
- [ ] Trang `/dashboard` (đổi redirect `/` → `/dashboard`)
- [ ] Server action: `getDashboardStats()` — query tổng hợp
- [ ] Cards: Đơn hôm nay, Đơn tuần này, Doanh thu tháng, SP sắp hết kho
- [ ] Bảng "5 đơn gần nhất" (reuse order data)
- [ ] Bảng "SP sắp hết kho" (stock < 10, sortable)
- [ ] Sidebar: thêm Dashboard icon lên đầu

**Checkpoint**: Dashboard hiển thị đúng số liệu, auto refresh

### 5.2 Edit Order (`#2`)
- [ ] Trang `/orders/[id]/edit` — load order data vào form
- [ ] Reuse `OrderForm` component, thêm prop `initialOrder`
- [ ] Logic hoàn kho cũ + trừ kho mới (server action `updateOrder`)
- [ ] So sánh items cũ vs mới → tính delta stock
- [ ] Nút "Sửa đơn" trên order detail page
- [ ] Validate: stock đủ cho delta thay đổi

**Checkpoint**: Sửa đơn → tồn kho tính đúng, order detail cập nhật

### 5.3 Duplicate Order (`#3`)
- [ ] Nút "Tạo đơn tương tự" trên `/orders/[id]`
- [ ] Navigate → `/orders/new?from={orderId}`
- [ ] `OrderForm` đọc query param → load data từ đơn cũ
- [ ] Pre-fill: khách hàng, danh sách SP (SL có thể sửa)
- [ ] Validate stock trước khi submit (stock có thể đã thay đổi)

**Checkpoint**: Tạo đơn mới từ đơn cũ, data pre-fill đúng, stock validate

---

## Phase 6: Export & Search (Features #4-5)

### 6.1 Export PDF (`#4`)
- [ ] Install `@react-pdf/renderer`
- [ ] Component `OrderPDF` — layout giống Excel template
  - [ ] Header công ty, thông tin KH
  - [ ] Bảng SP với border
  - [ ] Tổng, VAT, Thành tiền, viết bằng chữ
  - [ ] Chữ ký
- [ ] API route `/api/orders/[id]/export-pdf`
- [ ] Nút "Xuất PDF" bên cạnh "Xuất Excel" trên order detail
- [ ] Tên file: `phieu-giao-hang-{customer}-{date}.pdf`

**Checkpoint**: PDF mở đúng, format giống Excel, gửi được qua Zalo

### 6.2 Order Search & Filter (`#5`)
- [ ] Component `OrderFilters` trên `/orders`
  - [ ] Search text (mã đơn, tên KH)
  - [ ] Filter khách hàng (dropdown)
  - [ ] Filter ngày (date range picker)
  - [ ] Filter khoảng tiền (min-max)
- [ ] Server action `getOrders(filters)` — extend query
- [ ] shadcn `DatePicker` component (cần install `date-fns`)
- [ ] URL search params để persist filters khi reload
- [ ] Hiển thị tổng kết: "12 đơn, tổng 45,000,000 VND"

**Checkpoint**: Filter hoạt động, URL shareable, tổng kết đúng

---

## Phase 7: Input Enhancement (Features #6-8)

### 7.1 Barcode Scan (`#6`)
- [ ] Install `html5-qrcode`
- [ ] Component `BarcodeScanner` — dialog với camera
- [ ] Nút scan icon (📷) bên cạnh ô SKU trong order form
- [ ] Scan → fill SKU → trigger auto-fill như nhập tay
- [ ] Fallback: USB barcode scanner đã hoạt động (nhập như keyboard)
- [ ] Handle permission denied, camera not found

**Checkpoint**: Scan barcode bằng camera → tự động fill SKU + product info

### 7.2 Batch Export (`#7`)
- [ ] Checkbox chọn nhiều đơn trên order list
- [ ] Nút "Xuất {n} đơn" (xuất hiện khi có đơn được chọn)
- [ ] API route `/api/orders/batch-export`
  - [ ] Option A: 1 file Excel, mỗi đơn 1 sheet
  - [ ] Option B: ZIP chứa nhiều file riêng lẻ
- [ ] Server: query nhiều orders → generate workbook → return buffer
- [ ] Select all / deselect all

**Checkpoint**: Chọn 3 đơn → download 1 file Excel có 3 sheets

### 7.3 Auto-save Draft (`#8`)
- [ ] Hook `useOrderDraft` — save to localStorage
- [ ] Debounce 2s sau mỗi thay đổi trên order form
- [ ] Khi mở `/orders/new` (không có `?from=`):
  - [ ] Check localStorage có draft không
  - [ ] Nếu có → hỏi "Khôi phục đơn nháp?"
- [ ] Xoá draft sau khi submit thành công
- [ ] Nút "Xoá nháp" để clear thủ công

**Checkpoint**: Nhập nửa chừng → reload → data được khôi phục

---

## Phase 8: Performance & DX (Features #9-11)

### 8.1 Optimistic Updates (`#9`)
- [ ] Product delete: optimistic remove row → rollback if error
- [ ] Customer delete: optimistic remove row
- [ ] Order delete: optimistic remove row
- [ ] Dùng `useOptimistic` (React 19) hoặc manual state update
- [ ] Toast "Đang xoá..." → "Đã xoá" / "Lỗi, đã hoàn tác"

**Checkpoint**: Delete instant, không flicker, rollback khi lỗi

### 8.2 Pagination (`#10`)
- [ ] Server action: `getProducts(search, page, limit)` → return `{ data, total, totalPages }`
- [ ] Server action: `getOrders(filters, page, limit)` → same
- [ ] Component `Pagination` (prev/next + page numbers)
- [ ] URL search params: `?page=2&limit=20`
- [ ] Default: 20 items/page
- [ ] Giữ search + filter khi chuyển page

**Checkpoint**: Navigate qua pages, URL đúng, performance OK với 1000+ records

### 8.3 Keyboard Shortcuts (`#11`)
- [ ] Hook `useHotkeys` (custom hoặc lib)
- [ ] Global shortcuts:
  - [ ] `Ctrl+N` → `/orders/new`
  - [ ] `Ctrl+P` → focus search trên trang hiện tại
  - [ ] `Ctrl+1/2/3/4` → navigate sidebar items
  - [ ] `Esc` → đóng dialog
- [ ] Tooltip hiện shortcut khi hover button
- [ ] Help dialog (`?`) liệt kê tất cả shortcuts

**Checkpoint**: Shortcuts hoạt động, không conflict với browser, có help

---

## Dependency Map

```
Phase 5 (Core Business)
├→ 5.1 Dashboard          ← no deps (new page)
├→ 5.2 Edit Order         ← depends on existing OrderForm
└→ 5.3 Duplicate Order    ← depends on 5.2 (reuse edit logic)

Phase 6 (Export & Search)
├→ 6.1 Export PDF          ← no deps (new route)
└→ 6.2 Order Search        ← no deps (extend existing)

Phase 7 (Input Enhancement)
├→ 7.1 Barcode Scan        ← no deps (extend OrderForm)
├→ 7.2 Batch Export        ← depends on 6.1 or existing Excel export
└→ 7.3 Auto-save Draft     ← no deps (client-side)

Phase 8 (Performance & DX)
├→ 8.1 Optimistic Updates  ← no deps (refactor existing)
├→ 8.2 Pagination          ← no deps (extend actions + UI)
└→ 8.3 Keyboard Shortcuts  ← no deps (new hook)
```

**Các task trong cùng phase có thể làm song song** (trừ 5.3 cần 5.2).

---

## Packages mới cần install

| Phase | Package | Mục đích |
|-------|---------|----------|
| 6.1 | `@react-pdf/renderer` | Generate PDF |
| 6.2 | `date-fns` | Date range picker |
| 7.1 | `html5-qrcode` | Barcode/QR scan |

---

## Ước lượng scope

| Phase | Features | Complexity |
|-------|----------|------------|
| **5** | Dashboard, Edit Order, Duplicate | Medium-High |
| **6** | PDF Export, Order Search/Filter | Medium |
| **7** | Barcode, Batch Export, Auto-save | Medium |
| **8** | Optimistic, Pagination, Shortcuts | Low-Medium |

Recommend làm theo thứ tự **5 → 6 → 7 → 8** vì business value giảm dần.
