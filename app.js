/* ============================================================
   POSTER STUDIO APP — THPT CHÍ LINH 60 NĂM (1965–2025)
   ============================================================ */
(function () {
  const DB_NAME = 'thpt_chi_linh_poster_db';
  const DB_STORE = 'drafts';
  const DB_KEY = 'current_v1';

  const RATIO_DIMS = {
    '4:5': { w: 1200, h: 1500, cls: 'ratio-4-5', label: '4x5' },
    '1:1': { w: 1200, h: 1200, cls: 'ratio-1-1', label: '1x1' },
    a3: { w: 1200, h: 1697, cls: 'ratio-a3', label: 'A3' },
  };

  function makeId() {
    return 't_' + Math.random().toString(36).slice(2, 9);
  }

  function createDefaultTeachers() {
    const list = [
      {
        id: makeId(),
        name: 'Cô / Thầy Chủ Nhiệm',
        subject: 'Giáo viên Chủ nhiệm',
        isGvcn: true,
        photo: null,
        zoom: 1,
        panX: 0,
        panY: 0,
      },
    ];
    for (let i = 1; i <= 15; i++) {
      list.push({
        id: makeId(),
        name: `Thầy / Cô Bộ Môn ${i}`,
        subject: 'Bộ môn ...',
        isGvcn: false,
        photo: null,
        zoom: 1,
        panX: 0,
        panY: 0,
      });
    }
    return list;
  }

  function createDefaultState() {
    const teachers = createDefaultTeachers();
    return {
      ratio: '4:5',
      theme: 'heritage',
      frameStyle: 'arch',
      columns: 5,
      featureGvcn: true,
      showHonorWings: true,
      showBronzeDrum: true,
      bronzeDrumOpacity: 0.12,
      bronzeDrumCustom: null,
      showLabels: true,
      showOrnaments: true,
      topTitle: 'KỶ NIỆM 60 NĂM THÀNH LẬP TRƯỜNG THPT CHÍ LINH',
      yearRange: '1965 – 2025',
      ribbonTitle: 'NHỮNG THẦY CÔ ĐÃ GIẢNG DẠY LỚP DK59',
      subtitle: 'Tri ân sâu sắc • Tôn vinh người đưa đò thầm lặng',
      honorQuote: '“Một chữ cũng là thầy, nửa chữ cũng là thầy”',
      classInfoTitle: 'TẬP THỂ LỚP DK59',
      classInfoSub: 'Kính dâng lời tri ân sâu sắc',
      footerMain: 'TRƯỜNG THPT CHÍ LINH • 60 NĂM XÂY DỰNG VÀ PHÁT TRIỂN',
      footerSub: 'LỚP DK59 – KÍNH TẶNG THẦY CÔ',
      schoolLogo: null,
      schoolLogoMedallion: true,
      schoolLogoScale: 1,
      badge60Custom: null,
      schoolBgPhoto: null,
      schoolBgOpacity: 0.11,
      teachers,
      selectedId: teachers[0].id,
    };
  }

  let state = createDefaultState();
  let stageZoomMode = 'fit'; // 'fit' or manual number
  let manualZoom = 0.55;
  let saveTimer = null;
  let dragSrcId = null;

  // ==================== INDEXEDDB STORAGE ====================
  function openDb() {
    return new Promise((resolve, reject) => {
      if (!window.indexedDB) return reject(new Error('IndexedDB not supported'));
      const req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(DB_STORE)) {
          db.createObjectStore(DB_STORE);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }

  async function saveDraft() {
    const statusEl = document.getElementById('saveStatus');
    try {
      const db = await openDb();
      await new Promise((resolve, reject) => {
        const tx = db.transaction(DB_STORE, 'readwrite');
        tx.objectStore(DB_STORE).put(state, DB_KEY);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
      const now = new Date();
      const hh = String(now.getHours()).padStart(2, '0');
      const mm = String(now.getMinutes()).padStart(2, '0');
      statusEl.textContent = `Đã tự động lưu nháp lúc ${hh}:${mm}`;
    } catch (e) {
      statusEl.textContent = 'Đang làm việc (chưa bật lưu trình duyệt)';
    }
  }

  async function loadDraft() {
    try {
      const db = await openDb();
      const saved = await new Promise((resolve, reject) => {
        const tx = db.transaction(DB_STORE, 'readonly');
        const req = tx.objectStore(DB_STORE).get(DB_KEY);
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
      });
      if (saved && Array.isArray(saved.teachers) && saved.teachers.length > 0) {
        state = Object.assign(createDefaultState(), saved);
        if (!state.teachers.some((t) => t.id === state.selectedId)) {
          state.selectedId = state.teachers[0].id;
        }
      }
    } catch (e) {
      // Fallback to default state silently
    }
  }

  function scheduleSave() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(saveDraft, 400);
  }

  // ==================== UTILITIES ====================
  let toastTimer = null;
  function showToast(msg) {
    const el = document.getElementById('toast');
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 2600);
  }

  function readFileAsDataUrl(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = () => reject(reader.error);
      reader.readAsDataURL(file);
    });
  }

  function getSelectedTeacher() {
    return state.teachers.find((t) => t.id === state.selectedId) || state.teachers[0];
  }

  // ==================== STAGE ZOOM & FIT ====================
  function updateStageScale() {
    const viewport = document.getElementById('stageViewport');
    const wrapper = document.getElementById('posterScaleWrapper');
    const dims = RATIO_DIMS[state.ratio];
    const availW = Math.max(240, viewport.clientWidth - 40);
    const availH = Math.max(240, viewport.clientHeight - 40);

    let scale;
    if (stageZoomMode === 'fit') {
      scale = Math.min(availW / dims.w, availH / dims.h, 1);
      manualZoom = scale;
      document.getElementById('stageZoomLabel').textContent = `Vừa (${Math.round(scale * 100)}%)`;
    } else {
      scale = manualZoom;
      document.getElementById('stageZoomLabel').textContent = `${Math.round(scale * 100)}%`;
    }

    wrapper.style.width = `${dims.w * scale}px`;
    wrapper.style.height = `${dims.h * scale}px`;
    const artboard = document.getElementById('posterArtboard');
    artboard.style.transformOrigin = 'top left';
    artboard.style.transform = `scale(${scale})`;
  }

  function autoFitPortraitsArea() {
    const area = document.getElementById('posterPortraitsArea');
    area.style.transform = '';
    const availH = area.clientHeight;
    if (availH <= 0) return;
    const gvcnRow = document.getElementById('posterGvcnRow');
    const grid = document.getElementById('posterTeachersGrid');
    const gap = parseFloat(getComputedStyle(area).rowGap || getComputedStyle(area).gap || '14') || 14;
    const gvcnH = gvcnRow.classList.contains('hidden') ? 0 : gvcnRow.offsetHeight;
    const neededH = gvcnH + (gvcnH > 0 ? gap : 0) + grid.offsetHeight;
    if (neededH > availH - 8) {
      const shrink = Math.max(0.55, (availH - 12) / neededH);
      area.style.transformOrigin = 'center center';
      area.style.transform = `scale(${shrink})`;
    }
  }

  // ==================== RENDER POSTER ====================
  function renderPoster() {
    const artboard = document.getElementById('posterArtboard');
    const dims = RATIO_DIMS[state.ratio];

    artboard.className = [
      'poster-artboard',
      `theme-${state.theme}`,
      dims.cls,
      `frame-${state.frameStyle}`,
      state.showLabels ? '' : 'hide-labels',
      state.showOrnaments ? '' : 'no-ornaments',
      state.showBronzeDrum ? 'has-bronze-drum' : '',
    ]
      .filter(Boolean)
      .join(' ');

    // Large sweeping Dong Son Bronze Drum image (warm antique gold)
    const drumEl = document.getElementById('posterBronzeDrum');
    const drumImgEl = document.getElementById('posterBronzeDrumImg');
    if (state.showBronzeDrum) {
      drumEl.classList.remove('hidden');
      drumEl.style.opacity = String(state.bronzeDrumOpacity ?? 0.12);
      if (drumImgEl) {
        drumImgEl.src = state.bronzeDrumCustom || 'assets/trong-dong-gold.png';
      }
    } else {
      drumEl.classList.add('hidden');
    }

    // Update SVG ornament viewBox to match height
    const ornamentsSvg = document.getElementById('posterOrnaments');
    ornamentsSvg.setAttribute('viewBox', `0 0 ${dims.w} ${dims.h}`);
    const groups = ornamentsSvg.querySelectorAll('g');
    if (groups[2]) groups[2].setAttribute('transform', `translate(0,${dims.h}) scale(1,-1)`);
    if (groups[3]) groups[3].setAttribute('transform', `translate(${dims.w},${dims.h}) scale(-1,-1)`);

    // Text content
    document.getElementById('posterTopTitle').textContent = state.topTitle;
    document.getElementById('posterYearRange').textContent = state.yearRange;
    document.getElementById('posterRibbonTitle').textContent = state.ribbonTitle;
    document.getElementById('posterSubtitle').textContent = state.subtitle;
    document.getElementById('posterHonorQuote').textContent = state.honorQuote;
    document.getElementById('posterClassInfoTitle').textContent = state.classInfoTitle;
    document.getElementById('posterClassInfoSub').textContent = state.classInfoSub;
    document.getElementById('posterFooterMain').textContent = state.footerMain;
    document.getElementById('posterFooterSub').textContent = state.footerSub;

    // Optional faded real school photo background
    const schoolBgEl = document.getElementById('posterSchoolBg');
    if (state.schoolBgPhoto) {
      schoolBgEl.style.backgroundImage = `url("${state.schoolBgPhoto}")`;
      schoolBgEl.style.opacity = String(state.schoolBgOpacity);
    } else {
      schoolBgEl.style.backgroundImage = 'none';
      schoolBgEl.style.opacity = '0';
    }

    // School logo
    const logoBtn = document.getElementById('posterSchoolLogoBtn');
    const logoInner = document.getElementById('posterSchoolLogoInner');
    logoBtn.classList.toggle('medallion', state.schoolLogoMedallion);
    if (state.schoolLogo) {
      logoInner.innerHTML = `<img class="poster-logo-img" src="${state.schoolLogo}" alt="Logo trường THPT Chí Linh" style="transform: scale(${state.schoolLogoScale});" />`;
    } else {
      logoInner.innerHTML = `<span class="logo-ph-top">LOGO</span><span class="logo-ph-sub">THPT CHÍ LINH</span>`;
    }

    // 60th Anniversary Badge
    const badge60Inner = document.getElementById('posterBadge60Inner');
    if (state.badge60Custom) {
      badge60Inner.innerHTML = `<img class="poster-logo-img" src="${state.badge60Custom}" alt="Huy hiệu 60 năm" />`;
    } else {
      badge60Inner.innerHTML = `
        <svg viewBox="0 0 140 140" class="badge60-svg" aria-label="Huy hiệu 60 năm 1965 - 2025">
          <defs>
            <linearGradient id="goldGrad60" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stop-color="#f6df9d"/>
              <stop offset="45%" stop-color="#d4a348"/>
              <stop offset="100%" stop-color="#9e6d1d"/>
            </linearGradient>
            <linearGradient id="crimsonGrad60" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stop-color="#a81d25"/>
              <stop offset="100%" stop-color="#6e0e14"/>
            </linearGradient>
          </defs>
          <circle cx="70" cy="70" r="64" fill="url(#crimsonGrad60)" stroke="url(#goldGrad60)" stroke-width="3.5"/>
          <circle cx="70" cy="70" r="57" fill="none" stroke="url(#goldGrad60)" stroke-width="1" stroke-dasharray="3 3" opacity="0.85"/>
          <text x="70" y="76" text-anchor="middle" font-family="'Playfair Display', Georgia, serif" font-weight="800" font-size="54" fill="url(#goldGrad60)" letter-spacing="-2">60</text>
          <text x="70" y="99" text-anchor="middle" font-family="'Be Vietnam Pro', sans-serif" font-weight="700" font-size="13.5" fill="#fdf6e7" letter-spacing="3">NĂM</text>
          <text x="70" y="115" text-anchor="middle" font-family="'Be Vietnam Pro', sans-serif" font-weight="600" font-size="9.5" fill="#f3d88e" letter-spacing="1.2">1965 – 2025</text>
        </svg>`;
    }

    // Portraits
    const gvcnRow = document.getElementById('posterGvcnRow');
    const gvcnSlot = document.getElementById('gvcnCardSlot');
    const grid = document.getElementById('posterTeachersGrid');
    grid.className = `poster-teachers-grid cols-${state.columns}`;
    gvcnSlot.innerHTML = '';
    grid.innerHTML = '';

    const gvcnTeacher = state.featureGvcn ? state.teachers.find((t) => t.isGvcn) || state.teachers[0] : null;
    const gridTeachers = gvcnTeacher ? state.teachers.filter((t) => t.id !== gvcnTeacher.id) : state.teachers;

    if (gvcnTeacher) {
      gvcnRow.classList.remove('hidden');
      gvcnRow.classList.toggle('no-wings', !state.showHonorWings);
      gvcnSlot.appendChild(buildPortraitCard(gvcnTeacher, true));
    } else {
      gvcnRow.classList.add('hidden');
    }

    gridTeachers.forEach((teacher) => {
      grid.appendChild(buildPortraitCard(teacher, false));
    });

    autoFitPortraitsArea();
    updateStageScale();
    updateExportSummary();
  }

  function buildPortraitCard(teacher, isFeaturedGvcn) {
    const card = document.createElement('div');
    card.className = 'portrait-card' + (isFeaturedGvcn ? ' is-gvcn' : '') + (teacher.id === state.selectedId ? ' is-selected' : '');
    card.dataset.teacherId = teacher.id;

    const outer = document.createElement('div');
    outer.className = 'portrait-frame-outer';

    if (isFeaturedGvcn) {
      const pill = document.createElement('div');
      pill.className = 'gvcn-pill';
      pill.textContent = 'GIÁO VIÊN CHỦ NHIỆM';
      outer.appendChild(pill);
    }

    const inner = document.createElement('div');
    inner.className = 'portrait-frame-inner';

    if (teacher.photo) {
      const img = document.createElement('img');
      img.className = 'portrait-img';
      img.src = teacher.photo;
      img.alt = teacher.name || 'Ảnh thầy cô';
      img.style.transform = `translate(${teacher.panX}%, ${teacher.panY}%) scale(${teacher.zoom})`;
      inner.appendChild(img);
    } else {
      inner.innerHTML = `
        <div class="portrait-placeholder">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">
            <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/>
            <circle cx="12" cy="7" r="4"/>
          </svg>
          <span>Nhấn tải ảnh</span>
        </div>`;
    }

    outer.appendChild(inner);
    card.appendChild(outer);

    const label = document.createElement('div');
    label.className = 'portrait-label';
    const nameEl = document.createElement('div');
    nameEl.className = 'portrait-name';
    nameEl.textContent = teacher.name;
    const subEl = document.createElement('div');
    subEl.className = 'portrait-subject';
    subEl.textContent = teacher.subject;
    label.appendChild(nameEl);
    label.appendChild(subEl);
    card.appendChild(label);

    // Direct click & drag-to-pan on poster
    let pointerDown = false;
    let dragged = false;
    let startX = 0;
    let startY = 0;
    let origPanX = 0;
    let origPanY = 0;

    inner.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      selectTeacher(teacher.id);
      if (!teacher.photo) return;
      pointerDown = true;
      dragged = false;
      startX = e.clientX;
      startY = e.clientY;
      origPanX = teacher.panX;
      origPanY = teacher.panY;
      inner.setPointerCapture(e.pointerId);
    });

    inner.addEventListener('pointermove', (e) => {
      if (!pointerDown || !teacher.photo) return;
      const dx = e.clientX - startX;
      const dy = e.clientY - startY;
      if (Math.abs(dx) > 3 || Math.abs(dy) > 3) dragged = true;
      const rect = inner.getBoundingClientRect();
      const nextX = Math.max(-50, Math.min(50, origPanX + (dx / rect.width) * 100));
      const nextY = Math.max(-50, Math.min(50, origPanY + (dy / rect.height) * 100));
      teacher.panX = Math.round(nextX * 2) / 2;
      teacher.panY = Math.round(nextY * 2) / 2;
      const img = inner.querySelector('.portrait-img');
      if (img) {
        img.style.transform = `translate(${teacher.panX}%, ${teacher.panY}%) scale(${teacher.zoom})`;
      }
      syncSelectedFramingSliders(teacher);
    });

    inner.addEventListener('pointerup', (e) => {
      if (pointerDown) {
        pointerDown = false;
        if (dragged) scheduleSave();
      }
    });

    // Click without photo opens single photo uploader immediately
    card.addEventListener('click', () => {
      selectTeacher(teacher.id);
      if (!teacher.photo && !dragged) {
        document.getElementById('singlePhotoInput').click();
      }
    });

    // Double-click with photo replaces photo
    card.addEventListener('dblclick', () => {
      selectTeacher(teacher.id);
      document.getElementById('singlePhotoInput').click();
    });

    return card;
  }

  // ==================== RENDER SIDEBAR ====================
  function renderSidebar() {
    // Sync topbar ratio buttons
    document.querySelectorAll('.ratio-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.ratio === state.ratio);
    });

    // Sync content inputs
    document.getElementById('inputTopTitle').value = state.topTitle;
    document.getElementById('inputYearRange').value = state.yearRange;
    document.getElementById('inputRibbonTitle').value = state.ribbonTitle;
    document.getElementById('inputSubtitle').value = state.subtitle;
    document.getElementById('inputHonorQuote').value = state.honorQuote;
    document.getElementById('inputClassInfoTitle').value = state.classInfoTitle;
    document.getElementById('inputClassInfoSub').value = state.classInfoSub;
    document.getElementById('inputFooterMain').value = state.footerMain;
    document.getElementById('inputFooterSub').value = state.footerSub;
    document.getElementById('sliderSchoolBgOpacity').value = state.schoolBgOpacity;
    document.getElementById('valSchoolBgOpacity').textContent = `${Math.round(state.schoolBgOpacity * 100)}%`;

    // Sync school logo preview
    const logoPreview = document.getElementById('schoolLogoPreview');
    if (state.schoolLogo) {
      logoPreview.innerHTML = `<img src="${state.schoolLogo}" alt="Logo trường" />`;
    } else {
      logoPreview.innerHTML = `<span>Chưa tải logo</span>`;
    }
    document.getElementById('chkSchoolLogoMedallion').checked = state.schoolLogoMedallion;
    document.getElementById('sliderLogoScale').value = state.schoolLogoScale;
    document.getElementById('valLogoScale').textContent = `${Math.round(state.schoolLogoScale * 100)}%`;

    // Sync style controls
    document.querySelectorAll('.theme-card').forEach((c) => {
      c.classList.toggle('active', c.dataset.theme === state.theme);
    });
    document.getElementById('chkFeatureGvcn').checked = state.featureGvcn;
    document.getElementById('chkShowHonorWings').checked = state.showHonorWings;
    document.getElementById('chkShowBronzeDrum').checked = state.showBronzeDrum;
    document.getElementById('sliderBronzeDrumOpacity').value = state.bronzeDrumOpacity;
    document.getElementById('valBronzeDrumOpacity').textContent = `${Math.round(state.bronzeDrumOpacity * 100)}%`;
    document.getElementById('chkShowLabels').checked = state.showLabels;
    document.getElementById('chkShowOrnaments').checked = state.showOrnaments;
    document.querySelectorAll('[data-frame]').forEach((b) => {
      b.classList.toggle('active', b.dataset.frame === state.frameStyle);
    });
    document.querySelectorAll('[data-cols]').forEach((b) => {
      b.classList.toggle('active', Number(b.dataset.cols) === state.columns);
    });

    renderSelectedTeacherEditor();
    renderTeacherList();
  }

  function syncSelectedFramingSliders(teacher) {
    document.getElementById('sliderZoom').value = teacher.zoom;
    document.getElementById('valZoom').textContent = `${teacher.zoom.toFixed(2)}×`;
    document.getElementById('sliderPanX').value = teacher.panX;
    document.getElementById('valPanX').textContent = `${teacher.panX}%`;
    document.getElementById('sliderPanY').value = teacher.panY;
    document.getElementById('valPanY').textContent = `${teacher.panY}%`;
  }

  function renderSelectedTeacherEditor() {
    const teacher = getSelectedTeacher();
    if (!teacher) return;

    const idx = state.teachers.findIndex((t) => t.id === teacher.id);
    document.getElementById('teacherCountLabel').textContent = state.teachers.length;
    document.getElementById('selectedSlotBadge').textContent = teacher.isGvcn ? '★ GVCN nổi bật' : `Thẻ #${idx + 1}`;

    const btnGvcn = document.getElementById('btnSetGvcn');
    btnGvcn.classList.toggle('active-star', Boolean(teacher.isGvcn));

    const thumb = document.getElementById('selectedPhotoPreview');
    if (teacher.photo) {
      thumb.innerHTML = `<img src="${teacher.photo}" alt="${teacher.name}" />`;
    } else {
      thumb.innerHTML = `<span>Chưa có ảnh</span>`;
    }

    document.getElementById('inputTeacherName').value = teacher.name;
    document.getElementById('inputTeacherSubject').value = teacher.subject;
    syncSelectedFramingSliders(teacher);
  }

  function renderTeacherList() {
    const ul = document.getElementById('teacherList');
    ul.innerHTML = '';

    state.teachers.forEach((teacher, idx) => {
      const li = document.createElement('li');
      li.className = 'teacher-item' + (teacher.id === state.selectedId ? ' selected' : '');
      li.draggable = true;
      li.dataset.teacherId = teacher.id;

      li.innerHTML = `
        <span class="drag-handle" title="Kéo để đổi vị trí">⋮⋮</span>
        <div class="teacher-item-thumb">
          ${teacher.photo ? `<img src="${teacher.photo}" alt="" />` : `#${idx + 1}`}
        </div>
        <div class="teacher-item-meta">
          <div class="teacher-item-name">${escapeHtml(teacher.name || '(Chưa đặt tên)')}</div>
          <div class="teacher-item-sub">${escapeHtml(teacher.subject || (teacher.photo ? 'Đã có ảnh' : 'Chưa tải ảnh'))}</div>
        </div>
        ${teacher.isGvcn ? '<span class="teacher-item-tag">GVCN</span>' : ''}
      `;

      li.addEventListener('click', () => selectTeacher(teacher.id));

      li.addEventListener('dragstart', (e) => {
        dragSrcId = teacher.id;
        li.classList.add('dragging');
        e.dataTransfer.effectAllowed = 'move';
      });
      li.addEventListener('dragend', () => {
        li.classList.remove('dragging');
        ul.querySelectorAll('.drag-over').forEach((el) => el.classList.remove('drag-over'));
      });
      li.addEventListener('dragover', (e) => {
        e.preventDefault();
        if (teacher.id !== dragSrcId) li.classList.add('drag-over');
      });
      li.addEventListener('dragleave', () => li.classList.remove('drag-over'));
      li.addEventListener('drop', (e) => {
        e.preventDefault();
        li.classList.remove('drag-over');
        if (!dragSrcId || dragSrcId === teacher.id) return;
        const fromIdx = state.teachers.findIndex((t) => t.id === dragSrcId);
        const toIdx = state.teachers.findIndex((t) => t.id === teacher.id);
        if (fromIdx < 0 || toIdx < 0) return;
        const [moved] = state.teachers.splice(fromIdx, 1);
        state.teachers.splice(toIdx, 0, moved);
        renderAll();
        scheduleSave();
      });

      ul.appendChild(li);
    });
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function selectTeacher(id) {
    state.selectedId = id;
    renderSelectedTeacherEditor();
    document.querySelectorAll('.teacher-item').forEach((el) => {
      el.classList.toggle('selected', el.dataset.teacherId === id);
    });
    document.querySelectorAll('.portrait-card').forEach((el) => {
      el.classList.toggle('is-selected', el.dataset.teacherId === id);
    });
  }

  function updateExportSummary() {
    const scale = Number(document.querySelector('input[name="exportScale"]:checked')?.value || 2);
    const dims = RATIO_DIMS[state.ratio];
    document.getElementById('exportSummary').innerHTML = `Kích thước dự kiến: <strong>${dims.w * scale} × ${dims.h * scale} px</strong> (PNG siêu nét)`;
  }

  function renderAll() {
    renderSidebar();
    renderPoster();
  }

  // ==================== EXPORT HANDLER ====================
  async function handleExport(scaleOverride) {
    const scale = scaleOverride || Number(document.querySelector('input[name="exportScale"]:checked')?.value || 2);
    const feedback = document.getElementById('exportFeedback');
    const btnMain = document.getElementById('btnExportMain');
    const btnQuick = document.getElementById('btnQuickExport');

    btnMain.disabled = true;
    btnQuick.disabled = true;
    feedback.textContent = 'Đang kết xuất ảnh độ phân giải cao...';
    showToast('Đang xuất file Poster PNG...');

    try {
      const { blob, width, height } = await window.PosterExporter.exportPosterToPng(state, scale);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      const dims = RATIO_DIMS[state.ratio];
      a.href = url;
      a.download = `Poster-60-Nam-THPT-Chi-Linh-DK59-${dims.label}-${width}x${height}.png`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 4000);
      feedback.textContent = `Đã tải xuống thành công (${width} × ${height} px).`;
      showToast(`Đã xuất ảnh PNG ${width}×${height}px!`);
    } catch (err) {
      console.error(err);
      feedback.textContent = 'Có lỗi khi xuất ảnh. Vui lòng thử lại.';
      showToast('Xuất ảnh thất bại, vui lòng thử lại.');
    } finally {
      btnMain.disabled = false;
      btnQuick.disabled = false;
    }
  }

  // ==================== EVENT BINDINGS ====================
  function bindEvents() {
    // Tabs
    document.querySelectorAll('.tab-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.tab-btn').forEach((b) => {
          b.classList.remove('active');
          b.setAttribute('aria-selected', 'false');
        });
        document.querySelectorAll('.tab-panel').forEach((p) => p.classList.remove('active'));
        btn.classList.add('active');
        btn.setAttribute('aria-selected', 'true');
        document.getElementById(`tab-${btn.dataset.tab}`).classList.add('active');
      });
    });

    // Ratio switcher
    document.querySelectorAll('.ratio-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.ratio = btn.dataset.ratio;
        stageZoomMode = 'fit';
        renderAll();
        scheduleSave();
      });
    });

    // Batch photo upload
    const batchInput = document.getElementById('batchFileInput');
    document.getElementById('btnBatchUpload').addEventListener('click', () => batchInput.click());
    batchInput.addEventListener('change', async (e) => {
      const files = Array.from(e.target.files || []);
      if (!files.length) return;
      let filled = 0;
      for (const file of files) {
        const dataUrl = await readFileAsDataUrl(file);
        const cleanName = file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim();
        let target = state.teachers.find((t) => !t.photo);
        if (!target) {
          target = {
            id: makeId(),
            name: cleanName || `Thầy / Cô ${state.teachers.length + 1}`,
            subject: '',
            isGvcn: false,
            photo: null,
            zoom: 1,
            panX: 0,
            panY: 0,
          };
          state.teachers.push(target);
        }
        target.photo = dataUrl;
        target.zoom = 1;
        target.panX = 0;
        target.panY = 0;
        filled++;
      }
      batchInput.value = '';
      renderAll();
      scheduleSave();
      showToast(`Đã tải lên ${filled} ảnh thầy cô thành công!`);
    });

    // Single teacher photo upload
    const singleInput = document.getElementById('singlePhotoInput');
    document.getElementById('btnUploadSinglePhoto').addEventListener('click', () => singleInput.click());
    singleInput.addEventListener('change', async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const teacher = getSelectedTeacher();
      if (!teacher) return;
      teacher.photo = await readFileAsDataUrl(file);
      teacher.zoom = 1;
      teacher.panX = 0;
      teacher.panY = 0;
      singleInput.value = '';
      renderAll();
      scheduleSave();
      showToast('Đã cập nhật ảnh gốc (không biến dạng khuôn mặt)');
    });

    document.getElementById('btnClearSinglePhoto').addEventListener('click', () => {
      const teacher = getSelectedTeacher();
      if (!teacher) return;
      teacher.photo = null;
      teacher.zoom = 1;
      teacher.panX = 0;
      teacher.panY = 0;
      renderAll();
      scheduleSave();
    });

    // Teacher name & subject inputs
    document.getElementById('inputTeacherName').addEventListener('input', (e) => {
      const teacher = getSelectedTeacher();
      if (!teacher) return;
      teacher.name = e.target.value;
      renderPoster();
      renderTeacherList();
      scheduleSave();
    });

    document.getElementById('inputTeacherSubject').addEventListener('input', (e) => {
      const teacher = getSelectedTeacher();
      if (!teacher) return;
      teacher.subject = e.target.value;
      renderPoster();
      renderTeacherList();
      scheduleSave();
    });

    // Framing sliders
    const updateFramingLive = () => {
      const teacher = getSelectedTeacher();
      if (!teacher) return;
      teacher.zoom = Number(document.getElementById('sliderZoom').value);
      teacher.panX = Number(document.getElementById('sliderPanX').value);
      teacher.panY = Number(document.getElementById('sliderPanY').value);
      syncSelectedFramingSliders(teacher);
      const card = document.querySelector(`.portrait-card[data-teacher-id="${teacher.id}"] .portrait-img`);
      if (card) {
        card.style.transform = `translate(${teacher.panX}%, ${teacher.panY}%) scale(${teacher.zoom})`;
      }
      scheduleSave();
    };
    document.getElementById('sliderZoom').addEventListener('input', updateFramingLive);
    document.getElementById('sliderPanX').addEventListener('input', updateFramingLive);
    document.getElementById('sliderPanY').addEventListener('input', updateFramingLive);

    document.getElementById('btnResetFraming').addEventListener('click', () => {
      const teacher = getSelectedTeacher();
      if (!teacher) return;
      teacher.zoom = 1;
      teacher.panX = 0;
      teacher.panY = 0;
      renderPoster();
      syncSelectedFramingSliders(teacher);
      scheduleSave();
    });

    // Add / Remove / Set GVCN
    document.getElementById('btnAddTeacher').addEventListener('click', () => {
      const newTeacher = {
        id: makeId(),
        name: `Thầy / Cô ${state.teachers.length + 1}`,
        subject: 'Bộ môn ...',
        isGvcn: false,
        photo: null,
        zoom: 1,
        panX: 0,
        panY: 0,
      };
      state.teachers.push(newTeacher);
      state.selectedId = newTeacher.id;
      renderAll();
      scheduleSave();
      showToast('Đã thêm 1 khung ảnh thầy/cô mới');
    });

    document.getElementById('btnSetGvcn').addEventListener('click', () => {
      const teacher = getSelectedTeacher();
      if (!teacher) return;
      state.teachers.forEach((t) => {
        t.isGvcn = t.id === teacher.id;
      });
      state.featureGvcn = true;
      renderAll();
      scheduleSave();
      showToast(`Đã đặt "${teacher.name}" làm GVCN nổi bật`);
    });

    document.getElementById('btnRemoveTeacher').addEventListener('click', () => {
      if (state.teachers.length <= 1) {
        showToast('Cần giữ lại ít nhất 1 khung ảnh thầy cô');
        return;
      }
      const idx = state.teachers.findIndex((t) => t.id === state.selectedId);
      if (idx < 0) return;
      state.teachers.splice(idx, 1);
      state.selectedId = state.teachers[Math.max(0, idx - 1)].id;
      renderAll();
      scheduleSave();
    });

    // School Logo & 60th Emblem
    const schoolLogoInput = document.getElementById('schoolLogoInput');
    document.getElementById('btnUploadSchoolLogo').addEventListener('click', () => schoolLogoInput.click());
    document.getElementById('posterSchoolLogoBtn').addEventListener('click', () => schoolLogoInput.click());
    schoolLogoInput.addEventListener('change', async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      state.schoolLogo = await readFileAsDataUrl(file);
      schoolLogoInput.value = '';
      renderAll();
      scheduleSave();
      showToast('Đã tải lên logo chính thức của trường!');
    });

    document.getElementById('btnClearSchoolLogo').addEventListener('click', () => {
      state.schoolLogo = null;
      renderAll();
      scheduleSave();
    });

    document.getElementById('chkSchoolLogoMedallion').addEventListener('change', (e) => {
      state.schoolLogoMedallion = e.target.checked;
      renderPoster();
      scheduleSave();
    });

    document.getElementById('sliderLogoScale').addEventListener('input', (e) => {
      state.schoolLogoScale = Number(e.target.value);
      document.getElementById('valLogoScale').textContent = `${Math.round(state.schoolLogoScale * 100)}%`;
      renderPoster();
      scheduleSave();
    });

    const badge60Input = document.getElementById('badge60Input');
    document.getElementById('btnUploadBadge60').addEventListener('click', () => badge60Input.click());
    document.getElementById('posterBadge60Btn').addEventListener('click', () => badge60Input.click());
    badge60Input.addEventListener('change', async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      state.badge60Custom = await readFileAsDataUrl(file);
      badge60Input.value = '';
      renderPoster();
      scheduleSave();
      showToast('Đã thay huy hiệu 60 năm bằng ảnh riêng');
    });

    document.getElementById('btnResetBadge60').addEventListener('click', () => {
      state.badge60Custom = null;
      renderPoster();
      scheduleSave();
      showToast('Đã khôi phục huy hiệu vector 60 năm chuẩn');
    });

    // Editable poster copy
    const bindText = (inputId, key) => {
      document.getElementById(inputId).addEventListener('input', (e) => {
        state[key] = e.target.value;
        renderPoster();
        scheduleSave();
      });
    };
    bindText('inputTopTitle', 'topTitle');
    bindText('inputYearRange', 'yearRange');
    bindText('inputRibbonTitle', 'ribbonTitle');
    bindText('inputSubtitle', 'subtitle');
    bindText('inputHonorQuote', 'honorQuote');
    bindText('inputClassInfoTitle', 'classInfoTitle');
    bindText('inputClassInfoSub', 'classInfoSub');
    bindText('inputFooterMain', 'footerMain');
    bindText('inputFooterSub', 'footerSub');

    // Optional school background photo
    const schoolBgInput = document.getElementById('schoolBgInput');
    document.getElementById('btnUploadSchoolBg').addEventListener('click', () => schoolBgInput.click());
    schoolBgInput.addEventListener('change', async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      state.schoolBgPhoto = await readFileAsDataUrl(file);
      schoolBgInput.value = '';
      renderPoster();
      scheduleSave();
      showToast('Đã thêm ảnh nền mờ của trường!');
    });
    document.getElementById('btnClearSchoolBg').addEventListener('click', () => {
      state.schoolBgPhoto = null;
      renderPoster();
      scheduleSave();
      showToast('Đã gỡ ảnh nền trường');
    });
    document.getElementById('sliderSchoolBgOpacity').addEventListener('input', (e) => {
      state.schoolBgOpacity = Number(e.target.value);
      document.getElementById('valSchoolBgOpacity').textContent = `${Math.round(state.schoolBgOpacity * 100)}%`;
      renderPoster();
      scheduleSave();
    });

    // Theme & layout controls
    document.querySelectorAll('.theme-card').forEach((card) => {
      card.addEventListener('click', () => {
        state.theme = card.dataset.theme;
        renderAll();
        scheduleSave();
      });
    });

    document.getElementById('chkFeatureGvcn').addEventListener('change', (e) => {
      state.featureGvcn = e.target.checked;
      renderPoster();
      scheduleSave();
    });

    document.getElementById('chkShowHonorWings').addEventListener('change', (e) => {
      state.showHonorWings = e.target.checked;
      renderPoster();
      scheduleSave();
    });

    document.getElementById('chkShowBronzeDrum').addEventListener('change', (e) => {
      state.showBronzeDrum = e.target.checked;
      renderPoster();
      scheduleSave();
    });

    document.getElementById('sliderBronzeDrumOpacity').addEventListener('input', (e) => {
      state.bronzeDrumOpacity = Number(e.target.value);
      document.getElementById('valBronzeDrumOpacity').textContent = `${Math.round(state.bronzeDrumOpacity * 100)}%`;
      const drumEl = document.getElementById('posterBronzeDrum');
      if (drumEl) drumEl.style.opacity = String(state.bronzeDrumOpacity);
      scheduleSave();
    });

    const customDrumInput = document.getElementById('customDrumInput');
    document.getElementById('btnUploadCustomDrum').addEventListener('click', () => customDrumInput.click());
    customDrumInput.addEventListener('change', async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      state.bronzeDrumCustom = await readFileAsDataUrl(file);
      state.showBronzeDrum = true;
      customDrumInput.value = '';
      renderAll();
      scheduleSave();
      showToast('Đã tải ảnh trống đồng riêng!');
    });
    document.getElementById('btnResetCustomDrum').addEventListener('click', () => {
      state.bronzeDrumCustom = null;
      state.showBronzeDrum = true;
      renderAll();
      scheduleSave();
      showToast('Đã khôi phục ảnh Trống Đồng Ngọc Lũ chuẩn');
    });

    // Export / Import JSON draft backup
    document.getElementById('btnExportDraft').addEventListener('click', () => {
      const json = JSON.stringify(state);
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'du-an-poster-60-nam-thpt-chi-linh.json';
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 3000);
      showToast('Đã lưu file dự án (.json) thành công!');
    });

    const importDraftInput = document.getElementById('importDraftInput');
    document.getElementById('btnImportDraft').addEventListener('click', () => importDraftInput.click());
    importDraftInput.addEventListener('change', async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      try {
        const text = await file.text();
        const parsed = JSON.parse(text);
        if (!parsed || !Array.isArray(parsed.teachers) || parsed.teachers.length === 0) {
          throw new Error('Invalid draft file');
        }
        state = Object.assign(createDefaultState(), parsed);
        if (!state.teachers.some((t) => t.id === state.selectedId)) {
          state.selectedId = state.teachers[0].id;
        }
        renderAll();
        scheduleSave();
        showToast('Đã khôi phục toàn bộ dự án từ file nháp!');
      } catch (err) {
        showToast('File nháp không hợp lệ, vui lòng kiểm tra lại.');
      } finally {
        importDraftInput.value = '';
      }
    });

    document.getElementById('chkShowLabels').addEventListener('change', (e) => {
      state.showLabels = e.target.checked;
      renderPoster();
      scheduleSave();
    });

    document.getElementById('chkShowOrnaments').addEventListener('change', (e) => {
      state.showOrnaments = e.target.checked;
      renderPoster();
      scheduleSave();
    });

    document.querySelectorAll('[data-frame]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.frameStyle = btn.dataset.frame;
        renderAll();
        scheduleSave();
      });
    });

    document.querySelectorAll('[data-cols]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.columns = Number(btn.dataset.cols);
        renderAll();
        scheduleSave();
      });
    });

    document.getElementById('btnResetAll').addEventListener('click', () => {
      if (!confirm('Khôi phục toàn bộ thiết kế và danh sách về mặc định ban đầu?')) return;
      state = createDefaultState();
      renderAll();
      scheduleSave();
      showToast('Đã khôi phục mặc định');
    });

    // Stage zoom controls
    document.getElementById('btnStageZoomOut').addEventListener('click', () => {
      stageZoomMode = 'manual';
      manualZoom = Math.max(0.25, Math.round((manualZoom - 0.1) * 100) / 100);
      updateStageScale();
    });
    document.getElementById('btnStageZoomIn').addEventListener('click', () => {
      stageZoomMode = 'manual';
      manualZoom = Math.min(1.5, Math.round((manualZoom + 0.1) * 100) / 100);
      updateStageScale();
    });
    document.getElementById('btnStageZoomFit').addEventListener('click', () => {
      stageZoomMode = 'fit';
      updateStageScale();
    });
    window.addEventListener('resize', () => {
      if (stageZoomMode === 'fit') updateStageScale();
    });

    // Export controls
    document.querySelectorAll('input[name="exportScale"]').forEach((r) => {
      r.addEventListener('change', updateExportSummary);
    });
    document.getElementById('btnExportMain').addEventListener('click', () => handleExport());
    document.getElementById('btnQuickExport').addEventListener('click', () => handleExport(2));
  }

  // ==================== INIT ====================
  async function init() {
    await loadDraft();
    bindEvents();
    renderAll();
    requestAnimationFrame(() => {
      autoFitPortraitsArea();
      updateStageScale();
    });
  }

  init();
})();
