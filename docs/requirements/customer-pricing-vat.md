# Requirements Specification: Giá riêng theo khách hàng & VAT config

**Ngày tạo:** 2026-04-05
**Trạng thái:** Draft — chờ review

---

## 1. Mục tiêu

Cho phép thiết lập giá bán riêng cho từng cặp khách hàng - sản phẩm, và cấu hình mức VAT riêng cho từng khách hàng. Giải quyết nhu cầu bán hàng B2B với chính sách giá linh hoạt.

---

## 2. Functional Requirements

### FR-1: Giá riêng theo cặp khách hàng - sản phẩm

- **FR-1.1:** Hệ thống cho phép gán giá riêng cho từng cặp (customer, product).
- **FR-1.2:** Mỗi sản phẩm có thể có hoặc không có giá riêng cho một khách hàng cụ thể.
- **FR-1.3:** Khi không có giá riêng, hệ thống sử dụng giá gốc từ sản phẩm (`products.price`) làm fallback.
- **FR-1.4:** Giá riêng là giá tuyệt đối (VND), không phải % chiết khấu.

### FR-2: Giao diện quản lý giá riêng

- **FR-2.1:** Trong trang chi tiết khách hàng — có tab/section "Bảng giá riêng" hiển thị danh sách sản phẩm đã set giá riêng.
- **FR-2.2:** Có trang quản lý giá riêng độc lập — cho phép xem/tìm kiếm/chỉnh sửa giá riêng trên toàn hệ thống.
- **FR-2.3:** Giao diện cho phép thêm, sửa, xóa giá riêng cho từng cặp khách-sản phẩm.
- **FR-2.4:** Hiển thị giá gốc bên cạnh giá riêng để so sánh.

### FR-3: Áp dụng giá khi tạo đơn hàng

- **FR-3.1:** Khi chọn khách hàng + thêm sản phẩm vào đơn, hệ thống tự động điền giá riêng (nếu có), hoặc giá gốc (nếu không có giá riêng).
- **FR-3.2:** User vẫn có thể chỉnh tay giá trên đơn hàng (không lock giá).
- **FR-3.3:** Thứ tự ưu tiên giá: Giá riêng khách hàng → Giá gốc sản phẩm → Nhập tay.

### FR-4: Lịch sử thay đổi giá

- **FR-4.1:** Mỗi khi giá riêng được thêm, sửa, hoặc xóa — hệ thống ghi log.
- **FR-4.2:** Log bao gồm: giá cũ, giá mới, ngày thay đổi, (người thay đổi — để trống nếu chưa có auth).
- **FR-4.3:** Lịch sử giá có thể xem được trong giao diện (ở trang chi tiết khách hàng hoặc trang quản lý giá).

### FR-5: VAT riêng theo khách hàng

- **FR-5.1:** Mỗi khách hàng có một mức VAT cố định.
- **FR-5.2:** Mức VAT chọn từ danh sách cố định: `0%, 5%, 8%, 10%`.
- **FR-5.3:** Khách hàng mới mặc định VAT = 0%.
- **FR-5.4:** Khách hàng hiện tại (migration) mặc định VAT = 0%.
- **FR-5.5:** VAT hiển thị và cấu hình trong form tạo/sửa khách hàng.
- **FR-5.6:** Khi tạo đơn hàng, VAT tự động lấy từ mức VAT của khách hàng được chọn.
- **FR-5.7:** 1 khách hàng = 1 mức VAT cố định (không thay đổi theo đơn).

---

## 3. Non-Functional Requirements

- **NFR-1:** Đơn hàng cũ (tạo trước khi có tính năng) không bị ảnh hưởng — dữ liệu VAT đã được snapshot trong đơn.
- **NFR-2:** Chưa cần phân quyền — mọi user đều có thể chỉnh giá riêng và VAT.
- **NFR-3:** Giá lưu dạng integer (VND), nhất quán với hệ thống hiện tại.
- **NFR-4:** Performance: trang quản lý giá cần hỗ trợ tìm kiếm/lọc khi số lượng cặp khách-SP lớn.

