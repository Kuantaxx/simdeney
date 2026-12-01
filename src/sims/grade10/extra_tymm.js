/**
 * TYMM 10. Sınıf Fizik — Ek Resmi MEB TYMM Simülasyonları (13 Modül)
 * FİZ.10.1.3, FİZ.10.1.5, FİZ.10.2.2, FİZ.10.2.3, FİZ.10.2.5,
 * FİZ.10.3.2, FİZ.10.3.4, FİZ.10.3.6, FİZ.10.3.7,
 * FİZ.10.4.3, FİZ.10.4.4, FİZ.10.4.5, FİZ.10.4.7
 */
import { CONST, clamp, deg2rad, rad2deg, fmt, sci, waterWaveRefraction, craneLift, seismicTravel, seismicSignalAt, stringPulse, constantAcceleration } from '../../core/math.js';
import { PALETTE, drawRichText } from '../../core/canvas2d.js';

/** Helper: draw crisp metallic circuit wire polyline */
function resistorNetwork({ V, R1, R2, R3, conn }) {
  const branchR = 1 / (1 / R2 + 1 / R3);
  if (conn === 'series') {
    const Req = R1 + R2 + R3;
    const I = V / Req;
    return { Req, I, currents: [I, I, I], voltages: [I * R1, I * R2, I * R3] };
  }
  if (conn === 'parallel') {
    const Req = 1 / (1 / R1 + 1 / branchR);
    return { Req, I: V / Req, currents: [V / R1, V / R2, V / R3], voltages: [V, V, V] };
  }
  const Req = R1 + branchR;
  const I = V / Req;
  const vBranch = I * branchR;
  return { Req, I, currents: [I, vBranch / R2, vBranch / R3], voltages: [I * R1, vBranch, vBranch] };
}

function leakageCircuit(state, bodyResistance = state.R_body) {
  const hasFault = Number(state.fault) === 1;
  const hasGround = Number(state.ground) === 1;
  const hasRCD = Number(state.rcd) === 1;
  const conductance = 1 / bodyResistance + (hasGround ? 1 / 4 : 0);
  const prospectiveVoltage = hasFault ? 220 / (1 + 10 * conductance) : 0;
  const prospectiveLeak = prospectiveVoltage * conductance;
  const tripped = hasRCD && prospectiveLeak >= 0.030;
  const voltage = tripped ? 0 : prospectiveVoltage;
  return { hasFault, hasGround, hasRCD, tripped, voltage, prospectiveLeak,
    leakMa: voltage * conductance * 1000, bodyMa: voltage / bodyResistance * 1000,
    prospectiveBodyMa: prospectiveVoltage / bodyResistance * 1000 };
}

function drawWire(lab, pts, color = null, width = 2.8) {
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

/** Helper: draw animated current carrier dots along a polyline */
function drawCarrierDots(lab, pts, phase, spacingWorld = 0.9, color = PALETTE.amber, radius = 3.5) {
  const ctx = lab.ctx;
  const segs = [];
  let totalLen = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    const [x1, y1] = pts[i];
    const [x2, y2] = pts[i + 1];
    const len = Math.hypot(x2 - x1, y2 - y1);
    if (len > 1e-4) {
      segs.push({ x1, y1, x2, y2, len, start: totalLen });
      totalLen += len;
    }
  }
  if (totalLen < 1e-3) return;
  const offset = ((phase % spacingWorld) + spacingWorld) % spacingWorld;
  ctx.save();
  for (let d = offset; d < totalLen; d += spacingWorld) {
    for (const s of segs) {
      if (d >= s.start && d <= s.start + s.len) {
        const u = (d - s.start) / s.len;
        const sp = lab.toScreen(s.x1 + (s.x2 - s.x1) * u, s.y1 + (s.y2 - s.y1) * u);
        ctx.fillStyle = color;
        ctx.globalAlpha = 0.28;
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, radius * 1.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 0.95;
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, radius, 0, Math.PI * 2);
        ctx.fill();
        break;
      }
    }
  }
  ctx.restore();
}

/** Helper: draw 3D ceramic/metallic axial resistor centered at (wx, wy) */
function drawResistorH(lab, wx, wy, halfLen, color, label) {
  const ctx = lab.ctx;
  const pL = lab.toScreen(wx - halfLen, wy);
  const pR = lab.toScreen(wx + halfLen, wy);
  const w = pR.x - pL.x;
  const cy = pL.y;
  const bodyW = w * 0.76;
  const bodyX = (pL.x + pR.x) * 0.5 - bodyW * 0.5;
  const bodyH = 18;

  ctx.save();
  // Tinned axial leads
  ctx.strokeStyle = lab.colors.metalLight;
  ctx.lineWidth = 3.0;
  ctx.beginPath();
  ctx.moveTo(pL.x, cy);
  ctx.lineTo(pR.x, cy);
  ctx.stroke();

  // Subtle drop shadow + 3D cylindrical ceramic barrel
  ctx.shadowColor = 'rgba(0, 0, 0, 0.28)';
  ctx.shadowBlur = 7;
  ctx.shadowOffsetY = 2;
  const cerGrad = ctx.createLinearGradient(0, cy - bodyH * 0.5, 0, cy + bodyH * 0.5);
  cerGrad.addColorStop(0, '#fef3c7');
  cerGrad.addColorStop(0.3, '#e7d5b5');
  cerGrad.addColorStop(0.75, '#b89f78');
  cerGrad.addColorStop(1, '#785a32');
  ctx.fillStyle = cerGrad;
  ctx.beginPath();
  ctx.roundRect(bodyX, cy - bodyH * 0.5, bodyW, bodyH, 5);
  ctx.fill();
  ctx.shadowColor = 'transparent';

  // Color-coded anodized accent bands & end caps
  ctx.fillStyle = color;
  ctx.fillRect(bodyX + bodyW * 0.18, cy - bodyH * 0.46, 4.5, bodyH * 0.92);
  ctx.fillRect(bodyX + bodyW * 0.38, cy - bodyH * 0.46, 4.5, bodyH * 0.92);
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(bodyX + bodyW * 0.56, cy - bodyH * 0.46, 4.0, bodyH * 0.92);
  ctx.fillStyle = '#d97706';
  ctx.fillRect(bodyX + bodyW * 0.76, cy - bodyH * 0.46, 3.8, bodyH * 0.92);

  // Specular top highlight
  ctx.fillStyle = 'rgba(255, 255, 255, 0.42)';
  ctx.fillRect(bodyX + 4, cy - bodyH * 0.36, bodyW - 8, 2.2);

  ctx.strokeStyle = color;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(bodyX, cy - bodyH * 0.5, bodyW, bodyH, 5);
  ctx.stroke();

  if (label) {
    ctx.fillStyle = color;
    drawRichText(ctx, label, (pL.x + pR.x) * 0.5, cy - bodyH * 0.5 - 12, 10.5, '700', 'center');
  }
  ctx.restore();
}

/** Helper: draw 3D cylindrical vertical DC battery centered at (wx, wy) with + on top */
function drawBatteryV(lab, wx, wy, label) {
  const ctx = lab.ctx;
  const pTop = lab.toScreen(wx, wy + 0.65);
  const pBot = lab.toScreen(wx, wy - 0.65);
  const h = Math.max(44, pBot.y - pTop.y);
  const w = Math.max(26, h * 0.52);
  const cx = pTop.x;
  const topY = (pTop.y + pBot.y) * 0.5 - h * 0.5;
  const botY = topY + h;

  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.32)';
  ctx.shadowBlur = 9;
  ctx.shadowOffsetY = 3;

  const bodyGrad = ctx.createLinearGradient(cx - w * 0.5, 0, cx + w * 0.5, 0);
  bodyGrad.addColorStop(0, '#0f172a');
  bodyGrad.addColorStop(0.28, '#334155');
  bodyGrad.addColorStop(0.48, '#475569');
  bodyGrad.addColorStop(0.78, '#1e293b');
  bodyGrad.addColorStop(1, '#09090b');
  ctx.fillStyle = bodyGrad;
  ctx.beginPath();
  ctx.roundRect(cx - w * 0.5, topY + 5, w, h - 10, 5);
  ctx.fill();
  ctx.shadowColor = 'transparent';

  // Copper upper band
  const copGrad = ctx.createLinearGradient(cx - w * 0.5, 0, cx + w * 0.5, 0);
  copGrad.addColorStop(0, '#78350f');
  copGrad.addColorStop(0.3, '#f59e0b');
  copGrad.addColorStop(0.5, '#fde68a');
  copGrad.addColorStop(0.8, '#b45309');
  copGrad.addColorStop(1, '#451a03');
  ctx.fillStyle = copGrad;
  ctx.fillRect(cx - w * 0.5 + 1, topY + 6, w - 2, (h - 12) * 0.34);

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.28)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.roundRect(cx - w * 0.5, topY + 5, w, h - 10, 5);
  ctx.stroke();

  // Positive cap & Negative base
  const capW = w * 0.5;
  ctx.fillStyle = PALETTE.red;
  ctx.beginPath();
  ctx.roundRect(cx - capW * 0.5, topY, capW, 7, 2);
  ctx.fill();
  ctx.fillStyle = '#1e293b';
  ctx.strokeStyle = PALETTE.blue;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.roundRect(cx - capW * 0.5, botY - 7, capW, 7, 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#451a03';
  drawRichText(ctx, '+', cx, topY + 6 + (h - 12) * 0.17, 11, '800', 'center');
  ctx.fillStyle = '#93c5fd';
  drawRichText(ctx, '−', cx, botY - 14, 11, '800', 'center');

  if (label) {
    ctx.fillStyle = '#f8fafc';
    drawRichText(ctx, label, cx, topY + h * 0.56, 9.5, '700', 'center');
  }
  ctx.restore();
}

