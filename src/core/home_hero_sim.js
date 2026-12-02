/**
 * Fizik Stüdyo — Anasayfa Canlı Etkileşimli Fizik Vitrini
 * Üç gerçek zamanlı 2B fizik düzenek önizlemesi:
 *  1) Eğik Atış ve Yörünge (FİZ.10.1.6-eğik)
 *  2) Cam Prizmada Işığın Renklere Ayrılması
 *  3) İki Kaynaklı Su Dalgası Girişimi
 */

const MODES = [
  {
    id: 'projectile',
    label: 'Atış Yörüngesi',
    simCode: 'FİZ.10.1.6-eğik',
    paramLabel: 'Atış açısı',
    min: 15,
    max: 75,
    step: 1,
    defaultVal: 45,
    unit: '°'
  },
  {
    id: 'prism',
    label: 'Işık Prizması',
    simCode: 'FİZ.11.3.8-tayf',
    paramLabel: 'Geliş açısı',
    min: 18,
    max: 62,
    step: 1,
    defaultVal: 38,
    unit: '°'
  },
  {
    id: 'waves',
    label: 'Dalga Girişimi',
    simCode: 'FİZ.12.3.2',
    paramLabel: 'Frekans',
    min: 1.2,
    max: 3.6,
    step: 0.1,
    defaultVal: 2.2,
    unit: ' Hz'
  }
];

