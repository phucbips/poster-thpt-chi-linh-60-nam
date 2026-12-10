/**
 * Authentic Dong Son Bronze Drum (Trống Đồng Đông Sơn) Vector SVG Generator
 * Anchored in the bottom-left corner sweeping in a grand ceremonial arc
 * across the poster background (matching the classic Vietnamese anniversary composition).
 * Shared 1:1 between live HTML preview and 4K Canvas 2D PNG exporter.
 */
(function () {
  function polar(cx, cy, r, deg) {
    const rad = (deg * Math.PI) / 180;
    return [cx + r * Math.cos(rad), cy + r * Math.sin(rad)];
  }

  function fmt(n) {
    return Number(n.toFixed(2));
  }

  /**
   * Builds a complete, standalone SVG string for the inner poster area (w x h).
   * Warm antique gold tone blends harmoniously with cream/crimson backgrounds.
   */
  function buildSvg(w, h, color) {
    const strokeColor = color || '#c99a3e';
    const cx = -36;
    const cy = h + 28;
    const R = Math.min(w * 0.98, h * 0.785);

    const parts = [];

    // Soft radial fade mask so the bronze drum melts gently into the parchment background
    parts.push(`
      <defs>
        <radialGradient id="drumFadeGrad" cx="${fmt(cx)}" cy="${fmt(cy)}" r="${fmt(R * 1.04)}" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="#ffffff" stop-opacity="0.72"/>
          <stop offset="68%" stop-color="#ffffff" stop-opacity="0.92"/>
          <stop offset="92%" stop-color="#ffffff" stop-opacity="0.55"/>
          <stop offset="100%" stop-color="#ffffff" stop-opacity="0"/>
        </radialGradient>
        <mask id="drumSoftMask">
          <rect x="0" y="0" width="${w}" height="${h}" fill="url(#drumFadeGrad)"/>
        </mask>
      </defs>
      <g mask="url(#drumSoftMask)">
    `);

    // Helper for full circles (clipped by SVG viewBox cleanly to the quarter-arc visible area)
    const circle = (r, sw, dash) =>
      `<circle cx="${fmt(cx)}" cy="${fmt(cy)}" r="${fmt(r)}" fill="none" stroke="${strokeColor}" stroke-width="${sw}"${dash ? ` stroke-dasharray="${dash}"` : ''}/>`;

    // 1. Center Sunburst (14-ray Dong Son star) + peacock-feather fillers
    const rCenter = R * 0.095;
    const rStarInner = R * 0.13;
    const rStarOuter = R * 0.275;
    const rays = 14;
    let starPts = [];
    for (let i = 0; i < rays * 2; i++) {
      const deg = (i * 360) / (rays * 2) - 90;
      const r = i % 2 === 0 ? rStarOuter : rStarInner;
      const [x, y] = polar(cx, cy, r, deg);
      starPts.push(`${fmt(x)},${fmt(y)}`);
    }
    parts.push(`<circle cx="${fmt(cx)}" cy="${fmt(cy)}" r="${fmt(rCenter)}" fill="${strokeColor}" opacity="0.28"/>`);
    parts.push(circle(rCenter, 2.2));
    parts.push(`<polygon points="${starPts.join(' ')}" fill="${strokeColor}" fill-opacity="0.16" stroke="${strokeColor}" stroke-width="2.2" stroke-linejoin="round"/>`);

    // Decorative feather V-lines between rays (only in visible quadrant -95..15 deg)
    for (let i = 0; i < rays; i++) {
      const midDeg = ((i + 0.5) * 360) / rays - 90;
      if (midDeg < -105 || midDeg > 18) continue;
      const [x1, y1] = polar(cx, cy, rStarInner * 1.12, midDeg);
      const [x2, y2] = polar(cx, cy, rStarOuter * 0.96, midDeg);
      parts.push(`<line x1="${fmt(x1)}" y1="${fmt(y1)}" x2="${fmt(x2)}" y2="${fmt(y2)}" stroke="${strokeColor}" stroke-width="1.4" opacity="0.8"/>`);
      const [cxDot, cyDot] = polar(cx, cy, rStarOuter * 0.78, midDeg);
      parts.push(`<circle cx="${fmt(cxDot)}" cy="${fmt(cyDot)}" r="3.5" fill="none" stroke="${strokeColor}" stroke-width="1.3"/>`);
    }

    // 2. Band 1: Double rim + Comb teeth (vành lược)
    const rB1a = R * 0.295;
    const rB1b = R * 0.34;
    parts.push(circle(rB1a, 2.4));
    parts.push(circle(rB1b, 2.2));
    for (let deg = -96; deg <= 12; deg += 2.2) {
      const [x1, y1] = polar(cx, cy, rB1a + 3, deg);
      const [x2, y2] = polar(cx, cy, rB1b - 3, deg);
      parts.push(`<line x1="${fmt(x1)}" y1="${fmt(y1)}" x2="${fmt(x2)}" y2="${fmt(y2)}" stroke="${strokeColor}" stroke-width="1.3" opacity="0.72"/>`);
    }

    // 3. Band 2: Tangential concentric dot-circles (vòng tròn đồng tâm)
    const rB2a = R * 0.355;
    const rB2mid = R * 0.405;
    const rB2b = R * 0.455;
    parts.push(circle(rB2a, 1.8));
    parts.push(circle(rB2b, 2.2));
    const dotStep = 6.2;
    const dotR = R * 0.026;
    for (let deg = -94; deg <= 10; deg += dotStep) {
      const [dx, dy] = polar(cx, cy, rB2mid, deg);
      parts.push(`<circle cx="${fmt(dx)}" cy="${fmt(dy)}" r="${fmt(dotR)}" fill="none" stroke="${strokeColor}" stroke-width="1.5"/>`);
      parts.push(`<circle cx="${fmt(dx)}" cy="${fmt(dy)}" r="${fmt(dotR * 0.48)}" fill="none" stroke="${strokeColor}" stroke-width="1.1"/>`);
      parts.push(`<circle cx="${fmt(dx)}" cy="${fmt(dy)}" r="2.2" fill="${strokeColor}"/>`);
    }

    // 4. Band 3: Sawtooth triangles (vành răng cưa)
    const rB3a = R * 0.47;
    const rB3b = R * 0.525;
    parts.push(circle(rB3a, 1.8));
    parts.push(circle(rB3b, 2.2));
    let sawPath = [];
    const sawStep = 3.2;
    for (let deg = -96; deg <= 12; deg += sawStep) {
      const [x1, y1] = polar(cx, cy, rB3a + 2, deg);
      const [x2, y2] = polar(cx, cy, rB3b - 2, deg + sawStep * 0.5);
      const [x3, y3] = polar(cx, cy, rB3a + 2, deg + sawStep);
      sawPath.push(`M${fmt(x1)},${fmt(y1)} L${fmt(x2)},${fmt(y2)} L${fmt(x3)},${fmt(y3)}`);
    }
    parts.push(`<path d="${sawPath.join(' ')}" fill="none" stroke="${strokeColor}" stroke-width="1.6" stroke-linejoin="miter"/>`);

    // 5. Band 4 (WIDE SIGNATURE BAND): Stylized Lac Birds (Chim Lạc bay)
    const rB4a = R * 0.545;
    const rB4mid = R * 0.655;
    const rB4b = R * 0.765;
    parts.push(circle(rB4a, 2.6));
    parts.push(circle(rB4b, 2.6));
    // Subtle inner guide rings inside Lac bird band
    parts.push(circle(rB4a + 8, 1, '4 5'));
    parts.push(circle(rB4b - 8, 1, '4 5'));

    const birdCountStep = 14.5;
    const birdScale = (R / 1120) * 1.12;
    for (let deg = -92; deg <= 8; deg += birdCountStep) {
      const [bx, by] = polar(cx, cy, rB4mid, deg);
      // Tangent orientation along the circular band
      const rot = deg + 90;
      parts.push(`
        <g transform="translate(${fmt(bx)},${fmt(by)}) rotate(${fmt(rot)}) scale(${fmt(birdScale)})">
          <!-- Stylized Dong Son Lac Bird: long beak, crest, swept wings, forked tail -->
          <path d="M -52,-4 C -36,-10 -20,-8 -6,-2 C 8,4 22,2 38,-6 L 62,-12 L 40,-1 C 28,6 16,10 2,8 C -10,6 -22,12 -38,14 L -56,16 L -40,6 Z"
                fill="${strokeColor}" fill-opacity="0.22" stroke="${strokeColor}" stroke-width="2" stroke-linejoin="round"/>
          <!-- Upper wing -->
          <path d="M -8,-3 C -18,-26 -6,-42 18,-44 C 8,-30 6,-16 8,-2"
                fill="${strokeColor}" fill-opacity="0.16" stroke="${strokeColor}" stroke-width="2" stroke-linecap="round"/>
          <!-- Lower wing -->
          <path d="M -6,7 C -14,26 -2,38 18,40 C 10,28 8,16 10,7"
                fill="${strokeColor}" fill-opacity="0.14" stroke="${strokeColor}" stroke-width="1.8" stroke-linecap="round"/>
          <!-- Crest & eye -->
          <path d="M 28,-5 C 24,-18 14,-24 4,-24" fill="none" stroke="${strokeColor}" stroke-width="1.6" stroke-linecap="round"/>
          <circle cx="32" cy="-5" r="2.2" fill="${strokeColor}"/>
          <!-- Feather accents on wings -->
          <line x1="-2" y1="-16" x2="10" y2="-32" stroke="${strokeColor}" stroke-width="1.2" opacity="0.75"/>
          <line x1="-4" y1="16" x2="8" y2="28" stroke="${strokeColor}" stroke-width="1.2" opacity="0.75"/>
        </g>
      `);
    }

    // 6. Band 5: Geometric concentric circles & diamond motif
    const rB5a = R * 0.785;
    const rB5mid = R * 0.835;
    const rB5b = R * 0.885;
    parts.push(circle(rB5a, 2));
    parts.push(circle(rB5b, 2.4));
    for (let deg = -95; deg <= 11; deg += 4.2) {
      const [dx, dy] = polar(cx, cy, rB5mid, deg);
      parts.push(`<circle cx="${fmt(dx)}" cy="${fmt(dy)}" r="${fmt(R * 0.017)}" fill="none" stroke="${strokeColor}" stroke-width="1.4"/>`);
      parts.push(`<circle cx="${fmt(dx)}" cy="${fmt(dy)}" r="2" fill="${strokeColor}"/>`);
    }

    // 7. Band 6: Outer ceremonial comb-teeth & bold double rim (defines the sweeping white arc!)
    const rB6a = R * 0.905;
    const rB6b = R * 0.955;
    const rOuter = R * 0.985;
    parts.push(circle(rB6a, 2.2));
    parts.push(circle(rB6b, 2.8));
    parts.push(circle(rOuter, 3.6));
    parts.push(circle(R * 1.005, 1.4, '5 6'));

    for (let deg = -96; deg <= 12; deg += 1.45) {
      const [x1, y1] = polar(cx, cy, rB6a + 3, deg);
      const [x2, y2] = polar(cx, cy, rB6b - 3, deg);
      parts.push(`<line x1="${fmt(x1)}" y1="${fmt(y1)}" x2="${fmt(x2)}" y2="${fmt(y2)}" stroke="${strokeColor}" stroke-width="1.4" opacity="0.78"/>`);
    }

    parts.push(`</g>`);
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" preserveAspectRatio="none">${parts.join('')}</svg>`;
  }

  window.BronzeDrum = { buildSvg };
})();
