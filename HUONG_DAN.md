# HƯỚNG DẪN SỬ DỤNG & TRIỂN KHAI WEBSITE ALL IN ONE MEDIA

Ứng dụng web **ĐĂNG KÝ LỊCH QUAY - CHỤP - DỰNG** mang phong cách nghệ thuật Idol Editorial, tối ưu sử dụng trực tiếp trên cả **điện thoại** và **máy tính**.

---

## 1. Cấu trúc thư mục

```text
idol-studio-booking/
├── index.html                  # Trang web chính (Trang chủ + Đăng ký + Quản trị)
├── css/
│   └── styles.css              # Giao diện dark-mode nghệ thuật Idol, tối ưu mobile
├── js/
│   ├── config.js               # Cấu hình ALL IN ONE MEDIA, mật khẩu admin, hạng mục mặc định
│   ├── time-gate.js            # Đồng hồ giờ VN (UTC+7), khóa cổng & đếm ngược
│   ├── portfolio-data.js       # Dữ liệu sản phẩm mẫu ban đầu
│   ├── storage.js              # Lưu đơn, sản phẩm, hạng mục, nén ảnh upload, xuất Excel (.xlsx)
│   └── app.js                  # Toàn bộ logic SPA, quản trị sản phẩm/hạng mục & form
├── google-apps-script/
│   └── Code.gs                 # Code kết nối Google Sheets & gửi email tự động
└── assets/
    └── images/                 # Hình ảnh concept nghệ thuật
```

---

## 2. Tính năng Quản trị (Admin) — Dùng ngon ngay trên điện thoại

- **Mật khẩu mặc định:** `idol2027` (đổi trong `js/config.js` hoặc mục **Cài đặt**).
- Các tab quản trị:
  1. **Danh sách đơn**: hiển thị dạng **thẻ gọn đẹp trên điện thoại** và bảng đầy đủ trên máy tính, lọc/tìm kiếm, xem chi tiết, đồng bộ Google Sheets và nút **Xuất file Excel (.xlsx)**.
  2. **Sản phẩm đã làm**:
     - Thêm mới, chỉnh sửa, xóa bất kỳ sản phẩm nào hiển thị ở Trang chủ.
     - **Tải ảnh trực tiếp từ thư viện ảnh/camera điện thoại** (tự động nén JPEG tối ưu dung lượng) hoặc dán link ảnh.
     - Bật/tắt đánh dấu **Nổi bật (Featured)** để đẩy lên carousel lớn ở đầu trang.
     - Có nút **Sao lưu JSON** / **Khôi phục mặc định**.
  3. **Hạng mục đăng ký**:
     - Tự thêm mới, chỉnh sửa hoặc xóa các hạng mục xuất hiện trong form đăng ký (checkbox).
     - Hỗ trợ tùy chọn **"Hiện ô nhập chi tiết thêm khi khách chọn"**.
  4. **Cài đặt & Google Sheets**:
     - Công tắc **Chế độ xem thử Mở cổng (Chỉ Admin)** để test gửi đơn bất cứ lúc nào.
     - Kết nối Google Sheets Web App URL & đổi nhanh mật khẩu Admin.

---

## 3. Lưu ý quan trọng khi tải ảnh sản phẩm từ Admin

- Khi bạn thêm/sửa **Sản phẩm** hoặc **Hạng mục** ngay trong trang Admin, dữ liệu sẽ được lưu **trên trình duyệt thiết bị đó (`localStorage`)** và hiển thị ngay lập tức.
- Để các sản phẩm mới bạn vừa thêm **hiển thị cho TẤT CẢ mọi người mở link trên điện thoại riêng của họ**:
  1. Dùng nút **Xuất JSON sao lưu** (hoặc chép ảnh vào `assets/images/` rồi cập nhật `js/portfolio-data.js` / `defaultCategories` trong `js/config.js`).
  2. Deploy lại thư mục lên Netlify / Vercel / GitHub Pages.

---

## 4. Cách đổi mật khẩu Admin & Tắt dữ liệu mẫu

1. Mở file `js/config.js`.
2. Tìm và sửa:
   ```js
   adminPassword: 'mat-khau-moi-cua-ban',
   seedDemoOrders: false,
   ```

---

## 5. Kết nối Google Sheets & Email tự động (Miễn phí, 2 phút)

1. Tạo một file **Google Sheet** mới trên Google Drive.
2. Vào **Tiện ích mở rộng (Extensions) → Apps Script**.
3. Dán toàn bộ code từ `google-apps-script/Code.gs`, điền `ADMIN_EMAIL` và `API_TOKEN` (khớp với `googleSheetsToken` trong `js/config.js`).
4. Nhấn **Triển khai (Deploy) → Tùy chọn triển khai mới → Ứng dụng web** (Thực thi dưới tên: **Tôi**, Quyền truy cập: **Bất kỳ ai**).
5. Chép Web App URL dán vào `googleSheetsWebAppUrl` trong `js/config.js` (hoặc tab **Quản trị → Cài đặt**).

---

## 6. Đưa lên mạng (Deploy miễn phí) để lấy link gửi mọi người

1. Mở https://app.netlify.com/drop
2. Kéo nguyên thư mục `idol-studio-booking` thả vào trình duyệt.
3. Gửi link nhận được cho khách hàng / Idol:
   - Trang chủ xem sản phẩm: `https://ten-web.netlify.app`
   - Vào thẳng trang đăng ký: `https://ten-web.netlify.app/#dang-ky`
   - Trang quản trị Admin: `https://ten-web.netlify.app/#quan-tri`

Chúc **ALL IN ONE MEDIA** thật nhiều dự án bùng nổ!
