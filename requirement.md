# 📄 REQUIREMENT – APP QUẢN LÝ GIAO HÀNG (SINGLE USER)

---

## 1. 🎯 Mục tiêu hệ thống

Xây dựng web app giúp:

* Quản lý **sản phẩm (SKU)**
* Quản lý **khách hàng**
* Tạo **phiếu giao hàng nhanh**
* Tối ưu thao tác:
  👉 *nhập SKU → tự động điền thông tin sản phẩm*

---

## 2. 👤 Phạm vi người dùng

* 1 user duy nhất (admin)
* Không cần auth (hoặc login đơn giản nếu muốn)

---

## 3. 📦 Functional Requirements

---

### 3.1 Quản lý sản phẩm

#### 3.1.1 Tạo / sửa / xoá sản phẩm

* CRUD sản phẩm với fields:

  * SKU (unique)
  * Mã sản phẩm
  * Tên sản phẩm
  * Đơn vị tính

#### 3.1.2 Import từ Excel

* Upload file Excel
* Map cột:

  * SKU → mã sản phẩm → tên → đơn vị
* Validate:

  * Không trùng SKU
  * Không null

#### 3.1.3 Tìm kiếm sản phẩm

* Search theo:

  * SKU
  * Tên

---

### 3.2 Quản lý khách hàng

#### Fields:

* Tên khách hàng
* SĐT
* Địa chỉ

#### Chức năng:

* CRUD
* Search nhanh theo tên / SĐT

---

### 3.3 Tạo phiếu giao hàng (Core)

#### 3.3.1 Tạo đơn mới

Form gồm:

* Khách hàng (dropdown + search)
* Danh sách sản phẩm dạng table:

| SKU | Tên SP | ĐVT | SL |
| --- | ------ | --- | -- |

---

#### 3.3.2 Auto fill sản phẩm (IMPORTANT)

Khi user:

* nhập SKU

Hệ thống sẽ:

* call API tìm sản phẩm
* auto fill:

  * Tên sản phẩm
  * Đơn vị tính

👉 Nếu không tìm thấy:

* show error: “SKU không tồn tại”

---

#### 3.3.3 Thao tác nhanh (UX)

* Enter → xuống dòng mới
* Auto focus ô SKU dòng tiếp theo
* Có nút:

  * ➕ thêm dòng
  * ❌ xoá dòng

---

#### 3.3.4 Validate

* SKU phải tồn tại
* Số lượng > 0
* Phải có ít nhất 1 sản phẩm

---

### 3.4 Xuất file giao hàng

#### Option 1: PDF

* Format giống Excel mẫu
* Có:

  * Thông tin khách hàng
  * Danh sách sản phẩm
  * Tổng số lượng

#### Option 2: Excel

* Export đúng format table

---

### 3.5 Lịch sử đơn hàng

* List các đơn đã tạo

* Thông tin:

  * Khách hàng
  * Ngày tạo
  * Tổng số sản phẩm

* Action:

  * View chi tiết
  * Export lại file

---

## 4. ⚙️ Non-functional Requirements

---

### 4.1 Performance

* Search SKU < 200ms
* Form không bị lag khi nhập nhanh

---

### 4.2 Usability

* Tối ưu cho:

  * nhập nhanh bằng bàn phím
* Hạn chế click chuột

---

### 4.3 Reliability

* Không mất dữ liệu khi reload (optional: auto save draft)

---

### 4.4 Security

* Basic:

  * tránh SQL injection
  * validate input

---

## 5. 🔌 API Design (core)

---

### 5.1 Get product by SKU

```http
GET /api/products?sku=xxx
```

---

### 5.2 Create order

```http
POST /api/orders
```

Body:

```json
{
  "customer_id": "uuid",
  "items": [
    {
      "sku": "8938565",
      "quantity": 2
    }
  ]
}
```

---

### 5.3 List orders

```http
GET /api/orders
```

---

## 6. 🗂️ Data Model (summary)

* products
* customers
* orders
* order_items

---

## 7. 🚀 Future Enhancements (optional nhưng nên design sẵn)

* Scan barcode → nhập SKU
* Tồn kho
* Multi-user
* Role (admin / staff)
* Gửi đơn qua Zalo / email
* Dashboard (doanh thu, số đơn)

---

## 🔥 MVP scope (làm trong 2–3 ngày)

Chỉ cần:

* CRUD Product
* CRUD Customer
* Create Order (auto fill SKU)
* Export Excel

👉 là dùng ngon rồi
