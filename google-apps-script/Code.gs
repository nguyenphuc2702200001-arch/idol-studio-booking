/**
 * ============================================================
 * GOOGLE APPS SCRIPT — ALL IN ONE MEDIA
 * TỰ ĐỘNG LƯU GOOGLE SHEETS & GỬI EMAIL THÔNG BÁO
 * ============================================================
 * Hướng dẫn nhanh (chỉ mất 2 phút, hoàn toàn miễn phí):
 * 1. Tạo 1 file Google Sheet mới trên Google Drive.
 * 2. Vào menu: Tiện ích mở rộng (Extensions) -> Apps Script.
 * 3. Xóa code mặc định, dán toàn bộ nội dung file này vào.
 * 4. Sửa ADMIN_EMAIL và API_TOKEN bên dưới cho khớp với js/config.js.
 * 5. Nhấn Triển khai (Deploy) -> Tùy chọn triển khai mới (New deployment):
 *    - Loại: Ứng dụng web (Web app)
 *    - Thực thi dưới tên: Tôi (Me)
 *    - Ai có quyền truy cập: Bất kỳ ai (Anyone)
 * 6. Sao chép Web App URL dán vào `googleSheetsWebAppUrl` trong js/config.js
 *    (hoặc dán trực tiếp trong mục Quản trị -> Cài đặt trên website).
 */

var SHEET_NAME = 'Dang_Ky';
var ADMIN_EMAIL = 'email_cua_ban@gmail.com'; // <-- Thay bằng email nhận thông báo
var API_TOKEN = 'aio-media-2027'; // <-- Khớp với googleSheetsToken trong js/config.js

var HEADERS = [
  'STT',
  'Thời gian gửi',
  'Tên người yêu cầu',
  'Hạng mục (Biến hình/Chụp/Khác)',
  'Cần chuẩn bị',
  'Link clip mẫu',
  'Ngày giờ book quay',
  'Những clip cần dựng',
  'Mã đơn',
];

function getOrCreateSheet_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(SHEET_NAME);
    sheet.appendRow(HEADERS);
    var headerRange = sheet.getRange(1, 1, 1, HEADERS.length);
    headerRange.setFontWeight('bold');
    headerRange.setBackground('#111116');
    headerRange.setFontColor('#FFFFFF');
    sheet.setFrozenRows(1);
  }
  return sheet;
}

