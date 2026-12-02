/**
 * TYMM 10. Sınıf Fizik — 3. Tema: Elektrik
 * Simülasyonlar: FİZ.10.3.3, FİZ.10.3.4-lamba, FİZ.10.3-joule
 */
import { CONST, clamp, fmt } from '../../core/math.js';
import { PALETTE, drawRichText } from '../../core/canvas2d.js';

/** Helper: linear interpolation between two 6-digit hex colors */
function lerpHex(hexA, hexB, t) {
  const u = clamp(t, 0, 1);
  const a = parseInt(hexA.slice(1), 16);
  const b = parseInt(hexB.slice(1), 16);
  const r = Math.round(((a >> 16) & 255) + (((b >> 16) & 255) - ((a >> 16) & 255)) * u);
  const g = Math.round(((a >> 8) & 255) + (((b >> 8) & 255) - ((a >> 8) & 255)) * u);
  const bl = Math.round((a & 255) + ((b & 255) - (a & 255)) * u);
  return `#${((1 << 24) + (r << 16) + (g << 8) + bl).toString(16).slice(1)}`;
}

/** Helper: draw crisp metallic circuit wire polyline */
function drawWire(lab, pts, color = null, width = 3) {
  const ctx = lab.ctx;
  ctx.save();
  ctx.strokeStyle = color || lab.colors.metal;
  ctx.lineWidth = width;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.beginPath();
  pts.forEach(([wx, wy], i) => {
    const p = lab.toScreen(wx, wy);
    if (i === 0) ctx.moveTo(p.x, p.y);
    else ctx.lineTo(p.x, p.y);
  });
  ctx.stroke();
  ctx.restore();
}

function drawConstrictedPipe(lab, left, right, top, bottom, resistance, phase, flowing, color) {
  const { ctx, scale } = lab;
  const a = lab.toScreen(left, top);
  const b = lab.toScreen(right, bottom);
  const center = (a.x + b.x) / 2;
  const bore = scale * 0.255;
  const throat = bore * (0.75 - 0.48 * (resistance - 2) / 10);
  const corner = scale * 0.30;
  const taper = scale * 1.23;
  const neck = scale * 0.38;

  function outline(half, waist) {
    // Both surfaces follow the same path, so the pipe wall and the visible bore narrow together.
    for (const side of [-1, 1]) {
      const leftEdge = a.x + side * half;
      const rightEdge = b.x - side * half;
      const topEdge = a.y + side * half;
      const bottomEdge = b.y - side * half;
      const narrowEdge = a.y + side * waist;
      ctx.moveTo(a.x + corner, topEdge);
      ctx.lineTo(center - taper, topEdge);
      ctx.bezierCurveTo(center - taper * 0.70, topEdge, center - neck * 1.45, narrowEdge, center - neck, narrowEdge);
      ctx.lineTo(center + neck, narrowEdge);
      ctx.bezierCurveTo(center + neck * 1.45, narrowEdge, center + taper * 0.70, topEdge, center + taper, topEdge);
      ctx.lineTo(b.x - corner, topEdge);
      ctx.quadraticCurveTo(rightEdge, topEdge, rightEdge, a.y + corner);
      ctx.lineTo(rightEdge, b.y - corner);
      ctx.quadraticCurveTo(rightEdge, bottomEdge, b.x - corner, bottomEdge);
      ctx.lineTo(a.x + corner, bottomEdge);
      ctx.quadraticCurveTo(leftEdge, bottomEdge, leftEdge, b.y - corner);
      ctx.lineTo(leftEdge, a.y + corner);
      ctx.quadraticCurveTo(leftEdge, topEdge, a.x + corner, topEdge);
      ctx.closePath();
    }
  }

  ctx.save();
  const wall = Math.max(1.2, scale * 0.05);
  ctx.beginPath();
  outline(bore + wall, throat + wall);
  ctx.fillStyle = lab.isDark ? '#a5c6d3' : '#284b5d';
  ctx.fill('evenodd');

  ctx.beginPath();
  outline(bore, throat);
  ctx.clip('evenodd');
  ctx.fillStyle = lab.isDark ? '#165675' : '#8dd2ee';
  ctx.fillRect(a.x - bore, a.y - bore, b.x - a.x + bore * 2, b.y - a.y + bore * 2);
  const sheen = ctx.createLinearGradient(0, a.y - bore, 0, a.y + bore);
  sheen.addColorStop(0, 'rgba(255,255,255,0.64)');
  sheen.addColorStop(0.55, 'rgba(255,255,255,0.10)');
  sheen.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = sheen;
  ctx.fillRect(a.x, a.y - bore, b.x - a.x, bore * 2);
  if (flowing) {
    const centerWorld = (left + right) / 2;
    const taperWorld = taper / scale;
    const neckWorld = neck / scale;
    const topSections = Array.from({ length: 17 }, (_, i) => [
      centerWorld + taperWorld * (i / 8 - 1), top
    ]);
    const loop = [[left, bottom], [left, top], ...topSections, [right, top], [right, bottom], [left, bottom]];
    const areaRatio = (x, y) => {
      if (y !== top) return 1;
      const t = clamp((Math.abs(x - centerWorld) - neckWorld) / (taperWorld - neckWorld), 0, 1);
      const radiusRatio = throat / bore + (1 - throat / bore) * t * t * (3 - 2 * t);
      return radiusRatio ** 2;
    };
    // The same volume per second passes every cross-section. Markers traverse the narrow bore faster.
    drawCurrentDots(lab, loop, phase, 0.52, color, clamp(throat * 0.64, 0.8, 2.8), areaRatio);
  }
  ctx.restore();

  return { x: center, y: a.y, halfWidth: throat + wall };
}

/** Helper: draw glowing current carrier dots moving smoothly along a polyline */
function drawCurrentDots(lab, pts, phase, spacingWorld = 0.85, color = PALETTE.amber, radius = 3.8, travelWeightAt = null) {
  const ctx = lab.ctx;
  // Compute segment lengths
  const segs = [];
  let totalLen = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    const [x1, y1] = pts[i];
    const [x2, y2] = pts[i + 1];
    const distance = Math.hypot(x2 - x1, y2 - y1);
    const len = travelWeightAt ? distance * travelWeightAt((x1 + x2) / 2, (y1 + y2) / 2) : distance;
    if (len > 1e-4) {
      segs.push({ x1, y1, x2, y2, len, start: totalLen });
      totalLen += len;
    }
  }
  if (totalLen < 1e-3) return;

  const offset = ((phase % spacingWorld) + spacingWorld) % spacingWorld;
  ctx.save();
  for (let d = offset; d < totalLen; d += spacingWorld) {
    // Find segment containing d
    for (const s of segs) {
      if (d >= s.start && d <= s.start + s.len) {
        const u = (d - s.start) / s.len;
        const wx = s.x1 + (s.x2 - s.x1) * u;
        const wy = s.y1 + (s.y2 - s.y1) * u;
        const sp = lab.toScreen(wx, wy);

        ctx.fillStyle = color;
        ctx.globalAlpha = 0.28;
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, radius * 1.9, 0, Math.PI * 2);
        ctx.fill();

        ctx.globalAlpha = 0.96;
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, radius, 0, Math.PI * 2);
        ctx.fill();
        break;
      }
    }
  }
  ctx.restore();
}

/** Helper: realistic 3D cylindrical DC battery pack centered at (wx, wy) with red + cap on top, dark − cap on bottom */
function drawBatteryV(lab, wx, wy, voltageLabel, voltageVal = null) {
  const ctx = lab.ctx;
  const pTop = lab.toScreen(wx, wy + 0.72);
  const pBot = lab.toScreen(wx, wy - 0.72);
  const h = Math.max(46, pBot.y - pTop.y);
  const w = Math.max(28, h * 0.50);
  const cx = pTop.x;
  const topY = (pTop.y + pBot.y) * 0.5 - h * 0.5;
  const botY = topY + h;

  ctx.save();
  // Soft drop shadow behind battery body
  ctx.shadowColor = 'rgba(0, 0, 0, 0.30)';
  ctx.shadowBlur = 10;
  ctx.shadowOffsetY = 3;

  // Main cylindrical body (charcoal-black lower casing + metallic copper-gold upper band)
  const bodyGrad = ctx.createLinearGradient(cx - w * 0.5, 0, cx + w * 0.5, 0);
  bodyGrad.addColorStop(0, '#0f172a');
  bodyGrad.addColorStop(0.26, '#334155');
  bodyGrad.addColorStop(0.44, '#475569');
  bodyGrad.addColorStop(0.76, '#1e293b');
  bodyGrad.addColorStop(1, '#09090b');
  ctx.fillStyle = bodyGrad;
  lab._roundRect(ctx, cx - w * 0.5, topY + 6, w, h - 12, 5);
  ctx.fill();
  ctx.shadowColor = 'transparent';

  // Metallic copper-amber upper collar (classic lab cell visual cue)
  const copGrad = ctx.createLinearGradient(cx - w * 0.5, 0, cx + w * 0.5, 0);
  copGrad.addColorStop(0, '#78350f');
  copGrad.addColorStop(0.28, '#f59e0b');
  copGrad.addColorStop(0.48, '#fde68a');
  copGrad.addColorStop(0.8, '#b45309');
  copGrad.addColorStop(1, '#451a03');
  ctx.fillStyle = copGrad;
  ctx.fillRect(cx - w * 0.5 + 1, topY + 7, w - 2, (h - 14) * 0.34);

  // Subtle rim outline
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.28)';
  ctx.lineWidth = 1.2;
  lab._roundRect(ctx, cx - w * 0.5, topY + 6, w, h - 12, 5);
  ctx.stroke();

  // Red (+) terminal cap & brass button contact at top
  const capW = w * 0.52;
  ctx.fillStyle = PALETTE.red;
  lab._roundRect(ctx, cx - capW * 0.5, topY, capW, 8, 2.5);
  ctx.fill();
  ctx.strokeStyle = '#fecaca';
  ctx.lineWidth = 1;
  ctx.stroke();

  // Dark/slate (−) terminal cap at bottom
  ctx.fillStyle = '#1e293b';
  lab._roundRect(ctx, cx - capW * 0.5, botY - 8, capW, 8, 2.5);
  ctx.fill();
  ctx.strokeStyle = PALETTE.blue;
  ctx.lineWidth = 1.2;
  ctx.stroke();

  // Crisp + and − polarity markings on casing
  ctx.font = '800 12px "Inter", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#451a03';
  ctx.fillText('+', cx, topY + 7 + (h - 14) * 0.17);
  ctx.fillStyle = '#93c5fd';
  ctx.fillText('−', cx, botY - 15);

  // Integrated voltage badge on dark lower casing
  if (voltageVal !== null) {
    ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
    lab._roundRect(ctx, cx - w * 0.44, topY + h * 0.46, w * 0.88, 15, 3);
    ctx.fill();
    ctx.fillStyle = '#f8fafc';
    ctx.font = '700 9.5px "JetBrains Mono", monospace';
    ctx.fillText(`${fmt(voltageVal, 0)}V`, cx, topY + h * 0.46 + 7.8);
  }
  ctx.restore();

  if (voltageLabel) {
    lab.queueLabel(voltageLabel, wx - 1.15, wy, { color: PALETTE.red });
  }
}

