/**
 * TYMM Fizik Laboratuvarı v2 — 11. Sınıf Optik Simülasyonları
 * FİZ.11.3.2, FİZ.11.3.4, FİZ.11.3.5, FİZ.11.3.9
 */
import { clamp, deg2rad, rad2deg, fmt, solveSnell, solveOptics } from '../../core/math.js';
import { PALETTE } from '../../core/canvas2d.js';

function clipRaySegment(x0, y0, x1, y1, xMin, xMax, yMin, yMax) {
  const dx = x1 - x0;
  const dy = y1 - y0;
  let t = 1.0;
  if (dx > 1e-6 && x1 > xMax) t = Math.min(t, (xMax - x0) / dx);
  if (dx < -1e-6 && x1 < xMin) t = Math.min(t, (xMin - x0) / dx);
  if (dy > 1e-6 && y1 > yMax) t = Math.min(t, (yMax - y0) / dy);
  if (dy < -1e-6 && y1 < yMin) t = Math.min(t, (yMin - y0) / dy);
  t = Math.max(0, t);
  return { x: x0 + dx * t, y: y0 + dy * t };
}

function drawOpticalBenchMount(lab, wx, topY, benchY, opts = {}) {
  const ctx = lab.ctx;
  const pTop = lab.toScreen(wx, topY);
  const pBot = lab.toScreen(wx, benchY);
  const stemW = opts.stemW || 6;
  const riderW = opts.riderW || 26;

  ctx.save();
  // Brushed stainless steel vertical post
  const postGrad = ctx.createLinearGradient(pTop.x - stemW * 0.5, 0, pTop.x + stemW * 0.5, 0);
  postGrad.addColorStop(0, '#334155');
  postGrad.addColorStop(0.42, '#e2e8f0');
  postGrad.addColorStop(1, '#1e293b');
  ctx.fillStyle = postGrad;
  ctx.fillRect(pTop.x - stemW * 0.5, pTop.y, stemW, Math.max(0, pBot.y - pTop.y - 6));

  // Sliding anodized optical bench carrier block
  const carGrad = ctx.createLinearGradient(0, pBot.y - 10, 0, pBot.y);
  carGrad.addColorStop(0, '#475569');
  carGrad.addColorStop(1, '#0f172a');
  ctx.fillStyle = carGrad;
  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.roundRect(pBot.x - riderW * 0.5, pBot.y - 9, riderW, 9, [3, 3, 0, 0]);
  ctx.fill();
  ctx.stroke();

  // Brass thumbscrew lock knob
  ctx.fillStyle = '#eab308';
  ctx.beginPath();
  ctx.arc(pBot.x + riderW * 0.25, pBot.y - 4.5, 2.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/**
 * Photorealistic Glowing Laboratory Wax Candle (exact flame tip sits at (wx, hWorld))
 * Supports upright real objects, inverted real projections, and ethereal dashed virtual images.
 */
function drawOpticalArrow(lab, wx, hWorld, opts = {}) {
  const ctx = lab.ctx;
  const pBase = lab.toScreen(wx, 0);
  const pTip = lab.toScreen(wx, hWorld);
  const color = opts.color || PALETTE.amber;
  const dashed = Boolean(opts.dashed);
  const totalPx = Math.abs(pTip.y - pBase.y);
  if (totalPx < 4) return;

  const dir = hWorld >= 0 ? -1 : 1; // screen Y direction from base (0) to tip (hWorld)
  const flicker = dashed ? 0 : Math.sin((opts.time || 0) * 9.5 + wx * 3) * 1.1;

  // Optional bench carrier stem underneath real objects
  if (!dashed && opts.benchY !== undefined && hWorld > 0) {
    drawOpticalBenchMount(lab, wx, 0, opts.benchY, { stemW: 4.5, riderW: 22 });
  }

  // Proportions scaled gracefully to total candle height
  const waxH = totalPx * 0.68;
  const flameH = totalPx * 0.30;
  const waxW = clamp(totalPx * 0.19, 6, 15);
  const flameW = clamp(waxW * 0.82, 4.5, 11);

  const yWaxEnd = pBase.y + dir * waxH;
  const yFlameBase = yWaxEnd + dir * Math.max(2, totalPx * 0.03);
  const yFlameTip = pTip.y;
  const yFlameMid = (yFlameBase + yFlameTip) * 0.52;

  ctx.save();
  if (dashed) {
    ctx.globalAlpha = 0.68;
  }

  // 1. Volumetric warm flame halo
  const haloR = clamp(flameH * 1.35, 10, 42);
  const halo = ctx.createRadialGradient(pTip.x + flicker * 0.4, yFlameMid, 1, pTip.x, yFlameMid, haloR);
  if (dashed) {
    halo.addColorStop(0, 'rgba(167, 139, 250, 0.48)');
    halo.addColorStop(0.55, 'rgba(139, 92, 246, 0.16)');
    halo.addColorStop(1, 'rgba(139, 92, 246, 0)');
  } else {
    halo.addColorStop(0, 'rgba(254, 240, 138, 0.62)');
    halo.addColorStop(0.45, 'rgba(251, 146, 60, 0.24)');
    halo.addColorStop(1, 'rgba(251, 146, 60, 0)');
  }
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(pTip.x, yFlameMid, haloR, 0, Math.PI * 2);
  ctx.fill();

  // 2. Brass candle holder cup at y = 0
  const cupW = waxW * 1.45;
  const cupH = clamp(totalPx * 0.08, 3.5, 7);
  const cupY = dir < 0 ? pBase.y - cupH : pBase.y;
  const brassGrad = ctx.createLinearGradient(pBase.x - cupW * 0.5, 0, pBase.x + cupW * 0.5, 0);
  brassGrad.addColorStop(0, dashed ? '#4c1d95' : '#78350f');
  brassGrad.addColorStop(0.4, dashed ? '#a78bfa' : '#fde047');
  brassGrad.addColorStop(1, dashed ? '#2e1065' : '#713f12');
  ctx.fillStyle = brassGrad;
  ctx.beginPath();
  ctx.roundRect(pBase.x - cupW * 0.5, cupY, cupW, cupH, 2);
  ctx.fill();

  // 3. Cylindrical 3D-shaded ivory wax candle body
  const waxTop = Math.min(pBase.y + dir * cupH * 0.8, yWaxEnd);
  const waxRectH = Math.max(2, Math.abs(yWaxEnd - (pBase.y + dir * cupH * 0.8)));
  const waxGrad = ctx.createLinearGradient(pBase.x - waxW * 0.5, 0, pBase.x + waxW * 0.5, 0);
  if (dashed) {
    waxGrad.addColorStop(0, 'rgba(139, 92, 246, 0.52)');
    waxGrad.addColorStop(0.38, 'rgba(221, 214, 254, 0.72)');
    waxGrad.addColorStop(1, 'rgba(91, 33, 182, 0.55)');
  } else {
    waxGrad.addColorStop(0, '#d6c3a5');
    waxGrad.addColorStop(0.32, '#fffbeb');
    waxGrad.addColorStop(0.72, '#fef3c7');
    waxGrad.addColorStop(1, '#a89070');
  }
  ctx.fillStyle = waxGrad;
  ctx.beginPath();
  ctx.roundRect(pBase.x - waxW * 0.5, waxTop, waxW, waxRectH, 2.5);
  ctx.fill();

  ctx.strokeStyle = dashed ? PALETTE.violet : 'rgba(120, 53, 15, 0.45)';
  ctx.lineWidth = dashed ? 1.4 : 1.0;
  if (dashed) ctx.setLineDash([4, 3]);
  ctx.stroke();
  ctx.setLineDash([]);

  // 4. Braided wick
  ctx.strokeStyle = dashed ? '#c4b5fd' : '#1e293b';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(pBase.x, yWaxEnd);
  ctx.lineTo(pBase.x, yFlameBase + dir * 2);
  ctx.stroke();

  // 5. Realistic teardrop candle flame (exact apex at pTip.y!)
  const fGrad = ctx.createLinearGradient(pTip.x, yFlameTip, pTip.x, yFlameBase);
  if (dashed) {
    fGrad.addColorStop(0, '#f5f3ff');
    fGrad.addColorStop(0.45, '#c4b5fd');
    fGrad.addColorStop(1, '#7c3aed');
  } else {
    fGrad.addColorStop(0, '#fef08a');
    fGrad.addColorStop(0.42, '#f59e0b');
    fGrad.addColorStop(0.85, '#ea580c');
    fGrad.addColorStop(1, '#2563eb');
  }
  ctx.fillStyle = fGrad;
  ctx.beginPath();
  ctx.moveTo(pTip.x + flicker * 0.45, yFlameTip);
  ctx.bezierCurveTo(
    pTip.x + flameW * 0.95, yFlameMid - dir * flameH * 0.1,
    pTip.x + flameW * 0.85, yFlameBase,
    pTip.x, yFlameBase
  );
  ctx.bezierCurveTo(
    pTip.x - flameW * 0.85, yFlameBase,
    pTip.x - flameW * 0.95, yFlameMid - dir * flameH * 0.1,
    pTip.x + flicker * 0.45, yFlameTip
  );
  ctx.closePath();
  ctx.fill();

  // Inner bright white-gold flame core
  ctx.fillStyle = dashed ? 'rgba(255, 255, 255, 0.72)' : 'rgba(255, 253, 235, 0.94)';
  ctx.beginPath();
  ctx.ellipse(pTip.x + flicker * 0.2, yFlameBase + dir * flameH * 0.36, flameW * 0.32, flameH * 0.26, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  if (opts.label) {
    const ly = hWorld >= 0 ? hWorld + 0.46 : hWorld - 0.50;
    lab.queueLabel(opts.label, wx, ly, { color });
  }
}

function drawOpticalGlassLens(lab, wx, wy, hWorld, type = 'convex') {
  const ctx = lab.ctx;
  const p = lab.toScreen(wx, wy);
  const halfH = hWorld * 0.5 * lab.scale;

  ctx.save();
  ctx.translate(p.x, p.y);

  const traceLens = () => {
    ctx.beginPath();
    if (type === 'convex') {
      ctx.moveTo(0, -halfH);
      ctx.quadraticCurveTo(25, 0, 0, halfH);
      ctx.quadraticCurveTo(-25, 0, 0, -halfH);
    } else {
      ctx.moveTo(-14, -halfH);
      ctx.lineTo(14, -halfH);
      ctx.quadraticCurveTo(3.5, 0, 14, halfH);
      ctx.lineTo(-14, halfH);
      ctx.quadraticCurveTo(-3.5, 0, -14, -halfH);
    }
    ctx.closePath();
  };

  // Multi-stop borosilicate refractive glass gradient
  const glassGrad = ctx.createLinearGradient(-20, -halfH, 20, halfH);
  glassGrad.addColorStop(0, 'rgba(224, 242, 254, 0.62)');
  glassGrad.addColorStop(0.28, 'rgba(56, 189, 248, 0.24)');
  glassGrad.addColorStop(0.55, 'rgba(186, 230, 253, 0.34)');
  glassGrad.addColorStop(0.82, 'rgba(14, 165, 233, 0.26)');
  glassGrad.addColorStop(1, 'rgba(224, 242, 254, 0.55)');

  traceLens();
  ctx.fillStyle = glassGrad;
  ctx.fill();

  // Internal diagonal refractive caustic highlights clipped to lens shape
  ctx.save();
  traceLens();
  ctx.clip();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.42)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-14, -halfH * 0.72);
  ctx.lineTo(12, -halfH * 0.44);
  ctx.moveTo(-12, halfH * 0.25);
  ctx.lineTo(12, halfH * 0.52);
  ctx.stroke();
  ctx.restore();

  // Crisp cyan glass border + bright Fresnel specular edge rim
  traceLens();
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 2.2;
  ctx.stroke();

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.78)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  if (type === 'convex') {
    ctx.moveTo(-1, -halfH + 4);
    ctx.quadraticCurveTo(-20, 0, -1, halfH - 4);
  } else {
    ctx.moveTo(-12.5, -halfH + 4);
    ctx.quadraticCurveTo(-2.5, 0, -12.5, halfH - 4);
  }
  ctx.stroke();

  // Anodized-aluminum lens holder collars at top & bottom tips
  ctx.fillStyle = '#334155';
  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 1.2;
  const collarW = type === 'convex' ? 14 : 32;
  ctx.beginPath();
  ctx.roundRect(-collarW * 0.5, -halfH - 5, collarW, 7, 2);
  ctx.roundRect(-collarW * 0.5, halfH - 2, collarW, 7, 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawOpticalSilverMirror(lab, wx, wy, hWorld, type = 'mirror-concave') {
  lab.drawPhotorealisticMirror(wx, wy, hWorld, type, { benchY: -3.0 });
}

function drawFocalPoint(lab, wx, label, color = PALETTE.cyan) {
  const ctx = lab.ctx;
  const p = lab.toScreen(wx, 0);
  ctx.save();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(p.x, p.y, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 1.4;
  ctx.stroke();
  ctx.restore();
  lab.queueLabel(label, wx, -0.48, { color });
}

export const GRADE11_OPTICS = [
  /* =========================================================================
   * FİZ.11.3.2 — Düzlem Aynada Yansıma Yasası, Normal ve Sanal Görüntü
   * ========================================================================= */
  {
    code: 'FİZ.11.3.2',
    grade: 11,
    theme: 'Optik',
    mode: '2d',
    title: 'Düzlem Aynada Yansıma',
    skill: 'Geometrik Işın İzleme',
    outcome: 'Düzlem aynada yansıma yasasını ve sanal görüntünün simetrik oluşumunu ışın diyagramıyla açıklar.',
    context: 'Lazer kaynağıyla yansıma açısı ölçümü ve düzlem ayna arkasında eşit uzaklıkta düz sanal görüntü oluşumu.',
    screens: [
      {
        id: 'reflection',
        label: '1. Yansıma Yasası',
        icon: '🔦',
        kicker: 'IŞIN VE AÇI ANALİZİ',
        desc: 'Gelme açısı ile yansıma açısının eşitliğini, normal doğrusunu ve lazer demetini ayna üzerinde bağımsız, berrak bir düzenekte inceleyin.'
      },
      {
        id: 'image',
        label: '2. Görüntü Oluşumu',
        icon: '🕯️',
        kicker: 'SİMETRİ VE SANAL GÖRÜNTÜ',
        desc: 'Mum cismini hareket ettirerek ayna arkasındaki sanal görüntünün simetrisini, boy eşitliğini ve ışın uzantılarını keşfedin.'
      },
      {
        id: 'combined',
        label: '3. Birleşik Düzenek',
        icon: '🔬',
        kicker: 'TÜM DÜZENEK',
        desc: 'Lazer yansıması ve mum görüntüsünü aynı optik bank üzerinde eş zamanlı gözlemleyin.'
      }
    ],
    steps: [
      'Ekran seçici üzerinden "1. Yansıma Yasası" veya "2. Görüntü Oluşumu" modlarından birini seçerek deneye başlayın.',
      'Yansıma modunda gelme açısını değiştirerek lazer ışınının ayna merkezine düşüp aynı açıyla yansıdığını gözlemleyin.',
      'Görüntü modunda cisim mumunu aynaya yaklaştırıp uzaklaştırarak sanal görüntünün daima ayna arkasında eşit uzaklıkta ve aynı boyda oluştuğunu doğrulayın.'
    ],
    misconception: 'Görüntünün ayna yüzeyinin üzerinde oluştuğu sanılır. Oysa sanal görüntü ayna yüzeyinde değil, aynanın arkasında cismin simetriğinde algılanır.',
    boundary: 'Ayna ideal düzlem ve %100 yansıtıcı kabul edilir; geometrik optik yaklaşımı geçerlidir.',
    legend: [
      { screen: 'reflection', color: PALETTE.red, label: 'Lazer Işını' },
      { screen: 'reflection', color: PALETTE.amber, label: 'Gelme Açısı' },
      { screen: 'reflection', color: PALETTE.emerald, label: 'Yansıma Açısı' },
      { screen: 'image', color: PALETTE.amber, label: 'Cisim' },
      { screen: 'image', color: PALETTE.violet, label: 'Sanal Görüntü' },
      { screen: 'image', color: PALETTE.cyan, label: 'Yansıyan Işınlar' }
    ],
    controls: [
      { id: 'thetaI', screen: 'reflection', label: 'Gelme Açısı', min: 5, max: 75, step: 1, default: 35, unit: '°' },
      { id: 'dObj', screen: 'image', label: 'Cisim Uzaklığı', min: 1.0, max: 4.5, step: 0.1, default: 2.8, unit: 'm' },
      { id: 'hObj', screen: 'image', label: 'Cisim Boyu', min: 0.6, max: 2.2, step: 0.1, default: 1.5, unit: 'm' }
    ],
    presets: [
      { screen: 'reflection', label: '45° Yansıma', values: { thetaI: 45 } },
      { screen: 'reflection', label: '15° Dar Açı', values: { thetaI: 15 } },
      { screen: 'reflection', label: '65° Geniş Açı', values: { thetaI: 65 } },
      { screen: 'image', label: 'Yakın Cisim (1.4 m)', values: { dObj: 1.4, hObj: 1.4 } },
      { screen: 'image', label: 'Orta Mesafe (2.8 m)', values: { dObj: 2.8, hObj: 1.5 } },
      { screen: 'image', label: 'Uzak Cisim (4.0 m)', values: { dObj: 4.0, hObj: 1.8 } }
    ],
    probe: {
      question: 'Düzlem aynaya 2.5 m uzaklıkta duran bir kişi aynaya 0.8 m yaklaşırsa, kendisi ile sanal görüntüsü arasındaki uzaklık kaç metre olur?',
      options: ['1.7 m', '2.5 m', '3.4 m', '5.0 m'],
      correct: 2,
      explanation: 'Kişinin aynaya olan yeni uzaklığı 1.7 m olur. Görüntü de ayna arkasında 1.7 m uzakta olacağından aralarındaki toplam mesafe 3.4 m\'dir.'
    },
    init() {},
    update() {},
    render2D(lab, st) {
      const ctx = lab.ctx;
      const c = lab.colors;
      const screen = st.activeScreen || 'reflection';
      const showReflection = screen === 'reflection' || screen === 'combined';
      const showImage = screen === 'image' || screen === 'combined';
      const beamHeight = 4.2 * Math.sin(deg2rad(st.thetaI));
      lab.setView(0, 0.05, 12.0, 'm', showReflection ? Math.max(6.6, 2 * beamHeight + 0.7) : 6.6);

      // Optical bench rail at bottom
      lab.drawLabBench(-2.55, -5.8, 5.8, { thickness: 0.34, ticks: true });

      // Optical axis / Normal at y = 0
      const pNL = lab.toScreen(-5.8, 0);
      const pNR = lab.toScreen(5.8, 0);
      ctx.save();
      ctx.strokeStyle = c.axis;
      ctx.lineWidth = 1.5;
      ctx.setLineDash([7, 5]);
      ctx.beginPath();
      ctx.moveTo(pNL.x, pNL.y);
      ctx.lineTo(pNR.x, pNR.y);
      ctx.stroke();
      ctx.restore();
      lab.queueLabel('Normal', -4.8, 0.25, { color: c.textMuted });

      // Photorealistic Vertical Plane Mirror at x = 0 with silvered glass & optical rail carrier
      lab.drawPhotorealisticMirror(0, 0.24, 5.3, 'plane', { benchY: -2.55 });

      // 1. REFLECTION SCREEN (Laser Beam, Incidence & Reflection Angles, Protractor)
      if (showReflection) {
        const rad = deg2rad(st.thetaI || 35);
        const rayLen = 4.2;
        const srcX = -rayLen * Math.cos(rad);
        const srcY = rayLen * Math.sin(rad);
        const refX = -rayLen * Math.cos(rad);
        const refY = -rayLen * Math.sin(rad);

        // Incident & reflected laser rays
        lab.drawLightRay(srcX, srcY, 0, 0, { color: PALETTE.red, chevron: true });
        lab.drawLightRay(0, 0, refX, refY, { color: PALETTE.red, chevron: true });

        // Anodized laser diode emitter housing at (srcX, srcY) aimed at (0, 0)
        lab.drawLaserHousing(srcX, srcY, Math.atan2(-srcY, -srcX), PALETTE.red);

        // Angle arcs theta_i and theta_r
        lab.drawAngleArc(0, 0, 1.25, Math.PI - rad, Math.PI, `θ_i = ${Math.round(st.thetaI)}°`, PALETTE.amber);
        lab.drawAngleArc(0, 0, 1.25, Math.PI, Math.PI + rad, `θ_r = ${Math.round(st.thetaI)}°`, PALETTE.emerald);

        // Direct drag handle on laser emitter housing to rotate incidence angle thetaI
        lab.registerHandle('laser_aim', srcX, srcY, (wx, wy) => {
          const angle = Math.atan2(wy, -wx) * 180 / Math.PI;
          st.thetaI = Math.round(clamp(angle, 5, 75));
          if (st.syncUI) st.syncUI();
        }, { radius: 18, color: PALETTE.red, hint: 'Lazer Açısı' });

      }

      // 2. IMAGE FORMATION SCREEN (Glowing Candle, Virtual Candle, Clean Symmetric Rays)
      if (showImage) {
        const dObj = st.dObj || 2.8;
        const hObj = st.hObj || 1.5;
        const xObj = -dObj;
        const xImg = dObj;

        // Glowing wax candle object at -dObj and ethereal Virtual Image at +dObj
        drawOpticalArrow(lab, xObj, hObj, { color: PALETTE.amber, label: 'Cisim', benchY: -2.55, time: st.t || 0 });
        drawOpticalArrow(lab, xImg, hObj, { color: PALETTE.violet, dashed: true, label: 'Sanal Görüntü', time: st.t || 0 });

        // Image-forming rays from object tip to mirror and virtual extensions to image tip
        // Ray 1 hits the optical center. Its dashed extension points toward the image tip.
        const midY = 0;
        lab.drawLightRay(xObj, hObj, 0, midY, { color: PALETTE.cyan, chevron: true });
        // Reflected ray symmetrical downwards
        const slope = hObj / dObj;
        lab.drawLightRay(0, midY, -dObj * 0.95, -slope * dObj * 0.95, { color: PALETTE.cyan, chevron: true });
        lab.drawLightRay(0, midY, xImg, hObj, { color: PALETTE.violet, dashed: true });

        // Ray 2 hits the upper half of the mirror
        const midY2 = hObj * 0.5;
        lab.drawLightRay(xObj, hObj, 0, midY2, { color: PALETTE.amber, chevron: true });
        const slope2 = (hObj - midY2) / dObj;
        lab.drawLightRay(0, midY2, -dObj * 0.95, midY2 - slope2 * dObj * 0.95, { color: PALETTE.amber, chevron: true });
        lab.drawLightRay(0, midY2, xImg, hObj, { color: PALETTE.violet, dashed: true });

        // Drag handle on object tip (adjusts object distance dObj and object height hObj)
        lab.registerHandle('obj', xObj, hObj, (wx, wy) => {
          st.dObj = Number(clamp(-wx, 1.0, 4.5).toFixed(1));
          st.hObj = Number(clamp(wy, 0.6, 2.2).toFixed(1));
          if (st.syncUI) st.syncUI();
        }, { radius: 16, color: PALETTE.amber, hint: 'Cisim' });

      }
    },
    measure(st) {
      const screen = st.activeScreen || 'reflection';
      const thetaI = st.thetaI || 35;
      const dObj = st.dObj || 2.8;
      const hObj = st.hObj || 1.5;

      if (screen === 'reflection') {
        return {
          metrics: [
            { label: 'Gelme Açısı', value: fmt(thetaI, 0), unit: '°' },
            { label: 'Yansıma Açısı', value: fmt(thetaI, 0), unit: '°' },
            { label: 'Normal Açısı', value: '90', unit: '°' },
            { label: 'Açı Durumu', value: 'Eşit Açılar', unit: '' }
          ],
          headers: ['θ_i (°)', 'θ_r (°)', 'Durum'],
          row: [fmt(thetaI, 0), fmt(thetaI, 0), 'Eşit Açılar'],
          plot: {
            title: 'Yansıma – Gelme Açısı',
            xLabel: 'θ_i (°)',
            yLabel: 'θ_r (°)',
            xMin: 0,
            xMax: 80,
            yMin: 0,
            yMax: 80,
            color: PALETTE.red,
            curveFn: (ang) => ang,
            point: { x: thetaI, y: thetaI }
          }
        };
      } else if (screen === 'image') {
        return {
          metrics: [
            { label: 'Cisim Uzaklığı', value: fmt(dObj, 2), unit: 'm' },
            { label: 'Görüntü Uzaklığı', value: fmt(dObj, 2), unit: 'm' },
            { label: 'Cisim / Görüntü', value: `${fmt(hObj, 2)} / ${fmt(hObj, 2)}`, unit: 'm' },
            { label: 'Görüntü Niteliği', value: 'Sanal, Düz, 1×', unit: '' }
          ],
          headers: ['d_o (m)', 'd_i (m)', 'h_o (m)', 'h_i (m)', 'Büyütme'],
          row: [fmt(dObj, 2), fmt(dObj, 2), fmt(hObj, 2), fmt(hObj, 2), '1.00× (Aynı Boy)'],
          plot: {
            title: 'Görüntü – Cisim Uzaklığı',
            xLabel: 'd_o (m)',
            yLabel: 'd_i (m)',
            xMin: 0.5,
            xMax: 5.0,
            yMin: 0.5,
            yMax: 5.0,
            color: PALETTE.violet,
            curveFn: (d) => d,
            point: { x: dObj, y: dObj }
          }
        };
      } else {
        return {
          metrics: [
            { label: 'Gelme / Yansıma', value: `${fmt(thetaI, 0)}° / ${fmt(thetaI, 0)}°`, unit: '' },
            { label: 'Cisim Uzaklığı', value: fmt(dObj, 2), unit: 'm' },
            { label: 'Görüntü Uzaklığı', value: fmt(dObj, 2), unit: 'm' },
            { label: 'Görüntü Niteliği', value: 'Sanal, Düz, 1×', unit: '' }
          ],
          headers: ['θ_i (°)', 'θ_r (°)', 'd_o (m)', 'd_i (m)', 'h_o (m)', 'h_i (m)'],
          row: [fmt(thetaI, 0), fmt(thetaI, 0), fmt(dObj, 2), fmt(dObj, 2), fmt(hObj, 2), fmt(hObj, 2)],
          plot: {
            title: 'Yansıma – Gelme Açısı',
            xLabel: 'θ_i (°)',
            yLabel: 'θ_r (°)',
            xMin: 0,
            xMax: 80,
            yMin: 0,
            yMax: 80,
            color: PALETTE.red,
            curveFn: (ang) => ang,
            point: { x: thetaI, y: thetaI }
          }
        };
      }
    }
  },

  /* =========================================================================
   * FİZ.11.3.4 — Küresel Aynalarda (Çukur / Tümsek) Özel Işınlar ve Görüntü
   * ========================================================================= */
  {
    code: 'FİZ.11.3.4',
    grade: 11,
    theme: 'Optik',
    mode: '2d',
    supports3D: true,
    title: 'Küresel Aynalar ve Görüntü',
    skill: 'Optik Modelleme',
    outcome: 'Çukur ve tümsek aynalarda özel ışınları kullanarak görüntünün yerini, boyunu ve gerçek/sanal niteliğini belirler.',
    context: 'Teleskop aynaları, makyaj aynası (çukur) ve araç yan aynası (tümsek) görüntü oluşumu.',
    screens: [
      {
        id: 'rays',
        label: '1. Özel Işınlar',
        icon: '🔦',
        kicker: 'IŞIN DİYAGRAMLARI',
        desc: 'Çukur ve tümsek aynalarda asal eksene paralel, odaktan geçen ve tepe noktasına gelen özel ışınların berrak yansıma kurallarını inceleyin.'
      },
      {
        id: 'image',
        label: '2. Görüntü Oluşumu',
        icon: '🕯️',
        kicker: 'GERÇEK / SANAL GÖRÜNTÜ',
        desc: 'Mumu M (merkez) dışından F (odak) noktasına ve ayna önüne sürükleyerek gerçek-ters ve sanal-düz görüntü oluşumunu keşfedin.'
      },
      {
        id: 'combined',
        label: '3. Birleşik Düzenek',
        icon: '🔬',
        kicker: 'TÜM DÜZENEK',
        desc: 'Özel ışınları ve cisim-görüntü oluşumunu aynı optik bank üzerinde eş zamanlı gözlemleyin.'
      }
    ],
    steps: [
      'Ekran seçici üzerinden "1. Özel Işınlar" veya "2. Görüntü Oluşumu" modunu seçerek başlayın.',
      'Özel ışınlar modunda paralel gelen ışınların odakta (F) toplandığını veya uzantılarının sanal odaktan dağıldığını inceleyin.',
      'Görüntü modunda mumu fareyle sürükleyerek M dışından F odağına ve F ile ayna arasına getirin; ters gerçek görüntüden düz sanal görüntüye geçişi doğrulayın.'
    ],
    misconception: 'Çukur aynanın her zaman büyütülmüş ve düz görüntü verdiği sanılır. Oysa cisim odak dışındayken (d_o > f) çukur ayna gerçek ve ters görüntü oluşturur.',
    boundary: 'Paraksiyel (ince açıklık) yaklaşımı geçerlidir; küresel sapma ihmal edilir.',
    legend: [
      { screen: 'rays', color: PALETTE.red, label: 'Paralel Işınlar' },
      { screen: 'rays', color: PALETTE.cyan, label: 'Odak Noktası' },
      { screen: 'rays', color: PALETTE.blue, label: 'Eğrilik Merkezi' },
      { screen: 'image', color: PALETTE.amber, label: 'Cisim' },
      { screen: 'image', color: PALETTE.emerald, label: 'Gerçek Görüntü' },
      { screen: 'image', color: PALETTE.violet, label: 'Sanal Görüntü' }
    ],
    controls: [
      {
        id: 'mirrorType',
        label: 'Ayna Türü',
        type: 'select',
        default: 'concave',
        options: [
          { value: 'concave', label: 'Çukur Ayna' },
          { value: 'convex', label: 'Tümsek Ayna' }
        ]
      },
      { id: 'f', label: 'Odak Uzaklığı', min: 1.0, max: 3.2, step: 0.2, default: 2.0, unit: 'm' },
      { id: 'rayH', screen: 'rays', label: 'Işın Açıklığı', min: 0.5, max: 2.2, step: 0.1, default: 1.5, unit: 'm' },
      { id: 'dObj', screen: 'image', label: 'Cisim Uzaklığı', min: 0.6, max: 6.8, step: 0.2, default: 4.8, unit: 'm' },
      { id: 'hObj', screen: 'image', label: 'Cisim Boyu', min: 0.5, max: 2.0, step: 0.1, default: 1.3, unit: 'm' }
    ],
    presets: [
      { screen: 'rays', label: 'Çukur: Paralel → Odak', values: { mirrorType: 'concave', f: 2.0, rayH: 1.5 } },
      { screen: 'rays', label: 'Tümsek: Paralel Işın', values: { mirrorType: 'convex', f: 2.2, rayH: 1.6 } },
      { screen: 'image', label: 'Çukur: Merkez Dışı', values: { mirrorType: 'concave', f: 2.0, dObj: 5.4, hObj: 1.3 } },
      { screen: 'image', label: 'Çukur: Odak–Merkez', values: { mirrorType: 'concave', f: 2.0, dObj: 3.0, hObj: 1.2 } },
      { screen: 'image', label: 'Çukur: Odak İçi', values: { mirrorType: 'concave', f: 2.2, dObj: 1.3, hObj: 1.1 } },
      { screen: 'image', label: 'Tümsek Ayna', values: { mirrorType: 'convex', f: 2.2, dObj: 3.6, hObj: 1.5 } }
    ],
    probe: {
      question: 'Odak uzaklığı f olan bir çukur aynanın önüne yerleştirilen cismin görüntüsünün SANAL ve DÜZ oluşması için cisim nereye konulmalıdır?',
      options: [
        'Merkez (M) dışına (d_o > 2f)',
        'Odak ile Merkez arasına (f < d_o < 2f)',
        'Odak ile Tepe noktası arasına (d_o < f)',
        'Tam Merkez noktasına (d_o = 2f)'
      ],
      correct: 2,
      explanation: 'Cisim odak ile tepe noktası arasındayken yansıyan ışınlar aynanın önünde kesişmez; ayna arkasındaki uzantıları kesişerek sanal, düz ve büyük görüntü oluşturur.'
    },
    init() {},
    update() {},
    render2D(lab, st) {
      lab.setView(-0.8, 0, 14.5);
      const ctx = lab.ctx;
      const c = lab.colors;
      const screen = st.activeScreen || 'rays';
      const showRays = screen === 'rays' || screen === 'combined';
      const showImage = screen === 'image' || screen === 'combined';

      const isConcave = st.mirrorType === 'concave';
      const fEff = isConcave ? st.f : -st.f;
      const dObj = st.dObj || 4.8;
      const hObj = st.hObj || 1.3;
      const opt = solveOptics(fEff, dObj, hObj);

      // Graduated optical bench rail & precision sliding mirror carrier
      lab.drawLabBench(-3.0, -7.8, 6.5, { thickness: 0.38, ticks: true });
      drawOpticalBenchMount(lab, 0, -2.72, -3.0, { stemW: 7, riderW: 30 });

      // Optical axis
      const pL = lab.toScreen(-7.8, 0);
      const pR = lab.toScreen(6.5, 0);
      ctx.save();
      ctx.strokeStyle = c.axis;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(pL.x, pL.y);
      ctx.lineTo(pR.x, pR.y);
      ctx.stroke();
      ctx.restore();

      // Photorealistic silvered spherical mirror with dielectric sheen, brass thumb screw & optical bench mount
      lab.drawPhotorealisticMirror(0, 0, 5.5, isConcave ? 'concave' : 'convex', { benchY: -3.0 });

      // Focal F & Center M points
      const fx = isConcave ? -st.f : st.f;
      drawFocalPoint(lab, fx, 'F', PALETTE.cyan);
      drawFocalPoint(lab, fx * 2, 'M', PALETTE.blue);

      // Direct drag handle on focal point F to adjust focal length f and radius R = 2f
      lab.registerHandle('focal_point', fx, 0, (wx) => {
        const newF = clamp(Math.abs(wx), 1.0, 3.2);
        st.f = Number(newF.toFixed(1));
        if (st.syncUI) st.syncUI();
      }, { radius: 14, color: PALETTE.cyan, hint: 'F Odağı' });

      // 1. RAYS SCREEN (Clean Parallel Beam Focusing or Diverging — also shown in combined mode)
      if (showRays) {
        const ySpan = st.rayH || 1.5;
        const heights = [ySpan, ySpan * 0.5, -ySpan * 0.5, -ySpan];

        heights.forEach((yh) => {
          // Incident ray parallel to axis from left
          lab.drawLightRay(-7.4, yh, 0, yh, { color: PALETTE.red, chevron: true });

          if (isConcave) {
            // Reflects through focus (-f, 0)
            const dx = -st.f;
            const dy = -yh;
            const tEnd = 6.8 / Math.max(0.4, Math.abs(dx));
            lab.drawLightRay(0, yh, dx * tEnd, yh + dy * tEnd, { color: PALETTE.red, chevron: true });
          } else {
            // Diverges away from virtual focus (+f, 0)
            const dx = -st.f;
            const dy = yh;
            const tEnd = 5.6 / Math.max(0.4, Math.abs(dx));
            lab.drawLightRay(0, yh, dx * tEnd, yh + dy * tEnd, { color: PALETTE.red, chevron: true });
            lab.drawLightRay(0, yh, st.f, 0, { color: PALETTE.violet, dashed: true });
          }
        });

        // Drag handle on top incident ray to adjust aperture
        lab.registerHandle('ray_aperture', -5.2, ySpan, (wx, wy) => {
          st.rayH = Number(clamp(Math.abs(wy), 0.5, 2.2).toFixed(2));
          if (st.syncUI) st.syncUI();
        }, { radius: 14, color: PALETTE.red, hint: 'Işın Yüksekliği' });

        lab.queueLabel(
          isConcave
            ? `Çukur Ayna: Işınlar odakta (F = ${fmt(st.f, 1)} m) toplanır`
            : `Tümsek Ayna: Işınlar sanal odaktan dağılır`,
          0, 3.2, { color: PALETTE.red, center: true, size: 13, bold: true }
        );
      }

      // 2. IMAGE SCREEN (Candle Object, Real/Virtual Image & Principal Rays)
      if (showImage) {
        // Glowing wax candle object at x = -dObj
        const xObj = -dObj;
        const yObj = hObj;
        drawOpticalArrow(lab, xObj, yObj, { color: PALETTE.amber, label: 'Cisim', benchY: -3.0, time: st.t || 0 });

        // 3 Principal Rays (paraxial mirror plane at x = 0)
        const xImg = opt.atFocus ? null : -opt.dImg; // Real image has dImg > 0 -> left of mirror (-dImg)
        const yImg = opt.atFocus ? null : opt.hImg;

        // Ray 1: Parallel to axis -> reflects through F (concave) or away from F (convex)
        lab.drawLightRay(xObj, yObj, 0, yObj, { color: PALETTE.red });
        if (isConcave) {
          const dx1 = -st.f;
          const dy1 = -yObj;
          const tEnd = 7.4 / Math.max(0.5, Math.abs(dx1));
          lab.drawLightRay(0, yObj, dx1 * tEnd, yObj + dy1 * tEnd, { color: PALETTE.red });
          if (!opt.atFocus && !opt.isReal) {
            const vp = clipRaySegment(0, yObj, xImg, yImg, 0, 6.2, -3.5, 3.5);
            lab.drawLightRay(0, yObj, vp.x, vp.y, { color: PALETTE.violet, dashed: true });
          }
        } else {
          const dx1 = -st.f;
          const dy1 = yObj;
          const tEnd = 5.5 / Math.max(0.5, Math.abs(dx1));
          lab.drawLightRay(0, yObj, dx1 * tEnd, yObj + dy1 * tEnd, { color: PALETTE.red });
          lab.drawLightRay(0, yObj, st.f, 0, { color: PALETTE.violet, dashed: true });
        }

        // Ray 2: To Vertex (0, 0) -> reflects symmetrically
        lab.drawLightRay(xObj, yObj, 0, 0, { color: PALETTE.cyan });
        const slopeV = -yObj / dObj;
        lab.drawLightRay(0, 0, -6.8, -6.8 * -slopeV, { color: PALETTE.cyan });
        if (!opt.atFocus && !opt.isReal) {
          const vp = clipRaySegment(0, 0, xImg, yImg, 0, 6.2, -3.5, 3.5);
          lab.drawLightRay(0, 0, vp.x, vp.y, { color: PALETTE.violet, dashed: true });
        }

        // Ray 3: Through F (concave) or aimed at F (convex) -> reflects parallel
        if (Math.abs(dObj - st.f) > 0.18 || !isConcave) {
          const yHit3 = isConcave
            ? yObj * (-st.f / (dObj - st.f))
            : yObj * (st.f / (dObj + st.f));
          if (Math.abs(yHit3) <= 3.1) {
            lab.drawLightRay(xObj, yObj, 0, yHit3, { color: PALETTE.emerald });
            lab.drawLightRay(0, yHit3, -7.2, yHit3, { color: PALETTE.emerald });
            if (!opt.atFocus && !opt.isReal) {
              lab.drawLightRay(0, yHit3, clamp(xImg, 0, 6.2), yHit3, { color: PALETTE.violet, dashed: true });
            }
          }
        }

        // Image arrow
        if (opt.atFocus) {
          lab.queueLabel('Görüntü Sonsuzda', -3.5, 2.3, { color: PALETTE.violet, size: 13, bold: true });
        } else if (xImg >= -7.4 && xImg <= 6 && Math.abs(yImg) <= 3.2) {
          drawOpticalArrow(lab, xImg, yImg, {
            color: opt.isReal ? PALETTE.emerald : PALETTE.violet,
            dashed: !opt.isReal,
            label: opt.isReal ? 'Gerçek Görüntü' : 'Sanal Görüntü'
          });
        }

        // Draggable handle on object tip (adjusts dObj and hObj)
        lab.registerHandle('obj', xObj, yObj, (wx, wy) => {
          st.dObj = Number(clamp(-wx, 0.6, 6.8).toFixed(2));
          st.hObj = Number(clamp(wy, 0.5, 2.0).toFixed(2));
          if (st.syncUI) st.syncUI();
        }, { radius: 16, color: PALETTE.amber, hint: 'Cisim' });

        const desc = opt.atFocus
          ? 'Cisim odakta: Görüntü sonsuzda oluşur'
          : `${opt.isReal ? 'Gerçek' : 'Sanal'}, ${opt.isInverted ? 'Ters' : 'Düz'}, Büyütme: ${fmt(Math.abs(opt.magnification), 2)}×`;
        lab.queueLabel(`Görüntü: ${desc}`, 0, 3.2, {
          color: opt.isReal ? PALETTE.emerald : PALETTE.violet,
          center: true,
          size: 13,
          bold: true
        });
      }
    },
    measure(st) {
      const fEff = st.mirrorType === 'concave' ? st.f : -st.f;
      const dObj = st.dObj || 4.8;
      const hObj = st.hObj || 1.3;
      const opt = solveOptics(fEff, dObj, hObj);
      const screen = st.activeScreen || 'rays';
      const kind = opt.atFocus
        ? 'Sonsuzda'
        : `${opt.isReal ? 'Gerçek' : 'Sanal'}, ${opt.isInverted ? 'Ters' : 'Düz'}`;

      if (screen === 'rays') {
        return {
          metrics: [
            { label: 'Ayna Türü', value: st.mirrorType === 'concave' ? 'Çukur (Yakınsak)' : 'Tümsek (Iraksak)', unit: '' },
            { label: 'Odak Uzaklığı', value: fmt(st.f, 2), unit: 'm' },
            { label: 'Eğrilik Yarıçapı', value: fmt(st.f * 2, 2), unit: 'm' },
            { label: 'Işın Yüksekliği', value: fmt(st.rayH || 1.5, 2), unit: 'm' }
          ],
          headers: ['Ayna', 'f (m)', 'R (m)', 'Yansıma Türü'],
          row: [
            st.mirrorType === 'concave' ? 'Çukur' : 'Tümsek',
            fmt(fEff, 1),
            fmt(fEff * 2, 1),
            st.mirrorType === 'concave' ? 'Odakta Toplanır' : 'Sanal Odaktan Dağılır'
          ],
          plot: {
            title: 'Yarıçap – Odak Uzaklığı',
            xLabel: 'f (m)',
            yLabel: 'Yarıçap (m)',
            xMin: 0.5,
            xMax: 4.0,
            yMin: 1.0,
            yMax: 8.0,
            color: PALETTE.cyan,
            curveFn: (fVal) => 2 * fVal,
            point: { x: st.f, y: st.f * 2 }
          }
        };
      }

      return {
        metrics: [
          { label: 'Odak / Yarıçap', value: `${fmt(st.f, 2)} / ${fmt(st.f * 2, 2)}`, unit: 'm' },
          { label: 'Görüntü Uzaklığı', value: opt.atFocus ? '∞' : fmt(opt.dImg, 2), unit: opt.atFocus ? '' : 'm' },
          { label: 'Görüntü Boyu', value: opt.atFocus ? '∞' : fmt(Math.abs(opt.hImg), 2), unit: opt.atFocus ? '' : 'm' },
          { label: 'Büyütme', value: opt.atFocus ? '∞' : fmt(opt.magnification, 2), unit: '×' },
          { label: 'Görüntü Türü', value: kind, unit: '' }
        ],
        headers: ['Ayna', 'f (m)', 'd_o (m)', 'd_i (m)', 'm', 'Özellik'],
        row: [
          st.mirrorType === 'concave' ? 'Çukur' : 'Tümsek',
          fmt(fEff, 1),
          fmt(dObj, 2),
          opt.atFocus ? '∞' : fmt(opt.dImg, 2),
          opt.atFocus ? '∞' : fmt(opt.magnification, 2),
          kind
        ],
        plot: {
          title: 'Görüntü – Cisim Uzaklığı',
          xLabel: 'd_o (m)',
          yLabel: 'd_i (m)',
          xMin: 0.5,
          xMax: 7.0,
          yMin: opt.atFocus ? -8 : Math.min(-8, Math.max(-40, Math.floor(opt.dImg * 1.1))),
          yMax: opt.atFocus ? 10 : Math.max(10, Math.min(40, Math.ceil(opt.dImg * 1.1))),
          color: PALETTE.violet,
          curveFn: (d) => Math.abs(d - fEff) < 0.05 ? NaN : (fEff * d) / (d - fEff),
          point: opt.atFocus ? null : { x: dObj, y: opt.dImg }
        }
      };
    },
    setup3D(vp) {
      const THREE = vp.THREE;
      if (!THREE) return {};
      vp.setCamera([0, 3.8, 8.6], [-0.8, 1.0, 0]);
      vp.makeStudioBench(11.4, 2.6, 0);
      const rail = new THREE.Mesh(
        vp.track(new THREE.BoxGeometry(10.8, 0.1, 0.44)),
        vp.pbr ? vp.pbr('darkSteel') : vp.track(new THREE.MeshStandardMaterial({ color: 0x1e293b }))
      );
      rail.position.set(-0.5, 0.05, 0);
      const axis = new THREE.Mesh(
        vp.track(new THREE.CylinderGeometry(0.015, 0.015, 11, 8)),
        vp.track(new THREE.MeshBasicMaterial({ color: 0x64748b }))
      );
      axis.rotation.z = Math.PI / 2;
      axis.position.y = 1.25;
      const mPed = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.08, 0.12, 0.25, 16)), vp.pbr ? vp.pbr('brass') : axis.material);
      mPed.position.set(0, 0.22, 0);
      const mirror = new THREE.Mesh(
        vp.track(new THREE.CylinderGeometry(2.6, 2.6, 2.1, 28, 1, true, -0.52, 1.04)),
        vp.track(new THREE.MeshStandardMaterial({ color: 0x38bdf8, metalness: 0.9, roughness: 0.12, side: THREE.DoubleSide }))
      );
      mirror.rotation.y = Math.PI / 2;
      mirror.position.set(-2.6, 1.25, 0);
      const objBox = new THREE.Mesh(
        vp.track(new THREE.BoxGeometry(0.20, 1.0, 0.20)),
        vp.track(new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.3 }))
      );
      const imgBox = new THREE.Mesh(
        vp.track(new THREE.BoxGeometry(0.20, 1.0, 0.20)),
        vp.track(new THREE.MeshStandardMaterial({ color: 0x10b981, transparent: true, opacity: 0.78 }))
      );
      const rayIn = vp.makeArrow3D(0xf59e0b, 0.022);
      const rayOut = vp.makeArrow3D(0x38bdf8, 0.022);
      if (typeof vp.registerDragHandle3D === 'function') {
        vp.registerDragHandle3D(objBox, {
          id: 'mirrorObjDist',
          controlId: 'dObj',
          label: 'Cisim Uzaklığı (d₀)',
          unit: 'm',
          axis: 'x',
          min: 0.8,
          max: 7.0,
          step: 0.1,
          onDrag: (pt) => clamp(Math.round(-pt.x * 10) / 10, 0.8, 7.0)
        });
      }
      vp.simRoot.add(rail, axis, mPed, mirror, objBox, imgBox);
      return { mirror, objBox, imgBox, rayIn, rayOut };
    },
    update3D(vp, ctx, st) {
      if (!ctx || !ctx.mirror) return;
      const axY = 1.25;
      const isConcave = st.mirrorType === 'concave';
      ctx.mirror.rotation.y = isConcave ? Math.PI / 2 : -Math.PI / 2;
      ctx.mirror.position.x = isConcave ? -2.6 : 2.6;
      const fEff = isConcave ? st.f : -st.f;
      const dObj = st.dObj || 4.8;
      const hObj = st.hObj || 1.3;
      ctx.objBox.scale.y = hObj;
      ctx.objBox.position.set(-dObj, axY + hObj * 0.5, 0);
      const tipY = axY + hObj;
      ctx.rayIn.set([-dObj, tipY, 0], [dObj, 0, 0]);
      const opt = solveOptics(fEff, dObj, hObj);
      if (opt.atFocus) {
        ctx.imgBox.visible = false;
        ctx.rayOut.set([0, tipY, 0], [-5.2, -hObj * (5.2 / Math.max(0.5, st.f)), 0]);
      } else {
        ctx.imgBox.visible = true;
        const xImg = opt.isReal ? -opt.dImg : Math.abs(opt.dImg);
        const hImg = opt.hImg;
        ctx.imgBox.scale.y = Math.max(0.1, Math.abs(hImg));
        ctx.imgBox.position.set(clamp(xImg, -7, 7), axY + hImg * 0.5, 0);
        ctx.imgBox.material.color.setHex(opt.isReal ? 0x10b981 : 0x8b5cf6);
        if (opt.isReal) {
          const xClamped = clamp(xImg, -7, 7);
          const sc = Math.abs(xImg) > 7 ? 7 / Math.abs(xImg) : 1;
          ctx.rayOut.set([0, tipY, 0], [xClamped, (axY + hImg - tipY) * sc, 0]);
        } else {
          const refSlope = isConcave ? -(tipY - axY) / Math.max(0.5, st.f) : (tipY - axY) / Math.max(0.5, st.f);
          ctx.rayOut.set([0, tipY, 0], [-4.2, 4.2 * refSlope, 0]);
        }
      }
    },
    render3D(vp, st) {
      if (!vp._ctx) vp._ctx = this.setup3D(vp, st);
      this.update3D(vp, vp._ctx, st);
    }
  },

  /* =========================================================================
   * FİZ.11.3.5 — Snell Kırılma Yasası, Hartl Diski ve Tam Yansıma
   * ========================================================================= */
  {
    code: 'FİZ.11.3.5',
    grade: 11,
    theme: 'Optik',
    mode: '2d',
    supports3D: true,
    title: 'Snell Yasası ve Tam Yansıma',
    skill: 'Sınır Açısı Analizi',
    outcome: 'Işığın farklı kırıcılık indisli ortamlardan geçişinde kırılma davranışını ve tam yansıma sınır açısını belirler.',
    context: 'Hartl optik diski, fiber optik kablolar ve prizmalarda tam iç yansıma olayı.',
    steps: [
      'Hava (1.00) → Cam (1.50) geçişinde ışının normale yaklaşarak kırıldığını gözlemle.',
      '"Cam → Hava" ön ayarını seçerek çok yoğun ortamdan az yoğun ortama geçişte ışının normalden uzaklaştığını incele.',
      'Gelme açısını sınır açısının üzerine çıkararak kırılan ışının kaybolduğunu ve tam yansıma gerçekleştiğini doğrula.'
    ],
    misconception: 'Tam yansımanın her iki ortam geçişinde de oluşabileceği sanılır. Oysa tam yansıma yalnızca ışın kırıcılık indisi büyük ortamdan küçük ortama geçerken ve gelme açısı sınır açısına ulaştığında gerçekleşir.',
    boundary: 'Tek renkli ışık kabul edilir; renk ayrışması ihmal edilmiştir.',
    legend: [
      { color: PALETTE.red, label: 'Gelen Işın' },
      { color: PALETTE.emerald, label: 'Kırılan Işın' },
      { color: PALETTE.amber, label: 'Yansıyan Işın' }
    ],
    controls: [
      { id: 'thetaI', label: 'Gelme Açısı', min: 0, max: 85, step: 1, default: 35, unit: '°' },
      { id: 'n1', label: '1. Ortam İndisi', min: 1.0, max: 2.0, step: 0.05, default: 1.0, unit: '' },
      { id: 'n2', label: '2. Ortam İndisi', min: 1.0, max: 2.0, step: 0.05, default: 1.5, unit: '' }
    ],
    presets: [
      { label: 'Hava → Cam', values: { thetaI: 40, n1: 1.0, n2: 1.5 } },
      { label: 'Cam → Hava', values: { thetaI: 30, n1: 1.5, n2: 1.0 } },
      { label: 'Tam Yansıma', values: { thetaI: 52, n1: 1.5, n2: 1.0 } },
      { label: 'Su → Hava', values: { thetaI: 45, n1: 1.33, n2: 1.0 } }
    ],
    probe: {
      question: 'Kırıcılık indisi n₁ = 1.50 olan cam ortamından hava ortamına (n₂ = 1.00) gönderilen bir ışık ışını hangi koşulda tam yansımaya uğrar?',
      options: [
        'Gelme açısı 0° olduğunda',
        'Gelme açısı sınır açısı θ_s ≈ 41.8° değerini aştığında',
        'Gelme açısı 41.8°\'den küçük olduğunda',
        'Camdan havaya geçerken tam yansıma olmaz.'
      ],
      correct: 1,
      explanation: 'Camdan havaya geçişte sınır açısı yaklaşık 41.8°\'dir. Gelme açısı bu değeri aştığında ışık ikinci ortama geçemez ve tam yansıma yapar.'
    },
    init() {},
    update() {},
    render2D(lab, st) {
      lab.setView(0, 0, 11.5);
      const ctx = lab.ctx;
      const c = lab.colors;

      const snell = solveSnell(st.n1, st.n2, st.thetaI);
      const p0 = lab.toScreen(0, 0);

      // Top medium (n1) and bottom medium (n2) tinted backdrops
      const alpha1 = clamp((st.n1 - 1.0) * 0.24, 0, 0.28);
      const alpha2 = clamp((st.n2 - 1.0) * 0.24, 0, 0.28);

      ctx.save();
      ctx.fillStyle = `rgba(56, 189, 248, ${alpha1})`;
      ctx.fillRect(0, 0, lab.width, p0.y);
      ctx.fillStyle = `rgba(14, 165, 233, ${alpha2})`;
      ctx.fillRect(0, p0.y, lab.width, lab.height - p0.y);
      ctx.restore();

      // Grounded graduated optical bench rail & pedestal supporting the Hartl disk
      lab.drawLabBench(-3.25, -5.8, 5.8, { thickness: 0.36, ticks: true });
      drawOpticalBenchMount(lab, 0, -2.75, -3.25, { stemW: 10, riderW: 44 });

      ctx.save();
      // Interface horizontal line with specular refractive sheen
      ctx.strokeStyle = c.metal;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(0, p0.y);
      ctx.lineTo(lab.width, p0.y);
      ctx.stroke();

      // Graduated Hartl Protractor Disk centered at (0, 0) with metallic bezel
      const diskR = 2.75 * lab.scale;
      ctx.strokeStyle = lab.isDark ? 'rgba(203, 213, 225, 0.35)' : 'rgba(51, 65, 85, 0.35)';
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.arc(p0.x, p0.y, diskR + 2, 0, Math.PI * 2);
      ctx.stroke();

      // Realistic Borosilicate Glass Half-Cylinder / Prism Optic in the denser medium on the Hartl disk
      const glassR = diskR * 0.84;
      const topDenser = st.n1 > st.n2 + 0.02;
      const botDenser = st.n2 > st.n1 + 0.02;
      if (topDenser || botDenser) {
        ctx.save();
        ctx.beginPath();
        if (botDenser) {
          ctx.arc(p0.x, p0.y, glassR, 0, Math.PI, false);
        } else {
          ctx.arc(p0.x, p0.y, glassR, Math.PI, Math.PI * 2, false);
        }
        ctx.closePath();

        const gGrad = ctx.createLinearGradient(
          p0.x - glassR * 0.7,
          botDenser ? p0.y : p0.y - glassR,
          p0.x + glassR * 0.7,
          botDenser ? p0.y + glassR : p0.y
        );
        gGrad.addColorStop(0, 'rgba(224, 242, 254, 0.34)');
        gGrad.addColorStop(0.45, 'rgba(56, 189, 248, 0.16)');
        gGrad.addColorStop(0.85, 'rgba(14, 165, 233, 0.28)');
        gGrad.addColorStop(1, 'rgba(255, 255, 255, 0.32)');
        ctx.fillStyle = gGrad;
        ctx.fill();

        // Crisp specular glass edge rim
        ctx.strokeStyle = 'rgba(186, 230, 253, 0.82)';
        ctx.lineWidth = 2.0;
        ctx.stroke();

        // Subtle internal glass caustic reflection arc
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.32)';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        if (botDenser) {
          ctx.arc(p0.x, p0.y, glassR * 0.86, Math.PI * 0.62, Math.PI * 0.85, false);
        } else {
          ctx.arc(p0.x, p0.y, glassR * 0.86, -Math.PI * 0.85, -Math.PI * 0.62, false);
        }
        ctx.stroke();
        ctx.restore();
      }

      ctx.strokeStyle = c.axis;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(p0.x, p0.y, diskR, 0, Math.PI * 2);
      ctx.stroke();

      for (let d = 0; d < 360; d += 15) {
        const r = deg2rad(d);
        const major = d % 30 === 0;
        const rIn = diskR - (major ? 10 : 5);
        ctx.beginPath();
        ctx.moveTo(p0.x + Math.cos(r) * rIn, p0.y + Math.sin(r) * rIn);
        ctx.lineTo(p0.x + Math.cos(r) * diskR, p0.y + Math.sin(r) * diskR);
        ctx.stroke();
      }

      // Vertical Normal line
      ctx.strokeStyle = c.axis;
      ctx.lineWidth = 1.6;
      ctx.setLineDash([6, 5]);
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y - diskR - 22);
      ctx.lineTo(p0.x, p0.y + diskR + 22);
      ctx.stroke();
      ctx.restore();

      // Critical angle dashed reference line when n1 > n2
      if (snell.criticalDeg !== null) {
        const cr = deg2rad(snell.criticalDeg);
        lab.drawLightRay(-Math.sin(cr) * 2.9, Math.cos(cr) * 2.9, 0, 0, {
          color: PALETTE.violet,
          dashed: true
        });
        lab.queueLabel('θ_s', -Math.sin(cr) * 2.1, Math.cos(cr) * 2.1, { color: PALETTE.violet });
      }

      // Incident ray from top-left hitting (0, 0)
      const radI = deg2rad(st.thetaI);
      const rayL = 3.4;
      const sx = -Math.sin(radI) * rayL;
      const sy = Math.cos(radI) * rayL;
      lab.drawLightRay(sx, sy, 0, 0, { color: PALETTE.red });

      // Reflected ray to top-right
      const rx = Math.sin(radI) * rayL;
      const ry = Math.cos(radI) * rayL;
      if (snell.isTIR) {
        lab.drawLightRay(0, 0, rx, ry, { color: PALETTE.amber });
        lab.queueLabel('TAM YANSIMA!', 2.3, -1.3, { color: PALETTE.amber });
      } else {
        // Weak partial reflection
        lab.drawLightRay(0, 0, rx * 0.85, ry * 0.85, { color: PALETTE.amber, dashed: true });

        // Crisp main refracted ray into bottom-right medium with directional arrowhead
        const tx = Math.sin(snell.radR) * rayL;
        const ty = -Math.cos(snell.radR) * rayL;
        lab.drawLightRay(0, 0, tx, ty, { color: PALETTE.emerald });
        if (snell.thetaRDeg > 3) {
          lab.drawAngleArc(0, 0, 1.35, -Math.PI / 2, -Math.PI / 2 + snell.radR, 'θ₂', PALETTE.emerald);
        }
      }

      if (st.thetaI > 3) {
        lab.drawAngleArc(0, 0, 1.35, Math.PI / 2, Math.PI / 2 + radI, 'θ₁', PALETTE.red);
      }

      // Anodized laser diode emitter housing aimed at interface origin (0, 0)
      lab.drawLaserHousing(sx, sy, Math.atan2(-sy, -sx), PALETTE.red);

      // Interactive laser emitter drag handle to sweep theta1 directly on canvas
      lab.registerHandle('laser_aim', sx, sy, (wx, wy) => {
        const angle = Math.atan2(-wx, wy) * 180 / Math.PI;
        st.thetaI = Math.round(clamp(angle, 0, 85));
        if (st.syncUI) st.syncUI();
      }, { radius: 18, color: PALETTE.red, hint: 'Açı Sürükle' });

      lab.queueLabel(`n₁ = ${fmt(st.n1, 2)}`, -4.2, 2.2, { color: PALETTE.blue });
      lab.queueLabel(`n₂ = ${fmt(st.n2, 2)}`, -4.2, -2.2, { color: PALETTE.cyan });
    },
    measure(st) {
      const snell = solveSnell(st.n1, st.n2, st.thetaI);

      return {
        metrics: [
          { label: 'Gelme Açısı', value: fmt(st.thetaI, 0), unit: '°' },
          { label: 'Kırılma Açısı', value: snell.isTIR ? 'Tam Yansıma' : fmt(snell.thetaRDeg, 1), unit: snell.isTIR ? '' : '°' },
          { label: 'Sınır Açısı', value: snell.criticalDeg !== null ? fmt(snell.criticalDeg, 1) : 'Yok', unit: snell.criticalDeg !== null ? '°' : '' },
          { label: 'İndis Oranı', value: fmt(st.n1 / st.n2, 2), unit: '' }
        ],
        headers: ['n₁', 'n₂', 'θ₁ (°)', 'θ₂ (°)', 'θ_s (°)', 'Olay'],
        row: [
          fmt(st.n1, 2),
          fmt(st.n2, 2),
          fmt(st.thetaI, 0),
          snell.isTIR ? '—' : fmt(snell.thetaRDeg, 1),
          snell.criticalDeg !== null ? fmt(snell.criticalDeg, 1) : 'Yok',
          snell.isTIR ? 'Tam Yansıma' : 'Kırılma'
        ],
        plot: {
          title: 'Kırılma – Gelme Açısı',
          xLabel: 'θ₁ (°)',
          yLabel: 'θ₂ (°)',
          xMin: 0,
          xMax: 85,
          yMin: 0,
          yMax: 90,
          color: PALETTE.emerald,
          curveFn: (ang) => {
            const r = solveSnell(st.n1, st.n2, ang);
            return r.isTIR ? NaN : r.thetaRDeg;
          },
          point: snell.isTIR ? null : { x: st.thetaI, y: snell.thetaRDeg }
        }
      };
    },
    setup3D(vp) {
      const THREE = vp.THREE;
      if (!THREE) return {};
      vp.setCamera([0, 2.35, 7.6], [0, 1.85, 0]);
      if (typeof vp.makeStudioBench === 'function') vp.makeStudioBench(7.0, 3.2, 0);
      const yMid = 1.95;
      const plinth = new THREE.Mesh(
        vp.track(new THREE.BoxGeometry(6.6, 0.24, 3.35)),
        vp.pbr('darkSteel')
      );
      plinth.position.y = 0.12;
      const med1 = new THREE.Mesh(
        vp.track(new THREE.BoxGeometry(6.4, 1.7, 3.1)),
        vp.track(new THREE.MeshPhysicalMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.14, roughness: 0.15, depthWrite: false }))
      );
      med1.position.y = yMid + 0.85;
      const med2 = new THREE.Mesh(
        vp.track(new THREE.BoxGeometry(6.4, 1.7, 3.1)),
        vp.track(new THREE.MeshPhysicalMaterial({ color: 0x0284c7, transparent: true, opacity: 0.34, roughness: 0.10, depthWrite: false }))
      );
      med2.position.y = yMid - 0.85;
      const normal = new THREE.Mesh(
        vp.track(new THREE.CylinderGeometry(0.014, 0.014, 3.6, 8)),
        vp.track(new THREE.MeshBasicMaterial({ color: 0x94a3b8 }))
      );
      normal.position.y = yMid;
      const incRay = vp.makeArrow3D(0xef4444, 0.020);
      const refRay = vp.makeArrow3D(0xf59e0b, 0.018);
      const trRay = vp.makeArrow3D(0x10b981, 0.020);
      const laserHead = new THREE.Group();
      const brassMat = vp.pbr
        ? vp.pbr('brass')
        : vp.track(new THREE.MeshStandardMaterial({ color: 0xd4a348, metalness: 0.82, roughness: 0.25 }));
      const gripMat = vp.pbr
        ? vp.pbr('darkSteel')
        : vp.track(new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.6, roughness: 0.4 }));
      const emitterMat = vp.track(new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xef4444, emissiveIntensity: 0.85, roughness: 0.2 }));
      const laserBody = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.085, 0.095, 0.34, 18)), brassMat);
      const laserGrip = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.102, 0.102, 0.08, 18)), gripMat);
      laserGrip.position.y = 0.06;
      const laserTip = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.052, 0.062, 0.04, 16)), emitterMat);
      laserTip.position.y = -0.18;
      laserHead.add(laserBody, laserGrip, laserTip);
      if (typeof vp.registerDragHandle3D === 'function') {
        vp.registerDragHandle3D(laserHead, {
          id: 'snellLaserAngle',
          controlId: 'thetaI',
          label: 'Gelme Açısı (θ₁)',
          unit: '°',
          axis: 'xy',
          min: 0,
          max: 85,
          step: 1,
          onDrag: (pt) => clamp(Math.round(rad2deg(Math.atan2(-pt.x, Math.max(0.15, pt.y - yMid)))), 0, 85)
        });
      }
      vp.simRoot.add(plinth, med1, med2, normal, laserHead);
      return { incRay, refRay, trRay, laserHead, yMid };
    },
    update3D(vp, ctx, st) {
      if (!ctx || !ctx.incRay) return;
      const snell = solveSnell(st.n1, st.n2, st.thetaI);
      const t1 = deg2rad(st.thetaI);
      const yMid = ctx.yMid ?? 1.95;
      const L = 1.78;
      const ix = -Math.sin(t1) * L;
      const iy = Math.cos(t1) * L;
      if (ctx.laserHead) {
        ctx.laserHead.position.set(ix, yMid + iy, 0);
        ctx.laserHead.rotation.z = t1;
      }
      ctx.incRay.set([ix, yMid + iy, 0], [-ix, -iy, 0]);
      ctx.refRay.set([0, yMid, 0], [Math.sin(t1) * L, Math.cos(t1) * L, 0]);
      if (snell.isTIR) {
        ctx.trRay.set([0, yMid, 0], [0, 0, 0]);
      } else {
        const t2 = deg2rad(snell.thetaRDeg);
        ctx.trRay.set([0, yMid, 0], [Math.sin(t2) * L, -Math.cos(t2) * L, 0]);
      }
    },
    render3D(vp, st) {
      if (!vp._ctx) vp._ctx = this.setup3D(vp, st);
      this.update3D(vp, vp._ctx, st);
    }
  },

  /* =========================================================================
   * FİZ.11.3.9 — İnce ve Kalın Kenarlı Merceklerde Işın İzleme ve Görüntü
   * ========================================================================= */
  {
    code: 'FİZ.11.3.9',
    grade: 11,
    theme: 'Optik',
    mode: '2d',
    supports3D: true,
    title: 'İnce ve Kalın Kenarlı Mercekler',
    skill: 'Işın İzleme ve Büyütme',
    outcome: 'İnce (yakınsak) ve kalın (ıraksak) kenarlı merceklerde 3 özel ışın ile gerçek ve sanal görüntü oluşumunu analiz eder.',
    context: 'Fotoğraf makinesi objektifi, büyüteç (ince kenarlı) ve miyop gözlüğü (kalın kenarlı) optik sistemleri.',
    steps: [
      'İnce kenarlı mercekte cismi 2F dışından F\'ye yaklaştır; gerçek-ters görüntünün büyüyerek mercekten uzaklaştığını gözlemle.',
      'Cismi F ile mercek arasına (d_o < f) sürükleyerek büyüteç modunda (sanal, düz ve büyük görüntü) ışın uzantılarının kesişimini incele.',
      'Kalın kenarlı merceği seçerek tüm cisim konumlarında görüntünün daima cisim tarafında sanal, düz ve küçük oluştuğunu doğrula.'
    ],
    misconception: 'Merceğin yarısı kapatıldığında görüntünün de yarısının kaybolacağı sanılır. Oysa cismin her noktasından merceğin tüm yüzeyine ışın gittiğinden görüntü tam kalır, yalnızca parlaklığı azalır.',
    boundary: 'İnce mercek ve paraksiyel yaklaşım geçerlidir; renk sapması ihmal edilir.',
    legend: [
      { color: PALETTE.red, label: 'Paralel Işın' },
      { color: PALETTE.cyan, label: 'Merkez Işını' },
      { color: PALETTE.emerald, label: 'Odak Işını' },
      { color: PALETTE.violet, label: 'Sanal Görüntü' }
    ],
    controls: [
      {
        id: 'lensType',
        label: 'Mercek Türü',
        type: 'select',
        default: 'convex',
        options: [
          { value: 'convex', label: 'İnce Kenarlı' },
          { value: 'concave', label: 'Kalın Kenarlı' }
        ]
      },
      { id: 'f', label: 'Odak Uzaklığı', min: 1.0, max: 3.2, step: 0.2, default: 2.0, unit: 'm' },
      { id: 'dObj', label: 'Cisim Uzaklığı', min: 0.6, max: 6.5, step: 0.2, default: 4.4, unit: 'm' },
      { id: 'hObj', label: 'Cisim Boyu', min: 0.5, max: 2.0, step: 0.1, default: 1.3, unit: 'm' }
    ],
    presets: [
      { label: 'Objektif', values: { lensType: 'convex', f: 2.0, dObj: 5.2, hObj: 1.3 } },
      { label: 'Projektör', values: { lensType: 'convex', f: 2.0, dObj: 3.0, hObj: 1.1 } },
      { label: 'Büyüteç', values: { lensType: 'convex', f: 2.2, dObj: 1.3, hObj: 1.0 } },
      { label: 'Kalın Kenarlı', values: { lensType: 'concave', f: 2.2, dObj: 3.6, hObj: 1.5 } }
    ],
    probe: {
      question: 'Odak uzaklığı f = 20 cm olan ince kenarlı bir merceğin 30 cm uzağına konulan cismin görüntüsü merceğin diğer tarafında kaç cm uzakta oluşur?',
      options: ['12 cm', '30 cm', '60 cm', '90 cm'],
      correct: 2,
      explanation: 'İnce kenarlı mercekte 20 cm odak uzaklığı için 30 cm uzağa konulan cismin görüntüsü merceğin diğer tarafında 60 cm uzakta, gerçek ve ters olarak oluşur.'
    },
    init() {},
    update() {},
    render2D(lab, st) {
      lab.setView(0, 0, 14.8);
      const ctx = lab.ctx;
      const c = lab.colors;

      const isConvex = st.lensType === 'convex';
      const fEff = isConvex ? st.f : -st.f;
      const opt = solveOptics(fEff, st.dObj, st.hObj);

      // Graduated optical bench rail & precision sliding lens carrier
      lab.drawLabBench(-3.0, -7.5, 7.5, { thickness: 0.38, ticks: true });
      drawOpticalBenchMount(lab, 0, -2.72, -3.0, { stemW: 7, riderW: 30 });

      // Optical axis
      const pL = lab.toScreen(-7.5, 0);
      const pR = lab.toScreen(7.5, 0);
      ctx.save();
      ctx.strokeStyle = c.axis;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(pL.x, pL.y);
      ctx.lineTo(pR.x, pR.y);
      ctx.stroke();
      ctx.restore();

      // Photorealistic biconvex/biconcave borosilicate glass lens with refractive gradients & specular edge rims
      drawOpticalGlassLens(lab, 0, 0, 5.5, isConvex ? 'convex' : 'concave');

      // Focal markers F and 2F on both sides
      drawFocalPoint(lab, -st.f, 'F', PALETTE.cyan);
      drawFocalPoint(lab, st.f, "F'", PALETTE.cyan);
      drawFocalPoint(lab, -2 * st.f, '2F', PALETTE.blue);
      drawFocalPoint(lab, 2 * st.f, "2F'", PALETTE.blue);

      // Glowing wax candle object at x = -dObj
      const xObj = -st.dObj;
      const yObj = st.hObj;
      drawOpticalArrow(lab, xObj, yObj, { color: PALETTE.amber, label: 'Cisim', benchY: -3.0, time: st.t || 0 });

      // Image position in world coords: real image is on +x side (+dImg), virtual is on -x side (dImg < 0 -> +dImg < 0)
      const xImg = opt.atFocus ? null : opt.dImg;
      const yImg = opt.atFocus ? null : opt.hImg;

      // Ray 1: Parallel to axis -> refracts through right F (convex) or diverges from left F (concave)
      lab.drawLightRay(xObj, yObj, 0, yObj, { color: PALETTE.red });
      if (isConvex) {
        const dx1 = st.f;
        const dy1 = -yObj;
        const tEnd = 7.4 / Math.max(0.5, dx1);
        lab.drawLightRay(0, yObj, dx1 * tEnd, yObj + dy1 * tEnd, { color: PALETTE.red });
        if (!opt.atFocus && !opt.isReal) {
          const vp = clipRaySegment(0, yObj, xImg, yImg, -7.2, 0, -3.5, 3.5);
          lab.drawLightRay(0, yObj, vp.x, vp.y, { color: PALETTE.violet, dashed: true });
        }
      } else {
        const dx1 = st.f;
        const dy1 = yObj;
        const tEnd = 7.2 / Math.max(0.5, dx1);
        lab.drawLightRay(0, yObj, dx1 * tEnd, yObj + dy1 * tEnd, { color: PALETTE.red });
        lab.drawLightRay(0, yObj, -st.f, 0, { color: PALETTE.violet, dashed: true });
      }

      // Ray 2: Through optical center (0, 0) -> straight undeviated
      const slopeC = -yObj / st.dObj;
      lab.drawLightRay(xObj, yObj, 7.2, 7.2 * slopeC, { color: PALETTE.cyan });
      if (!opt.atFocus && !opt.isReal) {
        const vp = clipRaySegment(0, 0, xImg, yImg, -7.2, 0, -3.5, 3.5);
        lab.drawLightRay(0, 0, vp.x, vp.y, { color: PALETTE.violet, dashed: true });
      }

      // Ray 3: Through left F (convex) or aimed at right F (concave) -> refracts parallel
      if (Math.abs(st.dObj - st.f) > 0.18 || !isConvex) {
        const yHit3 = isConvex
          ? yObj * (-st.f / (st.dObj - st.f))
          : yObj * (st.f / (st.dObj + st.f));
        if (Math.abs(yHit3) <= 3.1) {
          lab.drawLightRay(xObj, yObj, 0, yHit3, { color: PALETTE.emerald });
          lab.drawLightRay(0, yHit3, 7.2, yHit3, { color: PALETTE.emerald });
          if (!opt.atFocus && !opt.isReal) {
            lab.drawLightRay(0, yHit3, clamp(xImg, -7.2, 0), yHit3, { color: PALETTE.violet, dashed: true });
          }
        }
      }

      // Image arrow
      if (opt.atFocus) {
        lab.queueLabel('Görüntü Sonsuzda', 3.2, 2.3, { color: PALETTE.violet });
      } else if (Math.abs(xImg) <= 7.2 && Math.abs(yImg) <= 3.2) {
        drawOpticalArrow(lab, xImg, yImg, {
          color: opt.isReal ? PALETTE.emerald : PALETTE.violet,
          dashed: !opt.isReal,
          label: opt.isReal ? 'Gerçek Görüntü' : 'Sanal Görüntü'
        });
      } else {
        lab.queueLabel('Görüntü sahne dışında', 3.2, 2.3, { color: PALETTE.violet });
      }

      // Draggable handle on object tip (candle)
      lab.registerHandle('obj', xObj, yObj, (wx, wy) => {
        st.dObj = Number(clamp(-wx, 0.6, 6.5).toFixed(2));
        st.hObj = Number(clamp(wy, 0.5, 2.0).toFixed(2));
        if (st.syncUI) st.syncUI();
      }, { radius: 16, color: PALETTE.amber, hint: 'Cisim' });

      // Direct drag handle on focal point F to adjust focal length f
      lab.registerHandle('focal_point', -st.f, 0, (wx) => {
        const newF = clamp(Math.abs(wx), 1.0, 3.2);
        st.f = Number(newF.toFixed(1));
        if (st.syncUI) st.syncUI();
      }, { radius: 14, color: PALETTE.cyan, hint: 'F Odağı' });
    },
    measure(st) {
      const fEff = st.lensType === 'convex' ? st.f : -st.f;
      const opt = solveOptics(fEff, st.dObj, st.hObj);
      const kind = opt.atFocus
        ? 'Sonsuzda'
        : `${opt.isReal ? 'Gerçek' : 'Sanal'}, ${opt.isInverted ? 'Ters' : 'Düz'}`;

      return {
        metrics: [
          { label: 'Görüntü Uzaklığı', value: opt.atFocus ? '∞' : fmt(opt.dImg, 2), unit: opt.atFocus ? '' : 'm' },
          { label: 'Görüntü Boyu', value: opt.atFocus ? '∞' : fmt(Math.abs(opt.hImg), 2), unit: opt.atFocus ? '' : 'm' },
          { label: 'Büyütme', value: opt.atFocus ? '∞' : fmt(opt.magnification, 2), unit: '×' },
          { label: 'Görüntü Türü', value: kind, unit: '' }
        ],
        headers: ['Mercek', 'f (m)', 'd_o (m)', 'd_i (m)', 'm', 'Özellik'],
        row: [
          st.lensType === 'convex' ? 'İnce Kenarlı' : 'Kalın Kenarlı',
          fmt(fEff, 1),
          fmt(st.dObj, 2),
          opt.atFocus ? '∞' : fmt(opt.dImg, 2),
          opt.atFocus ? '∞' : fmt(opt.magnification, 2),
          kind
        ],
        plot: {
          title: 'Görüntü – Cisim Uzaklığı',
          xLabel: 'd_o (m)',
          yLabel: 'd_i (m)',
          xMin: 0.5,
          xMax: 7.0,
          yMin: opt.atFocus ? -8 : Math.min(-8, Math.max(-40, Math.floor(opt.dImg * 1.1))),
          yMax: opt.atFocus ? 10 : Math.max(10, Math.min(40, Math.ceil(opt.dImg * 1.1))),
          color: PALETTE.emerald,
          curveFn: (d) => Math.abs(d - fEff) < 0.05 ? NaN : (fEff * d) / (d - fEff),
          point: opt.atFocus ? null : { x: st.dObj, y: opt.dImg }
        }
      };
    },
    setup3D(vp) {
      const THREE = vp.THREE;
      if (!THREE) return {};
      vp.setCamera([0, 4.4, 9.6], [0, 1.85, 0]);
      const axis = new THREE.Mesh(
        vp.track(new THREE.CylinderGeometry(0.02, 0.02, 12, 8)),
        vp.track(new THREE.MeshBasicMaterial({ color: 0x64748b }))
      );
      axis.rotation.z = Math.PI / 2;
      axis.position.y = 1.95;
      const stand = new THREE.Mesh(
        vp.track(new THREE.CylinderGeometry(0.08, 0.14, 1.95, 16)),
        vp.track(new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.6, roughness: 0.35 }))
      );
      stand.position.set(0, 0.975, 0);
      const convexLens = new THREE.Mesh(
        vp.track(new THREE.SphereGeometry(1.45, 28, 22)),
        vp.track(new THREE.MeshStandardMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.45, roughness: 0.08 }))
      );
      convexLens.scale.set(0.18, 1.0, 1.0);
      convexLens.position.y = 1.95;
      const concavePts = [
        new THREE.Vector2(0.06, -1.45), new THREE.Vector2(0.28, -1.45),
        new THREE.Vector2(0.10, 0), new THREE.Vector2(0.28, 1.45), new THREE.Vector2(0.06, 1.45)
      ];
      const concaveLens = new THREE.Mesh(
        vp.track(new THREE.LatheGeometry(concavePts, 28)),
        vp.track(new THREE.MeshStandardMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.45, roughness: 0.08, side: THREE.DoubleSide }))
      );
      concaveLens.position.y = 1.95;
      const objBox = new THREE.Mesh(
        vp.track(new THREE.BoxGeometry(0.22, 1.0, 0.22)),
        vp.track(new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.3 }))
      );
      const imgBox = new THREE.Mesh(
        vp.track(new THREE.BoxGeometry(0.22, 1.0, 0.22)),
        vp.track(new THREE.MeshStandardMaterial({ color: 0x10b981, transparent: true, opacity: 0.78 }))
      );
      const rayIn = vp.makeArrow3D(0xf59e0b, 0.024);
      const rayCenter = vp.makeArrow3D(0x38bdf8, 0.022);
      const rayOut = vp.makeArrow3D(0xef4444, 0.024);
      if (typeof vp.registerDragHandle3D === 'function') {
        vp.registerDragHandle3D(objBox, {
          id: 'lensObjDist',
          controlId: 'dObj',
          label: 'Cisim Uzaklığı (d₀)',
          unit: 'm',
          axis: 'x',
          min: 0.8,
          max: 7.0,
          step: 0.1,
          onDrag: (pt) => clamp(Math.round(-pt.x * 10) / 10, 0.8, 7.0)
        });
      }
      vp.simRoot.add(axis, stand, convexLens, concaveLens, objBox, imgBox);
      return { convexLens, concaveLens, objBox, imgBox, rayIn, rayCenter, rayOut };
    },
    update3D(vp, ctx, st) {
      if (!ctx || !ctx.convexLens) return;
      const axY = 1.95;
      const isConvex = st.lensType === 'convex';
      ctx.convexLens.visible = isConvex;
      ctx.concaveLens.visible = !isConvex;
      const fEff = isConvex ? st.f : -st.f;
      const dObj = st.dObj || 4.4;
      const hObj = st.hObj || 1.3;
      ctx.objBox.scale.y = hObj;
      ctx.objBox.position.set(-dObj, axY + hObj * 0.5, 0);
      const tipY = axY + hObj;
      ctx.rayIn.set([-dObj, tipY, 0], [dObj, 0, 0]);
      const opt = solveOptics(fEff, dObj, hObj);
      if (opt.atFocus) {
        ctx.imgBox.visible = false;
        ctx.rayOut.set([0, tipY, 0], [5.5, -hObj * (5.5 / Math.max(0.5, st.f)), 0]);
        ctx.rayCenter.set([-dObj, tipY, 0], [dObj * 2, -hObj * 2, 0]);
      } else {
        ctx.imgBox.visible = true;
        const xImg = clamp(opt.isReal ? opt.dImg : -Math.abs(opt.dImg), -7, 7);
        const yImgTip = axY + opt.hImg;
        ctx.imgBox.scale.y = Math.max(0.1, Math.abs(opt.hImg));
        ctx.imgBox.position.set(xImg, axY + opt.hImg * 0.5, 0);
        ctx.imgBox.material.color.setHex(opt.isReal ? 0x10b981 : 0x8b5cf6);
        if (opt.isReal) {
          const rScale = opt.dImg > 7 ? 7 / opt.dImg : 1;
          ctx.rayOut.set([0, tipY, 0], [opt.dImg * rScale, (yImgTip - tipY) * rScale, 0]);
          const cDx = opt.dImg + dObj;
          const cDy = yImgTip - tipY;
          const cScale = cDx > 7 + dObj ? (7 + dObj) / cDx : 1;
          ctx.rayCenter.set([-dObj, tipY, 0], [cDx * cScale, cDy * cScale, 0]);
        } else {
          const outSlope = isConvex ? -(tipY - axY) / Math.max(0.5, st.f) : (tipY - axY) / Math.max(0.5, st.f);
          ctx.rayOut.set([0, tipY, 0], [4.0, 4.0 * outSlope, 0]);
          ctx.rayCenter.set([-dObj, tipY, 0], [dObj + 4.0, -(hObj / dObj) * (dObj + 4.0), 0]);
        }
      }
    },
    render3D(vp, st) {
      if (!vp._ctx) vp._ctx = this.setup3D(vp, st);
      this.update3D(vp, vp._ctx, st);
    }
  }
];
