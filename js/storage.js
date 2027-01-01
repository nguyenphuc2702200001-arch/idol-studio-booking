/**
 * ============================================================
 * MODULE LƯU TRỮ — ALL IN ONE MEDIA
 * Đơn đăng ký · Sản phẩm Portfolio · Hạng mục đăng ký · Excel (.xlsx)
 * ============================================================
 */

(function (global) {
  const STORAGE_KEY = 'aio_media_bookings_v1';
  const SETTINGS_KEY = 'aio_media_settings_v1';
  const SEEDED_KEY = 'aio_media_seeded_v1';
  const WORKS_KEY = 'aio_media_works_v1';
  const CATEGORIES_KEY = 'aio_media_categories_v1';

  const EXCEL_COLUMNS = [
    'STT',
    'Thời gian gửi',
    'Tên người yêu cầu',
    'Hạng mục (Biến hình/Chụp/Khác)',
    'Cần chuẩn bị',
    'Link clip mẫu',
    'Ngày giờ book quay',
    'Những clip cần dựng',
  ];

  /* ---------------- Settings ---------------- */

  function getSavedSettings() {
    try {
      const raw = localStorage.getItem(SETTINGS_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  }

  function saveSettings(partial) {
    const merged = { ...getSavedSettings(), ...partial };
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(merged));
    return merged;
  }

  function getEffectiveSheetsUrl() {
    const saved = getSavedSettings();
    const cfgUrl = (global.STUDIO_CONFIG && global.STUDIO_CONFIG.googleSheetsWebAppUrl) || '';
    return (saved.googleSheetsWebAppUrl || cfgUrl || '').trim();
  }

  function getEffectiveSheetsToken() {
    const saved = getSavedSettings();
    const cfgToken = (global.STUDIO_CONFIG && global.STUDIO_CONFIG.googleSheetsToken) || '';
    return (saved.googleSheetsToken || cfgToken || '').trim();
  }

  function getAdminPassword() {
    const saved = getSavedSettings();
    const cfgPass = (global.STUDIO_CONFIG && global.STUDIO_CONFIG.adminPassword) || 'idol2027';
    return saved.adminPassword || cfgPass;
  }

  /* ---------------- Slug helper ---------------- */

  function slugify(text) {
    return String(text || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/g, 'd')
      .replace(/Đ/g, 'D')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || `muc-${Date.now()}`;
  }

  /* ---------------- Categories CRUD ---------------- */

  function getDefaultCategories() {
    const list = (global.STUDIO_CONFIG && global.STUDIO_CONFIG.defaultCategories) || [];
    return JSON.parse(JSON.stringify(list));
  }

  function getCategories() {
    try {
      const raw = localStorage.getItem(CATEGORIES_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // Fallback to defaults
    }
    return getDefaultCategories();
  }

  function saveCategories(list) {
    localStorage.setItem(CATEGORIES_KEY, JSON.stringify(list));
    return list;
  }

  function upsertCategory(cat) {
    const list = getCategories();
    const clean = {
      id: cat.id || slugify(cat.name),
      name: String(cat.name || '').trim(),
      subtitle: String(cat.subtitle || '').trim(),
      requireDetail: Boolean(cat.requireDetail),
      detailPlaceholder: String(cat.detailPlaceholder || '').trim(),
    };
    const idx = list.findIndex((item) => item.id === clean.id);
    if (idx >= 0) {
      list[idx] = clean;
    } else {
      // Đảm bảo không trùng id
      let uniqueId = clean.id;
      let counter = 2;
      while (list.some((item) => item.id === uniqueId)) {
        uniqueId = `${clean.id}-${counter++}`;
      }
      clean.id = uniqueId;
      list.push(clean);
    }
    return saveCategories(list);
  }

  function deleteCategory(id) {
    const list = getCategories().filter((item) => item.id !== id);
    return saveCategories(list);
  }

  function resetCategories() {
    localStorage.removeItem(CATEGORIES_KEY);
    return getDefaultCategories();
  }

  /* ---------------- Portfolio Works CRUD ---------------- */

  function getDefaultWorks() {
    const list = (global.PORTFOLIO_DATA && global.PORTFOLIO_DATA.works) || [];
    return JSON.parse(JSON.stringify(list));
  }

  function getWorks() {
    try {
      const raw = localStorage.getItem(WORKS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // Fallback to defaults
    }
    return getDefaultWorks();
  }

  function saveWorks(list) {
    try {
      localStorage.setItem(WORKS_KEY, JSON.stringify(list));
      return { ok: true, list };
    } catch (err) {
      return {
        ok: false,
        error: 'Bộ nhớ trình duyệt đã đầy (thường do quá nhiều ảnh tải lên). Hãy xóa bớt ảnh cũ hoặc dùng link ảnh ngoài.',
      };
    }
  }

  function upsertWork(work) {
    const list = getWorks();
    const isNew = !work.id;
    const item = {
      id: work.id || `w-${Date.now().toString(36)}`,
      featured: Boolean(work.featured),
      badge: String(work.badge || 'SẢN PHẨM').trim().toUpperCase(),
      badgeType: work.badgeType || 'live',
      datePill: String(work.datePill || '').trim() || 'MỚI',
      title: String(work.title || '').trim(),
      subtitle: String(work.subtitle || '').trim(),
      creatorName: String(work.creatorName || '').trim() || 'ALL IN ONE MEDIA',
      creatorHandle: String(work.creatorHandle || '').trim() || '@allinonemedia.vn',
      creatorFollowers: String(work.creatorFollowers || '').trim() || 'New Release',
      creatorAvatar: work.creatorAvatar || work.image || 'assets/images/studio-profile-bg.jpg',
      category: work.category || 'bien-hinh',
      categoryLabel: String(work.categoryLabel || '').trim() || 'Sản phẩm',
      image: work.image || 'assets/images/hero-transform.jpg',
      tags: Array.isArray(work.tags) ? work.tags : [],
      deliverables: String(work.deliverables || '').trim(),
      prepNotes: String(work.prepNotes || '').trim(),
      editNotes: String(work.editNotes || '').trim(),
      quote: String(work.quote || '').trim(),
      suggestedPrep: String(work.suggestedPrep || work.prepNotes || '').trim(),
      suggestedEdit: String(work.suggestedEdit || work.editNotes || '').trim(),
    };

    if (isNew) {
      list.unshift(item);
    } else {
      const idx = list.findIndex((w) => w.id === item.id);
      if (idx >= 0) {
        list[idx] = item;
      } else {
        list.unshift(item);
      }
    }
    const res = saveWorks(list);
    return { ...res, item };
  }

  function deleteWork(id) {
    const list = getWorks().filter((w) => w.id !== id);
    return saveWorks(list);
  }

  function toggleWorkFeatured(id) {
    const list = getWorks().map((w) => (w.id === id ? { ...w, featured: !w.featured } : w));
    return saveWorks(list);
  }

  function resetWorks() {
    localStorage.removeItem(WORKS_KEY);
    return getDefaultWorks();
  }

  /**
   * Nén ảnh người dùng tải lên từ điện thoại/máy tính sang Data URL JPEG nhẹ (~100-180KB)
   */
  function compressImageFile(file, maxDimension = 1080, quality = 0.78) {
    return new Promise((resolve, reject) => {
      if (!file || !file.type.startsWith('image/')) {
        reject(new Error('Vui lòng chọn file hình ảnh hợp lệ (JPG, PNG, WEBP...).'));
        return;
      }
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('Không thể đọc file ảnh.'));
      reader.onload = (ev) => {
        const img = new Image();
        img.onerror = () => reject(new Error('File ảnh không hợp lệ hoặc bị hỏng.'));
        img.onload = () => {
          let { width, height } = img;
          if (width > maxDimension || height > maxDimension) {
            if (width >= height) {
              height = Math.round((height * maxDimension) / width);
              width = maxDimension;
            } else {
              width = Math.round((width * maxDimension) / height);
              height = maxDimension;
            }
          }
          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          ctx.fillStyle = '#09090c';
          ctx.fillRect(0, 0, width, height);
          ctx.drawImage(img, 0, 0, width, height);
          try {
            const dataUrl = canvas.toDataURL('image/jpeg', quality);
            resolve(dataUrl);
          } catch (err) {
            reject(err);
          }
        };
        img.src = ev.target.result;
      };
      reader.readAsDataURL(file);
    });
  }

  /**
   * Sao lưu & khôi phục JSON cấu hình sản phẩm + hạng mục
   */
  function exportContentBackupJson() {
    const payload = {
      brand: 'ALL IN ONE MEDIA',
      exportedAt: global.TimeGate.formatVietnamDateTime(new Date(), false),
      categories: getCategories(),
      works: getWorks(),
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ALL_IN_ONE_MEDIA_Backup_${global.TimeGate.getMinBookingDateVN()}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  function importContentBackupJson(jsonText) {
    const data = JSON.parse(jsonText);
    if (!data || (!Array.isArray(data.works) && !Array.isArray(data.categories))) {
      throw new Error('File JSON không đúng định dạng sao lưu của ALL IN ONE MEDIA.');
    }
    if (Array.isArray(data.categories) && data.categories.length > 0) {
      saveCategories(data.categories);
    }
    if (Array.isArray(data.works)) {
      const res = saveWorks(data.works);
      if (!res.ok) throw new Error(res.error);
    }
  }

  /* ---------------- Bookings CRUD ---------------- */

  function getSeedRecords() {
    return [
      {
        id: 'AIO-DEMO01',
        submittedAt: '01/01/2027 14:22:10',
        requesterName: 'Bảo Ngọc (Dữ liệu mẫu)',
        categories: ['Quay clip biến hình', 'Chụp ảnh'],
        categoryDetails: {},
        categorySummary: 'Quay clip biến hình, Chụp ảnh',
        preparation:
          '2 outfit: streetwear đen bạc + váy đỏ editorial. Makeup tone lạnh có nhũ nhẹ, mang kính râm tương lai & hoa hồng đỏ.',
        sampleLink: 'https://www.tiktok.com/@allinonemedia.vn',
        bookingDateTime: '09/01/2027 - 14:00',
        editRequirements:
          '2 clip biến hình 25s (speed-ramp theo beat drop) + 10 ảnh retouch dọc 9:16. Deadline mong muốn: 13/01/2027.',
        source: 'demo',
      },
      {
        id: 'AIO-DEMO02',
        submittedAt: '01/01/2027 17:05:44',
        requesterName: 'Gia Huy (Dữ liệu mẫu)',
        categories: ['Quay khác'],
        categoryDetails: { 'Quay khác': 'Quay stage reel cover vũ đạo' },
        categorySummary: 'Quay khác (Quay stage reel cover vũ đạo)',
        preparation:
          'Đèn backlight tím-xanh băng, máy tạo khói nhẹ, set sân khấu tối. Trang phục jacket đen bóng.',
        sampleLink: '',
        bookingDateTime: '10/01/2027 - 18:30',
        editRequirements:
          '1 performance reel 40s đồng bộ nhạc gốc, thêm lens flare & hiệu ứng chuyển cảnh mượt.',
        source: 'demo',
      },
    ];
  }

  function loadLocalRecordsRaw() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  function ensureSeedData() {
    const shouldSeed = global.STUDIO_CONFIG ? global.STUDIO_CONFIG.seedDemoOrders : false;
    if (!shouldSeed) return;
    if (localStorage.getItem(SEEDED_KEY)) return;
    if (loadLocalRecordsRaw().length === 0) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(getSeedRecords()));
    }
    localStorage.setItem(SEEDED_KEY, 'true');
  }

  function getLocalRecords() {
    ensureSeedData();
    return loadLocalRecordsRaw();
  }

  function saveLocalRecords(list) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
  }

  function addLocalRecord(record) {
    const list = loadLocalRecordsRaw();
    const updated = [record, ...list];
    saveLocalRecords(updated);
    return updated;
  }

  function deleteLocalRecord(id) {
    const list = loadLocalRecordsRaw().filter((item) => item.id !== id);
    saveLocalRecords(list);
    return list;
  }

  function clearAllLocalRecords() {
    saveLocalRecords([]);
    localStorage.setItem(SEEDED_KEY, 'true');
    return [];
  }

  function buildCategorySummary(categories, categoryDetailsMap) {
    const map = categoryDetailsMap || {};
    return categories
      .map((cat) => {
        const detail = (map[cat] || '').trim();
        return detail ? `${cat} (${detail})` : cat;
      })
      .join(', ');
  }

  async function submitBooking(payload) {
    const record = {
      id: `AIO-${Date.now().toString(36).toUpperCase()}`,
      submittedAt: global.TimeGate.formatVietnamDateTime(new Date(), false),
      requesterName: payload.requesterName.trim(),
      categories: payload.categories,
      categoryDetails: payload.categoryDetails || {},
      categorySummary: buildCategorySummary(payload.categories, payload.categoryDetails),
      preparation: payload.preparation.trim(),
      sampleLink: (payload.sampleLink || '').trim(),
      bookingDateTime: payload.bookingDateTime,
      editRequirements: payload.editRequirements.trim(),
      source: 'local',
    };

    const sheetsUrl = getEffectiveSheetsUrl();
    let syncedToSheets = false;
    let syncError = '';

    if (sheetsUrl) {
      try {
        const res = await fetch(sheetsUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body: JSON.stringify({
            action: 'create',
            token: getEffectiveSheetsToken(),
            record,
          }),
        });
        const text = await res.text();
        let data = {};
        try {
          data = JSON.parse(text);
        } catch {
          data = { ok: res.ok };
        }
        if (data && data.ok !== false) {
          syncedToSheets = true;
          record.source = 'sheets';
        } else {
          syncError = data.error || 'Không thể ghi vào Google Sheets.';
        }
      } catch (err) {
        syncError = 'Không thể kết nối Google Apps Script (đã lưu tạm trên trình duyệt).';
        console.warn('Google Sheets sync error:', err);
      }
    }

    addLocalRecord(record);
    return { record, syncedToSheets, syncError, sheetsConfigured: Boolean(sheetsUrl) };
  }

  async function fetchRecordsFromSheets() {
    const sheetsUrl = getEffectiveSheetsUrl();
    if (!sheetsUrl) {
      return { ok: false, configured: false, records: getLocalRecords(), message: 'Chưa cấu hình Google Sheets Web App URL.' };
    }

    try {
      const sep = sheetsUrl.includes('?') ? '&' : '?';
      const token = encodeURIComponent(getEffectiveSheetsToken());
      const res = await fetch(`${sheetsUrl}${sep}action=list&token=${token}`, { method: 'GET' });
      const data = await res.json();
      if (data && data.ok && Array.isArray(data.records)) {
        return {
          ok: true,
          configured: true,
          records: data.records,
          message: `Đã đồng bộ ${data.records.length} đơn từ Google Sheets.`,
        };
      }
      return {
        ok: false,
        configured: true,
        records: getLocalRecords(),
        message: (data && data.error) || 'Phản hồi từ Google Sheets không hợp lệ.',
      };
    } catch (err) {
      console.warn('Fetch Sheets error:', err);
      return {
        ok: false,
        configured: true,
        records: getLocalRecords(),
        message: 'Không thể kết nối tới Google Sheets. Đang hiển thị dữ liệu cục bộ.',
      };
    }
  }

  function exportToExcel(records) {
    if (typeof global.XLSX === 'undefined') {
      throw new Error('Thư viện xuất Excel (SheetJS) chưa tải xong. Vui lòng kiểm tra kết nối mạng và thử lại.');
    }

    const rows = (records || []).map((rec, idx) => ({
      'STT': idx + 1,
      'Thời gian gửi': rec.submittedAt || '',
      'Tên người yêu cầu': rec.requesterName || '',
      'Hạng mục (Biến hình/Chụp/Khác)': rec.categorySummary || '',
      'Cần chuẩn bị': rec.preparation || '',
      'Link clip mẫu': rec.sampleLink || '',
      'Ngày giờ book quay': rec.bookingDateTime || '',
      'Những clip cần dựng': rec.editRequirements || '',
    }));

    const ws = global.XLSX.utils.json_to_sheet(rows, { header: EXCEL_COLUMNS });
    ws['!cols'] = [
      { wch: 6 },
      { wch: 22 },
      { wch: 24 },
      { wch: 30 },
      { wch: 42 },
      { wch: 34 },
      { wch: 22 },
      { wch: 42 },
    ];
    if (rows.length > 0) {
      ws['!autofilter'] = { ref: `A1:H${rows.length + 1}` };
    }

    const wb = global.XLSX.utils.book_new();
    global.XLSX.utils.book_append_sheet(wb, ws, 'Dang Ky AIO Media');
    const filename = `ALL_IN_ONE_MEDIA_${global.TimeGate.getExcelFilename()}`;
    global.XLSX.writeFile(wb, filename);
    return filename;
  }

  global.BookingStorage = {
    EXCEL_COLUMNS,
    slugify,
    getSavedSettings,
    saveSettings,
    getEffectiveSheetsUrl,
    getEffectiveSheetsToken,
    getAdminPassword,
    // Categories
    getCategories,
    upsertCategory,
    deleteCategory,
    resetCategories,
    // Works
    getWorks,
    upsertWork,
    deleteWork,
    toggleWorkFeatured,
    resetWorks,
    compressImageFile,
    exportContentBackupJson,
    importContentBackupJson,
    // Bookings
    getLocalRecords,
    deleteLocalRecord,
    clearAllLocalRecords,
    submitBooking,
    fetchRecordsFromSheets,
    exportToExcel,
  };
})(window);
