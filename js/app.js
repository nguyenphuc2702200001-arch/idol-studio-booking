/**
 * ============================================================
 * ALL IN ONE MEDIA — ỨNG DỤNG CHÍNH (SPA)
 * ============================================================
 * Tính năng:
 *  - Trang chủ showcase sản phẩm nghệ thuật Idol (động từ Admin)
 *  - Đồng hồ & khóa cổng đăng ký theo giờ Việt Nam (UTC+7)
 *  - Form đăng ký với hạng mục ĐỘNG do Admin tự thêm/sửa/xóa
 *  - Trang Quản trị tối ưu cả Điện thoại & Máy tính:
 *      + Xem / lọc / xuất Excel (.xlsx) / đồng bộ Google Sheets
 *      + Thêm / sửa / xóa / tải ảnh sản phẩm đã làm
 *      + Thêm / sửa / xóa hạng mục đăng ký
 *      + Sao lưu & khôi phục JSON
 */

(function (global) {
  const state = {
    currentView: 'home',
    portfolioFilter: 'all',
    testimonialIndex: 0,
    adminAuthenticated: false,
    adminPreviewOpen: false,
    adminTab: 'orders',
    adminRecords: [],
    works: [],
    categories: [],
    uploadedWorkImageDataUrl: '',
    lastSubmittedRecord: null,
    tickTimer: null,
    toastTimer: null,
  };

  /* ---------------- Helpers ---------------- */

  function esc(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function $(id) {
    return document.getElementById(id);
  }

  function setTxt(id, val) {
    const el = $(id);
    if (el) el.textContent = val;
  }

  function showToast(text, icon = '✦') {
    const el = $('toastMsg');
    if (!el) return;
    $('toastIcon').textContent = icon;
    $('toastText').textContent = text;
    el.classList.add('is-show');
    clearTimeout(state.toastTimer);
    state.toastTimer = setTimeout(() => el.classList.remove('is-show'), 3200);
  }

  function isEffectiveGateOpen(realStatus) {
    return realStatus.isOpen || (state.adminAuthenticated && state.adminPreviewOpen);
  }

  function reloadContentData() {
    state.works = global.BookingStorage.getWorks();
    state.categories = global.BookingStorage.getCategories();
  }

  function refreshAllDynamicViews() {
    reloadContentData();
    renderStudioInfo();
    renderCreatorStories();
    renderFeaturedCarousel();
    renderPortfolioFilters();
    renderPortfolioGrid();
    renderMiniGalleryAndTestimonial();
    renderBookingCategories();
    renderAdminCategoryFilterOptions();
    if (state.adminAuthenticated) {
      renderAdminKPIs();
      renderAdminWorksList();
      renderAdminCategoriesList();
      renderAdminOrders();
    }
    updateClockAndGate();
  }

  /* ---------------- Navigation ---------------- */

  function navigate(view, updateHash = true) {
    const valid = ['home', 'register', 'admin'];
    const target = valid.includes(view) ? view : 'home';
    state.currentView = target;

    valid.forEach((name) => {
      const section = $(`view-${name}`);
      if (section) section.classList.toggle('hidden', name !== target);
    });

    document.querySelectorAll('.desk-nav-btn').forEach((btn) => {
      const isAct = btn.dataset.nav === target;
      btn.className = isAct
        ? 'desk-nav-btn px-4 py-1.5 rounded-full text-xs font-semibold bg-white text-black transition cursor-pointer'
        : 'desk-nav-btn px-4 py-1.5 rounded-full text-xs font-medium text-zinc-300 hover:text-white transition cursor-pointer';
    });

    document.querySelectorAll('.dock-btn[data-dock]').forEach((btn) => {
      btn.classList.toggle('is-active', btn.dataset.dock === target);
    });

    if (updateHash) {
      const hashMap = { home: '#trang-chu', register: '#dang-ky', admin: '#quan-tri' };
      if (window.location.hash !== hashMap[target]) {
        history.replaceState(null, '', hashMap[target]);
      }
    }

    if (target === 'admin') {
      renderAdminView();
    }

    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function scrollToPortfolio() {
    if (state.currentView !== 'home') {
      navigate('home');
      setTimeout(() => {
        const el = $('portfolioSection');
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 140);
      return;
    }
    const el = $('portfolioSection');
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function handleHashRoute() {
    const h = (window.location.hash || '').toLowerCase();
    if (h === '#dang-ky' || h === '#register' || h === '#booking') {
      navigate('register', false);
    } else if (h === '#quan-tri' || h === '#admin') {
      navigate('admin', false);
    } else {
      navigate('home', false);
    }
  }

  /* ---------------- Share Link ---------------- */

  function copyShareLink() {
    const url = window.location.href.split('#')[0];
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard
        .writeText(url)
        .then(() => showToast('Đã sao chép link website ALL IN ONE MEDIA!', '✓'))
        .catch(() => fallbackCopy(url));
    } else {
      fallbackCopy(url);
    }
  }

  function fallbackCopy(text) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try {
      document.execCommand('copy');
      showToast('Đã sao chép!', '✓');
    } catch {
      showToast('Vui lòng sao chép link từ thanh địa chỉ trình duyệt.', '!');
    }
    document.body.removeChild(ta);
  }

  /* ---------------- Live Clock & Gate Enforcement ---------------- */

  function updateClockAndGate() {
    const status = global.TimeGate.getGateStatus(new Date());
    const effectiveOpen = isEffectiveGateOpen(status);
    const cd = status.countdown;

    setTxt('liveVnClock', status.formattedFullNow);

    const hDot = $('headerGateDot');
    const hText = $('headerGateText');
    if (hDot && hText) {
      hDot.className = `w-2 h-2 rounded-full shrink-0 ${effectiveOpen ? 'dot-open' : 'dot-closed'}`;
      hText.textContent = status.isOpen
        ? 'Đang mở'
        : effectiveOpen
        ? 'Xem thử'
        : 'Đang đóng';
    }

    const heroDot = $('heroStatusDot');
    const heroBadgeText = $('heroStatusBadgeText');
    if (heroDot && heroBadgeText) {
      heroDot.className = `w-2 h-2 rounded-full shrink-0 ${status.isOpen ? 'dot-open' : 'dot-closed'}`;
      heroBadgeText.textContent = status.isOpen
        ? 'Cổng đăng ký đang MỞ · Trước 18:30 Thứ 6'
        : 'Mở định kỳ: 00:00 Thứ 4 – 18:30 Thứ 6 (UTC+7)';
    }

    const homeTitle = $('homeGateTitle');
    const homePill = $('homeGatePill');
    const homeSub = $('homeGateSubtext');
    const homeTarget = $('homeGateTargetLabel');
    if (homeTitle && homePill) {
      if (status.isOpen) {
        homeTitle.textContent = 'Đang mở cổng đăng ký';
        homePill.textContent = 'LIVE OPEN';
        homePill.className = 'px-3 py-1 rounded-full text-[11px] font-semibold uppercase tracking-wide bg-emerald-500 text-black shadow-lg shadow-emerald-500/30 shrink-0';
        homeSub.textContent = 'Bạn có thể gửi yêu cầu quay, chụp, dựng ngay bây giờ. Thời gian còn lại trước khi đóng cổng:';
        homeTarget.textContent = status.targetLabel;
      } else {
        homeTitle.textContent = 'Cổng đăng ký đang đóng';
        homePill.textContent = 'CLOSED';
        homePill.className = 'px-3 py-1 rounded-full text-[11px] font-semibold uppercase tracking-wide badge-live shrink-0';
        homeSub.textContent = global.STUDIO_CONFIG.closedMessage;
        homeTarget.textContent = status.targetLabel;
      }
    }

    setTxt('homeCdDays', cd.daysStr);
    setTxt('homeCdHours', cd.hoursStr);
    setTxt('homeCdMinutes', cd.minutesStr);
    setTxt('homeCdSeconds', cd.secondsStr);

    const banner = $('gateStatusBanner');
    const iconWrap = $('gateIconWrap');
    const iconSvg = $('gateIconSvg');
    const dotLarge = $('gateDotLarge');
    const headline = $('gateHeadline');
    const targetDateText = $('gateTargetDateText');
    const closedAlert = $('closedAlertBox');
    const cdCaption = $('countdownCaption');
    const previewTag = $('gatePreviewTag');
    const formWrap = $('bookingFormWrapper');
    const fieldset = $('bookingFieldset');
    const submitBtn = $('submitBookingBtn');
    const submitLabel = $('submitBtnLabel');

    if (banner && formWrap && fieldset) {
      if (previewTag) {
        previewTag.classList.toggle('hidden', !(state.adminAuthenticated && state.adminPreviewOpen && !status.isOpen));
      }

      if (effectiveOpen) {
        banner.className = 'glass-panel rounded-[28px] p-5 sm:p-7 space-y-5 border-emerald-400/35';
        iconWrap.className = 'w-12 h-12 rounded-2xl bg-emerald-500/15 border border-emerald-400/30 flex items-center justify-center text-emerald-300 shrink-0';
        iconSvg.innerHTML = '<path stroke-linecap="round" stroke-linejoin="round" d="M8 11V7a4 4 0 118 0m-4 8v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2z" />';
        dotLarge.className = 'w-2.5 h-2.5 rounded-full dot-open shrink-0';
        headline.textContent = status.isOpen ? 'Cổng đăng ký đang mở' : 'Đang xem thử Mở cổng';
        targetDateText.textContent = `${status.targetLabel} (${status.targetDateFormatted})`;
        closedAlert.classList.add('hidden');
        cdCaption.textContent = status.isOpen
          ? 'Thời gian còn lại trước khi đóng cổng'
          : 'Thực tế cổng mở lại sau (Admin đang xem thử)';

        formWrap.classList.remove('is-locked');
        fieldset.disabled = false;
        if (submitBtn) submitBtn.disabled = false;
        if (submitLabel) submitLabel.textContent = status.isOpen ? 'Gửi đăng ký lịch' : 'Gửi đơn thử nghiệm (Admin)';
      } else {
        banner.className = 'glass-panel rounded-[28px] p-5 sm:p-7 space-y-5 border-orange-500/35';
        iconWrap.className = 'w-12 h-12 rounded-2xl bg-orange-500/15 border border-orange-400/30 flex items-center justify-center text-orange-400 shrink-0';
        iconSvg.innerHTML = '<path stroke-linecap="round" stroke-linejoin="round" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />';
        dotLarge.className = 'w-2.5 h-2.5 rounded-full dot-closed shrink-0';
        headline.textContent = 'Cổng đăng ký đang đóng';
        targetDateText.textContent = `${status.targetLabel} (${status.targetDateFormatted})`;
        closedAlert.textContent = global.STUDIO_CONFIG.closedMessage;
        closedAlert.classList.remove('hidden');
        cdCaption.textContent = 'Đếm ngược tới lần mở cổng tiếp theo';

        formWrap.classList.add('is-locked');
        fieldset.disabled = true;
        if (submitBtn) submitBtn.disabled = true;
        if (submitLabel) submitLabel.textContent = 'Cổng đăng ký hiện đang đóng';
      }
    }

    setTxt('regCdDays', cd.daysStr);
    setTxt('regCdHours', cd.hoursStr);
    setTxt('regCdMinutes', cd.minutesStr);
    setTxt('regCdSeconds', cd.secondsStr);
  }

  /* ---------------- Home / Portfolio Rendering ---------------- */

  function renderStudioInfo() {
    const cfg = global.STUDIO_CONFIG;
    setTxt('brandName', cfg.studioName);
    setTxt('studioHandlePill', cfg.studioHandle);
    setTxt('studioHandleSub', cfg.studioHandle);
    setTxt('studioBioText', cfg.studioBio);
    setTxt('statProjects', Math.max(cfg.stats.projects, state.works.length));
    setTxt('statIdols', cfg.stats.idols);
    setTxt('statClips', cfg.stats.clips);
  }

  function renderCreatorStories() {
    const container = $('creatorStoriesRow');
    if (!container) return;
    const seen = new Set();
    const stories = [];
    for (const w of state.works) {
      const key = w.creatorName || w.title;
      if (seen.has(key)) continue;
      seen.add(key);
      stories.push(w);
      if (stories.length >= 12) break;
    }

    if (!stories.length) {
      container.innerHTML = '<p class="text-xs text-zinc-500">Chưa có sản phẩm nào. Thêm sản phẩm trong mục Quản trị.</p>';
      return;
    }

    container.innerHTML = stories
      .map(
        (w, i) => `
      <button onclick="App.openWorkModal('${esc(w.id)}')" class="story-item flex flex-col items-center gap-1.5 shrink-0 w-[72px] group cursor-pointer bg-transparent border-0 p-0">
        <div class="story-ring relative w-[64px] h-[64px]">
          <img src="${esc(w.creatorAvatar || w.image)}" alt="${esc(w.creatorName)}" class="w-full h-full object-cover rounded-[16px]" />
          ${i < 5 ? '<span class="absolute bottom-1 right-1 w-3 h-3 rounded-full bg-emerald-400 border-2 border-[#09090c]"></span>' : ''}
        </div>
        <span class="text-[11px] font-medium text-zinc-200 group-hover:text-white truncate w-full text-center">${esc(w.creatorName)}</span>
      </button>
    `
      )
      .join('');
  }

  function badgeClass(type) {
    if (type === 'violet') return 'badge-violet';
    if (type === 'info') return 'badge-date';
    return 'badge-live';
  }

  function renderFeaturedCarousel() {
    const container = $('featuredCarousel');
    if (!container) return;
    let featured = state.works.filter((w) => w.featured);
    if (featured.length === 0) featured = state.works.slice(0, 3);

    if (featured.length === 0) {
      container.innerHTML = '<div class="glass-panel rounded-3xl p-8 text-center text-xs text-zinc-400 w-full">Chưa có tác phẩm nổi bật.</div>';
      return;
    }

    container.innerHTML = featured
      .map(
        (w) => `
      <article onclick="App.openWorkModal('${esc(w.id)}')" class="idol-card snap-start shrink-0 w-[76vw] max-w-[300px] sm:w-[300px] aspect-[3/4]">
        <img src="${esc(w.image)}" alt="${esc(w.title)}" class="card-bg absolute inset-0 w-full h-full object-cover" />
        <div class="idol-card-scrim"></div>

        <div class="absolute top-3.5 inset-x-3.5 flex items-center justify-between gap-2 z-10">
          <div class="flex items-center gap-2 pl-1 pr-2.5 py-1 rounded-full bg-black/50 backdrop-blur-md border border-white/15 max-w-[75%]">
            <img src="${esc(w.creatorAvatar || w.image)}" alt="${esc(w.creatorName)}" class="w-6 h-6 rounded-full object-cover shrink-0" />
            <div class="leading-none min-w-0">
              <div class="text-[11px] font-semibold text-white truncate">${esc(w.creatorName)}</div>
              <div class="text-[9px] text-zinc-300 mt-0.5 truncate">${esc(w.creatorFollowers || '')}</div>
            </div>
          </div>
          <span class="px-2.5 py-1 rounded-full bg-amber-300/95 text-black text-[10px] font-bold shrink-0">Xem</span>
        </div>

        <div class="absolute bottom-4 inset-x-4 z-10 space-y-2">
          <h3 class="font-display text-3xl font-bold uppercase leading-[0.95] text-white drop-shadow-lg">${esc(w.title)}</h3>
          <p class="text-[11px] text-zinc-200 line-clamp-1">${esc(w.subtitle)}</p>
          <div class="flex items-center gap-2 pt-0.5">
            <span class="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${badgeClass(w.badgeType)}">${esc(w.badge)}</span>
            <span class="text-[10px] text-zinc-300 flex items-center gap-1">
              <span class="w-1.5 h-1.5 rounded-full bg-white/70"></span>
              ${esc(w.datePill)}
            </span>
          </div>
        </div>
      </article>
    `
      )
      .join('');
  }

  function scrollFeatured(dir) {
    const el = $('featuredCarousel');
    if (el) el.scrollBy({ left: dir * 310, behavior: 'smooth' });
  }

  function renderPortfolioFilters() {
    const container = $('portfolioFilters');
    if (!container) return;

    const validIds = new Set(['all', ...state.categories.map((c) => c.id)]);
    if (!validIds.has(state.portfolioFilter)) state.portfolioFilter = 'all';

    const pills = [
      { id: 'all', label: 'Tất cả' },
      ...state.categories.map((c) => ({ id: c.id, label: c.name })),
    ];

    container.innerHTML = pills
      .map(
        (p) =>
          `<button data-filter="${esc(p.id)}" onclick="App.setPortfolioFilter('${esc(p.id)}')" class="filter-pill ${state.portfolioFilter === p.id ? 'is-active' : ''}">${esc(p.label)}</button>`
      )
      .join('');
  }

  function setPortfolioFilter(filterId) {
    state.portfolioFilter = filterId;
    renderPortfolioFilters();
    renderPortfolioGrid();
  }

  function renderPortfolioGrid() {
    const container = $('portfolioGrid');
    if (!container) return;
    const list =
      state.portfolioFilter === 'all'
        ? state.works
        : state.works.filter((w) => w.category === state.portfolioFilter);

    if (list.length === 0) {
      container.innerHTML = `
        <div class="col-span-full glass-panel rounded-[26px] py-12 px-6 text-center space-y-2">
          <p class="text-sm font-medium text-zinc-300">Chưa có sản phẩm nào trong hạng mục này.</p>
          <p class="text-xs text-zinc-500">Admin có thể thêm sản phẩm mới trong trang Quản trị → Sản phẩm đã làm.</p>
        </div>
      `;
      return;
    }

    container.innerHTML = list
      .map(
        (w) => `
      <article onclick="App.openWorkModal('${esc(w.id)}')" class="idol-card aspect-[3/4]">
        <img src="${esc(w.image)}" alt="${esc(w.title)}" class="card-bg absolute inset-0 w-full h-full object-cover" />
        <div class="idol-card-scrim"></div>

        <div class="absolute top-2.5 right-2.5 sm:top-3 sm:right-3 z-10">
          <span class="px-2 py-0.5 sm:px-2.5 sm:py-1 rounded-full badge-date text-[9px] sm:text-[10px] font-bold tracking-wide">${esc(w.datePill)}</span>
        </div>

        <div class="absolute bottom-3 inset-x-3 sm:bottom-3.5 sm:inset-x-3.5 z-10 space-y-1">
          <span class="inline-block px-2 py-0.5 rounded-full bg-white/15 backdrop-blur-md text-[8px] sm:text-[9px] font-semibold uppercase tracking-wider text-zinc-100 border border-white/15 max-w-full truncate">${esc(w.categoryLabel)}</span>
          <h3 class="font-display text-base sm:text-2xl font-bold uppercase text-white leading-tight line-clamp-2">${esc(w.title)}</h3>
          <p class="text-[10px] sm:text-[11px] text-zinc-300 truncate">${esc(w.creatorName)} · ${esc(w.creatorHandle)}</p>
        </div>
      </article>
    `
      )
      .join('');
  }

  function renderMiniGalleryAndTestimonial() {
    const strip = $('miniGalleryStrip');
    if (strip) {
      const works = state.works.slice(0, 4);
      strip.innerHTML = works
        .map(
          (w) => `
        <button onclick="App.openWorkModal('${esc(w.id)}')" class="aspect-square rounded-xl overflow-hidden border border-white/15 hover:border-pink-400 transition cursor-pointer p-0 bg-transparent">
          <img src="${esc(w.image)}" alt="${esc(w.title)}" class="w-full h-full object-cover" />
        </button>
      `
        )
        .join('');
    }
    renderTestimonial();
  }

  function renderTestimonial() {
    const box = $('testimonialBox');
    if (!box) return;
    const list = (global.PORTFOLIO_DATA && global.PORTFOLIO_DATA.testimonials) || [];
    if (!list.length) return;
    const t = list[state.testimonialIndex % list.length];
    box.innerHTML = `
      <img src="${esc(t.avatar)}" alt="${esc(t.name)}" class="w-10 h-10 rounded-full object-cover border border-white/20 shrink-0" />
      <div class="space-y-1">
        <p class="text-[11px] sm:text-xs text-zinc-200 leading-relaxed">"${esc(t.text)}"</p>
        <div class="text-[11px] font-semibold text-white">${esc(t.name)} <span class="font-normal text-zinc-400">· ${esc(t.handle)}</span></div>
      </div>
    `;
  }

  function cycleTestimonial(dir) {
    const list = (global.PORTFOLIO_DATA && global.PORTFOLIO_DATA.testimonials) || [];
    if (!list.length) return;
    state.testimonialIndex = (state.testimonialIndex + dir + list.length) % list.length;
    renderTestimonial();
  }

  /* ---------------- Work Detail Modal ---------------- */

  function openWorkModal(workId) {
    const work = state.works.find((w) => w.id === workId);
    if (!work) return;

    $('modalWorkImg').src = work.image;
    $('modalWorkImg').alt = work.title;
    const badge = $('modalWorkBadge');
    badge.textContent = work.badge;
    badge.className = `inline-block px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider mb-2 ${badgeClass(work.badgeType)}`;
    setTxt('modalWorkTitle', work.title);
    setTxt('modalWorkSubtitle', work.subtitle || work.categoryLabel);
    $('modalCreatorAvatar').src = work.creatorAvatar || work.image;
    setTxt('modalCreatorName', work.creatorName);
    setTxt('modalCreatorHandle', `${work.creatorHandle || ''} ${work.creatorFollowers ? '· ' + work.creatorFollowers : ''}`);
    $('modalWorkTags').innerHTML = (work.tags || [])
      .map((tag) => `<span class="px-2.5 py-1 rounded-full bg-white/10 text-[10px] text-zinc-200">${esc(tag)}</span>`)
      .join('');
    setTxt('modalDeliverables', work.deliverables || 'Liên hệ ALL IN ONE MEDIA để tùy chỉnh gói bàn giao.');
    setTxt('modalPrepNotes', work.prepNotes || 'Chưa ghi chú.');
    setTxt('modalEditNotes', work.editNotes || 'Chưa ghi chú.');
    const qEl = $('modalQuote');
    if (work.quote) {
      qEl.textContent = `"${work.quote}" — ${work.creatorName}`;
      qEl.classList.remove('hidden');
    } else {
      qEl.classList.add('hidden');
    }

    $('modalBookSimilarBtn').onclick = () => {
      closeWorkModal();
      prefillConceptAndNavigate(work);
    };

    $('workModal').classList.remove('hidden');
    document.body.style.overflow = 'hidden';
  }

  function closeWorkModal() {
    $('workModal').classList.add('hidden');
    document.body.style.overflow = '';
  }

  function prefillConceptAndNavigate(work) {
    navigate('register');
    const prepEl = $('preparation');
    const editEl = $('editRequirements');
    document.querySelectorAll('input[name="category"]').forEach((cb) => {
      cb.checked = cb.value === work.categoryLabel || cb.dataset.catId === work.category;
    });
    renderDynamicCategoryDetailVisibility();
    if (prepEl && !prepEl.value.trim()) {
      prepEl.value = `Lấy cảm hứng từ concept "${work.title}": ${work.suggestedPrep || work.prepNotes || ''}`;
    }
    if (editEl && !editEl.value.trim()) {
      editEl.value = work.suggestedEdit || work.editNotes || '';
    }
    showToast(`Đã điền gợi ý từ concept ${work.title}`, '✦');
  }

  /* ---------------- Dynamic Booking Categories ---------------- */

  function renderBookingCategories() {
    const grid = $('dynamicCategoryGrid');
    const detailsWrap = $('dynamicCategoryDetails');
    if (!grid || !detailsWrap) return;

    const checkedNames = new Set(
      Array.from(document.querySelectorAll('input[name="category"]:checked')).map((el) => el.value)
    );
    const savedDetails = {};
    document.querySelectorAll('input[data-detail-for]').forEach((el) => {
      savedDetails[el.dataset.detailFor] = el.value;
    });

    if (state.categories.length === 0) {
      grid.innerHTML = '<p class="text-xs text-zinc-400 col-span-full">Admin chưa thêm hạng mục đăng ký nào.</p>';
      detailsWrap.innerHTML = '';
      return;
    }

    const colClass = state.categories.length === 2 ? 'sm:grid-cols-2' : 'sm:grid-cols-3';
    grid.className = `grid grid-cols-1 ${colClass} gap-3`;

    grid.innerHTML = state.categories
      .map(
        (cat) => `
      <label class="cat-card">
        <input type="checkbox" name="category" value="${esc(cat.name)}" data-cat-id="${esc(cat.id)}" data-require-detail="${cat.requireDetail ? '1' : '0'}" class="sr-only" ${checkedNames.has(cat.name) ? 'checked' : ''} />
        <div class="cat-visual flex items-center gap-3 w-full">
          <span class="cat-check">
            <svg class="w-3.5 h-3.5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="3"><path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7"/></svg>
          </span>
          <div class="min-w-0">
            <div class="text-sm font-semibold text-white truncate">${esc(cat.name)}</div>
            ${cat.subtitle ? `<div class="text-[10px] text-zinc-400 truncate">${esc(cat.subtitle)}</div>` : ''}
          </div>
        </div>
      </label>
    `
      )
      .join('');

    detailsWrap.innerHTML = state.categories
      .filter((c) => c.requireDetail)
      .map(
        (cat) => `
      <div id="detailWrap-${esc(cat.id)}" class="hidden pt-1 space-y-1">
        <label class="text-xs text-pink-200 font-medium">Chi tiết "${esc(cat.name)}" *</label>
        <input type="text" data-detail-for="${esc(cat.name)}" data-detail-id="${esc(cat.id)}" value="${esc(savedDetails[cat.name] || '')}" placeholder="${esc(cat.detailPlaceholder || `Nhập chi tiết cho hạng mục ${cat.name}...`)}" class="form-field" />
        <p id="err-detail-${esc(cat.id)}" class="hidden text-xs text-orange-400"></p>
      </div>
    `
      )
      .join('');

    document.querySelectorAll('input[name="category"]').forEach((cb) => {
      cb.addEventListener('change', renderDynamicCategoryDetailVisibility);
    });
    renderDynamicCategoryDetailVisibility();
  }

  function renderDynamicCategoryDetailVisibility() {
    document.querySelectorAll('input[name="category"]').forEach((cb) => {
      const catId = cb.dataset.catId;
      const wrap = $(`detailWrap-${catId}`);
      if (wrap) wrap.classList.toggle('hidden', !cb.checked);
    });
  }

  /* ---------------- Booking Form & Validation ---------------- */

  function updateBookingDatePreview() {
    const d = $('bookingDate') ? $('bookingDate').value : '';
    const t = $('bookingTime') ? $('bookingTime').value : '';
    const preview = $('bookingPreviewVN');
    const text = $('bookingPreviewVNText');
    if (!preview || !text) return;
    if (d && t) {
      text.textContent = global.TimeGate.formatDateAndTimeToVN(d, t);
      preview.classList.remove('hidden');
    } else {
      preview.classList.add('hidden');
    }
  }

  function setFieldError(id, message) {
    const el = $(`err-${id}`);
    if (!el) return;
    if (message) {
      el.textContent = message;
      el.classList.remove('hidden');
    } else {
      el.textContent = '';
      el.classList.add('hidden');
    }
  }

  function clearFormErrors() {
    document.querySelectorAll('#bookingForm [id^="err-"]').forEach((el) => {
      el.textContent = '';
      el.classList.add('hidden');
    });
    document.querySelectorAll('#bookingForm .is-invalid').forEach((el) => el.classList.remove('is-invalid'));
  }

  function isValidUrl(val) {
    try {
      const u = new URL(val);
      return u.protocol === 'http:' || u.protocol === 'https:';
    } catch {
      return false;
    }
  }

  async function handleBookingSubmit(e) {
    e.preventDefault();
    clearFormErrors();

    const status = global.TimeGate.getGateStatus(new Date());
    if (!isEffectiveGateOpen(status)) {
      updateClockAndGate();
      showToast('Cổng đăng ký hiện đang đóng. Không thể gửi đơn ngoài khung giờ!', '!');
      return;
    }

    const requesterName = $('requesterName').value.trim();
    const checkedBoxes = Array.from(document.querySelectorAll('input[name="category"]:checked'));
    const checkedCategories = checkedBoxes.map((el) => el.value);
    const categoryDetails = {};
    const preparation = $('preparation').value.trim();
    const sampleLink = $('sampleLink').value.trim();
    const bookingDate = $('bookingDate').value.trim();
    const bookingTime = $('bookingTime').value.trim();
    const editRequirements = $('editRequirements').value.trim();

    let valid = true;

    if (!requesterName || requesterName.length < 2) {
      setFieldError('requesterName', 'Vui lòng nhập tên người yêu cầu (ít nhất 2 ký tự).');
      $('requesterName').classList.add('is-invalid');
      valid = false;
    }

    if (checkedCategories.length === 0) {
      setFieldError('categories', 'Vui lòng chọn ít nhất 1 hạng mục đăng ký.');
      valid = false;
    }

    checkedBoxes.forEach((cb) => {
      if (cb.dataset.requireDetail === '1') {
        const detailInput = document.querySelector(`input[data-detail-id="${cb.dataset.catId}"]`);
        const val = detailInput ? detailInput.value.trim() : '';
        if (!val) {
          setFieldError(`detail-${cb.dataset.catId}`, `Vui lòng mô tả chi tiết khi chọn "${cb.value}".`);
          if (detailInput) detailInput.classList.add('is-invalid');
          valid = false;
        } else {
          categoryDetails[cb.value] = val;
        }
      }
    });

    if (!preparation) {
      setFieldError('preparation', 'Vui lòng mô tả những gì cần chuẩn bị (trang phục, đạo cụ, makeup, bối cảnh...).');
      $('preparation').classList.add('is-invalid');
      valid = false;
    }

    if (sampleLink && !isValidUrl(sampleLink)) {
      setFieldError('sampleLink', 'Link clip mẫu chưa đúng định dạng (cần bắt đầu bằng https:// hoặc http://).');
      $('sampleLink').classList.add('is-invalid');
      valid = false;
    }

    if (!bookingDate || !bookingTime) {
      setFieldError('bookingDateTime', 'Vui lòng chọn đầy đủ ngày và giờ muốn book quay.');
      if (!bookingDate) $('bookingDate').classList.add('is-invalid');
      if (!bookingTime) $('bookingTime').classList.add('is-invalid');
      valid = false;
    }

    if (!editRequirements) {
      setFieldError('editRequirements', 'Vui lòng mô tả những clip cần dựng, hiệu ứng và deadline mong muốn.');
      $('editRequirements').classList.add('is-invalid');
      valid = false;
    }

    if (!valid) {
      showToast('Vui lòng kiểm tra lại các trường còn thiếu.', '!');
      return;
    }

    const submitBtn = $('submitBookingBtn');
    const submitLabel = $('submitBtnLabel');
    submitBtn.disabled = true;
    submitLabel.textContent = 'Đang gửi đăng ký...';

    const bookingDateTime = global.TimeGate.formatDateAndTimeToVN(bookingDate, bookingTime);

    try {
      const result = await global.BookingStorage.submitBooking({
        requesterName,
        categories: checkedCategories,
        categoryDetails,
        preparation,
        sampleLink,
        bookingDateTime,
        editRequirements,
      });

      state.lastSubmittedRecord = result.record;
      state.adminRecords = global.BookingStorage.getLocalRecords();
      if (state.adminAuthenticated) {
        renderAdminKPIs();
        renderAdminOrders();
      }

      $('bookingForm').reset();
      renderDynamicCategoryDetailVisibility();
      updateBookingDatePreview();
      openSuccessModal(result);
    } catch (err) {
      console.error(err);
      showToast('Có lỗi khi gửi đơn. Vui lòng thử lại.', '!');
    } finally {
      updateClockAndGate();
    }
  }

  function openSuccessModal(result) {
    const rec = result.record;
    const noticeEl = $('successSyncNotice');
    if (result.syncedToSheets) {
      noticeEl.textContent = 'Đơn của bạn đã được lưu trực tiếp lên Google Sheets & gửi thông báo về ALL IN ONE MEDIA.';
    } else if (result.sheetsConfigured && result.syncError) {
      noticeEl.textContent = result.syncError;
    } else {
      noticeEl.textContent = 'Đơn đã được ghi nhận thành công trên hệ thống với mốc giờ Việt Nam.';
    }

    $('successSummaryBody').innerHTML = `
      <div class="flex justify-between gap-3"><span class="text-zinc-400">Mã đơn:</span><span class="font-mono font-semibold text-pink-300">${esc(rec.id)}</span></div>
      <div class="flex justify-between gap-3"><span class="text-zinc-400">Thời gian gửi:</span><span class="font-mono text-white">${esc(rec.submittedAt)}</span></div>
      <div class="flex justify-between gap-3"><span class="text-zinc-400">Tên người yêu cầu:</span><span class="font-semibold text-white text-right">${esc(rec.requesterName)}</span></div>
      <div class="flex justify-between gap-3"><span class="text-zinc-400">Hạng mục:</span><span class="text-cyan-300 text-right">${esc(rec.categorySummary)}</span></div>
      <div class="flex justify-between gap-3"><span class="text-zinc-400">Ngày giờ book quay:</span><span class="font-semibold text-white text-right">${esc(rec.bookingDateTime)}</span></div>
      <div class="pt-2 border-t border-white/10">
        <div class="text-zinc-400 text-[11px] uppercase mb-1">Cần chuẩn bị</div>
        <p class="text-zinc-200 whitespace-pre-line">${esc(rec.preparation)}</p>
      </div>
      ${rec.sampleLink ? `<div class="pt-2 border-t border-white/10"><div class="text-zinc-400 text-[11px] uppercase mb-1">Link clip mẫu</div><a href="${esc(rec.sampleLink)}" target="_blank" rel="noopener" class="text-cyan-300 underline break-all">${esc(rec.sampleLink)}</a></div>` : ''}
      <div class="pt-2 border-t border-white/10">
        <div class="text-zinc-400 text-[11px] uppercase mb-1">Những clip cần dựng</div>
        <p class="text-zinc-200 whitespace-pre-line">${esc(rec.editRequirements)}</p>
      </div>
    `;

    $('successModal').classList.remove('hidden');
    document.body.style.overflow = 'hidden';
  }

  function closeSuccessModal(nextView) {
    $('successModal').classList.add('hidden');
    document.body.style.overflow = '';
    if (nextView) navigate(nextView);
  }

  function copyLastReceipt() {
    const rec = state.lastSubmittedRecord;
    if (!rec) return;
    const text = [
      `✦ XÁC NHẬN ĐĂNG KÝ — ${global.STUDIO_CONFIG.studioName}`,
      `Mã đơn: ${rec.id}`,
      `Thời gian gửi: ${rec.submittedAt} (giờ VN)`,
      `Tên người yêu cầu: ${rec.requesterName}`,
      `Hạng mục: ${rec.categorySummary}`,
      `Ngày giờ book quay: ${rec.bookingDateTime}`,
      `Cần chuẩn bị: ${rec.preparation}`,
      `Link clip mẫu: ${rec.sampleLink || 'Không có'}`,
      `Những clip cần dựng: ${rec.editRequirements}`,
    ].join('\n');
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(() => showToast('Đã sao chép tóm tắt đơn đăng ký!', '✓'));
    } else {
      fallbackCopy(text);
    }
  }

  /* ---------------- Admin Panel ---------------- */

  function handleAdminLogin(e) {
    e.preventDefault();
    const input = $('adminPasswordInput').value;
    const errEl = $('adminLoginError');
    const correct = global.BookingStorage.getAdminPassword();
    if (input === correct) {
      state.adminAuthenticated = true;
      errEl.classList.add('hidden');
      $('adminPasswordInput').value = '';
      state.adminRecords = global.BookingStorage.getLocalRecords();
      renderAdminView();
      loadAdminSettingsInputs();
      showToast('Đăng nhập Quản trị ALL IN ONE MEDIA thành công!', '✓');
    } else {
      errEl.textContent = 'Mật khẩu chưa đúng. Vui lòng thử lại.';
      errEl.classList.remove('hidden');
    }
  }

  function logoutAdmin() {
    state.adminAuthenticated = false;
    state.adminPreviewOpen = false;
    renderAdminView();
    updateClockAndGate();
    showToast('Đã đăng xuất khỏi Quản trị.', '✦');
  }

  function renderAdminView() {
    const loginCard = $('adminLoginCard');
    const dashboard = $('adminDashboard');
    if (!loginCard || !dashboard) return;
    loginCard.classList.toggle('hidden', state.adminAuthenticated);
    dashboard.classList.toggle('hidden', !state.adminAuthenticated);
    if (state.adminAuthenticated) {
      if (state.adminRecords.length === 0) {
        state.adminRecords = global.BookingStorage.getLocalRecords();
      }
      renderAdminKPIs();
      renderAdminCategoryFilterOptions();
      renderAdminOrders();
      renderAdminWorksList();
      renderAdminCategoriesList();
      updateAdminPreviewToggleUI();
      switchAdminTab(state.adminTab);
    }
  }

  function renderAdminKPIs() {
    setTxt('kpiTotal', state.adminRecords.length);
    setTxt('kpiWorks', state.works.length);
    setTxt('kpiCategories', state.categories.length);
    setTxt('kpiFeatured', state.works.filter((w) => w.featured).length);
  }

  function switchAdminTab(tab) {
    state.adminTab = tab;
    document.querySelectorAll('.admin-tab-btn').forEach((btn) => {
      btn.classList.toggle('is-active', btn.dataset.admintab === tab);
    });
    $('adminTabOrders').classList.toggle('hidden', tab !== 'orders');
    $('adminTabWorks').classList.toggle('hidden', tab !== 'works');
    $('adminTabCategories').classList.toggle('hidden', tab !== 'categories');
    $('adminTabSettings').classList.toggle('hidden', tab !== 'settings');
    if (tab === 'settings') loadAdminSettingsInputs();
  }

  function renderAdminCategoryFilterOptions() {
    const select = $('adminCategoryFilter');
    if (!select) return;
    const prev = select.value || 'all';
    select.innerHTML = [
      '<option value="all" class="bg-[#121218] text-white">Tất cả hạng mục</option>',
      ...state.categories.map(
        (c) => `<option value="${esc(c.name)}" class="bg-[#121218] text-white">${esc(c.name)}</option>`
      ),
    ].join('');
    if (Array.from(select.options).some((o) => o.value === prev)) select.value = prev;
  }

  function getFilteredAdminRecords() {
    const q = ($('adminSearchInput') ? $('adminSearchInput').value : '').trim().toLowerCase();
    const cat = $('adminCategoryFilter') ? $('adminCategoryFilter').value : 'all';

    return state.adminRecords.filter((rec) => {
      const matchCat = cat === 'all' || String(rec.categorySummary || '').includes(cat);
      if (!matchCat) return false;
      if (!q) return true;
      const hay = `${rec.requesterName} ${rec.categorySummary} ${rec.preparation} ${rec.editRequirements} ${rec.bookingDateTime} ${rec.submittedAt}`.toLowerCase();
      return hay.includes(q);
    });
  }

  function renderAdminOrders() {
    const rows = getFilteredAdminRecords();
    const tbody = $('adminTableBody');
    const mobileList = $('adminOrdersMobileList');
    const empty = $('adminEmptyState');
    if (!tbody || !mobileList || !empty) return;

    if (rows.length === 0) {
      tbody.innerHTML = '';
      mobileList.innerHTML = '';
      empty.classList.remove('hidden');
      return;
    }

    empty.classList.add('hidden');

    // Desktop table
    tbody.innerHTML = rows
      .map(
        (rec, idx) => `
      <tr class="hover:bg-white/[0.03] transition align-top">
        <td class="px-4 py-3.5 text-zinc-400 font-mono">${idx + 1}</td>
        <td class="px-4 py-3.5 whitespace-nowrap font-mono text-[11px] text-zinc-300">${esc(rec.submittedAt)}</td>
        <td class="px-4 py-3.5 font-semibold text-white whitespace-nowrap">${esc(rec.requesterName)}</td>
        <td class="px-4 py-3.5">
          <span class="inline-block px-2.5 py-1 rounded-full bg-pink-500/15 border border-pink-400/25 text-pink-200 text-[11px]">${esc(rec.categorySummary)}</span>
        </td>
        <td class="px-4 py-3.5 text-zinc-300 max-w-[210px]"><p class="line-clamp-2">${esc(rec.preparation)}</p></td>
        <td class="px-4 py-3.5 max-w-[160px]">
          ${rec.sampleLink ? `<a href="${esc(rec.sampleLink)}" target="_blank" rel="noopener" class="text-cyan-300 hover:underline break-all line-clamp-1">${esc(rec.sampleLink)}</a>` : '<span class="text-zinc-600">—</span>'}
        </td>
        <td class="px-4 py-3.5 whitespace-nowrap text-white font-medium">${esc(rec.bookingDateTime)}</td>
        <td class="px-4 py-3.5 text-zinc-300 max-w-[210px]"><p class="line-clamp-2">${esc(rec.editRequirements)}</p></td>
        <td class="px-4 py-3.5 whitespace-nowrap text-right space-x-1">
          <button onclick="App.openOrderModal('${esc(rec.id)}')" class="px-2.5 py-1 rounded-full bg-white/10 hover:bg-white/20 text-[11px] text-white transition cursor-pointer">Xem</button>
          <button onclick="App.deleteOrder('${esc(rec.id)}')" class="px-2.5 py-1 rounded-full bg-red-500/15 hover:bg-red-500/25 text-[11px] text-red-300 transition cursor-pointer">Xóa</button>
        </td>
      </tr>
    `
      )
      .join('');

    // Mobile cards (siêu tiện thao tác trên điện thoại)
    mobileList.innerHTML = rows
      .map(
        (rec, idx) => `
      <div class="mobile-admin-card space-y-3">
        <div class="flex items-start justify-between gap-2">
          <div class="min-w-0">
            <div class="flex items-center gap-2">
              <span class="px-2 py-0.5 rounded-full bg-white/10 text-[10px] font-mono text-zinc-300">#${idx + 1}</span>
              <h3 class="font-semibold text-white text-sm truncate">${esc(rec.requesterName)}</h3>
            </div>
            <p class="text-[11px] font-mono text-zinc-400 mt-1">Gửi: ${esc(rec.submittedAt)}</p>
          </div>
          <span class="px-2.5 py-1 rounded-full bg-cyan-500/15 border border-cyan-400/25 text-cyan-200 text-[10px] font-semibold shrink-0">${esc(rec.bookingDateTime)}</span>
        </div>

        <div class="flex flex-wrap gap-1.5">
          <span class="px-2.5 py-1 rounded-full bg-pink-500/15 border border-pink-400/25 text-pink-200 text-[11px]">${esc(rec.categorySummary)}</span>
        </div>

        <p class="text-xs text-zinc-300 line-clamp-2"><strong class="text-zinc-400">Chuẩn bị:</strong> ${esc(rec.preparation)}</p>
        <p class="text-xs text-zinc-300 line-clamp-2"><strong class="text-zinc-400">Cần dựng:</strong> ${esc(rec.editRequirements)}</p>

        <div class="flex items-center gap-2 pt-1 border-t border-white/10">
          <button onclick="App.openOrderModal('${esc(rec.id)}')" class="flex-1 py-2.5 rounded-xl bg-white/10 text-xs font-medium text-white cursor-pointer">Xem chi tiết</button>
          <button onclick="App.deleteOrder('${esc(rec.id)}')" class="px-4 py-2.5 rounded-xl bg-red-500/15 text-xs font-medium text-red-300 cursor-pointer">Xóa</button>
        </div>
      </div>
    `
      )
      .join('');
  }

  /* ---------------- Admin: Works Management ---------------- */

  function renderAdminWorksList() {
    const container = $('adminWorksList');
    if (!container) return;

    if (state.works.length === 0) {
      container.innerHTML = '<div class="col-span-full glass-panel rounded-3xl p-10 text-center text-xs text-zinc-400">Chưa có sản phẩm nào. Nhấn "+ Thêm sản phẩm" để đăng lên Trang chủ.</div>';
      return;
    }

    container.innerHTML = state.works
      .map(
        (w) => `
      <div class="mobile-admin-card flex flex-col gap-3">
        <div class="flex gap-3">
          <div class="w-20 h-[106px] rounded-2xl overflow-hidden border border-white/15 shrink-0 bg-black">
            <img src="${esc(w.image)}" alt="${esc(w.title)}" class="w-full h-full object-cover" />
          </div>
          <div class="min-w-0 flex-1 space-y-1">
            <div class="flex items-start justify-between gap-2">
              <h3 class="font-display text-lg font-bold uppercase text-white leading-tight truncate">${esc(w.title)}</h3>
              ${w.featured ? '<span class="px-2 py-0.5 rounded-full bg-amber-400/20 text-amber-300 border border-amber-400/30 text-[9px] font-bold shrink-0">★ Nổi bật</span>' : ''}
            </div>
            <p class="text-[11px] text-zinc-400 truncate">${esc(w.creatorName)} · ${esc(w.datePill)}</p>
            <span class="inline-block px-2 py-0.5 rounded-full bg-pink-500/15 text-pink-200 text-[10px]">${esc(w.categoryLabel)}</span>
            <p class="text-[11px] text-zinc-300 line-clamp-2 pt-0.5">${esc(w.subtitle || w.deliverables)}</p>
          </div>
        </div>
        <div class="grid grid-cols-3 gap-2 pt-2 border-t border-white/10">
          <button onclick="App.toggleWorkFeatured('${esc(w.id)}')" class="py-2 rounded-xl bg-white/8 hover:bg-white/15 text-[11px] font-medium ${w.featured ? 'text-amber-300' : 'text-zinc-300'} cursor-pointer">
            ${w.featured ? 'Bỏ ghim' : 'Ghim ★'}
          </button>
          <button onclick="App.openWorkEditor('${esc(w.id)}')" class="py-2 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 text-[11px] font-medium text-cyan-200 cursor-pointer">Sửa</button>
          <button onclick="App.deleteAdminWork('${esc(w.id)}')" class="py-2 rounded-xl bg-red-500/15 hover:bg-red-500/25 text-[11px] font-medium text-red-300 cursor-pointer">Xóa</button>
        </div>
      </div>
    `
      )
      .join('');
  }

  function populateWorkEditorCategories(selectedId) {
    const sel = $('weCategory');
    if (!sel) return;
    sel.innerHTML = state.categories
      .map(
        (c) =>
          `<option value="${esc(c.id)}" class="bg-[#121218] text-white" ${c.id === selectedId ? 'selected' : ''}>${esc(c.name)}</option>`
      )
      .join('');
  }

  function openWorkEditor(workId) {
    state.uploadedWorkImageDataUrl = '';
    const work = workId ? state.works.find((w) => w.id === workId) : null;

    setTxt('workEditorTitle', work ? 'Chỉnh sửa sản phẩm' : 'Thêm sản phẩm mới');
    $('weId').value = work ? work.id : '';
    $('weTitle').value = work ? work.title : '';
    $('weSubtitle').value = work ? work.subtitle : '';
    $('weCreatorName').value = work ? work.creatorName : '';
    $('weCreatorHandle').value = work ? work.creatorHandle : '';
    $('weBadge').value = work ? work.badge : '';
    $('weFollowers').value = work ? work.creatorFollowers : '';
    $('weDeliverables').value = work ? work.deliverables : '';
    $('wePrepNotes').value = work ? work.prepNotes : '';
    $('weEditNotes').value = work ? work.editNotes : '';
    $('weQuote').value = work ? work.quote : '';
    $('weFeatured').checked = work ? Boolean(work.featured) : true;

    const p = global.TimeGate.getVietnamParts(new Date());
    $('weDatePill').value = work ? work.datePill : `${global.TimeGate.pad2(p.day)} THG ${global.TimeGate.pad2(p.month)}`;

    const imgUrl = work ? work.image : 'assets/images/hero-transform.jpg';
    $('weImageUrl').value = imgUrl.startsWith('data:') ? '' : imgUrl;
    $('weImagePreview').src = imgUrl;
    if (imgUrl.startsWith('data:')) state.uploadedWorkImageDataUrl = imgUrl;
    $('weImageFile').value = '';

    populateWorkEditorCategories(work ? work.category : (state.categories[0] ? state.categories[0].id : ''));

    $('workEditorModal').classList.remove('hidden');
    document.body.style.overflow = 'hidden';
  }

  function closeWorkEditor() {
    $('workEditorModal').classList.add('hidden');
    document.body.style.overflow = '';
  }

  async function handleWorkImageUpload(e) {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    try {
      showToast('Đang tối ưu ảnh...', '↻');
      const dataUrl = await global.BookingStorage.compressImageFile(file, 960, 0.78);
      state.uploadedWorkImageDataUrl = dataUrl;
      $('weImagePreview').src = dataUrl;
      $('weImageUrl').value = '';
      showToast('Đã tải ảnh lên thành công!', '✓');
    } catch (err) {
      showToast(err.message || 'Không thể xử lý ảnh.', '!');
    }
  }

  function handleWorkEditorSubmit(e) {
    e.preventDefault();
    const title = $('weTitle').value.trim();
    if (!title) {
      showToast('Vui lòng nhập tiêu đề concept.', '!');
      return;
    }

    const catId = $('weCategory').value;
    const catObj = state.categories.find((c) => c.id === catId);
    const urlInput = $('weImageUrl').value.trim();
    const finalImage = urlInput || state.uploadedWorkImageDataUrl || 'assets/images/hero-transform.jpg';

    const payload = {
      id: $('weId').value || undefined,
      title,
      subtitle: $('weSubtitle').value.trim(),
      category: catId,
      categoryLabel: catObj ? catObj.name : 'Sản phẩm',
      creatorName: $('weCreatorName').value.trim() || 'ALL IN ONE MEDIA',
      creatorHandle: $('weCreatorHandle').value.trim() || '@allinonemedia.vn',
      creatorFollowers: $('weFollowers').value.trim() || 'New Release',
      badge: $('weBadge').value.trim() || (catObj ? catObj.name.toUpperCase() : 'MỚI'),
      badgeType: catId === 'quay-khac' ? 'violet' : catId === 'chup-anh' ? 'info' : 'live',
      datePill: $('weDatePill').value.trim() || 'MỚI',
      image: finalImage,
      creatorAvatar: finalImage,
      deliverables: $('weDeliverables').value.trim(),
      prepNotes: $('wePrepNotes').value.trim(),
      editNotes: $('weEditNotes').value.trim(),
      quote: $('weQuote').value.trim(),
      featured: $('weFeatured').checked,
      tags: [`#${global.BookingStorage.slugify(catObj ? catObj.name : 'media')}`, '#allinonemedia'],
    };

    const res = global.BookingStorage.upsertWork(payload);
    if (!res.ok) {
      showToast(res.error || 'Không thể lưu sản phẩm.', '!');
      return;
    }

    closeWorkEditor();
    refreshAllDynamicViews();
    showToast(payload.id ? 'Đã cập nhật sản phẩm lên Trang chủ!' : 'Đã thêm sản phẩm mới lên Trang chủ!', '✓');
  }

  function toggleWorkFeatured(id) {
    const res = global.BookingStorage.toggleWorkFeatured(id);
    if (!res.ok) {
      showToast(res.error, '!');
      return;
    }
    refreshAllDynamicViews();
    showToast('Đã cập nhật trạng thái Nổi bật.', '★');
  }

  function deleteAdminWork(id) {
    if (!confirm('Bạn có chắc muốn xóa sản phẩm này khỏi Trang chủ?')) return;
    global.BookingStorage.deleteWork(id);
    refreshAllDynamicViews();
    showToast('Đã xóa sản phẩm.', '✓');
  }

  function resetDefaultWorks() {
    if (!confirm('Khôi phục danh sách sản phẩm mẫu ban đầu? Các sản phẩm tự thêm sẽ bị thay thế.')) return;
    global.BookingStorage.resetWorks();
    refreshAllDynamicViews();
    showToast('Đã khôi phục sản phẩm mẫu.', '✓');
  }

  /* ---------------- Admin: Categories Management ---------------- */

  function renderAdminCategoriesList() {
    const container = $('adminCategoriesList');
    if (!container) return;

    if (state.categories.length === 0) {
      container.innerHTML = '<div class="glass-panel rounded-3xl p-8 text-center text-xs text-zinc-400">Chưa có hạng mục đăng ký nào.</div>';
      return;
    }

    container.innerHTML = state.categories
      .map(
        (cat, idx) => `
      <div class="mobile-admin-card flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div class="flex items-start gap-3 min-w-0">
          <div class="w-9 h-9 rounded-xl bg-gradient-to-br from-pink-500/25 to-indigo-500/25 border border-white/10 flex items-center justify-center font-display text-sm font-bold text-white shrink-0">${idx + 1}</div>
          <div class="min-w-0">
            <div class="flex flex-wrap items-center gap-2">
              <h3 class="font-semibold text-white text-sm">${esc(cat.name)}</h3>
              ${cat.requireDetail ? '<span class="px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-300 border border-amber-400/25 text-[10px]">Có ô nhập chi tiết</span>' : ''}
            </div>
            <p class="text-xs text-zinc-400 mt-0.5">${esc(cat.subtitle || 'Không có mô tả phụ')}</p>
          </div>
        </div>
        <div class="flex items-center gap-2 shrink-0">
          <button onclick="App.openCategoryEditor('${esc(cat.id)}')" class="flex-1 sm:flex-none px-4 py-2 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 text-xs font-medium text-cyan-200 cursor-pointer">Sửa</button>
          <button onclick="App.deleteAdminCategory('${esc(cat.id)}')" class="flex-1 sm:flex-none px-4 py-2 rounded-xl bg-red-500/15 hover:bg-red-500/25 text-xs font-medium text-red-300 cursor-pointer">Xóa</button>
        </div>
      </div>
    `
      )
      .join('');
  }

  function openCategoryEditor(catId) {
    const cat = catId ? state.categories.find((c) => c.id === catId) : null;
    setTxt('catEditorTitle', cat ? 'Chỉnh sửa hạng mục' : 'Thêm hạng mục mới');
    $('ceId').value = cat ? cat.id : '';
    $('ceName').value = cat ? cat.name : '';
    $('ceSubtitle').value = cat ? cat.subtitle : '';
    $('ceRequireDetail').checked = cat ? Boolean(cat.requireDetail) : false;
    $('ceDetailPlaceholder').value = cat ? cat.detailPlaceholder : '';
    $('ceDetailPlaceholderWrap').classList.toggle('hidden', !$('ceRequireDetail').checked);

    $('categoryEditorModal').classList.remove('hidden');
    document.body.style.overflow = 'hidden';
  }

  function closeCategoryEditor() {
    $('categoryEditorModal').classList.add('hidden');
    document.body.style.overflow = '';
  }

  function handleCategoryEditorSubmit(e) {
    e.preventDefault();
    const name = $('ceName').value.trim();
    if (!name) {
      showToast('Vui lòng nhập tên hạng mục.', '!');
      return;
    }

    global.BookingStorage.upsertCategory({
      id: $('ceId').value || undefined,
      name,
      subtitle: $('ceSubtitle').value.trim(),
      requireDetail: $('ceRequireDetail').checked,
      detailPlaceholder: $('ceDetailPlaceholder').value.trim(),
    });

    closeCategoryEditor();
    refreshAllDynamicViews();
    showToast('Đã cập nhật danh sách hạng mục đăng ký!', '✓');
  }

  function deleteAdminCategory(id) {
    if (state.categories.length <= 1) {
      showToast('Cần giữ ít nhất 1 hạng mục đăng ký.', '!');
      return;
    }
    if (!confirm('Xóa hạng mục này khỏi Form đăng ký?')) return;
    global.BookingStorage.deleteCategory(id);
    refreshAllDynamicViews();
    showToast('Đã xóa hạng mục.', '✓');
  }

  function resetDefaultCategories() {
    if (!confirm('Khôi phục 3 hạng mục mặc định (Biến hình / Chụp ảnh / Quay khác)?')) return;
    global.BookingStorage.resetCategories();
    refreshAllDynamicViews();
    showToast('Đã khôi phục hạng mục mặc định.', '✓');
  }

  /* ---------------- Backup JSON ---------------- */

  function exportBackupJson() {
    global.BookingStorage.exportContentBackupJson();
    showToast('Đã xuất file JSON sao lưu sản phẩm & hạng mục!', '✓');
  }

  function handleImportBackupJson(e) {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        global.BookingStorage.importContentBackupJson(ev.target.result);
        refreshAllDynamicViews();
        showToast('Đã khôi phục dữ liệu từ file JSON!', '✓');
      } catch (err) {
        showToast(err.message || 'File JSON không hợp lệ.', '!');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  }

  /* ---------------- Order Details / Delete / Export Excel ---------------- */

  function openOrderModal(id) {
    const rec = state.adminRecords.find((r) => r.id === id);
    if (!rec) return;
    $('orderDetailBody').innerHTML = `
      <div class="p-3.5 rounded-2xl bg-white/[0.04] border border-white/10 space-y-1.5">
        <div class="flex justify-between gap-2"><span class="text-zinc-400">Mã đơn:</span><span class="font-mono text-pink-300">${esc(rec.id)}</span></div>
        <div class="flex justify-between gap-2"><span class="text-zinc-400">Thời gian gửi:</span><span class="font-mono text-white">${esc(rec.submittedAt)}</span></div>
        <div class="flex justify-between gap-2"><span class="text-zinc-400">Người yêu cầu:</span><span class="font-semibold text-white text-right">${esc(rec.requesterName)}</span></div>
        <div class="flex justify-between gap-2"><span class="text-zinc-400">Ngày giờ book quay:</span><span class="font-semibold text-cyan-300 text-right">${esc(rec.bookingDateTime)}</span></div>
      </div>
      <div class="p-3.5 rounded-2xl bg-white/[0.04] border border-white/10">
        <div class="text-[11px] uppercase text-pink-300 font-semibold mb-1">Hạng mục đăng ký</div>
        <p class="text-white">${esc(rec.categorySummary)}</p>
      </div>
      <div class="p-3.5 rounded-2xl bg-white/[0.04] border border-white/10">
        <div class="text-[11px] uppercase text-zinc-400 font-semibold mb-1">Cần chuẩn bị</div>
        <p class="text-zinc-200 whitespace-pre-line">${esc(rec.preparation)}</p>
      </div>
      <div class="p-3.5 rounded-2xl bg-white/[0.04] border border-white/10">
        <div class="text-[11px] uppercase text-zinc-400 font-semibold mb-1">Link clip mẫu</div>
        ${rec.sampleLink ? `<a href="${esc(rec.sampleLink)}" target="_blank" rel="noopener" class="text-cyan-300 underline break-all">${esc(rec.sampleLink)}</a>` : '<p class="text-zinc-500">Không cung cấp</p>'}
      </div>
      <div class="p-3.5 rounded-2xl bg-white/[0.04] border border-white/10">
        <div class="text-[11px] uppercase text-zinc-400 font-semibold mb-1">Những clip cần dựng</div>
        <p class="text-zinc-200 whitespace-pre-line">${esc(rec.editRequirements)}</p>
      </div>
    `;
    $('orderDetailModal').classList.remove('hidden');
  }

  function closeOrderModal() {
    $('orderDetailModal').classList.add('hidden');
  }

  function deleteOrder(id) {
    if (!confirm('Bạn có chắc muốn xóa đơn này khỏi danh sách cục bộ?')) return;
    state.adminRecords = global.BookingStorage.deleteLocalRecord(id);
    renderAdminKPIs();
    renderAdminOrders();
    showToast('Đã xóa đơn.', '✓');
  }

  function confirmClearOrders() {
    if (!confirm('Xóa toàn bộ đơn đang lưu cục bộ trên thiết bị này? (Không ảnh hưởng Google Sheets)')) return;
    state.adminRecords = global.BookingStorage.clearAllLocalRecords();
    renderAdminKPIs();
    renderAdminOrders();
    showToast('Đã xóa toàn bộ đơn cục bộ.', '✓');
  }

  function exportExcel() {
    if (!state.adminRecords || state.adminRecords.length === 0) {
      showToast('Chưa có dữ liệu để xuất file Excel.', '!');
      return;
    }
    try {
      const filename = global.BookingStorage.exportToExcel(state.adminRecords);
      showToast(`Đã xuất file ${filename}`, '✓');
    } catch (err) {
      showToast(err.message || 'Lỗi xuất file Excel.', '!');
    }
  }

  async function syncFromSheets() {
    showToast('Đang đồng bộ từ Google Sheets...', '↻');
    const res = await global.BookingStorage.fetchRecordsFromSheets();
    if (res.ok) {
      state.adminRecords = res.records;
      renderAdminKPIs();
      renderAdminOrders();
      showToast(res.message, '✓');
    } else {
      showToast(res.message, '!');
    }
  }

  /* ---------------- Admin Settings ---------------- */

  function loadAdminSettingsInputs() {
    if ($('cfgSheetsUrl')) $('cfgSheetsUrl').value = global.BookingStorage.getEffectiveSheetsUrl();
    if ($('cfgSheetsToken')) $('cfgSheetsToken').value = global.BookingStorage.getEffectiveSheetsToken();
  }

  function saveAdminSettings() {
    const partial = {
      googleSheetsWebAppUrl: ($('cfgSheetsUrl').value || '').trim(),
      googleSheetsToken: ($('cfgSheetsToken').value || '').trim(),
    };
    const newPass = ($('cfgNewAdminPass').value || '').trim();
    if (newPass) {
      partial.adminPassword = newPass;
      $('cfgNewAdminPass').value = '';
    }
    global.BookingStorage.saveSettings(partial);
    showToast('Đã lưu cài đặt thành công!', '✓');
  }

  function updateAdminPreviewToggleUI() {
    if ($('adminPreviewToggle')) $('adminPreviewToggle').checked = state.adminPreviewOpen;
    setTxt('adminPreviewLabel', state.adminPreviewOpen ? 'Đang bật' : 'Đang tắt');
  }

  /* ---------------- Bind Events & Init ---------------- */

  function bindEvents() {
    if ($('bookingDate')) {
      $('bookingDate').min = global.TimeGate.getMinBookingDateVN();
      $('bookingDate').addEventListener('change', updateBookingDatePreview);
    }
    if ($('bookingTime')) {
      $('bookingTime').addEventListener('change', updateBookingDatePreview);
    }
    if ($('bookingForm')) {
      $('bookingForm').addEventListener('submit', handleBookingSubmit);
    }
    if ($('adminLoginForm')) {
      $('adminLoginForm').addEventListener('submit', handleAdminLogin);
    }
    if ($('adminSearchInput')) {
      $('adminSearchInput').addEventListener('input', renderAdminOrders);
    }
    if ($('adminCategoryFilter')) {
      $('adminCategoryFilter').addEventListener('change', renderAdminOrders);
    }
    if ($('adminPreviewToggle')) {
      $('adminPreviewToggle').addEventListener('change', (e) => {
        state.adminPreviewOpen = Boolean(e.target.checked);
        updateAdminPreviewToggleUI();
        updateClockAndGate();
        showToast(
          state.adminPreviewOpen
            ? 'Đã bật chế độ xem thử Mở cổng (chỉ Admin).'
            : 'Đã tắt chế độ xem thử.',
          '✦'
        );
      });
    }

    // Work editor modal events
    if ($('workEditorForm')) {
      $('workEditorForm').addEventListener('submit', handleWorkEditorSubmit);
    }
    if ($('weImageFile')) {
      $('weImageFile').addEventListener('change', handleWorkImageUpload);
    }
    if ($('weImageUrl')) {
      $('weImageUrl').addEventListener('input', (e) => {
        const val = e.target.value.trim();
        if (val) $('weImagePreview').src = val;
      });
    }

    // Category editor modal events
    if ($('categoryEditorForm')) {
      $('categoryEditorForm').addEventListener('submit', handleCategoryEditorSubmit);
    }
    if ($('ceRequireDetail')) {
      $('ceRequireDetail').addEventListener('change', (e) => {
        $('ceDetailPlaceholderWrap').classList.toggle('hidden', !e.target.checked);
      });
    }

    // Backup import
    if ($('importBackupInput')) {
      $('importBackupInput').addEventListener('change', handleImportBackupJson);
    }

    window.addEventListener('hashchange', handleHashRoute);

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        closeWorkModal();
        closeOrderModal();
        closeWorkEditor();
        closeCategoryEditor();
      }
    });
  }

  function init() {
    refreshAllDynamicViews();
    bindEvents();
    handleHashRoute();

    updateClockAndGate();
    state.tickTimer = setInterval(updateClockAndGate, 1000);
  }

  global.App = {
    navigate,
    scrollToPortfolio,
    scrollFeatured,
    setPortfolioFilter,
    copyShareLink,
    openWorkModal,
    closeWorkModal,
    cycleTestimonial,
    closeSuccessModal,
    copyLastReceipt,
    switchAdminTab,
    logoutAdmin,
    openOrderModal,
    closeOrderModal,
    deleteOrder,
    confirmClearOrders,
    exportExcel,
    syncFromSheets,
    saveAdminSettings,
    // Admin works CRUD
    openWorkEditor,
    closeWorkEditor,
    toggleWorkFeatured,
    deleteAdminWork,
    resetDefaultWorks,
    // Admin categories CRUD
    openCategoryEditor,
    closeCategoryEditor,
    deleteAdminCategory,
    resetDefaultCategories,
    // Backup
  exportBackupJson,
    // User submissions
    openUserRecordView,
    confirmDeleteUserRecord,
  };

  /* ---------------- User My Submissions View & Delete (APPENDED) ---------------- */

  function renderUserMySubmissions() {
    const records = global.BookingStorage.getLocalRecords();
    const userRecords = records.filter((r) => r.requesterName && r.requesterName.trim().length > 0);
    if (userRecords.length === 0) return;
    const wrapper = $("userMySubmissions");
    if (!wrapper) return;
    wrapper.innerHTML = userRecords
      .map((r, idx) => `
        <div class="mobile-admin-card space-y-3" style="border-left: 4px solid #ff8a65;">
          <div class="flex items-start justify-between gap-2">
            <div class="min-w-0">
              <div class="flex items-center gap-2">
                <span class="px-2 py-0.5 rounded-full bg-white/10 text-[10px] font-mono text-zinc-300">#${idx + 1}</span>
                <h3 class="font-semibold text-white text-sm truncate">${esc(r.requesterName)}</h3>
              </div>
              <p class="text-[11px] font-mono text-zinc-400">Gửi: ${esc(r.submittedAt)}</p>
            </div>
            <span class="px-2.5 py-1 rounded-full bg-cyan-500/15 border border-cyan-400/25 text-cyan-200 text-[10px] font-semibold shrink-0">${esc(r.bookingDateTime)}</span>
          </div>
          <p class="text-xs text-zinc-300 line-clamp-1"><strong class="text-zinc-400">Hạng mục:</strong> ${esc(r.categorySummary)}</p>
          <p class="text-xs text-zinc-300 line-clamp-1"><strong class="text-zinc-400">Cần dựng:</strong> ${esc(r.editRequirements)}</p>
          <div class="flex items-center gap-2 pt-1 border-t border-white/10">
            <button onclick="App.openUserRecordView('${esc(r.id)}')" class="flex-1 py-2.5 rounded-xl bg-white/10 text-xs font-medium text-white cursor-pointer">Xem chi tiết</button>
            <button onclick="App.confirmDeleteUserRecord('${esc(r.id)}')" class="px-3 py-2.5 rounded-xl bg-red-500/15 hover:bg-red-500/25 text-[10px] font-medium text-red-300 cursor-pointer">Xóa</button>
          </div>
        </div>
      `).join("");
  }

  function renderUserSubmissionsHeader() {
    const header = $("userSubmissionsHeader");
    if (!header) return;
    const count = global.BookingStorage.getLocalRecords().length;
    setTxt("userSubmissionsCount", count);
    if (count > 0) {
      header.classList.remove("hidden");
    } else {
      header.classList.add("hidden");
    }
  }

  function confirmDeleteUserRecord(id) {
    if (!confirm("Bạn có chắc muốn xóa đơn này khỏi hệ thống? Hành động này không thể hoàn tác.")) return;
    deleteUserRecord(id);
    closeOrderModal();
    if (state.currentView === "register") {
      navigate("home");
    }
  }

  function deleteUserRecord(id) {
    const records = global.BookingStorage.getLocalRecords();
    const filtered = records.filter((r) => r.id !== id);
    global.BookingStorage.saveLocalRecords(filtered);
    showToast("Đã xóa đơn của bạn khỏi hệ thống.", "✓");
    if (state.adminAuthenticated) {
      renderAdminKPIs();
      renderAdminOrders();
    }
  }

  function openUserRecordView(id) {
    const localRecords = global.BookingStorage.getLocalRecords();
    const rec =
      localRecords.find((r) => r.id === id) ||
      (Array.isArray(state.adminRecords) ? state.adminRecords.find((r) => r.id === id) : null);
    if (!rec) return;
    const html = `
      <div class="p-3.5 rounded-2xl bg-white/[0.04] border border-white/10 space-y-1.5">
        <div class="flex justify-between gap-2"><span class="text-zinc-400">Mã đơn:</span><span class="font-mono text-pink-300">${esc(rec.id)}</span></div>
        <div class="flex justify-between gap-2"><span class="text-zinc-400">Thời gian gửi:</span><span class="font-mono text-white">${esc(rec.submittedAt)}</span></div>
        <div class="flex justify-between gap-2"><span class="text-zinc-400">Tên người yêu cầu:</span><span class="font-semibold text-white text-right">${esc(rec.requesterName)}</span></div>
        <div class="flex justify-between gap-2"><span class="text-zinc-400">Ngày giờ book quay:</span><span class="font-semibold text-cyan-300 text-right">${esc(rec.bookingDateTime)}</span></div>
      </div>
      <div class="p-3.5 rounded-2xl bg-white/[0.04] border border-white/10">
        <div class="text-[11px] uppercase text-pink-300 font-semibold mb-1">Hạng mục đăng ký</div>
        <p class="text-white">${esc(rec.categorySummary)}</p>
      </div>
      <div class="p-3.5 rounded-2xl bg-white/[0.04] border border-white/10">
        <div class="text-[11px] uppercase text-zinc-400 font-semibold mb-1">Cần chuẩn bị</div>
        <p class="text-zinc-200 whitespace-pre-line">${esc(rec.preparation)}</p>
      </div>
      <div class="p-3.5 rounded-2xl bg-white/[0.04] border border-white/10">
        <div class="text-[11px] uppercase text-zinc-400 font-semibold mb-1">Những clip cần dựng</div>
        <p class="text-zinc-200 whitespace-pre-line">${esc(rec.editRequirements)}</p>
      </div>
    `;
    $("orderDetailBody").innerHTML = html;
    $("orderDetailModal").classList.remove("hidden");
  }

  function handleHashRoute() {
    const h = (window.location.hash || "").toLowerCase();
    if (h === "#dang-ky" || h === "#register" || h === "#booking") {
      navigate("register", false);
    } else if (h === "#quan-tri" || h === "#admin") {
      navigate("admin", false);
    } else if (h === "#my-don" || h === "#my-submission") {
      navigate("home", false);
      setTimeout(() => {
        renderUserMySubmissions();
        renderUserSubmissionsHeader();
        document.getElementById("userSubmissionsSection")?.scrollIntoView({ behavior: "smooth" });
      }, 120);
    } else {
      navigate("home", false);
    }
  }

  global.App = App;

  document.addEventListener("DOMContentLoaded", init);
})(window);
```[cite: 12]

Lưu ý nhỏ trước khi commit:
* Mình đã sửa `openUserRecordView` ưu tiên đọc từ `BookingStorage.getLocalRecords()` (fallback sang `state.adminRecords`) để user thường bấm **Xem chi tiết** không bị rỗng, và sửa tên hàm gọi trong `#my-don` thành `renderUserMySubmissions()` cho khớp[cite: 12].
* Nếu phía trên file `js/app.js` của bạn đã có sẵn `function handleHashRoute()`, nhớ xóa bản cũ để tránh báo trùng khai báo[cite: 12].
