/**
 * FİZİK STÜDYO — Gelişmiş Keşif & Öğretmen Stüdyosu Özellikleri
 * 1. Bilinmeyen Numune / Kara Kutu (Madde X) Görev Motoru
 * 2. Sürüklenebilir ölçüm göstergesi
 * 3. A/B Hayalet Grafik Eğrisi & Fark (Δ) Hesaplayıcı
 * 4. Tahmin Et → Dene → Açıkla (POE) Yardımcıları
 */
import { clamp, fmt } from './math.js';
import { drawRichText } from './canvas2d.js';

const MYSTERY_CURATED = {
  'FİZ.9.3.1': { controlId: 'mass', prompt: 'Sünger çökmesi ve basınçtan gizli bloğun kütlesini bul!' },
  'FİZ.9.3.5': { controlId: 'rhoObj', prompt: 'Dinamometre ve taşma kabından gizli özkütleyi bul!' },
  'FİZ.9.4.2': { controlId: 'mass', prompt: 'Sıcaklık artışından gizli numune kütlesini bul!' },
  'FİZ.10.3.3': { controlId: 'R', prompt: 'Gerilim ve akımdan gizli direnci bul!' },
  'FİZ.11.1.3': { controlId: 'muS', prompt: 'Eşik kuvvetten statik sürtünme katsayısını bul!' },
  'FİZ.11.2.13': { controlId: 'Ns', prompt: 'Gerilim oranından gizli ikincil sarım sayısını bul!' },
  'FİZ.11.3.5': { controlId: 'n2', prompt: 'Gelme ve kırılma açılarından gizli kırılma indisini bul!' },
  'FİZ.12.2.1': { controlId: 'yay', prompt: 'Kuvvet–uzanım eğiminden gizli yayı bul!' },
  'FİZ.12.4.2': { controlId: 'metal', prompt: 'Kesme geriliminden gizli katot metalini tanı!' }
};

/**
 * Create a randomized "Kara Kutu / Bilinmeyen Numune X" challenge for any simulation
 */
export function createMysteryChallenge(sim, state) {
  if (!sim || !Array.isArray(sim.controls) || sim.controls.length === 0) return null;
  const curated = MYSTERY_CURATED[sim.code];
  let ctrl = curated ? sim.controls.find((c) => c.id === curated.controlId) : null;
  if (!ctrl) {
    // Prefer a numeric control with meaningful range, else first select
    ctrl = sim.controls.find((c) => c.type !== 'select' && Number.isFinite(c.min) && Number.isFinite(c.max) && (c.max - c.min) > 0)
      || sim.controls[0];
  }
  if (!ctrl) return null;

  let secretValue;
  let secretLabel;
  if (ctrl.type === 'select' && Array.isArray(ctrl.options) && ctrl.options.length > 1) {
    const others = ctrl.options.filter((o) => String(o.value) !== String(state[ctrl.id]));
    const pick = others[Math.floor(Math.random() * others.length)] || ctrl.options[0];
    secretValue = pick.value;
    secretLabel = pick.label;
  } else {
    const step = Number(ctrl.step) || ((ctrl.max - ctrl.min) / 10);
    const totalSteps = Math.max(2, Math.round((ctrl.max - ctrl.min) / step));
    // Avoid extreme edges for clean discovery
    const lo = Math.min(totalSteps - 1, Math.max(1, Math.floor(totalSteps * 0.15)));
    const hi = Math.max(lo, Math.min(totalSteps - 1, Math.ceil(totalSteps * 0.85)));
    let stepIdx = lo + Math.floor(Math.random() * (hi - lo + 1));
    secretValue = Number((ctrl.min + stepIdx * step).toFixed(4));
    if (Math.abs(secretValue - Number(state[ctrl.id])) < step * 0.5 && stepIdx < hi) {
      secretValue = Number((ctrl.min + (stepIdx + 1) * step).toFixed(4));
    }
    secretLabel = `${fmt(secretValue, step < 1 ? 2 : 0)}${ctrl.unit ? ' ' + ctrl.unit : ''}`;
  }

  // Apply hidden target to simulation state
  state[ctrl.id] = secretValue;

  return {
    simCode: sim.code,
    controlId: ctrl.id,
    label: ctrl.label,
    unit: ctrl.unit || '',
    isSelect: ctrl.type === 'select',
    options: ctrl.options || [],
    min: ctrl.min,
    max: ctrl.max,
    step: ctrl.step,
    secretValue,
    secretLabel,
    solved: false,
    attempts: 0,
    prompt: curated?.prompt || `Ölçümleri kullanarak gizli "${ctrl.label}" değerini bul!`
  };
}

/**
 * Evaluate student's deduced guess against the hidden Kara Kutu target
 */
export function evaluateMysteryGuess(challenge, rawGuess) {
  if (!challenge) return null;
  challenge.attempts = (challenge.attempts || 0) + 1;

  if (challenge.isSelect) {
    const passed = String(rawGuess) === String(challenge.secretValue);
    if (passed) challenge.solved = true;
    return {
      passed,
      pctError: passed ? 0 : 100,
      message: passed
        ? `Tebrikler! Gizli numune (${challenge.secretLabel}) doğru.`
        : 'Tutmadı — ölçümleri inceleyip tekrar dene.'
    };
  }

  const guess = Number(String(rawGuess).replace(',', '.'));
  if (!Number.isFinite(guess)) {
    return { passed: false, pctError: 100, message: 'Geçerli bir sayı gir.' };
  }

  const span = Math.max(1e-6, (challenge.max ?? 10) - (challenge.min ?? 0));
  const absErr = Math.abs(guess - Number(challenge.secretValue));
  const relErr = Math.abs(Number(challenge.secretValue)) > 1e-6
    ? (absErr / Math.abs(Number(challenge.secretValue))) * 100
    : (absErr / span) * 100;
  const passed = relErr <= 8.5 || absErr <= span * 0.05;
  if (passed) challenge.solved = true;

  const dirHint = guess < Number(challenge.secretValue) ? 'Daha büyük bir değer dene.' : 'Daha küçük bir değer dene.';
  return {
    passed,
    pctError: relErr,
    message: passed
      ? `Doğru! Gerçek değer: ${challenge.secretLabel} (Hata: %${fmt(relErr, 1)}).`
      : `Yaklaştın (%${fmt(relErr, 1)} sapma). ${dirHint}`
  };
}