const RESISTOR_BAND_COLORS = [
  '#18181b', // 0 black
  '#78350f', // 1 brown
  '#dc2626', // 2 red
  '#ea580c', // 3 orange
  '#eab308', // 4 yellow
  '#16a34a', // 5 green
  '#2563eb', // 6 blue
  '#7c3aed', // 7 violet
  '#64748b', // 8 grey
  '#f8fafc'  // 9 white
];

/** Helper: realistic ceramic axial resistor with IEC color bands centered at (wx, wy) */
function drawResistorH(lab, wx, wy, wWorld = 2.0, heatGlow = 0, label = 'R', ohmVal = 10) {
  const ctx = lab.ctx;
  const p1 = lab.toScreen(wx - wWorld * 0.5, wy);
  const p2 = lab.toScreen(wx + wWorld * 0.5, wy);
  const span = p2.x - p1.x;
  const bodyLen = span * 0.72;
  const bodyX = (p1.x + p2.x) * 0.5 - bodyLen * 0.5;
  const bodyH = clamp(span * 0.24, 18, 28);
  const cy = p1.y;

  // Compute authentic 4-band resistor color codes from ohmVal
  const rInt = Math.max(1, Math.round(ohmVal));
  const str = String(rInt);
  let d1 = 1, d2 = 0, mult = 0;
  if (rInt < 10) {
    d1 = 0;
    d2 = rInt;
    mult = 0;
  } else {
    d1 = Number(str[0]) || 1;
    d2 = Number(str[1]) || 0;
    mult = Math.max(0, str.length - 2);
  }
  const bands = [
    RESISTOR_BAND_COLORS[d1 % 10],
    RESISTOR_BAND_COLORS[d2 % 10],
    RESISTOR_BAND_COLORS[mult % 10],
    '#d97706' // gold ±5% tolerance band
  ];

  ctx.save();
  // Tinned metallic axial lead wires
  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.moveTo(p1.x, cy);
  ctx.lineTo(p2.x, cy);
  ctx.stroke();

  // Warm infrared Joule heat glow halo when dissipating power
  if (heatGlow > 0.05) {
    ctx.strokeStyle = PALETTE.orange;
    ctx.globalAlpha = clamp(heatGlow * 0.55, 0, 0.65);
    ctx.lineWidth = bodyH + 14;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(bodyX + 6, cy);
    ctx.lineTo(bodyX + bodyLen - 6, cy);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  // 3D cylindrical tan/beige ceramic resistor body with slight dog-bone end caps
  const cerGrad = ctx.createLinearGradient(0, cy - bodyH * 0.5, 0, cy + bodyH * 0.5);
  cerGrad.addColorStop(0, heatGlow > 0.45 ? '#fed7aa' : '#fef3c7');
  cerGrad.addColorStop(0.28, heatGlow > 0.45 ? '#fdba74' : '#e7d5b5');
  cerGrad.addColorStop(0.75, heatGlow > 0.45 ? '#c2410c' : '#b89f78');
  cerGrad.addColorStop(1, '#785a32');

  ctx.shadowColor = 'rgba(0, 0, 0, 0.28)';
  ctx.shadowBlur = 7;
  ctx.shadowOffsetY = 2;
  ctx.fillStyle = cerGrad;

  // Main ceramic barrel
  lab._roundRect(ctx, bodyX + bodyLen * 0.14, cy - bodyH * 0.42, bodyLen * 0.72, bodyH * 0.84, 3);
  ctx.fill();
  // Bulged ceramic end caps
  lab._roundRect(ctx, bodyX, cy - bodyH * 0.5, bodyLen * 0.22, bodyH, 5);
  ctx.fill();
  lab._roundRect(ctx, bodyX + bodyLen * 0.78, cy - bodyH * 0.5, bodyLen * 0.22, bodyH, 5);
  ctx.fill();
  ctx.shadowColor = 'transparent';

  // Crisp IEC color bands wrapped around resistor barrel
  const bandPositions = [0.22, 0.37, 0.52, 0.74];
  const bandW = Math.max(4, bodyLen * 0.075);
  bandPositions.forEach((pos, idx) => {
    const bx = bodyX + bodyLen * pos;
    const bh = idx === 0 || idx === 3 ? bodyH * 0.92 : bodyH * 0.82;
    ctx.fillStyle = bands[idx];
    ctx.fillRect(bx, cy - bh * 0.5, bandW, bh);
  });

  // Top glossy ceramic specular highlight streak
  ctx.fillStyle = 'rgba(255, 255, 255, 0.38)';
  ctx.fillRect(bodyX + 4, cy - bodyH * 0.36, bodyLen - 8, 2.5);

  // Clean outline
  ctx.strokeStyle = 'rgba(69, 26, 3, 0.45)';
  ctx.lineWidth = 1.2;
  lab._roundRect(ctx, bodyX, cy - bodyH * 0.5, bodyLen, bodyH, 5);
  ctx.stroke();
  ctx.restore();

  if (label) {
    lab.queueLabel(label, wx, wy + 0.78, { color: PALETTE.indigo });
  }
}

/** Helper: circular laboratory meter (A or V) */
function drawMeter(lab, wx, wy, symbol, color, readingText = '') {
  const ctx = lab.ctx;
  const p = lab.toScreen(wx, wy);
  const r = 20;

  ctx.save();
  ctx.fillStyle = lab.colors.pillBg;
  ctx.beginPath();
  ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = color;
  ctx.lineWidth = 2.6;
  ctx.stroke();

  ctx.fillStyle = color;
  ctx.font = '800 15px "Inter", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(symbol, p.x, p.y + 0.5);
  ctx.restore();

  if (readingText) {
    lab.queueLabel(readingText, wx, wy - 0.85, { color });
  }
}

/** Helper: photorealistic incandescent filament lamp mounted in E27 socket whose binding posts sit exactly on the circuit wire (y = wy) */
function drawLamp(lab, wx, wy, powerW, maxRefPower, label = 'L') {
  const norm = clamp(Math.pow(powerW / Math.max(1, maxRefPower), 0.62), 0, 1.2);
  const rW = 0.44;
  // Lift glass bulb above wire so opaque lamp-holder socket & brass binding posts terminate the wire cleanly at y = wy
  lab.drawIncandescentBulb(wx, wy + rW * 1.42, rW, norm, { label });
}

export const GRADE10_ELECTRICITY = [
  {
    code: 'FİZ.10.3.1',
    grade: 10,
    theme: 'Elektrik',
    mode: '2d',
    supports3D: false,
    title: 'Basit Devre ve Su Tesisatı',
    skill: 'KB2.16.3 • Analojik Akıl Yürütme',
    outcome: 'Su tesisatıyla benzetim kurarak potansiyel farkı, akım şiddetini ve direnci tanımlar.',
    context: 'Kapalı bir tesisatta pompa, elektrik devresindeki üretece karşılık gelir. Boru daralmasıyla elektriksel direncin, debiyle akım şiddetinin benzerliklerini inceleyin.',
    steps: [
      'Basınç ve potansiyel farkı ayarını artırın. Borudaki su debisiyle devredeki akımın nasıl değiştiğini kaydedin.',
      'Farkı sabit tutup tesisatın ve devrenin akışa karşı gösterdiği direnci artırın. Her iki ölçümü karşılaştırın.',
      'Pompanın basınç farkı, pilin potansiyel farkı oluşturduğunu açıklayın. İki sistemde taşınan niceliklerin ve ölçüm birimlerinin farkını yazın.'
    ],
    misconception: 'Dirençten sonra akımın azaldığı düşünülür. Kararlı, dallanmayan devrede her kesitte aynı akım vardır.',
    boundary: 'Tesisat doğrusal hidrolik dirençle modellenir. Boru çapı şematiktir. Debi ile akımın sayısal ölçekleri karşılaştırma için seçilmiştir.',
    controls: [
      { id: 'drive', label: 'Basınç ve potansiyel farkı', shortLabel: 'Fark', min: 0, max: 12, step: 1, default: 6 },
      { id: 'resistance', label: 'Akış ve devre direnci', shortLabel: 'Direnç', min: 2, max: 12, step: 1, default: 4 }
    ],
    probe: {
      question: 'Kapalı su tesisatında elektriksel potansiyel farka hangi nicelik karşılık gelir?',
      options: ['Borudaki su miktarı', 'Debi', 'Basınç farkı', 'Boru uzunluğu'],
      correct: 2,
      explanation: 'Basınç farkı suyu, potansiyel fark ise elektrik yüklerini hareket ettiren etkidir.'
    },
    init(st) { st.phase = 0; },
    update(st, dt) { st.phase += st.drive / st.resistance * dt; },
    render2D(lab, st) {
      const usableW = lab.width - lab.insets.left - lab.insets.right;
      const usableH = lab.height - lab.insets.top - lab.insets.bottom;
      const stacked = usableW / Math.max(1, usableH) < 1.15;
      lab.setView(0, 0, stacked ? 7.1 : 14.1, '', stacked ? 9.7 : 5.1);
      const { ctx, colors } = lab;
      const water = lab.isDark ? '#67e8f9' : '#075985';
      const electric = lab.isDark ? '#fcd34d' : '#92400e';
      const flow = st.drive / st.resistance;
      const plateW = 6.30;
      const analogies = [
        { hydraulic: true, title: 'Su tesisatı', color: water, symbol: 'Δp', unit: 'kPa', flowUnit: 'L/s' },
        { hydraulic: false, title: 'Elektrik devresi', color: electric, symbol: 'ΔV', unit: 'V', flowUnit: 'A' }
      ];
      for (const [index, apparatus] of analogies.entries()) {
        const { hydraulic, title, color, symbol, unit, flowUnit } = apparatus;
        const x = stacked ? 0 : (index * 2 - 1) * 3.35;
        const y = stacked ? (1 - index * 2) * 2.3 : 0;
        const left = x - 2.1;
        const right = x + 2.1;
        const top = y + 0.68;
        const bottom = y - 0.92;
        lab.drawCircuitPanel(x - plateW / 2, y + 2.05, x + plateW / 2, y - 2.03);
        const loop = [[left, bottom], [left, top], [right, top], [right, bottom], [left, bottom]];

        if (hydraulic) {
          const throat = drawConstrictedPipe(lab, left, right, top, bottom, st.resistance, st.phase, flow > 0, water);
          const guide = lab.toScreen(x, y + 0.98);
          ctx.save();
          ctx.strokeStyle = water;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(throat.x, guide.y);
          ctx.lineTo(throat.x, throat.y - throat.halfWidth - 2);
          if (lab.showLabels && guide.y < throat.y - throat.halfWidth - 2) ctx.stroke();
          ctx.restore();
          const pumpRadius = Math.max(10, lab.scale * 0.34);
          const p = lab.toScreen(left, y - 0.12);
          ctx.save();
          const casing = ctx.createLinearGradient(p.x - pumpRadius, p.y - pumpRadius, p.x + pumpRadius, p.y + pumpRadius);
          casing.addColorStop(0, '#94a3b8');
          casing.addColorStop(0.35, '#dbeafe');
          casing.addColorStop(1, '#334155');
          ctx.fillStyle = casing;
          ctx.strokeStyle = '#334155';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(p.x, p.y, pumpRadius, 0, 2 * Math.PI);
          ctx.fill();
          ctx.stroke();
          ctx.translate(p.x, p.y);
          ctx.rotate(st.phase * 2);
          ctx.strokeStyle = '#0369a1';
          ctx.lineWidth = 2;
          for (let vane = 0; vane < 4; vane++) {
            ctx.rotate(Math.PI / 2);
            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.quadraticCurveTo(pumpRadius * 0.52, -pumpRadius * 0.32, pumpRadius * 0.7, 0);
            ctx.stroke();
          }
          ctx.restore();

        } else {
          drawWire(lab, loop, colors.metal, 6);
          drawWire(lab, loop, '#252d36', 3.5);
          if (flow > 0) drawCurrentDots(lab, loop, st.phase, 0.68, color, 2.3);
          drawBatteryV(lab, left, y - 0.12, '', null);
          drawResistorH(lab, x, top, 1.7, 0, '', st.resistance);
          lab.drawCircuitTerminal(right, top, color);
          lab.drawCircuitTerminal(right, bottom, color);
        }
        lab.queueLabel(title, x, y + 1.66, { color: colors.text, plain: true, bold: true, size: 15 });
        const component = hydraulic ? 'Daralan kesit' : `Direnç ${st.resistance} Ω`;
        lab.queueLabel(component, x, y + 1.15, { color, plain: true });
        lab.queueLabel(hydraulic ? 'Pompa' : 'Üreteç', left + 0.9, y - 0.12, { color: colors.textMuted, plain: true });
        lab.queueLabel(`${symbol} ${fmt(st.drive, 0)} ${unit}`, x - 1.38, y - 1.51, { color, bold: true });
        lab.queueLabel(`${hydraulic ? 'Debi' : 'Akım'} ${fmt(flow)} ${flowUnit}`, x + 1.30, y - 1.51, { color, bold: true });
      }
    },
    measure(st) {
      const flow = st.drive / st.resistance;
      return {
        metrics: [
          { label: 'Basınç farkı', value: fmt(st.drive), unit: 'kPa' },
          { label: 'Su debisi', value: fmt(flow), unit: 'L/s' },
          { label: 'Potansiyel fark', value: fmt(st.drive), unit: 'V' },
          { label: 'Akım', value: fmt(flow), unit: 'A' }
        ],
        headers: ['Δp (kPa)', 'Debi (L/s)', 'V (V)', 'I (A)'],
        row: [st.drive, fmt(flow), st.drive, fmt(flow)]
      };
    }
  },
  {
    code: 'FİZ.10.3.5',
    grade: 10,
    theme: 'Elektrik',
    mode: '2d',
    supports3D: false,
    title: 'Üreteçleri Seri ve Paralel Bağlama',
    skill: 'FBAB8 • Bilimsel Çıkarım Yapma',
    outcome: 'Özdeş üreteçlerin bağlanma türüne göre devre gerilimini, ana kol akımını ve tükenme süresini karşılaştırır.',
    context: 'İki özdeş pilin aynı yük direncini seri ya da paralel bağlantıda nasıl beslediğini karşılaştırın.',
    steps: [
      'Yük sabitken iki pili seri bağlayıp devre gerilimini, ana kol akımını ve çalışma süresini kaydedin.',
      'Pilleri paralel bağlayıp aynı ölçümleri tekrar kaydedin. Bir pilin verdiği akımla ana kol akımını karşılaştırın.',
      'Yük direncini değiştirerek iki bağlantıda tükenme sürelerini yeniden ölçün ve farkı açıklayın.'
    ],
    misconception: 'Paralel bağlanan özdeş pillerin gerilimlerinin toplandığı düşünülür. Paralel bağlantıda kapasite artar, gerilim tek pilinkiyle aynıdır.',
    boundary: 'Piller özdeş ve idealdir. Her pil 1,5 V ve 2 Ah kabul edilir. Gerilim tükenme anına kadar sabittir.',
    controls: [
      { id: 'connection', label: 'Bağlantı', type: 'select', default: 'series', options: [
        { value: 'series', label: 'Seri' }, { value: 'parallel', label: 'Paralel' }
      ] },
      { id: 'R', label: 'Yük direnci', min: 2, max: 20, step: 1, default: 6, unit: 'Ω' }
    ],
    probe: {
      question: 'Aynı yük direnci ile iki özdeş pil hangi bağlantıda daha yüksek gerilim sağlar?',
      options: ['Seri', 'Paralel', 'Her ikisinde eşit', 'Yük direnci olmadan belirlenemez'],
      correct: 0,
      explanation: 'Seri bağlanan ideal, aynı yönlü pillerin gerilimleri toplanır. Paralelde tek pilin gerilimi korunur.'
    },
    init(st) { st.phase = 0; },
    update(st, dt) { st.phase += (st.connection === 'series' ? 3 : 1.5) / st.R * dt; },
    render2D(lab, st) {
      lab.setView(0, 0, 11.3, '', 7.8);
      const { colors } = lab;
      const parallel = st.connection === 'parallel';
      const voltage = parallel ? 1.5 : 3;
      const current = voltage / st.R;
      const branch = parallel ? current / 2 : current;
      const currentColor = lab.isDark ? '#fcd34d' : '#92400e';
      const positive = '#dc2626';
      const negative = '#2563eb';
      const left = -3.4;
      const middle = -1.22;
      const right = 3.22;
      const top = 1.95;
      const bottom = -1.95;
      lab.drawCircuitPanel(-5.05, 3.52, 5.05, -3.57);
      lab.queueLabel(parallel ? 'Paralel bağlantı' : 'Seri bağlantı', 0, 3.05, { color: colors.text, bold: true, size: 15 });

      const loadPath = [[left, top], [right, top], [right, bottom], [left, bottom]];
      drawWire(lab, loadPath, colors.metal, 7);
      drawWire(lab, loadPath, '#253442', 4);
      drawCurrentDots(lab, loadPath, st.phase, 0.73, currentColor, 2.5);

      const pillars = parallel ? [left, middle] : [left];
      for (const x of pillars) {
        const cellPath = [[x, bottom], [x, top]];
        drawWire(lab, cellPath, colors.metal, 7);
        drawWire(lab, cellPath, '#253442', 4);
        drawCurrentDots(lab, cellPath, parallel ? st.phase / 2 : st.phase, 0.73, currentColor, 2.5);
        lab.drawCircuitTerminal(x, top, positive);
        lab.drawCircuitTerminal(x, bottom, negative);
      }
      if (parallel) {
        for (const x of pillars) {
          drawBatteryV(lab, x, 0, '', null);
          lab.queueLabel('1,5 V', x, -1.03, { color: colors.text, bold: true });
        }
        lab.queueLabel(`Pil başına ${fmt(branch, 3)} A`, (left + middle) / 2, -2.5, { color: currentColor });
      } else {
        drawBatteryV(lab, left, 0.94, '', null);
        drawBatteryV(lab, left, -0.94, '', null);
        lab.queueLabel('1,5 V', left + 0.85, 0.89, { color: colors.text, bold: true });
        lab.queueLabel('1,5 V', left + 0.85, -0.99, { color: colors.text, bold: true });
      }
      drawResistorH(lab, 1.07, top, 2.2, 0, '', st.R);
      lab.queueLabel(`Yük ${st.R} Ω`, 1.07, 2.56, { color: colors.text });
      lab.drawAnalogGauge(right, 0, 0.69, current, 1.5, 'I', 'A', currentColor);
      lab.queueLabel(`Yük gerilimi ${fmt(voltage, 1)} V`, 1.66, -2.49, { color: colors.text, bold: true });
      lab.queueLabel(`Tükenme süresi ${fmt(2 / branch, 1)} saat`, 0.9, -3.02, { color: colors.text });
    },
    measure(st) {
      const series = st.connection === 'series';
      const voltage = series ? 3 : 1.5;
      const current = voltage / st.R;
      const cellCurrent = series ? current : current / 2;
      const hours = 2 / cellCurrent;
      return {
        metrics: [
          { label: 'Yük gerilimi', value: fmt(voltage), unit: 'V' },
          { label: 'Ana kol akımı', value: fmt(current), unit: 'A' },
          { label: 'Pil başına akım', value: fmt(cellCurrent, 3), unit: 'A' },
          { label: 'Tükenme süresi', value: fmt(hours), unit: 'saat' }
        ],
        headers: ['Bağlantı', 'R (Ω)', 'V (V)', 'I (A)', 'Süre (saat)'],
        row: [series ? 'Seri' : 'Paralel', st.R, fmt(voltage), fmt(current), fmt(hours)],
        plot: {
          title: 'Tükenme Süresi – Yük Direnci', xLabel: 'Direnç (Ω)', yLabel: 'Süre (saat)',
          xMin: 2, xMax: 20, yMin: 0, yMax: 55, color: PALETTE.emerald,
          curveFn: (resistance) => resistance * (series ? 2 / 3 : 4 / 1.5),
          point: { x: st.R, y: hours }
        }
      };
    }
  },
  /* =========================================================================
   * FİZ.10.3.3 — Elektrik Akımı, Potansiyel Fark ve Ohm Yasası
   * ========================================================================= */
  {
    code: 'FİZ.10.3.3',
    grade: 10,
    theme: 'Elektrik',
    mode: '2d',
    title: 'Elektrik Akımı ve Ohm Yasası',
    inquiryPair: { control: 'V', metric: 'Akım' },
    skill: 'FBAB • Doğrusal İlişki ve Devre Okuma',
    outcome: 'Bir iletkenin uçları arasındaki potansiyel fark (V), üzerinden geçen akım şiddeti (I) ve direnç (R) arasındaki ilişkiyi deneysel verilerle açıklar.',
    context: 'Bir doğru akım devresinde voltmetre ve ampermetre ölçümleriyle Ohm Yasası’nı doğrulamak ve yük taşıyıcılarının sürüklenme hızını gözlemlemek.',
    steps: [
      'Direnci sabit (ör. R = 10 Ω) tutarak gerilimi (V) artırın ve ampermetre (A) okumasının doğrusal arttığını gözlemleyin.',
      'Devre boyunca hareket eden akım noktalarının hızının akım şiddetiyle doğru orantılı olduğunu inceleyin.',
      'Gerilimi sabit tutarak direnci artırın; osiloskoptaki I-V doğrusunun eğiminin nasıl azaldığını analiz edin.'
    ],
    misconception: 'Akım dirençten geçtikten sonra tükenir veya azalır yanılgısı; seri bir devrede akım şiddeti devrenin her noktasında aynıdır (yük korunumu).',
    boundary: 'Omik iletken kabul edilir (sıcaklıkla direnç değişimi ihmal edilir); ampermetre ve voltmetre ideal varsayılır.',
    legend: [
      { color: PALETTE.amber, label: 'Akım Şiddeti' },
      { color: PALETTE.emerald, label: 'Ampermetre' },
      { color: PALETTE.blue, label: 'Voltmetre' },
      { color: PALETTE.indigo, label: 'Direnç' }
    ],
    controls: [
      { id: 'V', label: 'Potansiyel Fark', min: 1, max: 24, step: 0.5, default: 12, unit: 'V' },
      { id: 'R', label: 'Direnç', min: 2, max: 40, step: 1, default: 10, unit: 'Ω' }
    ],
    presets: [
      { label: 'Standart (12 V)', values: { V: 12, R: 10 } },
      { label: 'Yüksek Akım', values: { V: 24, R: 4 } },
      { label: 'Düşük Akım', values: { V: 6, R: 30 } }
    ],
    probe: {
      question: 'Uçları arasındaki potansiyel fark 18 V iken üzerinden 3 A akım geçen omik bir dirence 12 V uygulanırsa akım şiddeti kaç Amper olur?',
      options: ['1 A', '2 A', '3 A', '6 A'],
      correct: 1,
      explanation: 'Omik iletkenin gerilimin akıma oranı (direnci) 18 / 3 = 6 Ω değerinde sabittir. 12 V uygulandığında akım şiddeti 12 / 6 = 2 A olur.'
    },
    init(state) {
      state.phase = 0;
      state.qTotal = 0;
    },
    update(state, dt) {
      const I = state.V / state.R;
      state.phase += I * 0.9 * dt;
      state.qTotal += I * dt;
    },
    render2D(lab, state) {
      lab.setView(0, -0.37, 13.8, '', 10.5);
      const compact = lab.width - lab.insets.left - lab.insets.right < 530;
      const ctx = lab.ctx;
      const c = lab.colors;
      const I = state.V / state.R;
      const P = state.V * I;

      // Laboratory workbench & insulated acrylic circuit breadboard chassis
      lab.drawLabBench(-3.1, -6.4, 6.4, { thickness: 0.30, ticks: false, material: 'steel' });

      lab.drawCircuitPanel(-5.6, compact ? 4.34 : 4.18, 5.6, -3.1);

      // Main rectangular closed loop (conventional current clockwise: battery + top-left -> resistor top -> ammeter right -> switch bottom -> battery -)
      const loopPts = [
        [-4.0, 0.25],
        [-4.0, 1.85],
        [4.0, 1.85],
        [4.0, -2.0],
        [-4.0, -2.0],
        [-4.0, -0.25]
      ];
      drawWire(lab, loopPts, null, 3.4);

      // Voltmeter parallel leads across resistor (-2.25, 1.85) to (2.25, 1.85) via y = 3.55
      const vLeads = [
        [-2.25, 1.85],
        [-2.25, 3.55],
        [2.25, 3.55],
        [2.25, 1.85]
      ];
      drawWire(lab, vLeads, PALETTE.blue, 2.4);

      // Animated current dots along main loop
      drawCurrentDots(lab, loopPts, state.phase, 0.85, PALETTE.amber, compact ? 2.2 : 3.8);

      // Brass binding-post junction nodes for voltmeter & circuit corners
      ctx.save();
      [[-2.25, 1.85], [2.25, 1.85]].forEach(([nx, ny]) => {
        const sp = lab.toScreen(nx, ny);
        ctx.fillStyle = PALETTE.blue;
        ctx.beginPath(); ctx.arc(sp.x, sp.y, 5.2, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.3; ctx.stroke();
      });

      // Closed laboratory knife-switch mounted on bottom rail (-0.75 to 0.75, y = -2.0)
      const swL = lab.toScreen(-0.75, -2.0);
      const swR = lab.toScreen(0.75, -2.0);
      ctx.fillStyle = '#334155';
      lab._roundRect(ctx, swL.x - 8, swL.y - 8, (swR.x - swL.x) + 16, 16, 4);
      ctx.fill();
      ctx.strokeStyle = '#d97706';
      ctx.lineWidth = 3.6;
      ctx.beginPath();
      ctx.moveTo(swL.x, swL.y);
      ctx.lineTo(swR.x, swR.y);
      ctx.stroke();
      for (const sx of [swL.x, swR.x]) {
        ctx.fillStyle = '#fbbf24';
        ctx.beginPath(); ctx.arc(sx, swL.y, 4.2, 0, Math.PI * 2); ctx.fill();
      }

      // Keep measurement readouts outside the conductor paths.
      ctx.restore();
      lab.drawCircuitPanel(-5.6, -3.5, 5.6, compact ? -5.05 : -4.72);
      const left = lab.toScreen(-5.25, -3.5);
      const right = lab.toScreen(5.25, -3.5);
      const line = offset => lab.toScreen(0, -3.5 - offset).y;
      ctx.save();
      ctx.fillStyle = lab.isDark ? '#dcebef' : '#163b47';
      const law = `${fmt(state.V, 1)} V = ${fmt(I, 2)} A × ${state.R} Ω`;
      const energy = `Güç ${fmt(P, 1)} W · Yük ${fmt(state.qTotal, 1)} C`;
      drawRichText(ctx, law, left.x, line(compact ? 0.45 : 0.62), 12, '700', 'left');
      ctx.fillStyle = c.textMuted;
      drawRichText(ctx, energy, compact ? left.x : right.x, line(compact ? 1.12 : 0.62), 11, '600', compact ? 'left' : 'right');
      ctx.restore();

      // Components
      drawBatteryV(lab, -4.0, 0, 'V', state.V);
      drawResistorH(lab, 0, 1.85, 2.7, clamp(P / 80, 0, 1), `R = ${state.R} Ω`, state.R);
      lab.drawAnalogGauge(4.0, 0, 0.80, I, 12, 'A', 'A', PALETTE.emerald, false);
      lab.drawAnalogGauge(0, 3.55, 0.80, state.V, 24, 'V', 'V', PALETTE.blue, false);

      // Direct interactive scrub handle on battery to adjust voltage directly
      lab.registerScrubHandle('battery_v', -4.0, 0, (dx, dy) => {
        state.V = clamp(Math.round((state.V + (dx - dy) * 0.06) * 2) / 2, 1, 24);
        if (state.syncUI) state.syncUI();
      }, { radius: 24, color: PALETTE.amber, hint: `Pil: ${fmt(state.V, 1)}V` });

      // Direct slider handle on resistor to adjust resistance R directly on canvas
      const resNorm = (state.R - 2) / (40 - 2);
      const resHandleX = -1.1 + resNorm * 2.2;
      lab.registerHandle('resistor_slider', resHandleX, 1.85, (wx) => {
        const tVal = clamp((wx - (-1.1)) / 2.2, 0, 1);
        state.R = Math.round(2 + tVal * 38);
        if (state.syncUI) state.syncUI();
      }, { radius: 15, color: PALETTE.indigo, hint: `Sürgü: ${state.R}Ω` });

      // Direction arrow for conventional current I on bottom wire
      lab.drawVector(2.8, -2.55, -1.7, 0, { color: PALETTE.amber, label: 'I (Akım)' });
    },
    measure(state) {
      const I = state.V / state.R;
      const P = state.V * I;
      return {
        metrics: [
          { label: 'Gerilim', value: fmt(state.V, 1), unit: 'V' },
          { label: 'Direnç', value: fmt(state.R, 1), unit: 'Ω' },
          { label: 'İletkenlik', value: fmt(1 / state.R, 3), unit: 'S' },
          { label: 'Akım', value: fmt(I, 2), unit: 'A' },
          { label: 'Güç', value: fmt(P, 2), unit: 'W' },
          { label: 'Geçen Yük', value: fmt(state.qTotal, 1), unit: 'C' }
        ],
        headers: ['V (V)', 'R (Ω)', 'I (A)', 'P (W)', 'q (C)'],
        row: [fmt(state.V, 1), fmt(state.R, 1), fmt(I, 2), fmt(P, 2), fmt(state.qTotal, 1)],
        plot: {
          title: 'Akım - Gerilim Grafiği',
          xLabel: 'V (V)',
          yLabel: 'I (A)',
          xMin: 0,
          xMax: 24,
          yMin: 0,
          yMax: Math.max(4, Math.ceil((24 / state.R) * 1.15)),
          color: PALETTE.amber,
          curveFn: (vv) => vv / state.R,
          point: { x: state.V, y: I }
        }
      };
    }
  },

  /* =========================================================================
   * FİZ.10.3.4-lamba — Seri ve Paralel Direnç Devreleri ve Lamba Parlaklığı
   * ========================================================================= */
  {
    code: 'FİZ.10.3.4-lamba',
    outcomeCode: 'FİZ.10.3.4',
    grade: 10,
    theme: 'Elektrik',
    mode: '2d',
    supports3D: true,
    title: 'Seri-Paralel Lamba Parlaklığı',
    skill: 'FBAB • Devre Topolojisi ve Enerji Paylaşımı',
    outcome: 'Seri ve paralel bağlı direnç/lamba devrelerinde eşdeğer direnç, kol akımları, potansiyel fark paylaşımı ve lamba parlaklıklarını karşılaştırır.',
    context: 'Ev aydınlatmalarında lambaların neden paralel bağlandığını, seri ve paralel bağlı iki lambanın parlaklıklarını ve harcadıkları elektriksel güçleri karşılaştırarak keşfetmek.',
    steps: [
      'Bağlantı modunu "Seri Devre" seçin; iki lambadan da aynı akımın (I_1 = I_2) geçtiğini ve direnci büyük olanın daha parlak yandığını gözlemleyin.',
      'Bağlantı modunu "Paralel Devre" olarak değiştirin; her iki lambanın da tam pil gerilimini (V) aldığını ve direnci küçük olan koldan daha fazla akım geçip daha parlak yandığını inceleyin.',
      'Paralel devrede R_2 direncini değiştirdiğinizde L_1 lambasının parlaklığının değişmediğini doğrulayın.'
    ],
    misconception: 'Seri devrede pilin artı kutbuna daha yakın olan lamba daha parlak yanar yanılgısı; seri devrede akım her yerde eşittir, parlaklık yalnızca lambanın direncine ve üzerinden geçen akıma bağlıdır.',
    boundary: 'Üretecin iç direnci sıfır (ideal gerilim kaynağı) ve lamba filament dirençleri sıcaklıktan bağımsız sabit kabul edilir.',
    legend: [
      { color: PALETTE.amber, label: 'Ana Kol Akımı' },
      { color: PALETTE.cyan, label: '1. Kol Akımı' },
      { color: PALETTE.emerald, label: '2. Kol Akımı' }
    ],
    controls: [
      {
        id: 'conn',
        label: 'Bağlantı Türü',
        type: 'select',
        default: 'series',
        options: [
          { value: 'series', label: 'Seri Devre' },
          { value: 'parallel', label: 'Paralel Devre' }
        ]
      },
      { id: 'V', label: 'Kaynak Gerilimi', min: 4, max: 24, step: 1, default: 12, unit: 'V' },
      { id: 'R1', label: '1. Lamba Direnci', min: 2, max: 24, step: 1, default: 6, unit: 'Ω' },
      { id: 'R2', label: '2. Lamba Direnci', min: 2, max: 24, step: 1, default: 12, unit: 'Ω' }
    ],
    presets: [
      { label: 'Seri Özdeş', values: { conn: 'series', V: 12, R1: 6, R2: 6 } },
      { label: 'Seri Farklı', values: { conn: 'series', V: 16, R1: 4, R2: 12 } },
      { label: 'Paralel Farklı', values: { conn: 'parallel', V: 12, R1: 4, R2: 12 } }
    ],
    probe: {
      question: '12 V gerilimli ideal bir pile paralel bağlanan 4 Ω ve 12 Ω dirençli iki lambanın eşdeğer direnci ve ana kol akımı nedir?',
      options: ['16 Ω ve 0.75 A', '3 Ω ve 4 A', '8 Ω ve 1.5 A', '3 Ω ve 2 A'],
      correct: 1,
      explanation: 'Paralel bağlı kollardan 12 / 4 = 3 A ve 12 / 12 = 1 A akım geçer; ana kol akımı toplam 3 + 1 = 4 A ve eşdeğer direnç 12 / 4 = 3 Ω olur.'
    },
    init(state) {
      state.phMain = 0;
      state.ph1 = 0;
      state.ph2 = 0;
    },
    update(state, dt) {
      const isPar = state.conn === 'parallel';
      const I1 = isPar ? state.V / state.R1 : state.V / (state.R1 + state.R2);
      const I2 = isPar ? state.V / state.R2 : I1;
      const Imain = isPar ? I1 + I2 : I1;
      state.phMain += Imain * 0.75 * dt;
      state.ph1 += I1 * 0.75 * dt;
      state.ph2 += I2 * 0.75 * dt;
    },
    render2D(lab, state) {
      lab.setView(0, -0.43, 13.8, '', 9.5);
      const compact = lab.width - lab.insets.left - lab.insets.right < 530;
      const ctx = lab.ctx;
      const c = lab.colors;
      const isPar = state.conn === 'parallel';

      // Laboratory workbench & insulated test circuit board chassis
      lab.drawLabBench(-3.14, -6.3, 6.3, { thickness: 0.27, ticks: false, material: 'steel' });

      lab.drawCircuitPanel(-6.0, 3.8, 5.8, -3.14);

      let P1 = 0, P2 = 0, V1 = 0, V2 = 0, I1 = 0, I2 = 0, Req = 0;

      if (!isPar) {
        // SERIES CIRCUIT — Wire strictly terminates at bulb socket binding posts (termOff = 0.36 m)
        Req = state.R1 + state.R2;
        I1 = state.V / Req;
        I2 = I1;
        V1 = I1 * state.R1;
        V2 = I2 * state.R2;
        P1 = I1 * I1 * state.R1;
        P2 = I2 * I2 * state.R2;

        const wL = [[-4.6, 0.25], [-4.6, 1.85], [-1.96, 1.85]];
        const wMid = [[-1.24, 1.85], [1.44, 1.85]];
        const wR = [[2.16, 1.85], [4.5, 1.85], [4.5, -1.95], [-4.6, -1.95], [-4.6, -0.25]];

        drawWire(lab, wL, null, 3.2);
        drawWire(lab, wMid, null, 3.2);
        drawWire(lab, wR, null, 3.2);
        drawCurrentDots(lab, wL, state.phMain, 0.85, PALETTE.amber, 3.8);
        drawCurrentDots(lab, wMid, state.phMain, 0.85, PALETTE.amber, 3.8);
        drawCurrentDots(lab, wR, state.phMain, 0.85, PALETTE.amber, 3.8);

        drawBatteryV(lab, -4.6, 0, 'V', state.V);
        drawLamp(lab, -1.6, 1.85, P1, 32, 'L_1');
        drawLamp(lab, 1.8, 1.85, P2, 32, 'L_2');
        lab.drawAnalogGauge(4.5, 0, 0.74, I1, 12, 'A', 'A', PALETTE.emerald, false);

        if (!compact) lab.queueLabel(`V₁=${fmt(V1, 1)}V • P₁=${fmt(P1, 1)}W`, -1.6, 0.92, { color: PALETTE.cyan });
        if (!compact) lab.queueLabel(`V₂=${fmt(V2, 1)}V • P₂=${fmt(P2, 1)}W`, 1.8, 0.92, { color: PALETTE.emerald });
      } else {
        // PARALLEL CIRCUIT — Branch wires terminate cleanly at socket terminals
        Req = (state.R1 * state.R2) / (state.R1 + state.R2);
        I1 = state.V / state.R1;
        I2 = state.V / state.R2;
        const Imain = I1 + I2;
        V1 = state.V;
        V2 = state.V;
        P1 = state.V * I1;
        P2 = state.V * I2;

        const trunkTop = [[-4.8, 0.25], [-4.8, 2.05], [-1.5, 2.05]];
        const trunkBot = [[3.9, -0.25], [3.9, -2.05], [-4.8, -2.05], [-4.8, -0.25]];
        const b1In = [[-1.5, 2.05], [0.79, 2.05]];
        const b1Out = [[1.51, 2.05], [3.9, 2.05], [3.9, -0.25]];
        const b2In = [[-1.5, 2.05], [-1.5, -0.25], [0.79, -0.25]];
        const b2Out = [[1.51, -0.25], [3.9, -0.25]];

        drawWire(lab, trunkTop, null, 3.2);
        drawWire(lab, trunkBot, null, 3.2);
        drawWire(lab, b1In, PALETTE.cyan, 2.8);
        drawWire(lab, b1Out, PALETTE.cyan, 2.8);
        drawWire(lab, b2In, PALETTE.emerald, 2.8);
        drawWire(lab, b2Out, PALETTE.emerald, 2.8);

        drawCurrentDots(lab, trunkTop, state.phMain, 0.8, PALETTE.amber, 4.0);
        drawCurrentDots(lab, trunkBot, state.phMain, 0.8, PALETTE.amber, 4.0);
        drawCurrentDots(lab, b1In, state.ph1, 0.85, PALETTE.cyan, 3.5);
        drawCurrentDots(lab, b1Out, state.ph1, 0.85, PALETTE.cyan, 3.5);
        drawCurrentDots(lab, b2In, state.ph2, 0.85, PALETTE.emerald, 3.5);
        drawCurrentDots(lab, b2Out, state.ph2, 0.85, PALETTE.emerald, 3.5);

        // Brass junction terminal dots
        [[-1.5, 2.05], [3.9, -0.25]].forEach(([nx, ny]) => {
          const sp = lab.toScreen(nx, ny);
          ctx.save();
          ctx.fillStyle = PALETTE.amber;
          ctx.beginPath(); ctx.arc(sp.x, sp.y, 5.2, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.3; ctx.stroke();
          ctx.restore();
        });

        drawBatteryV(lab, -4.8, 0, 'V', state.V);
        drawLamp(lab, 1.15, 2.05, P1, 40, 'L_1');
        drawLamp(lab, 1.15, -0.25, P2, 40, 'L_2');
        lab.drawAnalogGauge(-1.5, -2.05, 0.72, Imain, 24, 'A', 'A', PALETTE.amber, false);

        if (!compact) lab.queueLabel(`I₁=${fmt(I1, 2)}A • P₁=${fmt(P1, 1)}W`, 1.15, 1.25, { color: PALETTE.cyan });
        if (!compact) lab.queueLabel(`I₂=${fmt(I2, 2)}A • P₂=${fmt(P2, 1)}W`, 1.15, -1.05, { color: PALETTE.emerald });
      }

      lab.drawCircuitPanel(-6, -3.45, 5.8, -4.9);
      const maxP = Math.max(P1, P2, 0.1);
      const lamps = [
        [P1, I1, V1, lab.isDark ? '#61cce1' : '#1b7889'],
        [P2, I2, V2, lab.isDark ? '#6ad3a7' : '#23724e']
      ];
      ctx.save();
      for (const [index, [power, current, voltage, color]] of lamps.entries()) {
        const left = lab.toScreen(-5.6 + index * 5.75, -3.45);
        const right = lab.toScreen(-0.45 + index * 5.75, -3.45);
        const w = right.x - left.x;
        const infoY = lab.toScreen(0, -3.98).y;
        const barY = lab.toScreen(0, -4.47).y;
        ctx.fillStyle = c.text;
        const secondary = isPar ? `${fmt(current, 2)} A` : `${fmt(voltage, 1)} V`;
        drawRichText(ctx, `L_${index + 1} · ${fmt(power, 1)} W`, left.x, infoY, 10.5, '700', 'left');
        if (!compact) drawRichText(ctx, secondary, right.x, infoY, 10, '600', 'right');
        ctx.fillStyle = lab.isDark ? '#35505b' : '#cddfe2';
        ctx.fillRect(left.x, barY, w, 5);
        ctx.fillStyle = color;
        ctx.fillRect(left.x, barY, w * power / maxP, 5);
      }
      ctx.restore();

      // Direct drag/scrub handles on bulbs L1 and L2 to adjust R1 and R2 directly on canvas
      const l1Pos = isPar ? { x: 1.15, y: 2.05 } : { x: -1.6, y: 1.85 };
      const l2Pos = isPar ? { x: 1.15, y: -0.25 } : { x: 1.8, y: 1.85 };
      lab.registerScrubHandle('bulb_r1', l1Pos.x, l1Pos.y, (dx) => {
        state.R1 = clamp(Math.round(state.R1 + dx * 0.08), 2, 24);
        if (state.syncUI) state.syncUI();
      }, { radius: compact ? 13 : 24, color: PALETTE.cyan, hint: `L₁: ${state.R1}Ω` });

      lab.registerScrubHandle('bulb_r2', l2Pos.x, l2Pos.y, (dx) => {
        state.R2 = clamp(Math.round(state.R2 + dx * 0.08), 2, 24);
        if (state.syncUI) state.syncUI();
      }, { radius: compact ? 13 : 24, color: PALETTE.emerald, hint: `L₂: ${state.R2}Ω` });
    },
    measure(state) {
      const isPar = state.conn === 'parallel';
      const Req = isPar ? (state.R1 * state.R2) / (state.R1 + state.R2) : state.R1 + state.R2;
      const I1 = isPar ? state.V / state.R1 : state.V / Req;
      const I2 = isPar ? state.V / state.R2 : I1;
      const Imain = isPar ? I1 + I2 : I1;
      const P1 = I1 * I1 * state.R1;
      const P2 = I2 * I2 * state.R2;

      return {
        metrics: [
          { label: 'Eşdeğer Direnç', value: fmt(Req, 2), unit: 'Ω' },
          { label: 'Ana Akım', value: fmt(Imain, 2), unit: 'A' },
          { label: 'Kol Akımları', value: `${fmt(I1, 2)} / ${fmt(I2, 2)}`, unit: 'A' },
          { label: '1. Lamba Gücü', value: fmt(P1, 1), unit: 'W' },
          { label: '2. Lamba Gücü', value: fmt(P2, 1), unit: 'W' }
        ],
        headers: ['Mod', 'R_1 (Ω)', 'R_2 (Ω)', 'R_eş (Ω)', 'I_ana (A)', 'P_1 (W)', 'P_2 (W)'],
        row: [isPar ? 'Paralel' : 'Seri', fmt(state.R1, 1), fmt(state.R2, 1), fmt(Req, 2), fmt(Imain, 2), fmt(P1, 1), fmt(P2, 1)],
        plot: {
          title: isPar ? 'Paralel: Akım - Direnç' : 'Seri: Akım - Direnç',
          xLabel: 'R_2 (Ω)',
          yLabel: 'I_ana (A)',
          xMin: 2,
          xMax: 24,
          yMin: 0,
          yMax: Math.max(4, Math.ceil((isPar ? state.V / state.R1 + state.V / 2 : state.V / (state.R1 + 2)) * 1.1)),
          color: PALETTE.amber,
          curveFn: (r2) => (isPar ? state.V / state.R1 + state.V / r2 : state.V / (state.R1 + r2)),
          point: { x: state.R2, y: Imain }
        }
      };
    },
    setup3D(vp) {
      const THREE = vp.THREE;
      if (!THREE) return {};
      vp.setCamera([0.1, 4.1, 5.8], [0.0, 0.45, 0.1]);
      vp.makeStudioBench(7.0, 4.2, 0);

      const boardMat = vp.pbr ? vp.pbr('castIron') : vp.track(new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.7 }));
      const board = new THREE.Mesh(vp.track(new THREE.BoxGeometry(6.4, 0.14, 3.6)), boardMat);
      board.position.y = 0.07;
      board.receiveShadow = true;
      vp.simRoot.add(board);

      const yW = 0.24;
      const wireMat = vp.pbr ? vp.pbr('copper') : vp.track(new THREE.MeshStandardMaterial({ color: 0xc86e44, metalness: 0.75, roughness: 0.25 }));
      const brassMat = vp.pbr ? vp.pbr('brass') : vp.track(new THREE.MeshStandardMaterial({ color: 0xd4af37, metalness: 0.85, roughness: 0.25 }));
      const redMat = vp.track(new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.35, metalness: 0.25 }));
      const blkMat = vp.track(new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.45, metalness: 0.25 }));

      // Laboratory Digital DC Power Supply Console on left
      const psuBody = new THREE.Mesh(vp.track(new THREE.BoxGeometry(1.15, 0.68, 1.35)), vp.pbr ? vp.pbr('castIron') : boardMat);
      psuBody.position.set(-2.42, 0.48, 0);
      psuBody.castShadow = true;
      const psuScreen = new THREE.Mesh(vp.track(new THREE.PlaneGeometry(0.75, 0.36)), vp.pbr ? vp.pbr('labScreen') : boardMat);
      psuScreen.position.set(-2.42, 0.56, 0.68);
      const knob = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.08, 0.08, 0.06, 16)), brassMat);
      knob.rotation.x = Math.PI / 2;
      knob.position.set(-2.02, 0.34, 0.685);
      vp.simRoot.add(psuBody, psuScreen, knob);

      const addPost = (x, z, mat) => {
        const post = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.055, 0.065, yW - 0.06, 14)), mat);
        post.position.set(x, 0.14 + (yW - 0.14) * 0.5, z);
        const cap = new THREE.Mesh(vp.track(new THREE.SphereGeometry(0.06, 12, 10)), brassMat);
        cap.position.set(x, yW, z);
        vp.simRoot.add(post, cap);
      };
      addPost(-1.72, -0.72, redMat);
      addPost(-1.72, 0.72, blkMat);

      const addSeg = (parent, a, b, radius = 0.028, mat = wireMat) => {
        const vA = new THREE.Vector3(a[0], a[1], a[2]);
        const vB = new THREE.Vector3(b[0], b[1], b[2]);
        const dir = new THREE.Vector3().subVectors(vB, vA);
        const len = dir.length();
        if (len < 1e-4) return;
        const cyl = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(radius, radius, len, 10)), mat);
        cyl.position.copy(vA).add(vB).multiplyScalar(0.5);
        cyl.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
        parent.add(cyl);
      };
      const addNode = (parent, x, z, r = 0.048) => {
        const s = new THREE.Mesh(vp.track(new THREE.SphereGeometry(r, 12, 10)), brassMat);
        s.position.set(x, yW, z);
        parent.add(s);
      };
      const addPath = (parent, pts) => {
        for (let i = 0; i < pts.length - 1; i++) {
          addSeg(parent, [pts[i][0], yW, pts[i][1]], [pts[i + 1][0], yW, pts[i + 1][1]]);
          if (i > 0) addNode(parent, pts[i][0], pts[i][1], 0.044);
        }
      };

      // Fixed bridges from PSU box into + and - posts
      addSeg(vp.simRoot, [-1.88, yW, -0.45], [-1.72, yW, -0.72], 0.03, redMat);
      addSeg(vp.simRoot, [-1.88, yW, 0.45], [-1.72, yW, 0.72], 0.03, blkMat);

      const makeLamp = (x, z) => {
        const group = new THREE.Group();
        const porcelain = new THREE.Mesh(
          vp.track(new THREE.CylinderGeometry(0.30, 0.36, 0.14, 22)),
          vp.pbr ? vp.pbr('ceramic') : boardMat
        );
        porcelain.position.y = 0.21;
        porcelain.castShadow = true;
        const collar = new THREE.Mesh(
          vp.track(new THREE.CylinderGeometry(0.20, 0.24, 0.18, 20)),
          brassMat
        );
        collar.position.y = 0.36;
        const glassMat = vp.track(new THREE.MeshPhysicalMaterial({
          color: 0xfffbeb, emissive: 0xf59e0b, emissiveIntensity: 0.15,
          roughness: 0.12, transmission: 0.55, transparent: true, opacity: 0.78
        }));
        const bulbGlass = new THREE.Mesh(vp.track(new THREE.SphereGeometry(0.34, 26, 20)), glassMat);
        bulbGlass.position.y = 0.68;
        const bulbMat = vp.track(new THREE.MeshStandardMaterial({
          color: 0xfef08a, emissive: 0xfbbf24, emissiveIntensity: 0.8, roughness: 0.15
        }));
        const bulb = new THREE.Mesh(vp.track(new THREE.TorusGeometry(0.11, 0.026, 8, 18)), bulbMat);
        bulb.position.y = 0.68;
        const light = new THREE.PointLight(0xffd275, 1.2, 4.2);
        light.position.y = 0.78;
        group.add(porcelain, collar, bulbGlass, bulb, light);
        group.position.set(x, 0, z);
        vp.simRoot.add(group);
        return { group, bulbMat, glassMat, light };
      };

      const lamp1 = makeLamp(-0.35, -0.72);
      const lamp2 = makeLamp(1.15, -0.72);

      // Closed Series & Parallel Copper Wire Networks
      const seriesPaths = [
        [[-1.72, -0.72], [2.25, -0.72], [2.25, 0.72], [-1.72, 0.72]]
      ];
      const parallelPaths = [
        [[-1.72, -0.72], [-0.75, -0.72], [1.95, -0.72], [1.95, 0.72], [1.95, 1.25], [-1.72, 1.25], [-1.72, 0.72]],
        [[-1.72, -0.72], [-0.75, -0.72], [-0.75, 0.72], [1.95, 0.72], [1.95, 1.25], [-1.72, 1.25], [-1.72, 0.72]]
      ];

      const seriesGroup = new THREE.Group();
      addPath(seriesGroup, seriesPaths[0]);

      const parallelGroup = new THREE.Group();
      addPath(parallelGroup, [[-1.72, -0.72], [-0.75, -0.72], [1.95, -0.72]]);
      addPath(parallelGroup, [[-0.75, -0.72], [-0.75, 0.72], [1.95, 0.72]]);
      addPath(parallelGroup, [[1.95, -0.72], [1.95, 1.25], [-1.72, 1.25], [-1.72, 0.72]]);
      [[-0.75, -0.72], [-0.75, 0.72], [1.95, -0.72], [1.95, 0.72]].forEach(([nx, nz]) => addNode(parallelGroup, nx, nz, 0.052));

      vp.simRoot.add(seriesGroup, parallelGroup);

      // Animated current carriers traveling strictly on the active wire centerline
      const carrierMat = vp.track(new THREE.MeshStandardMaterial({
        color: 0x38bdf8, emissive: 0x38bdf8, emissiveIntensity: 0.9, roughness: 0.2
      }));
      const carriers = Array.from({ length: 14 }, () => {
        const sp = new THREE.Mesh(vp.track(new THREE.SphereGeometry(0.052, 10, 8)), carrierMat);
        vp.simRoot.add(sp);
        return sp;
      });

      const samplePath = (pts, u) => {
        let total = 0;
        const segs = [];
        for (let i = 0; i < pts.length - 1; i++) {
          const len = Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]);
          segs.push(len);
          total += len;
        }
        let d = (((u % 1) + 1) % 1) * total;
        for (let i = 0; i < segs.length; i++) {
          if (d <= segs[i] || i === segs.length - 1) {
            const frac = segs[i] > 1e-6 ? clamp(d / segs[i], 0, 1) : 0;
            return [
              pts[i][0] + (pts[i + 1][0] - pts[i][0]) * frac,
              pts[i][1] + (pts[i + 1][1] - pts[i][1]) * frac
            ];
          }
          d -= segs[i];
        }
        return pts[0];
      };

      return { lamp1, lamp2, seriesGroup, parallelGroup, seriesPaths, parallelPaths, carriers, samplePath, yW };
    },
    update3D(vp, ctx3D, state) {
      if (!ctx3D || !ctx3D.lamp1) return;
      const isPar = state.conn === 'parallel';
      ctx3D.seriesGroup.visible = !isPar;
      ctx3D.parallelGroup.visible = isPar;

      const I1 = isPar ? state.V / state.R1 : state.V / (state.R1 + state.R2);
      const I2 = isPar ? state.V / state.R2 : I1;
      const P1 = I1 * I1 * state.R1;
      const P2 = I2 * I2 * state.R2;

      if (isPar) {
        ctx3D.lamp1.group.position.set(0.60, 0, -0.72);
        ctx3D.lamp2.group.position.set(0.60, 0, 0.72);
      } else {
        ctx3D.lamp1.group.position.set(-0.35, 0, -0.72);
        ctx3D.lamp2.group.position.set(1.15, 0, -0.72);
      }

      const glow1 = clamp(P1 / 14, 0.08, 3.0);
      const glow2 = clamp(P2 / 14, 0.08, 3.0);
      ctx3D.lamp1.bulbMat.emissiveIntensity = glow1;
      ctx3D.lamp2.bulbMat.emissiveIntensity = glow2;
      ctx3D.lamp1.glassMat.emissiveIntensity = glow1 * 0.35;
      ctx3D.lamp2.glassMat.emissiveIntensity = glow2 * 0.35;
      ctx3D.lamp1.light.intensity = clamp(P1 / 12, 0.1, 3.2);
      ctx3D.lamp2.light.intensity = clamp(P2 / 12, 0.1, 3.2);

      const t = Number(state.t || 0);
      const activePaths = isPar ? ctx3D.parallelPaths : ctx3D.seriesPaths;
      ctx3D.carriers.forEach((c, idx) => {
        const bIdx = idx % activePaths.length;
        const slot = Math.floor(idx / activePaths.length);
        const cnt = Math.ceil(ctx3D.carriers.length / activePaths.length);
        const branchI = isPar ? (bIdx === 0 ? I1 : I2) : I1;
        const spd = clamp(branchI * 0.09, 0.06, 0.85);
        const u = ((t * spd + slot / cnt) % 1 + 1) % 1;
        const [x, z] = ctx3D.samplePath(activePaths[bIdx], u);
        c.position.set(x, ctx3D.yW, z);
      });
    },
    render3D(vp, state) {
      if (!vp._ctx3D) vp._ctx3D = this.setup3D(vp, state);
      this.update3D(vp, vp._ctx3D, state);
    }
  },

  /* =========================================================================
   * FİZ.10.3-joule — Elektriksel Güç ve Joule Isınması
   * ========================================================================= */
  {
    code: 'FİZ.10.3-joule',
    outcomeCode: 'FİZ.10.3',
    grade: 10,
    theme: 'Elektrik',
    mode: '2d',
    title: 'Elektrik Gücü ve Joule Isısı',
    skill: 'FBAB • Enerji Dönüşümü ve Kalorimetri',
    outcome: 'Elektrik enerjisinin ısı enerjisine dönüşümünü ve elektriksel gücü suyun sıcaklık artışıyla ilişkilendirir.',
    context: 'Bir elektrikli su ısıtıcısının rezistansından geçen akımın oluşturduğu Joule ısısının suyu ısıtma hızına etkisini kalorimetre kabında incelemek.',
    steps: [
      'Gerilimi (V) iki katına çıkardığınızda hem akımın hem gerilimin artmasıyla elektriksel gücün dört katına çıktığını gözlemleyin.',
      'Su kütlesini (m) değiştirerek sıcaklık artış hızının su kütlesiyle ters orantılı olduğunu inceleyin.',
      'Rezistans bobininin parlaklığını, su sıcaklığının yükselişini ve 100 °C kaynama sınırına ulaşma süresini karşılaştırın.'
    ],
    misconception: 'Direnç büyüdükçe sabit gerilim altında ısıtıcı her zaman daha çok ısı üretir yanılgısı; sabit gerilim altında direnç küçüldükçe akım ve elektriksel güç artar, sabit akım altında ise direnç büyüdükçe güç artar.',
    boundary: 'Isı kaybı ihmal edilir. Suyun öz ısısı 4184 J/(kg·K) alınır. Ölçüm 100 °C’de tamamlanır ve buharlaşma evresi kapsam dışıdır.',
    legend: [
      { color: PALETTE.orange, label: 'Isıtıcı Bobin' },
      { color: PALETTE.cyan, label: 'Kalorimetre Suyu' },
      { color: PALETTE.red, label: 'Sıcaklık' }
    ],
    controls: [
      { id: 'V', label: 'Kaynak Gerilimi', min: 40, max: 220, step: 10, default: 120, unit: 'V' },
      { id: 'R', label: 'Isıtıcı Direnci', min: 8, max: 60, step: 2, default: 16, unit: 'Ω' },
      { id: 'mWater', label: 'Su Kütlesi', min: 0.2, max: 1.5, step: 0.1, default: 0.4, unit: 'kg' }
    ],
    presets: [
      { label: 'Hızlı Isıtma', values: { V: 180, R: 12, mWater: 0.4 } },
      { label: 'Standart', values: { V: 120, R: 16, mWater: 0.4 } },
      { label: 'Düşük Güç', values: { V: 60, R: 30, mWater: 0.5 } }
    ],
    probe: {
      question: 'Sabit 120 V gerilim kaynağına bağlı 20 Ω dirençli bir su ısıtıcısı 10 saniyede kaç Joule elektrik enerjisini ısıya dönüştürür?',
      options: ['600 J', '2400 J', '7200 J', '14400 J'],
      correct: 2,
      explanation: 'Rezistanstan 120 / 20 = 6 A akım geçer; saniyede 120 · 6 = 720 W güç harcandığından 10 s içinde 720 · 10 = 7200 J elektrik enerjisi ısıya dönüşür.'
    },
    onControlChange(state) {
      state.simT = 0;
      state.temp = 20;
      state.energyJ = 0;
    },
    init(state) {
      state.simT = 0;
      state.temp = 20;
      state.energyJ = 0;
      state.phase = 0;
    },
    update(state, dt) {
      const I = state.V / state.R;
      const P = state.V * I;
      const heatCapacity = state.mWater * CONST.c_water;
      const boilEnergy = 80 * heatCapacity;
      const elapsed = Math.min(dt, Math.max(0, (boilEnergy - state.energyJ) / P));
      state.simT += elapsed;
      state.energyJ = Math.min(boilEnergy, state.energyJ + P * elapsed);
      state.temp = 20 + state.energyJ / heatCapacity;
      state.phase += clamp(I * 0.25, 0.3, 4.5) * elapsed;
    },
    render2D(lab, state) {
      lab.setView(0, 0.35, 13.6);
      const ctx = lab.ctx;
      const c = lab.colors;

      const I = state.V / state.R;
      const P = state.V * I;
      const heatFrac = clamp((state.temp - 20) / 80, 0, 1);
      const coilGlow = clamp(P / 2000, 0.1, 1);
      const fluidHex = lerpHex('#38bdf8', '#f97316', heatFrac);

      // Laboratory benchtop surface
      lab.drawLabBench(-2.05, -6.2, 5.8, { thickness: 0.36 });

      // Realistic laboratory benchtop DC power supply resting on bench (-4.5, -0.75)
      const pPsuTL = lab.toScreen(-5.55, 0.5);
      const pPsuBR = lab.toScreen(-3.45, -2.0);
      const psuW = pPsuBR.x - pPsuTL.x;
      const psuH = pPsuBR.y - pPsuTL.y;
      ctx.save();
      ctx.shadowColor = 'rgba(0, 0, 0, 0.32)';
      ctx.shadowBlur = 10;
      ctx.shadowOffsetY = 3;
      const psuGrad = ctx.createLinearGradient(pPsuTL.x, pPsuTL.y, pPsuTL.x, pPsuBR.y);
      psuGrad.addColorStop(0, '#334155');
      psuGrad.addColorStop(1, '#0f172a');
      ctx.fillStyle = psuGrad;
      lab._roundRect(ctx, pPsuTL.x, pPsuTL.y, psuW, psuH, 7);
      ctx.fill();
      ctx.shadowColor = 'transparent';
      ctx.strokeStyle = c.metalLight;
      ctx.lineWidth = 1.6;
      ctx.stroke();

      // Recessed digital LED voltage screen
      ctx.fillStyle = '#09090b';
      lab._roundRect(ctx, pPsuTL.x + 10, pPsuTL.y + 12, psuW - 20, 26, 4);
      ctx.fill();
      ctx.strokeStyle = 'rgba(239, 68, 68, 0.45)';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillStyle = '#f87171';
      ctx.font = '700 13px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`${state.V} V`, pPsuTL.x + psuW * 0.5, pPsuTL.y + 25);

      // Power indicator LED + DC PSU label
      ctx.fillStyle = PALETTE.emerald;
      ctx.beginPath();
      ctx.arc(pPsuTL.x + 16, pPsuTL.y + 52, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#94a3b8';
      ctx.font = '600 9px "Inter", system-ui, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('DOĞRU AKIM', pPsuTL.x + 24, pPsuTL.y + 52);

      // Banana jack binding posts (+ red top, - blue side)
      const pJackPos = lab.toScreen(-4.5, 0.5);
      const pJackNeg = lab.toScreen(-3.45, -0.9);
      ctx.fillStyle = PALETTE.red;
      ctx.beginPath(); ctx.arc(pJackPos.x, pJackPos.y, 5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = PALETTE.blue;
      ctx.beginPath(); ctx.arc(pJackNeg.x, pJackNeg.y, 5, 0, Math.PI * 2); ctx.fill();
      ctx.restore();

      // Circuit leads from power supply through analog ammeter and over beaker rim to submerged heater coil
      const topWire = [[-4.5, 0.5], [-4.5, 2.35], [-1.0, 2.35], [-1.0, -0.9]];
      const retWire = [[0.8, -0.9], [0.8, 2.75], [-2.55, 2.75], [-2.55, -0.9], [-3.45, -0.9]];
      const voltLeads1 = [[-1.0, 2.35], [4.65, 2.35], [4.65, 0.87]];
      const voltLeads2 = [[0.8, 2.75], [4.95, 2.75], [4.95, -0.57], [4.65, -0.57]];
      drawWire(lab, topWire, PALETTE.red, 2.8);
      drawWire(lab, retWire, PALETTE.blue, 2.8);
      drawWire(lab, voltLeads1, PALETTE.blue, 1.8);
      drawWire(lab, voltLeads2, PALETTE.blue, 1.8);
      drawCurrentDots(lab, topWire, state.phase, 0.75, PALETTE.amber, 3.5);
      drawCurrentDots(lab, retWire, state.phase, 0.75, PALETTE.amber, 3.5);

      // Live Analog Ammeter in series on left vertical rail & Voltmeter wired in parallel on right
      lab.drawAnalogGauge(-4.5, 1.55, 0.70, I, 28, 'A', 'A', PALETTE.emerald, false);
      lab.drawAnalogGauge(4.65, 0.15, 0.72, state.V, 220, 'V', 'V', PALETTE.blue, false);

      // Photorealistic Borosilicate Graduated Glass Calorimeter Beaker centered at x = 0.2, yBot = -2.0
      lab.drawGlassBeaker(0.2, -2.0, 3.6, 4.1, 0.78, fluidHex);

      // Glowing submerged helical Nichrome heater coil
      const pCoilL = lab.toScreen(-1.0, -0.9);
      const pCoilR = lab.toScreen(0.8, -0.9);
      ctx.save();
      ctx.strokeStyle = `rgba(249, 115, 22, ${0.25 + coilGlow * 0.55})`;
      ctx.lineWidth = 16;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(pCoilL.x, pCoilL.y);
      ctx.lineTo(pCoilR.x, pCoilR.y);
      ctx.stroke();
      ctx.restore();
      lab.drawSpring(-1.0, -0.9, 0.8, -0.9, 7, 0.42, coilGlow > 0.4 ? '#fb923c' : PALETTE.red);
      lab.queueLabel('R', -0.1, -1.55, { color: PALETTE.orange });

      // Photorealistic Capillary Glass Thermometer on right side of beaker
      const tx = 2.95;
      lab.drawThermometer(tx, -1.85, 3.9, state.temp, 0, 100);
      lab.queueLabel(state.temp >= 100 - 1e-9 ? 'Kaynama sınırı · 100 °C' : `${fmt(state.temp, 1)} °C`, tx + 0.15, 2.45, { color: PALETTE.red });
    },
    measure(state) {
      const I = state.V / state.R;
      const P = state.V * I;
      const dT = state.temp - 20;
      const rate = state.temp >= 100 - 1e-9 ? 0 : P / (state.mWater * CONST.c_water);

      return {
        metrics: [
          { label: 'Akım', value: fmt(I, 2), unit: 'A' },
          { label: 'Güç', value: fmt(P, 0), unit: 'W' },
          { label: 'Enerji', value: fmt(state.energyJ / 1000, 2), unit: 'kJ' },
          { label: 'Sıcaklık', value: fmt(state.temp, 1), unit: '°C' },
          { label: 'Sıcaklık Artışı', value: fmt(dT, 1), unit: '°C' },
          { label: 'Isınma Hızı', value: fmt(rate, 2), unit: '°C/s' }
        ],
        headers: ['t (s)', 'V (V)', 'R (Ω)', 'P (W)', 'E (kJ)', 'T (°C)'],
        row: [fmt(state.simT, 1), fmt(state.V, 0), fmt(state.R, 0), fmt(P, 0), fmt(state.energyJ / 1000, 2), fmt(state.temp, 1)],
        plot: {
          title: 'Sıcaklık - Zaman Grafiği',
          xLabel: 't (s)',
          yLabel: 'T (°C)',
          xMin: 0,
          xMax: Math.max(30, Math.ceil((state.simT + 10) / 10) * 10),
          yMin: 15,
          yMax: 105,
          color: PALETTE.red,
          curveFn: (tt) => Math.min(100, 20 + (P * tt) / (state.mWater * CONST.c_water)),
          point: { x: state.simT, y: state.temp }
        }
      };
    }
  }
];
