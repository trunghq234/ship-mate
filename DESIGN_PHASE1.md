# DESIGN - Phase 1: Foundation + Product CRUD

---

## 1. Project Structure

```
ship-mate/
├── src/
│   ├── app/
│   │   ├── layout.tsx              # Root layout (sidebar + main)
│   │   ├── page.tsx                # Redirect → /products
│   │   ├── products/
│   │   │   └── page.tsx            # Product list + CRUD
│   │   └── globals.css             # Tailwind imports
│   ├── components/
│   │   ├── ui/                     # shadcn/ui components (auto-generated)
│   │   ├── layout/
│   │   │   └── sidebar.tsx         # Sidebar navigation
│   │   └── products/
│   │       ├── product-table.tsx   # DataTable hiển thị products
│   │       ├── product-form.tsx    # Form tạo/sửa (dùng trong Dialog)
│   │       ├── product-import.tsx  # Upload + preview + import Excel
│   │       └── columns.tsx         # Column definitions cho DataTable
│   ├── db/
│   │   ├── index.ts                # Neon connection + drizzle instance
│   │   └── schema.ts              # All table schemas
│   ├── actions/
│   │   └── products.ts             # Server Actions for products
│   └── lib/
│       ├── constants.ts            # Company info, VAT
│       ├── utils.ts                # cn() helper (shadcn default)
│       └── validators.ts           # Zod schemas
├── drizzle.config.ts
├── .env.local
├── package.json
└── tsconfig.json
```

---

## 2. Database Schema

### 2.1 products

```ts
// src/db/schema.ts
import { pgTable, uuid, varchar, integer, decimal, timestamp } from "drizzle-orm/pg-core";

export const products = pgTable("products", {
  id: uuid("id").defaultRandom().primaryKey(),
  sku: varchar("sku", { length: 50 }).notNull().unique(),
  productCode: varchar("product_code", { length: 50 }).notNull(),
  name: varchar("name", { length: 255 }).notNull(),
  unit: varchar("unit", { length: 50 }).notNull(),
  price: integer("price").notNull().default(0),        // VND, lưu integer (không dùng decimal cho VND)
  stock: integer("stock").notNull().default(0),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});
```

**Lý do dùng integer cho price**: VND không có phần thập phân, integer tránh floating point issues và dễ tính toán.

### 2.2 customers

```ts
export const customers = pgTable("customers", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: varchar("name", { length: 255 }).notNull(),
  phone: varchar("phone", { length: 20 }),
  address: varchar("address", { length: 500 }),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});
```

### 2.3 orders

```ts
export const orders = pgTable("orders", {
  id: uuid("id").defaultRandom().primaryKey(),
  customerId: uuid("customer_id").notNull().references(() => customers.id),
  orderDate: timestamp("order_date").defaultNow().notNull(),
  subtotal: integer("subtotal").notNull().default(0),      // tổng trước VAT
  vatRate: integer("vat_rate").notNull().default(8),        // % (8 = 8%)
  vatAmount: integer("vat_amount").notNull().default(0),    // tiền VAT
  total: integer("total").notNull().default(0),             // tổng sau VAT
  note: varchar("note", { length: 500 }),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});
```

### 2.4 order_items

```ts
export const orderItems = pgTable("order_items", {
  id: uuid("id").defaultRandom().primaryKey(),
  orderId: uuid("order_id").notNull().references(() => orders.id, { onDelete: "cascade" }),
  sku: varchar("sku", { length: 50 }).notNull(),
  productName: varchar("product_name", { length: 255 }).notNull(),
  unit: varchar("unit", { length: 50 }).notNull(),
  quantity: integer("quantity").notNull(),
  unitPrice: integer("unit_price").notNull(),               // snapshot giá tại thời điểm tạo
  amount: integer("amount").notNull(),                      // quantity * unitPrice
});
```