/**
 * Sample 100 points from a simulation's active plot curve for A/B Ghost Comparison
 */
export function sampleGhostCurve(plotSpec) {
  if (!plotSpec || typeof plotSpec.curveFn !== 'function') return null;
  const xMin = plotSpec.xMin ?? 0;
  const xMax = plotSpec.xMax ?? 10;
  const pts = [];
  for (let i = 0; i <= 100; i++) {
    const xv = xMin + ((xMax - xMin) * i) / 100;
    const yv = plotSpec.curveFn(xv);
    if (Number.isFinite(yv)) pts.push({ x: xv, y: yv });
  }
  return pts.length > 1 ? pts : null;
}

/**
 * Compute numeric delta badges between State A (ghostMetrics) and live State B
 */
export function computeMetricDeltas(liveMetrics, ghostMetrics) {
  if (!Array.isArray(liveMetrics) || !Array.isArray(ghostMetrics)) return null;
  return liveMetrics.map((m) => {
    const g = ghostMetrics.find(item => item.label === m.label && item.unit === m.unit);
    if (!g) return null;
    const vLive = Number(String(m.value).replace(',', '.'));
    const vGhost = Number(String(g.value).replace(',', '.'));
    if (!Number.isFinite(vLive) || !Number.isFinite(vGhost)) return null;
    const diff = vLive - vGhost;
    if (Math.abs(diff) < 1e-4) return { text: 'Δ 0', sign: 0 };
    const sign = diff > 0 ? 1 : -1;
    const absStr = Math.abs(diff) >= 100 ? fmt(Math.abs(diff), 0) : Math.abs(diff) >= 10 ? fmt(Math.abs(diff), 1) : fmt(Math.abs(diff), 2);
    return { text: `${sign > 0 ? '+' : '−'}${absStr}`, sign };
  });
}

/**
 * Draw draggable studio Virtual Sensor Probe directly on LabCanvas2D
 */
export function drawVirtualSensorProbe(lab, probeState, metric) {
  if (!lab || !probeState || !probeState.active) return;
  const ctx = lab.ctx;
  const p = lab.toScreen(probeState.wx, probeState.wy);
  const color = '#10b981';
  const reading = metric ? [metric.value, metric.unit].filter(Boolean).join(' ') : '—';

  ctx.save();
  // Outer translucent radar ring
  const glow = ctx.createRadialGradient(p.x, p.y, 4, p.x, p.y, 28);
  glow.addColorStop(0, `${color}44`);
  glow.addColorStop(1, `${color}00`);
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(p.x, p.y, 28, 0, Math.PI * 2);
  ctx.fill();

  // Precision crosshair reticle
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.arc(p.x, p.y, 14, 0, Math.PI * 2);
  ctx.moveTo(p.x - 20, p.y);
  ctx.lineTo(p.x - 7, p.y);
  ctx.moveTo(p.x + 7, p.y);
  ctx.lineTo(p.x + 20, p.y);
  ctx.moveTo(p.x, p.y - 20);
  ctx.lineTo(p.x, p.y - 7);
  ctx.moveTo(p.x, p.y + 7);
  ctx.lineTo(p.x, p.y + 20);
  ctx.stroke();

  // Center luminous tip dot
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(p.x, p.y, 2.8, 0, Math.PI * 2);
  ctx.fill();

  // Floating glass readout card attached cleanly above-right of crosshair
  const cardW = Math.min(208, Math.max(20, lab.width - 16));
  const cardH = 61;
  const cx = clamp(p.x + 18, 8, Math.max(8, lab.width - cardW - 8));
  const cy = clamp(p.y - cardH - 12, 8, Math.max(8, lab.height - cardH - 8));

  ctx.fillStyle = lab.isDark ? 'rgba(9, 13, 22, 0.92)' : 'rgba(255, 255, 255, 0.95)';
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.roundRect(cx, cy, cardW, cardH, 8);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = color;
  drawRichText(ctx, metric?.label || 'Ölçüm', cx + 9, cy + 14, 9, '700', 'left');
  ctx.fillStyle = lab.isDark ? '#f8fafc' : '#0f172a';
  drawRichText(ctx, reading, cx + 9, cy + 32, 12, '800', 'left');
  ctx.fillStyle = lab.isDark ? '#94a3b8' : '#475569';
  drawRichText(ctx, `Sahne konumu (${fmt(probeState.wx, 1)}, ${fmt(probeState.wy, 1)})`, cx + 9, cy + 49, 9.5, '600', 'left');
  ctx.restore();

  // Register tactile drag handle right on the reticle
  lab.registerHandle('studio_sensor_probe', probeState.wx, probeState.wy, (nwx, nwy) => {
    probeState.wx = nwx;
    probeState.wy = nwy;
  }, { color: color, radius: 18 });
}
