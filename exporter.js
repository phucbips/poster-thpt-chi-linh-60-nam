/**
 * High-Resolution Canvas 2D Poster Exporter
 * Renders the exact live DOM layout of #posterArtboard at 1x, 2x, or 3x (up to 3600x5091px)
 * with 100% original un-distorted photos, crisp vector ornaments, and zero CORS issues.
 */
(function () {
  const THEME_PALETTES = {
    heritage: {
      bgTop: '#fdf8ee',
      bgBottom: '#f3e5c8',
      primary: '#8e1820',
      primaryDark: '#630d14',
      gold: '#c69335',
      goldLight: '#edd28c',
      goldDark: '#936619',
      ink: '#361316',
      mutedInk: '#6a3b3e',
      cardBg: '#fffaf0',
      nameColor: '#4f1217',
      subColor: '#7c4c3c',
      ribbonType: 'gold',
      ribbonText: '#4f0b11',
      footerType: 'gold',
      footerText: '#4f0b11',
    },
    crimson: {
      bgTop: '#7e141c',
      bgBottom: '#47070c',
      primary: '#f1d48a',
      primaryDark: '#d2a44a',
      gold: '#e4bc62',
      goldLight: '#fae4a6',
      goldDark: '#b4832b',
      ink: '#fdf5e4',
      mutedInk: '#f0d7a0',
      cardBg: '#5d0d13',
      nameColor: '#fff3d2',
      subColor: '#e6c687',
      ribbonType: 'gold',
      ribbonText: '#4f0b11',
      footerType: 'gold',
      footerText: '#4f0b11',
    },
    editorial: {
      bgTop: '#fdfcf9',
      bgBottom: '#f7f4ec',
      primary: '#7a1822',
      primaryDark: '#540d14',
      gold: '#b88c3e',
      goldLight: '#e2c582',
      goldDark: '#876120',
      ink: '#24191a',
      mutedInk: '#6b4c4f',
      cardBg: '#ffffff',
      nameColor: '#2b1416',
      subColor: '#775d52',
      ribbonType: 'solid',
      ribbonText: '#fdf8ee',
      footerType: 'lines',
      footerText: '#7a1822',
    },
  };

  function loadImage(src) {
    return new Promise((resolve, reject) => {
      if (!src) return resolve(null);
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = (err) => reject(err);
      img.src = src;
    });
  }

  function traceRoundedRect(ctx, x, y, w, h, r) {
    const radius = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.arcTo(x + w, y, x + w, y + h, radius);
    ctx.arcTo(x + w, y + h, x, y + h, radius);
    ctx.arcTo(x, y + h, x, y, radius);
    ctx.arcTo(x, y, x + w, y, radius);
    ctx.closePath();
  }

  function traceFramePath(ctx, x, y, w, h, frameStyle) {
    if (frameStyle === 'oval') {
      ctx.beginPath();
      ctx.ellipse(x + w / 2, y + h / 2, w / 2, h / 2, 0, 0, Math.PI * 2);
      ctx.closePath();
      return;
    }
    if (frameStyle === 'rounded') {
      traceRoundedRect(ctx, x, y, w, h, 14);
      return;
    }
    // Classical arch: border-radius: 50% 50% 10px 10px / 22% 22% 10px 10px
    const rxTop = w * 0.5;
    const ryTop = h * 0.22;
    const rBot = 10;
    ctx.beginPath();
    ctx.moveTo(x, y + ryTop);
    ctx.ellipse(x + rxTop, y + ryTop, rxTop, ryTop, 0, Math.PI, 0, false);
    ctx.lineTo(x + w, y + h - rBot);
    ctx.arcTo(x + w, y + h, x + w - rBot, y + h, rBot);
    ctx.lineTo(x + rBot, y + h);
    ctx.arcTo(x, y + h, x, y + h - rBot, rBot);
    ctx.closePath();
  }

  function drawCoverImage(ctx, img, x, y, w, h, zoom, panX, panY) {
    const imgRatio = img.naturalWidth / img.naturalHeight;
    const boxRatio = w / h;
    let drawW, drawH;
    if (imgRatio > boxRatio) {
      drawH = h;
      drawW = h * imgRatio;
    } else {
      drawW = w;
      drawH = w / imgRatio;
    }

    const cx = x + w / 2;
    const cy = y + h / 2;

    ctx.save();
    ctx.translate(cx + (panX / 100) * w, cy + (panY / 100) * h);
    ctx.scale(zoom, zoom);
    ctx.drawImage(img, -drawW / 2, -drawH / 2, drawW, drawH);
    ctx.restore();
  }

  function drawContainImage(ctx, img, x, y, w, h, scaleFactor) {
    const imgRatio = img.naturalWidth / img.naturalHeight;
    const boxRatio = w / h;
    let drawW, drawH;
    if (imgRatio > boxRatio) {
      drawW = w;
      drawH = w / imgRatio;
    } else {
      drawH = h;
      drawW = h * imgRatio;
    }
    const cx = x + w / 2;
    const cy = y + h / 2;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(scaleFactor, scaleFactor);
    ctx.drawImage(img, -drawW / 2, -drawH / 2, drawW, drawH);
    ctx.restore();
  }

  function drawCornerOrnaments(ctx, W, H, gold) {
    const drawOne = (sx, sy, tx, ty) => {
      ctx.save();
      ctx.translate(tx, ty);
      ctx.scale(sx, sy);
      ctx.strokeStyle = gold;
      ctx.globalAlpha = 0.55;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(42, 120);
      ctx.lineTo(42, 42);
      ctx.lineTo(120, 42);
      ctx.stroke();

      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(52, 108);
      ctx.lineTo(52, 52);
      ctx.lineTo(108, 52);
      ctx.stroke();

      ctx.fillStyle = gold;
      ctx.beginPath();
      ctx.arc(52, 52, 3.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    };

    drawOne(1, 1, 0, 0);
    drawOne(-1, 1, W, 0);
    drawOne(1, -1, 0, H);
    drawOne(-1, -1, W, H);
  }

  function drawLotus(ctx, x, y, width, height, gold, flipX) {
    ctx.save();
    ctx.translate(flipX ? x + width : x, y);
    ctx.scale((flipX ? -1 : 1) * (width / 180), height / 120);
    ctx.strokeStyle = gold;
    ctx.globalAlpha = 0.34;

    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(90, 18);
    ctx.bezierCurveTo(75, 45, 72, 78, 90, 104);
    ctx.bezierCurveTo(108, 78, 105, 45, 90, 18);
    ctx.stroke();

    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(90, 104);
    ctx.bezierCurveTo(62, 88, 48, 64, 56, 36);
    ctx.bezierCurveTo(74, 52, 84, 74, 90, 104);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(90, 104);
    ctx.bezierCurveTo(118, 88, 132, 64, 124, 36);
    ctx.bezierCurveTo(106, 52, 96, 74, 90, 104);
    ctx.stroke();

    ctx.globalAlpha = 0.27;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(90, 104);
    ctx.bezierCurveTo(50, 98, 26, 82, 22, 58);
    ctx.bezierCurveTo(48, 66, 72, 82, 90, 104);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(90, 104);
    ctx.bezierCurveTo(130, 98, 154, 82, 158, 58);
    ctx.bezierCurveTo(132, 66, 108, 82, 90, 104);
    ctx.stroke();

    ctx.restore();
  }

  function drawVectorBadge60(ctx, rect) {
    const cx = rect.x + rect.w / 2;
    const cy = rect.y + rect.h / 2;
    const r = Math.min(rect.w, rect.h) / 2;
    const s = (r * 2) / 140;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(s, s);

    // Shadow
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.18)';
    ctx.shadowBlur = 10;
    ctx.shadowOffsetY = 4;

    const crimson = ctx.createLinearGradient(0, -64, 0, 64);
    crimson.addColorStop(0, '#a81d25');
    crimson.addColorStop(1, '#6e0e14');

    const gold = ctx.createLinearGradient(-64, -64, 64, 64);
    gold.addColorStop(0, '#f6df9d');
    gold.addColorStop(0.45, '#d4a348');
    gold.addColorStop(1, '#9e6d1d');

    ctx.beginPath();
    ctx.arc(0, 0, 64, 0, Math.PI * 2);
    ctx.fillStyle = crimson;
    ctx.fill();
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = gold;
    ctx.stroke();
    ctx.restore();

    // Inner dashed ring
    ctx.save();
    ctx.beginPath();
    ctx.arc(0, 0, 57, 0, Math.PI * 2);
    ctx.setLineDash([3, 3]);
    ctx.lineWidth = 1;
    ctx.strokeStyle = '#e5be67';
    ctx.globalAlpha = 0.85;
    ctx.stroke();
    ctx.restore();

    // Text: 60
    const goldText = ctx.createLinearGradient(-30, -35, 30, 15);
    goldText.addColorStop(0, '#f6df9d');
    goldText.addColorStop(0.5, '#d4a348');
    goldText.addColorStop(1, '#a97723');
    ctx.fillStyle = goldText;
    ctx.font = '800 54px "Playfair Display", Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText('60', 0, 6);

    // Text: NĂM
    ctx.fillStyle = '#fdf6e7';
    ctx.font = '700 13.5px "Be Vietnam Pro", sans-serif';
    ctx.fillText('N Ă M', 0, 29);

    // Text: 1965 – 2025
    ctx.fillStyle = '#f3d88e';
    ctx.font = '600 9.5px "Be Vietnam Pro", sans-serif';
    ctx.fillText('1965 – 2025', 0, 45);

    ctx.restore();
  }

  function getRelativeRect(el, artboardRect, scale) {
    const r = el.getBoundingClientRect();
    return {
      x: (r.left - artboardRect.left) / scale,
      y: (r.top - artboardRect.top) / scale,
      w: r.width / scale,
      h: r.height / scale,
    };
  }

  async function exportPosterToPng(state, scaleMultiplier) {
    await document.fonts.ready;

    const artboard = document.getElementById('posterArtboard');
    const artboardRect = artboard.getBoundingClientRect();
    const logicalW = 1200;
    const previewScale = artboardRect.width / logicalW;
    const logicalH = Math.round(artboardRect.height / previewScale);

    const canvas = document.createElement('canvas');
    canvas.width = Math.round(logicalW * scaleMultiplier);
    canvas.height = Math.round(logicalH * scaleMultiplier);
    const ctx = canvas.getContext('2d');
    ctx.scale(scaleMultiplier, scaleMultiplier);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';

    const palette = THEME_PALETTES[state.theme] || THEME_PALETTES.heritage;

    // 1. Background radial gradient
    const bgGrad = ctx.createRadialGradient(
      logicalW * 0.5,
      logicalH * 0.18,
      40,
      logicalW * 0.5,
      logicalH * 0.5,
      Math.max(logicalW, logicalH) * 0.85
    );
    bgGrad.addColorStop(0, palette.bgTop);
    bgGrad.addColorStop(1, palette.bgBottom);
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, logicalW, logicalH);

    // Subtle corner warm glows
    const drawGlow = (gx, gy, gr, color) => {
      const g = ctx.createRadialGradient(gx, gy, 0, gx, gy, gr);
      g.addColorStop(0, color);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, logicalW, logicalH);
    };
    drawGlow(logicalW * 0.12, logicalH * 0.12, 420, 'rgba(198,147,53,0.14)');
    drawGlow(logicalW * 0.88, logicalH * 0.12, 420, 'rgba(198,147,53,0.14)');
    drawGlow(logicalW * 0.5, logicalH, 520, 'rgba(142,24,32,0.08)');

    // 2. Outer & inner gold borders
    ctx.strokeStyle = palette.gold;
    ctx.lineWidth = 2.5;
    ctx.strokeRect(22, 22, logicalW - 44, logicalH - 44);

    ctx.save();
    ctx.strokeStyle = palette.gold;
    ctx.globalAlpha = 0.55;
    ctx.lineWidth = 1;
    ctx.strokeRect(32, 32, logicalW - 64, logicalH - 64);
    ctx.restore();

    if (state.showOrnaments) {
      drawCornerOrnaments(ctx, logicalW, logicalH, palette.gold);
      drawLotus(ctx, 38, logicalH - 36 - 96, 145, 96, palette.gold, false);
      drawLotus(ctx, logicalW - 38 - 145, logicalH - 36 - 96, 145, 96, palette.gold, true);
    }

    // 3. School Logo (Left)
    const logoBtn = document.getElementById('posterSchoolLogoBtn');
    const logoRect = getRelativeRect(logoBtn, artboardRect, previewScale);
    const schoolLogoImg = await loadImage(state.schoolLogo);

    if (state.schoolLogoMedallion) {
      const cx = logoRect.x + logoRect.w / 2;
      const cy = logoRect.y + logoRect.h / 2;
      const rad = Math.min(logoRect.w, logoRect.h) / 2;
      ctx.save();
      ctx.shadowColor = 'rgba(0,0,0,0.14)';
      ctx.shadowBlur = 14;
      ctx.shadowOffsetY = 4;
      ctx.beginPath();
      ctx.arc(cx, cy, rad, 0, Math.PI * 2);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
      ctx.lineWidth = 3.5;
      ctx.strokeStyle = palette.gold;
      ctx.stroke();
      ctx.restore();

      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, rad - 7, 0, Math.PI * 2);
      ctx.clip();
      if (schoolLogoImg) {
        drawContainImage(
          ctx,
          schoolLogoImg,
          logoRect.x + 7,
          logoRect.y + 7,
          logoRect.w - 14,
          logoRect.h - 14,
          state.schoolLogoScale
        );
      } else {
        ctx.fillStyle = '#8e1820';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = '800 13px "Be Vietnam Pro", sans-serif';
        ctx.fillText('LOGO', cx, cy - 8);
        ctx.font = '600 9.5px "Be Vietnam Pro", sans-serif';
        ctx.fillText('THPT CHÍ LINH', cx, cy + 8);
      }
      ctx.restore();
    } else if (schoolLogoImg) {
      drawContainImage(ctx, schoolLogoImg, logoRect.x, logoRect.y, logoRect.w, logoRect.h, state.schoolLogoScale);
    }

    // 4. Right 60-Year Emblem
    const badge60Btn = document.getElementById('posterBadge60Btn');
    const badge60Rect = getRelativeRect(badge60Btn, artboardRect, previewScale);
    if (state.badge60Custom) {
      const badgeImg = await loadImage(state.badge60Custom);
      if (badgeImg) {
        drawContainImage(ctx, badgeImg, badge60Rect.x, badge60Rect.y, badge60Rect.w, badge60Rect.h, 1);
      }
    } else {
      drawVectorBadge60(ctx, badge60Rect);
    }

    // 5. Header Center Text
    const topTitleEl = document.getElementById('posterTopTitle');
    const topTitleRect = getRelativeRect(topTitleEl, artboardRect, previewScale);
    const isSquare = state.ratio === '1:1';
    ctx.fillStyle = palette.primary;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `800 ${isSquare ? 22 : 25}px "Be Vietnam Pro", sans-serif`;
    ctx.fillText(state.topTitle.toUpperCase(), topTitleRect.x + topTitleRect.w / 2, topTitleRect.y + topTitleRect.h / 2, topTitleRect.w + 20);

    const yearEl = document.getElementById('posterYearRange');
    const yearRect = getRelativeRect(yearEl, artboardRect, previewScale);
    const yearCy = yearRect.y + yearRect.h / 2;
    ctx.font = `800 ${isSquare ? 38 : 46}px "Playfair Display", Georgia, serif`;
    ctx.fillStyle = palette.primary;
    ctx.fillText(state.yearRange, yearRect.x + yearRect.w / 2, yearCy + 2);

    // Year ornament lines
    const lineW = 72;
    const drawLine = (lx1, lx2) => {
      const lg = ctx.createLinearGradient(lx1, yearCy, lx2, yearCy);
      lg.addColorStop(0, 'rgba(198,147,53,0)');
      lg.addColorStop(0.5, palette.gold);
      lg.addColorStop(1, 'rgba(198,147,53,0)');
      ctx.strokeStyle = lg;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(lx1, yearCy);
      ctx.lineTo(lx2, yearCy);
      ctx.stroke();
    };
    drawLine(yearRect.x - 16 - lineW, yearRect.x - 16);
    drawLine(yearRect.x + yearRect.w + 16, yearRect.x + yearRect.w + 16 + lineW);

    // 6. Main Ribbon Banner & Subtitle
    const ribbonEl = document.querySelector('.poster-ribbon');
    const ribbonRect = getRelativeRect(ribbonEl, artboardRect, previewScale);
    ctx.save();
    ctx.shadowColor = 'rgba(82,34,10,0.18)';
    ctx.shadowBlur = 16;
    ctx.shadowOffsetY = 6;
    traceRoundedRect(ctx, ribbonRect.x, ribbonRect.y, ribbonRect.w, ribbonRect.h, 6);
    if (palette.ribbonType === 'solid') {
      ctx.fillStyle = palette.primary;
    } else {
      const rg = ctx.createLinearGradient(0, ribbonRect.y, 0, ribbonRect.y + ribbonRect.h);
      rg.addColorStop(0, '#f3da97');
      rg.addColorStop(0.52, '#d4a348');
      rg.addColorStop(1, '#b9852c');
      ctx.fillStyle = rg;
    }
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = palette.ribbonType === 'solid' ? palette.gold : '#f7e6b2';
    ctx.stroke();
    ctx.restore();

    ctx.fillStyle = palette.ribbonText;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `800 ${isSquare ? 26 : 32}px "Be Vietnam Pro", sans-serif`;
    ctx.fillText(
      state.ribbonTitle.toUpperCase(),
      ribbonRect.x + ribbonRect.w / 2,
      ribbonRect.y + ribbonRect.h / 2 + 1,
      ribbonRect.w - 36
    );

    const subtitleEl = document.getElementById('posterSubtitle');
    const subtitleRect = getRelativeRect(subtitleEl, artboardRect, previewScale);
    ctx.fillStyle = palette.mutedInk;
    ctx.font = `italic 600 ${isSquare ? 20 : 24}px "Playfair Display", Georgia, serif`;
    ctx.fillText(state.subtitle, subtitleRect.x + subtitleRect.w / 2, subtitleRect.y + subtitleRect.h / 2);

    // 7. Portraits
    const cardEls = Array.from(artboard.querySelectorAll('.portrait-card'));
    for (const cardEl of cardEls) {
      const id = cardEl.dataset.teacherId;
      const teacher = state.teachers.find((t) => t.id === id);
      if (!teacher) continue;

      const outerEl = cardEl.querySelector('.portrait-frame-outer');
      const innerEl = cardEl.querySelector('.portrait-frame-inner');
      const outerRect = getRelativeRect(outerEl, artboardRect, previewScale);
      const innerRect = getRelativeRect(innerEl, artboardRect, previewScale);

      // Gold outer frame with shadow
      ctx.save();
      ctx.shadowColor = cardEl.classList.contains('is-gvcn') ? 'rgba(105,18,24,0.24)' : 'rgba(45,18,10,0.18)';
      ctx.shadowBlur = cardEl.classList.contains('is-gvcn') ? 22 : 15;
      ctx.shadowOffsetY = 6;
      traceFramePath(ctx, outerRect.x, outerRect.y, outerRect.w, outerRect.h, state.frameStyle);
      const fg = ctx.createLinearGradient(outerRect.x, outerRect.y, outerRect.x + outerRect.w, outerRect.y + outerRect.h);
      fg.addColorStop(0, palette.goldLight);
      fg.addColorStop(0.5, palette.gold);
      fg.addColorStop(1, palette.goldDark);
      ctx.fillStyle = fg;
      ctx.fill();
      ctx.restore();

      // Inner clipped photo
      ctx.save();
      traceFramePath(ctx, innerRect.x, innerRect.y, innerRect.w, innerRect.h, state.frameStyle);
      ctx.fillStyle = palette.cardBg;
      ctx.fill();
      ctx.clip();

      if (teacher.photo) {
        const img = await loadImage(teacher.photo);
        if (img) {
          drawCoverImage(ctx, img, innerRect.x, innerRect.y, innerRect.w, innerRect.h, teacher.zoom, teacher.panX, teacher.panY);
        }
      } else {
        // Subtle placeholder if user exports before uploading a slot
        ctx.fillStyle = palette.mutedInk;
        ctx.globalAlpha = 0.45;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = '600 14px "Be Vietnam Pro", sans-serif';
        ctx.fillText('Chưa tải ảnh', innerRect.x + innerRect.w / 2, innerRect.y + innerRect.h / 2);
      }
      ctx.restore();

      // GVCN Pill if present
      const pillEl = cardEl.querySelector('.gvcn-pill');
      if (pillEl) {
        const pillRect = getRelativeRect(pillEl, artboardRect, previewScale);
        ctx.save();
        ctx.shadowColor = 'rgba(0,0,0,0.22)';
        ctx.shadowBlur = 6;
        ctx.shadowOffsetY = 2;
        traceRoundedRect(ctx, pillRect.x, pillRect.y, pillRect.w, pillRect.h, pillRect.h / 2);
        const pg = ctx.createLinearGradient(0, pillRect.y, 0, pillRect.y + pillRect.h);
        pg.addColorStop(0, '#9d1c24');
        pg.addColorStop(1, '#6f0f15');
        ctx.fillStyle = pg;
        ctx.fill();
        ctx.lineWidth = 1.5;
        ctx.strokeStyle = palette.goldLight;
        ctx.stroke();
        ctx.restore();

        ctx.fillStyle = '#fce7b2';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = '800 11px "Be Vietnam Pro", sans-serif';
        ctx.fillText('GVCN', pillRect.x + pillRect.w / 2, pillRect.y + pillRect.h / 2 + 0.5);
      }

      // Labels below frame
      if (state.showLabels) {
        const nameEl = cardEl.querySelector('.portrait-name');
        const subEl = cardEl.querySelector('.portrait-subject');
        if (nameEl && teacher.name.trim()) {
          const nr = getRelativeRect(nameEl, artboardRect, previewScale);
          const isGvcn = cardEl.classList.contains('is-gvcn');
          ctx.fillStyle = palette.nameColor;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          const fontSize = isGvcn ? (isSquare ? 15 : 17) : isSquare ? 13.5 : 15.5;
          ctx.font = `700 ${fontSize}px "Be Vietnam Pro", sans-serif`;
          ctx.fillText(teacher.name, nr.x + nr.w / 2, nr.y + nr.h / 2, nr.w + 10);
        }
        if (subEl && teacher.subject.trim()) {
          const sr = getRelativeRect(subEl, artboardRect, previewScale);
          ctx.fillStyle = palette.subColor;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.font = `500 ${isSquare ? 11 : 12.5}px "Be Vietnam Pro", sans-serif`;
          ctx.fillText(teacher.subject, sr.x + sr.w / 2, sr.y + sr.h / 2, sr.w + 10);
        }
      }
    }

    // 8. Footer Bar & Signature
    const footerBarEl = document.querySelector('.footer-bar');
    const footerBarRect = getRelativeRect(footerBarEl, artboardRect, previewScale);
    if (palette.footerType === 'lines') {
      ctx.strokeStyle = palette.gold;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(footerBarRect.x, footerBarRect.y);
      ctx.lineTo(footerBarRect.x + footerBarRect.w, footerBarRect.y);
      ctx.moveTo(footerBarRect.x, footerBarRect.y + footerBarRect.h);
      ctx.lineTo(footerBarRect.x + footerBarRect.w, footerBarRect.y + footerBarRect.h);
      ctx.stroke();
    } else {
      ctx.save();
      ctx.shadowColor = 'rgba(0,0,0,0.14)';
      ctx.shadowBlur = 10;
      ctx.shadowOffsetY = 3;
      traceRoundedRect(ctx, footerBarRect.x, footerBarRect.y, footerBarRect.w, footerBarRect.h, 5);
      const bg = ctx.createLinearGradient(0, footerBarRect.y, 0, footerBarRect.y + footerBarRect.h);
      bg.addColorStop(0, '#f1d794');
      bg.addColorStop(1, '#cf9d42');
      ctx.fillStyle = bg;
      ctx.fill();
      ctx.lineWidth = 1;
      ctx.strokeStyle = '#f7e7b9';
      ctx.stroke();
      ctx.restore();
    }

    ctx.fillStyle = palette.footerText;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `800 ${isSquare ? 15 : 17}px "Be Vietnam Pro", sans-serif`;
    ctx.fillText(
      state.footerMain.toUpperCase(),
      footerBarRect.x + footerBarRect.w / 2,
      footerBarRect.y + footerBarRect.h / 2 + 0.5,
      footerBarRect.w - 20
    );

    const footerSubEl = document.getElementById('posterFooterSub');
    const footerSubRect = getRelativeRect(footerSubEl, artboardRect, previewScale);
    ctx.fillStyle = palette.primary;
    ctx.font = `700 ${isSquare ? 14 : 16}px "Be Vietnam Pro", sans-serif`;
    ctx.fillText(
      state.footerSub.toUpperCase(),
      footerSubRect.x + footerSubRect.w / 2,
      footerSubRect.y + footerSubRect.h / 2
    );

    return new Promise((resolve) => {
      canvas.toBlob((blob) => {
        resolve({
          blob,
          width: canvas.width,
          height: canvas.height,
        });
      }, 'image/png');
    });
  }

  window.PosterExporter = { exportPosterToPng };
})();