function jsonOutput_(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

/**
 * Kiểm tra lại khung giờ mở cổng phía máy chủ theo giờ Việt Nam (UTC+7):
 * Mở từ 00:00:00 Thứ 4 đến 18:30:00 Thứ 6 hàng tuần.
 */
function isGateOpenVietnam_() {
  var now = new Date();
  var isoDay = parseInt(Utilities.formatDate(now, 'Asia/Ho_Chi_Minh', 'u'), 10);
  var h = parseInt(Utilities.formatDate(now, 'Asia/Ho_Chi_Minh', 'HH'), 10);
  var m = parseInt(Utilities.formatDate(now, 'Asia/Ho_Chi_Minh', 'mm'), 10);
  var s = parseInt(Utilities.formatDate(now, 'Asia/Ho_Chi_Minh', 'ss'), 10);
  var secOfDay = h * 3600 + m * 60 + s;
  if (isoDay === 3 || isoDay === 4) return true;
  if (isoDay === 5 && secOfDay <= (18 * 3600 + 30 * 60)) return true;
  return false;
}

function doPost(e) {
  try {
    var payload = JSON.parse(e.postData.contents || '{}');
    if (payload.action !== 'create' || !payload.record) {
      return jsonOutput_({ ok: false, error: 'Yêu cầu không hợp lệ.' });
    }

    if (!isGateOpenVietnam_()) {
      return jsonOutput_({
        ok: false,
        error: 'Cổng đăng ký hiện đang đóng theo giờ Việt Nam (mở từ 00:00 Thứ 4 đến 18:30 Thứ 6).',
      });
    }

    var rec = payload.record;
    var sheet = getOrCreateSheet_();
    var nextStt = Math.max(1, sheet.getLastRow());

    var row = [
      nextStt,
      rec.submittedAt || '',
      rec.requesterName || '',
      rec.categorySummary || '',
      rec.preparation || '',
      rec.sampleLink || '',
      rec.bookingDateTime || '',
      rec.editRequirements || '',
      rec.id || '',
    ];
    sheet.appendRow(row);

    if (ADMIN_EMAIL && ADMIN_EMAIL !== 'email_cua_ban@gmail.com') {
      var ssId = SpreadsheetApp.getActiveSpreadsheet().getId();
      var exportXlsxUrl = 'https://docs.google.com/spreadsheets/d/' + ssId + '/export?format=xlsx';
      var sheetUrl = SpreadsheetApp.getActiveSpreadsheet().getUrl();

      var subject = '[ALL IN ONE MEDIA] Đơn đăng ký mới #' + nextStt + ' — ' + (rec.requesterName || '');
      var htmlBody =
        '<div style="font-family:Arial,sans-serif;background:#0b0b0e;color:#f5f5f7;padding:24px;border-radius:16px;max-width:600px;">' +
        '<h2 style="margin-top:0;color:#ff8a65;">✦ Có đơn đăng ký quay / chụp / dựng mới!</h2>' +
        '<p><strong>STT:</strong> ' + nextStt + ' &nbsp;|&nbsp; <strong>Mã đơn:</strong> ' + (rec.id || '') + '</p>' +
        '<p><strong>Thời gian gửi:</strong> ' + (rec.submittedAt || '') + ' (Giờ Việt Nam)</p>' +
        '<hr style="border:none;border-top:1px solid #27272f;margin:16px 0;" />' +
        '<p><strong>Tên người yêu cầu:</strong> ' + (rec.requesterName || '') + '</p>' +
        '<p><strong>Hạng mục:</strong> ' + (rec.categorySummary || '') + '</p>' +
        '<p><strong>Ngày giờ book quay:</strong> ' + (rec.bookingDateTime || '') + '</p>' +
        '<p><strong>Cần chuẩn bị:</strong><br/>' + String(rec.preparation || '').replace(/\n/g, '<br/>') + '</p>' +
        '<p><strong>Link clip mẫu:</strong> ' + (rec.sampleLink ? '<a style="color:#67e8f9;" href="' + rec.sampleLink + '">' + rec.sampleLink + '</a>' : 'Không có') + '</p>' +
        '<p><strong>Những clip cần dựng:</strong><br/>' + String(rec.editRequirements || '').replace(/\n/g, '<br/>') + '</p>' +
        '<hr style="border:none;border-top:1px solid #27272f;margin:16px 0;" />' +
        '<p>' +
        '<a href="' + sheetUrl + '" style="display:inline-block;padding:10px 16px;background:#ffffff;color:#000;text-decoration:none;border-radius:999px;font-weight:bold;margin-right:8px;">Mở Google Sheet</a>' +
        '<a href="' + exportXlsxUrl + '" style="display:inline-block;padding:10px 16px;background:#ff7043;color:#fff;text-decoration:none;border-radius:999px;font-weight:bold;">Tải Excel (.xlsx)</a>' +
        '</p>' +
        '</div>';

      MailApp.sendEmail({
        to: ADMIN_EMAIL,
        subject: subject,
        htmlBody: htmlBody,
      });
    }

    return jsonOutput_({ ok: true, id: rec.id, stt: nextStt });
  } catch (err) {
    return jsonOutput_({ ok: false, error: err.message });
  }
}

function doGet(e) {
  try {
    var token = (e.parameter && e.parameter.token) || '';
    if (API_TOKEN && token !== API_TOKEN) {
      return jsonOutput_({ ok: false, error: 'Sai mã bảo mật API_TOKEN.' });
    }

    var sheet = getOrCreateSheet_();
    var values = sheet.getDataRange().getValues();
    var records = [];

    for (var i = values.length - 1; i >= 1; i--) {
      var r = values[i];
      if (!r[2] && !r[1]) continue;
      records.push({
        id: r[8] || ('GS-' + i),
        submittedAt: String(r[1] || ''),
        requesterName: String(r[2] || ''),
        categorySummary: String(r[3] || ''),
        preparation: String(r[4] || ''),
        sampleLink: String(r[5] || ''),
        bookingDateTime: String(r[6] || ''),
        editRequirements: String(r[7] || ''),
        source: 'sheets',
      });
    }

    return jsonOutput_({ ok: true, records: records });
  } catch (err) {
    return jsonOutput_({ ok: false, error: err.message });
  }
}