export function createHomeHeroSim({
  canvas,
  tabsWrap,
  sliderEl,
  paramNameEl,
  paramValEl,
  readoutEl,
  openFullBtn,
  onOpenSimCode
} = {}) {
  if (!canvas) return null;
  const ctx = canvas.getContext('2d');
  let activeMode = MODES[0];
  let paramVal = activeMode.defaultVal;
  let rafId = null;
  let t = 0;
  let lastTs = 0;
  let running = false;

  const syncControls = () => {
    if (tabsWrap) {
      tabsWrap.querySelectorAll('[data-hero-mode]').forEach((btn) => {
        const isAct = btn.dataset.heroMode === activeMode.id;
        btn.classList.toggle('active', isAct);
        btn.setAttribute('aria-selected', String(isAct));
      });
    }
    if (paramNameEl) paramNameEl.textContent = activeMode.paramLabel;
    if (sliderEl) {
      sliderEl.min = String(activeMode.min);
      sliderEl.max = String(activeMode.max);
      sliderEl.step = String(activeMode.step);
      sliderEl.value = String(paramVal);
      const pct = ((paramVal - activeMode.min) / (activeMode.max - activeMode.min)) * 100;
      sliderEl.style.setProperty('--pct', `${pct}%`);
    }
    if (paramValEl) {
      const display = activeMode.step < 1 ? paramVal.toFixed(1).replace('.', ',') : String(Math.round(paramVal));
      paramValEl.textContent = `${display}${activeMode.unit}`;
    }
  };

  if (tabsWrap) {
    tabsWrap.querySelectorAll('[data-hero-mode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const found = MODES.find((m) => m.id === btn.dataset.heroMode);
        if (!found) return;
        activeMode = found;
        paramVal = found.defaultVal;
        t = 0;
        syncControls();
        drawFrame();
      });
    });
  }

  if (sliderEl) {
    sliderEl.addEventListener('input', () => {
      paramVal = Number(sliderEl.value);
      syncControls();
      drawFrame();
    });
  }

  if (openFullBtn) {
    openFullBtn.addEventListener('click', () => {
      onOpenSimCode?.(activeMode.simCode);
    });
  }

  function resizeCanvas() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = canvas.getBoundingClientRect();
    const w = Math.max(1, Math.round(rect.width));
    const h = Math.max(1, Math.round(rect.height));
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { w, h };
  }

  function drawGrid(w, h, isDark) {
    ctx.fillStyle = isDark ? '#102f38' : '#f4f9f8';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = isDark ? 'rgba(181,225,221,0.12)' : 'rgba(37,90,93,0.10)';
    ctx.lineWidth = 1;
    const step = 28;
    for (let x = step; x < w; x += step) {
      ctx.beginPath(); ctx.moveTo(x + 0.5, 0); ctx.lineTo(x + 0.5, h); ctx.stroke();
    }
    for (let y = step; y < h; y += step) {
      ctx.beginPath(); ctx.moveTo(0, y + 0.5); ctx.lineTo(w, y + 0.5); ctx.stroke();
    }
  }

  function drawProjectile(w, h, isDark) {
    const g = 9.81;
    const v0 = 24;
    const rad = (paramVal * Math.PI) / 180;
    const vx = v0 * Math.cos(rad);
    const vy0 = v0 * Math.sin(rad);
    const tFlight = (2 * vy0) / g;
    const range = vx * tFlight;
    const hMax = (vy0 * vy0) / (2 * g);

    const groundY = h - 38;
    const scale = Math.max(0.1, Math.min((w - 60) / 64, (groundY - 35) / 31));
    const padX = Math.max(30, (w - 64 * scale) / 2);
    const scaleX = scale;
    const scaleY = scale;

    // Ground oak bench bar
    ctx.fillStyle = isDark ? '#557981' : '#abc1c1';
    ctx.fillRect(padX - 12, groundY, w - (padX - 12) * 2, 7);
    ctx.strokeStyle = isDark ? 'rgba(237,237,237,0.18)' : 'rgba(31,27,22,0.18)';
    ctx.beginPath(); ctx.moveTo(padX - 12, groundY + 0.5); ctx.lineTo(w - padX + 12, groundY + 0.5); ctx.stroke();

    // Dashed theoretical trajectory
    ctx.strokeStyle = isDark ? 'rgba(45,212,191,0.45)' : 'rgba(15,118,110,0.45)';
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 5]);
    ctx.beginPath();
    for (let i = 0; i <= 64; i++) {
      const ti = (i / 64) * tFlight;
      const px = padX + vx * ti * scaleX;
      const py = groundY - (vy0 * ti - 0.5 * g * ti * ti) * scaleY;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.stroke();
    ctx.setLineDash([]);

    // Animated projectile
    const simT = (t * 0.9) % (tFlight + 0.55);
    const tc = Math.min(simT, tFlight);
    const bx = padX + vx * tc * scaleX;
    const by = groundY - (vy0 * tc - 0.5 * g * tc * tc) * scaleY;
    const vyNow = vy0 - g * tc;

    // Solid traveled arc
    ctx.strokeStyle = isDark ? '#2dd4bf' : '#0f766e';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    for (let i = 0; i <= 48; i++) {
      const ti = (i / 48) * tc;
      const px = padX + vx * ti * scaleX;
      const py = groundY - (vy0 * ti - 0.5 * g * ti * ti) * scaleY;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.stroke();

    // Velocity vector arrow
    const vScale = scale * 0.27;
    const ex = bx + vx * vScale;
    const ey = by - vyNow * vScale;
    ctx.strokeStyle = '#d97706';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(ex, ey); ctx.stroke();
    const ang = Math.atan2(ey - by, ex - bx);
    ctx.fillStyle = '#d97706';
    ctx.beginPath();
    ctx.moveTo(ex, ey);
    ctx.lineTo(ex - 8 * Math.cos(ang - 0.42), ey - 8 * Math.sin(ang - 0.42));
    ctx.lineTo(ex - 8 * Math.cos(ang + 0.42), ey - 8 * Math.sin(ang + 0.42));
    ctx.closePath();
    ctx.fill();

    // Launcher barrel
    ctx.save();
    ctx.translate(padX, groundY);
    ctx.rotate(-rad);
    ctx.fillStyle = isDark ? '#a1a1aa' : '#3f3b35';
    ctx.fillRect(0, -4, 24, 8);
    ctx.restore();
    ctx.fillStyle = '#b88940';
    ctx.beginPath(); ctx.arc(padX, groundY, 6, 0, Math.PI * 2); ctx.fill();

    // Brass projectile sphere
    ctx.fillStyle = '#c29548';
    ctx.beginPath(); ctx.arc(bx, by, 7, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = isDark ? '#ededed' : '#1f1b16';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Peak marker
    const peakX = padX + (range * 0.5) * scaleX;
    const peakY = groundY - hMax * scaleY;
    ctx.strokeStyle = isDark ? 'rgba(237,237,237,0.2)' : 'rgba(31,27,22,0.2)';
    ctx.setLineDash([3, 3]);
    ctx.beginPath(); ctx.moveTo(peakX, peakY); ctx.lineTo(peakX, groundY); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = isDark ? '#d6f3eb' : '#375359';
    ctx.font = '600 12px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`${hMax.toFixed(1).replace('.', ',')} m`, peakX, peakY - 12);
    ctx.textAlign = 'start';

    if (readoutEl) {
      readoutEl.innerHTML = `<span>Menzil <b>${range.toFixed(1)} m</b></span><span>Tepe <b>${hMax.toFixed(1)} m</b></span><span>Süre <b>${tFlight.toFixed(2)} s</b></span>`;
    }
  }

  function drawPrism(w, h, isDark) {
    const cx = w * 0.46;
    const cy = h * 0.56;
    const R = Math.min(w, h) * 0.29;
    const pTop = { x: cx, y: cy - R * 0.92 };
    const pLeft = { x: cx - R * 0.86, y: cy + R * 0.62 };
    const pRight = { x: cx + R * 0.86, y: cy + R * 0.62 };

    // Incident beam angle
    const incDeg = paramVal;
    const entry = {
      x: pTop.x * 0.52 + pLeft.x * 0.48,
      y: pTop.y * 0.52 + pLeft.y * 0.48
    };
    const beamRad = ((incDeg - 38) * Math.PI) / 180;
    const srcX = 28;
    const srcY = entry.y + Math.tan(beamRad) * (entry.x - srcX);

    // Lamp body
    ctx.fillStyle = isDark ? '#27272a' : '#2c2823';
    ctx.fillRect(10, srcY - 11, 24, 22);
    ctx.fillStyle = '#c29548';
    ctx.fillRect(32, srcY - 6, 6, 12);

    // White incident beam
    ctx.strokeStyle = isDark ? '#f8fafc' : '#334155';
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(38, srcY); ctx.lineTo(entry.x, entry.y); ctx.stroke();

    // Flint-glass prism triangle
    ctx.fillStyle = isDark ? 'rgba(186, 230, 253, 0.14)' : 'rgba(14, 116, 144, 0.10)';
    ctx.strokeStyle = isDark ? 'rgba(224, 242, 254, 0.55)' : 'rgba(15, 118, 110, 0.55)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(pTop.x, pTop.y);
    ctx.lineTo(pRight.x, pRight.y);
    ctx.lineTo(pLeft.x, pLeft.y);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Refracted spectrum rays
    const colors = ['#dc2626', '#ea580c', '#ca8a04', '#16a34a', '#0284c7', '#6d28d9'];
    const screenX = w - 34;
    const spreadBase = 0.09 + (incDeg - 18) * 0.0045;
    colors.forEach((col, i) => {
      const f = i / (colors.length - 1);
      const exitY = entry.y + 8 + f * 26;
      const tEdge = (exitY - pTop.y) / (pRight.y - pTop.y);
      const exitX = pTop.x + tEdge * (pRight.x - pTop.x);

      // Internal ray
      ctx.strokeStyle = col;
      ctx.globalAlpha = 0.45;
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(entry.x, entry.y); ctx.lineTo(exitX, exitY); ctx.stroke();

      // Emergent dispersed ray
      ctx.globalAlpha = 0.92;
      ctx.lineWidth = 2.6;
      const outAng = spreadBase + f * 0.24;
      const endY = exitY + Math.tan(outAng) * (screenX - exitX);
      ctx.beginPath(); ctx.moveTo(exitX, exitY); ctx.lineTo(screenX, endY); ctx.stroke();
    });
    ctx.globalAlpha = 1;

    // White observation screen
    ctx.fillStyle = isDark ? '#27272a' : '#e5dfd3';
    ctx.fillRect(screenX, 28, 8, h - 56);

    const devDeg = (32 + (incDeg - 30) * 0.45).toFixed(1);
    if (readoutEl) {
      readoutEl.innerHTML = `<span>n (Kırmızı) <b>1,51</b></span><span>n (Mor) <b>1,54</b></span><span>Sapma <b>${devDeg}°</b></span>`;
    }
  }

  function drawWaves(w, h, isDark) {
    const s1 = { x: w * 0.34, y: h * 0.50 };
    const s2 = { x: w * 0.66, y: h * 0.50 };
    const lambda = 76 / paramVal;
    const phase = (t * paramVal * 26) % lambda;
    const maxR = Math.hypot(w, h) * 0.65;

    [s1, s2].forEach((s, si) => {
      for (let r = phase; r < maxR; r += lambda) {
        const alpha = Math.max(0, 0.52 * (1 - r / maxR));
        ctx.strokeStyle = si === 0
          ? (isDark ? `rgba(45, 212, 191, ${alpha})` : `rgba(15, 118, 110, ${alpha})`)
          : (isDark ? `rgba(245, 158, 11, ${alpha})` : `rgba(194, 114, 18, ${alpha})`);
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(s.x, s.y, r, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.fillStyle = si === 0 ? (isDark ? '#2dd4bf' : '#0f766e') : '#d97706';
      ctx.beginPath(); ctx.arc(s.x, s.y, 6, 0, Math.PI * 2); ctx.fill();
    });

    if (readoutEl) {
      const lamCm = (12 / paramVal).toFixed(1).replace('.', ',');
      readoutEl.innerHTML = `<span>Frekans <b>${paramVal.toFixed(1).replace('.', ',')} Hz</b></span><span>Dalga boyu <b>${lamCm} cm</b></span><span>Faz <b>Eş fazlı</b></span>`;
    }
  }

  function drawFrame() {
    const { w, h } = resizeCanvas();
    const theme = document.documentElement.getAttribute('data-theme') || 'okul-lab';
    const isDark = !['daylight', 'nordic', 'sepia', 'projector', 'phet-light', 'okul-lab'].includes(theme);
    drawGrid(w, h, isDark);
    if (activeMode.id === 'projectile') drawProjectile(w, h, isDark);
    else if (activeMode.id === 'prism') drawPrism(w, h, isDark);
    else drawWaves(w, h, isDark);
  }

  function loop(ts) {
    if (!running) return;
    const reduced = Boolean(typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
    const dt = lastTs ? Math.min(0.05, (ts - lastTs) / 1000) : 0.016;
    lastTs = ts;
    if (!reduced) t += dt;
    drawFrame();
    if (reduced) {
      running = false;
      rafId = null;
      return;
    }
    rafId = requestAnimationFrame(loop);
  }

  syncControls();

  return {
    start() {
      if (running) return;
      running = true;
      lastTs = 0;
      rafId = requestAnimationFrame(loop);
    },
    stop() {
      running = false;
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
    }
  };
}
