/**
 * High-Resolution Canvas 2D Poster Exporter (v2)
 * Renders the exact live DOM layout of #posterArtboard at 1x, 2x, or 3x (up to 3600x5091px)
 * with 100% original un-distorted photos (upper-body auto-framing), heritage watermarks,
 * honor wings, nameplate badges, V-cut ribbon, and zero CORS issues.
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
      ribbonText: '#4c0910',
      tailTop: '#b8852b',
      tailBot: '#8f6218',
      footerType: 'crimson',
      footerText: '#fae6b1',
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
      ribbonText: '#4c0910',
      tailTop: '#b8852b',
      tailBot: '#8f6218',
      footerType: 'gold',
      footerText: '#4c0910',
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
      tailTop: '#540d14',
      tailBot: '#3d080d',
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

  /**
   * Matches CSS: object-fit: cover; object-position: center 20%;
   * transform-origin: center 20%; transform: translate(panX%, panY%) scale(zoom);
   */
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

    // Object-position: center (0.5) horizontally, 20% (0.2) vertically
    const imgLeft = x + (w - drawW) * 0.5;
    const imgTop = y + (h - drawH) * 0.2;

    // Transform origin: center (0.5) horizontally, 20% (0.2) vertically of the box
    const ox = x + w * 0.5;
    const oy = y + h * 0.2;

    ctx.save();
    ctx.translate(ox + (panX / 100) * w, oy + (panY / 100) * h);
    ctx.scale(zoom, zoom);
    ctx.drawImage(img, imgLeft - ox, imgTop - oy, drawW, drawH);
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

  function drawFadedSchoolBg(ctx, img, logicalW, logicalH, opacity) {
    const bgH = Math.round(logicalH * 0.58);
    const off = document.createElement('canvas');
    off.width = logicalW;
    off.height = bgH;
    const octx = off.getContext('2d');

    // Cover draw centered at 35% vertically
    const imgRatio = img.naturalWidth / img.naturalHeight;
    const boxRatio = logicalW / bgH;
    let dw, dh;
    if (imgRatio > boxRatio) {
      dh = bgH;
      dw = bgH * imgRatio;
    } else {
      dw = logicalW;
      dh = logicalW / imgRatio;
    }
    octx.filter = 'sepia(0.25) contrast(1.05)';
    octx.drawImage(img, (logicalW - dw) * 0.5, (bgH - dh) * 0.35, dw, dh);
    octx.filter = 'none';

    // Apply soft bottom fade mask
    octx.globalCompositeOperation = 'destination-in';
    const maskGrad = octx.createLinearGradient(0, 0, 0, bgH);
    maskGrad.addColorStop(0, 'rgba(0,0,0,1)');
    maskGrad.addColorStop(0.35, 'rgba(0,0,0,1)');
    maskGrad.addColorStop(1, 'rgba(0,0,0,0)');
    octx.fillStyle = maskGrad;
    octx.fillRect(0, 0, logicalW, bgH);

    ctx.save();
    ctx.globalAlpha = opacity;
    ctx.drawImage(off, 0, 0, logicalW, bgH);
    ctx.restore();
  }

  function drawHeritageWatermark(ctx, logicalW, gold) {
    ctx.save();
    ctx.translate(logicalW / 2, 190);
    ctx.strokeStyle = gold;
    ctx.globalAlpha = 0.14;

    ctx.lineWidth = 1.2;
    ctx.setLineDash([4, 6]);
    ctx.beginPath();
    ctx.arc(0, 0, 260, 0, Math.PI * 2);
    ctx.stroke();

    ctx.setLineDash([]);
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(0, 0, 230, 0, Math.PI * 2);
    ctx.stroke();

    ctx.lineWidth = 1;
    ctx.setLineDash([2, 8]);
    ctx.beginPath();
    ctx.arc(0, 0, 190, 0, Math.PI * 2);
    ctx.stroke();

    ctx.setLineDash([]);
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(0, 0, 145, 0, Math.PI * 2);
    ctx.stroke();

    ctx.globalAlpha = 0.09;
    ctx.lineWidth = 1;
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 210, Math.sin(a) * 210);
      ctx.lineTo(Math.cos(a) * 280, Math.sin(a) * 280);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawCornerOrnaments(ctx, W, H, gold) {
    const drawOne = (sx, sy, tx, ty) => {
      ctx.save();
      ctx.translate(tx, ty);
      ctx.scale(sx, sy);
      ctx.strokeStyle = gold;
      ctx.globalAlpha = 0.72;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(40, 122);
      ctx.lineTo(40, 40);
      ctx.lineTo(122, 40);
      ctx.stroke();

      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(50, 108);
      ctx.lineTo(50, 50);
      ctx.lineTo(108, 50);
      ctx.stroke();

      ctx.fillStyle = gold;
      ctx.beginPath();
      ctx.arc(50, 50, 4, 0, Math.PI * 2);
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
    ctx.globalAlpha = 0.52;

    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(90, 18);
    ctx.bezierCurveTo(75, 45, 72, 78, 90, 104);
    ctx.bezierCurveTo(108, 78, 105, 45, 90, 18);
    ctx.stroke();

    ctx.lineWidth = 1.6;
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

    ctx.globalAlpha = 0.44;
    ctx.lineWidth = 1.4;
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

    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.18)';
    ctx.shadowBlur = 12;
    ctx.shadowOffsetY = 5;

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

    ctx.save();
    ctx.beginPath();
    ctx.arc(0, 0, 57, 0, Math.PI * 2);
    ctx.setLineDash([3, 3]);
    ctx.lineWidth = 1;
    ctx.strokeStyle = '#e5be67';
    ctx.globalAlpha = 0.85;
    ctx.stroke();
    ctx.restore();

    const goldText = ctx.createLinearGradient(-30, -35, 30, 15);
    goldText.addColorStop(0, '#f6df9d');
    goldText.addColorStop(0.5, '#d4a348');
    goldText.addColorStop(1, '#a97723');
    ctx.fillStyle = goldText;
    ctx.font = '800 54px "Playfair Display", Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText('60', 0, 6);

    ctx.fillStyle = '#fdf6e7';
    ctx.font = '700 13.5px "Be Vietnam Pro", sans-serif';
    ctx.fillText('N Ă M', 0, 29);

    ctx.fillStyle = '#f3d88e';
    ctx.font = '600 9.5px "Be Vietnam Pro", sans-serif';
    ctx.fillText('1965 – 2025', 0, 45);

    ctx.restore();
  }

  function drawWrappedText(ctx, text, cx, cy, maxWidth, lineHeight) {
    const words = text.split(/\s+/);
    const lines = [];
    let current = '';
    for (const word of words) {
      const test = current ? current + ' ' + word : word;
      if (ctx.measureText(test).width > maxWidth && current) {
        lines.push(current);
        current = word;
      } else {
        current = test;
      }
    }
    if (current) lines.push(current);
    const totalH = lines.length * lineHeight;
    let y = cy - totalH / 2 + lineHeight / 2;
    for (const line of lines) {
      ctx.fillText(line, cx, y);
      y += lineHeight;
    }
  }

  function drawFadeRule(ctx, x1, x2, y, gold) {
    const g = ctx.createLinearGradient(x1, y, x2, y);
    g.addColorStop(0, 'rgba(198,147,53,0)');
    g.addColorStop(0.5, gold);
    g.addColorStop(1, 'rgba(198,147,53,0)');
    ctx.strokeStyle = g;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(x1, y);
    ctx.lineTo(x2, y);
    ctx.stroke();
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
    const isSquare = state.ratio === '1:1';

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

    // Optional faded real school photo background
    if (state.schoolBgPhoto) {
      const bgImg = await loadImage(state.schoolBgPhoto);
      if (bgImg) {
        drawFadedSchoolBg(ctx, bgImg, logicalW, logicalH, state.schoolBgOpacity || 0.11);
      }
    }

    // Subtle corner warm glows
    const drawGlow = (gx, gy, gr, color) => {
      const g = ctx.createRadialGradient(gx, gy, 0, gx, gy, gr);
      g.addColorStop(0, color);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, logicalW, logicalH);
    };
    drawGlow(logicalW * 0.12, logicalH * 0.1, 440, 'rgba(198,147,53,0.16)');
    drawGlow(logicalW * 0.88, logicalH * 0.1, 440, 'rgba(198,147,53,0.16)');
    drawGlow(logicalW * 0.5, logicalH, 540, 'rgba(142,24,32,0.09)');

    // 2. Heritage medallion watermark, borders, corners & lotus
    if (state.showOrnaments) {
      drawHeritageWatermark(ctx, logicalW, palette.gold);
    }

    ctx.strokeStyle = palette.gold;
    ctx.lineWidth = 2.8;
    ctx.strokeRect(18, 18, logicalW - 36, logicalH - 36);

    ctx.save();
    ctx.strokeStyle = palette.gold;
    ctx.globalAlpha = 0.6;
    ctx.lineWidth = 1.2;
    ctx.strokeRect(28, 28, logicalW - 56, logicalH - 56);
    ctx.restore();

    if (state.showOrnaments) {
      drawCornerOrnaments(ctx, logicalW, logicalH, palette.gold);
      drawLotus(ctx, 34, logicalH - 30 - 104, 156, 104, palette.gold, false);
      drawLotus(ctx, logicalW - 34 - 156, logicalH - 30 - 104, 156, 104, palette.gold, true);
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
      ctx.shadowColor = 'rgba(0,0,0,0.16)';
      ctx.shadowBlur = 16;
      ctx.shadowOffsetY = 5;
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
        ctx.font = '800 14px "Be Vietnam Pro", sans-serif';
        ctx.fillText('LOGO', cx, cy - 8);
        ctx.font = '600 10px "Be Vietnam Pro", sans-serif';
        ctx.fillText('THPT CHÍ LINH', cx, cy + 9);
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
    ctx.fillStyle = palette.primary;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `800 ${isSquare ? 21 : 24}px "Be Vietnam Pro", sans-serif`;
    ctx.fillText(state.topTitle.toUpperCase(), topTitleRect.x + topTitleRect.w / 2, topTitleRect.y + topTitleRect.h / 2, topTitleRect.w + 20);

    const yearEl = document.getElementById('posterYearRange');
    const yearRect = getRelativeRect(yearEl, artboardRect, previewScale);
    const yearCy = yearRect.y + yearRect.h / 2;
    ctx.font = `800 ${isSquare ? 42 : 54}px "Playfair Display", Georgia, serif`;
    ctx.fillStyle = palette.primary;
    ctx.fillText(state.yearRange, yearRect.x + yearRect.w / 2, yearCy + 3);

    drawFadeRule(ctx, yearRect.x - 18 - 84, yearRect.x - 18, yearCy, palette.gold);
    drawFadeRule(ctx, yearRect.x + yearRect.w + 18, yearRect.x + yearRect.w + 18 + 84, yearCy, palette.gold);

    // 6. Main Ribbon Banner with Swallowtail V-cut Wings & Subtitle
    const leftTailEl = document.querySelector('.ribbon-tail-left');
    const rightTailEl = document.querySelector('.ribbon-tail-right');
    const ribbonEl = document.querySelector('.poster-ribbon');
    const ribbonRect = getRelativeRect(ribbonEl, artboardRect, previewScale);

    if (leftTailEl && rightTailEl) {
      const lt = getRelativeRect(leftTailEl, artboardRect, previewScale);
      const rt = getRelativeRect(rightTailEl, artboardRect, previewScale);
      const tailGrad = ctx.createLinearGradient(0, lt.y, 0, lt.y + lt.h);
      tailGrad.addColorStop(0, palette.tailTop);
      tailGrad.addColorStop(1, palette.tailBot);

      ctx.fillStyle = tailGrad;
      ctx.beginPath();
      ctx.moveTo(lt.x, lt.y);
      ctx.lineTo(lt.x + lt.w, lt.y);
      ctx.lineTo(lt.x + lt.w, lt.y + lt.h);
      ctx.lineTo(lt.x, lt.y + lt.h);
      ctx.lineTo(lt.x + lt.w * 0.34, lt.y + lt.h * 0.5);
      ctx.closePath();
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(rt.x, rt.y);
      ctx.lineTo(rt.x + rt.w, rt.y);
      ctx.lineTo(rt.x + rt.w * 0.66, rt.y + rt.h * 0.5);
      ctx.lineTo(rt.x + rt.w, rt.y + rt.h);
      ctx.lineTo(rt.x, rt.y + rt.h);
      ctx.closePath();
      ctx.fill();
    }

    ctx.save();
    ctx.shadowColor = 'rgba(82,34,10,0.2)';
    ctx.shadowBlur = 18;
    ctx.shadowOffsetY = 6;
    traceRoundedRect(ctx, ribbonRect.x, ribbonRect.y, ribbonRect.w, ribbonRect.h, 5);
    if (palette.ribbonType === 'solid') {
      ctx.fillStyle = palette.primary;
    } else {
      const rg = ctx.createLinearGradient(0, ribbonRect.y, 0, ribbonRect.y + ribbonRect.h);
      rg.addColorStop(0, '#f5de9e');
      rg.addColorStop(0.52, '#d4a348');
      rg.addColorStop(1, '#b78229');
      ctx.fillStyle = rg;
    }
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = palette.ribbonType === 'solid' ? palette.gold : '#faecc0';
    ctx.stroke();
    ctx.restore();

    ctx.fillStyle = palette.ribbonText;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `800 ${isSquare ? 25 : 31}px "Be Vietnam Pro", sans-serif`;
    ctx.fillText(
      state.ribbonTitle.toUpperCase(),
      ribbonRect.x + ribbonRect.w / 2,
      ribbonRect.y + ribbonRect.h / 2 + 1,
      ribbonRect.w - 36
    );

    const subtitleEl = document.getElementById('posterSubtitle');
    const subtitleRect = getRelativeRect(subtitleEl, artboardRect, previewScale);
    ctx.fillStyle = palette.mutedInk;
    ctx.font = `italic 600 ${isSquare ? 19 : 23}px "Playfair Display", Georgia, serif`;
    ctx.fillText(state.subtitle, subtitleRect.x + subtitleRect.w / 2, subtitleRect.y + subtitleRect.h / 2);

    // 7. Honor Wings (Left Quote & Right Class Info) when enabled
    if (state.featureGvcn && state.showHonorWings) {
      const leftWing = document.getElementById('honorWingLeft');
      const rightWing = document.getElementById('honorWingRight');
      const quoteEl = document.getElementById('posterHonorQuote');
      const classTitleEl = document.getElementById('posterClassInfoTitle');
      const classSubEl = document.getElementById('posterClassInfoSub');

      if (leftWing && quoteEl && state.honorQuote.trim()) {
        const lwRect = getRelativeRect(leftWing, artboardRect, previewScale);
        const qRect = getRelativeRect(quoteEl, artboardRect, previewScale);
        const cx = lwRect.x + lwRect.w / 2;
        drawFadeRule(ctx, cx - 65, cx + 65, qRect.y - 11, palette.gold);
        ctx.fillStyle = palette.mutedInk;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        const qSize = isSquare ? 17.5 : 21;
        ctx.font = `italic 600 ${qSize}px "Playfair Display", Georgia, serif`;
        drawWrappedText(ctx, state.honorQuote, cx, qRect.y + qRect.h / 2, lwRect.w - 28, qSize * 1.38);
        drawFadeRule(ctx, cx - 65, cx + 65, qRect.y + qRect.h + 11, palette.gold);
      }

      if (rightWing && classTitleEl) {
        const rwRect = getRelativeRect(rightWing, artboardRect, previewScale);
        const ctRect = getRelativeRect(classTitleEl, artboardRect, previewScale);
        const csRect = getRelativeRect(classSubEl, artboardRect, previewScale);
        const cx = rwRect.x + rwRect.w / 2;
        drawFadeRule(ctx, cx - 65, cx + 65, ctRect.y - 11, palette.gold);

        ctx.fillStyle = palette.primary;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = `800 ${isSquare ? 17 : 20}px "Be Vietnam Pro", sans-serif`;
        ctx.fillText(state.classInfoTitle.toUpperCase(), cx, ctRect.y + ctRect.h / 2, rwRect.w - 20);

        if (state.classInfoSub.trim()) {
          ctx.fillStyle = palette.mutedInk;
          ctx.font = `italic 600 ${isSquare ? 15.5 : 18}px "Playfair Display", Georgia, serif`;
          ctx.fillText(state.classInfoSub, cx, csRect.y + csRect.h / 2, rwRect.w - 20);
        }
        drawFadeRule(ctx, cx - 65, cx + 65, csRect.y + csRect.h + 11, palette.gold);
      }
    }

    // 8. Portraits & Cream-Gold Nameplate Badges
    const cardEls = Array.from(artboard.querySelectorAll('.portrait-card'));
    for (const cardEl of cardEls) {
      const id = cardEl.dataset.teacherId;
      const teacher = state.teachers.find((t) => t.id === id);
      if (!teacher) continue;

      const isGvcn = cardEl.classList.contains('is-gvcn');
      const outerEl = cardEl.querySelector('.portrait-frame-outer');
      const innerEl = cardEl.querySelector('.portrait-frame-inner');
      const outerRect = getRelativeRect(outerEl, artboardRect, previewScale);
      const innerRect = getRelativeRect(innerEl, artboardRect, previewScale);

      // Gold outer frame with shadow
      ctx.save();
      ctx.shadowColor = isGvcn ? 'rgba(105,18,24,0.26)' : 'rgba(45,18,10,0.2)';
      ctx.shadowBlur = isGvcn ? 26 : 16;
      ctx.shadowOffsetY = 7;
      traceFramePath(ctx, outerRect.x, outerRect.y, outerRect.w, outerRect.h, state.frameStyle);
      const fg = ctx.createLinearGradient(outerRect.x, outerRect.y, outerRect.x + outerRect.w, outerRect.y + outerRect.h);
      fg.addColorStop(0, palette.goldLight);
      fg.addColorStop(0.5, palette.gold);
      fg.addColorStop(1, palette.goldDark);
      ctx.fillStyle = fg;
      ctx.fill();
      ctx.restore();

      // Inner clipped photo (upper-body auto-framed!)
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
        ctx.fillStyle = palette.mutedInk;
        ctx.globalAlpha = 0.45;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = '600 14px "Be Vietnam Pro", sans-serif';
        ctx.fillText('Chưa tải ảnh', innerRect.x + innerRect.w / 2, innerRect.y + innerRect.h / 2);
      }
      ctx.restore();

      // GVCN Pill
      const pillEl = cardEl.querySelector('.gvcn-pill');
      if (pillEl) {
        const pillRect = getRelativeRect(pillEl, artboardRect, previewScale);
        ctx.save();
        ctx.shadowColor = 'rgba(0,0,0,0.24)';
        ctx.shadowBlur = 8;
        ctx.shadowOffsetY = 3;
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
        ctx.font = '800 11.5px "Be Vietnam Pro", sans-serif';
        ctx.fillText('GIÁO VIÊN CHỦ NHIỆM', pillRect.x + pillRect.w / 2, pillRect.y + pillRect.h / 2 + 0.5);
      }

      // Nameplate Badge below frame
      if (state.showLabels) {
        const labelEl = cardEl.querySelector('.portrait-label');
        const nameEl = cardEl.querySelector('.portrait-name');
        const subEl = cardEl.querySelector('.portrait-subject');
        if (labelEl) {
          const lr = getRelativeRect(labelEl, artboardRect, previewScale);
          ctx.save();
          ctx.shadowColor = 'rgba(45,18,10,0.14)';
          ctx.shadowBlur = 8;
          ctx.shadowOffsetY = 3;
          traceRoundedRect(ctx, lr.x, lr.y, lr.w, lr.h, 7);
          ctx.fillStyle = palette.cardBg;
          ctx.fill();
          ctx.lineWidth = 1.5;
          ctx.strokeStyle = palette.gold;
          ctx.stroke();
          ctx.restore();
        }
        if (nameEl && teacher.name.trim()) {
          const nr = getRelativeRect(nameEl, artboardRect, previewScale);
          ctx.fillStyle = palette.nameColor;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          const fontSize = isGvcn ? (isSquare ? 15.5 : 18.5) : isSquare ? 14.5 : 16.5;
          ctx.font = `700 ${fontSize}px "Be Vietnam Pro", sans-serif`;
          ctx.fillText(teacher.name, nr.x + nr.w / 2, nr.y + nr.h / 2, nr.w - 4);
        }
        if (subEl && teacher.subject.trim()) {
          const sr = getRelativeRect(subEl, artboardRect, previewScale);
          ctx.fillStyle = palette.subColor;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.font = `600 ${isSquare ? 11.5 : 13}px "Be Vietnam Pro", sans-serif`;
          ctx.fillText(teacher.subject, sr.x + sr.w / 2, sr.y + sr.h / 2, sr.w - 4);
        }
      }
    }

    // 9. Footer Bar & Signature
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
      ctx.shadowColor = 'rgba(60,10,15,0.22)';
      ctx.shadowBlur = 12;
      ctx.shadowOffsetY = 4;
      traceRoundedRect(ctx, footerBarRect.x, footerBarRect.y, footerBarRect.w, footerBarRect.h, 6);
      const bg = ctx.createLinearGradient(0, footerBarRect.y, 0, footerBarRect.y + footerBarRect.h);
      if (palette.footerType === 'crimson') {
        bg.addColorStop(0, '#9d1a22');
        bg.addColorStop(1, '#6d0e15');
      } else {
        bg.addColorStop(0, '#f3da97');
        bg.addColorStop(1, '#cf9d42');
      }
      ctx.fillStyle = bg;
      ctx.fill();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = palette.footerType === 'crimson' ? palette.goldLight : '#fae9ba';
      ctx.stroke();
      ctx.restore();
    }

    ctx.fillStyle = palette.footerText;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `800 ${isSquare ? 15.5 : 18}px "Be Vietnam Pro", sans-serif`;
    ctx.fillText(
      state.footerMain.toUpperCase(),
      footerBarRect.x + footerBarRect.w / 2,
      footerBarRect.y + footerBarRect.h / 2 + 0.5,
      footerBarRect.w - 24
    );

    const footerSubEl = document.getElementById('posterFooterSub');
    const footerSubRect = getRelativeRect(footerSubEl, artboardRect, previewScale);
    ctx.fillStyle = palette.primary;
    ctx.font = `800 ${isSquare ? 14.5 : 17}px "Be Vietnam Pro", sans-serif`;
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
