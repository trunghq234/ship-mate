# Design: Giá riêng theo khách hàng & VAT config

**Ngày tạo:** 2026-04-05
**Dựa trên:** [Requirements](../requirements/customer-pricing-vat.md)

---

## 1. Database Schema Changes

### 1.1. Bảng mới: `customer_prices`

Lưu giá riêng cho từng cặp khách hàng - sản phẩm.

```sql
CREATE TABLE customer_prices (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id UUID NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  product_id  UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  price       INTEGER NOT NULL,           -- giá riêng (VND)
  created_at  TIMESTAMP NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMP NOT NULL DEFAULT NOW(),
  UNIQUE(customer_id, product_id)         -- 1 giá duy nhất cho mỗi cặp
);
```

**Drizzle schema:**
```typescript
export const customerPrices = pgTable("customer_prices", {
  id: uuid("id").defaultRandom().primaryKey(),
  customerId: uuid("customer_id").notNull().references(() => customers.id, { onDelete: "cascade" }),
  productId: uuid("product_id").notNull().references(() => products.id, { onDelete: "cascade" }),
  price: integer("price").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
}, (table) => [
  unique().on(table.customerId, table.productId),
]);
```

### 1.2. Bảng mới: `customer_price_logs`

Lưu lịch sử thay đổi giá riêng.

```sql
CREATE TABLE customer_price_logs (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id   UUID NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  product_id    UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  action        VARCHAR(10) NOT NULL,     -- 'create' | 'update' | 'delete'
  old_price     INTEGER,                  -- NULL nếu action = 'create'
  new_price     INTEGER,                  -- NULL nếu action = 'delete'
  created_at    TIMESTAMP NOT NULL DEFAULT NOW()
);
```

**Drizzle schema:**
```typescript
export const customerPriceLogs = pgTable("customer_price_logs", {
  id: uuid("id").defaultRandom().primaryKey(),
  customerId: uuid("customer_id").notNull().references(() => customers.id, { onDelete: "cascade" }),
  productId: uuid("product_id").notNull().references(() => products.id, { onDelete: "cascade" }),
  action: varchar("action", { length: 10 }).notNull(), // 'create' | 'update' | 'delete'
  oldPrice: integer("old_price"),
  newPrice: integer("new_price"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});
```

### 1.3. Sửa bảng `customers` — thêm cột `vat_rate`

```sql
ALTER TABLE customers ADD COLUMN vat_rate INTEGER NOT NULL DEFAULT 0;
```

**Drizzle schema update:**
```typescript
// Thêm vào customers table
vatRate: integer("vat_rate").notNull().default(0), // 0, 5, 8, 10
```

### 1.4. Bảng `orders` — không thay đổi cấu trúc

Bảng `orders` đã có `vat_rate` và `vat_amount` — đây là snapshot tại thời điểm tạo đơn, nên không cần sửa schema. Logic tạo đơn sẽ lấy `vat_rate` từ customer thay vì constant.

---

## 2. Data Flow

### 2.1. Giải quyết giá khi tạo đơn hàng

```
User chọn khách hàng → User nhập SKU sản phẩm
                              ↓
                    getProductBySku(sku)
                              ↓
              ┌─── Có giá riêng (customer_prices)?
              │
          YES ↓                    NO ↓
    Dùng customer_prices.price    Dùng products.price
              │                        │
              └────────────────────────┘
                              ↓
                  Auto-fill unitPrice trên form
                  (user vẫn có thể chỉnh tay)
```

### 2.2. Giải quyết VAT khi tạo đơn hàng

```
User chọn khách hàng
         ↓
  Lấy customers.vat_rate
         ↓
  Hiển thị VAT % trên form
         ↓
  Tính: vatAmount = subtotal × (vatRate / 100)
        total = subtotal + vatAmount
         ↓
  Lưu vào orders: vatRate, vatAmount, total (snapshot)
```

### 2.3. Khi đổi khách hàng trên form đơn hàng

```
User đổi khách hàng
         ↓
  1. Cập nhật VAT rate theo khách mới
  2. Với mỗi dòng SP đã có SKU:
     - Query giá riêng của khách mới
     - Cập nhật unitPrice (giá riêng hoặc giá gốc)
  3. Tính lại subtotal, vatAmount, total
```

---

## 3. API Design (Server Actions)

### 3.1. Customer Prices

```typescript
// src/actions/customer-prices.ts

// Lấy tất cả giá riêng của 1 khách hàng
getCustomerPrices(customerId: string): Promise<CustomerPriceRow[]>

// Lấy giá riêng của 1 cặp khách-SP (dùng khi tạo đơn)
getCustomerPrice(customerId: string, productId: string): Promise<number | null>

// Lấy giá riêng theo SKU (tiện dùng trong order form)
getCustomerPriceBySku(customerId: string, sku: string): Promise<number | null>

// Lấy tất cả giá riêng (trang quản lý tổng hợp) — có phân trang & search
getAllCustomerPrices(params: { search?: string; page?: number }): Promise<PaginatedResult>

// Tạo/cập nhật giá riêng (upsert)
upsertCustomerPrice(data: {
  customerId: string;
  productId: string;
  price: number;
}): Promise<ActionResult>

// Xóa giá riêng (trở về dùng giá gốc)
deleteCustomerPrice(customerId: string, productId: string): Promise<ActionResult>

// Lấy lịch sử thay đổi giá
getCustomerPriceLogs(customerId: string): Promise<PriceLogRow[]>
```