export const GRADE10_EXTRA_TYMM = [
  /* =========================================================================
   * 1. FİZ.10.1.3 — Sabit İvmeli Hareket Grafikleri (x-t, v-t, a-t Eşzamanlı)
   * ========================================================================= */
  {
    code: 'FİZ.10.1.3',
    grade: 10,
    theme: 'Kuvvet ve Hareket',
    mode: '2d',
    title: 'Sabit İvmeli Hareket Grafikleri',
    skill: 'FBAB • Çoklu Grafik Temsili ve Alan-Eğim İlişkisi',
    outcome: 'Sabit ivmeli hareket eden cismin konum-zaman, hız-zaman ve ivme-zaman grafiklerini eşzamanlı olarak çizer; eğim ve alan ilişkilerini yorumlar.',
    context: 'Bir laboratuvar aracının doğrusal pistteki hareketini x-t, v-t ve a-t grafikleri üzerinde anlık teğet eğimi ve taralı alanlarla eşzamanlı incelemek.',
    steps: [
      'İlk hız (v_0) ve sabit ivme (a) değerlerini ayarlayarak aracın pist üzerindeki hareketini başlatın.',
      'x-t grafiğindeki teğet doğrusunun eğiminin v-t grafiğindeki anlık hız değerine eşit olduğunu gözlemleyin.',
      'v-t grafiği altında t anına kadar taranan alanın aracın yer değiştirmesine (Δx) eşit olduğunu doğrulayın.',
      'Negatif ivme seçerek yavaşlama ve yön değiştirme anında v-t grafiğinin zaman eksenini kestiği noktayı inceleyin.'
    ],
    misconception: 'v-t grafiği altında kalan alan her zaman pozitif yol verir yanılgısı; hız negatifken zaman ekseni altında kalan alan negatif yer değiştirmeyi temsil eder.',
    boundary: 'İvme tüm hareket boyunca sabit kabul edilir; sürtünme ve hava direnci ihmal edilmiştir.',
    legend: [
      { color: PALETTE.blue, label: 'Konum' },
      { color: PALETTE.emerald, label: 'Hız ve Alan' },
      { color: PALETTE.orange, label: 'İvme ve Alan' }
    ],
    controls: [
      { id: 'v0', label: 'İlk Hız', min: -10, max: 14, step: 1, default: 4, unit: 'm/s' },
      { id: 'a', label: 'Sabit İvme', min: -5, max: 6, step: 0.5, default: 2, unit: 'm/s²' },
      { id: 'tMax', label: 'Gözlem Süresi', min: 4, max: 10, step: 1, default: 6, unit: 's' }
    ],
    presets: [
      { label: 'Hızlanma', values: { v0: 2, a: 2.5, tMax: 6 } },
      { label: 'Fren ve Dönüş', values: { v0: 12, a: -3, tMax: 8 } },
      { label: 'Sabit Hız', values: { v0: 8, a: 0, tMax: 6 } }
    ],
    probe: {
      question: 'İlk hızı v_0 = 4 m/s ve sabit ivmesi a = 2 m/s^2 olan bir aracın 0-6 s aralığında v-t grafiği altında kalan alan (yer değiştirme Δx) kaç metredir?',
      options: ['36 m', '48 m', '60 m', '72 m'],
      correct: 2,
      explanation: 'Aracın hızı her saniye 2 m/s arttığından 6 s sonunda hızı 16 m/s değerine ulaşır. 0-6 s aralığında ortalama hız (4 + 16)/2 = 10 m/s olduğundan v-t grafiği altında kalan yamuk alanı 10 · 6 = 60 m bulunur.'
    },
    onControlChange(state) {
      state.simT = 0;
      state.finished = false;
    },
    init(state) {
      state.simT = 0;
      state.finished = false;
    },
    update(state, dt) {
      state.simT = Math.min(state.tMax, state.simT + dt);
      if (state.simT >= state.tMax) state.finished = true;
    },
    render2D(lab, state) {
      const { ctx, colors: c, insets } = lab;
      const width = lab.width - insets.left - insets.right;
      const height = lab.height - insets.top - insets.bottom;
      const stacked = width < 520 && height > width * 1.12;
      const deck = stacked ? 10 : 4.2;
      lab.setView(0, stacked ? 0.5 : 0, 22, '', stacked ? 25 : 12.32);

      const t = state.simT;
      const T = state.tMax;
      const { v0, a } = state;
      const { x: xNow, v: vNow, min, max, positionAt, velocityAt } = constantAcceleration(state);
      const xPad = Math.max(10, (max - min) * 0.15);
      const trMin = min - xPad;
      const trMax = max + xPad;
      const mapTrackX = value => -9.2 + (value - trMin) * 18.4 / (trMax - trMin);

      lab.drawLabBench(deck, -9.8, 9.8, { thickness: 0.42, ticks: false });
      const cartX = mapTrackX(xNow);

      ctx.save();
      for (let ts = 0; ts < t; ts += 0.4) {
        const xs = positionAt(ts);
        const ps = lab.toScreen(mapTrackX(xs), deck + 0.35);
        const fade = 0.16 + 0.48 * (ts / Math.max(0.4, t));
        ctx.fillStyle = PALETTE.blue;
        ctx.globalAlpha = fade;
        ctx.beginPath();
        ctx.arc(ps.x, ps.y, 3.4, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      ctx.restore();

      lab.drawCart(cartX, deck, 2.35, 0.90, { color: PALETTE.blue, travel: cartX - mapTrackX(0) });

      // Origin marker on track
      const x0Screen = lab.toScreen(mapTrackX(0), deck);
      ctx.save();
      ctx.strokeStyle = c.axis;
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.moveTo(x0Screen.x, x0Screen.y - 34);
      ctx.lineTo(x0Screen.x, x0Screen.y + 8);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = c.textMuted;
      drawRichText(ctx, 'x = 0', x0Screen.x, x0Screen.y + 18, 10, '600', 'center');
      ctx.restore();

      // Velocity & Acceleration vectors on cart
      const vVec = clamp(vNow * 0.14, -3.2, 3.2);
      const aVec = clamp(a * 0.35, -2.5, 2.5);
      if (Math.abs(vNow) > 0.2) {
        lab.drawVector(cartX, deck + 1.12, vVec, 0, { color: PALETTE.emerald, label: 'v' });
      }
      if (Math.abs(a) > 0.1) {
        lab.drawVector(cartX, deck + 1.90, aVec, 0, { color: PALETTE.orange, label: 'a' });
      }

      // 3 Synchronized Mini-Graphs below track: x-t, v-t, a-t
      const drawMiniPlot = (cxW, cyW, wW, hW, title, yLabel, yMin, yMax, fn, color, opts = {}) => {
        const pTL = lab.toScreen(cxW - wW / 2, cyW + hW / 2);
        const pBR = lab.toScreen(cxW + wW / 2, cyW - hW / 2);
        const px = pTL.x;
        const py = pTL.y;
        const pw = pBR.x - pTL.x;
        const ph = pBR.y - pTL.y;

        ctx.save();
        ctx.fillStyle = c.cardBg || 'rgba(15, 23, 42, 0.55)';
        ctx.strokeStyle = c.gridMajor || 'rgba(148, 163, 184, 0.28)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.roundRect(px, py, pw, ph, 8);
        ctx.fill();
        ctx.stroke();

        const padL = Math.min(31, pw * 0.20), padR = 8;
        const padT = Math.min(24, ph * 0.24), padB = Math.min(20, ph * 0.24);
        const gx = px + padL;
        const gy = py + padT;
        const gw = pw - padL - padR;
        const gh = ph - padT - padB;

        const mapX = (tt) => gx + (tt / T) * gw;
        const mapY = (val) => gy + gh - ((val - yMin) / Math.max(1e-3, yMax - yMin)) * gh;

        // Zero axis
        const y0 = mapY(0);
        ctx.strokeStyle = c.axis;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(gx, y0);
        ctx.lineTo(gx + gw, y0);
        ctx.moveTo(gx, gy);
        ctx.lineTo(gx, gy + gh);
        ctx.stroke();

        // Title & y-axis label
        ctx.fillStyle = color;
        drawRichText(ctx, title, px + pw * 0.5, py + Math.min(11, padT * 0.56), pw < 112 ? 8.5 : 11, '700', 'center');
        ctx.fillStyle = c.textMuted;
        drawRichText(ctx, yLabel, px + padL * 0.55, gy + 6, 9, '600', 'center');
        drawRichText(ctx, 't (s)', gx + gw - 10, gy + gh + 10, 9, '600', 'right');

        ctx.save();
        ctx.beginPath();
        ctx.rect(gx, gy, gw, gh);
        ctx.clip();

        // Optional shaded area from 0 to t
        if (opts.shadeArea) {
          ctx.fillStyle = color;
          ctx.globalAlpha = 0.22;
          ctx.beginPath();
          ctx.moveTo(mapX(0), y0);
          const steps = 36;
          for (let i = 0; i <= steps; i++) {
            const tt = (t * i) / steps;
            ctx.lineTo(mapX(tt), mapY(fn(tt)));
          }
          ctx.lineTo(mapX(t), y0);
          ctx.closePath();
          ctx.fill();
          ctx.globalAlpha = 1;
        }

        // Full curve (faint) + active curve up to t
        ctx.strokeStyle = color;
        ctx.globalAlpha = 0.35;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        for (let i = 0; i <= 50; i++) {
          const tt = (T * i) / 50;
          const sx = mapX(tt), sy = mapY(fn(tt));
          if (i === 0) ctx.moveTo(sx, sy);
          else ctx.lineTo(sx, sy);
        }
        ctx.stroke();

        ctx.globalAlpha = 1;
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        for (let i = 0; i <= 40; i++) {
          const tt = (t * i) / 40;
          const sx = mapX(tt), sy = mapY(fn(tt));
          if (i === 0) ctx.moveTo(sx, sy);
          else ctx.lineTo(sx, sy);
        }
        ctx.stroke();

        // Optional tangent line on x-t
        if (opts.tangentSlope !== undefined) {
          const dtTan = T * 0.16;
          const t1 = Math.max(0, t - dtTan);
          const t2 = Math.min(T, t + dtTan);
          const yC = fn(t);
          const y1 = yC + opts.tangentSlope * (t1 - t);
          const y2 = yC + opts.tangentSlope * (t2 - t);
          ctx.strokeStyle = PALETTE.emerald;
          ctx.lineWidth = 1.8;
          ctx.setLineDash([4, 3]);
          ctx.beginPath();
          ctx.moveTo(mapX(t1), mapY(y1));
          ctx.lineTo(mapX(t2), mapY(y2));
          ctx.stroke();
          ctx.setLineDash([]);
        }

        // Current dot
        const curX = mapX(t);
        const curY = mapY(fn(t));
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(curX, curY, 4.5, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
        if (opts.areaLabel && pw >= 77 && ph >= 55) {
          ctx.fillStyle = c.text;
          drawRichText(ctx, opts.areaLabel, px + pw - 8, gy + 8, pw < 120 ? 8 : 10, '700', 'right');
        }
        ctx.restore();
      };

      const vMin = Math.min(-15, v0, v0 + a * T) - 4;
      const vMax = Math.max(15, v0, v0 + a * T) + 4;
      const plotWidth = stacked ? 19.6 : 6.0;
      const plotHeight = stacked ? 5.9 : 6.4;
      const graph = (index, title, axis, lo, hi, fn, color, options) =>
        drawMiniPlot(stacked ? 0 : (index - 1) * 6.6, stacked ? 5.45 - index * 6.65 : -2,
          plotWidth, plotHeight, title, axis, lo, hi, fn, color, options);
      graph(0, 'Konum · x(t)', 'm', trMin, trMax, positionAt, PALETTE.blue,
        { tangentSlope: vNow, areaLabel: `Eğim ${fmt(vNow, 1)} m/s` });
      graph(1, 'Hız · v(t)', 'm/s', vMin, vMax, velocityAt, PALETTE.emerald,
        { shadeArea: true, areaLabel: `Δx ${fmt(xNow, 1)} m` });
      graph(2, 'İvme · a(t)', 'm/s²', -7, 7, () => a, PALETTE.orange,
        { shadeArea: true, areaLabel: `Δv ${fmt(a * t, 1)} m/s` });
    },
    measure(state) {
      const t = state.simT;
      const { x, v, velocityAt } = constantAcceleration(state);
      const dv = state.a * t;
      return {
        metrics: [
          { label: 'Süre', value: fmt(t, 2), unit: 's' },
          { label: 'Konum', value: fmt(x, 2), unit: 'm' },
          { label: 'Anlık Hız', value: fmt(v, 2), unit: 'm/s' },
          { label: 'İvme', value: fmt(state.a, 2), unit: 'm/s²' },
          { label: 'Yer Değiştirme', value: fmt(x, 2), unit: 'm' },
          { label: 'Hız Değişimi', value: fmt(dv, 2), unit: 'm/s' }
        ],
        headers: ['t (s)', 'v_0 (m/s)', 'a (m/s^2)', 'v (m/s)', 'x (m)', 'Δv (m/s)'],
        row: [fmt(t, 2), fmt(state.v0, 1), fmt(state.a, 1), fmt(v, 2), fmt(x, 2), fmt(dv, 2)],
        plot: {
          title: 'Hız - Zaman Grafiği',
          xLabel: 't (s)',
          yLabel: 'Hız (m/s)',
          xMin: 0,
          xMax: state.tMax,
          yMin: Math.min(-40, Math.floor(Math.min(state.v0, state.v0 + state.a * state.tMax) / 10) * 10 - 10),
          yMax: Math.max(60, Math.ceil(Math.max(state.v0, state.v0 + state.a * state.tMax) / 10) * 10 + 10),
          color: PALETTE.emerald,
          curveFn: velocityAt,
          point: { x: t, y: v }
        }
      };
    }
  },

  /* =========================================================================
   * 2. FİZ.10.1.5 — Fotokapı ile Serbest Düşme Kanıt Deneyi (h - t^2)
   * ========================================================================= */
  {
    code: 'FİZ.10.1.5',
    grade: 10,
    theme: 'Kuvvet ve Hareket',
    mode: '2d',
    title: 'Yer Çekimi İvmesi (g) Ölçümü ve h–t²',
    skill: 'FBAB • Kütleden Bağımsızlık ve Doğrusallaştırma (h - t^2)',
    outcome: 'Serbest düşen cismin fotokapılardan geçiş sürelerini ölçerek yer çekimi ivmesini (g) h - t^2 grafiğinin eğiminden deneysel olarak tayin eder.',
    context: 'Dikey bir deney kulesine yerleştirilen 4 lazer fotokapı sensörüyle düşme mesafesi ile zamanın karesi arasındaki doğrusal ilişkiyi kanıtlamak.',
    steps: [
      'Kule yüksekliğini (H) ve yer çekimi ortamını (g) seçerek metal kürenin serbest düşüşünü izleyin.',
      'Küre her lazer fotokapıyı kestiğinde kaydedilen t_1, t_2, t_3, t_4 sürelerini okuyun.',
      'Sağdaki h - t^2 grafiğinde 4 ölçüm noktasının düz bir doğru üzerine oturduğunu ve eğimin g/2 olduğunu doğrulayın.',
      'Küre kütlesini (m) değiştirerek fotokapı geçiş sürelerinin kütleden bağımsız olduğunu kanıtlayın.'
    ],
    misconception: 'Ağır cisimler serbest düşmede fotokapılardan daha kısa sürede geçer yanılgısı; hava direnci ihmal edildiğinde tüm cisimler aynı g ivmesiyle düşer.',
    boundary: 'Hava direnci ve küre yarıçapı ihmal edilir; yer çekimi ivmesi g kule boyunca sabit kabul edilir.',
    legend: [
      { color: PALETTE.red, label: 'Bekleyen Kapı' },
      { color: PALETTE.emerald, label: 'Tetiklenen Kapı' },
      { color: PALETTE.cyan, label: 'h - t² Doğrusu' }
    ],
    controls: [
      { id: 'H', label: 'Kule Yüksekliği', min: 20, max: 80, step: 5, default: 45, unit: 'm' },
      { id: 'mass', label: 'Küre Kütlesi', min: 0.5, max: 10, step: 0.5, default: 2.0, unit: 'kg' },
      {
        id: 'g',
        label: 'Ortam İvmesi',
        type: 'select',
        default: 10.0,
        options: [
          { value: 10.0, label: 'Varsayılan (10,0 m/s²)' },
          { value: 9.81, label: 'Dünya Gerçek (9,81 m/s²)' },
          { value: 3.72, label: 'Mars (3,72 m/s²)' },
          { value: 1.62, label: 'Ay (1,62 m/s²)' }
        ]
      }
    ],
    presets: [
      { label: 'Varsayılan (10 m/s²)', values: { H: 45, mass: 2.0, g: 10.0 } },
      { label: 'Dünya Gerçek (9,81)', values: { H: 45, mass: 5.0, g: 9.81 } },
      { label: 'Ay Yüzeyi', values: { H: 40, mass: 2.0, g: 1.62 } }
    ],
    probe: {
      question: 'Serbest düşme deneyinde çizilen h - t^2 doğrusallaştırma grafiğinin eğimi 4.9 m/s^2 ölçüldüğüne göre ortamın yer çekimi ivmesi g kaç m/s^2 dir?',
      options: ['2.45 m/s^2', '4.90 m/s^2', '9.80 m/s^2', '19.60 m/s^2'],
      correct: 2,
      explanation: 'Serbest düşmede ilk 1 saniyede alınan yol (t^2 = 1 s^2 için h = 4.9 m) yer çekimi ivmesinin yarısına eşittir; dolayısıyla doğrunun eğiminin iki katı ortamın yer çekimi ivmesini (2 · 4.9 = 9.80 m/s^2) verir.'
    },
    onControlChange(state) {
      state.simT = 0;
      state.finished = false;
    },
    init(state) {
      state.simT = 0;
      state.finished = false;
    },
    update(state, dt) {
      const tFall = Math.sqrt((2 * state.H) / state.g);
      state.simT = Math.min(tFall, state.simT + dt);
      if (state.simT >= tFall) state.finished = true;
    },
    render2D(lab, state) {
      lab.setView(0, 0, 22);
      const ctx = lab.ctx;
      const c = lab.colors;

      const g = Number(state.g);
      const H = state.H;
      const tFall = Math.sqrt((2 * H) / g);
      const tEff = Math.min(state.simT, tFall);
      const hDrop = 0.5 * g * tEff * tEff;
      const vNow = g * tEff;

      // Tower coordinate mapping: yTop scales directly with H (20..80 m) so platform height matches H!
      const towerX = -5.6;
      const yBot = -5.2;
      const yTop = yBot + (H / 80) * 10.4;
      const mapDropY = (hd) => yTop - (hd / H) * (yTop - yBot);

      lab.drawLabBench(yBot, -9.8, 0.4, { thickness: 0.38, ticks: true });

      // Extruded aluminum truss tower vertical frame on left (exact height H)
      const pTop = lab.toScreen(towerX - 1.85, yTop);
      const pBot = lab.toScreen(towerX - 1.15, yBot);
      ctx.save();
      const tGrad = ctx.createLinearGradient(pTop.x, 0, pBot.x, 0);
      tGrad.addColorStop(0, lab.isDark ? '#1e293b' : '#cbd5e1');
      tGrad.addColorStop(0.5, lab.isDark ? '#334155' : '#f1f5f9');
      tGrad.addColorStop(1, lab.isDark ? '#0f172a' : '#94a3b8');
      ctx.fillStyle = tGrad;
      ctx.fillRect(pTop.x, pTop.y, pBot.x - pTop.x, pBot.y - pTop.y);
      ctx.strokeStyle = c.metalLight;
      ctx.lineWidth = 1.8;
      ctx.strokeRect(pTop.x, pTop.y, pBot.x - pTop.x, pBot.y - pTop.y);

      // Diagonal truss struts inside tower
      ctx.strokeStyle = lab.isDark ? 'rgba(148, 163, 184, 0.35)' : 'rgba(71, 85, 105, 0.35)';
      ctx.lineWidth = 1.2;
      for (let bi = 0; bi < 6; bi++) {
        const ya = yBot + ((yTop - yBot) * bi) / 6;
        const yb = yBot + ((yTop - yBot) * (bi + 1)) / 6;
        const aL = lab.toScreen(towerX - 1.8, ya), aR = lab.toScreen(towerX - 1.2, ya);
        const bL = lab.toScreen(towerX - 1.8, yb), bR = lab.toScreen(towerX - 1.2, yb);
        ctx.beginPath();
        ctx.moveTo(aL.x, aL.y); ctx.lineTo(bR.x, bR.y);
        ctx.moveTo(aR.x, aR.y); ctx.lineTo(bL.x, bL.y);
        ctx.stroke();
      }

      // Release electromagnet arm & coil head
      const pRel = lab.toScreen(towerX, yTop + 0.25);
      ctx.strokeStyle = c.metalLight;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(pBot.x, pRel.y);
      ctx.lineTo(pRel.x, pRel.y);
      ctx.stroke();
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(pRel.x - 7, pRel.y - 4, 14, 8);
      ctx.fillStyle = state.simT < 0.04 ? PALETTE.red : PALETTE.emerald;
      ctx.beginPath();
      ctx.arc(pRel.x, pRel.y, 2.5, 0, Math.PI * 2);
      ctx.fill();

      // 4 Photogates at 0.25H, 0.50H, 0.75H, 1.00H with laser bloom & anodized emitter/detector housings
      const fracs = [0.25, 0.5, 0.75, 1.0];
      const gates = fracs.map((f, idx) => {
        const hd = f * H;
        const tg = Math.sqrt((2 * hd) / g);
        const passed = state.simT >= tg - 1e-4;
        return { idx: idx + 1, hd, tg, passed, yW: mapDropY(hd) };
      });

      for (const gate of gates) {
        const pL = lab.toScreen(towerX - 1.15, gate.yW);
        const pR = lab.toScreen(towerX + 1.15, gate.yW);
        const gCol = gate.passed ? PALETTE.emerald : PALETTE.red;

        // Soft laser bloom halo
        ctx.strokeStyle = gCol;
        ctx.globalAlpha = gate.passed ? 0.32 : 0.22;
        ctx.lineWidth = 7;
        ctx.beginPath();
        ctx.moveTo(pL.x, pL.y);
        ctx.lineTo(pR.x, pR.y);
        ctx.stroke();
        ctx.globalAlpha = 1;

        ctx.strokeStyle = gCol;
        ctx.lineWidth = gate.passed ? 2.4 : 1.6;
        ctx.setLineDash(gate.passed ? [] : [5, 4]);
        ctx.beginPath();
        ctx.moveTo(pL.x, pL.y);
        ctx.lineTo(pR.x, pR.y);
        ctx.stroke();
        ctx.setLineDash([]);

        // Sensor boxes with glowing trigger LEDs
        ctx.fillStyle = '#1e293b';
        ctx.strokeStyle = c.metalLight;
        ctx.lineWidth = 1.2;
        ctx.fillRect(pL.x - 8, pL.y - 6, 10, 12);
        ctx.strokeRect(pL.x - 8, pL.y - 6, 10, 12);
        ctx.fillRect(pR.x - 2, pR.y - 6, 12, 12);
        ctx.strokeRect(pR.x - 2, pR.y - 6, 12, 12);

        ctx.fillStyle = gCol;
        ctx.beginPath();
        ctx.arc(pR.x + 4, pR.y, 2.5, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = gate.passed ? PALETTE.emerald : c.textMuted;
        const txt = gate.passed
          ? `F_${gate.idx}: ${fmt(gate.hd, 1)} m | t=${fmt(gate.tg, 2)} s`
          : `F_${gate.idx}: ${fmt(gate.hd, 1)} m`;
        drawRichText(ctx, txt, pR.x + 16, pR.y, 10, '600', 'left');
      }

      ctx.restore();
      const ballY = mapDropY(hDrop);
      lab.drawMechanicsBody(towerX, ballY, 0, { minPx: 8.5 + Math.sqrt(state.mass) * 1.8 });

      // Vectors on ball
      if (vNow > 0.3 && state.simT < tFall) {
        lab.drawVector(towerX - 0.5, ballY, 0, -clamp(vNow * 0.08, 0.5, 2.2), { color: PALETTE.emerald, label: 'v' });
      }
      lab.drawVector(towerX + 0.5, ballY, 0, -clamp(g * 0.14, 0.4, 1.8), { color: PALETTE.orange, label: 'g' });

      // Right side: h - t^2 Linearization Graph
      const pTL = lab.toScreen(1.4, 5.2);
      const pBR = lab.toScreen(9.8, -5.2);
      const gx = pTL.x + 38, gy = pTL.y + 34, gw = pBR.x - pTL.x - 54, gh = pBR.y - pTL.y - 68;
      const t2Max = (2 * H) / g;

      ctx.save();
      ctx.fillStyle = c.cardBg || 'rgba(15, 23, 42, 0.55)';
      ctx.strokeStyle = c.gridMajor || 'rgba(148, 163, 184, 0.28)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.roundRect(pTL.x, pTL.y, pBR.x - pTL.x, pBR.y - pTL.y, 10);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = PALETTE.cyan;
      drawRichText(ctx, 'h - t^2 Grafiği', (pTL.x + pBR.x) * 0.5, pTL.y + 16, 12, '700', 'center');

      // Axes
      ctx.strokeStyle = c.axis;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(gx, gy);
      ctx.lineTo(gx, gy + gh);
      ctx.lineTo(gx + gw, gy + gh);
      ctx.stroke();

      ctx.fillStyle = c.textMuted;
      drawRichText(ctx, 'h (m)', gx - 4, gy - 10, 10, '600', 'center');
      drawRichText(ctx, 't^2 (s^2)', gx + gw - 16, gy + gh + 18, 10, '600', 'right');

      // Fit line h = (g/2) t^2
      ctx.strokeStyle = PALETTE.cyan;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(gx, gy + gh);
      ctx.lineTo(gx + gw, gy);
      ctx.stroke();

      // Measured photogate points
      for (const gate of gates) {
        if (!gate.passed) continue;
        const sx = gx + ((gate.tg * gate.tg) / Math.max(1e-4, t2Max)) * gw;
        const sy = gy + gh - (gate.hd / H) * gh;
        ctx.fillStyle = PALETTE.emerald;
        ctx.beginPath();
        ctx.arc(sx, sy, 5.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }

      // Slope callout
      ctx.fillStyle = c.text;
      drawRichText(ctx, `Doğru Eğimi: ${fmt(g / 2, 2)} m/s²`, (pTL.x + pBR.x) * 0.5, pBR.y - 16, 11, '700', 'center');
      ctx.restore();
    },
    measure(state) {
      const g = Number(state.g);
      const tFall = Math.sqrt((2 * state.H) / g);
      const t = Math.min(state.simT, tFall);
      const hDrop = 0.5 * g * t * t;
      const v = g * t;
      const t2Max = (2 * state.H) / g;
      return {
        metrics: [
          { label: 'Geçen Süre', value: fmt(t, 2), unit: 's' },
          { label: 'Düşme Mesafesi', value: fmt(hDrop, 2), unit: 'm' },
          { label: 'Anlık Hız', value: fmt(v, 2), unit: 'm/s' },
          { label: 'Süre Karesi', value: fmt(t * t, 2), unit: 's²' },
          { label: 'Grafik Eğimi', value: fmt(g / 2, 2), unit: 'm/s²' },
          { label: 'Ölçülen g', value: fmt(g, 2), unit: 'm/s²' }
        ],
        headers: ['H (m)', 'm (kg)', 't (s)', 't² (s²)', 'Düşme mesafesi (m)', 't_son (s)', 'Eğim (m/s²)', 'g (m/s²)'],
        row: [fmt(state.H, 1), fmt(state.mass, 1), fmt(t, 2), fmt(t * t, 2), fmt(hDrop, 2),
          fmt(tFall, 2), fmt(g / 2, 2), fmt(g, 2)],
        plot: {
          title: 'Konum - Zaman Karesi',
          xLabel: 't² (s²)',
          yLabel: 'Düşülen mesafe (m)',
          xMin: 0,
          xMax: Math.max(1, t2Max),
          yMin: 0,
          yMax: state.H * 1.1,
          color: PALETTE.cyan,
          curveFn: (t2) => 0.5 * g * t2,
          point: { x: t * t, y: hDrop }
        }
      };
    }
  },

  /* =========================================================================
   * 3. FİZ.10.2.2 — Kule Vinçlerde İş, Enerji ve Mekanik Güç
   * ========================================================================= */
  {
    code: 'FİZ.10.2.2',
    grade: 10,
    theme: 'Enerji',
    mode: '2d',
    title: 'Kule Vinçte İş ve Güç',
    skill: 'FBAB • İş-Enerji Teoremi ve Mekanik Güç Hesabı',
    outcome: 'Sabit hızla yük kaldıran bir kule vinçte yapılan mekanik işi, kazanılan potansiyel enerjiyi ve motor gücünü nicel olarak analiz eder.',
    context: 'Bir şantiye kule vincinin farklı kütleli beton blokları belirli yüksekliğe sabit hızla kaldırma süresini ve güç gereksinimini belirlemek.',
    steps: [
      'Yük kütlesi (m), hedef yükseklik (h) ve vinç motor gücü (P) sürgülerini ayarlayın.',
      'Yük sabit hızla yükselirken halat gerilmesi ile ağırlık vektörlerinin eşit büyüklükte olduğunu gözlemleyin.',
      'Motor gücünü 2 katına çıkardığınızda yapılan işin değişmediğini, ancak kaldırma süresinin yarıya indiğini doğrulayın.',
      'Motor gücü ile kaldırma hızı arasındaki ilişkiyi metrik panelinden inceleyin.'
    ],
    misconception: 'Daha güçlü vinç aynı yükü aynı yüksekliğe çıkarırken daha fazla iş yapar yanılgısı; yapılan iş aynıdır, güçlü vinç aynı işi daha kısa sürede tamamlar.',
    boundary: 'Yükün kalkış ve duruş ivmelenme süreleri ile makara sürtünmeleri ihmal edilir; motor verimi %100 kabul edilir.',
    legend: [
      { color: PALETTE.emerald, label: 'Halat Gerilmesi' },
      { color: PALETTE.orange, label: 'Yük Ağırlığı' },
      { color: PALETTE.amber, label: 'Kazanılan Enerji' }
    ],
    controls: [
      { id: 'm', label: 'Yük Kütlesi', min: 100, max: 2000, step: 100, default: 500, unit: 'kg' },
      { id: 'h', label: 'Yükseklik', min: 5, max: 40, step: 1, default: 20, unit: 'm' },
      { id: 'P', label: 'Motor Gücü', min: 2000, max: 40000, step: 1000, default: 10000, unit: 'W' }
    ],
    presets: [
      { label: 'Standart (10 kW)', values: { m: 500, h: 20, P: 10000 } },
      { label: 'Yüksek Güç', values: { m: 500, h: 20, P: 20000 } },
      { label: 'Ağır Yük', values: { m: 1500, h: 30, P: 30000 } }
    ],
    probe: {
      question: '10 kW gücündeki bir kule vinç, 500 kg kütleli bir yükü sabit hızla 20 m yüksekliğe kaç saniyede çıkarır? (g = 10 m/s^2 alınız)',
      options: ['5 s', '10 s', '20 s', '25 s'],
      correct: 1,
      explanation: '500 kg kütleli yükün ağırlığı 5000 N olup 20 m yükseltildiğinde 5000 · 20 = 100 000 J (100 kJ) potansiyel enerji kazanır. Saniyede 10 kJ iş yapan 10 kW gücündeki motor bu işlemi 100 / 10 = 10 s içinde tamamlar.'
    },
    onControlChange(state) {
      state.simT = 0;
      state.finished = false;
    },
    init(state) {
      state.simT = 0;
      state.finished = false;
    },
    update(state, dt) {
      const { tTotal } = craneLift(state);
      state.simT = Math.min(tTotal, state.simT + dt);
      if (state.simT >= tTotal) state.finished = true;
    },
    render2D(lab, state) {
      lab.setView(0, 0, 22);
      const ctx = lab.ctx;
      const c = lab.colors;

      const { G, Wtot, yNow, Wnow } = craneLift(state);

      const groundY = -5.2;
      const jibY = 4.6;
      const loadX = 1.6;
      const mapH = (hm) => groundY + 0.9 + (hm / 40) * (jibY - groundY - 2.3);

      lab.drawGround(groundY, -10, 10);

      // Crane Lattice Mast
      ctx.save();
      const mastX = -5.4;
      const pM1 = lab.toScreen(mastX - 0.55, groundY);
      const pM2 = lab.toScreen(mastX + 0.55, groundY);
      const pMT1 = lab.toScreen(mastX - 0.55, jibY + 1.4);
      const pMT2 = lab.toScreen(mastX + 0.55, jibY + 1.4);
      ctx.strokeStyle = PALETTE.amber;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(pM1.x, pM1.y);
      ctx.lineTo(pMT1.x, pMT1.y);
      ctx.moveTo(pM2.x, pM2.y);
      ctx.lineTo(pMT2.x, pMT2.y);
      // Cross-bracing
      for (let i = 0; i < 8; i++) {
        const yA = groundY + (i / 8) * (jibY + 1.4 - groundY);
        const yB = groundY + ((i + 1) / 8) * (jibY + 1.4 - groundY);
        const aL = lab.toScreen(mastX - 0.55, yA);
        const aR = lab.toScreen(mastX + 0.55, yA);
        const bL = lab.toScreen(mastX - 0.55, yB);
        const bR = lab.toScreen(mastX + 0.55, yB);
        ctx.moveTo(aL.x, aL.y);
        ctx.lineTo(bR.x, bR.y);
        ctx.moveTo(aR.x, aR.y);
        ctx.lineTo(bL.x, bL.y);
      }
      ctx.stroke();

      // Horizontal Jib & Counterweight
      const pJibL = lab.toScreen(-8.6, jibY);
      const pJibR = lab.toScreen(4.6, jibY);
      const pApex = lab.toScreen(mastX, jibY + 1.6);
      ctx.strokeStyle = PALETTE.amber;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(pJibL.x, pJibL.y);
      ctx.lineTo(pJibR.x, pJibR.y);
      ctx.stroke();

      // Guy cables
      ctx.strokeStyle = c.metal;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(pJibL.x + 8, pJibL.y);
      ctx.lineTo(pApex.x, pApex.y);
      ctx.lineTo(pJibR.x - 16, pJibR.y);
      ctx.stroke();

      // Counterweight block & Operator Cabin with glass window
      const pCW = lab.toScreen(-8.0, jibY - 0.45);
      const cwGrad = ctx.createLinearGradient(pCW.x - 18, pCW.y - 14, pCW.x + 18, pCW.y + 14);
      cwGrad.addColorStop(0, '#64748b');
      cwGrad.addColorStop(1, '#1e293b');
      ctx.fillStyle = cwGrad;
      ctx.strokeStyle = c.metalLight;
      ctx.lineWidth = 1.4;
      ctx.fillRect(pCW.x - 18, pCW.y - 12, 36, 24);
      ctx.strokeRect(pCW.x - 18, pCW.y - 12, 36, 24);

      const pCab = lab.toScreen(mastX + 0.85, jibY - 0.65);
      ctx.fillStyle = '#d97706';
      ctx.beginPath();
      ctx.roundRect(pCab.x - 10, pCab.y - 12, 22, 24, 4);
      ctx.fill();
      ctx.fillStyle = 'rgba(186, 230, 253, 0.78)';
      ctx.fillRect(pCab.x - 4, pCab.y - 8, 13, 12);
      ctx.restore();

      // Target height dashed line
      const yTargetW = mapH(state.h);
      const pT1 = lab.toScreen(-0.8, yTargetW);
      const pT2 = lab.toScreen(4.4, yTargetW);
      ctx.save();
      ctx.strokeStyle = PALETTE.emerald;
      ctx.lineWidth = 1.6;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      ctx.moveTo(pT1.x, pT1.y);
      ctx.lineTo(pT2.x, pT2.y);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = PALETTE.emerald;
      drawRichText(ctx, `Hedef h = ${state.h} m`, pT2.x + 6, pT2.y, 10, '700', 'left');
      ctx.restore();

      // Trolley, pulley, cable, and load
      const loadY = mapH(yNow);
      lab.drawPulley(loadX, jibY - 0.15, 0.32, yNow * 2.4);
      lab.drawCord(loadX, jibY - 0.4, loadX, loadY + 0.65, c.metal);
      lab.drawBlock(loadX, loadY, 1.7, 1.2, { color: PALETTE.blue, label: `${state.m} kg` });

      // Force vectors T and G
      const fLen = clamp(G / 8000, 0.9, 2.4);
      lab.drawVector(loadX, loadY + 0.65, 0, fLen, { color: PALETTE.emerald, label: 'T' });
      lab.drawVector(loadX, loadY - 0.65, 0, -fLen, { color: PALETTE.orange, label: 'G' });

      // Right-side Work / Power Energy Gauge
      const gx1 = 6.2, gy1 = -4.2, gw = 2.6, gh = 8.4;
      const pGTop = lab.toScreen(gx1, gy1 + gh);
      const pGBot = lab.toScreen(gx1 + gw, gy1);
      const frac = clamp(Wnow / Math.max(1, Wtot), 0, 1);
      ctx.save();
      ctx.fillStyle = c.cardBg || 'rgba(15, 23, 42, 0.55)';
      ctx.strokeStyle = c.gridMajor || 'rgba(148, 163, 184, 0.3)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.roundRect(pGTop.x, pGTop.y, pGBot.x - pGTop.x, pGBot.y - pGTop.y, 8);
      ctx.fill();
      ctx.stroke();

      const barH = (pGBot.y - pGTop.y - 54) * frac;
      ctx.fillStyle = PALETTE.amber;
      ctx.globalAlpha = 0.85;
      ctx.fillRect(pGTop.x + 18, pGBot.y - 26 - barH, pGBot.x - pGTop.x - 36, barH);
      ctx.globalAlpha = 1;

      ctx.fillStyle = PALETTE.amber;
      drawRichText(ctx, 'Yapılan İş', (pGTop.x + pGBot.x) * 0.5, pGTop.y + 15, 11, '700', 'center');
      ctx.fillStyle = c.text;
      drawRichText(ctx, `${fmt(Wnow / 1000, 1)} / ${fmt(Wtot / 1000, 1)} kJ`, (pGTop.x + pGBot.x) * 0.5, pGBot.y - 12, 10, '700', 'center');
      ctx.restore();
    },
    measure(state) {
      const { G, Wtot, vLift, tTotal, yNow, Wnow } = craneLift(state);
      return {
        metrics: [
          { label: 'Kaldırma Hızı', value: fmt(vLift, 2), unit: 'm/s' },
          { label: 'Halat Gerilmesi', value: fmt(G / 1000, 2), unit: 'kN' },
          { label: 'Anlık İş', value: fmt(Wnow / 1000, 1), unit: 'kJ' },
          { label: 'Toplam İş', value: fmt(Wtot / 1000, 1), unit: 'kJ' },
          { label: 'Çıkış Süresi', value: fmt(tTotal, 2), unit: 's' },
          { label: 'Motor Gücü', value: fmt(state.P / 1000, 1), unit: 'kW' }
        ],
        headers: ['m (kg)', 'Hedef h (m)', 'P (kW)', 'Anlık y (m)', 'Anlık W (kJ)', 'W_top (kJ)', 'v (m/s)', 't_top (s)'],
        row: [fmt(state.m, 0), fmt(state.h, 0), fmt(state.P / 1000, 1), fmt(yNow, 2), fmt(Wnow / 1000, 1),
          fmt(Wtot / 1000, 1), fmt(vLift, 2), fmt(tTotal, 2)],
        plot: {
          title: 'İş - Yükseklik Grafiği',
          xLabel: 'y (m)',
          yLabel: 'İş (kJ)',
          xMin: 0,
          xMax: state.h,
          yMin: 0,
          yMax: Math.max(10, (Wtot / 1000) * 1.15),
          color: PALETTE.amber,
          curveFn: (yy) => (G * yy) / 1000,
          point: { x: yNow, y: Wnow / 1000 }
        }
      };
    }
  },

  /* =========================================================================
   * 4. FİZ.10.2.3 — Enerji Biçimleri ve Dönüşüm Zinciri (Sankey Akışı)
   * ========================================================================= */
  {
    code: 'FİZ.10.2.3',
    grade: 10,
    theme: 'Enerji',
    mode: '2d',
    title: 'Enerji Dönüşüm Zinciri',
    skill: 'FBAB • Enerji Dönüşümü ve Korunum Modellemesi',
    outcome: 'Enerjinin bir biçimden diğerine dönüşümünü (potansiyel, kinetik, elektrik, ışık ve ısı) kayıp enerjilerle birlikte enerji akış diyagramında açıklar.',
    context: 'Hidroelektrik, rüzgar veya güneş kaynağından elde edilen enerjinin jeneratör üzerinden lamba ya da ısıtıcıya aktarılırken nasıl bölündüğünü izlemek.',
    steps: [
      'Enerji kaynağını (Hidroelektrik, Rüzgar, Güneş) ve çıkış cihazını (Işık Diyodu, Akkor Lamba, Isıtıcı) seçin.',
      'Üst şemada enerjinin kaynağından elektrik jeneratörüne ve çıkış cihazına akışını gözlemleyin.',
      'Alt kısımdaki enerji akış çubuklarında faydalı çıkış + ısı kaybı toplamının daima giriş gücüne eşit olduğunu doğrulayın.',
      'Akkor lamba yerine ışık diyodu seçerek toplam sistem veriminin nasıl arttığını karşılaştırın.'
    ],
    misconception: 'Dönüşüm sırasında ısıya dönüşen enerji yok olur yanılgısı; enerji asla yok olmaz, yalnızca mekanik/ışık dışındaki ısı biçimine dönüşerek çevreye yayılır.',
    boundary: 'Kararlı hal (sürekli akış) rejimi incelenir; iletim hattı direnci jeneratör verimi içine dahil edilmiştir.',
    legend: [
      { color: PALETTE.cyan, label: 'Kaynak Enerjisi' },
      { color: PALETTE.amber, label: 'Elektrik' },
      { color: PALETTE.emerald, label: 'Faydalı Çıkış' },
      { color: PALETTE.red, label: 'Isı Kaybı' }
    ],
    controls: [
      {
        id: 'source',
        label: 'Enerji Kaynağı',
        type: 'select',
        default: 'hydro',
        options: [
          { value: 'hydro', label: 'Hidroelektrik' },
          { value: 'wind', label: 'Rüzgar Türbini' },
          { value: 'solar', label: 'Güneş Paneli' }
        ]
      },
      { id: 'P_in', label: 'Giriş Gücü', min: 100, max: 1000, step: 50, default: 500, unit: 'W' },
      {
        id: 'loadType',
        label: 'Çıkış Cihazı',
        type: 'select',
        default: 'led',
        options: [
          { value: 'led', label: 'Işık Diyodu (%80)' },
          { value: 'incandescent', label: 'Akkor Lamba (%10)' },
          { value: 'heater', label: 'Isıtıcı (%95)' }
        ]
      }
    ],
    presets: [
      { label: 'Hidro + Diyot', values: { source: 'hydro', P_in: 600, loadType: 'led' } },
      { label: 'Hidro + Akkor', values: { source: 'hydro', P_in: 600, loadType: 'incandescent' } },
      { label: 'Güneş + Diyot', values: { source: 'solar', P_in: 800, loadType: 'led' } }
    ],
    probe: {
      question: 'Giriş gücü 500 W olan bir sistemde %75 verimle elektrik üretilip %80 verimli bir ışık diyodu lambaya aktarılırsa, ışık gücü ve toplam ısı kaybı sırasıyla kaç W olur?',
      options: ['300 W ışık, 200 W ısı', '375 W ışık, 125 W ısı', '400 W ışık, 100 W ısı', '250 W ışık, 250 W ısı'],
      correct: 0,
      explanation: 'Elektrik gücü P_el = 500·0.75 = 375 W. Işık diyodu gücü P_ışık = 375·0.80 = 300 W. Toplam ısı kaybı = 500 - 300 = 200 W (enerji korunur).'
    },
    init(state) {
      state.phase = 0;
    },
    update(state, dt) {
      state.phase += dt * (1.2 + state.P_in / 400);
    },
    render2D(lab, state) {
      lab.setView(0, 0.1, 22.5);
      const ctx = lab.ctx;
      const c = lab.colors;

      const srcEta = state.source === 'hydro' ? 0.78 : (state.source === 'wind' ? 0.42 : 0.22);
      const loadEta = state.loadType === 'led' ? 0.80 : (state.loadType === 'incandescent' ? 0.10 : 0.95);
      const P_in = state.P_in;
      const P_el = P_in * srcEta;
      const P_useful = P_el * loadEta;
      const P_loss1 = P_in - P_el;
      const P_loss2 = P_el - P_useful;
      const P_lossTot = P_loss1 + P_loss2;
      const etaTot = srcEta * loadEta * 100;

      const drawNode = (wx, wy, wW, hW, title, sub, color) => {
        const p1 = lab.toScreen(wx - wW / 2, wy + hW / 2);
        const p2 = lab.toScreen(wx + wW / 2, wy - hW / 2);
        ctx.save();
        ctx.shadowColor = 'rgba(0, 0, 0, 0.30)';
        ctx.shadowBlur = 12;
        ctx.shadowOffsetY = 4;
        const nGrad = ctx.createLinearGradient(p1.x, p1.y, p1.x, p2.y);
        nGrad.addColorStop(0, lab.isDark ? '#1e293b' : '#f8fafc');
        nGrad.addColorStop(1, lab.isDark ? '#0f172a' : '#e2e8f0');
        ctx.fillStyle = nGrad;
        ctx.strokeStyle = color;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.roundRect(p1.x, p1.y, p2.x - p1.x, p2.y - p1.y, 10);
        ctx.fill();
        ctx.shadowColor = 'transparent';
        ctx.stroke();

        // Top glowing accent header strip
        ctx.fillStyle = color;
        ctx.globalAlpha = 0.20;
        ctx.fillRect(p1.x + 2, p1.y + 2, p2.x - p1.x - 4, 24);
        ctx.globalAlpha = 1;

        ctx.fillStyle = color;
        drawRichText(ctx, title, (p1.x + p2.x) * 0.5, p1.y + 14, 11.2, '700', 'center');
        ctx.fillStyle = c.text;
        drawRichText(ctx, sub, (p1.x + p2.x) * 0.5, p2.y - 13, 10.5, '700', 'center');
        ctx.restore();
      };

      // Curved Sankey energy-transfer ribbons proportional to power
      const drawSankeyRibbon = (x1, y1, x2, y2, thickPx, colA, colB) => {
        const p1 = lab.toScreen(x1, y1);
        const p2 = lab.toScreen(x2, y2);
        const g = ctx.createLinearGradient(p1.x, p1.y, p2.x, p2.y);
        g.addColorStop(0, colA);
        g.addColorStop(1, colB);
        ctx.save();
        ctx.strokeStyle = g;
        ctx.globalAlpha = 0.32;
        ctx.lineWidth = clamp(thickPx, 5, 30);
        ctx.lineCap = 'butt';
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.bezierCurveTo((p1.x + p2.x) * 0.5, p1.y, (p1.x + p2.x) * 0.5, p2.y, p2.x, p2.y);
        ctx.stroke();
        ctx.restore();
      };

      const ribScale = 26 / Math.max(100, P_in);
      drawSankeyRibbon(-4.7, 3.1, -2.3, 3.1, P_in * ribScale, PALETTE.cyan, PALETTE.amber);
      drawSankeyRibbon(2.3, 3.1, 4.7, 3.1, P_el * ribScale, PALETTE.amber, PALETTE.emerald);
      // Downward curved thermal waste plumes from converter & load
      drawSankeyRibbon(0, 1.5, -1.6, 0.35, P_loss1 * ribScale * 0.75, PALETTE.orange, PALETTE.red);
      drawSankeyRibbon(6.8, 1.5, 5.2, 0.35, P_loss2 * ribScale * 0.75, PALETTE.orange, PALETTE.red);

      // Animated energy flow pipes + carrier dots between nodes
      drawWire(lab, [[-4.7, 3.1], [-2.3, 3.1]], PALETTE.cyan, 3.2);
      drawCarrierDots(lab, [[-4.7, 3.1], [-2.3, 3.1]], state.phase, 0.75, PALETTE.cyan, 4);
      drawWire(lab, [[2.3, 3.1], [4.7, 3.1]], PALETTE.amber, 3.2);
      drawCarrierDots(lab, [[2.3, 3.1], [4.7, 3.1]], state.phase * 1.1, 0.75, PALETTE.amber, 4);

      // Top Stage Chain (3 nodes)
      const srcName = state.source === 'hydro' ? 'Baraj / Su (E_p)' : (state.source === 'wind' ? 'Rüzgar (E_k)' : 'Güneş (Işık)');
      const midName = state.source === 'solar' ? 'Fotovoltaik Panel' : 'Türbin + Jeneratör';
      const loadName = state.loadType === 'led' ? 'Işık Diyodu' : (state.loadType === 'incandescent' ? 'Akkor Lamba' : 'Isıtıcı');

      drawNode(-7.0, 3.1, 4.6, 3.2, srcName, `${fmt(P_in, 0)} W Giriş`, PALETTE.cyan);
      drawNode(0.0, 3.1, 4.6, 3.2, midName, `${fmt(P_el, 0)} W (η=%${Math.round(srcEta * 100)})`, PALETTE.amber);
      drawNode(7.0, 3.1, 4.6, 3.2, loadName, `${fmt(P_useful, 0)} W Faydalı`, PALETTE.emerald);

      // Custom animated apparatus icons inside each of the 3 stage nodes
      ctx.save();
      // Node 1 icon (Source)
      const pSrc = lab.toScreen(-7.0, 3.05);
      if (state.source === 'hydro') {
        ctx.fillStyle = 'rgba(6, 182, 212, 0.45)';
        ctx.fillRect(pSrc.x - 26, pSrc.y - 10, 22, 22);
        ctx.fillStyle = '#64748b';
        ctx.beginPath();
        ctx.moveTo(pSrc.x - 4, pSrc.y - 12); ctx.lineTo(pSrc.x + 8, pSrc.y + 12); ctx.lineTo(pSrc.x - 4, pSrc.y + 12);
        ctx.closePath(); ctx.fill();
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(pSrc.x + 2, pSrc.y - 2);
        ctx.quadraticCurveTo(pSrc.x + 18, pSrc.y - 2, pSrc.x + 22, pSrc.y + 12);
        ctx.stroke();
      } else if (state.source === 'wind') {
        ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 2.6;
        ctx.beginPath(); ctx.moveTo(pSrc.x, pSrc.y + 16); ctx.lineTo(pSrc.x, pSrc.y - 2); ctx.stroke();
        ctx.save();
        ctx.translate(pSrc.x, pSrc.y - 2);
        ctx.rotate(state.phase * 2.1);
        ctx.strokeStyle = PALETTE.cyan; ctx.lineWidth = 2.4;
        for (let b = 0; b < 3; b++) {
          ctx.rotate((Math.PI * 2) / 3);
          ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -15); ctx.stroke();
        }
        ctx.restore();
      } else {
        const sunG = ctx.createRadialGradient(pSrc.x, pSrc.y, 2, pSrc.x, pSrc.y, 18);
        sunG.addColorStop(0, '#fef08a'); sunG.addColorStop(0.55, '#f59e0b'); sunG.addColorStop(1, 'rgba(245,158,11,0)');
        ctx.fillStyle = sunG;
        ctx.beginPath(); ctx.arc(pSrc.x, pSrc.y, 18, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#fde047';
        ctx.beginPath(); ctx.arc(pSrc.x, pSrc.y, 9, 0, Math.PI * 2); ctx.fill();
      }

      // Node 2 icon (Converter: Copper-wound stator + spinning rotor or PV grid)
      const pc = lab.toScreen(0, 3.05);
      if (state.source !== 'solar') {
        ctx.strokeStyle = '#d97706'; ctx.lineWidth = 2.2;
        ctx.beginPath(); ctx.arc(pc.x, pc.y, 16, 0, Math.PI * 2); ctx.stroke();
        ctx.save();
        ctx.translate(pc.x, pc.y);
        ctx.rotate(state.phase * 2.4);
        ctx.strokeStyle = PALETTE.amber; ctx.lineWidth = 2.6;
        for (let i = 0; i < 4; i++) {
          ctx.rotate(Math.PI / 2);
          ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(13, 0); ctx.stroke();
        }
        ctx.fillStyle = '#f8fafc';
        ctx.beginPath(); ctx.arc(0, 0, 3.5, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      } else {
        ctx.fillStyle = '#1e3a8a'; ctx.strokeStyle = '#60a5fa'; ctx.lineWidth = 1.4;
        ctx.fillRect(pc.x - 20, pc.y - 11, 40, 22);
        ctx.strokeRect(pc.x - 20, pc.y - 11, 40, 22);
        ctx.strokeStyle = 'rgba(147, 197, 253, 0.55)'; ctx.lineWidth = 1;
        for (let gx = -10; gx <= 10; gx += 10) {
          ctx.beginPath(); ctx.moveTo(pc.x + gx, pc.y - 11); ctx.lineTo(pc.x + gx, pc.y + 11); ctx.stroke();
        }
        ctx.beginPath(); ctx.moveTo(pc.x - 20, pc.y); ctx.lineTo(pc.x + 20, pc.y); ctx.stroke();
      }

      // Node 3 icon (Load with radiant glow)
      const pLoad = lab.toScreen(7.0, 3.05);
      const glowR = 22 + (P_useful / 1000) * 28;
      const glowCol = state.loadType === 'heater' ? PALETTE.red : (state.loadType === 'led' ? PALETTE.emerald : PALETTE.amber);
      const gr = ctx.createRadialGradient(pLoad.x, pLoad.y, 4, pLoad.x, pLoad.y, glowR);
      gr.addColorStop(0, glowCol);
      gr.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.globalAlpha = 0.28 + 0.45 * (P_useful / Math.max(1, P_in));
      ctx.fillStyle = gr;
      ctx.beginPath(); ctx.arc(pLoad.x, pLoad.y, glowR, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 1;

      if (state.loadType === 'heater') {
        ctx.strokeStyle = '#fb923c'; ctx.lineWidth = 2.8;
        ctx.beginPath();
        for (let k = 0; k <= 6; k++) {
          const hx = pLoad.x - 18 + k * 6;
          const hy = pLoad.y + (k % 2 === 0 ? -7 : 7);
          if (k === 0) ctx.moveTo(hx, hy); else ctx.lineTo(hx, hy);
        }
        ctx.stroke();
      } else {
        ctx.fillStyle = state.loadType === 'led' ? '#6ee7b7' : '#fef08a';
        ctx.strokeStyle = glowCol; ctx.lineWidth = 1.8;
        ctx.beginPath(); ctx.arc(pLoad.x, pLoad.y - 2, 11, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#94a3b8';
        ctx.fillRect(pLoad.x - 5, pLoad.y + 8, 10, 6);
      }

      // Loss callout pills under converter and load
      ctx.fillStyle = PALETTE.red;
      drawRichText(ctx, `−${fmt(P_loss1, 0)} W Isı`, lab.toScreen(-1.8, 0.35).x, lab.toScreen(-1.8, 0.35).y, 10, '700', 'center');
      drawRichText(ctx, `−${fmt(P_loss2, 0)} W Isı`, lab.toScreen(5.0, 0.35).x, lab.toScreen(5.0, 0.35).y, 10, '700', 'center');

      // Bottom Sankey / Stacked Conservation Bars with rounded metallic frames
      const drawBarRow = (wy, label, segments) => {
        const pL = lab.toScreen(-9.2, wy);
        const pR = lab.toScreen(9.2, wy);
        const totalW = pR.x - pL.x;
        const barH = 26;
        ctx.fillStyle = c.textMuted;
        drawRichText(ctx, label, pL.x, pL.y - 20, 11, '700', 'left');
        let curX = pL.x;
        for (const seg of segments) {
          const segW = Math.max(0, (seg.val / Math.max(1, P_in)) * totalW);
          if (segW > 1) {
            const bg = ctx.createLinearGradient(0, pL.y - barH / 2, 0, pL.y + barH / 2);
            bg.addColorStop(0, seg.color);
            bg.addColorStop(1, lab._shadeColor ? lab._shadeColor(seg.color, -22) : seg.color);
            ctx.fillStyle = bg;
            ctx.fillRect(curX, pL.y - barH / 2, segW, barH);
            if (segW > 64) {
              ctx.fillStyle = '#0f172a';
              drawRichText(ctx, `${seg.name} ${fmt(seg.val, 0)} W`, curX + segW * 0.5, pL.y, 10, '700', 'center');
            }
            curX += segW;
          }
        }
        ctx.strokeStyle = c.axis;
        ctx.lineWidth = 1.4;
        ctx.strokeRect(pL.x, pL.y - barH / 2, totalW, barH);
      };

      drawBarRow(-1.0, '1. Giriş Enerjisi (%100)', [{ name: 'Giriş', val: P_in, color: PALETTE.cyan }]);
      drawBarRow(-3.0, '2. Dönüştürücü Çıkışı', [
        { name: 'Elektrik', val: P_el, color: PALETTE.amber },
        { name: 'Isı Kaybı', val: P_loss1, color: PALETTE.red }
      ]);
      drawBarRow(-5.0, `3. Nihai Enerji Dengesi (Toplam Verim: %${fmt(etaTot, 1)})`, [
        { name: 'Faydalı', val: P_useful, color: PALETTE.emerald },
        { name: 'Toplam Kayıp', val: P_lossTot, color: PALETTE.red }
      ]);
      ctx.restore();
    },
    measure(state) {
      const srcEta = state.source === 'hydro' ? 0.78 : (state.source === 'wind' ? 0.42 : 0.22);
      const loadEta = state.loadType === 'led' ? 0.80 : (state.loadType === 'incandescent' ? 0.10 : 0.95);
      const P_in = state.P_in;
      const P_el = P_in * srcEta;
      const P_useful = P_el * loadEta;
      const P_loss = P_in - P_useful;
      const etaTot = srcEta * loadEta * 100;
      return {
        metrics: [
          { label: 'Giriş Gücü', value: fmt(P_in, 0), unit: 'W' },
          { label: 'Elektrik Gücü', value: fmt(P_el, 1), unit: 'W' },
          { label: 'Faydalı Çıkış', value: fmt(P_useful, 1), unit: 'W' },
          { label: 'Isı Kaybı', value: fmt(P_loss, 1), unit: 'W' },
          { label: 'Toplam Verim', value: fmt(etaTot, 1), unit: '%' },
          { label: 'Toplam Güç', value: fmt(P_useful + P_loss, 0), unit: 'W' }
        ],
        headers: ['Kaynak', 'Cihaz', 'P_gir (W)', 'P_el (W)', 'P_fay (W)', 'Verim (%)'],
        row: [
          ({ hydro: 'Hidroelektrik', wind: 'Rüzgar', solar: 'Güneş' }[state.source] || state.source),
          ({ led: 'LED Lamba', incandescent: 'Akkor Ampul', heater: 'Isıtıcı' }[state.loadType] || state.loadType),
          fmt(P_in, 0),
          fmt(P_el, 1),
          fmt(P_useful, 1),
          fmt(etaTot, 1)
        ],
        plot: {
          title: 'Çıkış - Giriş Gücü',
          xLabel: 'P_gir (W)',
          yLabel: 'Çıkış gücü (W)',
          xMin: 0,
          xMax: 1000,
          yMin: 0,
          yMax: 1000,
          color: PALETTE.emerald,
          curveFn: (pin) => pin * srcEta * loadEta,
          secondaryFn: (pin) => pin,
          secondaryColor: PALETTE.slate,
          point: { x: P_in, y: P_useful }
        }
      };
    }
  },

  /* =========================================================================
   * 5. FİZ.10.2.5 — Yenilenebilir ve Yenilenemeyen Enerji Kaynakları & Verim
   * ========================================================================= */
  {
    code: 'FİZ.10.2.5',
    grade: 10,
    theme: 'Enerji',
    mode: '2d',
    title: 'Enerji Kaynakları ve Verim',
    skill: 'FBAB • Santral Verimi, Rüzgar Gücü ve Çevresel Etki',
    outcome: 'Güneş paneli, rüzgar türbini, hidroelektrik ve termik santralleri çıkış gücü, verim ve CO_2 emisyonu açısından karşılaştırır.',
    context: 'Bir bölgenin elektrik ihtiyacını karşılamak için farklı yenilenebilir ve fosil yakıtlı santrallerin güç üretimini ve karbon ayak izini analiz etmek.',
    steps: [
      'Santral türünü seçin ve kaynak şiddeti (rüzgar hızı / ışınım / debi / yakıt akışı) sürgüsünü değiştirin.',
      'Rüzgar türbininde rüzgar hızı v iki katına çıktığında çıkış gücünün hızın küpüyle orantılı olarak 8 katına fırladığını gözlemleyin.',
      'Sağdaki karşılaştırma çubuklarında 4 santralin verim (%) ve CO_2 emisyon değerlerini (g/kWh) kıyaslayın.',
      'Termik santralin yüksek karbon salımı ile yenilenebilir kaynakların sıfır doğrudan emisyon farkını inceleyin.'
    ],
    misconception: 'Rüzgar hızı 2 katına çıkarsa türbin gücü de 2 katına çıkar yanılgısı; hava kütlesi ve kinetik enerji birlikte arttığı için türbin gücü çok daha hızlı (8 kat) artar.',
    boundary: 'Rüzgar türbini için hava yoğunluğu ρ = 1.225 kg/m^3, rotor yarıçapı R = 25 m ve Betz altı güç katsayısı C_p = 0.42 alınmıştır.',
    legend: [
      { color: PALETTE.cyan, label: 'Rüzgar / Hidro' },
      { color: PALETTE.amber, label: 'Güneş Paneli' },
      { color: PALETTE.red, label: 'Termik Santral' }
    ],
    controls: [
      {
        id: 'plant',
        label: 'Santral Türü',
        type: 'select',
        default: 'wind',
        options: [
          { value: 'wind', label: 'Rüzgar Türbini' },
          { value: 'solar', label: 'Güneş Tarlası' },
          { value: 'hydro', label: 'Hidroelektrik' },
          { value: 'thermal', label: 'Termik Santral' }
        ]
      },
      { id: 'resource', label: 'Kaynak Şiddeti', min: 3, max: 15, step: 0.5, default: 10, unit: 'svy' },
      { id: 'units', label: 'Ünite Sayısı', min: 1, max: 5, step: 1, default: 2, unit: 'adet' }
    ],
    presets: [
      { label: 'Rüzgar (10 m/s)', values: { plant: 'wind', resource: 10, units: 2 } },
      { label: 'Güneş Tarlası', values: { plant: 'solar', resource: 10, units: 3 } },
      { label: 'Termik Santral', values: { plant: 'thermal', resource: 10, units: 2 } }
    ],
    probe: {
      question: 'Bir rüzgar türbininde rüzgar hızı 5 m/s değerinden 10 m/s değerine çıkarsa türbinin ürettiği elektriksel güç kaç katına çıkar?',
      options: ['2 katına', '4 katına', '8 katına', '16 katına'],
      correct: 2,
      explanation: 'Rüzgar hızı 2 katına çıktığında birim zamanda kanatlardan geçen hava kütlesi 2 katına ve birim kütlenin kinetik enerjisi 4 katına çıktığından türbin gücü 2 · 4 = 8 katına çıkar.'
    },
    init(state) {
      state.angle = 0;
    },
    update(state, dt) {
      state.angle += dt * (0.6 + state.resource * 0.25);
    },
    render2D(lab, state) {
      lab.setView(0, 0, 22);
      const ctx = lab.ctx;
      const c = lab.colors;

      const calcPlant = (type, r, n) => {
        if (type === 'wind') {
          const A = Math.PI * 25 * 25;
          const P = n * 0.5 * 1.225 * A * Math.pow(r, 3) * 0.42 / 1000; // kW
          return { P, eta: 42, co2: 0, renewable: 'Evet', color: PALETTE.cyan, name: 'Rüzgar' };
        }
        if (type === 'solar') {
          const I = r * 70; // W/m^2
          const A = 3000;
          const P = (n * I * A * 0.22) / 1000; // kW
          return { P, eta: 22, co2: 0, renewable: 'Evet', color: PALETTE.amber, name: 'Güneş' };
        }
        if (type === 'hydro') {
          const Q = r * 0.9; // m^3/s
          const h = 45;
          const P = (n * 1000 * CONST.g * Q * h * 0.88) / 1000; // kW
          return { P, eta: 88, co2: 0, renewable: 'Evet', color: PALETTE.blue, name: 'Hidro' };
        }
        const P = n * r * 260 * 0.36; // kW
        return { P, eta: 36, co2: 900, renewable: 'Hayır', color: PALETTE.red, name: 'Termik' };
      };

      const active = calcPlant(state.plant, state.resource, state.units);
      const all = ['wind', 'solar', 'hydro', 'thermal'].map((k) => ({ key: k, ...calcPlant(k, state.resource, state.units) }));

      // Left Visual Stage: Framed scenic backdrop + bench
      const stTL = lab.toScreen(-10.2, 5.2);
      const stBR = lab.toScreen(-0.4, -4.4);
      ctx.save();
      const skyG = ctx.createLinearGradient(0, stTL.y, 0, stBR.y);
      if (state.plant === 'thermal') {
        skyG.addColorStop(0, lab.isDark ? 'rgba(69, 10, 10, 0.35)' : 'rgba(254, 226, 226, 0.55)');
        skyG.addColorStop(1, lab.isDark ? 'rgba(15, 23, 42, 0.55)' : 'rgba(226, 232, 240, 0.70)');
      } else {
        skyG.addColorStop(0, lab.isDark ? 'rgba(14, 116, 144, 0.25)' : 'rgba(186, 230, 253, 0.55)');
        skyG.addColorStop(1, lab.isDark ? 'rgba(15, 23, 42, 0.48)' : 'rgba(241, 245, 249, 0.72)');
      }
      ctx.fillStyle = skyG;
      ctx.strokeStyle = c.gridMajor || 'rgba(148, 163, 184, 0.28)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.roundRect(stTL.x, stTL.y, stBR.x - stTL.x, stBR.y - stTL.y, 10);
      ctx.fill();
      ctx.stroke();
      ctx.clip();

      if (state.plant === 'wind') {
        const hub = lab.toScreen(-5.3, 1.3);
        const base = lab.toScreen(-5.3, -4.4);
        // Animated wind streamlines
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.42)';
        ctx.lineWidth = 1.8;
        for (let wy = -2.4; wy <= 3.6; wy += 1.5) {
          const sx = -10.0 + ((state.angle * 1.9 + wy * 1.3) % 4.5);
          const pW1 = lab.toScreen(sx, wy);
          const pW2 = lab.toScreen(sx + 1.6, wy);
          ctx.beginPath(); ctx.moveTo(pW1.x, pW1.y); ctx.lineTo(pW2.x, pW2.y); ctx.stroke();
        }
        // Tapered steel wind turbine tower with metallic shading
        const towGrad = ctx.createLinearGradient(hub.x - 11, 0, hub.x + 11, 0);
        towGrad.addColorStop(0, '#475569');
        towGrad.addColorStop(0.45, '#f8fafc');
        towGrad.addColorStop(1, '#334155');
        ctx.fillStyle = towGrad;
        ctx.beginPath();
        ctx.moveTo(base.x - 11, base.y);
        ctx.lineTo(hub.x - 5, hub.y);
        ctx.lineTo(hub.x + 5, hub.y);
        ctx.lineTo(base.x + 11, base.y);
        ctx.closePath();
        ctx.fill();
        // Nacelle housing
        ctx.fillStyle = '#e2e8f0';
        ctx.strokeStyle = '#475569';
        ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.roundRect(hub.x - 10, hub.y - 8, 22, 16, 6); ctx.fill(); ctx.stroke();

        ctx.translate(hub.x, hub.y);
        ctx.rotate(state.angle);
        for (let i = 0; i < 3; i++) {
          ctx.rotate((2 * Math.PI) / 3);
          const blG = ctx.createLinearGradient(0, 0, 8, -82);
          blG.addColorStop(0, '#e0f2fe');
          blG.addColorStop(0.5, '#38bdf8');
          blG.addColorStop(1, '#0284c7');
          ctx.fillStyle = blG;
          ctx.strokeStyle = '#e0f2fe';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.quadraticCurveTo(10, -34, 2, -82);
          ctx.quadraticCurveTo(-5, -38, 0, 0);
          ctx.fill();
          ctx.stroke();
        }
        const hubGrad = ctx.createRadialGradient(-2, -2, 1, 0, 0, 10);
        hubGrad.addColorStop(0, '#ffffff');
        hubGrad.addColorStop(1, '#475569');
        ctx.fillStyle = hubGrad;
        ctx.beginPath(); ctx.arc(0, 0, 10, 0, Math.PI * 2); ctx.fill();
      } else if (state.plant === 'solar') {
        // Glowing sun with corona & animated photon rays
        const sun = lab.toScreen(-8.2, 3.4);
        const halo = ctx.createRadialGradient(sun.x, sun.y, 10, sun.x, sun.y, 58);
        halo.addColorStop(0, '#fef08a');
        halo.addColorStop(0.45, 'rgba(250, 204, 21, 0.45)');
        halo.addColorStop(1, 'rgba(245, 158, 11, 0)');
        ctx.fillStyle = halo;
        ctx.beginPath(); ctx.arc(sun.x, sun.y, 58, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#fde047';
        ctx.beginPath(); ctx.arc(sun.x, sun.y, 20, 0, Math.PI * 2); ctx.fill();

        // Steel pedestal mount on ground
        const pMnt = lab.toScreen(-5.2, -4.4);
        const pCtr = lab.toScreen(-5.2, -1.6);
        ctx.strokeStyle = '#64748b'; ctx.lineWidth = 7;
        ctx.beginPath(); ctx.moveTo(pMnt.x, pMnt.y); ctx.lineTo(pCtr.x, pCtr.y); ctx.stroke();
        ctx.fillStyle = '#334155';
        ctx.fillRect(pMnt.x - 22, pMnt.y - 6, 44, 6);

        // Animated solar rays hitting angled PV array
        for (let r = 0; r < 4; r++) {
          const sx = sun.x + 12 + r * 10;
          const sy = sun.y + 18 - r * 3;
          const ex = pCtr.x - 52 + r * 34;
          const ey = pCtr.y - 16 - r * 4;
          ctx.strokeStyle = 'rgba(250, 204, 21, 0.48)';
          ctx.lineWidth = 2;
          ctx.setLineDash([6, 5]);
          ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(ex, ey); ctx.stroke();
          const u = (state.angle * 0.28 + r * 0.25) % 1;
          ctx.fillStyle = '#fef9c3';
          ctx.beginPath(); ctx.arc(sx + (ex - sx) * u, sy + (ey - sy) * u, 3.5, 0, Math.PI * 2); ctx.fill();
        }
        ctx.setLineDash([]);

        // Tilted photovoltaic solar array with silicon cell grid & aluminum frame
        ctx.save();
        ctx.translate(pCtr.x, pCtr.y);
        ctx.rotate(-0.34);
        const pvG = ctx.createLinearGradient(-74, -22, 74, 22);
        pvG.addColorStop(0, '#1e3a8a');
        pvG.addColorStop(0.45, '#0284c7');
        pvG.addColorStop(1, '#172554');
        ctx.fillStyle = pvG;
        ctx.strokeStyle = '#cbd5e1';
        ctx.lineWidth = 3;
        ctx.beginPath(); ctx.roundRect(-74, -22, 148, 44, 4); ctx.fill(); ctx.stroke();
        // Silicon cell grid lines
        ctx.strokeStyle = 'rgba(186, 230, 253, 0.45)';
        ctx.lineWidth = 1.1;
        for (let gx = -50; gx <= 50; gx += 25) {
          ctx.beginPath(); ctx.moveTo(gx, -21); ctx.lineTo(gx, 21); ctx.stroke();
        }
        ctx.beginPath(); ctx.moveTo(-73, 0); ctx.lineTo(73, 0); ctx.stroke();
        ctx.restore();
      } else if (state.plant === 'hydro') {
        const damL = lab.toScreen(-10.2, 2.2);
        const damR = lab.toScreen(-5.4, -4.4);
        // Deep reservoir water gradient
        const resG = ctx.createLinearGradient(0, damL.y, 0, damR.y);
        resG.addColorStop(0, 'rgba(56, 189, 248, 0.65)');
        resG.addColorStop(1, 'rgba(2, 132, 199, 0.90)');
        ctx.fillStyle = resG;
        ctx.fillRect(damL.x, damL.y, damR.x - damL.x, damR.y - damL.y);
        // Tailrace water channel on right
        const tailL = lab.toScreen(-4.2, -3.5);
        const tailR = lab.toScreen(-0.4, -4.4);
        ctx.fillStyle = 'rgba(14, 165, 233, 0.55)';
        ctx.fillRect(tailL.x, tailL.y, tailR.x - tailL.x, tailR.y - tailL.y);

        // Reinforced concrete gravity dam wall
        const damG = ctx.createLinearGradient(damR.x - 20, 0, damR.x + 36, 0);
        damG.addColorStop(0, '#64748b');
        damG.addColorStop(0.5, '#94a3b8');
        damG.addColorStop(1, '#334155');
        ctx.fillStyle = damG;
        ctx.beginPath();
        ctx.moveTo(damR.x - 16, damL.y - 16);
        ctx.lineTo(damR.x + 6, damL.y - 16);
        ctx.lineTo(damR.x + 34, damR.y);
        ctx.lineTo(damR.x - 16, damR.y);
        ctx.closePath();
        ctx.fill();

        // Pressurized steel penstock pipe carrying water down to turbine
        const pIn = lab.toScreen(-6.0, 0.4);
        const tC = lab.toScreen(-3.0, -3.3);
        ctx.strokeStyle = '#0284c7';
        ctx.lineWidth = 11;
        ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(pIn.x, pIn.y); ctx.lineTo(tC.x, tC.y); ctx.stroke();
        ctx.strokeStyle = '#7dd3fc';
        ctx.lineWidth = 4;
        ctx.setLineDash([8, 8]);
        ctx.lineDashOffset = -state.angle * 22;
        ctx.stroke();
        ctx.setLineDash([]);

        // Spinning hydro turbine runner inside powerhouse housing
        ctx.fillStyle = '#1e293b';
        ctx.strokeStyle = '#94a3b8';
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(tC.x, tC.y, 24, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.save();
        ctx.translate(tC.x, tC.y);
        ctx.rotate(state.angle * 1.8);
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 3.5;
        for (let i = 0; i < 6; i++) {
          ctx.rotate(Math.PI / 3);
          ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(19, 0); ctx.stroke();
        }
        ctx.fillStyle = '#f8fafc';
        ctx.beginPath(); ctx.arc(0, 0, 5, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      } else {
        // Thermal Power Station: Boiler building + glowing furnace + hyperbolic cooling tower + CO2 plume
        const b1 = lab.toScreen(-9.2, -0.6);
        const b2 = lab.toScreen(-4.8, -4.4);
        const bldG = ctx.createLinearGradient(b1.x, 0, b2.x, 0);
        bldG.addColorStop(0, '#334155');
        bldG.addColorStop(1, '#1e293b');
        ctx.fillStyle = bldG;
        ctx.strokeStyle = '#64748b';
        ctx.lineWidth = 1.6;
        ctx.fillRect(b1.x, b1.y, b2.x - b1.x, b2.y - b1.y);
        ctx.strokeRect(b1.x, b1.y, b2.x - b1.x, b2.y - b1.y);

        // Glowing coal furnace window inside boiler building
        const fW = (b2.x - b1.x) * 0.55;
        const fG = ctx.createRadialGradient(b1.x + (b2.x - b1.x) * 0.5, b2.y - 26, 2, b1.x + (b2.x - b1.x) * 0.5, b2.y - 26, 28);
        fG.addColorStop(0, '#fef08a');
        fG.addColorStop(0.5, '#f97316');
        fG.addColorStop(1, '#991b1b');
        ctx.fillStyle = fG;
        ctx.beginPath(); ctx.roundRect(b1.x + (b2.x - b1.x - fW) * 0.5, b2.y - 42, fW, 28, 4); ctx.fill();

        // Smokestack chimney + warning stripes
        ctx.fillStyle = '#475569';
        ctx.fillRect(b1.x + 16, b1.y - 76, 18, 76);
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(b1.x + 16, b1.y - 70, 18, 8);
        ctx.fillRect(b1.x + 16, b1.y - 54, 18, 8);

        // Hyperbolic concrete cooling tower on right
        const ctB = lab.toScreen(-2.8, -4.4);
        const ctT = lab.toScreen(-2.8, 0.2);
        const ctG = ctx.createLinearGradient(ctB.x - 32, 0, ctB.x + 32, 0);
        ctG.addColorStop(0, '#475569');
        ctG.addColorStop(0.45, '#94a3b8');
        ctG.addColorStop(1, '#1e293b');
        ctx.fillStyle = ctG;
        ctx.beginPath();
        ctx.moveTo(ctB.x - 32, ctB.y);
        ctx.quadraticCurveTo(ctB.x - 16, (ctB.y + ctT.y) * 0.5, ctT.x - 20, ctT.y);
        ctx.lineTo(ctT.x + 20, ctT.y);
        ctx.quadraticCurveTo(ctB.x + 16, (ctB.y + ctT.y) * 0.5, ctB.x + 32, ctB.y);
        ctx.closePath();
        ctx.fill();

        // Drifting CO2 emission smoke plumes
        for (let i = 0; i < 6; i++) {
          const drift = ((state.angle * 18 + i * 22) % 125);
          const alpha = clamp(0.46 - drift / 300, 0.05, 0.46);
          ctx.fillStyle = `rgba(239, 68, 68, ${alpha.toFixed(2)})`;
          ctx.beginPath();
          ctx.arc(b1.x + 25 + drift * 0.65, b1.y - 84 - drift * 0.42, 10 + drift * 0.14, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
      lab.drawLabBench(-4.4, -10.2, -0.4, { thickness: 0.36, ticks: false });

      // Right Comparison Panel (4 plants)
      const pTL = lab.toScreen(0.4, 5.2);
      const pBR = lab.toScreen(10.0, -5.2);
      ctx.save();
      ctx.fillStyle = c.cardBg || 'rgba(15, 23, 42, 0.58)';
      ctx.strokeStyle = c.gridMajor || 'rgba(148, 163, 184, 0.28)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.roundRect(pTL.x, pTL.y, pBR.x - pTL.x, pBR.y - pTL.y, 10);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = c.text;
      drawRichText(ctx, 'Santral Karşılaştırması', (pTL.x + pBR.x) * 0.5, pTL.y + 18, 12, '700', 'center');

      const maxP = Math.max(500, ...all.map((a) => a.P));
      const rowH = (pBR.y - pTL.y - 54) / 4;
      all.forEach((item, idx) => {
        const ry = pTL.y + 44 + idx * rowH;
        const isSel = item.key === state.plant;
        if (isSel) {
          ctx.fillStyle = 'rgba(255,255,255,0.06)';
          ctx.fillRect(pTL.x + 8, ry - 12, pBR.x - pTL.x - 16, rowH - 8);
        }
        ctx.fillStyle = item.color;
        drawRichText(ctx, item.name, pTL.x + 16, ry + 4, 11, isSel ? '800' : '600', 'left');
        const barX = pTL.x + 86;
        const barMaxW = pBR.x - barX - 20;
        const bw = (item.P / maxP) * barMaxW;
        ctx.fillStyle = item.color;
        ctx.fillRect(barX, ry - 4, Math.max(4, bw), 14);
        ctx.fillStyle = c.textMuted;
        drawRichText(
          ctx,
          `${fmt(item.P / 1000, 2)} MW | η=%${item.eta} | CO_2: ${item.co2} g/kWh`,
          barX,
          ry + 22,
          9.5,
          '600',
          'left'
        );
      });
      ctx.restore();
    },
    measure(state) {
      const calc = (r) => {
        if (state.plant === 'wind') return (state.units * 0.5 * 1.225 * Math.PI * 625 * Math.pow(r, 3) * 0.42) / 1000;
        if (state.plant === 'solar') return (state.units * r * 70 * 3000 * 0.22) / 1000;
        if (state.plant === 'hydro') return (state.units * 1000 * CONST.g * (r * 0.9) * 45 * 0.88) / 1000;
        return state.units * r * 260 * 0.36;
      };
      const P = calc(state.resource);
      const eta = state.plant === 'wind' ? 42 : (state.plant === 'solar' ? 22 : (state.plant === 'hydro' ? 88 : 36));
      const co2 = state.plant === 'thermal' ? 900 : 0;
      const dailyMWh = (P * 24) / 1000;
      return {
        metrics: [
          { label: 'Çıkış Gücü', value: fmt(P, 0), unit: 'kW' },
          { label: 'Verim', value: fmt(eta, 0), unit: '%' },
          { label: 'Karbon Salımı', value: fmt(co2, 0), unit: 'g/kWh' },
          { label: 'Günlük Üretim', value: fmt(dailyMWh, 1), unit: 'MWh' },
          { label: 'Kaynak Türü', value: state.plant === 'thermal' ? 'Fosil' : 'Yenilenebilir', unit: '' },
          { label: 'Ünite Sayısı', value: fmt(state.units, 0), unit: 'adet' }
        ],
        headers: ['Santral', 'Şiddet', 'Ünite', 'P (kW)', 'Verim (%)', 'CO_2 (g/kWh)'],
        row: [
          ({ wind: 'Rüzgar', solar: 'Güneş', hydro: 'Hidroelektrik', thermal: 'Termik' }[state.plant] || state.plant),
          fmt(state.resource, 1),
          fmt(state.units, 0),
          fmt(P, 0),
          fmt(eta, 0),
          fmt(co2, 0)
        ],
        plot: {
          title: 'Santral Güç Eğrisi',
          xLabel: 'Kaynak Şiddeti',
          yLabel: 'Güç (kW)',
          xMin: 0,
          xMax: 15,
          yMin: 0,
          yMax: Math.max(500, calc(15) * 1.1),
          color: state.plant === 'thermal' ? PALETTE.red : PALETTE.cyan,
          curveFn: (r) => calc(r),
          point: { x: state.resource, y: P }
        }
      };
    }
  },

  /* =========================================================================
   * 6. FİZ.10.3.2 — İletken ve İyonik Ortamlarda Elektrik Akımı
   * ========================================================================= */
  {
    code: 'FİZ.10.3.2',
    grade: 10,
    theme: 'Elektrik',
    mode: '2d',
    title: 'İletken ve İyonik Akım',
    skill: 'FBAB • Mikroskobik Yük Taşıyıcıları ve Akım Yönü',
    outcome: 'Metal iletkenlerde serbest elektronların sürüklenme hareketini ve elektrolit sıvılarda pozitif-negatif iyonların zıt yönlü hareketini elektrik akımıyla ilişkilendirir.',
    context: 'Bakır bir tel içindeki elektron sürüklenme hızı (v_d) ile tuzlu su (NaCl) elektrolit kabındaki katyon ve anyon göçünü mikroskobik düzeyde karşılaştırmak.',
    steps: [
      'Ortam türünü "Bakır İletken" seçin; mavi serbest elektronların (-) kutuptan (+) kutba, geleneksel akım I yönünün ise (+) dan (-) ye olduğunu gözlemleyin.',
      'Gerilimi (V) artırarak akım şiddetinin (I) ve elektron sürüklenme hızının (v_d) doğrusal arttığını inceleyin.',
      'Ortam türünü "Tuzlu Su Çözeltisi" olarak değiştirin; Na^+ katyonlarının katoda (-), Cl^- anyonlarının anoda (+) doğru zıt yönlerde aktığını gözlemleyin.',
      'İyonik ortamda elektrik akımının her iki cins iyonun toplam yük akışından oluştuğunu doğrulayın.'
    ],
    misconception: 'Metal telde elektrik akımı ışık hızıyla giden elektronlardan oluşur yanılgısı; elektrik alanı çok hızlı yayılır ancak elektronların sürüklenme hızı v_d saniyede milimetrenin kesri kadardır.',
    boundary: 'Bakır tel için kesit alanı A = 1 mm^2 ve serbest elektron yoğunluğu n = 8.5×10^28 m^-3 alınmıştır.',
    legend: [
      { color: PALETTE.blue, label: 'Elektron / Anyon' },
      { color: PALETTE.red, label: 'Pozitif İyon' },
      { color: PALETTE.amber, label: 'Akım Yönü' }
    ],
    controls: [
      {
        id: 'medium',
        label: 'İletim Ortamı',
        type: 'select',
        default: 'metal',
        options: [
          { value: 'metal', label: 'Bakır İletken' },
          { value: 'electrolyte', label: 'Tuzlu Su Çözeltisi' }
        ]
      },
      { id: 'V', label: 'Gerilim', min: 2, max: 24, step: 1, default: 12, unit: 'V' },
      { id: 'R', label: 'Ortam Direnci', min: 2, max: 20, step: 1, default: 6, unit: 'Ω' }
    ],
    presets: [
      { label: 'Bakır Tel', values: { medium: 'metal', V: 12, R: 6 } },
      { label: 'Yüksek Akım', values: { medium: 'metal', V: 24, R: 2 } },
      { label: 'İyonik Çözelti', values: { medium: 'electrolyte', V: 12, R: 6 } }
    ],
    probe: {
      question: 'Bir iyonik elektrolit çözeltisinde 2 saniye boyunca kesitten sağa doğru 4 C pozitif iyon ve sola doğru 6 C negatif iyon geçerse, devredeki elektrik akımı kaç Amperdir?',
      options: ['1 A', '2 A', '5 A', '10 A'],
      correct: 2,
      explanation: 'Zıt yönlerde hareket eden zıt işaretli iyonlar aynı yönde elektrik akımı katkısı oluşturur. 2 saniyede toplam 4 + 6 = 10 C yük taşındığından birim zamandaki yük geçişi (akım şiddeti) 10 / 2 = 5 A olur.'
    },
    init(state) {
      state.phase = 0;
    },
    update(state, dt) {
      const I = state.V / state.R;
      state.phase += dt * I * 0.55;
    },
    render2D(lab, state) {
      lab.setView(0, 0, 22);
      const ctx = lab.ctx;
      const c = lab.colors;
      const I = state.V / state.R;

      // Top battery terminals (+ on left, - on right)
      const pL = lab.toScreen(-8.2, 0);
      const pR = lab.toScreen(8.2, 0);

      // Conventional Current Arrow I (always Left + -> Right -)
      lab.drawVector(-3.0, 4.4, 6.0, 0, { color: PALETTE.amber, label: 'I' });

      if (state.medium === 'metal') {
        // 3D Metallic Copper Wire Cylinder with Specular Highlight & End Caps
        const pTL = lab.toScreen(-8.0, 2.4);
        const pBR = lab.toScreen(8.0, -2.4);
        const cylH = pBR.y - pTL.y;
        ctx.save();
        const cuGrad = ctx.createLinearGradient(0, pTL.y, 0, pBR.y);
        cuGrad.addColorStop(0, 'rgba(120, 53, 15, 0.55)');
        cuGrad.addColorStop(0.22, 'rgba(251, 191, 36, 0.35)');
        cuGrad.addColorStop(0.5, 'rgba(180, 83, 9, 0.22)');
        cuGrad.addColorStop(0.85, 'rgba(120, 53, 15, 0.48)');
        cuGrad.addColorStop(1, 'rgba(69, 26, 3, 0.65)');
        ctx.fillStyle = cuGrad;
        ctx.strokeStyle = PALETTE.amber;
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.roundRect(pTL.x, pTL.y, pBR.x - pTL.x, cylH, 14);
        ctx.fill();
        ctx.stroke();

        // Top glossy copper reflection ribbon
        ctx.fillStyle = 'rgba(254, 243, 199, 0.22)';
        ctx.fillRect(pTL.x + 12, pTL.y + 6, pBR.x - pTL.x - 24, 5);

        // Fixed copper lattice + ions
        for (let col = -6.4; col <= 6.5; col += 2.1) {
          for (let row = -1.2; row <= 1.3; row += 1.2) {
            const sp = lab.toScreen(col, row);
            ctx.fillStyle = 'rgba(239, 68, 68, 0.35)';
            ctx.beginPath();
            ctx.arc(sp.x, sp.y, 10, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = PALETTE.red;
            drawRichText(ctx, '+', sp.x, sp.y, 12, '700', 'center');
          }
        }

        // Drifting free electrons moving RIGHT -> LEFT (- to +) in interstitial channels between '+' ions
        const eLanes = [-1.80, -0.60, 0.60, 1.80];
        for (let i = 0; i < 20; i++) {
          const laneY = eLanes[i % eLanes.length];
          const xRaw = -7.5 + (((i * 2.25 - state.phase * 1.6) % 15) + 15) % 15;
          const yRaw = laneY + Math.sin(state.phase * 3.5 + i * 1.7) * 0.10;
          const sp = lab.toScreen(xRaw, yRaw);
          ctx.fillStyle = PALETTE.blue;
          ctx.beginPath();
          ctx.arc(sp.x, sp.y, 5.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#ffffff';
          drawRichText(ctx, '-', sp.x, sp.y - 0.5, 10, '800', 'center');
        }
        ctx.restore();

        lab.drawVector(2.2, -3.6, -4.4, 0, { color: PALETTE.blue, label: 'v_d' });
      } else {
        // Electrolyte Glass Tank
        const pTL = lab.toScreen(-8.2, 2.8);
        const pBR = lab.toScreen(8.2, -3.2);
        ctx.save();
        ctx.fillStyle = 'rgba(6, 182, 212, 0.16)';
        ctx.strokeStyle = PALETTE.cyan;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.roundRect(pTL.x, pTL.y, pBR.x - pTL.x, pBR.y - pTL.y, 10);
        ctx.fill();
        ctx.stroke();

        // Anode (+, left) & Cathode (-, right) plates
        const aTop = lab.toScreen(-7.2, 2.2), aBot = lab.toScreen(-7.2, -2.6);
        const kTop = lab.toScreen(7.2, 2.2), kBot = lab.toScreen(7.2, -2.6);
        ctx.strokeStyle = PALETTE.red;
        ctx.lineWidth = 7;
        ctx.beginPath();
        ctx.moveTo(aTop.x, aTop.y);
        ctx.lineTo(aBot.x, aBot.y);
        ctx.stroke();
        ctx.strokeStyle = PALETTE.blue;
        ctx.beginPath();
        ctx.moveTo(kTop.x, kTop.y);
        ctx.lineTo(kBot.x, kBot.y);
        ctx.stroke();

        // Na+ Cations moving Left -> Right (toward Cathode -)
        for (let i = 0; i < 12; i++) {
          const lane = (i % 3) - 1;
          const xRaw = -6.2 + (((i * 2.1 + state.phase * 1.1) % 12.4) + 12.4) % 12.4;
          const sp = lab.toScreen(xRaw, lane * 1.35 + 0.35);
          ctx.fillStyle = PALETTE.red;
          ctx.beginPath();
          ctx.arc(sp.x, sp.y, 8, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#ffffff';
          drawRichText(ctx, 'Na^+', sp.x, sp.y, 8.5, '700', 'center');
        }

        // Cl- Anions moving Right -> Left (toward Anode +)
        for (let i = 0; i < 12; i++) {
          const lane = (i % 3) - 1;
          const xRaw = -6.2 + (((i * 2.1 - state.phase * 1.1) % 12.4) + 12.4) % 12.4;
          const sp = lab.toScreen(xRaw, lane * 1.35 - 0.35);
          ctx.fillStyle = PALETTE.blue;
          ctx.beginPath();
          ctx.arc(sp.x, sp.y, 8, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#ffffff';
          drawRichText(ctx, 'Cl^-', sp.x, sp.y, 8.5, '700', 'center');
        }
        ctx.restore();

        lab.drawVector(-4.0, -4.2, 3.2, 0, { color: PALETTE.red, label: 'Na^+' });
        lab.drawVector(4.0, -4.2, -3.2, 0, { color: PALETTE.blue, label: 'Cl^-' });
      }

      // Terminal badges
      ctx.save();
      ctx.fillStyle = PALETTE.red;
      drawRichText(ctx, state.medium === 'metal' ? '+ Uç' : '+ Anot', pL.x + 12, pL.y - 9, 11, '700', 'left');
      ctx.fillStyle = PALETTE.blue;
      drawRichText(ctx, state.medium === 'metal' ? '− Uç' : '− Katot', pR.x - 12, pR.y - 9, 11, '700', 'right');
      ctx.fillStyle = c.textMuted;
      drawRichText(ctx, `Akım Şiddeti: ${fmt(I, 2)} A`, (pL.x + pR.x) * 0.5, lab.toScreen(0, 5.4).y, 12, '700', 'center');
      ctx.restore();

      // Live analog ammeter showing circuit current
      lab.drawAnalogGauge(7.6, 4.4, 1.15, I, 12, 'A', 'A', PALETTE.emerald, false);
    },
    measure(state) {
      const I = state.V / state.R;
      const nCu = 8.5e28;
      const area = 1e-6;
      const vd = I / (nCu * area * CONST.e); // m/s
      const Q10 = I * 10;
      return {
        metrics: [
          { label: 'Akım', value: fmt(I, 2), unit: 'A' },
          { label: '10 s Yük', value: fmt(Q10, 1), unit: 'C' },
          { label: 'Sürüklenme Hızı', value: state.medium === 'metal' ? fmt(vd * 1000, 3) : 'İyonik', unit: state.medium === 'metal' ? 'mm/s' : '' },
          { label: 'Yük Taşıyıcı', value: state.medium === 'metal' ? 'Serbest e⁻' : 'Na⁺ ve Cl⁻', unit: '' },
          { label: 'Gerilim', value: fmt(state.V, 0), unit: 'V' },
          { label: 'Direnç', value: fmt(state.R, 0), unit: 'Ω' }
        ],
        headers: ['Ortam', 'V (V)', 'R (Ω)', 'I (A)', 'Q_10s (C)', 'v_d (mm/s)'],
        row: [state.medium === 'metal' ? 'Bakır İletken' : 'İyonik Çözelti', fmt(state.V, 0), fmt(state.R, 0), fmt(I, 2), fmt(Q10, 1), state.medium === 'metal' ? fmt(vd * 1000, 3) : '—'],
        plot: {
          title: 'Akım - Gerilim Grafiği',
          xLabel: 'V (V)',
          yLabel: 'I (A)',
          xMin: 0,
          xMax: 24,
          yMin: 0,
          yMax: 12,
          color: PALETTE.amber,
          curveFn: (vv) => vv / state.R,
          point: { x: state.V, y: I }
        }
      };
    }
  },

  /* =========================================================================
   * 7. FİZ.10.3.4 — Dirençlerin Seri, Paralel ve Karışık Bağlanması
   * ========================================================================= */
  {
    code: 'FİZ.10.3.4',
    grade: 10,
    theme: 'Elektrik',
    mode: '2d',
    title: 'Seri, Paralel ve Karışık Devre',
    skill: 'FBAB • Eşdeğer Direnç, Gerilim ve Akım Paylaşımı',
    outcome: 'Üç direncin seri, paralel ve karışık bağlanmasında eşdeğer direnci (R_eş), ana kol akımını ve her direnç üzerindeki gerilim-akım dağılımını hesaplar.',
    context: 'Elektronik devrelerde gerilim bölücü (seri), akım bölücü (paralel) ve karma ağlarda her elemanın elektriksel yükünü belirlemek.',
    steps: [
      'Bağlantı türünü Seri, Paralel veya Karışık [R_1 + (R_2 || R_3)] olarak seçin.',
      'Seri devrede tüm dirençlerden aynı akımın geçtiğini ve gerilimlerin dirençlerle doğru orantılı bölündüğünü gözlemleyin.',
      'Paralel devrede tüm kolların aynı kaynak gerilimine (V) sahip olduğunu, akımın ise dirençle ters orantılı dağıldığını doğrulayın.',
      'Karışık devrede R_2 ve R_3 paralel kolundaki akımların toplamının R_1 ana kol akımına eşit olduğunu inceleyin.'
    ],
    misconception: 'Paralel kola yeni bir direnç eklemek devrenin toplam direncini artırır yanılgısı; paralel eklenen her yeni yol akıma ek geçit açtığı için eşdeğer direnci azaltır.',
    boundary: 'Üretecin iç direnci ve bağlantı kablolarının direnci sıfır kabul edilmiştir.',
    legend: [
      { color: PALETTE.red, label: '1. Direnç' },
      { color: PALETTE.emerald, label: '2. Direnç' },
      { color: PALETTE.cyan, label: '3. Direnç' }
    ],
    controls: [
      {
        id: 'conn',
        label: 'Bağlantı Türü',
        type: 'select',
        default: 'mixed',
        options: [
          { value: 'series', label: 'Seri Bağlı' },
          { value: 'parallel', label: 'Paralel Bağlı' },
          { value: 'mixed', label: 'Karışık Bağlı' }
        ]
      },
      { id: 'V', label: 'Kaynak Gerilimi', min: 6, max: 36, step: 2, default: 24, unit: 'V' },
      { id: 'R1', label: '1. Direnç', min: 2, max: 24, step: 1, default: 4, unit: 'Ω' },
      { id: 'R2', label: '2. Direnç', min: 2, max: 24, step: 1, default: 6, unit: 'Ω' },
      { id: 'R3', label: '3. Direnç', min: 2, max: 24, step: 1, default: 12, unit: 'Ω' }
    ],
    presets: [
      { label: 'Karışık (8 Ω)', values: { conn: 'mixed', V: 24, R1: 4, R2: 6, R3: 12 } },
      { label: 'Seri (22 Ω)', values: { conn: 'series', V: 22, R1: 4, R2: 6, R3: 12 } },
      { label: 'Paralel (2 Ω)', values: { conn: 'parallel', V: 12, R1: 6, R2: 6, R3: 6 } }
    ],
    probe: {
      question: '24 V ideal bir üretece R_1 = 4 Ω direnci seri, R_2 = 6 Ω ve R_3 = 12 Ω dirençleri kendi aralarında paralel bağlanmıştır. R_eş ve ana kol akımı I nedir?',
      options: ['22 Ω ve 1.09 A', '8 Ω ve 3 A', '6 Ω ve 4 A', '10 Ω ve 2.4 A'],
      correct: 1,
      explanation: 'Paralel kol R_23 = (6·12)/(6+12) = 4 Ω. Toplam eşdeğer direnç R_eş = 4 + 4 = 8 Ω ve ana kol akımı I = 24 / 8 = 3 A olur.'
    },
    init(state) {
      state.phase = 0;
    },
    update(state, dt) {
      state.phase += dt;
    },
    render2D(lab, state) {
      lab.setView(0, 0, 19.6, '', 10.7);
      const { V, R1, R2, R3, conn } = state;
      const { I, voltages, currents } = resistorNetwork(state);
      const colors = [PALETTE.amber, PALETTE.emerald, PALETTE.cyan];
      const batteryX = -7.1;
      const returnX = 7.1;
      const top = 3.25;
      const bottom = -3.55;
      const leftNode = conn === 'mixed' ? -0.3 : -3.8;
      const rightNode = 5.8;
      lab.drawCircuitPanel(-8.65, 4.85, 8.65, -4.75);

      const drawRun = (points, current, color) => {
        drawWire(lab, points, color, 2.4);
        drawCarrierDots(lab, points, state.phase * current * 0.75, 1.35, color, 2.25);
      };
      const resistors = [R1, R2, R3];
      const drawLoad = (i, x, y, left, right) => {
        const color = colors[i];
        const half = 0.96;
        drawRun([[left, y], [x - half, y]], currents[i], color);
        drawRun([[x + half, y], [right, y]], currents[i], color);
        drawResistorH(lab, x, y, half, color);
        lab.queueLabel(`R_${i + 1} · ${resistors[i]} Ω`, x, y + 0.86, { color });
        if (lab.width >= 640) {
          lab.queueLabel(`${fmt(voltages[i], 1)} V · ${fmt(currents[i], 2)} A`, x, y - 0.83, { color });
        }
      };

      const input = [[batteryX, 0.65], [batteryX, top]];
      if (conn === 'series') {
        drawRun(input, I, PALETTE.amber);
        drawLoad(0, -4.2, top, batteryX, -2.35);
        drawLoad(1, 0, top, -2.35, 2.35);
        drawLoad(2, 4.2, top, 2.35, returnX);
        drawRun([[returnX, top], [returnX, bottom], [batteryX, bottom], [batteryX, -0.65]], I, PALETTE.blue);
      } else {
        const levels = conn === 'mixed' ? [top, -0.7] : [top, 0.65, -1.95];
        const last = levels.length - 1;
        if (conn === 'mixed') {
          drawRun(input, I, PALETTE.amber);
          drawLoad(0, -3.5, top, batteryX, leftNode);
        } else {
          drawRun([...input, [leftNode, top]], I, PALETTE.amber);
        }
        levels.forEach((y, index) => {
          const resistor = conn === 'mixed' ? index + 1 : index;
          const x = (leftNode + rightNode) * 0.5;
          drawLoad(resistor, x, y, leftNode, rightNode);
          if (index < last) {
            const remainder = currents.slice(resistor + 1).reduce((sum, current) => sum + current, 0);
            const joined = levels.slice(0, index + 1).reduce((sum, _, n) => sum + currents[conn === 'mixed' ? n + 1 : n], 0);
            drawRun([[leftNode, y], [leftNode, levels[index + 1]]], remainder, PALETTE.amber);
            drawRun([[rightNode, y], [rightNode, levels[index + 1]]], joined, PALETTE.blue);
          }
          lab.drawCircuitTerminal(leftNode, y, PALETTE.amber);
          lab.drawCircuitTerminal(rightNode, y, PALETTE.blue);
        });
        drawRun([[rightNode, levels[last]], [returnX, levels[last]], [returnX, bottom], [batteryX, bottom], [batteryX, -0.65]], I, PALETTE.blue);
      }
      drawBatteryV(lab, batteryX, 0, `${V} V`);
      lab.drawVector(0.75, bottom - 0.48, -1.55, 0, { color: PALETTE.amber, label: 'I_ana' });
    },
    measure(state) {
      const { V, conn } = state;
      const { I: Itot, Req, currents: [I1, I2, I3], voltages: [V1, V2, V3] } = resistorNetwork(state);
      return {
        metrics: [
          { label: 'Eşdeğer Direnç', value: fmt(Req, 2), unit: 'Ω' },
          { label: 'Ana Akım', value: fmt(Itot, 2), unit: 'A' },
          { label: '1. Direnç', value: `${fmt(V1, 1)}V / ${fmt(I1, 2)}A`, unit: '' },
          { label: '2. Direnç', value: `${fmt(V2, 1)}V / ${fmt(I2, 2)}A`, unit: '' },
          { label: '3. Direnç', value: `${fmt(V3, 1)}V / ${fmt(I3, 2)}A`, unit: '' },
          { label: 'Toplam Güç', value: fmt(V * Itot, 1), unit: 'W' }
        ],
        headers: ['Bağlantı', 'V (V)', 'R_eş (Ω)', 'I_ana (A)', 'I_2 (A)', 'I_3 (A)'],
        row: [({ series: 'Seri', parallel: 'Paralel', mixed: 'Karışık' }[conn] || conn), fmt(V, 0), fmt(Req, 2), fmt(Itot, 2), fmt(I2, 2), fmt(I3, 2)],
        plot: {
          title: 'Akım - Gerilim Grafiği',
          xLabel: 'V (V)',
          yLabel: 'I (A)',
          xMin: 0,
          xMax: 36,
          yMin: 0,
          yMax: Math.max(10, (36 / Req) * 1.1),
          color: PALETTE.amber,
          curveFn: (vv) => vv / Req,
          point: { x: V, y: Itot }
        }
      };
    }
  },

  /* =========================================================================
   * 8. FİZ.10.3.6 — Elektrik Akımının Tehlikeleri, Aşırı Yük ve Sigorta
   * ========================================================================= */
  {
    code: 'FİZ.10.3.6',
    grade: 10,
    theme: 'Elektrik',
    mode: '2d',
    title: 'Aşırı Yük ve Sigorta Koruması',
    skill: 'FBAB • Ev Tesisatı Paralel Yükleme ve Kısa Devre Koruması',
    outcome: 'Ev içi elektrik tesisatında paralel prizlere bağlanan cihazların çektiği toplam akımı hesaplar; aşırı yük ve kısa devre durumunda sigortanın koruyucu işlevini açıklar.',
    context: '220 V etkin gerilimli eğitim modelinde paralel yüklerin akımını ve bir aşırı akım kesicisinin davranışını incelemek.',
    steps: [
      '16 A sigorta sınırında fırın (1500 W) ve ütü (1200 W) çalışırken toplam akımın güvenli bölgede kaldığını gözlemleyin.',
      'Su ısıtıcıyı (2200 W) devreye sokarak toplam talep akımının 16 A sınırını aştığını ve sigortanın devreyi keserek attığını inceleyin.',
      'Kısa devre arızasını aktif hale getirerek direncin sıfıra yakınlaştığı anda akımın ani sıçramasını ve eşik modelinin hattı açmasını gözlemleyin.',
      'Sigorta sınırını yükselterek aşırı ince kablolarda gereğinden büyük sigorta kullanmanın neden tehlikeli olduğunu tartışın.'
    ],
    misconception: 'Sigorta prizlerdeki cihazlara paralel bağlanır yanılgısı; sigorta ana kola seri bağlanır ki attığında tüm paralel kollardaki akımı kesebilsin.',
    boundary: 'Etkin gerilim 220 V, yükler omik kabul edilir. Kısa devre kolu 120 A beklenen akımla temsil edilir. Kesici ideal eşiktir, açma süresi ve ısınma eğrisi modellenmez.',
    legend: [
      { color: PALETTE.emerald, label: 'Güvenli Akım' },
      { color: PALETTE.amber, label: 'Yüksek Yük' },
      { color: PALETTE.red, label: 'Sigorta Attı' }
    ],
    controls: [
      { id: 'I_fuse', label: 'Sigorta Sınırı', min: 10, max: 32, step: 2, default: 16, unit: 'A' },
      { id: 'oven', label: 'Fırın Gücü', min: 0, max: 3000, step: 500, default: 1500, unit: 'W' },
      { id: 'iron', label: 'Ütü Gücü', min: 0, max: 2400, step: 400, default: 1200, unit: 'W' },
      { id: 'kettle', label: 'Su Isıtıcı', min: 0, max: 2200, step: 200, default: 0, unit: 'W' },
      {
        id: 'shortCircuit',
        label: 'Kısa Devre',
        type: 'select',
        default: 0,
        options: [
          { value: 0, label: 'Yok (Normal)' },
          { value: 1, label: 'Var (Kısa Devre)' }
        ]
      }
    ],
    presets: [
      { label: 'Güvenli Yük', values: { I_fuse: 16, oven: 1500, iron: 1200, kettle: 0, shortCircuit: 0 } },
      { label: 'Aşırı Yük', values: { I_fuse: 16, oven: 1500, iron: 1200, kettle: 2000, shortCircuit: 0 } },
      { label: 'Kısa Devre', values: { I_fuse: 16, oven: 0, iron: 0, kettle: 0, shortCircuit: 1 } }
    ],
    probe: {
      question: '220 V şebekeye bağlı 16 A lik bir sigorta hattında aynı anda en fazla kaç Watt toplam güçte cihaz güvenle çalıştırılabilir?',
      options: ['1760 W', '2200 W', '3520 W', '4400 W'],
      correct: 2,
      explanation: '220 V şebekede 16 A akım sınırına ulaşana kadar çekilebilecek en yüksek toplam güç 220 · 16 = 3520 W olur. Bu değer aşılırsa sigorta devreyi keser.'
    },
    init(state) {
      state.phase = 0;
    },
    update(state, dt) {
      state.phase = (state.phase + dt * 3.2) % (2 * Math.PI);
    },
    render2D(lab, state) {
      lab.setView(0, 0, 22);
      const ctx = lab.ctx;
      const c = lab.colors;
      lab.drawCircuitPanel(-10.0, 4.65, 9.4, -5.95);
      const V = 220;
      const I1 = state.oven / V;
      const I2 = state.iron / V;
      const I3 = state.kettle / V;
      const isShort = Number(state.shortCircuit) === 1;
      const I_dem = I1 + I2 + I3 + (isShort ? 120 : 0);
      const tripped = I_dem > state.I_fuse;
      const I_actual = tripped ? 0 : I_dem;
      const loadRatio = I_dem / Math.max(1, state.I_fuse);

      const lineColor = tripped ? PALETTE.red : (loadRatio > 0.8 ? PALETTE.amber : PALETTE.emerald);

      // Main supply bus + Fuse in series on top rail
      const feed = [[-7.3, 0.95], [-6.65, 0.95], [-6.65, 3.2], [-5.4, 3.2]];
      drawWire(lab, feed, PALETTE.red, 3.2);
      drawWire(lab, [[-3.2, 3.2], [7.8, 3.2]], tripped ? PALETTE.slate : lineColor, 3.0);
      drawWire(lab, [[-7.3, -0.55], [-6.65, -0.55], [-6.65, -2.8], [7.8, -2.8]], PALETTE.blue, 2.8);

      // Photorealistic 220 V AC Laboratory Supply
      lab.drawACSource(-8.5, 0.2, 2.4, 3.0, state.phase, 220, PALETTE.amber);

      // Fuse / Circuit Breaker box at (-4.3, 3.2)
      const pF1 = lab.toScreen(-5.4, 3.2);
      const pF2 = lab.toScreen(-3.2, 3.2);
      ctx.save();
      ctx.fillStyle = c.cardBg || '#0f172a';
      ctx.strokeStyle = tripped ? PALETTE.red : PALETTE.emerald;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.roundRect(pF1.x - 4, pF1.y - 18, pF2.x - pF1.x + 8, 36, 6);
      ctx.fill();
      ctx.stroke();

      // Breaker arm (closed vs open)
      ctx.strokeStyle = tripped ? PALETTE.red : PALETTE.emerald;
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(pF1.x + 4, pF1.y);
      if (tripped) {
        ctx.lineTo(pF2.x - 10, pF1.y - 18);
      } else {
        ctx.lineTo(pF2.x - 4, pF1.y);
      }
      ctx.stroke();
      ctx.fillStyle = tripped ? PALETTE.red : PALETTE.emerald;
      drawRichText(ctx, tripped ? `SİGORTA ATTI (${state.I_fuse} A)` : `Sigorta: ${state.I_fuse} A (Kapalı / Devrede)`, (pF1.x + pF2.x) * 0.5, pF1.y - 28, 10.5, '700', 'center');
      ctx.restore();

      // 3 Parallel Appliance Branches
      const appliances = [
        { x: -1.0, name: 'Fırın', P: state.oven, I: I1, color: PALETTE.orange },
        { x: 2.8, name: 'Ütü', P: state.iron, I: I2, color: PALETTE.violet },
        { x: 6.6, name: 'Su Isıtıcı', P: state.kettle, I: I3, color: PALETTE.cyan }
      ];

      for (const app of appliances) {
        const active = app.P > 0 && !tripped;
        drawWire(lab, [[app.x, 3.2], [app.x, -2.8]], active ? app.color : PALETTE.slate, 2.4);
        if (active) {
          drawCarrierDots(lab, [[app.x, 3.2], [app.x, -2.8]], 0.85 * Math.sin(state.phase), 1.1, app.color, 3.4);
        }
        const pBox = lab.toScreen(app.x, 0.2);
        const boxHalf = clamp(lab.scale * 1.7, 20, 48);
        ctx.save();
        ctx.shadowColor = 'rgba(0, 0, 0, 0.28)';
        ctx.shadowBlur = 9;
        ctx.shadowOffsetY = 3;
        const appGrad = ctx.createLinearGradient(pBox.x - boxHalf, pBox.y - 36, pBox.x - boxHalf, pBox.y + 36);
        appGrad.addColorStop(0, lab.isDark ? '#1e293b' : '#ffffff');
        appGrad.addColorStop(1, lab.isDark ? '#0f172a' : '#e2e8f0');
        ctx.fillStyle = appGrad;
        ctx.strokeStyle = active ? app.color : c.gridMajor;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.roundRect(pBox.x - boxHalf, pBox.y - 36, 2 * boxHalf, 72, 9);
        ctx.fill();
        ctx.shadowColor = 'transparent';
        ctx.stroke();

        // Top metallic appliance bezel & status LED
        ctx.fillStyle = active ? app.color : '#64748b';
        ctx.beginPath();
        ctx.arc(pBox.x + 34, pBox.y - 22, 3.4, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = active ? app.color : c.textMuted;
        drawRichText(ctx, app.name, pBox.x - 4, pBox.y - 20, 11, '700', 'center');

        // Digital LCD power readout window
        ctx.fillStyle = '#09090b';
        ctx.beginPath();
        ctx.roundRect(pBox.x - 36, pBox.y - 7, 72, 20, 4);
        ctx.fill();
        ctx.fillStyle = active ? '#f8fafc' : '#64748b';
        drawRichText(ctx, `${app.P} W`, pBox.x, pBox.y + 3, 10.5, '700', 'center');

        ctx.fillStyle = c.textMuted;
        drawRichText(ctx, `${fmt(active ? app.I : 0, 2)} A`, pBox.x, pBox.y + 23, 10, '600', 'center');
        ctx.restore();
      }

      // Short-circuit fault wire if active
      if (isShort) {
        drawWire(lab, [[7.8, 3.2], [7.8, -2.8]], PALETTE.red, 3.5);
        const pSp = lab.toScreen(7.8, 0.2);
        ctx.save();
        ctx.fillStyle = PALETTE.red;
        drawRichText(ctx, 'KISA DEVRE!', pSp.x, pSp.y, 11, '800', 'center');
        ctx.restore();
      }

      if (!tripped && I_actual > 0.1) {
        drawCarrierDots(lab, feed, 0.85 * Math.sin(state.phase), 1.0, lineColor, 4.0);
      }

      // Live Analog Total Current Gauge (bottom-left) & Line Status Indicator Bulb (bottom-right)
      lab.drawAnalogGauge(-7.8, -4.45, 1.15, I_actual, Math.max(32, state.I_fuse), 'I_top', 'A', lineColor, false);
      lab.drawIncandescentBulb(7.8, -4.35, 0.68, tripped ? 0 : clamp(0.25 + loadRatio * 0.75, 0.2, 1.05), {
        label: tripped ? 'Kesildi' : 'Hat Aktif'
      });

      // Bottom Load Capacity Bar (centered between gauge and status bulb)
      const pGL = lab.toScreen(-5.8, -4.5);
      const pGR = lab.toScreen(6.0, -4.5);
      const gW = pGR.x - pGL.x;
      ctx.save();
      ctx.fillStyle = 'rgba(148, 163, 184, 0.2)';
      ctx.fillRect(pGL.x, pGL.y - 8, gW, 16);
      ctx.fillStyle = lineColor;
      ctx.fillRect(pGL.x, pGL.y - 8, clamp(loadRatio, 0, 1) * gW, 16);
      ctx.strokeStyle = c.axis;
      ctx.strokeRect(pGL.x, pGL.y - 8, gW, 16);
      ctx.fillStyle = c.text;
      drawRichText(ctx, `Talep: ${fmt(I_dem, 1)} A / Sınır: ${state.I_fuse} A  (${tripped ? 'DEVRE KESİLDİ' : 'GÜVENLİ'})`, (pGL.x + pGR.x) * 0.5, pGL.y + 18, 11, '700', 'center');
      ctx.restore();
    },
    measure(state) {
      const V = 220;
      const P_tot = state.oven + state.iron + state.kettle;
      const isShort = Number(state.shortCircuit) === 1;
      const I_dem = P_tot / V + (isShort ? 120 : 0);
      const tripped = I_dem > state.I_fuse;
      const loadPct = (I_dem / Math.max(1, state.I_fuse)) * 100;
      return {
        metrics: [
          { label: 'Gerilim', value: '220', unit: 'V' },
          { label: 'Talep Akımı', value: fmt(I_dem, 2), unit: 'A' },
          { label: 'Sigorta Sınırı', value: fmt(state.I_fuse, 0), unit: 'A' },
          { label: 'Sigorta', value: tripped ? 'ATTI (0 A)' : 'AKTİF', unit: '' },
          { label: 'Yüke Aktarılan Güç', value: fmt(tripped ? 0 : P_tot, 0), unit: 'W' },
          { label: 'Yük Oranı', value: fmt(loadPct, 0), unit: '%' }
        ],
        headers: ['I_sig (A)', 'Ayarlanan Güç (W)', 'Kısa Devre', 'I_talep (A)', 'I_hat (A)', 'P_yük (W)', 'Durum', 'Yük (%)'],
        row: [fmt(state.I_fuse, 0), fmt(P_tot, 0), isShort ? 'Var' : 'Yok', fmt(I_dem, 2), fmt(tripped ? 0 : I_dem, 2), fmt(tripped ? 0 : P_tot, 0), tripped ? 'ATTI' : 'Güvenli', fmt(loadPct, 0)],
        plot: {
          title: 'Talep Akımı – Ayarlanan Güç',
          xLabel: 'Ayarlanan güç (W)',
          yLabel: 'I (A)',
          xMin: 0,
          xMax: 7600,
          yMin: 0,
          yMax: isShort ? 160 : 40,
          color: tripped ? PALETTE.red : PALETTE.emerald,
          curveFn: (pp) => pp / 220 + (isShort ? 120 : 0),
          secondaryFn: () => state.I_fuse,
          secondaryColor: PALETTE.red,
          point: { x: P_tot, y: I_dem }
        }
      };
    }
  },

  /* =========================================================================
   * 9. FİZ.10.3.7 — Topraklama Hattı ve Kaçak Akım Rölesi (RCD)
   * ========================================================================= */
  {
    code: 'FİZ.10.3.7',
    grade: 10,
    theme: 'Elektrik',
    mode: '2d',
    title: 'Topraklama ve Kaçak Akım Rölesi',
    skill: 'FBAB • Elektriksel Güvenlik ve Kaçak Akım Analizi',
    outcome: 'Metal gövdeli elektrikli cihazlarda yalıtım arızası sonucu oluşan faz kaçağında topraklama hattının ve 30 mA kaçak akım rölesinin insan hayatını nasıl koruduğunu açıklar.',
    context: 'Çamaşır makinesi gibi metal gövdeli bir cihazda faz telinin gövdeye temas etmesi durumunda topraklama ve kaçak akım rölesinin vücut akımını güvenli seviyeye indirmesini incelemek.',
    steps: [
      'Önce "Faz-Gövde Kaçağı", "Topraklama: Yok" ve "Kaçak Akım Rölesi: Yok" durumunu seçerek cihaza dokunan kişiden geçen tehlikeli akımı (mA) görün.',
      'Topraklama hattını (4 Ω) bağlayarak akımın büyük bölümünün düşük dirençli toprak yolundan aktığını gözlemleyin.',
      '30 mA kaçak akım rölesini aktif ederek faz ve nötr arasındaki fark modelde 30 mA eşiğine ulaştığında devrenin açıldığını gözlemleyin.',
      'İnsan vücut direncini (R_vücut) ıslak/kuru cilt koşullarına göre değiştirerek elektrik çarpması riskinin nasıl değiştiğini inceleyin.'
    ],
    misconception: 'Topraklama varsa kaçak akım rölesine gerek yoktur yanılgısı; topraklama gövde gerilimini düşürür ve kaçağı toprağa yönlendirir, kaçak akım rölesi ise fark akımına tepki veren ayrı bir koruma katmanıdır.',
    boundary: 'Model 220 V etkin gerilim, 10 Ω arıza direnci, 4 Ω toprak hattı ve 30 mA röle eşiği kullanır. Kişi gövdeye temas eder. Rölenin açma süresi ve insan vücudunun fizyolojik tepkisi modellenmez.',
    legend: [
      { color: PALETTE.red, label: 'Faz ve Kaçak' },
      { color: PALETTE.blue, label: 'Nötr Hattı' },
      { color: PALETTE.emerald, label: 'Toprak ve Röle' }
    ],
    controls: [
      {
        id: 'fault',
        label: 'Yalıtım Arızası',
        type: 'select',
        default: 1,
        options: [
          { value: 0, label: 'Normal (Kaçak Yok)' },
          { value: 1, label: 'Faz-Gövde Kaçağı' }
        ]
      },
      {
        id: 'ground',
        label: 'Topraklama',
        type: 'select',
        default: 1,
        options: [
          { value: 1, label: 'Bağlı (4 Ω)' },
          { value: 0, label: 'Yok' }
        ]
      },
      {
        id: 'rcd',
        label: 'Kaçak Akım Rölesi',
        type: 'select',
        default: 1,
        options: [
          { value: 1, label: 'Aktif (30 mA)' },
          { value: 0, label: 'Yok' }
        ]
      },
      { id: 'R_body', label: 'Vücut Direnci', min: 500, max: 5000, step: 100, default: 1500, unit: 'Ω' }
    ],
    presets: [
      { label: 'Topraklama ve Röle', values: { fault: 1, ground: 1, rcd: 1, R_body: 1500 } },
      { label: 'Korumasız Tehlike', values: { fault: 1, ground: 0, rcd: 0, R_body: 1500 } },
      { label: 'Islak Cilt + Röle', values: { fault: 1, ground: 0, rcd: 1, R_body: 500 } }
    ],
    probe: {
      question: 'Kaçak akım rölesi devredeki bir elektrik kaçağını hangi fiziksel büyüklüğü izleyerek milisaniyeler içinde algılar?',
      options: [
        'Yalnızca faz telindeki gerilim artışını',
        'Faz telinden giden akım ile nötr telinden dönen akım arasındaki farkı (I_faz - I_nötr)',
        'Cihazın çalışma sıcaklığını',
        'Şebeke frekansındaki değişimi'
      ],
      correct: 1,
      explanation: 'Kaçak akım rölesinin toroid bobini fazdan giden ve nötrden dönen akımları karşılaştırır. Toprağa veya insana kaçak oluştuğunda akımlar farklı olur. Bu ideal modelde röle 30 mA fark akımında açar.'
    },
    init(state) {
      state.phase = 0;
    },
    update(state, dt) {
      state.phase += dt * 2.0;
    },
    render2D(lab, state) {
      lab.setView(0, 0, 22);
      const ctx = lab.ctx;
      const c = lab.colors;

      const { hasFault, hasGround, hasRCD, tripped: rcdTripped, bodyMa: I_body_mA } = leakageCircuit(state);
      const hasContactCurrent = I_body_mA > 0;
      lab.drawCircuitPanel(-9.9, 4.5, 9.5, -5.65);

      // Supply & RCD box on left
      drawWire(lab, [[-7.05, 1.15], [-6.45, 1.15], [-6.45, 2.6], [-5.2, 2.6]], PALETTE.red, 3);
      drawWire(lab, [[-7.05, -0.35], [-6.45, -0.35], [-6.45, -1.8], [-5.2, -1.8]], PALETTE.blue, 3);
      drawWire(lab, [[-2.6, 2.6], [0.6, 2.6]], rcdTripped ? PALETTE.slate : PALETTE.red, 3);
      drawWire(lab, [[-2.6, -1.8], [0.6, -1.8]], rcdTripped ? PALETTE.slate : PALETTE.blue, 3);

      // Photorealistic 220 V AC Mains Panel
      lab.drawACSource(-8.4, 0.4, 2.7, 3.0, state.phase, 220, PALETTE.amber);

      // RCD Box
      const pR1 = lab.toScreen(-5.2, 3.2);
      const pR2 = lab.toScreen(-2.6, -2.4);
      ctx.save();
      ctx.fillStyle = c.cardBg || '#0f172a';
      ctx.strokeStyle = !hasRCD ? PALETTE.slate : (rcdTripped ? PALETTE.emerald : PALETTE.cyan);
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.roundRect(pR1.x, pR1.y, pR2.x - pR1.x, pR2.y - pR1.y, 8);
      ctx.fill();
      ctx.stroke();
      for (const [y, color] of [[2.6, PALETTE.red], [-1.8, PALETTE.blue]]) {
        const left = lab.toScreen(-5.14, y);
        const right = lab.toScreen(-2.65, y);
        ctx.strokeStyle = color;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(left.x, left.y);
        if (rcdTripped) ctx.lineTo(right.x - 7, right.y - 8);
        else ctx.lineTo(right.x, right.y);
        ctx.stroke();
        lab.drawCircuitTerminal(-5.2, y, color);
        lab.drawCircuitTerminal(-2.6, y, rcdTripped ? PALETTE.slate : color);
      }
      lab.queueLabel(!hasRCD ? 'Röle yok' : (rcdTripped ? 'Röle açtı' : 'Röle devrede'), -3.9, 3.58, {
        color: rcdTripped ? PALETTE.amber : PALETTE.cyan
      });

      // Metal Chassis Appliance (Photorealistic 3D Washing Machine Cabinet)
      const pM1 = lab.toScreen(0.6, 3.4);
      const pM2 = lab.toScreen(5.2, -2.6);
      const mw = pM2.x - pM1.x;
      const mh = pM2.y - pM1.y;
      const cabGrad = ctx.createLinearGradient(pM1.x, pM1.y, pM2.x, pM1.y);
      cabGrad.addColorStop(0, hasContactCurrent ? 'rgba(239, 68, 68, 0.35)' : (lab.isDark ? '#334155' : '#e2e8f0'));
      cabGrad.addColorStop(0.5, hasContactCurrent ? 'rgba(239, 68, 68, 0.22)' : (lab.isDark ? '#475569' : '#f8fafc'));
      cabGrad.addColorStop(1, hasContactCurrent ? 'rgba(185, 28, 28, 0.38)' : (lab.isDark ? '#1e293b' : '#cbd5e1'));
      ctx.fillStyle = cabGrad;
      ctx.strokeStyle = hasContactCurrent ? PALETTE.red : c.metalLight;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(pM1.x, pM1.y, mw, mh, 9);
      ctx.fill();
      ctx.stroke();

      // Control panel header bar & program dial on washing machine
      ctx.fillStyle = lab.isDark ? 'rgba(15, 23, 42, 0.65)' : 'rgba(148, 163, 184, 0.35)';
      ctx.fillRect(pM1.x + 3, pM1.y + 26, mw - 6, 16);
      ctx.fillStyle = PALETTE.cyan;
      ctx.beginPath();
      ctx.arc(pM1.x + mw * 0.78, pM1.y + 34, 4.5, 0, Math.PI * 2);
      ctx.fill();

      // Chrome glass porthole drum circle
      const pDrum = lab.toScreen(2.9, -0.05);
      const drumR = Math.min(31, mw * 0.34, mh * 0.29);
      const drumGrad = ctx.createRadialGradient(pDrum.x - drumR * 0.32, pDrum.y - drumR * 0.32, 1, pDrum.x, pDrum.y, drumR);
      drumGrad.addColorStop(0, 'rgba(186, 230, 253, 0.55)');
      drumGrad.addColorStop(0.7, 'rgba(14, 165, 233, 0.22)');
      drumGrad.addColorStop(1, 'rgba(15, 23, 42, 0.7)');
      ctx.fillStyle = drumGrad;
      ctx.beginPath();
      ctx.arc(pDrum.x, pDrum.y, drumR, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = c.metalLight;
      ctx.lineWidth = 4;
      ctx.stroke();

      ctx.fillStyle = c.text;
      drawRichText(ctx, 'Metal Gövde', (pM1.x + pM2.x) * 0.5, pM1.y + 14, 11, '700', 'center');

      // Fault spark if fault active
      if (hasFault) {
        const pSp = lab.toScreen(0.9, 2.6);
        ctx.fillStyle = rcdTripped ? PALETTE.amber : PALETTE.red;
        ctx.beginPath();
        ctx.arc(pSp.x, pSp.y, 6, 0, Math.PI * 2);
        ctx.fill();
        lab.queueLabel('Faz–gövde arızası', 2.8, 3.7, { color: PALETTE.red });
      }

      // Ground wire (PE) from chassis bottom to earth symbol
      if (hasGround) {
        drawWire(lab, [[2.9, -2.6], [2.9, -4.6]], PALETTE.emerald, 3.2);
        if (hasFault && !rcdTripped) {
          drawCarrierDots(lab, [[2.9, -2.6], [2.9, -4.6]], 0.8 * Math.sin(state.phase), 0.6, PALETTE.emerald, 3.6);
        }
        const pG = lab.toScreen(2.9, -4.6);
        ctx.strokeStyle = PALETTE.emerald;
        ctx.lineWidth = 2.6;
        for (let i = 0; i < 3; i++) {
          const hw = 18 - i * 5;
          ctx.beginPath();
          ctx.moveTo(pG.x - hw, pG.y + i * 5);
          ctx.lineTo(pG.x + hw, pG.y + i * 5);
          ctx.stroke();
        }
        ctx.fillStyle = PALETTE.emerald;
        drawRichText(ctx, 'Toprak (4 Ω)', pG.x - 24, pG.y + 4, 10, '700', 'right');
      }

      // Person touching metal chassis on right
      const px = 7.4;
      const pHead = lab.toScreen(px, 2.0);
      const pNeck = lab.toScreen(px, 1.3);
      const pHip = lab.toScreen(px, -0.8);
      const pHand = lab.toScreen(5.2, 0.8);
      const pFootL = lab.toScreen(px - 0.6, -2.8);
      const pFootR = lab.toScreen(px + 0.6, -2.8);
      const personCol = hasContactCurrent ? PALETTE.red : (I_body_mA > 10 ? PALETTE.amber : PALETTE.emerald);
      ctx.strokeStyle = personCol;
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.arc(pHead.x, pHead.y, 12, 0, Math.PI * 2);
      ctx.moveTo(pNeck.x, pNeck.y);
      ctx.lineTo(pHip.x, pHip.y);
      ctx.moveTo(pNeck.x, pNeck.y + 8);
      ctx.lineTo(pHand.x, pHand.y);
      ctx.moveTo(pHip.x, pHip.y);
      ctx.lineTo(pFootL.x, pFootL.y);
      ctx.moveTo(pHip.x, pHip.y);
      ctx.lineTo(pFootR.x, pFootR.y);
      ctx.stroke();

      ctx.restore();
      lab.drawGround(-2.8, 5.6, 9.6);
      lab.queueLabel(hasContactCurrent ? 'Temas akımı var' : 'Temas akımı yok', 7.45, -3.45, {
        color: hasContactCurrent ? PALETTE.red : c.textMuted
      });
    },
    measure(state) {
      const { hasFault, hasGround, hasRCD, tripped, voltage, leakMa, bodyMa, prospectiveLeak } = leakageCircuit(state);
      const relayStatus = !hasRCD ? 'Yok' : (tripped ? 'Açtı' : 'Hazır');
      return {
        metrics: [
          { label: 'Gövde Gerilimi', value: fmt(voltage, 1), unit: 'V' },
          { label: 'Fark Akımı', value: fmt(leakMa, 1), unit: 'mA' },
          { label: 'Vücut Akımı', value: fmt(bodyMa, 1), unit: 'mA' },
          { label: 'Açma Öncesi Fark', value: fmt(prospectiveLeak * 1000, 1), unit: 'mA' },
          { label: 'Röle Durumu', value: relayStatus, unit: '' }
        ],
        headers: ['Arıza', 'Toprak', 'R_vücut (Ω)', 'V_gövde (V)', 'I_vücut (mA)', 'I_fark (mA)', 'Açma Öncesi I_fark (mA)', 'Röle'],
        row: [hasFault ? 'Var' : 'Yok', hasGround ? 'Var' : 'Yok', fmt(state.R_body, 0), fmt(voltage, 1),
          fmt(bodyMa, 1), fmt(leakMa, 1), fmt(prospectiveLeak * 1000, 1), relayStatus],
        plot: {
          title: 'Temas Akımı – Vücut Direnci',
          xLabel: 'R_vücut (Ω)',
          yLabel: 'Vücut akımı (mA)',
          xMin: 500,
          xMax: 5000,
          yMin: 0,
          yMax: 450,
          color: PALETTE.red,
          curveFn: (rb) => leakageCircuit(state, rb).bodyMa,
          secondaryFn: hasRCD && hasFault ? (rb) => leakageCircuit(state, rb).prospectiveBodyMa : undefined,
          secondaryLabel: 'Röle açmadan önce',
          secondaryColor: PALETTE.amber,
          point: { x: state.R_body, y: bodyMa }
        }
      };
    }
  },

  /* =========================================================================
   * 10. FİZ.10.4.3 — Dalgaların Titreşim Doğrultusu ve Enerjisine Göre Sınıflandırılması
   * ========================================================================= */
  {
    code: 'FİZ.10.4.3',
    grade: 10,
    theme: 'Dalgalar',
    mode: '2d',
    title: 'Dalga Türleri ve Enerjisi',
    skill: 'FBAB • Titreşim Doğrultusu ve Dalga Enerjisi İlişkisi',
    outcome: 'Enine ve boyuna dalgaları ortam taneciklerinin titreşim doğrultusu ile ilerleme doğrultusunu karşılaştırarak sınıflandırır; genlik ve frekansın dalga enerjisine etkisini açıklar.',
    context: 'Aynı dalga boyu (λ) ve frekansa (f) sahip bir enine dalga ile boyuna (sıkışma-seyrelme) dalgasında ortam taneciklerinin yerinde titreşerek enerji taşımasını gözlemlemek.',
    steps: [
      'Üstteki enine dalgada kırmızı işaretli taneciğin yukarı-aşağı (ilerlemeye dik), alttaki boyuna dalgada ise sağa-sola (ilerlemeye paralel) titreştiğini gözlemleyin.',
      'Her iki dalgada da ortam taneciklerinin dalgayla birlikte sürüklenmediğini, yalnızca denge konumu etrafında salındığını doğrulayın.',
      'Dalga boyu (λ) ve frekansı (f) değiştirerek yayılma süratinin nasıl değiştiğini inceleyin.',
      'Genlik (A) ve frekansı artırarak taşınan dalga enerjisinin hızla büyüdüğünü gözlemleyin.'
    ],
    misconception: 'Dalga ilerlerken ortam tanecikleri de dalga hızıyla ileri taşınır yanılgısı; dalga madde değil enerji taşır, tanecikler sadece denge konumları etrafında titreşir.',
    boundary: 'İdeal, sürtünmesiz ortamda harmonik dalgalar kullanılır. Boyuna hareketin genliği gösterimde küçültülür. Enerji göstergesi, sabit ortam özelliklerinde A²f² ile orantılı bağıl bir değerdir.',
    legend: [
      { color: PALETTE.cyan, label: 'Enine Dalga' },
      { color: PALETTE.emerald, label: 'Boyuna Dalga' },
      { color: PALETTE.red, label: 'İzlenen Tanecik' }
    ],
    controls: [
      { id: 'A', label: 'Genlik', min: 0.2, max: 1.2, step: 0.1, default: 0.7, unit: 'm' },
      { id: 'f', label: 'Frekans', min: 0.5, max: 2.5, step: 0.1, default: 1.0, unit: 'Hz' },
      { id: 'lambda', label: 'Dalga Boyu', min: 3.0, max: 9.0, step: 0.5, default: 5.0, unit: 'm' }
    ],
    presets: [
      { label: 'Standart', values: { A: 0.7, f: 1.0, lambda: 5.0 } },
      { label: 'Yüksek Enerji', values: { A: 1.1, f: 2.0, lambda: 4.5 } },
      { label: 'Uzun Dalga Boyu', values: { A: 0.6, f: 0.8, lambda: 8.0 } }
    ],
    probe: {
      question: 'Boyuna bir dalgada (örneğin havadaki ses dalgasında) ortam taneciklerinin titreşim doğrultusu ile dalganın yayılma doğrultusu arasındaki açı kaç derecedir?',
      options: ['0° (Paralel)', '45°', '90° (Dik)', '180° (Yalnızca ters)'],
      correct: 0,
      explanation: 'Boyuna dalgalarda tanecikler dalganın ilerleme doğrultusuna paralel (0° / 180° boyunca ileri-geri) titreşerek sıkışma ve seyrelme bölgeleri oluşturur.'
    },
    init(state) {
      state.simT = 0;
    },
    update(state, dt) {
      state.simT += dt;
    },
    render2D(lab, state) {
      lab.setView(0, -0.1, 22.8);
      const ctx = lab.ctx;
      const c = lab.colors;

      const { A, f, lambda } = state;
      const k = (2 * Math.PI) / lambda;
      const omega = 2 * Math.PI * f;
      const t = state.simT;
      const Erel = A * A * f * f;

      // Translucent acrylic wave tank chambers with anodized oscillator driver blocks on left
      const pBox1TL = lab.toScreen(-9.2, 4.35);
      const pBox1BR = lab.toScreen(9.6, 0.85);
      const pBox2TL = lab.toScreen(-9.2, -0.85);
      const pBox2BR = lab.toScreen(9.6, -4.15);
      ctx.save();
      ctx.fillStyle = lab.isDark ? 'rgba(6, 182, 212, 0.06)' : 'rgba(14, 165, 233, 0.06)';
      ctx.strokeStyle = lab.isDark ? 'rgba(56, 189, 248, 0.28)' : 'rgba(2, 132, 199, 0.28)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(pBox1TL.x, pBox1TL.y, pBox1BR.x - pBox1TL.x, pBox1BR.y - pBox1TL.y, 8);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = lab.isDark ? 'rgba(16, 185, 129, 0.06)' : 'rgba(16, 185, 129, 0.06)';
      ctx.strokeStyle = lab.isDark ? 'rgba(52, 211, 153, 0.28)' : 'rgba(5, 150, 105, 0.28)';
      ctx.beginPath();
      ctx.roundRect(pBox2TL.x, pBox2TL.y, pBox2BR.x - pBox2TL.x, pBox2BR.y - pBox2TL.y, 8);
      ctx.fill();
      ctx.stroke();

      // Left mechanical oscillator housings for both chambers
      for (const [bTL, bBR] of [[pBox1TL, pBox1BR], [pBox2TL, pBox2BR]]) {
        ctx.fillStyle = '#1e293b';
        ctx.strokeStyle = c.metalLight;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.roundRect(bTL.x - 22, bTL.y + 4, 20, bBR.y - bTL.y - 8, 4);
        ctx.fill();
        ctx.stroke();
      }

      // Top panel: Transverse Wave at y = 2.6
      const yT0 = 2.6;
      const pTL = lab.toScreen(-9.0, yT0);
      const pTR = lab.toScreen(9.4, yT0);
      ctx.strokeStyle = c.axis;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(pTL.x, pTL.y);
      ctx.lineTo(pTR.x, pTR.y);
      ctx.stroke();
      ctx.setLineDash([]);

      // Reciprocating vertical piston head at x = -9.0
      const yDrvT = yT0 + A * Math.sin(k * (-9.0) - omega * t);
      const pPistT = lab.toScreen(-9.0, yDrvT);
      ctx.fillStyle = PALETTE.amber;
      ctx.beginPath(); ctx.arc(pPistT.x, pPistT.y, 5.5, 0, Math.PI * 2); ctx.fill();

      // Soft bloom + Continuous transverse curve
      ctx.strokeStyle = PALETTE.cyan;
      ctx.globalAlpha = 0.24;
      ctx.lineWidth = 10;
      ctx.beginPath();
      for (let i = 0; i <= 120; i++) {
        const xW = -9.0 + (18.4 * i) / 120;
        const yW = yT0 + A * Math.sin(k * xW - omega * t);
        const sp = lab.toScreen(xW, yW);
        if (i === 0) ctx.moveTo(sp.x, sp.y);
        else ctx.lineTo(sp.x, sp.y);
      }
      ctx.stroke();
      ctx.globalAlpha = 1;
      ctx.strokeStyle = '#67e8f9';
      ctx.lineWidth = 2.8;
      ctx.stroke();

      // Discrete particles on transverse wave with vertical oscillation guide for tracked red particle
      const N = 31;
      const xTrackT = 0.2;
      const yTrackT = yT0 + A * Math.sin(k * xTrackT - omega * t);
      const pGuideTop = lab.toScreen(xTrackT, yT0 + A);
      const pGuideBot = lab.toScreen(xTrackT, yT0 - A);
      ctx.strokeStyle = 'rgba(239, 68, 68, 0.45)';
      ctx.lineWidth = 1.6;
      ctx.setLineDash([3, 3]);
      ctx.beginPath(); ctx.moveTo(pGuideTop.x, pGuideTop.y); ctx.lineTo(pGuideBot.x, pGuideBot.y); ctx.stroke();
      ctx.setLineDash([]);

      for (let i = 0; i < N; i++) {
        const xW = -9.0 + (18.4 * i) / (N - 1);
        const yW = yT0 + A * Math.sin(k * xW - omega * t);
        const sp = lab.toScreen(xW, yW);
        const isTrack = i === 15;
        ctx.fillStyle = isTrack ? PALETTE.red : PALETTE.cyan;
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, isTrack ? 7.0 : 3.8, 0, Math.PI * 2);
        ctx.fill();
        if (isTrack) {
          ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.6; ctx.stroke();
        }
      }

      // Label & wavelength bracket
      ctx.fillStyle = PALETTE.cyan;
      drawRichText(ctx, 'ENİNE DALGA (Titreşim ⊥ Yayılma)', lab.toScreen(-9.0, 4.95).x, lab.toScreen(-9.0, 4.95).y, 11.5, '700', 'left');
      const lamL = lab.toScreen(-lambda * 0.5, 4.65);
      const lamR = lab.toScreen(lambda * 0.5, 4.65);
      ctx.strokeStyle = PALETTE.amber;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(lamL.x, lamL.y + 6); ctx.lineTo(lamL.x, lamL.y);
      ctx.lineTo(lamR.x, lamR.y); ctx.lineTo(lamR.x, lamR.y + 6);
      ctx.stroke();
      ctx.fillStyle = PALETTE.amber;
      drawRichText(ctx, `λ = ${fmt(lambda, 1)} m`, (lamL.x + lamR.x) * 0.5, lamL.y - 10, 10.5, '700', 'center');

      // Bottom panel: Longitudinal Wave at y = -2.5 with volumetric compression shading
      const yL0 = -2.5;
      ctx.fillStyle = PALETTE.emerald;
      drawRichText(ctx, 'BOYUNA DALGA (Titreşim ∥ Yayılma — Sıkışma & Seyrelme)', lab.toScreen(-9.0, -0.32).x, lab.toScreen(-9.0, -0.32).y, 11.5, '700', 'left');

      // Volumetric compression glow bands where -cos(kx - wt) > 0
      for (let s = 0; s < 72; s++) {
        const xA = -9.0 + (18.4 * s) / 72;
        const xB = -9.0 + (18.4 * (s + 1)) / 72;
        const comp = -Math.cos(k * ((xA + xB) * 0.5) - omega * t);
        if (comp > 0.08) {
          const pA = lab.toScreen(xA, yL0 + 1.45);
          const pB = lab.toScreen(xB, yL0 - 1.45);
          ctx.fillStyle = PALETTE.emerald;
          ctx.globalAlpha = comp * 0.22;
          ctx.fillRect(pA.x, pA.y, pB.x - pA.x + 1, pB.y - pA.y);
        }
      }
      ctx.globalAlpha = 1;

      // Reciprocating horizontal piston plate at left of longitudinal chamber
      const dxPist = A * 0.35 * Math.sin(k * (-9.0) - omega * t);
      const pPistL1 = lab.toScreen(-9.0 + dxPist, yL0 + 1.35);
      const pPistL2 = lab.toScreen(-9.0 + dxPist, yL0 - 1.35);
      ctx.strokeStyle = PALETTE.amber;
      ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(pPistL1.x, pPistL1.y); ctx.lineTo(pPistL2.x, pPistL2.y); ctx.stroke();

      const NL = 37;
      const xEqTrackL = -9.0 + (18.4 * 18) / (NL - 1);
      const dxTrackL = A * 0.35 * Math.sin(k * xEqTrackL - omega * t);
      for (let i = 0; i < NL; i++) {
        const xEq = -9.0 + (18.4 * i) / (NL - 1);
        const dx = A * 0.35 * Math.sin(k * xEq - omega * t);
        const xW = xEq + dx;
        const isTrack = i === 18;
        for (let row = -1; row <= 1; row++) {
          const sp = lab.toScreen(xW, yL0 + row * 0.72);
          ctx.fillStyle = isTrack && row === 0 ? PALETTE.red : PALETTE.emerald;
          ctx.beginPath();
          ctx.arc(sp.x, sp.y, isTrack && row === 0 ? 7.0 : 3.8, 0, Math.PI * 2);
          ctx.fill();
          if (isTrack && row === 0) {
            ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.6; ctx.stroke();
          }
        }
      }

      // Bottom Wave Energy Meter Bar (E ∝ A²·f²)
      const pEL = lab.toScreen(-9.2, -5.05);
      const pER = lab.toScreen(9.6, -5.05);
      const eBarW = pER.x - pEL.x;
      ctx.fillStyle = lab.isDark ? '#090d16' : '#0f172a';
      ctx.strokeStyle = PALETTE.amber;
      ctx.lineWidth = 1.3;
      lab._roundRect(ctx, pEL.x, pEL.y - 14, eBarW, 28, 7);
      ctx.fill();
      ctx.stroke();

      const eFrac = clamp(Erel / 9.0, 0, 1);
      const barLeft = pEL.x + eBarW * 0.40;
      const barWidth = eBarW * 0.39;
      const eG = ctx.createLinearGradient(barLeft, 0, barLeft + barWidth, 0);
      eG.addColorStop(0, PALETTE.cyan);
      eG.addColorStop(0.55, PALETTE.amber);
      eG.addColorStop(1, PALETTE.red);
      ctx.fillStyle = 'rgba(148, 163, 184, 0.18)';
      ctx.fillRect(barLeft, pEL.y - 4, barWidth, 8);
      ctx.fillStyle = eG;
      ctx.fillRect(barLeft, pEL.y - 4, barWidth * eFrac, 8);

      ctx.fillStyle = '#f8fafc';
      drawRichText(ctx, 'Bağıl enerji', pEL.x + 10, pEL.y, 10.5, '700', 'left');
      ctx.fillStyle = PALETTE.amber;
      drawRichText(ctx, fmt(Erel, 2), pER.x - 10, pEL.y, 10.5, '700', 'right');
      ctx.restore();

      // Live oscillation velocity vectors v_t on tracked red particles (⊥ vs ∥)
      const vtT = -A * omega * Math.cos(k * xTrackT - omega * t);
      if (Math.abs(vtT) > 0.25) {
        lab.drawVector(xTrackT, yTrackT, 0, clamp(vtT * 0.16, -1.6, 1.6), { color: PALETTE.red, label: 'v_t' });
      }
      const vtL = -A * 0.35 * omega * Math.cos(k * xEqTrackL - omega * t);
      if (Math.abs(vtL) > 0.18) {
        lab.drawVector(xEqTrackL + dxTrackL, yL0, clamp(vtL * 0.35, -1.8, 1.8), 0, { color: PALETTE.red, label: 'v_t' });
      }

      // Propagation direction arrow
      lab.drawVector(5.4, 4.95, 3.2, 0, { color: PALETTE.amber, label: 'v' });
    },
    measure(state) {
      const v = state.lambda * state.f;
      const T = 1 / state.f;
      const Erel = state.A * state.A * state.f * state.f;
      const k = (2 * Math.PI) / state.lambda;
      const omega = 2 * Math.PI * state.f;
      return {
        metrics: [
          { label: 'Yayılma Sürati', value: fmt(v, 2), unit: 'm/s' },
          { label: 'Periyot', value: fmt(T, 2), unit: 's' },
          { label: 'Dalga Boyu', value: fmt(state.lambda, 1), unit: 'm' },
          { label: 'Frekans', value: fmt(state.f, 1), unit: 'Hz' },
          { label: 'Genlik', value: fmt(state.A, 1), unit: 'm' },
          { label: 'Bağıl Enerji', value: fmt(Erel, 2), unit: '' }
        ],
        headers: ['A (m)', 'f (Hz)', 'λ (m)', 'v (m/s)', 'T (s)', 'E_bağıl'],
        row: [fmt(state.A, 1), fmt(state.f, 1), fmt(state.lambda, 1), fmt(v, 2), fmt(T, 2), fmt(Erel, 2)],
        plot: {
          title: 'Dalga Profili',
          xLabel: 'x (m)',
          yLabel: 'Uzanım (m)',
          xMin: -9,
          xMax: 9,
          yMin: -1.5,
          yMax: 1.5,
          color: PALETTE.cyan,
          curveFn: (xx) => state.A * Math.sin(k * xx - omega * state.simT),
          point: { x: 0.2, y: state.A * Math.sin(k * 0.2 - omega * state.simT) }
        }
      };
    }
  },

  /* =========================================================================
   * 11. FİZ.10.4.4 — Yay Dalgalarında Yayılma Sürati, Yansıma ve İletim
   * ========================================================================= */
  {
    code: 'FİZ.10.4.4',
    grade: 10,
    theme: 'Dalgalar',
    mode: '2d',
    title: 'Yay Dalgaları ve Yansıma',
    skill: 'FBAB • Ortam Geçişi ve Sınır Koşulu Modellemesi',
    outcome: 'Gerilmiş bir yayda atmanın yayılma süratini, sabit ve serbest uçtan yansıma kurallarını ve ince-kalın yay eklemindeki iletim-yansıma davranışını analiz eder.',
    context: 'Germe kuvveti F ve birim uzunluk kütlesi μ olan yaylarda oluşturulan bir atmanın sabit duvar, serbest halka veya farklı kalınlıktaki ikinci yaya ulaştığında nasıl davrandığını incelemek.',
    steps: [
      'Önce "Sabit Uç (Ters)" seçerek baş yukarı gelen atmanın sabit duvardan baş aşağı (ters dönerek) yansıdığını gözlemleyin.',
      '"Serbest Uç (Düz)" modunda halkalı uçtan atmanın baş yukarı (ters dönmeden) geri döndüğünü doğrulayın.',
      '"İnce → Kalın Yay" geçişinde iletilen atmanın daima baş yukarı kaldığını, yansıyan atmanın ise sabit uç gibi ters döndüğünü ve kalın yayda yavaşladığını inceleyin.',
      '"Kalın → İnce Yay" geçişinde hem iletilen hem yansıyan atmanın baş yukarı olduğunu ve ince yayda atmanın hızlanıp genişlediğini gözlemleyin.'
    ],
    misconception: 'Kalın yaya geçen atma ters döner yanılgısı; iki yay ekleminde iletilen atma hiçbir zaman ters dönmez, yalnızca ince yaydan kalın yaya çarpıp geri yansıyan atma ters döner.',
    boundary: 'Sönüm ihmal edilir; tüm yay boyunca germe kuvveti F sabit ve atma genliği küçük (doğrusal dalga denklemi) kabul edilir.',
    legend: [
      { color: PALETTE.cyan, label: '1. Yay' },
      { color: PALETTE.orange, label: '2. Yay' },
      { color: PALETTE.amber, label: 'Eklem Noktası' }
    ],
    controls: [
      {
        id: 'scenario',
        label: 'Geçiş Türü',
        type: 'select',
        default: 'thin2thick',
        options: [
          { value: 'fixed', label: 'Sabit Uç (Ters)' },
          { value: 'free', label: 'Serbest Uç (Düz)' },
          { value: 'thin2thick', label: 'İnce → Kalın Yay' },
          { value: 'thick2thin', label: 'Kalın → İnce Yay' }
        ]
      },
      { id: 'F', label: 'Germe Kuvveti', min: 10, max: 100, step: 5, default: 36, unit: 'N' },
      { id: 'mu1', label: 'Yay Yoğunluğu', min: 0.1, max: 1.0, step: 0.05, default: 0.25, unit: 'kg/m' }
    ],
    presets: [
      { label: 'Sabit Uç', values: { scenario: 'fixed', F: 36, mu1: 0.25 } },
      { label: 'Serbest Uç', values: { scenario: 'free', F: 36, mu1: 0.25 } },
      { label: 'İnce → Kalın', values: { scenario: 'thin2thick', F: 36, mu1: 0.25 } },
      { label: 'Kalın → İnce', values: { scenario: 'thick2thin', F: 36, mu1: 0.60 } }
    ],
    probe: {
      question: 'Germe kuvveti F = 36 N ve birim uzunluk kütlesi μ = 0.25 kg/m olan türdeş bir yayda oluşturulan atmanın yayılma sürati kaç m/s dir?',
      options: ['6 m/s', '9 m/s', '12 m/s', '14.4 m/s'],
      correct: 2,
      explanation: 'Germe kuvvetinin birim uzunluk kütlesine oranı 36 / 0.25 = 144 m^2/s^2 olup bu değerin karekökü yaydaki atmanın yayılma süratini (12 m/s) verir.'
    },
    onControlChange(state) {
      state.simT = 0;
      state.finished = false;
    },
    init(state) {
      state.simT = 0;
      state.finished = false;
    },
    update(state, dt) {
      const { tCycle } = stringPulse(state);
      state.simT = Math.min(tCycle, state.simT + dt);
      if (state.simT >= tCycle) state.finished = true;
    },
    render2D(lab, state) {
      lab.setView(0, 0, 22);
      const ctx = lab.ctx;
      const c = lab.colors;

      const { scenario } = state;
      const { isJunction, v1, v2, rCoef, tCoef, xBnd, evalY } = stringPulse(state);

      // Laboratory bench base and left tensioning clamp post
      lab.drawLabBench(-3.95, -9.8, 9.8, { thickness: 0.36, ticks: true });

      // Equilibrium dashed axis
      const pL = lab.toScreen(-9.4, 0);
      const pR = lab.toScreen(9.4, 0);
      ctx.save();
      // Left metallic tension clamp post at x = -9.4
      const pPostTop = lab.toScreen(-9.4, 3.2);
      const pPostBot = lab.toScreen(-9.4, -3.95);
      ctx.fillStyle = '#334155';
      ctx.strokeStyle = c.metalLight;
      ctx.lineWidth = 1.6;
      ctx.fillRect(pPostTop.x - 10, pPostTop.y, 12, pPostBot.y - pPostTop.y);
      ctx.strokeRect(pPostTop.x - 10, pPostTop.y, 12, pPostBot.y - pPostTop.y);

      ctx.strokeStyle = c.axis;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.moveTo(pL.x, pL.y);
      ctx.lineTo(pR.x, pR.y);
      ctx.stroke();
      ctx.setLineDash([]);

      // Draw Medium 1 spring with luminous bloom
      const w1Thick = scenario === 'thick2thin' ? 5.2 : 2.6;
      ctx.strokeStyle = PALETTE.cyan;
      ctx.globalAlpha = 0.24;
      ctx.lineWidth = w1Thick + 6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      const steps1 = 120;
      for (let i = 0; i <= steps1; i++) {
        const x = -9.4 + ((xBnd - (-9.4)) * i) / steps1;
        const sp = lab.toScreen(x, evalY(x));
        if (i === 0) ctx.moveTo(sp.x, sp.y);
        else ctx.lineTo(sp.x, sp.y);
      }
      ctx.stroke();
      ctx.globalAlpha = 1;
      ctx.lineWidth = w1Thick;
      ctx.stroke();

      if (isJunction) {
        // Draw Medium 2 spring with luminous bloom
        const w2Thick = scenario === 'thin2thick' ? 5.2 : 2.6;
        ctx.strokeStyle = PALETTE.orange;
        ctx.globalAlpha = 0.24;
        ctx.lineWidth = w2Thick + 6;
        ctx.beginPath();
        const steps2 = 120;
        for (let i = 0; i <= steps2; i++) {
          const x = xBnd + ((9.4 - xBnd) * i) / steps2;
          const sp = lab.toScreen(x, evalY(x));
          if (i === 0) ctx.moveTo(sp.x, sp.y);
          else ctx.lineTo(sp.x, sp.y);
        }
        ctx.stroke();
        ctx.globalAlpha = 1;
        ctx.lineWidth = w2Thick;
        ctx.stroke();

        // Right-hand anchor post at x = 9.4
        const pRTop = lab.toScreen(9.4, 3.2);
        const pRBot = lab.toScreen(9.4, -3.95);
        ctx.fillStyle = '#334155';
        ctx.strokeStyle = c.metalLight;
        ctx.lineWidth = 1.6;
        ctx.fillRect(pRTop.x - 2, pRTop.y, 12, pRBot.y - pRTop.y);
        ctx.strokeRect(pRTop.x - 2, pRTop.y, 12, pRBot.y - pRTop.y);

        // Junction bead O
        const pO = lab.toScreen(xBnd, evalY(xBnd));
        ctx.fillStyle = PALETTE.amber;
        ctx.beginPath();
        ctx.arc(pO.x, pO.y, 6.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.4;
        ctx.stroke();
        drawRichText(ctx, 'Eklem O', pO.x, lab.toScreen(xBnd, -3.2).y, 10.5, '700', 'center');
      } else {
        // Fixed Wall or Free Ring Rod at x = xBnd
        const pTop = lab.toScreen(xBnd, 3.6);
        const pBot = lab.toScreen(xBnd, -3.95);
        if (scenario === 'fixed') {
          ctx.fillStyle = '#334155';
          ctx.strokeStyle = c.metalLight;
          ctx.lineWidth = 1.6;
          ctx.fillRect(pTop.x - 2, pTop.y, 16, pBot.y - pTop.y);
          ctx.strokeRect(pTop.x - 2, pTop.y, 16, pBot.y - pTop.y);
        } else {
          // Polished vertical chrome guide rod for free ring end
          ctx.strokeStyle = '#cbd5e1';
          ctx.lineWidth = 4.5;
          ctx.beginPath();
          ctx.moveTo(pTop.x, pTop.y);
          ctx.lineTo(pBot.x, pBot.y);
          ctx.stroke();
        }

        const pEnd = lab.toScreen(xBnd, evalY(xBnd));
        ctx.fillStyle = scenario === 'fixed' ? PALETTE.red : PALETTE.emerald;
        ctx.beginPath();
        ctx.arc(pEnd.x, pEnd.y, 7.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.5;
        ctx.stroke();
        drawRichText(ctx, scenario === 'fixed' ? 'Sabit Uç' : 'Serbest Halka', pEnd.x, pTop.y - 14, 11, '700', 'center');
      }

      // Status caption
      ctx.fillStyle = c.text;
      const cap = isJunction
        ? `v_1 = ${fmt(v1, 1)} m/s   |   v_2 = ${fmt(v2, 1)} m/s   |   r = ${fmt(rCoef, 2)}, τ = ${fmt(tCoef, 2)}`
        : `Yay Sürati: v = ${fmt(v1, 1)} m/s   |   Yansıma: ${rCoef < 0 ? 'Baş Aşağı (r = -1)' : 'Baş Yukarı (r = +1)'}`;
      drawRichText(ctx, cap, lab.toScreen(0, -4.75).x, lab.toScreen(0, -4.75).y, 11.5, '700', 'center');
      ctx.restore();
    },
    measure(state) {
      const { isJunction, v1, v2, rCoef, tCoef } = stringPulse(state);
      return {
        metrics: [
          { label: '1. Yay Sürati', value: fmt(v1, 2), unit: 'm/s' },
          { label: '2. Yay Sürati', value: isJunction ? fmt(v2, 2) : '—', unit: isJunction ? 'm/s' : '' },
          { label: 'Yansıma Oranı', value: fmt(rCoef, 2), unit: '' },
          { label: 'İletim Oranı', value: fmt(tCoef, 2), unit: '' },
          { label: 'Yansıyan Atma', value: rCoef < 0 ? 'Baş Aşağı' : 'Baş Yukarı', unit: '' },
          { label: 'Germe Kuvveti', value: fmt(state.F, 0), unit: 'N' }
        ],
        headers: ['Senaryo', 'F (N)', 'μ_1 (kg/m)', 'v_1 (m/s)', 'r', 'τ'],
        row: [({ fixed: 'Sabit Uç', free: 'Serbest Uç', thin2thick: 'İnceden Kalına', thick2thin: 'Kalından İnceye' }[state.scenario] || state.scenario), fmt(state.F, 0), fmt(state.mu1, 2), fmt(v1, 2), fmt(rCoef, 2), fmt(tCoef, 2)],
        plot: {
          title: 'Sürat - Kuvvet Grafiği',
          xLabel: 'F (N)',
          yLabel: 'Sürat (m/s)',
          xMin: 0,
          xMax: 100,
          yMin: 0,
          yMax: Math.max(15, Math.sqrt(100 / state.mu1) * 1.1),
          color: PALETTE.cyan,
          curveFn: (ff) => Math.sqrt(Math.max(0, ff) / state.mu1),
          point: { x: state.F, y: v1 }
        }
      };
    }
  },

  /* =========================================================================
   * 12. FİZ.10.4.5 — Su Dalgalarında Yansıma ve Kırılma: Derin-Sığ Ortam
   * ========================================================================= */
  {
    code: 'FİZ.10.4.5',
    grade: 10,
    theme: 'Dalgalar',
    mode: '2d',
    title: 'Su Dalgalarında Kırılma',
    skill: 'FBAB • Dalga Leğeni ve Snell Kırılma Yasası',
    outcome: 'Su dalgalarının derin ve sığ ortam geçişinde yayılma sürati, dalga boyu (λ) ve kırılma açısındaki değişimi deneysel olarak analiz eder.',
    context: 'Bir dalga leğeninin tabanına cam blok yerleştirilerek oluşturulan derin-sığ ortam sınırında doğrusal su dalgalarının dalga boyu kısalmasını ve normale yaklaşarak kırılmasını incelemek.',
    steps: [
      'Derin ortam (h_1 = 0.36 m) ve sığ ortam (h_2 = 0.09 m) derinliklerini ayarlayarak su dalgalarının sınır geçişini izleyin.',
      'Derinden sığa geçen dalgaların frekansının (f) değişmediğini, ancak süratin (v) ve dalga boyunun (λ) azaldığını doğrulayın. Frekansı artırarak bu farkın nasıl değiştiğini inceleyin.',
      'Gelme açısı θ_1 i artırarak sığ ortamdaki kırılma açısı θ_2 nin normale yaklaştığını (θ_2 < θ_1) gözlemleyin.',
      'h_1 < h_2 (sığdan derine geçiş) seçerek dalgaların hızlanıp normalden uzaklaştığını ve kritik açı sonrası tam yansımayı inceleyin.'
    ],
    misconception: 'Su dalgası sığ ortama geçince frekansı azalır yanılgısı; frekans yalnızca dalga kaynağına bağlıdır ve ortam değişse de sabit kalır, değişen sürat ve dalga boyudur.',
    boundary: 'Küçük genlikli yerçekimi dalgaları için sonlu derinlik modeli kullanılır. Yüzey gerilimi ve viskoz sönüm ihmal edilir. Dalga cepheleri ortak bir büyütmeyle çizilir. 3B yüzeyin dalga genliği şematiktir.',
    legend: [
      { color: PALETTE.cyan, label: '1. Ortam' },
      { color: PALETTE.emerald, label: '2. Ortam' },
      { color: PALETTE.amber, label: 'Yayılma Yönü' }
    ],
    controls: [
      { id: 'h1', label: '1. Derinlik', min: 0.05, max: 0.50, step: 0.01, default: 0.36, unit: 'm' },
      { id: 'h2', label: '2. Derinlik', min: 0.05, max: 0.50, step: 0.01, default: 0.09, unit: 'm' },
      { id: 'theta1', label: 'Gelme Açısı', min: 0, max: 70, step: 1, default: 35, unit: '°' },
      { id: 'f', label: 'Frekans', min: 1.0, max: 4.0, step: 0.2, default: 1.0, unit: 'Hz' }
    ],
    presets: [
      { label: 'Derin → Sığ', values: { h1: 0.36, h2: 0.09, theta1: 35, f: 1.0 } },
      { label: 'Sığ → Derin', values: { h1: 0.09, h2: 0.36, theta1: 25, f: 1.0 } },
      { label: 'Tam Yansıma', values: { h1: 0.05, h2: 0.36, theta1: 55, f: 1.0 } }
    ],
    probe: {
      question: 'Dalga boyu her iki derinlikten de çok büyükken derinlik 36 cm’den 9 cm’ye düşerse sürat v ve dalga boyu λ yaklaşık nasıl değişir?',
      options: [
        'İkisi de 4 katına çıkar',
        'İkisi de yarıya iner (v/2, λ/2), frekans sabit kalır',
        'Frekans yarıya iner, dalga boyu sabit kalır',
        'Sürat yarıya iner, dalga boyu 2 katına çıkar'
      ],
      correct: 1,
      explanation: 'Uzun dalga sınırında v ≈ √(gh) olur. Derinlik dörtte bire düştüğünde sürat yaklaşık yarıya iner. Kaynak değişmediği için frekans sabit kalır; sürat yarıya indiğinden dalga boyu da yarıya iner.'
    },
    init(state) {
      state.phase = 0;
    },
    update(state, dt) {
      state.phase += dt * state.f;
    },
    render2D(lab, state) {
      lab.setView(0, -0.25, 22.8);
      const ctx = lab.ctx;
      const c = lab.colors;

      const { lam1, lam2, th1, isTIR, radR: th2 } = waterWaveRefraction(state);

      // Top-down Ripple Tank region: x in [-9.6, 9.6], y in [-3.4, 5.2], boundary at x = 0
      const yTop = 5.2;
      const yBot = -3.4;
      const yMid = (yTop + yBot) * 0.5;
      const pTL = lab.toScreen(-9.6, yTop);
      const pMidT = lab.toScreen(0, yTop);
      const pMidB = lab.toScreen(0, yBot);
      const pBR = lab.toScreen(9.6, yBot);

      ctx.save();
      // Anodized aluminum ripple tank outer chassis frame
      ctx.shadowColor = 'rgba(0, 0, 0, 0.30)';
      ctx.shadowBlur = 12;
      ctx.shadowOffsetY = 4;
      ctx.fillStyle = lab.isDark ? '#1e293b' : '#cbd5e1';
      lab._roundRect(ctx, pTL.x - 10, pTL.y - 10, (pBR.x - pTL.x) + 20, (pBR.y - pTL.y) + 20, 10);
      ctx.fill();
      ctx.shadowColor = 'transparent';
      ctx.strokeStyle = c.metalLight;
      ctx.lineWidth = 2;
      ctx.stroke();

      // Depth-dependent translucent water shading (darker blue = deeper, lighter turquoise/glass = shallower)
      const a1 = 0.14 + state.h1 * 0.56;
      const a2 = 0.14 + state.h2 * 0.56;
      ctx.fillStyle = `rgba(6, 182, 212, ${a1.toFixed(2)})`;
      ctx.fillRect(pTL.x, pTL.y, pMidT.x - pTL.x, pMidB.y - pMidT.y);
      ctx.fillStyle = `rgba(16, 185, 129, ${a2.toFixed(2)})`;
      ctx.fillRect(pMidT.x, pMidT.y, pBR.x - pMidT.x, pBR.y - pMidT.y);

      // Submerged acrylic glass refraction plate texture on the shallower side
      const shallowLeft = state.h1 < state.h2 - 0.01;
      const shallowRight = state.h2 < state.h1 - 0.01;
      if (shallowLeft || shallowRight) {
        const sX1 = shallowLeft ? pTL.x : pMidT.x;
        const sX2 = shallowLeft ? pMidT.x : pBR.x;
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.10)';
        ctx.lineWidth = 1;
        for (let gx = sX1 + 14; gx < sX2; gx += 24) {
          ctx.beginPath(); ctx.moveTo(gx, pTL.y); ctx.lineTo(gx, pBR.y); ctx.stroke();
        }
      }

      // Draw animated parallel wavefronts with exact phase continuity along boundary x = 0!
      // A common magnification keeps the wavefront phase continuous at the interface.
      const worldLamScale = 2.4;
      const drawFronts = (xMin, xMax, angleRad, lamW, color) => {
        ctx.save();
        const c1 = lab.toScreen(xMin, yTop);
        const c2 = lab.toScreen(xMax, yBot);
        ctx.beginPath();
        ctx.rect(c1.x, c1.y, c2.x - c1.x, c2.y - c1.y);
        ctx.clip();

        const kx = Math.cos(angleRad);
        const ky = -Math.sin(angleRad);
        const tx = -ky;
        const ty = kx;
        const step = lamW * worldLamScale;
        const shift = (state.phase % 1) * step;
        const limit = Math.ceil(Math.hypot(9.6, (yTop - yBot) / 2) / step) + 1;

        for (let n = -limit; n <= limit; n++) {
          const d = n * step + shift;
          const cxW = kx * d;
          const cyW = yMid + ky * d;
          const pA = lab.toScreen(cxW - tx * 18, cyW - ty * 18);
          const pB = lab.toScreen(cxW + tx * 18, cyW + ty * 18);
          // Soft luminous water caustic bloom
          ctx.strokeStyle = color;
          ctx.globalAlpha = 0.24;
          ctx.lineWidth = Math.min(6, step * lab.scale * 0.55);
          ctx.beginPath();
          ctx.moveTo(pA.x, pA.y);
          ctx.lineTo(pB.x, pB.y);
          ctx.stroke();

          ctx.globalAlpha = 0.95;
          ctx.lineWidth = Math.min(2.2, step * lab.scale * 0.24);
          ctx.stroke();
        }
        ctx.globalAlpha = 1;
        ctx.restore();
      };

      drawFronts(-9.6, 0, th1, lam1, PALETTE.cyan);
      if (!isTIR) {
        drawFronts(0, 9.6, th2, lam2, PALETTE.emerald);
      } else {
        drawFronts(-9.6, 0, Math.PI - th1, lam1, PALETTE.red);
      }

      // Oscillating plane-wave mechanical dipper bar on upper-left of tank
      const dipOff = Math.sin(state.phase * Math.PI * 2) * 0.14;
      const pDip1 = lab.toScreen(-8.6 + dipOff * Math.cos(th1), yMid + 2.8 - dipOff * Math.sin(th1));
      const pDip2 = lab.toScreen(-8.6 - 2.6 * Math.sin(th1) + dipOff * Math.cos(th1), yMid + 2.8 - 2.6 * Math.cos(th1) - dipOff * Math.sin(th1));
      ctx.strokeStyle = PALETTE.amber;
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(pDip1.x, pDip1.y); ctx.lineTo(pDip2.x, pDip2.y); ctx.stroke();

      // Boundary line & Normal line N
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.moveTo(pMidT.x, pMidT.y); ctx.lineTo(pMidB.x, pMidB.y); ctx.stroke();

      const pNL = lab.toScreen(-9.6, yMid);
      const pNR = lab.toScreen(9.6, yMid);
      ctx.strokeStyle = c.axis;
      ctx.lineWidth = 1.6;
      ctx.setLineDash([6, 4]);
      ctx.beginPath(); ctx.moveTo(pNL.x, pNL.y); ctx.lineTo(pNR.x, pNR.y); ctx.stroke();
      ctx.setLineDash([]);

      // Inner tank glass border
      ctx.strokeStyle = c.gridMajor;
      ctx.lineWidth = 1.6;
      ctx.strokeRect(pTL.x, pTL.y, pBR.x - pTL.x, pBR.y - pTL.y);

      // Compact panes keep each label inside its own half of the tank.
      const compactLabels = pBR.x - pTL.x < 340;
      const firstLabel = compactLabels
        ? `1. Ortam · λ₁=${fmt(lam1, 2)} m`
        : `1. Ortam · h₁=${fmt(state.h1, 2)} m · λ₁=${fmt(lam1, 2)} m`;
      const secondLabel = compactLabels
        ? `2. Ortam · λ₂=${fmt(lam2, 2)} m`
        : `2. Ortam · h₂=${fmt(state.h2, 2)} m · λ₂=${fmt(lam2, 2)} m`;
      ctx.fillStyle = c.text;
      const labelFont = compactLabels ? 10 : 11;
      drawRichText(ctx, firstLabel, (pTL.x + pMidT.x) * 0.5, pTL.y + 14, labelFont, '700', 'center');
      drawRichText(ctx, isTIR ? 'Tam yansıma' : secondLabel,
        (pMidT.x + pBR.x) * 0.5, pMidT.y + 14, labelFont, '700', 'center');

      // Bottom Side-View Depth Cross-Section Inset (clearly illustrates WHY shallow side has glass slab!)
      const csTL = lab.toScreen(-9.6, -4.05);
      const csMid = lab.toScreen(0, -4.05);
      const csBR = lab.toScreen(9.6, -5.65);
      const csH = csBR.y - csTL.y;
      ctx.fillStyle = lab.isDark ? '#0f172a' : '#f1f5f9';
      ctx.strokeStyle = c.metalLight;
      ctx.lineWidth = 1.4;
      lab._roundRect(ctx, csTL.x, csTL.y, csBR.x - csTL.x, csH, 6);
      ctx.fill();
      ctx.stroke();

      // Water surface & depth columns in cross-section
      const waterInset = Math.min(6, csH * 0.2);
      const depthScale = Math.max(0, csH - 2 * waterInset) / 0.50;
      const h1Px = state.h1 * depthScale;
      const h2Px = state.h2 * depthScale;
      ctx.fillStyle = 'rgba(6, 182, 212, 0.52)';
      ctx.fillRect(csTL.x + 2, csTL.y + waterInset, (csMid.x - csTL.x) - 2, h1Px);
      ctx.fillStyle = 'rgba(16, 185, 129, 0.52)';
      ctx.fillRect(csMid.x, csTL.y + waterInset, (csBR.x - csMid.x) - 2, h2Px);
      // Submerged glass block beneath shallower water
      ctx.fillStyle = lab.isDark ? 'rgba(148, 163, 184, 0.35)' : 'rgba(100, 116, 139, 0.35)';
      ctx.fillRect(csTL.x + 2, csTL.y + waterInset + h1Px, (csMid.x - csTL.x) - 2, Math.max(0, csH - 2 * waterInset - h1Px));
      ctx.fillRect(csMid.x, csTL.y + waterInset + h2Px, (csBR.x - csMid.x) - 2, Math.max(0, csH - 2 * waterInset - h2Px));

      const depthLabel = (depth, other, index) => {
        const label = depth === other ? 'Eşit' : (depth > other ? 'Derin' : 'Sığ');
        return `${compactLabels ? '' : 'Yan Kesit · '}h${index}=${fmt(depth * 100, 0)} cm · ${label}`;
      };
      ctx.fillStyle = c.text;
      const sectionLabelY = (csBR.y + csTL.y) * 0.5;
      drawRichText(ctx, depthLabel(state.h1, state.h2, '₁'), (csTL.x + csMid.x) * 0.5, sectionLabelY, 10, '700', 'center');
      drawRichText(ctx, depthLabel(state.h2, state.h1, '₂'), (csMid.x + csBR.x) * 0.5, sectionLabelY, 10, '700', 'center');
      ctx.restore();

      // Angle arcs for θ₁ and θ₂ (or θ_y) relative to Normal N
      if (state.theta1 > 3) {
        lab.drawAngleArc(0, yMid, 2.0, Math.PI - th1, Math.PI, `θ₁=${state.theta1}°`, PALETTE.amber);
        if (!isTIR && th2 > 0.04) {
          lab.drawAngleArc(0, yMid, 2.0, -th2, 0, `θ₂=${fmt(rad2deg(th2), 0)}°`, PALETTE.emerald);
        } else if (isTIR) {
          lab.drawAngleArc(0, yMid, 2.0, Math.PI, Math.PI + th1, `θ_y=${state.theta1}°`, PALETTE.red);
        }
      }
      lab.queueLabel('Normal (N)', -8.3, yMid - 0.52, { color: c.textMuted });

      // Propagation ray vectors (v_1 and v_2 / v_y)
      const L = 4.0;
      lab.drawVector(-L * Math.cos(th1), yMid + L * Math.sin(th1), L * Math.cos(th1), -L * Math.sin(th1), { color: PALETTE.amber, label: 'v_1' });
      if (!isTIR) {
        lab.drawVector(0, yMid, L * Math.cos(th2), -L * Math.sin(th2), { color: PALETTE.emerald, label: 'v_2' });
      } else {
        lab.drawVector(0, yMid, -L * Math.cos(th1), -L * Math.sin(th1), { color: PALETTE.red, label: 'v_y' });
      }
    },
    measure(state) {
      const { v1, v2, lam1, lam2, isTIR, thetaRDeg: th2Deg } = waterWaveRefraction(state);
      return {
        metrics: [
          { label: '1. Sürat', value: fmt(v1, 2), unit: 'm/s' },
          { label: '2. Sürat', value: fmt(v2, 2), unit: 'm/s' },
          { label: '1. Dalga Boyu', value: fmt(lam1, 2), unit: 'm' },
          { label: '2. Dalga Boyu', value: fmt(lam2, 2), unit: 'm' },
          { label: 'Gelme Açısı', value: fmt(state.theta1, 0), unit: '°' },
          { label: 'Kırılma Açısı', value: isTIR ? 'Tam Yansıma' : fmt(th2Deg, 1), unit: isTIR ? '' : '°' }
        ],
        headers: ['h_1 (m)', 'h_2 (m)', 'v_1 (m/s)', 'v_2 (m/s)', 'θ_1 (°)', 'θ_2 (°)'],
        row: [fmt(state.h1, 2), fmt(state.h2, 2), fmt(v1, 2), fmt(v2, 2), fmt(state.theta1, 0), isTIR ? 'Tam Yansıma' : fmt(th2Deg, 1)],
        plot: {
          title: 'Kırılma Açısı Grafiği',
          xLabel: 'θ_1 (°)',
          yLabel: 'θ₂ (°)',
          xMin: 0,
          xMax: 75,
          yMin: 0,
          yMax: 90,
          color: PALETTE.emerald,
          curveFn: (deg) => {
            const s = (v2 / v1) * Math.sin(deg2rad(deg));
            return s > 1 + 1e-12 ? NaN : rad2deg(Math.asin(Math.min(1, s)));
          },
          point: isTIR ? null : { x: state.theta1, y: th2Deg }
        }
      };
    }
  },

  /* =========================================================================
   * 13. FİZ.10.4.7 — Deprem Modeli: Fay Hattı, P ve S Dalgaları, Sismograf
   * ========================================================================= */
  {
    code: 'FİZ.10.4.7',
    grade: 10,
    theme: 'Dalgalar',
    mode: '2d',
    title: 'Deprem Dalgaları ve Sismograf',
    skill: 'FBAB • Sismik Dalga Yayılımı ve Merkez Üssü Tayini',
    outcome: 'Deprem odağından (hiposantr) yayılan boyuna P ve enine S dalgalarının sürat farkını kullanarak sismograf kaydındaki Δt süresinden deprem uzaklığını hesaplar.',
    context: 'Bir fay hattında meydana gelen kırılma sonrası hızlı P dalgası ile yıkıcı S dalgasının sismoloji istasyonuna varış zaman farkından odak uzaklığını belirlemek.',
    steps: [
      'Merkez üssü uzaklığı (d) ve odak derinliğini (h) ayarlayarak fay kırılmasını ve dairesel P/S dalga cephelerinin yayılımını izleyin.',
      'Boyuna P dalgasının (mavi) enine S dalgasından (kırmızı) daha hızlı hareket ederek istasyona önce ulaştığını gözlemleyin.',
      'Alttaki canlı sismograf kaydında P varış anı (t_P) ile yüksek genlikli S varış anı (t_S) arasındaki Δt zaman farkını ölçün.',
      'Odak uzaklığı arttıkça S ve P dalgalarının varış süreleri arasındaki Δt gecikmesinin doğrusal olarak büyüdüğünü ve erken uyarı süresi sağladığını doğrulayın.'
    ],
    misconception: 'Deprem dalgaları yalnızca yer yüzeyinden (merkez üssünden) yayılır yanılgısı; deprem dalgaları yer altındaki odak noktasından (hiposantr) küresel olarak yayılır, merkez üssü odağın yüzeydeki izdüşümüdür.',
    boundary: 'Yer kabuğu homojen kabul edilir; P ve S dalga hızları derinliğe bağlı sabit alınmıştır.',
    legend: [
      { color: PALETTE.cyan, label: 'P Dalgası (Boyuna)' },
      { color: PALETTE.red, label: 'S Dalgası (Enine)' },
      { color: PALETTE.amber, label: 'Odak ve Merkez Üssü' }
    ],
    controls: [
      { id: 'dist', label: 'Merkez Uzaklığı', min: 20, max: 180, step: 5, default: 90, unit: 'km' },
      { id: 'depth', label: 'Odak Derinliği', min: 5, max: 40, step: 5, default: 15, unit: 'km' },
      { id: 'vP', label: 'P Dalgası Hızı', min: 5.5, max: 8.0, step: 0.1, default: 6.5, unit: 'km/s' },
      { id: 'vS', label: 'S Dalgası Hızı', min: 3.0, max: 4.5, step: 0.1, default: 3.6, unit: 'km/s' }
    ],
    presets: [
      { label: 'Orta Mesafe', values: { dist: 90, depth: 15, vP: 6.5, vS: 3.6 } },
      { label: 'Yakın İstasyon', values: { dist: 30, depth: 10, vP: 6.5, vS: 3.6 } },
      { label: 'Uzak İstasyon', values: { dist: 160, depth: 20, vP: 7.0, vS: 3.8 } }
    ],
    probe: {
      question: 'P dalgası hızı v_P = 6 km/s ve S dalgası hızı v_S = 3 km/s olan bir bölgede sismograf, P ve S dalgaları arasında Δt = 15 s gecikme ölçerse odak uzaklığı R kaç km dir?',
      options: ['45 km', '60 km', '90 km', '135 km'],
      correct: 2,
      explanation: 'Her 6 km mesafeyi P dalgası 1 saniyede, S dalgası ise 2 saniyede alır; yani her 6 km uzaklık için 1 s gecikme oluşur. 15 s gecikme ölçüldüğüne göre odak uzaklığı 15 · 6 = 90 km bulunur.'
    },
    onControlChange(state) {
      state.simT = 0;
      state.finished = false;
    },
    init(state) {
      state.simT = 0;
      state.finished = false;
    },
    update(state, dt) {
      const { tS } = seismicTravel(state);
      const speedMul = 4.2; // 1 real second = 4.2 seismic seconds
      const tEnd = Math.max(tS + 14, 30);
      state.simT = Math.min(tEnd, state.simT + dt * speedMul);
      if (state.simT >= tEnd) state.finished = true;
    },
    render2D(lab, state) {
      lab.setView(0, 0, 22);
      const ctx = lab.ctx;
      const c = lab.colors;

      const { tP, tS, dtPS } = seismicTravel(state);
      const t = state.simT;

      // Top Crust Cross-Section: surface y = 4.0, bottom y = -0.8
      // X mapping: 0 km at x = -7.6, 180 km at x = 8.4 -> scale = 16 / 180 world/km
      const kmScale = 16 / 180;
      const surfY = 3.8;
      const epiX = -7.6;
      const hypoX = epiX;
      const hypoY = surfY - state.depth * kmScale;
      const staX = epiX + state.dist * kmScale;

      const pCrustTL = lab.toScreen(-9.6, surfY);
      const pCrustBR = lab.toScreen(9.6, -0.6);

      ctx.save();
      // Multi-layer geological Earth crust fill
      const crustGrad = ctx.createLinearGradient(0, pCrustTL.y, 0, pCrustBR.y);
      crustGrad.addColorStop(0, 'rgba(180, 83, 9, 0.24)');
      crustGrad.addColorStop(0.45, 'rgba(120, 53, 15, 0.34)');
      crustGrad.addColorStop(1, 'rgba(69, 26, 3, 0.48)');
      ctx.fillStyle = crustGrad;
      ctx.fillRect(pCrustTL.x, pCrustTL.y, pCrustBR.x - pCrustTL.x, pCrustBR.y - pCrustTL.y);

      // Subtle sedimentary strata lines
      ctx.strokeStyle = 'rgba(217, 119, 6, 0.16)';
      ctx.lineWidth = 1;
      for (const fracY of [0.32, 0.66]) {
        const syLayer = pCrustTL.y + (pCrustBR.y - pCrustTL.y) * fracY;
        ctx.beginPath();
        ctx.moveTo(pCrustTL.x, syLayer);
        ctx.lineTo(pCrustBR.x, syLayer);
        ctx.stroke();
      }

      // Clip expanding seismic waves to crust
      ctx.save();
      ctx.beginPath();
      ctx.rect(pCrustTL.x, pCrustTL.y, pCrustBR.x - pCrustTL.x, pCrustBR.y - pCrustTL.y);
      ctx.clip();

      const pHypo = lab.toScreen(hypoX, hypoY);
      const pxPerKm = lab.scale * kmScale;
      const rP = state.vP * t * pxPerKm;
      const rS = state.vS * t * pxPerKm;

      // P-wave circle with soft volumetric halo
      ctx.strokeStyle = PALETTE.cyan;
      ctx.globalAlpha = 0.25;
      ctx.lineWidth = 9;
      ctx.beginPath();
      ctx.arc(pHypo.x, pHypo.y, rP, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
      ctx.lineWidth = 2.6;
      ctx.stroke();

      // S-wave circle with soft volumetric halo
      ctx.strokeStyle = PALETTE.red;
      ctx.globalAlpha = 0.25;
      ctx.lineWidth = 11;
      ctx.beginPath();
      ctx.arc(pHypo.x, pHypo.y, rS, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
      ctx.lineWidth = 3.0;
      ctx.stroke();

      // Fault line through hypocenter
      ctx.strokeStyle = PALETTE.amber;
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.moveTo(pHypo.x - 18, pHypo.y - 24);
      ctx.lineTo(pHypo.x + 18, pHypo.y + 24);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();

      // Surface ground line
      ctx.strokeStyle = PALETTE.emerald;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(pCrustTL.x, pCrustTL.y);
      ctx.lineTo(pCrustBR.x, pCrustTL.y);
      ctx.stroke();

      // Hypocenter & Epicenter markers
      const pEpi = lab.toScreen(epiX, surfY);
      ctx.fillStyle = PALETTE.amber;
      ctx.beginPath();
      ctx.arc(pHypo.x, pHypo.y, 6, 0, Math.PI * 2);
      ctx.fill();
      drawRichText(ctx, 'Odak', pHypo.x - 10, pHypo.y + 14, 10, '700', 'center');
      drawRichText(ctx, 'Merkez Üssü', pEpi.x, pEpi.y - 14, 10, '700', 'center');

      // Seismic Station building at (staX, surfY)
      const pSta = lab.toScreen(staX, surfY);
      ctx.fillStyle = PALETTE.indigo;
      ctx.fillRect(pSta.x - 12 + 3.5 * seismicSignalAt(t, tP, tS), pSta.y - 22, 24, 22);
      ctx.fillStyle = c.text;
      drawRichText(ctx, `İstasyon (${state.dist} km)`, pSta.x, pSta.y - 32, 10, '700', 'center');

      // Bottom Seismogram Panel: y in [-5.3, -1.2]
      const sTL = lab.toScreen(-9.4, -1.2);
      const sBR = lab.toScreen(9.4, -5.3);
      const sx = sTL.x + 30, sy = sTL.y + 22, sw = sBR.x - sTL.x - 44, sh = sBR.y - sTL.y - 36;
      const tWin = Math.max(tS + 14, 30);

      ctx.fillStyle = c.cardBg || 'rgba(15, 23, 42, 0.72)';
      ctx.strokeStyle = c.gridMajor;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.roundRect(sTL.x, sTL.y, sBR.x - sTL.x, sBR.y - sTL.y, 8);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = c.text;
      drawRichText(ctx, `Sismograf Kaydı  |  t_P = ${fmt(tP, 1)} s,  t_S = ${fmt(tS, 1)} s,  Δt = ${fmt(dtPS, 1)} s`, (sTL.x + sBR.x) * 0.5, sTL.y + 12, 11, '700', 'center');

      const midY = sy + sh * 0.5;
      const mapTX = (tt) => sx + (tt / tWin) * sw;

      // Baseline
      ctx.strokeStyle = c.axis;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(sx, midY);
      ctx.lineTo(sx + sw, midY);
      ctx.stroke();

      // Seismogram trace up to current t
      ctx.strokeStyle = PALETTE.emerald;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      const samples = 240;
      for (let i = 0; i <= samples; i++) {
        const tt = (Math.min(t, tWin) * i) / samples;
        const amp = seismicSignalAt(tt, tP, tS);
        const px = mapTX(tt);
        const py = midY - amp * (sh * 0.42);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();

      // P and S arrival vertical markers
      const xP = mapTX(tP);
      const xS = mapTX(tS);
      ctx.strokeStyle = PALETTE.cyan;
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.moveTo(xP, sy);
      ctx.lineTo(xP, sy + sh);
      ctx.stroke();
      ctx.strokeStyle = PALETTE.red;
      ctx.beginPath();
      ctx.moveTo(xS, sy);
      ctx.lineTo(xS, sy + sh);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = PALETTE.cyan;
      drawRichText(ctx, 'P', xP, sy + 6, 10, '800', 'center');
      ctx.fillStyle = PALETTE.red;
      drawRichText(ctx, 'S', xS, sy + 6, 10, '800', 'center');
      ctx.fillStyle = PALETTE.amber;
      drawRichText(ctx, `Δt = ${fmt(dtPS, 1)} s`, (xP + xS) * 0.5, sy + sh - 6, 10, '700', 'center');
      ctx.restore();
    },
    measure(state) {
      const { R, tP, tS, dtPS } = seismicTravel(state);
      const slope = 1 / state.vS - 1 / state.vP;
      return {
        metrics: [
          { label: 'Odak Uzaklığı', value: fmt(R, 1), unit: 'km' },
          { label: 'P Varış Süresi', value: fmt(tP, 2), unit: 's' },
          { label: 'S Varış Süresi', value: fmt(tS, 2), unit: 's' },
          { label: 'Zaman Farkı', value: fmt(dtPS, 2), unit: 's' },
          { label: 'P Dalgası Hızı', value: fmt(state.vP, 1), unit: 'km/s' },
          { label: 'S Dalgası Hızı', value: fmt(state.vS, 1), unit: 'km/s' }
        ],
        headers: ['d (km)', 'h (km)', 'R (km)', 't_P (s)', 't_S (s)', 'Δt (s)'],
        row: [fmt(state.dist, 0), fmt(state.depth, 0), fmt(R, 1), fmt(tP, 2), fmt(tS, 2), fmt(dtPS, 2)],
        plot: {
          title: 'Gecikme - Uzaklık Grafiği',
          xLabel: 'R (km)',
          yLabel: 'Gecikme (s)',
          xMin: 0,
          xMax: 200,
          yMin: 0,
          yMax: Math.max(25, 200 * slope * 1.15),
          color: PALETTE.amber,
          curveFn: (rr) => rr * slope,
          point: { x: R, y: dtPS }
        }
      };
    }
  }
];
