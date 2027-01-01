/**
 * ============================================================
 * MODULE KIỂM SOÁT THỜI GIAN VIỆT NAM (Asia/Ho_Chi_Minh, UTC+7)
 * ============================================================
 * Quy tắc bắt buộc:
 *  - Mở cổng:  00:00:00 Thứ 4 hàng tuần (UTC+7)
 *  - Đóng cổng: 18:30:00 Thứ 6 cùng tuần (UTC+7)
 *  - Ngoài khung giờ trên (18:30:01 Thứ 6 -> 23:59:59 Thứ 3 tuần sau): KHÓA FORM
 *
 * Tất cả tính toán dùng Intl.DateTimeFormat với timeZone: 'Asia/Ho_Chi_Minh'
 * nên chính xác tuyệt đối bất kể thiết bị người dùng đang ở múi giờ nào.
 */

(function (global) {
  const TZ = (global.STUDIO_CONFIG && global.STUDIO_CONFIG.gateSchedule.timezone) || 'Asia/Ho_Chi_Minh';
  const WEEKDAY_NAMES_VI = {
    0: 'Chủ nhật',
    1: 'Thứ 2',
    2: 'Thứ 3',
    3: 'Thứ 4',
    4: 'Thứ 5',
    5: 'Thứ 6',
    6: 'Thứ 7',
  };

  const WEEKDAY_MAP = {
    Sun: 0,
    Mon: 1,
    Tue: 2,
    Wed: 3,
    Thu: 4,
    Fri: 5,
    Sat: 6,
  };

  function pad2(n) {
    return String(n).padStart(2, '0');
  }

  /**
   * Trích xuất thành phần ngày/giờ hiện tại theo múi giờ Việt Nam (UTC+7)
   */
  function getVietnamParts(date = new Date()) {
    const formatter = new Intl.DateTimeFormat('en-GB', {
      timeZone: TZ,
      weekday: 'short',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    });

    const parts = {};
    for (const part of formatter.formatToParts(date)) {
      if (part.type !== 'literal') {
        parts[part.type] = part.value;
      }
    }

    const hour = parts.hour === '24' ? 0 : parseInt(parts.hour, 10);
    const minute = parseInt(parts.minute, 10);
    const second = parseInt(parts.second, 10);
    const day = parseInt(parts.day, 10);
    const month = parseInt(parts.month, 10);
    const year = parseInt(parts.year, 10);
    const weekday = WEEKDAY_MAP[parts.weekday] ?? 0;

    return { year, month, day, weekday, hour, minute, second };
  }

  /**
   * Chuyển ngày/giờ tường tại Việt Nam sang Date UTC chuẩn xác (UTC+7 cố định, không DST)
   */
  function vnWallToUtcMs(year, month, day, hour = 0, minute = 0, second = 0) {
    return Date.UTC(year, month - 1, day, hour - 7, minute, second);
  }

  /**
   * Định dạng DD/MM/YYYY - HH:mm:ss theo giờ Việt Nam
   */
  function formatVietnamDateTime(date = new Date(), withDash = true) {
    const p = getVietnamParts(date);
    const sep = withDash ? ' - ' : ' ';
    return `${pad2(p.day)}/${pad2(p.month)}/${p.year}${sep}${pad2(p.hour)}:${pad2(p.minute)}:${pad2(p.second)}`;
  }

  /**
   * Định dạng thứ + ngày giờ Việt Nam dễ đọc cho header
   */
  function formatVietnamFullLabel(date = new Date()) {
    const p = getVietnamParts(date);
    return `${WEEKDAY_NAMES_VI[p.weekday]}, ${pad2(p.day)}/${pad2(p.month)}/${p.year} - ${pad2(p.hour)}:${pad2(p.minute)}:${pad2(p.second)}`;
  }

  /**
   * Định dạng chuỗi datetime-local (YYYY-MM-DDTHH:mm) sang DD/MM/YYYY - HH:mm
   */
  function formatInputDateTimeToVN(value) {
    if (!value) return '';
    const match = String(value).match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/);
    if (!match) return value;
    const [, year, month, day, hour, minute] = match;
    return `${day}/${month}/${year} - ${hour}:${minute}`;
  }

  /**
   * Định dạng input date (YYYY-MM-DD) + time (HH:mm) sang DD/MM/YYYY - HH:mm
   */
  function formatDateAndTimeToVN(dateStr, timeStr) {
    if (!dateStr || !timeStr) return '';
    const dMatch = String(dateStr).match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!dMatch) return `${dateStr} ${timeStr}`;
    const [, year, month, day] = dMatch;
    return `${day}/${month}/${year} - ${timeStr}`;
  }

  /**
   * Chuyển khoảng thời gian giây -> { days, hours, minutes, seconds }
   */
  function splitDuration(totalSeconds) {
    const safe = Math.max(0, Math.floor(totalSeconds));
    const days = Math.floor(safe / 86400);
    const hours = Math.floor((safe % 86400) / 3600);
    const minutes = Math.floor((safe % 3600) / 60);
    const seconds = safe % 60;
    return {
      days,
      hours,
      minutes,
      seconds,
      daysStr: pad2(days),
      hoursStr: pad2(hours),
      minutesStr: pad2(minutes),
      secondsStr: pad2(seconds),
    };
  }

  /**
   * Kiểm tra trạng thái mở/đóng cổng đăng ký tại thời điểm `date`
   * Trục thời gian tuần tính theo giây kể từ 00:00:00 Thứ 2 (giờ VN)
   */
  function getGateStatus(date = new Date()) {
    const cfg = (global.STUDIO_CONFIG && global.STUDIO_CONFIG.gateSchedule) || {
      openDay: 3,
      openHour: 0,
      openMinute: 0,
      openSecond: 0,
      closeDay: 5,
      closeHour: 18,
      closeMinute: 30,
      closeSecond: 0,
    };

    const p = getVietnamParts(date);
    const dayIndexMonStart = p.weekday === 0 ? 6 : p.weekday - 1; // Thứ 2 = 0 ... Chủ nhật = 6
    const openDayMonStart = cfg.openDay === 0 ? 6 : cfg.openDay - 1; // Thứ 4 = 2
    const closeDayMonStart = cfg.closeDay === 0 ? 6 : cfg.closeDay - 1; // Thứ 6 = 4

    const SEC_PER_DAY = 86400;
    const SEC_PER_WEEK = 7 * SEC_PER_DAY;

    const currentSecOfWeek =
      dayIndexMonStart * SEC_PER_DAY + p.hour * 3600 + p.minute * 60 + p.second;
    const openSecOfWeek =
      openDayMonStart * SEC_PER_DAY + cfg.openHour * 3600 + cfg.openMinute * 60 + cfg.openSecond;
    const closeSecOfWeek =
      closeDayMonStart * SEC_PER_DAY + cfg.closeHour * 3600 + cfg.closeMinute * 60 + cfg.closeSecond;

    const isOpen = currentSecOfWeek >= openSecOfWeek && currentSecOfWeek <= closeSecOfWeek;

    let remainingSeconds;
    let targetLabel;
    let targetUtcMs;

    if (isOpen) {
      remainingSeconds = closeSecOfWeek - currentSecOfWeek;
      targetLabel = `Đóng cổng vào ${WEEKDAY_NAMES_VI[cfg.closeDay]} lúc ${pad2(cfg.closeHour)}:${pad2(cfg.closeMinute)}:${pad2(cfg.closeSecond)}`;
      targetUtcMs = vnWallToUtcMs(p.year, p.month, p.day, p.hour, p.minute, p.second) + remainingSeconds * 1000;
    } else {
      if (currentSecOfWeek < openSecOfWeek) {
        remainingSeconds = openSecOfWeek - currentSecOfWeek;
      } else {
        remainingSeconds = SEC_PER_WEEK - currentSecOfWeek + openSecOfWeek;
      }
      targetLabel = `Mở cổng lại vào ${WEEKDAY_NAMES_VI[cfg.openDay]} lúc ${pad2(cfg.openHour)}:${pad2(cfg.openMinute)}:${pad2(cfg.openSecond)}`;
      targetUtcMs = vnWallToUtcMs(p.year, p.month, p.day, p.hour, p.minute, p.second) + remainingSeconds * 1000;
    }

    const targetDate = new Date(targetUtcMs);
    const targetParts = getVietnamParts(targetDate);

    return {
      isOpen,
      parts: p,
      weekdayName: WEEKDAY_NAMES_VI[p.weekday],
      formattedNow: formatVietnamDateTime(date, true),
      formattedFullNow: formatVietnamFullLabel(date),
      remainingSeconds,
      countdown: splitDuration(remainingSeconds),
      targetLabel,
      targetDateFormatted: `${WEEKDAY_NAMES_VI[targetParts.weekday]}, ${pad2(targetParts.day)}/${pad2(targetParts.month)}/${targetParts.year} - ${pad2(targetParts.hour)}:${pad2(targetParts.minute)}:${pad2(targetParts.second)}`,
    };
  }

  /**
   * Trả về chuỗi ngày mặc định (ngày mai theo giờ VN) dạng YYYY-MM-DD cho ô chọn ngày book quay
   */
  function getMinBookingDateVN() {
    const p = getVietnamParts(new Date());
    return `${p.year}-${pad2(p.month)}-${pad2(p.day)}`;
  }

  /**
   * Trả về tên file Excel an toàn kèm ngày giờ Việt Nam
   */
  function getExcelFilename() {
    const p = getVietnamParts(new Date());
    return `Dang_Ky_Quay_Chup_Dung_${pad2(p.day)}-${pad2(p.month)}-${p.year}_${pad2(p.hour)}h${pad2(p.minute)}.xlsx`;
  }

  global.TimeGate = {
    TZ,
    pad2,
    getVietnamParts,
    formatVietnamDateTime,
    formatVietnamFullLabel,
    formatInputDateTimeToVN,
    formatDateAndTimeToVN,
    getGateStatus,
    getMinBookingDateVN,
    getExcelFilename,
    WEEKDAY_NAMES_VI,
  };
})(window);