### 3.2. Sửa đổi actions hiện có

**`src/actions/customers.ts`:**
- `createCustomer` — thêm field `vatRate` (default 0)
- `updateCustomer` — cho phép sửa `vatRate`
- `getCustomerById` — trả thêm `vatRate`

**`src/actions/orders.ts`:**
- `createOrder` — nhận `vatRate` từ input thay vì dùng `VAT_RATE` constant
  ```typescript
  // TRƯỚC:
  const vatAmount = Math.round(subtotal * (VAT_RATE / 100));

  // SAU:
  const vatAmount = Math.round(subtotal * (input.vatRate / 100));
  ```

**`src/actions/products.ts`:**
- `getProductBySku` — thêm optional param `customerId` để trả về giá riêng cùng lúc

---

## 4. Component Changes

### 4.1. Sửa đổi components hiện có

**`src/components/orders/order-form.tsx`** — thay đổi lớn nhất:
- Khi chọn khách hàng → fetch `vatRate` của khách
- Khi nhập SKU → query giá riêng thay vì chỉ giá gốc
- Khi đổi khách hàng → re-fetch giá cho tất cả dòng SP
- Hiển thị VAT rate động thay vì hardcode `VAT_RATE`

**`src/components/customers/customer-form.tsx`:**
- Thêm dropdown chọn VAT rate (0%, 5%, 8%, 10%)

**`src/lib/validators.ts`:**
- Cập nhật `customerSchema` thêm `vatRate`
- Thêm `customerPriceSchema`

**`src/lib/constants.ts`:**
- Thêm `VAT_RATE_OPTIONS = [0, 5, 8, 10]`
- `VAT_RATE` constant giữ lại nhưng chỉ còn dùng làm reference, không dùng trong logic tạo đơn

### 4.2. Components mới

```
src/components/customers/
  ├── customer-prices-tab.tsx      # Tab giá riêng trong trang chi tiết KH
  ├── customer-price-form.tsx      # Dialog thêm/sửa giá riêng
  └── customer-price-logs.tsx      # Hiển thị lịch sử thay đổi giá

src/components/pricing/
  ├── pricing-table.tsx            # Bảng giá riêng tổng hợp (trang quản lý)
  └── pricing-filters.tsx          # Search/filter cho trang quản lý giá
```

### 4.3. Pages mới

```
src/app/
  ├── customers/[id]/page.tsx      # Sửa: thêm tab giá riêng
  └── pricing/page.tsx             # MỚI: trang quản lý giá riêng tổng hợp
```

---

## 5. Migration Plan

### 5.1. Database migration

```sql
-- Migration: add_customer_pricing_and_vat

-- 1. Thêm cột vat_rate vào customers (default 0 cho khách cũ)
ALTER TABLE customers ADD COLUMN vat_rate INTEGER NOT NULL DEFAULT 0;

-- 2. Tạo bảng customer_prices
CREATE TABLE customer_prices (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id UUID NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  product_id  UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  price       INTEGER NOT NULL,
  created_at  TIMESTAMP NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMP NOT NULL DEFAULT NOW(),
  UNIQUE(customer_id, product_id)
);

-- 3. Tạo bảng customer_price_logs
CREATE TABLE customer_price_logs (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id UUID NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  product_id  UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  action      VARCHAR(10) NOT NULL,
  old_price   INTEGER,
  new_price   INTEGER,
  created_at  TIMESTAMP NOT NULL DEFAULT NOW()
);

-- 4. Index cho performance
CREATE INDEX idx_customer_prices_customer ON customer_prices(customer_id);
CREATE INDEX idx_customer_prices_product ON customer_prices(product_id);
CREATE INDEX idx_customer_price_logs_customer ON customer_price_logs(customer_id);
```

### 5.2. Backward compatibility

- Đơn hàng cũ: không bị ảnh hưởng — `orders.vat_rate` và `orders.vat_amount` đã snapshot giá trị tại thời điểm tạo
- Khách hàng cũ: `vat_rate = 0` (theo yêu cầu)
- Giá cũ: `products.price` vẫn là fallback khi không có giá riêng

---

## 6. Thứ tự triển khai đề xuất

| Phase | Nội dung | Ảnh hưởng |
|-------|---------|-----------|
| **1** | DB migration + schema Drizzle | Không ảnh hưởng app hiện tại |
| **2** | VAT riêng theo khách | Sửa customer form + order form |
| **3** | CRUD giá riêng + lịch sử | Server actions mới |
| **4** | Tab giá riêng trong trang KH | UI mới trong trang hiện có |
| **5** | Áp dụng giá riêng khi tạo đơn | Sửa order form logic |
| **6** | Trang quản lý giá tổng hợp | Page mới |

---

## 7. Bước tiếp theo

- `/sc:implement` hoặc `/sc:workflow` — để bắt đầu triển khai theo từng phase
