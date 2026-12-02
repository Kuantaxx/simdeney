/**
 * TYMM Fizik Laboratuvarı v2 — High-DPI Laboratory Oscilloscope & Graph Plotter
 */
import { fmt } from './math.js';
import { drawRichText, measureRichText } from './canvas2d.js';

export function drawOscilloscope(canvas, spec, theme = 'daylight', recordedPoints = [], opts = {}) {
  if (!canvas || !spec) return;
  const ctx = canvas.getContext('2d');
  const dpr = opts.dpr ?? Math.min(window.devicePixelRatio || 1, 2);
  const w = Math.floor(opts.width || canvas.clientWidth);
  const h = Math.floor(opts.height || canvas.clientHeight);
  if (w < 110 || h < 92) return;

  if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
  }

  const isDark = !['phet-light', 'daylight', 'nordic', 'sepia', 'projector', 'okul-lab'].includes(theme);
  const bgMap = {
    'phet-light': '#0a101d',
    'phet-dark': '#0a101d',
    daylight: '#ffffff',
    nordic: '#f8fafc',
    sepia: '#fdfbf5',
    projector: '#ffffff',
    'okul-lab': '#f7fbfa',
    blueprint: '#0b1b33',
    chalkboard: '#14261e',
    obsidian: '#121214',
    midnight: '#141415',
    'cyber-matrix': '#06110a',
    'amber-solar': '#120f0b',
    'tokyo-night': '#0b0a17',
    'academic-crimson': '#14080b',
    'monochrome-pure': '#09090b'
  };
  const cBg = bgMap[theme] || (isDark ? '#141415' : '#fdfbf7');
  const darkScope = isDark || theme === 'phet-light';
  const school = theme === 'okul-lab';
  const cGrid = darkScope ? 'rgba(237, 237, 237, 0.08)' : school ? '#dce8e6' : 'rgba(31, 27, 22, 0.08)';
  const cAxis = darkScope ? 'rgba(237, 237, 237, 0.34)' : school ? '#7d989e' : 'rgba(31, 27, 22, 0.38)';
  const cText = darkScope ? '#85858b' : school ? '#546a71' : '#6f685e';
  const cTitle = darkScope ? '#ededed' : school ? '#142f36' : '#1f1b16';
  const cCurve = spec.color || (darkScope ? '#2dd4bf' : '#0f766e');
  canvas.setAttribute('aria-label', [spec.title, spec.xLabel, spec.yLabel, spec.status].filter(Boolean).join(', '));

  ctx.save();
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.fillStyle = cBg;
  ctx.fillRect(0, 0, w, h);

  const padL = spec.yLabel ? 56 : 38;
  const padR = 15;
  const padT = 30;
  const padB = 34;
  const pw = w - padL - padR;
  const ph = h - padT - padB;

  const modelXMin = spec.xMin ?? 0;
  const modelXMax = spec.xMax ?? 10;
  let xMin = modelXMin;
  let xMax = modelXMax;
  let yMin = spec.yMin ?? 0;
  let yMax = spec.yMax ?? 10;
  for (const pt of [...recordedPoints, spec.point]) {
    if (!Number.isFinite(pt?.x) || !Number.isFinite(pt?.y)) continue;
    xMin = Math.min(xMin, pt.x);
    xMax = Math.max(xMax, pt.x);
    yMin = Math.min(yMin, pt.y);
    yMax = Math.max(yMax, pt.y);
  }
  const xSpan = xMax - xMin || 1;
  const ySpan = yMax - yMin || 1;

  const mapX = (x) => padL + ((x - xMin) / xSpan) * pw;
  const mapY = (y) => padT + ph - ((y - yMin) / ySpan) * ph;

  const drawFittedLabel = (label, x, y, size, maxWidth, align = 'center') => {
    const width = measureRichText(ctx, label, size, '600').width;
    const fit = Math.min(1, maxWidth / Math.max(1, width));
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(fit, 1);
    drawRichText(ctx, label, 0, 0, size, '600', align);
    ctx.restore();
  };
  const formatTick = (value, step, maxAbs) => {
    if (Math.abs(value) < Math.abs(step) * 1e-8) return '0';
    if (maxAbs >= 1e5 || Math.abs(step) < 0.001) {
      const digits = Math.min(5, Math.max(1, Math.ceil(Math.log10(maxAbs / step))));
      return value.toExponential(digits);
    }
    const decimals = Math.min(5, Math.max(0, 1 - Math.floor(Math.log10(Math.abs(step)))));
    return String(Number(fmt(value, decimals)));
  };

  ctx.fillStyle = cTitle;
  drawFittedLabel(spec.title || 'Grafik', 10, 14, 12, w - 20, 'left');

  // Grid lines (4x4)
  ctx.strokeStyle = cGrid;
  ctx.lineWidth = 1;
  ctx.font = '500 9.5px "JetBrains Mono", monospace';
  ctx.fillStyle = cText;

  const xTicks = pw < 170 ? 3 : 4;
  const yTicks = ph < 110 ? 3 : 4;
  for (let i = 0; i <= xTicks; i++) {
    const gx = padL + (pw * i) / xTicks;
    ctx.beginPath();
    ctx.moveTo(gx, padT);
    ctx.lineTo(gx, padT + ph);
    ctx.stroke();

    const xv = xMin + (xSpan * i) / xTicks;
    ctx.textAlign = 'center';
    ctx.fillText(formatTick(xv, xSpan / xTicks, Math.max(Math.abs(xMin), Math.abs(xMax))), gx, padT + ph + 13);
  }
  for (let i = 0; i <= yTicks; i++) {
    const gy = padT + (ph * i) / yTicks;
    ctx.beginPath();
    ctx.moveTo(padL, gy);
    ctx.lineTo(padL + pw, gy);
    ctx.stroke();

    const yv = yMax - (ySpan * i) / yTicks;
    ctx.textAlign = 'right';
    ctx.fillText(formatTick(yv, ySpan / yTicks, Math.max(Math.abs(yMin), Math.abs(yMax))), padL - 6, gy + 3);
  }

  // Axis frame
  ctx.strokeStyle = cAxis;
  ctx.lineWidth = 1.25;
  ctx.strokeRect(padL, padT, pw, ph);

  ctx.fillStyle = cText;
  drawFittedLabel(spec.xLabel || 'x', padL + pw * 0.5, h - 8, 10.5, pw);
  if (spec.yLabel) {
    ctx.save();
    ctx.translate(10, padT + ph * 0.5);
    ctx.rotate(-Math.PI / 2);
    drawFittedLabel(spec.yLabel, 0, 0, 10.5, ph);
    ctx.restore();
  }

  const drawCurve = (fn, color, dashed = false) => {
    ctx.save();
    ctx.beginPath();
    ctx.rect(padL, padT, pw, ph);
    ctx.clip();
    ctx.strokeStyle = color;
    ctx.lineWidth = dashed ? 1.6 : 2.2;
    if (dashed) ctx.setLineDash([5, 4]);
    ctx.beginPath();
    let connected = false;
    for (let i = 0; i <= 160; i++) {
      const x = modelXMin + ((modelXMax - modelXMin) * i) / 160;
      const y = fn(x);
      if (!Number.isFinite(y)) {
        connected = false;
        continue;
      }
      if (connected) ctx.lineTo(mapX(x), mapY(y));
      else ctx.moveTo(mapX(x), mapY(y));
      connected = true;
    }
    ctx.stroke();
    ctx.restore();
  };

  if (typeof spec.curveFn === 'function') drawCurve(spec.curveFn, cCurve);
  if (typeof spec.secondaryFn === 'function') drawCurve(spec.secondaryFn, spec.secondaryColor || '#f59e0b', true);

  if (Array.isArray(spec.series)) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(padL, padT, pw, ph);
    ctx.clip();
    ctx.strokeStyle = cCurve;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    let connected = false;
    for (const { t, y } of spec.series) {
      if (!Number.isFinite(y)) {
        connected = false;
        continue;
      }
      if (connected) ctx.lineTo(mapX(t), mapY(y));
      else ctx.moveTo(mapX(t), mapY(y));
      connected = true;
    }
    ctx.stroke();
    ctx.restore();
    if (spec.status) {
      ctx.fillStyle = cText;
      drawFittedLabel(spec.status, padL + pw * 0.5, padT + 12, 9, pw - 8);
    }
  }

  // Frozen Ghost A Reference Curve Overlay (A vs B Dual-Experiment Comparison)
  if (Array.isArray(opts.ghostCurve) && opts.ghostCurve.length > 1) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(padL, padT, pw, ph);
    ctx.clip();
    ctx.strokeStyle = 'rgba(167, 139, 250, 0.82)';
    ctx.lineWidth = 1.9;
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    let started = false;
    for (const gp of opts.ghostCurve) {
      if (!Number.isFinite(gp.x) || !Number.isFinite(gp.y)) { started = false; continue; }
      const sx = mapX(gp.x);
      const sy = mapY(gp.y);
      if (!started) { ctx.moveTo(sx, sy); started = true; }
      else ctx.lineTo(sx, sy);
    }
    ctx.stroke();
    ctx.restore();

    // Compact A vs B legend pill
    ctx.save();
    ctx.fillStyle = 'rgba(167, 139, 250, 0.92)';
    drawRichText(ctx, '--- Referans A', padL + 4, padT + 11, 9, '700', 'left');
    ctx.restore();
  }

  // Recorded experimental points + Zero-Formula Model Discovery Fit
  if (recordedPoints && recordedPoints.length) {
    const reg = opts.fit;
    if (reg) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(padL, padT, pw, ph);
      ctx.clip();
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 1.7;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      let started = false;
      let previousX;
      const steps = 72;
      for (let i = 0; i <= steps; i++) {
        const xv = xMin + (xSpan * i) / steps;
        if (reg.mode === 'inverse' && previousX < 0 && xv >= 0) started = false;
        previousX = xv;
        const yv = reg.predict(xv);
        if (!Number.isFinite(yv)) { started = false; continue; }
        const sx = mapX(xv);
        const sy = mapY(yv);
        if (!started) { ctx.moveTo(sx, sy); started = true; }
        else ctx.lineTo(sx, sy);
      }
      ctx.stroke();
      ctx.restore();

      const modeTags = {
        linear: 'Doğrusal',
        inverse: 'Ters Değişken',
        quadratic: 'Karesel',
        exponential: 'Üstel'
      };
      const modeTag = modeTags[reg.mode] || 'Model';
      ctx.fillStyle = '#f59e0b';
      drawFittedLabel(`${modeTag} · %${Math.round(reg.r2 * 100)} uyum`, padL + pw - 4, padT + 10, 9.2, pw - 8, 'right');
    }

    for (const pt of recordedPoints) {
      if (!Number.isFinite(pt.x) || !Number.isFinite(pt.y)) continue;
      const sx = mapX(pt.x);
      const sy = mapY(pt.y);
      if (sx >= padL && sx <= padL + pw && sy >= padT && sy <= padT + ph) {
        ctx.fillStyle = '#10b981';
        ctx.beginPath();
        ctx.arc(sx, sy, 3.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // Current live operating point with crosshair
  if (spec.point && spec.point.x >= xMin && spec.point.x <= xMax &&
      spec.point.y >= yMin && spec.point.y <= yMax) {
    const px = mapX(spec.point.x);
    const py = mapY(spec.point.y);

    ctx.save();
    ctx.strokeStyle = cCurve;
    ctx.globalAlpha = 0.4;
    ctx.setLineDash([3, 3]);
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(px, padT);
    ctx.lineTo(px, padT + ph);
    ctx.moveTo(padL, py);
    ctx.lineTo(padL + pw, py);
    ctx.stroke();

    ctx.setLineDash([]);
    ctx.globalAlpha = 0.25;
    ctx.fillStyle = cCurve;
    ctx.beginPath();
    ctx.arc(px, py, 9, 0, Math.PI * 2);
    ctx.fill();

    ctx.globalAlpha = 1;
    ctx.beginPath();
    ctx.arc(px, py, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.8;
    ctx.stroke();
    ctx.restore();
  }

  const secondary = spec.secondaryPoint;
  if (secondary && secondary.x >= xMin && secondary.x <= xMax &&
      secondary.y >= yMin && secondary.y <= yMax &&
      (Math.abs(secondary.x - spec.point?.x) > 1e-9 || Math.abs(secondary.y - spec.point?.y) > 1e-9)) {
    ctx.fillStyle = spec.secondaryColor || '#f59e0b';
    ctx.beginPath();
    ctx.arc(mapX(secondary.x), mapY(secondary.y), 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }

  ctx.restore();
}

/**
 * Live rolling time-series oscilloscope y(t) vs t
 */
export function drawTimeSeriesOscilloscope(canvas, samples, title = 'Zaman Serisi', theme = 'midnight', opts = {}) {
  if (!canvas) return;
  const pts = Array.isArray(samples) ? samples : [];
  const last = pts.at(-1);
  const tMin = Math.max(0, (last?.t ?? 0) - 8);
  const tMax = Math.max(tMin + 1, last?.t ?? 6);
  const firstVisible = pts.findIndex(point => point.t >= tMin);
  const visible = pts.slice(Math.max(0, firstVisible));
  const values = visible.map(point => point.y).filter(Number.isFinite);
  let yMin = -1;
  let yMax = 1;
  if (values.length) {
    const lo = Math.min(...values);
    const hi = Math.max(...values);
    const pad = Math.max((hi - lo) * 0.15, Math.max(Math.abs(lo), Math.abs(hi)) * 0.02) || 0.5;
    yMin = lo - pad;
    yMax = hi + pad;
  }
  drawOscilloscope(canvas, {
    title: 'Zaman serisi',
    xLabel: 'Deney süresi (s)',
    yLabel: title,
    xMin: tMin,
    xMax: tMax,
    yMin,
    yMax,
    color: '#0284c7',
    series: pts.slice(Math.max(0, firstVisible - 1)),
    point: last && Number.isFinite(last.y) ? { x: last.t, y: last.y } : null,
    status: values.length ? '' : 'Bu aralıkta ölçüm yok'
  }, theme, [], opts);
}