**Lưu ý**: `order_items` lưu snapshot (`productName`, `unit`, `unitPrice`) — không reference trực tiếp products. Nếu product bị sửa/xoá, đơn hàng cũ vẫn đúng.

---

## 3. Zod Validators

```ts
// src/lib/validators.ts
import { z } from "zod";

export const productSchema = z.object({
  sku: z.string().min(1, "SKU không được trống"),
  productCode: z.string().min(1, "Mã sản phẩm không được trống"),
  name: z.string().min(1, "Tên sản phẩm không được trống"),
  unit: z.string().min(1, "Đơn vị tính không được trống"),
  price: z.coerce.number().int().min(0, "Đơn giá phải >= 0"),
  stock: z.coerce.number().int().min(0, "Tồn kho phải >= 0"),
});

export type ProductFormData = z.infer<typeof productSchema>;
```

---

## 4. Server Actions

```ts
// src/actions/products.ts
"use server"

// getProducts(search?: string) → Product[]
//   - Nếu có search: WHERE sku ILIKE '%search%' OR name ILIKE '%search%'
//   - ORDER BY createdAt DESC
//   - Không pagination MVP (< 10k records, query đủ nhanh)

// getProductBySku(sku: string) → Product | null
//   - Dùng cho auto-fill ở Phase 2

// createProduct(data: ProductFormData) → { success, error? }
//   - Validate với Zod
//   - Check SKU unique (DB unique constraint sẽ catch, nhưng return friendly error)
//   - revalidatePath("/products")

// updateProduct(id: string, data: ProductFormData) → { success, error? }
//   - Validate, check SKU unique (trừ chính nó)
//   - revalidatePath("/products")

// deleteProduct(id: string) → { success, error? }
//   - Xoá product
//   - revalidatePath("/products")

// importProducts(rows: ProductFormData[]) → { inserted: number, errors: {row, message}[] }
//   - Validate từng row
//   - Skip rows với SKU đã tồn tại (return error cho row đó)
//   - Bulk insert valid rows
//   - revalidatePath("/products")
```

---

## 5. Constants

```ts
// src/lib/constants.ts
export const COMPANY = {
  name: "CÔNG TY TNHH BI DIARY HANDMADE",
  address: "984/10 quốc lộ 1A, KP. 5, P. Linh Trung, Thành phố Thủ Đức, Thành phố Hồ Chí Minh",
  phone: "0392969000",
} as const;

export const VAT_RATE = 8; // %
```

---

## 6. UI Components

### 6.1 Layout (`layout.tsx`)

```
┌──────────────────────────────────────────────┐
│ ┌──────────┐ ┌─────────────────────────────┐ │
│ │ SIDEBAR  │ │         MAIN CONTENT        │ │
│ │          │ │                             │ │
│ │ Sản phẩm │ │  [Search bar]    [+ Thêm]  │ │
│ │ Khách hàng│ │  ┌─────────────────────┐   │ │
│ │ Đơn hàng │ │  │    DATA TABLE       │   │ │
│ │          │ │  │                     │   │ │
│ │          │ │  │                     │   │ │
│ │          │ │  └─────────────────────┘   │ │
│ └──────────┘ └─────────────────────────────┘ │
└──────────────────────────────────────────────┘
```

- Sidebar: fixed left, width ~220px
- Active link highlight
- Responsive: collapse trên mobile (Phase 3)

### 6.2 Product Table

```
┌──────────────────────────────────────────────────────────────────┐
│ [🔍 Tìm kiếm SKU hoặc tên...]        [📥 Import]  [+ Thêm SP] │
├───────┬──────────┬────────────────────┬──────┬────────┬─────────┤
│  SKU  │  Mã SP   │     Tên SP         │  ĐVT │ Đơn giá│ Tồn kho│ Actions
├───────┼──────────┼────────────────────┼──────┼────────┼─────────┤
│893856 │ BD-A6-VN │ Sổ tay A6 VN disc  │ cuốn │ 24,000 │   100  │ ✏️ 🗑️
│893856 │ BD-A6-AN │ Sổ tay A6 anime    │ cuốn │ 24,000 │    50  │ ✏️ 🗑️
└───────┴──────────┴────────────────────┴──────┴────────┴─────────┘
```

