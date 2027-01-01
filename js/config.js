/**
 * ============================================================
 * CẤU HÌNH HỆ THỐNG — ALL IN ONE MEDIA
 * ============================================================
 * Bạn có thể chỉnh sửa trực tiếp các thông tin dưới đây mà không cần đụng vào code giao diện.
 */

window.STUDIO_CONFIG = {
  // Tên thương hiệu & thông tin hiển thị trên website
  studioName: 'ALL IN ONE MEDIA',
  studioTagline: 'Creative Idol Production · Quay · Chụp · Dựng',
  studioHandle: '@allinonemedia.vn',
  studioBio:
    'Không gian sáng tạo hình ảnh toàn diện dành cho Idol, KOL & Creator. Chuyên thực hiện concept biến hình, bộ ảnh editorial và hậu kỳ chuẩn cinematic.',
  studioEmail: 'booking@allinonemedia.vn',
  studioZalo: '0900 000 000',

  // Thống kê hiển thị ở thẻ hồ sơ Studio (tự cập nhật số dự án theo danh sách sản phẩm)
  stats: {
    projects: 184,
    idols: 96,
    clips: 412,
  },

  // Mật khẩu trang Quản trị (Admin)
  // LƯU Ý: Đổi mật khẩu ngay trước khi chia sẻ link cho người khác!
  adminPassword: 'idol2027',

  // Khung giờ mở cổng đăng ký định kỳ (theo múi giờ Việt Nam Asia/Ho_Chi_Minh, UTC+7)
  // 0 = Chủ nhật, 1 = Thứ 2, 2 = Thứ 3, 3 = Thứ 4, 4 = Thứ 5, 5 = Thứ 6, 6 = Thứ 7
  gateSchedule: {
    timezone: 'Asia/Ho_Chi_Minh',
    openDay: 3, // Thứ 4
    openHour: 0,
    openMinute: 0,
    openSecond: 0,
    closeDay: 5, // Thứ 6
    closeHour: 18,
    closeMinute: 30,
    closeSecond: 0,
  },

  // Thông báo bắt buộc khi cổng đăng ký đóng
  closedMessage:
    'Cổng đăng ký hiện đang đóng. Thời gian mở đăng ký định kỳ từ 00:00 Thứ 4 đến 18:30 Thứ 6 hàng tuần (giờ Việt Nam).',

  // Đường dẫn Web App của Google Apps Script (để đồng bộ đơn lên Google Sheets & gửi email tự động).
  googleSheetsWebAppUrl: '',

  // Mã bí mật tùy chọn khớp với biến API_TOKEN trong file google-apps-script/Code.gs
  googleSheetsToken: 'aio-media-2027',

  // Hạng mục đăng ký mặc định (Admin có thể tự thêm/sửa/xóa trực tiếp trên website)
  defaultCategories: [
    {
      id: 'bien-hinh',
      name: 'Quay clip biến hình',
      subtitle: 'Transition / Trend',
      requireDetail: false,
      detailPlaceholder: '',
    },
    {
      id: 'chup-anh',
      name: 'Chụp ảnh',
      subtitle: 'Editorial / Lookbook',
      requireDetail: false,
      detailPlaceholder: '',
    },
    {
      id: 'quay-khac',
      name: 'Quay khác',
      subtitle: 'MV / Reel / BTS...',
      requireDetail: true,
      detailPlaceholder: 'Nhập chi tiết hạng mục quay khác (ví dụ: Quay stage reel, talkshow, unboxing...)',
    },
  ],

  // Bật dữ liệu mẫu ban đầu khi chưa có đơn nào (để bạn xem trước giao diện bảng Quản trị).
  // Đặt thành false trước khi gửi link chính thức cho khách hàng.
  seedDemoOrders: true,
};