---

## 4. User Stories & Acceptance Criteria

### US-1: Quản lý giá riêng từ trang khách hàng
> Là người quản lý, tôi muốn xem và chỉnh giá riêng cho một khách hàng cụ thể, để quản lý chính sách giá cho khách đó.

**Acceptance Criteria:**
- [ ] Trang chi tiết khách hàng có section "Bảng giá riêng"
- [ ] Hiển thị danh sách sản phẩm đã set giá riêng (SKU, tên SP, đơn vị, giá gốc, giá riêng)
- [ ] Có thể thêm giá riêng cho sản phẩm mới (chọn SP → nhập giá)
- [ ] Có thể sửa giá riêng hiện có
- [ ] Có thể xóa giá riêng (trở về dùng giá gốc)

### US-2: Trang quản lý giá riêng tổng hợp
> Là người quản lý, tôi muốn xem tổng quan tất cả giá riêng trong hệ thống, để dễ kiểm soát chính sách giá.

**Acceptance Criteria:**
- [ ] Có trang riêng liệt kê tất cả cặp khách-SP đã set giá riêng
- [ ] Hỗ trợ tìm kiếm theo tên khách hàng hoặc tên/SKU sản phẩm
- [ ] Hiển thị: khách hàng, SKU, tên SP, giá gốc, giá riêng
- [ ] Có thể chỉnh sửa/xóa giá riêng inline hoặc qua dialog

### US-3: Tạo đơn hàng với giá riêng
> Là người tạo đơn, tôi muốn hệ thống tự động áp giá riêng khi tôi chọn khách hàng và sản phẩm, để không phải nhớ giá từng khách.

**Acceptance Criteria:**
- [ ] Chọn khách hàng → thêm SP → giá tự động điền giá riêng (nếu có)
- [ ] Nếu không có giá riêng → điền giá gốc từ sản phẩm
- [ ] User vẫn có thể chỉnh tay giá trên đơn
- [ ] Khi đổi khách hàng trên đơn → giá các SP tự cập nhật lại

### US-4: Xem lịch sử thay đổi giá
> Là người quản lý, tôi muốn xem lịch sử thay đổi giá riêng, để biết ai đã thay đổi gì và khi nào.

**Acceptance Criteria:**
- [ ] Mỗi thay đổi giá được ghi log: giá cũ → giá mới, ngày giờ
- [ ] Xem được lịch sử từ giao diện
- [ ] Log ghi nhận cả thao tác thêm mới và xóa giá riêng

### US-5: Cấu hình VAT cho khách hàng
> Là người quản lý, tôi muốn set mức VAT riêng cho từng khách hàng, vì không phải khách nào cũng áp dụng cùng mức thuế.

**Acceptance Criteria:**
- [ ] Form tạo/sửa khách hàng có field chọn VAT (dropdown: 0%, 5%, 8%, 10%)
- [ ] Khách mới mặc định VAT = 0%
- [ ] Khi tạo đơn hàng, VAT tự động lấy theo khách hàng được chọn
- [ ] Đơn hàng cũ không bị thay đổi

---

## 5. Tóm tắt quyết định

| Quyết định | Giá trị |
|-----------|---------|
| Mô hình giá | Giá riêng từng cặp khách-SP |
| Fallback giá | `products.price` |
| Phạm vi | Linh hoạt, set cho SP nào cũng được |
| Giao diện | Trang khách hàng + trang riêng |
| Giá trên đơn | Auto-fill, cho chỉnh tay |
| Lịch sử giá | Log (giá cũ→mới, ngày) |
| VAT | Riêng theo khách, chọn từ: 0%, 5%, 8%, 10% |
| VAT mặc định | 0% |
| VAT trên đơn | 1 khách = 1 mức VAT cố định |
| Đơn cũ | Không ảnh hưởng |
| Phân quyền | Chưa cần |
| Migration khách cũ | VAT = 0% |

---

## 6. Bước tiếp theo

- `/sc:design` — Thiết kế database schema & API
- `/sc:workflow` — Lên kế hoạch triển khai