- Search: debounce 300ms, gọi server action
- Đơn giá: format VND (24,000)
- Actions: Edit (open Dialog) / Delete (confirm Dialog)

### 6.3 Product Form (Dialog)

```
┌─────────────────────────────────┐
│     Thêm sản phẩm              │
├─────────────────────────────────┤
│ SKU:        [____________]      │
│ Mã SP:      [____________]      │
│ Tên SP:     [____________]      │
│ Đơn vị:     [____________]      │
│ Đơn giá:    [____________]      │
│ Tồn kho:    [____________]      │
│                                 │
│        [Huỷ]  [Lưu]            │
└─────────────────────────────────┘
```

- Validation inline (red border + error message)
- Auto focus field đầu tiên khi mở
- Enter = submit

### 6.4 Import Excel (Dialog)

```
┌──────────────────────────────────────────┐
│     Import sản phẩm từ Excel             │
├──────────────────────────────────────────┤
│                                          │
│  ┌────────────────────────────────┐      │
│  │  Kéo thả file hoặc click chọn │      │
│  │         .xls / .xlsx           │      │
│  └────────────────────────────────┘      │
│                                          │
│  Map cột:                                │
│  Cột A → SKU                             │
│  Cột B → Mã sản phẩm                    │
│  Cột C → Tên sản phẩm                   │
│  Cột D → Đơn vị                          │
│  Cột E → Đơn giá                         │
│  Cột F → Tồn kho                         │
│                                          │
│  Preview (5 dòng đầu):                   │
│  ┌──────┬────────┬──────────┬─────┐      │
│  │ SKU  │  Mã    │   Tên    │ ... │      │
│  ├──────┼────────┼──────────┼─────┤      │
│  │89385 │ BD-A6  │ Sổ tay   │ ... │ ✅   │
│  │      │ BD-A5  │ Sổ tay   │ ... │ ❌   │
│  └──────┴────────┴──────────┴─────┘      │
│                                          │
│  ✅ 45 hợp lệ  ❌ 3 lỗi                 │
│                                          │
│        [Huỷ]  [Import 45 sản phẩm]      │
└──────────────────────────────────────────┘
```

- Client-side parse (SheetJS) → preview
- Hiển thị validation errors per row
- Chỉ import rows hợp lệ
- Column mapping: có thể chọn cột nào map field nào (dropdown)

---

## 7. Data Flow

### Search Product
```
User types → debounce 300ms → Server Action getProducts(search)
  → Drizzle query (ILIKE) → return Product[]
  → React re-render table
```

### Create Product
```
User fills form → submit → Zod validate (client)
  → Server Action createProduct(data)
  → Zod validate (server) → Drizzle insert
  → revalidatePath → table refreshes
  → Toast "Thêm thành công"
```

### Import Excel
```
User drops file → SheetJS parse (client-side)
  → Map columns → Preview + validate (client)
  → User confirms → Server Action importProducts(rows[])
  → Validate per row (server) → Bulk insert
  → Return {inserted, errors[]}
  → Toast "Import 45/48 thành công"
```

---

## 8. shadcn/ui Components cần install (Phase 1)

```bash
pnpm dlx shadcn@latest add button input label dialog table \
  dropdown-menu toast sonner command badge
```

---

## 9. Database Connection

```ts
// src/db/index.ts
import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import * as schema from "./schema";

const sql = neon(process.env.DATABASE_URL!);
export const db = drizzle(sql, { schema });
```

Dùng `neon-http` driver (HTTP-based, phù hợp serverless Vercel) thay vì WebSocket driver.
