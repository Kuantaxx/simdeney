/**
 * TYMM Fizik Laboratuvarı v2 — 11. Sınıf Elektrik ve Manyetizma Simülasyonları
 * FİZ.11.2.1, FİZ.11.2.2, FİZ.11.2.5, FİZ.11.2.9 (3B WebGL), FİZ.11.2.11-faz, FİZ.11.2.13
 */
import { CONST, clamp, deg2rad, rad2deg, fmt, sci, rk4Step } from '../../core/math.js';
import { PALETTE } from '../../core/canvas2d.js';
import { addFieldBench3D, addFieldRotorStand3D } from '../../core/rigs3d_g11.js';
import { addBench, addInstrumentDisplay, addJumperCable, addLabPowerSupply, pbrMat } from '../../core/rigs3d_helpers.js';

/* ============================================================================
 * PhET-Grade Laboratory Apparatus & Glowing Field Helpers (Grade 11 E&M)
 * ============================================================================ */

function drawMagnetPoleShoe(lab, wx, wy, wWorld, hWorld, pole, benchY) {
  const bottom = wy - hWorld / 2;
  const footY = benchY + 0.12;
  lab.drawBlock(wx, (bottom + footY) / 2, wWorld * 0.57, bottom - footY, { color: '#526a7a' });
  lab.drawBlock(wx, footY, wWorld * 1.12, 0.24, { color: '#334b5d' });
  const ctx = lab.ctx;
  const p = lab.toScreen(wx, wy);
  const pw = wWorld * lab.scale;
  const ph = hWorld * lab.scale;
  const x0 = p.x - pw * 0.5;
  const y0 = p.y - ph * 0.5;
  const isN = pole === 'N';

  ctx.save();
  // Soft drop shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.36)';
  ctx.beginPath();
  ctx.roundRect(x0 + 4, y0 + 5, pw, ph, 6);
  ctx.fill();

  // Brushed metallic crimson (N) or cobalt (S) enamel body
  const grad = ctx.createLinearGradient(x0, y0, x0 + pw, y0 + ph);
  if (isN) {
    grad.addColorStop(0, '#f87171');
    grad.addColorStop(0.28, '#dc2626');
    grad.addColorStop(0.65, '#b91c1c');
    grad.addColorStop(1, '#7f1d1d');
  } else {
    grad.addColorStop(0, '#60a5fa');
    grad.addColorStop(0.28, '#2563eb');
    grad.addColorStop(0.65, '#1d4ed8');
    grad.addColorStop(1, '#1e3a8a');
  }
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.roundRect(x0, y0, pw, ph, 6);
  ctx.fill();

  // Brushed metallic micro-grain horizontal sheen
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x0, y0, pw, ph, 6);
  ctx.clip();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
  ctx.lineWidth = 1;
  for (let y = y0 + 4; y < y0 + ph; y += 5) {
    ctx.beginPath();
    ctx.moveTo(x0, y);
    ctx.lineTo(x0 + pw, y);
    ctx.stroke();
  }
  // Vertical metallic specular band
  const spec = ctx.createLinearGradient(x0, 0, x0 + pw, 0);
  spec.addColorStop(0, 'rgba(255, 255, 255, 0.24)');
  spec.addColorStop(0.28, 'rgba(255, 255, 255, 0.04)');
  spec.addColorStop(0.75, 'rgba(0, 0, 0, 0.05)');
  spec.addColorStop(1, 'rgba(0, 0, 0, 0.28)');
  ctx.fillStyle = spec;
  ctx.fillRect(x0, y0, pw, ph);
  ctx.restore();

  // Subtle 3D chamfered bevel rim
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.42)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.roundRect(x0 + 0.8, y0 + 0.8, pw - 1.6, ph - 1.6, 5.5);
  ctx.stroke();

  // Etched bold pole letter with subtle shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
  ctx.font = '800 22px "Outfit", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(pole, p.x + 1, p.y + 2);
  ctx.fillStyle = '#ffffff';
  ctx.fillText(pole, p.x, p.y + 0.5);
  ctx.restore();
}

function drawGlowingElectricStreamlines(lab, charges, animT = 0, opts = {}) {
  const ctx = lab.ctx;
  const active = charges.filter((ch) => Math.abs(ch.q) > 0.05);
  if (!active.length) return;

  const evalE = (wx, wy) => {
    let ex = 0, ey = 0;
    for (const ch of active) {
      const dx = wx - ch.x;
      const dy = wy - ch.y;
      const r2 = Math.max(0.04, dx * dx + dy * dy);
      const r = Math.sqrt(r2);
      const mag = ch.q / r2;
      ex += mag * (dx / r);
      ey += mag * (dy / r);
    }
    return { ex, ey };
  };

  const boundsX = opts.boundsX || 5.6;
  const boundsY = opts.boundsY || 3.2;
  const linesPerCharge = opts.linesPerCharge || 8;
  const hasPos = active.some((c) => c.q > 0);
  const seeds = active.filter((c) => (hasPos ? c.q > 0 : c.q < 0));

  ctx.save();
  for (const seed of seeds) {
    const dirSign = seed.q > 0 ? 1 : -1;
    for (let k = 0; k < linesPerCharge; k++) {
      const a = (k / linesPerCharge) * Math.PI * 2 + 0.22;
      let wx = seed.x + Math.cos(a) * 0.32;
      let wy = seed.y + Math.sin(a) * 0.32;
      const pts = [{ x: wx, y: wy }];
      const step = 0.14;

      for (let s = 0; s < 58; s++) {
        const f1 = evalE(wx, wy);
        const m1 = Math.hypot(f1.ex, f1.ey);
        if (m1 < 1e-4) break;
        const mx = wx + dirSign * (f1.ex / m1) * step * 0.5;
        const my = wy + dirSign * (f1.ey / m1) * step * 0.5;
        const f2 = evalE(mx, my);
        const m2 = Math.hypot(f2.ex, f2.ey);
        if (m2 < 1e-4) break;

        wx += dirSign * (f2.ex / m2) * step;
        wy += dirSign * (f2.ey / m2) * step;
        pts.push({ x: wx, y: wy });

        if (Math.abs(wx) > boundsX || Math.abs(wy) > boundsY) break;
        let hitSink = false;
        for (const ch of active) {
          if (ch !== seed && Math.hypot(wx - ch.x, wy - ch.y) < 0.30) {
            hitSink = true;
            break;
          }
        }
        if (hitSink) break;
      }

      if (pts.length < 3) continue;
      const pStart = lab.toScreen(pts[0].x, pts[0].y);
      const pEnd = lab.toScreen(pts[pts.length - 1].x, pts[pts.length - 1].y);

      const lineGrad = ctx.createLinearGradient(pStart.x, pStart.y, pEnd.x, pEnd.y);
      if (seed.q > 0) {
        lineGrad.addColorStop(0, 'rgba(248, 113, 113, 0.52)');
        lineGrad.addColorStop(0.5, 'rgba(56, 189, 248, 0.36)');
        lineGrad.addColorStop(1, 'rgba(96, 165, 250, 0.52)');
      } else {
        lineGrad.addColorStop(0, 'rgba(96, 165, 250, 0.45)');
        lineGrad.addColorStop(1, 'rgba(56, 189, 248, 0.16)');
      }

      // Soft outer glow stroke
      ctx.strokeStyle = lineGrad;
      ctx.lineWidth = 3.4;
      ctx.globalAlpha = opts.alpha ?? 0.45;
      ctx.beginPath();
      pts.forEach((pt, idx) => {
        const sp = lab.toScreen(pt.x, pt.y);
        if (idx === 0) ctx.moveTo(sp.x, sp.y);
        else ctx.lineTo(sp.x, sp.y);
      });
      ctx.stroke();

      // Crisp inner field line core
      ctx.lineWidth = 1.3;
      ctx.globalAlpha = (opts.alpha ?? 0.45) * 1.45;
      ctx.stroke();

      // Moving charge-flow glow bead drifting along field direction (+ to -)
      const flowU = ((animT * 0.42 + k * 0.27) % 1 + 1) % 1;
      const idxFloat = (dirSign > 0 ? flowU : 1 - flowU) * (pts.length - 1);
      const i0 = Math.min(pts.length - 2, Math.floor(idxFloat));
      const frac = idxFloat - i0;
      const bx = pts[i0].x + (pts[i0 + 1].x - pts[i0].x) * frac;
      const by = pts[i0].y + (pts[i0 + 1].y - pts[i0].y) * frac;
      const pb = lab.toScreen(bx, by);
      ctx.globalAlpha = 0.82;
      ctx.fillStyle = '#e0f2fe';
      ctx.beginPath();
      ctx.arc(pb.x, pb.y, 2.3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawBezierChargeBeads(lab, x1, y1, x2, y2, phase, intensity, color) {
  const ctx = lab.ctx;
  const a = lab.toScreen(x1, y1);
  const b = lab.toScreen(x2, y2);
  const mx = (a.x + b.x) * 0.5;
  const evalBez = (t) => {
    const mt = 1 - t;
    return {
      x: mt * mt * mt * a.x + 3 * mt * mt * t * mx + 3 * mt * t * t * mx + t * t * t * b.x,
      y: mt * mt * mt * a.y + 3 * mt * mt * t * a.y + 3 * mt * t * t * b.y + t * t * t * b.y
    };
  };

  ctx.save();
  const count = 4;
  const shift = Math.sin(phase) * 0.12 * clamp(intensity, 0.25, 1.4);
  for (let i = 0; i < count; i++) {
    const t = clamp((i + 0.5) / count + shift, 0.06, 0.94);
    const pt = evalBez(t);
    ctx.fillStyle = color;
    ctx.globalAlpha = 0.35;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, 5.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fef9c3';
    ctx.globalAlpha = 0.92;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, 2.1, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawChargeSphere(lab, wx, wy, qVal, label) {
  const baseColor = qVal > 0 ? PALETTE.red : qVal < 0 ? PALETTE.blue : PALETTE.slate;
  lab.drawMechanicsBody(wx, wy, 0, {
    color: baseColor,
    label: qVal > 0 ? '+' : qVal < 0 ? '−' : '0',
    minPx: lab.width < 640 ? 14 : 19
  });

  if (label) {
    lab.queueLabel(label, wx, wy - 0.62, { color: baseColor });
  }
}

const SOURCE_CLEARANCE = 0.5;

function probeField(charges, wx, wy) {
  const fields = [];
  for (const charge of charges) {
    const dx = wx - charge.x;
    const dy = wy - charge.y;
    const r = Math.hypot(dx, dy);
    if (charge.q !== 0 && r < SOURCE_CLEARANCE) return null;
    const coefficient = charge.q === 0 ? 0 : CONST.k_e * charge.q * 1e-6 / r ** 3;
    fields.push({ x: coefficient * dx, y: coefficient * dy });
  }
  const [first, second] = fields;
  return { first, second, ex: first.x + second.x, ey: first.y + second.y };
}

export const GRADE11_EM = [
  /* =========================================================================
   * FİZ.11.2.1 — Coulomb Yasası ve Noktasal Yüklerin Etkileşimi
   * ========================================================================= */
  {
    code: 'FİZ.11.2.1',
    grade: 11,
    theme: 'Elektrik ve Manyetizma',
    mode: '2d',
    title: 'Coulomb Yasası ve Yükler',
    skill: 'Ters Kare Analizi',
    outcome: 'İki noktasal yük arasındaki elektrostatik kuvvetin yük büyüklükleri ve uzaklığın karesi ile ilişkisini belirler.',
    context: 'Sürüklenebilir noktasal yükler arasındaki etki-tepki (Coulomb) kuvvet çifti.',
    steps: [
      'q₁ ve q₂ yüklerini ekranda sürükleyerek aralarındaki uzaklığı (d) iki katına çıkar ve kuvvetin 1/4 oranında azaldığını doğrula.',
      'q₁ ve q₂ yüklerine zıt ve aynı işaretler vererek çekme-itme davranışını gözlemle.',
      'q₁ ≠ q₂ olsa bile F₁₂ ve F₂₁ kuvvetlerinin büyüklükçe daima eşit, yönce zıt olduğunu (Newton III. Yasası) incele.'
    ],
    misconception: 'Büyük yükün küçük yüke daha büyük kuvvet uyguladığı sanılır. Oysa Coulomb kuvveti bir etki-tepki çiftidir; iki yük birbirine daima eşit büyüklükte ve zıt yönde kuvvet uygular.',
    boundary: 'Yükler vakum/hava ortamında (k_e ≈ 8.99×10⁹ N·m²/C²) ve noktasal kabul edilir.',
    legend: [
      { color: PALETTE.red, label: 'Pozitif Yük' },
      { color: PALETTE.blue, label: 'Negatif Yük' },
      { color: PALETTE.emerald, label: 'Coulomb Kuvveti' }
    ],
    controls: [
      { id: 'q1', label: 'Yük q₁', min: -10, max: 10, step: 1, default: 4, unit: 'μC' },
      { id: 'q2', label: 'Yük q₂', min: -10, max: 10, step: 1, default: -6, unit: 'μC' },
      { id: 'd', label: 'Uzaklık', min: 0.6, max: 6.0, step: 0.2, default: 2.4, unit: 'm' }
    ],
    presets: [
      { label: 'Zıt Yükler', values: { q1: 5, q2: -5, d: 2.4 } },
      { label: 'Aynı Yükler', values: { q1: 6, q2: 6, d: 2.4 } },
      { label: 'Farklı Büyüklükler', values: { q1: 2, q2: 10, d: 2.0 } },
      { label: 'Yakın Mesafe', values: { q1: 4, q2: -4, d: 1.0 } }
    ],
    probe: {
      question: '+2 μC ve +8 μC büyüklüğündeki iki noktasal yük arasında d uzaklığı vardır. +8 μC\'luk yükün +2 μC\'luk yüke uyguladığı kuvvet F ise, +2 μC\'luk yükün +8 μC\'luk yüke uyguladığı kuvvetin büyüklüğü nedir?',
      options: ['F / 4', 'F / 2', 'F', '4F'],
      correct: 2,
      explanation: 'Etki-tepki yasası gereği iki yük birbirine eşit büyüklükte ve zıt yönde Coulomb kuvveti uygular.'
    },
    init(st) {
      st.x1 = -st.d * 0.5;
      st.x2 = st.d * 0.5;
    },
    onControlChange(st) {
      st.x1 = -st.d * 0.5;
      st.x2 = st.d * 0.5;
    },
    update(st) {
      st.x1 = -st.d * 0.5;
      st.x2 = st.d * 0.5;
    },
    render2D(lab, st) {
      lab.setView(0, 0, 10.5);
      const ctx = lab.ctx;
      const c = lab.colors;

      const x1 = -st.d * 0.5;
      const x2 = st.d * 0.5;

      // Grounded graduated laboratory optical/electrostatic rail
      const benchY = -2.35;
      lab.drawLabBench(benchY, -5.2, 5.2, { thickness: 0.34, ticks: true });

      // Insulated borosilicate-glass laboratory pedestals under q1 and q2
      [x1, x2].forEach((qx) => {
        const pTop = lab.toScreen(qx, -0.30);
        const pBot = lab.toScreen(qx, benchY);
        ctx.save();
        const rodGrad = ctx.createLinearGradient(pTop.x - 5, 0, pTop.x + 5, 0);
        rodGrad.addColorStop(0, 'rgba(148, 163, 184, 0.32)');
        rodGrad.addColorStop(0.35, 'rgba(224, 242, 254, 0.65)');
        rodGrad.addColorStop(1, 'rgba(56, 189, 248, 0.22)');
        ctx.fillStyle = rodGrad;
        ctx.fillRect(pTop.x - 4.5, pTop.y, 9, pBot.y - pTop.y);
        ctx.strokeStyle = 'rgba(186, 230, 253, 0.55)';
        ctx.lineWidth = 1;
        ctx.strokeRect(pTop.x - 4.5, pTop.y, 9, pBot.y - pTop.y);
        // Brass electrode collar at top of glass insulator rod
        const colGrad = ctx.createLinearGradient(pTop.x - 8, 0, pTop.x + 8, 0);
        colGrad.addColorStop(0, '#78350f');
        colGrad.addColorStop(0.45, '#fde047');
        colGrad.addColorStop(1, '#713f12');
        ctx.fillStyle = colGrad;
        ctx.beginPath();
        ctx.roundRect(pTop.x - 7, pTop.y - 3, 14, 7, 2);
        ctx.fill();
        // Brass sliding rail base
        ctx.fillStyle = '#475569';
        ctx.strokeStyle = '#94a3b8';
        ctx.beginPath();
        ctx.roundRect(pBot.x - 16, pBot.y - 8, 32, 8, [3, 3, 0, 0]);
        ctx.fill();
        ctx.stroke();
        // Brass lock thumbscrew on carriage
        ctx.fillStyle = '#eab308';
        ctx.beginPath();
        ctx.arc(pBot.x + 8, pBot.y - 4, 2.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      });

      // Glowing dipole/repulsive electric field streamlines with animated charge flow
      drawGlowingElectricStreamlines(
        lab,
        [
          { x: x1, y: 0, q: st.q1 },
          { x: x2, y: 0, q: st.q2 }
        ],
        st.t || 0,
        { alpha: 0.38, linesPerCharge: 8, boundsX: 5.2, boundsY: 2.6 }
      );

      // Dashed interaction axis
      const p1 = lab.toScreen(x1, 0);
      const p2 = lab.toScreen(x2, 0);
      ctx.save();
      ctx.strokeStyle = c.axis;
      ctx.lineWidth = 1.4;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.stroke();
      ctx.restore();

      // Distance bracket below
      const by = -1.25;
      const b1 = lab.toScreen(x1, by);
      const b2 = lab.toScreen(x2, by);
      ctx.save();
      ctx.strokeStyle = PALETTE.amber;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(b1.x, b1.y - 6);
      ctx.lineTo(b1.x, b1.y + 6);
      ctx.moveTo(b1.x, b1.y);
      ctx.lineTo(b2.x, b2.y);
      ctx.moveTo(b2.x, b2.y - 6);
      ctx.lineTo(b2.x, b2.y + 6);
      ctx.stroke();
      ctx.restore();
      lab.queueLabel(`d`, 0, by - 0.38, { color: PALETTE.amber });

      // Force calculation
      const q1C = st.q1 * 1e-6;
      const q2C = st.q2 * 1e-6;
      const strength = CONST.k_e * Math.abs(q1C * q2C);
      const F = strength / st.d ** 2;
      const product = st.q1 * st.q2;

      if (Math.abs(product) > 0) {
        // Repel if product > 0, attract if product < 0
        const isRepel = product > 0;
        const dir1 = isRepel ? -1 : 1;
        const dir2 = -dir1;
        let fLen = clamp(0.55 + 0.55 * Math.log10(1 + F * 120), 0.65, 2.35);
        // Keep attracting vectors from crossing through each other when d is small
        if (!isRepel) {
          fLen = Math.min(fLen, Math.max(0.32, st.d * 0.44));
        }
        lab.drawVector(x1, 0.14, dir1 * fLen, 0, { color: PALETTE.emerald, label: 'F₂₁' });
        lab.drawVector(x2, 0.14, dir2 * fLen, 0, { color: PALETTE.emerald, label: 'F₁₂' });
      }

      // Live analog electrostatic force dynamometer (mN) in upper-right corner
      const fMilliN = F * 1000;
      const gaugeMax = Math.max(100, Math.ceil(fMilliN / 50) * 50 * 1.25);
      lab.drawAnalogGauge(3.85, 1.95, 0.78, fMilliN, gaugeMax, 'Kuvvet (F)', 'mN', PALETTE.emerald, false);

      drawChargeSphere(lab, x1, 0, st.q1, 'q₁');
      drawChargeSphere(lab, x2, 0, st.q2, 'q₂');

      // Draggable handles for q1 and q2
      lab.registerHandle('q1', x1, 0, (wx) => {
        const clampedX = clamp(wx, -3.0, -0.3);
        st.d = Number(clamp(-clampedX * 2, 0.6, 6.0).toFixed(2));
        if (st.syncUI) st.syncUI();
      }, { radius: 22, color: st.q1 >= 0 ? PALETTE.red : PALETTE.blue });

      lab.registerHandle('q2', x2, 0, (wx) => {
        const clampedX = clamp(wx, 0.3, 3.0);
        st.d = Number(clamp(clampedX * 2, 0.6, 6.0).toFixed(2));
        if (st.syncUI) st.syncUI();
      }, { radius: 22, color: st.q2 >= 0 ? PALETTE.red : PALETTE.blue });
    },
    measure(st) {
      const q1C = st.q1 * 1e-6;
      const q2C = st.q2 * 1e-6;
      const strength = CONST.k_e * Math.abs(q1C * q2C);
      const F = strength / st.d ** 2;
      const prod = st.q1 * st.q2;
      const modeTxt = prod === 0 ? 'Etkileşim Yok' : prod > 0 ? 'İtme' : 'Çekme';

      return {
        metrics: [
          { label: 'Kuvvet', value: fmt(F * 1000, 2), unit: 'mN' },
          { label: 'Uzaklık', value: fmt(st.d, 2), unit: 'm' },
          { label: 'Etkileşim', value: modeTxt, unit: '' },
          { label: 'Kuvvet Oranı', value: prod === 0 ? '—' : '1.00', unit: '' }
        ],
        headers: ['q₁ (μC)', 'q₂ (μC)', 'd (m)', 'F (mN)', 'Etkileşim'],
        row: [fmt(st.q1, 0), fmt(st.q2, 0), fmt(st.d, 2), fmt(F * 1000, 2), modeTxt],
        plot: {
          title: 'Coulomb Kuvveti – Uzaklık',
          xLabel: 'd (m)',
          yLabel: 'Kuvvet (mN)',
          xMin: 0.6,
          xMax: 6.0,
          yMin: 0,
          yMax: Math.max(50, Math.ceil(strength * 1100 / (0.6 ** 2))),
          color: PALETTE.emerald,
          curveFn: (dv) => strength * 1000 / dv ** 2,
          point: { x: st.d, y: F * 1000 }
        }
      };
    }
  },

  /* =========================================================================
   * FİZ.11.2.2 — Elektrik Alan Süperpozisyonu ve 2B Alan Çizgileri
   * ========================================================================= */
  {
    code: 'FİZ.11.2.2',
    grade: 11,
    theme: 'Elektrik ve Manyetizma',
    mode: '2d',
    title: 'Bileşke Elektrik Alanı (2B)',
    skill: 'Alan Haritalama',
    outcome: 'Birden fazla noktasal yükün uzayda oluşturduğu bileşke elektrik alanı üst üste binme ilkesiyle belirler.',
    context: 'Elektrik dipolü ve eş işaretli yük çiftinin 2B alan dağılımı ve sürüklenebilir ölçüm ucu.',
    steps: [
      'Sarı ölçüm ucunu (P) alan içinde sürükleyerek her bir yükün oluşturduğu elektrik alan bileşenlerinin vektörel olarak nasıl birleştiğini gözlemle.',
      'Eşit ve aynı işaretli yüklerde (+5 μC, +5 μC) iki yükün tam orta noktasında bileşke elektrik alanın sıfırlandığını doğrula.',
      'Dipol düzeninde (+5 μC, −5 μC) alan çizgilerinin pozitif yükten çıkıp negatif yüke girdiğini incele.'
    ],
    misconception: 'İki yük arasındaki elektrik alan büyüklüklerinin skaler toplanabileceği sanılır. Oysa elektrik alan vektöreldir; aynı yönlü bileşenler toplanır, zıt yönlüler çıkarılır.',
    boundary: 'İdeal noktasal yükler kullanılır. Probun yüklü elektrotlara 0,50 m’den yakın olduğu konumlarda ölçüm yapılmaz.',
    legend: [
      { color: PALETTE.emerald, label: 'Bileşke Alan' },
      { color: PALETTE.red, label: 'q₁ Kaynaklı Alan' },
      { color: PALETTE.blue, label: 'q₂ Kaynaklı Alan' }
    ],
    controls: [
      { id: 'q1', label: 'Sol Yük', min: -8, max: 8, step: 1, default: 5, unit: 'μC' },
      { id: 'q2', label: 'Sağ Yük', min: -8, max: 8, step: 1, default: -5, unit: 'μC' },
      { id: 'px', label: 'Ölçüm Ucu x', min: -4.2, max: 4.2, step: 0.2, default: 0.0, unit: 'm' },
      { id: 'py', label: 'Ölçüm Ucu y', min: -2.4, max: 2.4, step: 0.2, default: 1.6, unit: 'm' }
    ],
    presets: [
      { label: 'Dipol (+, −)', values: { q1: 5, q2: -5, px: 0, py: 1.6 } },
      { label: 'Eş İşaret (+, +)', values: { q1: 5, q2: 5, px: 0, py: 0 } },
      { label: 'Asimetrik Yükler', values: { q1: 8, q2: -2, px: 1.4, py: 1.2 } }
    ],
    probe: {
      question: 'Aralarında d uzaklığı bulunan eşit büyüklüklü +q ve +q yüklerinin tam orta noktasında bileşke elektrik alan şiddeti nedir?',
      options: [
        'Sıfırdır.',
        'Bir yükün oluşturduğu alanın iki katı kadardır.',
        'Bir yükün tam d uzaklığında oluşturduğu alan kadardır.',
        'Yüklerden birine doğru yönelmiştir.'
      ],
      correct: 0,
      explanation: 'Her iki +q yükü orta noktada eşit büyüklükte ve zıt yönlü elektrik alan oluşturduğundan vektörel toplam sıfır olur.'
    },
    init(st) {
      st.q1x = -2.2;
      st.q2x = 2.2;
    },
    update() {},
    render2D(lab, st) {
      lab.setView(0, -0.15, 11.5, '', 7.85);
      const ctx = lab.ctx;
      const compact = lab.scale < 42;
      const fieldInk = lab.isDark ? '#72d8ed' : '#237991';
      lab.drawCircuitPanel(-5.38, 3.63, 5.38, -3.38);

      const plotTL = lab.toScreen(-5.13, 3.15);
      const plotBR = lab.toScreen(5.13, -2.76);
      ctx.save();
      ctx.beginPath();
      ctx.rect(plotTL.x, plotTL.y, plotBR.x - plotTL.x, plotBR.y - plotTL.y);
      ctx.clip();

      const x1 = -2.2, y1 = 0;
      const x2 = 2.2, y2 = 0;

      const charges = [{ x: x1, y: y1, q: st.q1 }, { x: x2, y: y2, q: st.q2 }];
      const calcEAt = (wx, wy) => probeField(charges, wx, wy);

      // Glowing electric field streamlines beneath the vector field grid
      drawGlowingElectricStreamlines(
        lab,
        charges,
        st.t || 0,
        { alpha: compact ? 0.29 : 0.34, linesPerCharge: compact ? 7 : 10, boundsX: 5.7, boundsY: 3.1 }
      );

      // Keep local arrowheads separated even when the plot gets narrower.
      ctx.save();
      const stride = compact ? 1.2 : 0.8;
      const head = clamp(lab.scale * 0.12, 3, 6);
      for (let gx = -4.8; gx <= 4.81; gx += stride) {
        for (let gy = -2.4; gy <= 2.41; gy += stride) {
          if (Math.hypot(gx - x1, gy - y1) < 0.65 || Math.hypot(gx - x2, gy - y2) < 0.65) continue;
          const f = calcEAt(gx, gy);
          const mag = Math.hypot(f.ex, f.ey);
          if (mag < 1e-2) continue;
          const ux = f.ex / mag;
          const uy = f.ey / mag;
          const alpha = clamp(0.18 + 0.58 * (1 - Math.exp(-mag / 12000)), 0.16, 0.78);
          const pA = lab.toScreen(gx - ux * 0.22, gy - uy * 0.22);
          const pB = lab.toScreen(gx + ux * 0.22, gy + uy * 0.22);
          const ang = Math.atan2(pB.y - pA.y, pB.x - pA.x);

          ctx.strokeStyle = fieldInk;
          ctx.globalAlpha = alpha;
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(pA.x, pA.y);
          ctx.lineTo(pB.x, pB.y);
          ctx.stroke();

          ctx.beginPath();
          ctx.moveTo(pB.x, pB.y);
          ctx.lineTo(pB.x - head * Math.cos(ang - 0.5), pB.y - head * Math.sin(ang - 0.5));
          ctx.moveTo(pB.x, pB.y);
          ctx.lineTo(pB.x - head * Math.cos(ang + 0.5), pB.y - head * Math.sin(ang + 0.5));
          ctx.stroke();
        }
      }
      ctx.restore();
      ctx.restore();

      // Source charges
      drawChargeSphere(lab, x1, y1, st.q1, 'q₁');
      drawChargeSphere(lab, x2, y2, st.q2, 'q₂');

      // Test probe P and exact superposition vectors
      const fP = calcEAt(st.px, st.py);
      if (fP) {
        const eNetMag = Math.hypot(fP.ex, fP.ey);
        const maxComp = Math.max(Math.hypot(fP.first.x, fP.first.y), Math.hypot(fP.second.x, fP.second.y), eNetMag, 1);
        const dispScale = 1.85 / maxComp;

        const v1x = fP.first.x * dispScale, v1y = fP.first.y * dispScale;
        const v2x = fP.second.x * dispScale, v2y = fP.second.y * dispScale;
        const vnx = fP.ex * dispScale, vny = fP.ey * dispScale;

        // Parallelogram dashed guide
        if (Math.hypot(v1x, v1y) > 0.15 && Math.hypot(v2x, v2y) > 0.15) {
          const s1 = lab.toScreen(st.px + v1x, st.py + v1y);
          const s2 = lab.toScreen(st.px + v2x, st.py + v2y);
          const sn = lab.toScreen(st.px + vnx, st.py + vny);
          ctx.save();
          ctx.strokeStyle = lab.colors.textMuted;
          ctx.lineWidth = 1.2;
          ctx.setLineDash([4, 4]);
          ctx.beginPath();
          ctx.moveTo(s1.x, s1.y);
          ctx.lineTo(sn.x, sn.y);
          ctx.lineTo(s2.x, s2.y);
          ctx.stroke();
          ctx.restore();
        }

        if (Math.hypot(v1x, v1y) > 0.12) {
          lab.drawVector(st.px, st.py, v1x, v1y, { color: PALETTE.red, label: 'E₁' });
        }
        if (Math.hypot(v2x, v2y) > 0.12) {
          lab.drawVector(st.px, st.py, v2x, v2y, { color: PALETTE.blue, label: 'E₂' });
        }
        if (Math.hypot(vnx, vny) > 0.12) {
          lab.drawVector(st.px, st.py, vnx, vny, { color: PALETTE.emerald, label: 'E_net' });
        }
      }

      // Probe marker
      const sp = lab.toScreen(st.px, st.py);
      ctx.save();
      ctx.fillStyle = PALETTE.amber;
      ctx.beginPath();
      ctx.arc(sp.x, sp.y, 7.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();
      lab.queueLabel('P', st.px, st.py - 0.57, { color: PALETTE.amber });
      const fieldReadout = fP ? `P noktasında E = ${fmt(Math.hypot(fP.ex, fP.ey) / 1000, 2)} kN/C` : 'P elektroda çok yakın';
      lab.queueLabel(fieldReadout, 0, -3.02, { color: fieldInk });

      lab.registerHandle('probe', st.px, st.py, (wx, wy) => {
        st.px = Number(clamp(wx, -4.2, 4.2).toFixed(2));
        st.py = Number(clamp(wy, -2.4, 2.4).toFixed(2));
        if (st.syncUI) st.syncUI();
      }, { radius: 18, color: PALETTE.amber });
    },
    measure(st) {
      const charges = [{ x: -2.2, y: 0, q: st.q1 }, { x: 2.2, y: 0, q: st.q2 }];
      const p = probeField(charges, st.px, st.py);
      const eKV = p ? Math.hypot(p.ex, p.ey) / 1000 : null;
      const angDeg = eKV > 1e-12 ? rad2deg(Math.atan2(p.ey, p.ex)) : null;
      const yMax = Math.max(10, (CONST.k_e * 1e-9 * (Math.abs(st.q1) + Math.abs(st.q2)))
        / Math.max(SOURCE_CLEARANCE, Math.abs(st.py)) ** 2 * 1.05);

      return {
        metrics: [
          { label: 'Bileşke Alan', value: p ? fmt(eKV, 2) : 'Ölçüm dışı', unit: p ? 'kN/C' : '' },
          { label: 'Yatay Alan', value: p ? fmt(p.ex / 1000, 2) : '—', unit: p ? 'kN/C' : '' },
          { label: 'Düşey Alan', value: p ? fmt(p.ey / 1000, 2) : '—', unit: p ? 'kN/C' : '' },
          { label: 'Alan Açısı', value: angDeg === null ? '—' : fmt(angDeg, 1), unit: angDeg === null ? '' : '°' }
        ],
        headers: ['q₁ (μC)', 'q₂ (μC)', 'x (m)', 'y (m)', 'E (kN/C)'],
        row: [fmt(st.q1, 0), fmt(st.q2, 0), fmt(st.px, 2), fmt(st.py, 2), p ? fmt(eKV, 2) : '—'],
        plot: {
          title: 'Bileşke Alan – Konum',
          xLabel: 'x (m)',
          yLabel: 'Alan (kN/C)',
          xMin: -4.2,
          xMax: 4.2,
          yMin: 0,
          yMax,
          color: PALETTE.emerald,
          curveFn: (xv) => {
            const field = probeField(charges, xv, st.py);
            return field ? Math.hypot(field.ex, field.ey) / 1000 : NaN;
          },
          point: p ? { x: st.px, y: eKV } : null
        }
      };
    }
  },

  /* =========================================================================
   * FİZ.11.2.5 — Akım Geçen Düz Telin Manyetik Alanı
   * ========================================================================= */
  {
    code: 'FİZ.11.2.5',
    grade: 11,
    theme: 'Elektrik ve Manyetizma',
    mode: '2d',
    supports3D: true,
    title: 'Düz Telin Manyetik Alanı',
    skill: 'Sağ El Kuralı',
    outcome: 'Uzun düz telden geçen akımın oluşturduğu manyetik alanın yönünü ve büyüklüğünü etkileyen değişkenleri analiz eder.',
    context: 'Sayfa düzlemine dik akım taşıyan bakır tel çevresindeki dairesel alan çizgileri ve pusula sapması.',
    steps: [
      'Pusula göstergesini tel etrafında farklı konumlara sürükleyerek iğnenin her noktada çembere teğet yöneldiğini gözlemle.',
      'Akımın işaretini (+) [sayfadan dışa ⊙] ve (−) [sayfadan içe ⊗] değiştirerek alan çizgilerinin dönme yönünü sağ el kuralıyla doğrula.',
      'Uzaklık arttıkça manyetik alan şiddetinin nasıl azaldığını grafikten incele.'
    ],
    misconception: 'Manyetik alan çizgilerinin elektrik alan gibi telden dışarı doğru ışınsal (radyal) yayıldığı sanılır. Oysa akım geçen telin manyetik alanı kapalı eşmerkezli çemberlerdir.',
    boundary: 'Tel sonsuz uzunlukta ve ince kabul edilir; yer manyetik alanı ihmal edilmiştir.',
    legend: [
      { color: PALETTE.blue, label: 'Manyetik Alan' },
      { color: PALETTE.amber, label: 'Akım Taşıyan Tel' },
      { color: PALETTE.red, label: 'Pusula N Kutbu' }
    ],
    controls: [
      { id: 'I', label: 'Akım Şiddeti', min: -20, max: 20, step: 1, default: 12, unit: 'A' },
      { id: 'r', label: 'Pusula Uzaklığı', min: 0.5, max: 3.5, step: 0.1, default: 1.8, unit: 'm' },
      { id: 'angleDeg', label: 'Pusula Açısı', min: 0, max: 360, step: 5, default: 40, unit: '°' }
    ],
    presets: [
      { label: 'Dışa Akım (+12 A)', values: { I: 12, r: 1.8, angleDeg: 40 } },
      { label: 'İçe Akım (−12 A)', values: { I: -12, r: 1.8, angleDeg: 40 } },
      { label: 'Yakın Ölçüm (0.6 m)', values: { I: 18, r: 0.6, angleDeg: 90 } }
    ],
    probe: {
      question: 'Sayfa düzleminden dışarı doğru (⊙) sabit I akımı geçen düz telin sağ tarafındaki bir noktada manyetik alan hangi yöndedir?',
      options: [
        'Sağa doğru (+x)',
        'Sola doğru (−x)',
        'Yukarı doğru (+y)',
        'Aşağı doğru (−y)'
      ],
      correct: 2,
      explanation: 'Sağ el kuralında başparmak dışa (⊙) tutulduğunda dört parmak saat yönünün tersine döner; telin sağ tarafında teğet yön yukarı (+y) olur.'
    },
    init() {},
    update() {},
    render2D(lab, st) {
      const portrait = lab.width - lab.insets.left - lab.insets.right < 560;
      lab.setView(portrait ? 0 : -0.36, portrait ? -0.35 : 0, portrait ? 9.6 : 10.95, 'm', portrait ? 10.3 : 8.5);
      const ctx = lab.ctx;
      const p0 = lab.toScreen(0, 0);
      const sign = Math.sign(st.I);
      lab.drawCircuitPanel(-3.76, 3.70, 3.76, -3.70);

      // Engraved orientation and center line remain stationary when current is reversed.
      ctx.save();
      ctx.strokeStyle = lab.isDark ? '#738c9a' : '#849fa8';
      const outer = lab.scale * 3.37;
      for (let i = 0; i < 24; i++) {
        const a = i * Math.PI / 12;
        const inner = outer - lab.scale * (i % 6 === 0 ? 0.18 : 0.085);
        ctx.lineWidth = i % 6 === 0 ? 1.5 : 0.8;
        ctx.beginPath();
        ctx.moveTo(p0.x + Math.cos(a) * inner, p0.y + Math.sin(a) * inner);
        ctx.lineTo(p0.x + Math.cos(a) * outer, p0.y + Math.sin(a) * outer);
        ctx.stroke();
      }
      ctx.restore();

      // Glowing concentric circular magnetic field lines with animated flux flow
      if (Math.abs(st.I) > 0.1) {
        const radii = [0.8, 1.5, 2.3, 3.2];
        ctx.save();
        radii.forEach((radW, idx) => {
          const rPx = radW * lab.scale;
          const alpha = clamp(0.20 + (Math.abs(st.I) / 20) * (1.2 / radW) * 0.48, 0.16, 0.82);

          // Soft outer glowing halo ring
          ctx.strokeStyle = PALETTE.cyan;
          ctx.globalAlpha = alpha * 0.34;
          ctx.lineWidth = 5.2;
          ctx.beginPath();
          ctx.arc(p0.x, p0.y, rPx, 0, Math.PI * 2);
          ctx.stroke();

          // Crisp inner field ring
          ctx.strokeStyle = lab.isDark ? '#59badc' : '#17678e';
          ctx.globalAlpha = alpha;
          ctx.lineWidth = 1.9;
          ctx.beginPath();
          ctx.arc(p0.x, p0.y, rPx, 0, Math.PI * 2);
          ctx.stroke();

          // 4 animated directional chevrons + luminous flux beads orbiting with RHR
          const orbPhase = idx * 0.43;
          for (let k = 0; k < 4; k++) {
            const a = (k * Math.PI) / 2 + orbPhase;
            const cx = p0.x + Math.cos(a) * rPx;
            const cy = p0.y - Math.sin(a) * rPx;
            const tangWorld = a + (sign > 0 ? Math.PI / 2 : -Math.PI / 2);
            const screenAng = -tangWorld;
            ctx.save();
            ctx.translate(cx, cy);
            ctx.rotate(screenAng);
            ctx.strokeStyle = lab.isDark ? '#b5eafa' : '#165b79';
            ctx.globalAlpha = Math.min(0.95, alpha + 0.18);
            ctx.lineWidth = 2.0;
            ctx.beginPath();
            ctx.moveTo(-6, -4.5);
            ctx.lineTo(4.5, 0);
            ctx.lineTo(-6, 4.5);
            ctx.stroke();
            ctx.restore();
          }
        });
        ctx.restore();
      }

      // 3D cylindrical brushed-copper wire cross-section with ceramic insulator collar
      ctx.save();
      const wireR = clamp(lab.scale * 0.32, 9, 17);
      // Ceramic insulating bushing
      ctx.fillStyle = lab.isDark ? '#334155' : '#cbd5e1';
      ctx.beginPath();
      ctx.arc(p0.x, p0.y, wireR + 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = lab.colors.metalLight;
      ctx.lineWidth = 1.4;
      ctx.stroke();

      // Brushed copper radial core
      const cuGrad = ctx.createRadialGradient(p0.x - 5, p0.y - 5, 2, p0.x, p0.y, wireR);
      cuGrad.addColorStop(0, '#fed7aa');
      cuGrad.addColorStop(0.35, '#ea580c');
      cuGrad.addColorStop(0.8, '#9a3412');
      cuGrad.addColorStop(1, '#431407');
      ctx.fillStyle = cuGrad;
      ctx.beginPath();
      ctx.arc(p0.x, p0.y, wireR, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#fde68a';
      ctx.lineWidth = 2.0;
      ctx.stroke();

      ctx.strokeStyle = '#ffffff';
      ctx.fillStyle = '#ffffff';
      ctx.lineWidth = 2.6;
      if (st.I > 0) {
        // Out of page ⊙
        ctx.beginPath();
        ctx.arc(p0.x, p0.y, 4.8, 0, Math.PI * 2);
        ctx.fill();
      } else if (st.I < 0) {
        // Into page ⊗
        ctx.beginPath();
        ctx.moveTo(p0.x - 6, p0.y - 6);
        ctx.lineTo(p0.x + 6, p0.y + 6);
        ctx.moveTo(p0.x + 6, p0.y - 6);
        ctx.lineTo(p0.x - 6, p0.y + 6);
        ctx.stroke();
      }
      ctx.restore();
      lab.queueLabel(st.I > 0 ? 'I (⊙)' : st.I < 0 ? 'I (⊗)' : 'Akım Yok', 0, -0.68, { color: PALETTE.amber });

      // Compass position
      const angRad = deg2rad(st.angleDeg);
      const cxW = st.r * Math.cos(angRad);
      const cyW = st.r * Math.sin(angRad);
      const pc = lab.toScreen(cxW, cyW);

      // Radius dashed caliper line with midpoint label
      ctx.save();
      ctx.strokeStyle = PALETTE.amber;
      ctx.globalAlpha = 0.65;
      ctx.lineWidth = 1.4;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      ctx.lineTo(pc.x, pc.y);
      ctx.stroke();
      ctx.restore();
      if (st.r >= 0.85) {
        lab.queueLabel(`r = ${fmt(st.r, 1)} m`, cxW * 0.52, cyW * 0.52 + 0.24, { color: PALETTE.amber, size: 11 });
      }

      // Magnetic field direction at compass
      const tangRad = sign === 0 ? Math.PI / 2 : angRad + (sign > 0 ? Math.PI / 2 : -Math.PI / 2);
      const B = (CONST.mu0 * Math.abs(st.I)) / (2 * Math.PI * st.r); // Tesla
      const BuT = B * 1e6;

      if (Math.abs(st.I) > 0.1) {
        const bLen = clamp(0.5 + BuT * 0.28, 0.65, 2.2);
        lab.drawVector(cxW, cyW, Math.cos(tangRad) * bLen, Math.sin(tangRad) * bLen, {
          color: PALETTE.blue,
          label: 'B'
        });
      }

      // Instrument-grade brass-bezel magnetic compass housing + degree ticks + rotating needle
      ctx.save();
      ctx.translate(pc.x, pc.y);
      const compR = clamp(lab.scale * 0.43, 12, 23);
      // Drop shadow
      ctx.fillStyle = 'rgba(0, 0, 0, 0.32)';
      ctx.beginPath();
      ctx.arc(2, 3, compR + 2, 0, Math.PI * 2);
      ctx.fill();
      // Brushed brass outer bezel
      const bezGrad = ctx.createLinearGradient(-compR, -compR, compR, compR);
      bezGrad.addColorStop(0, '#fef08a');
      bezGrad.addColorStop(0.45, '#d97706');
      bezGrad.addColorStop(1, '#78350f');
      ctx.fillStyle = bezGrad;
      ctx.beginPath();
      ctx.arc(0, 0, compR + 3, 0, Math.PI * 2);
      ctx.fill();
      // Dial face
      ctx.fillStyle = lab.isDark ? '#0f172a' : '#f8fafc';
      ctx.beginPath();
      ctx.arc(0, 0, compR - 1, 0, Math.PI * 2);
      ctx.fill();
      // Degree ticks around bezel
      for (let t = 0; t < 16; t++) {
        const ta = (t * Math.PI) / 8;
        const major = t % 4 === 0;
        ctx.strokeStyle = major
          ? (lab.isDark ? '#94a3b8' : '#475569')
          : (lab.isDark ? 'rgba(148,163,184,0.35)' : 'rgba(71,85,105,0.35)');
        ctx.lineWidth = major ? 1.5 : 1;
        ctx.beginPath();
        ctx.moveTo(Math.cos(ta) * (compR - (major ? 6 : 4)), Math.sin(ta) * (compR - (major ? 6 : 4)));
        ctx.lineTo(Math.cos(ta) * (compR - 1.5), Math.sin(ta) * (compR - 1.5));
        ctx.stroke();
      }

      ctx.rotate(-tangRad);
      // Red North half
      ctx.fillStyle = PALETTE.red;
      ctx.beginPath();
      ctx.moveTo(compR * 0.74, 0);
      ctx.lineTo(0, -compR * 0.21);
      ctx.lineTo(0, compR * 0.21);
      ctx.closePath();
      ctx.fill();
      // Silver/Slate South half
      ctx.fillStyle = lab.isDark ? '#cbd5e1' : '#475569';
      ctx.beginPath();
      ctx.moveTo(-compR * 0.74, 0);
      ctx.lineTo(0, -compR * 0.21);
      ctx.lineTo(0, compR * 0.21);
      ctx.closePath();
      ctx.fill();
      // Brass jeweled pivot cap
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.arc(0, 0, 3.0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#78350f';
      ctx.lineWidth = 1;
      ctx.stroke();

      // Subtle curved glass crystal glare
      ctx.rotate(tangRad);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.arc(0, 0, compR - 4.5, -Math.PI * 0.82, -Math.PI * 0.35);
      ctx.stroke();
      ctx.restore();

      // Drag handle for compass
      lab.registerHandle('compass', cxW, cyW, (wx, wy) => {
        const nr = clamp(Math.hypot(wx, wy), 0.5, 3.5);
        let na = rad2deg(Math.atan2(wy, wx));
        if (na < 0) na += 360;
        st.r = Number(nr.toFixed(2));
        st.angleDeg = Math.round(na);
        if (st.syncUI) st.syncUI();
      }, { radius: 22, color: PALETTE.blue });

      // Place the readout below the moving compass on narrow screens.
      if (portrait) lab.queueLabel(`Manyetik alan ${fmt(BuT, 2)} μT`, 0, -4.35, { color: PALETTE.blue });
      else lab.drawAnalogGauge(-4.71, 1.75, 0.67, BuT, Math.max(8, BuT), 'B', 'μT', PALETTE.blue, false);
    },
    measure(st) {
      const BuT = ((CONST.mu0 * Math.abs(st.I)) / (2 * Math.PI * st.r)) * 1e6;
      const dirTxt = st.I > 0 ? 'Saat Yönü Tersi (⊙)' : st.I < 0 ? 'Saat Yönü (⊗)' : 'Alan Yok';

      return {
        metrics: [
          { label: 'Manyetik Alan', value: fmt(BuT, 2), unit: 'μT' },
          { label: 'Akım', value: fmt(st.I, 0), unit: 'A' },
          { label: 'Uzaklık', value: fmt(st.r, 2), unit: 'm' },
          { label: 'Yönelim', value: dirTxt, unit: '' }
        ],
        headers: ['I (A)', 'r (m)', 'B (μT)', 'Yönelim'],
        row: [fmt(st.I, 0), fmt(st.r, 2), fmt(BuT, 2), dirTxt],
        plot: {
          title: 'Manyetik Alan – Uzaklık',
          xLabel: 'r (m)',
          yLabel: 'Alan (μT)',
          xMin: 0.4,
          xMax: 3.6,
          yMin: 0,
          yMax: Math.max(4, Math.ceil(((CONST.mu0 * Math.max(1, Math.abs(st.I))) / (2 * Math.PI * 0.5)) * 1e6 * 1.15)),
          color: PALETTE.blue,
          curveFn: (rv) => ((CONST.mu0 * Math.abs(st.I)) / (2 * Math.PI * Math.max(0.3, rv))) * 1e6,
          point: { x: st.r, y: BuT }
        }
      };
    },
    setup3D(vp) {
      const THREE = vp.THREE;
      if (!THREE) return {};
      vp.setCamera([4.7, 5.1, 6.65], [0, 0.32, 0], 1.06);
      const root = vp.simRoot;
      const tableY = -0.48;
      const chassis = pbrMat(vp, 'darkSteel');
      const brass = pbrMat(vp, 'brass');
      addBench(vp, 8.65, 8.35, tableY);
      const deck = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(3.67, 3.73, 0.18, 72)), vp.track(new THREE.MeshStandardMaterial({ color: 0x223843, roughness: 0.87 })));
      deck.position.y = 0.063;
      deck.castShadow = deck.receiveShadow = true;
      const base = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(3.06, 3.16, 0.46, 72)), pbrMat(vp, 'castIron'));
      base.position.y = -0.25;
      base.castShadow = true;
      root.add(base);
      const sleeve = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.33, 0.39, 0.16, 24)), chassis);
      sleeve.position.y = 0.21;
      const wire = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.065, 0.065, 2.22, 20)), brass);
      wire.position.y = 1.29;
      const terminal = new THREE.Mesh(vp.track(new THREE.SphereGeometry(0.13, 18, 14)), brass);
      terminal.position.y = 2.4;
      root.add(deck, sleeve, wire, terminal);
      const ticks = [];
      for (let i = 0; i < 72; i++) {
        const angle = i * Math.PI / 36;
        const inside = i % 6 === 0 ? 3.43 : 3.56;
        ticks.push(new THREE.Vector3(inside * Math.cos(angle), 0.160, inside * Math.sin(angle)),
          new THREE.Vector3(3.65 * Math.cos(angle), 0.160, 3.65 * Math.sin(angle)));
      }
      root.add(new THREE.LineSegments(vp.track(new THREE.BufferGeometry().setFromPoints(ticks)),
        vp.track(new THREE.LineBasicMaterial({ color: 0x8cbbca }))));
      const iArrow = vp.makeArrow3D(0xffb44f, 0.042);
      const rings = [0.87, 1.67, 2.47, 3.27].map(radius => {
        const ring = new THREE.Mesh(vp.track(new THREE.TorusGeometry(radius, 0.016, 9, 72)),
          vp.track(new THREE.MeshBasicMaterial({ color: 0x4999ed, transparent: true, opacity: 0.64 })));
        ring.rotation.x = Math.PI / 2;
        ring.position.y = 0.18;
        root.add(ring);
        return ring;
      });
      const casing = new THREE.Group();
      const dial = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.255, 0.27, 0.085, 32)), brass);
      const face = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.221, 0.221, 0.013, 32)), pbrMat(vp, 'ceramic'));
      face.position.y = 0.049;
      casing.add(dial, face);
      const needle = new THREE.Group();
      const tipGeo = vp.track(new THREE.ConeGeometry(0.046, 0.165, 12));
      for (const sign of [-1, 1]) {
        const tip = new THREE.Mesh(tipGeo, pbrMat(vp, 'steel', sign > 0 ? 0xd13b50 : 0x23589e));
        tip.rotation.z = -sign * Math.PI / 2;
        tip.position.set(sign * 0.077, 0.066, 0);
        needle.add(tip);
      }
      casing.add(needle);
      root.add(casing);
      const bArrow = vp.makeArrow3D(0x68b9fc, 0.036);
      const readout = addInstrumentDisplay(vp, root, [0.10, 0.44, -3.34], 2.23, 0.69);
      return { iArrow, bArrow, casing, needle, rings, readout };
    },
    update3D(vp, ctx, st) {
      if (!ctx?.casing) return;
      const dir = Math.sign(st.I);
      ctx.rings.forEach(ring => {
        ring.visible = Boolean(dir);
        ring.material.opacity = 0.28 + Math.abs(st.I) * 0.028;
      });
      ctx.iArrow.set([0, dir > 0 ? 0.48 : 2.26, 0.17], [0, 1.78 * dir, 0]);
      const rad = deg2rad(st.angleDeg ?? 40);
      const px = st.r * Math.cos(rad);
      const pz = -st.r * Math.sin(rad);
      const tx = -Math.sin(rad) * dir;
      const tz = -Math.cos(rad) * dir;
      ctx.casing.position.set(px, 0.20, pz);
      ctx.needle.rotation.y = Math.atan2(-tz, tx);
      ctx.needle.visible = dir !== 0;
      ctx.bArrow.set([px, 0.31, pz], [tx * 0.86, 0, tz * 0.86]);
      const field = fmt(CONST.mu0 * Math.abs(st.I) / (2 * Math.PI * st.r) * 1e6, 2);
      ctx.readout.paint(field + '|' + st.I, g => {
        g.textAlign = 'left';
        g.font = '700 40px system-ui';
        g.fillStyle = '#eaf6ff';
        g.fillText('Manyetik alan', 24, 59);
        g.font = '650 48px system-ui';
        g.fillStyle = '#89d5ff';
        g.fillText(field + ' μT', 24, 124);
        g.textAlign = 'right';
        g.fillText(st.I + ' A', 488, 124);
      });
    },
    render3D(vp, st) {
      if (!vp._ctx) vp._ctx = this.setup3D(vp, st);
      this.update3D(vp, vp._ctx, st);
    }
  },

  /* =========================================================================
   * FİZ.11.2.9 — Akım Geçen Çerçevenin Manyetik Alanda Dönmesi (3B DC Motor Torku)
   * ========================================================================= */
  {
    code: 'FİZ.11.2.9',
    grade: 11,
    theme: 'Elektrik ve Manyetizma',
    mode: '3d',
    supports3D: true,
    title: 'Manyetik Alanda Motor Torku',
    skill: 'Bilimsel Model Oluşturma',
    outcome: 'Düzgün manyetik alan içinde üzerinden akım geçen iletken çerçevenin kenarlarına etki eden zıt yönlü manyetik kuvvet çiftinin dönme etkisini ve komütatörün sürekli dönüşteki rolünü analiz eder.',
    context: 'Elektrik motorlarında sabit mıknatıs kutupları arasına yerleştirilen akım taşıyan dikdörtgen çerçeve, karşılıklı kenarlara etki eden kuvvet çiftiyle döner ve yarım halka komütatör sayesinde aynı yönde dönmeyi sürdürür.',
    steps: [
      'Komütatörlü modda 3B sahneyi döndürerek çerçevenin iki yan kenarına etki eden zıt yönlü manyetik kuvvet çiftini ve sürekli dönme hareketini gözlemleyin.',
      'Komütatörsüz (Salınım) moduna geçin; akım yönü ters çevrilmediğinde çerçevenin neden tam tur atamayıp denge konumu çevresinde salındığını inceleyin.',
      'Akımı, manyetik alanı ve sarım sayısını değiştirerek ölçülen en büyük tork ile dönme hızının nasıl değiştiğini tabloya kaydedin.'
    ],
    misconception: 'Akım geçen bir çerçevenin komütatör olmadan da manyetik alanda sürekli aynı yönde dönebileceği sanılır; oysa her yarım turda akım yönü ters çevrilmezse kuvvet çifti çerçeveyi geri döndürür.',
    boundary: 'Düzgün manyetik alan ve sabit çerçeve alanı (0,02 m²) varsayılmıştır; fırça sürtünmesi yerine doğrusal sönüm modellenmiştir.',
    legend: [
      { color: PALETTE.blue, label: 'Manyetik Alan' },
      { color: PALETTE.red, label: 'Kuvvet Çifti' },
      { color: PALETTE.amber, label: 'Akım ve Komütatör' }
    ],
    controls: [
      { id: 'I', label: 'Çerçeve Akımı', min: 0.5, max: 10.0, step: 0.5, default: 4.0, unit: 'A' },
      { id: 'B', label: 'Manyetik Alan', min: 0.2, max: 1.6, step: 0.1, default: 0.8, unit: 'T' },
      { id: 'N', label: 'Sarım Sayısı', min: 10, max: 200, step: 10, default: 60, unit: 'sarım' },
      {
        id: 'komutator',
        type: 'select',
        label: 'Komütatör',
        default: 'acik',
        options: [
          { value: 'acik', label: 'Komütatörlü' },
          { value: 'kapali', label: 'Komütatörsüz' }
        ]
      }
    ],
    presets: [
      { label: 'Temel Motor', values: { I: 4.0, B: 0.8, N: 60, komutator: 'acik' } },
      { label: 'Yüksek Tork', values: { I: 8.5, B: 1.4, N: 160, komutator: 'acik' } },
      { label: 'Komütatörsüz Salınım', values: { I: 4.0, B: 0.8, N: 60, komutator: 'kapali' } }
    ],
    probe: {
      question: 'Düzgün manyetik alan içindeki akım geçen çerçevede komütatör devre dışı bırakılırsa çerçevenin hareketi nasıl değişir?',
      options: [
        'Sürekli daha hızlı döner.',
        'Düzlemi manyetik alana dik konum çevresinde salınım yaparak yavaşlar ve durur.',
        'Manyetik alana paralel konumda sabitlenir.',
        'Hiçbir kuvvet etki etmez.'
      ],
      correct: 1,
      explanation: 'Komütatör olmadığında çerçeve alana dik konumu geçtikten sonra aynı sabit akım zıt yönde tork oluşturur; bu nedenle çerçeve dik konum çevresinde salınır.'
    },
    init(st) {
      st.theta = 0.25;
      st.omega = 1.4;
      st._acc = 0;
    },
    onControlChange(st, id) {
      st._acc = 0;
      if (id === 'komutator') {
        st.theta = 0.25;
        st.omega = 1.2;
      }
    },
    update(st, dt) {
      const A = 0.02;
      const tauMax = st.N * st.B * st.I * A;
      const hasComm = st.komutator !== 'kapali';
      const cosT = Math.cos(st.theta);
      const tau = hasComm ? tauMax * Math.abs(cosT) : tauMax * cosT;
      const J = 0.45;
      const damp = hasComm ? 0.65 : 0.95;
      const clampedDt = Math.min(dt, 0.04);
      const fixedH = 1 / 480;
      st._acc = (st._acc || 0) + clampedDt;
      while (st._acc >= fixedH - 1e-12) {
        const [dTheta, dOmega] = rk4Step([st.theta, st.omega], st.t || 0, fixedH, ([th, om]) => {
          const cNow = Math.cos(th);
          const tNow = hasComm ? tauMax * Math.abs(cNow) : tauMax * cNow;
          return [om, (tNow - damp * om) / J];
        });
        st.omega = clamp(dOmega, -10.0, 10.0);
        st.theta = ((dTheta % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
        st._acc -= fixedH;
      }
    },
    render2D(lab, st) {
      lab.setView(0, -0.35, 12.4);
      const ctx = lab.ctx;
      const A = 0.02;
      const tauMax = st.N * st.B * st.I * A;
      const hasComm = st.komutator !== 'kapali';
      const cosT = Math.cos(st.theta);
      const sinT = Math.sin(st.theta);
      const tau = hasComm ? tauMax * Math.abs(cosT) : tauMax * cosT;
      const cy = 0.35;
      const animT = st.t || 0;

      // Grounded laboratory workbench
      const benchY = -3.35;
      lab.drawLabBench(benchY, -6.0, 6.0, { thickness: 0.36, material: 'steel' });

      // Brushed metallic Alnico stator pole shoes (N on left, S on right -> uniform B along +x)
      drawMagnetPoleShoe(lab, -4.3, cy, 1.35, 3.6, 'N', benchY);
      drawMagnetPoleShoe(lab, 4.3, cy, 1.35, 3.6, 'S', benchY);

      // Glowing magnetic field lines with animated flux chevrons from N -> S
      ctx.save();
      for (let y = cy - 1.4; y <= cy + 1.41; y += 0.7) {
        const sp1 = lab.toScreen(-3.55, y);
        const sp2 = lab.toScreen(3.55, y);
        const fGrad = ctx.createLinearGradient(sp1.x, sp1.y, sp2.x, sp2.y);
        fGrad.addColorStop(0, 'rgba(248, 113, 113, 0.50)');
        fGrad.addColorStop(0.5, 'rgba(56, 189, 248, 0.55)');
        fGrad.addColorStop(1, 'rgba(59, 130, 246, 0.60)');

        ctx.strokeStyle = fGrad;
        ctx.lineWidth = 4.2;
        ctx.globalAlpha = 0.22 + clamp(st.B * 0.14, 0, 0.25);
        ctx.beginPath();
        ctx.moveTo(sp1.x, sp1.y);
        ctx.lineTo(sp2.x, sp2.y);
        ctx.stroke();

        ctx.lineWidth = 1.6;
        ctx.globalAlpha = 0.68;
        ctx.stroke();

        const u = ((animT * 0.42 + (y + 2) * 0.17) % 1 + 1) % 1;
        const mx = sp1.x + (sp2.x - sp1.x) * u;
        ctx.strokeStyle = '#93c5fd';
        ctx.globalAlpha = 0.85;
        ctx.beginPath();
        ctx.moveTo(mx - 5, sp1.y - 3.5);
        ctx.lineTo(mx + 4, sp1.y);
        ctx.lineTo(mx - 5, sp1.y + 3.5);
        ctx.stroke();
      }
      ctx.restore();

      const rLoop = 1.85;
      const xA = -rLoop * cosT;
      const yA = cy + rLoop * sinT;
      const xB = rLoop * cosT;
      const yB = cy - rLoop * sinT;

      const pA = lab.toScreen(xA, yA);
      const pB = lab.toScreen(xB, yB);
      const pO = lab.toScreen(0, cy);

      // Dashed circular rotor sweep guide & rotation direction arc
      ctx.save();
      ctx.strokeStyle = lab.isDark ? 'rgba(148, 163, 184, 0.22)' : 'rgba(71, 85, 105, 0.22)';
      ctx.lineWidth = 1.4;
      ctx.setLineDash([5, 5]);
      ctx.beginPath();
      ctx.arc(pO.x, pO.y, rLoop * lab.scale, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      // 3D-shaded copper armature cross-bar connecting active conductor arms A & B
      const barAng = Math.atan2(pB.y - pA.y, pB.x - pA.x);
      const barLen = Math.hypot(pB.x - pA.x, pB.y - pA.y);
      ctx.save();
      ctx.translate(pA.x, pA.y);
      ctx.rotate(barAng);
      ctx.fillStyle = 'rgba(0, 0, 0, 0.30)';
      ctx.beginPath();
      ctx.roundRect(0, -3.5, barLen, 10, 4);
      ctx.fill();
      const armGrad = ctx.createLinearGradient(0, -5, 0, 5);
      armGrad.addColorStop(0, '#475569');
      armGrad.addColorStop(0.42, '#e2e8f0');
      armGrad.addColorStop(1, '#1e293b');
      ctx.fillStyle = armGrad;
      ctx.beginPath();
      ctx.roundRect(0, -4.5, barLen, 9, 4);
      ctx.fill();
      ctx.restore();

      // Stationary carbon commutator brush blocks + brass springs on left & right of hub
      const commR = 17;
      [-1, 1].forEach((side) => {
        const bx = pO.x + side * (commR + 5);
        // Carbon brush block
        ctx.fillStyle = '#1e293b';
        ctx.strokeStyle = '#94a3b8';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.roundRect(side < 0 ? bx - 10 : bx, pO.y - 6, 10, 12, 2);
        ctx.fill();
        ctx.stroke();
        // Polarity terminal dot (+ on left, - on right)
        ctx.fillStyle = side < 0 ? PALETTE.red : PALETTE.blue;
        ctx.beginPath();
        ctx.arc(bx + side * 14, pO.y, 4.5, 0, Math.PI * 2);
        ctx.fill();
      });

      // Split-ring commutator (or continuous slip ring when disabled)
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 5;
      ctx.lineCap = 'butt';
      if (hasComm) {
        ctx.beginPath();
        ctx.arc(pO.x, pO.y, commR, st.theta + Math.PI * 0.5 + 0.18, st.theta + Math.PI * 1.5 - 0.18);
        ctx.stroke();
        ctx.strokeStyle = '#fcd34d';
        ctx.beginPath();
        ctx.arc(pO.x, pO.y, commR, st.theta + Math.PI * 1.5 + 0.18, st.theta + Math.PI * 2.5 - 0.18);
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.arc(pO.x, pO.y, commR, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Steel rotor axle hub
      const hubGrad = ctx.createRadialGradient(pO.x - 2, pO.y - 2, 1, pO.x, pO.y, 8);
      hubGrad.addColorStop(0, '#f8fafc');
      hubGrad.addColorStop(0.6, '#94a3b8');
      hubGrad.addColorStop(1, '#334155');
      ctx.fillStyle = hubGrad;
      ctx.beginPath();
      ctx.arc(pO.x, pO.y, 7.5, 0, Math.PI * 2);
      ctx.fill();

      // 3D brushed copper active conductor cross-sections (⊙ out of page, ⊗ into page)
      const leftSideIsA = xA <= 0;
      const aCross = hasComm ? !leftSideIsA : false;
      const bCross = hasComm ? leftSideIsA : true;

      const drawWire = (pt, isCross) => {
        const wGrad = ctx.createRadialGradient(pt.x - 4, pt.y - 4, 2, pt.x, pt.y, 14);
        wGrad.addColorStop(0, '#fed7aa');
        wGrad.addColorStop(0.45, '#ea580c');
        wGrad.addColorStop(1, '#7c2d12');
        ctx.fillStyle = wGrad;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 13.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#fde68a';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2.4;
        if (isCross) {
          ctx.beginPath();
          ctx.moveTo(pt.x - 5, pt.y - 5);
          ctx.lineTo(pt.x + 5, pt.y + 5);
          ctx.moveTo(pt.x + 5, pt.y - 5);
          ctx.lineTo(pt.x - 5, pt.y + 5);
          ctx.stroke();
        } else {
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, 4.0, 0, Math.PI * 2);
          ctx.fill();
        }
      };
      drawWire(pA, aCross);
      drawWire(pB, bCross);
      ctx.restore();

      // Twin analog gauges on the bench
      lab.drawAnalogGauge(-4.3, -2.4, 0.74, st.I, 10, 'Akım', 'A', PALETTE.amber, false);
      lab.drawAnalogGauge(4.3, -2.4, 0.74, tau, Math.max(0.5, tauMax), 'Tork', 'N·m', PALETTE.indigo, !hasComm);

      // Lorentz force couple vectors F₁ & F₂
      const fLen = clamp(tauMax * 0.45, 0.65, 1.8);
      const dirA = hasComm ? (leftSideIsA ? 1 : -1) : 1;
      lab.drawVector(xA, yA, 0, dirA * fLen, { color: PALETTE.red, label: 'F₁' });
      lab.drawVector(xB, yB, 0, -dirA * fLen, { color: PALETTE.red, label: 'F₂' });
      lab.queueLabel('Manyetik Alan (B)', 0, 2.7, { color: PALETTE.cyan });
      lab.queueLabel(hasComm ? 'Komütatör Aktif: Sürekli Dönüş' : 'Komütatörsüz: Salınım', 0, -2.55, {
        color: hasComm ? PALETTE.emerald : PALETTE.amber
      });
    },
    setup3D(vp) {
      const THREE = vp.THREE;
      if (!THREE) return {};
      vp.setCamera([4.6, 3.4, 6.2], [0, 0.6, 0]);
      vp.makeStudioBench(7.6, 3.4, -0.4);

      const rotorY = 1.12;
      const ironMat = vp.pbr ? vp.pbr('castIron') : vp.track(new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.55 }));
      const brassMat = vp.pbr ? vp.pbr('brass') : ironMat;

      // Bearing journal stanchions supporting armature axle + carbon commutator brushes
      [-1.55, 1.55].forEach((bz) => {
        const stanch = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.24, 1.52, 0.16)), ironMat);
        stanch.position.set(0, 0.36, bz);
        stanch.castShadow = true;
        vp.simRoot.add(stanch);
      });
      [-0.22, 0.22].forEach((bx) => {
        const brush = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.10, 0.12, 0.24)), brassMat);
        brush.position.set(bx, rotorY, 1.38);
        vp.simRoot.add(brush);
      });

      const nPole = new THREE.Mesh(
        vp.track(new THREE.BoxGeometry(0.95, 2.2, 2.2)),
        vp.track(new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.30, metalness: 0.25 }))
      );
      nPole.position.set(-2.7, 0.7, 0);
      nPole.castShadow = true;
      const sPole = new THREE.Mesh(
        vp.track(new THREE.BoxGeometry(0.95, 2.2, 2.2)),
        vp.track(new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.30, metalness: 0.25 }))
      );
      sPole.position.set(2.7, 0.7, 0);
      sPole.castShadow = true;
      vp.simRoot.add(nPole, sPole);
      vp.addSceneLabel('N', [-2.7, 2.05, 0], '#fca5a5');
      vp.addSceneLabel('S', [2.7, 2.05, 0], '#93c5fd');

      for (const yOff of [-0.1, 0.7, 1.5]) {
        for (const zOff of [-0.55, 0.55]) {
          const bArr = vp.makeArrow3D(0x3b82f6, 0.022);
          bArr.set([-2.0, yOff, zOff], [4.0, 0, 0]);
        }
      }

      // Rotating armature copper coil group
      const rotorGroup = new THREE.Group();
      rotorGroup.position.set(0, rotorY, 0);

      const axle = new THREE.Mesh(
        vp.track(new THREE.CylinderGeometry(0.05, 0.05, 3.2, 16)),
        vp.track(new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.75, roughness: 0.25 }))
      );
      axle.rotation.x = Math.PI / 2;
      rotorGroup.add(axle);

      const loops = [];
      const cuMat = vp.track(new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.65, roughness: 0.25 }));
      const loopW = 2.4;
      const loopD = 1.8;
      for (let i = 0; i < 6; i++) {
        const off = (i - 2.5) * 0.045;
        const pts = [
          new THREE.Vector3(-loopW * 0.5 - off, 0, -loopD * 0.5),
          new THREE.Vector3(-loopW * 0.5 - off, 0, loopD * 0.5),
          new THREE.Vector3(loopW * 0.5 + off, 0, loopD * 0.5),
          new THREE.Vector3(loopW * 0.5 + off, 0, -loopD * 0.5),
          new THREE.Vector3(-loopW * 0.5 - off, 0, -loopD * 0.5)
        ];
        const curve = new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.05);
        const meshLoop = new THREE.Mesh(vp.track(new THREE.TubeGeometry(curve, 36, 0.035, 8, false)), cuMat);
        rotorGroup.add(meshLoop);
        loops.push(meshLoop);
      }

      // Split-ring commutator halves at front of axle
      const commMat1 = vp.track(new THREE.MeshStandardMaterial({ color: 0xd97706, metalness: 0.7, roughness: 0.25 }));
      const commMat2 = vp.track(new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.7, roughness: 0.25 }));
      const comm1 = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.18, 0.18, 0.26, 20, 1, false, 0.12, Math.PI - 0.24)), commMat1);
      const comm2 = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.18, 0.18, 0.26, 20, 1, false, Math.PI + 0.12, Math.PI - 0.24)), commMat2);
      comm1.rotation.x = Math.PI / 2;
      comm2.rotation.x = Math.PI / 2;
      comm1.position.z = 1.25;
      comm2.position.z = 1.25;
      rotorGroup.add(comm1, comm2);

      vp.simRoot.add(rotorGroup);

      // Live Lorentz force couple arrows on the two active arms
      const arrowF1 = vp.makeArrow3D(0xef4444, 0.036);
      const arrowF2 = vp.makeArrow3D(0xef4444, 0.036);
      const arrowI1 = vp.makeArrow3D(0xf59e0b, 0.028);
      const arrowI2 = vp.makeArrow3D(0xf59e0b, 0.028);

      return { rotorGroup, loops, arrowF1, arrowF2, arrowI1, arrowI2 };
    },
    update3D(vp, ctx, st) {
      if (!ctx || !ctx.rotorGroup) return;
      const theta = st.theta || 0;
      const hasComm = st.komutator !== 'kapali';
      ctx.rotorGroup.rotation.z = -theta;

      const visLoops = clamp(Math.ceil((st.N / 200) * 6), 1, 6);
      ctx.loops.forEach((lp, idx) => { lp.visible = idx < visLoops; });

      const rArm = 1.2;
      const cosT = Math.cos(theta);
      const sinT = Math.sin(theta);
      const ax = -rArm * cosT;
      const ay = ctx.rotorGroup.position.y + rArm * sinT;
      const bx = rArm * cosT;
      const by = ctx.rotorGroup.position.y - rArm * sinT;

      const fLen = clamp(0.45 + (st.B * st.I * st.N) / 350, 0.5, 1.6);
      const leftIsA = ax <= 0;
      const signA = hasComm ? (leftIsA ? 1 : -1) : 1;

      ctx.arrowF1.set([ax, ay, 0], [0, signA * fLen, 0]);
      ctx.arrowF2.set([bx, by, 0], [0, -signA * fLen, 0]);
      ctx.arrowI1.set([ax, ay, -signA * 0.45], [0, 0, signA * 0.9]);
      ctx.arrowI2.set([bx, by, signA * 0.45], [0, 0, -signA * 0.9]);
    },
    measure(st) {
      const A = 0.02;
      const tauMax = st.N * st.B * st.I * A;
      const hasComm = st.komutator !== 'kapali';
      const cosT = Math.cos(st.theta);
      const tau = hasComm ? tauMax * Math.abs(cosT) : tauMax * cosT;
      const deg = ((rad2deg(st.theta) % 360) + 360) % 360;
      const rpm = (st.omega * 60) / (2 * Math.PI);
      const fArm = st.N * st.B * st.I * 0.14;

      return {
        metrics: [
          { label: 'Anlık Tork', value: fmt(tau, 3), unit: 'N·m' },
          { label: 'En Büyük Tork', value: fmt(tauMax, 3), unit: 'N·m' },
          { label: 'Kenar Kuvveti', value: fmt(fArm, 2), unit: 'N' },
          { label: 'Dönme Hızı', value: fmt(rpm, 1), unit: 'dev/dk' },
          { label: 'Çerçeve Açısı', value: fmt(deg, 0), unit: '°' }
        ],
        headers: ['Akım (A)', 'Alan (T)', 'Sarım', 'Açı (°)', 'Tork (N·m)', 'Hız (dev/dk)'],
        row: [fmt(st.I, 1), fmt(st.B, 1), fmt(st.N, 0), fmt(deg, 0), fmt(tau, 3), fmt(rpm, 1)],
        plot: {
          title: 'Tork – Dönme Açısı',
          xLabel: 'Açı (°)',
          yLabel: 'Tork (N·m)',
          xMin: 0,
          xMax: 360,
          yMin: hasComm ? 0 : -Math.max(0.5, tauMax * 1.18),
          yMax: Math.max(0.5, tauMax * 1.18),
          color: PALETTE.indigo,
          curveFn: (d) => hasComm ? tauMax * Math.abs(Math.cos(deg2rad(d))) : tauMax * Math.cos(deg2rad(d)),
          point: { x: deg, y: tau }
        }
      };
    },
    render3D(vp, st) {
      if (!vp._ctx) vp._ctx = this.setup3D(vp, st);
      this.update3D(vp, vp._ctx, st);
    }
  },

  /* =========================================================================
   * FİZ.11.2.11-faz — Manyetik Akı ve Faraday-Lenz İndüksiyon Yasası
   * ========================================================================= */
  {
    code: 'FİZ.11.2.11-faz',
    outcomeCode: 'FİZ.11.2.11',
    grade: 11,
    theme: 'Elektrik ve Manyetizma',
    mode: '2d',
    supports3D: true,
    title: 'Manyetik Akı ve İndüksiyon',
    skill: 'Osiloskop Analizi',
    outcome: 'Düzgün manyetik alanda dönen bobinde manyetik akı değişimi ile indüksiyon EMK\'sı arasındaki faz ilişkisini açıklar.',
    context: 'Alternatif akım üretecinde dönen bobin çerçevesi ve canlı EMK dalga biçimi.',
    steps: [
      'Bobinin normali (n) manyetik alana (B) paralel olduğunda manyetik akının en büyük, indüksiyon EMK\'sının ise sıfır olduğunu gözlemle.',
      'Bobin alana paralel konuma geldiğinde akının sıfırlandığını fakat akı değişim hızı en büyük olduğu için EMK\'nın en yüksek değere ulaştığını incele.',
      'Açısal hızı veya sarım sayısını iki katına çıkararak tepe EMK değerinin doğru orantılı arttığını doğrula.'
    ],
    misconception: 'Manyetik akı en büyük olduğunda indüksiyon EMK\'sının da en büyük olacağı sanılır. Oysa Faraday Yasası gereği EMK akının kendisine değil, zamana göre değişim hızına bağlıdır.',
    boundary: 'Bobinin öz indüksiyonu ve iç direnci ihmal edilir; manyetik alan homojendir.',
    legend: [
      { color: PALETTE.blue, label: 'Manyetik Alan' },
      { color: PALETTE.emerald, label: 'Yüzey Normali' },
      { color: PALETTE.red, label: 'İndüksiyon EMK' }
    ],
    controls: [
      { id: 'B', label: 'Manyetik Alan', min: 0.1, max: 2.0, step: 0.1, default: 0.8, unit: 'T' },
      { id: 'N', label: 'Sarım Sayısı', min: 10, max: 200, step: 10, default: 80, unit: '' },
      { id: 'A', label: 'Bobin Alanı', min: 0.02, max: 0.20, step: 0.02, default: 0.10, unit: 'm²' },
      { id: 'omega', label: 'Açısal Hız', min: 0.5, max: 5.0, step: 0.25, default: 2.0, unit: 'rad/s' }
    ],
    presets: [
      { label: 'Temel Üreteç', values: { B: 0.8, N: 80, A: 0.10, omega: 2.0 } },
      { label: 'Yüksek Frekans', values: { B: 0.8, N: 80, A: 0.10, omega: 4.5 } },
      { label: 'Yüksek Sarım', values: { B: 1.4, N: 180, A: 0.14, omega: 2.5 } }
    ],
    probe: {
      question: 'Düzgün B manyetik alanı içinde sabit ω açısal hızıyla dönen bobinde indüksiyon EMK\'sının büyüklüğü hangi anda MAKSİMUM olur?',
      options: [
        'Bobin düzlemi B alanına dik iken (Φ maksimum)',
        'Bobin düzlemi B alanına paralel iken (Φ = 0)',
        'Bobin durgun iken',
        'Her açıda sabittir.'
      ],
      correct: 1,
      explanation: 'Bobin düzlemi manyetik alana paralel konumdan geçerken manyetik akı sıfır olur ancak akı değişim hızı en büyük değere ulaştığı için indüksiyon EMK\'sı maksimumdur.'
    },
    init(st) {
      st.theta = 0;
    },
    update(st, dt) {
      st.theta = (st.theta + st.omega * dt) % (Math.PI * 2);
    },
    render2D(lab, st) {
      lab.setView(0.4, 0, 12.5);
      const ctx = lab.ctx;

      // Grounded laboratory workbench under generator & galvanometer
      const benchY = -2.65;
      lab.drawLabBench(benchY, -5.8, 6.2, { thickness: 0.38, material: 'steel' });

      // Brushed metallic Alnico magnet pole shoes (crimson N on left, cobalt S on right) with 3D bevels
      drawMagnetPoleShoe(lab, -4.6, 0, 1.15, 3.6, 'N', benchY);
      drawMagnetPoleShoe(lab, 2.4, 0, 1.15, 3.6, 'S', benchY);

      // Glowing magnetic field lines with smooth crimson->cyan->cobalt gradient & flowing flux beads
      const animT = st.t || 0;
      ctx.save();
      for (let y = -1.4; y <= 1.41; y += 0.7) {
        const p1 = lab.toScreen(-3.98, y);
        const p2 = lab.toScreen(1.78, y);
        const fGrad = ctx.createLinearGradient(p1.x, p1.y, p2.x, p2.y);
        fGrad.addColorStop(0, 'rgba(248, 113, 113, 0.55)');
        fGrad.addColorStop(0.35, 'rgba(56, 189, 248, 0.58)');
        fGrad.addColorStop(1, 'rgba(59, 130, 246, 0.65)');

        // Outer soft glow
        ctx.strokeStyle = fGrad;
        ctx.lineWidth = 4.6;
        ctx.globalAlpha = 0.25 + clamp(st.B * 0.14, 0, 0.28);
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
        ctx.stroke();

        // Crisp inner line
        ctx.lineWidth = 1.8;
        ctx.globalAlpha = 0.72;
        ctx.stroke();

        // Animated flowing flux chevrons from N to S
        const u = ((animT * 0.45 + (y + 2) * 0.18) % 1 + 1) % 1;
        const mx = p1.x + (p2.x - p1.x) * u;
        ctx.strokeStyle = '#93c5fd';
        ctx.globalAlpha = 0.88;
        ctx.beginPath();
        ctx.moveTo(mx - 6, p1.y - 4);
        ctx.lineTo(mx + 4, p1.y);
        ctx.lineTo(mx - 6, p1.y + 4);
        ctx.stroke();
      }
      ctx.restore();
      lab.queueLabel('B', -1.1, 1.85, { color: PALETTE.blue });

      // Rotating 3D-shaded copper armature coil centered at (-1.1, 0)
      const cx = -1.1;
      const cy = 0;
      const coilR = 1.35;
      // Normal angle = theta (0 means normal points along +X parallel to B, so coil plane is vertical!)
      const nX = Math.cos(st.theta);
      const nY = Math.sin(st.theta);
      // Coil plane direction is perpendicular to normal
      const cX = -Math.sin(st.theta);
      const cY = Math.cos(st.theta);

      const xA = cx + cX * coilR, yA = cy + cY * coilR;
      const xB = cx - cX * coilR, yB = cy - cY * coilR;

      const sA = lab.toScreen(xA, yA);
      const sB = lab.toScreen(xB, yB);
      const sC = lab.toScreen(cx, cy);
      const emf = st.N * st.B * st.A * st.omega * Math.sin(st.theta);
      const emfMax = Math.max(1e-4, st.N * st.B * st.A * st.omega);
      const emfFrac = Math.abs(emf) / emfMax;
      const dir = Math.sin(st.theta) >= 0 ? 1 : -1;

      ctx.save();
      // 3D cylindrical copper armature bar with specular highlight
      const barAng = Math.atan2(sB.y - sA.y, sB.x - sA.x);
      const barLen = Math.hypot(sB.x - sA.x, sB.y - sA.y);
      ctx.save();
      ctx.translate(sA.x, sA.y);
      ctx.rotate(barAng);
      // Drop shadow
      ctx.fillStyle = 'rgba(0, 0, 0, 0.32)';
      ctx.beginPath();
      ctx.roundRect(0, -4.5 + 2.5, barLen, 11, 5);
      ctx.fill();
      // 3D cylindrical copper gradient
      const cuBarGrad = ctx.createLinearGradient(0, -5.5, 0, 5.5);
      cuBarGrad.addColorStop(0, '#7c2d12');
      cuBarGrad.addColorStop(0.28, '#ea580c');
      cuBarGrad.addColorStop(0.48, '#fed7aa');
      cuBarGrad.addColorStop(0.75, '#c2410c');
      cuBarGrad.addColorStop(1, '#431407');
      ctx.fillStyle = cuBarGrad;
      ctx.beginPath();
      ctx.roundRect(0, -5.5, barLen, 11, 5);
      ctx.fill();
      ctx.strokeStyle = 'rgba(254, 215, 170, 0.55)';
      ctx.lineWidth = 1;
      ctx.stroke();

      // Wound copper coil turn striations
      ctx.strokeStyle = 'rgba(67, 20, 7, 0.45)';
      ctx.lineWidth = 1.2;
      const turnsVis = clamp(Math.round(st.N / 16), 5, 14);
      for (let t = 1; t < turnsVis; t++) {
        const tx = (barLen * t) / turnsVis;
        ctx.beginPath();
        ctx.moveTo(tx, -5);
        ctx.lineTo(tx, 5);
        ctx.stroke();
      }
      ctx.restore();

      // Central brass slip-ring rotor hub
      const hubGrad = ctx.createRadialGradient(sC.x - 2, sC.y - 2, 1, sC.x, sC.y, 9);
      hubGrad.addColorStop(0, '#fef08a');
      hubGrad.addColorStop(0.55, '#d97706');
      hubGrad.addColorStop(1, '#78350f');
      ctx.fillStyle = hubGrad;
      ctx.beginPath();
      ctx.arc(sC.x, sC.y, 8.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#fde68a';
      ctx.lineWidth = 1.4;
      ctx.stroke();

      // Induced current 3D copper end-caps (glow intensity tracks |ε|/ε_max)
      const drawCap = (pt, outOfPage) => {
        if (emfFrac > 0.08) {
          const gR = 12 + emfFrac * 10;
          const halo = ctx.createRadialGradient(pt.x, pt.y, 3, pt.x, pt.y, gR);
          halo.addColorStop(0, `rgba(251, 191, 36, ${0.55 * emfFrac})`);
          halo.addColorStop(1, 'rgba(251, 191, 36, 0)');
          ctx.fillStyle = halo;
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, gR, 0, Math.PI * 2);
          ctx.fill();
        }
        const capGrad = ctx.createRadialGradient(pt.x - 3, pt.y - 3, 1.5, pt.x, pt.y, 9.5);
        capGrad.addColorStop(0, '#fed7aa');
        capGrad.addColorStop(0.45, '#d97706');
        capGrad.addColorStop(1, '#7c2d12');
        ctx.fillStyle = capGrad;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 9.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#fde68a';
        ctx.lineWidth = 1.6;
        ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2.0;
        if (outOfPage) {
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, 3.0, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.beginPath();
          ctx.moveTo(pt.x - 3.8, pt.y - 3.8);
          ctx.lineTo(pt.x + 3.8, pt.y + 3.8);
          ctx.moveTo(pt.x + 3.8, pt.y - 3.8);
          ctx.lineTo(pt.x - 3.8, pt.y + 3.8);
          ctx.stroke();
        }
      };
      drawCap(sA, dir > 0);
      drawCap(sB, dir < 0);
      ctx.restore();

      // Surface normal vector n
      lab.drawVector(cx, cy, nX * 1.45, nY * 1.45, { color: PALETTE.emerald, label: 'n' });

      // Realistic Analog Bipolar Galvanometer + Indicator Bulb on the right side
      lab.drawAnalogGauge(4.65, 0.75, 1.12, emf, emfMax, 'EMK (ε)', 'V', PALETTE.red, true);
      lab.drawIncandescentBulb(4.65, -1.55, 0.44, Math.abs(emf) / emfMax, { label: 'Yük Lambası' });
    },
    measure(st) {
      const phi = st.B * st.A * Math.cos(st.theta);
      const emfMax = st.N * st.B * st.A * st.omega;
      const emf = emfMax * Math.sin(st.theta);
      const deg = rad2deg(st.theta);

      return {
        metrics: [
          { label: 'Manyetik Akı', value: fmt(phi * 1000, 1), unit: 'mWb' },
          { label: 'Anlık EMK', value: fmt(emf, 2), unit: 'V' },
          { label: 'Tepe EMK', value: fmt(emfMax, 2), unit: 'V' },
          { label: 'Bobin Açısı', value: fmt(deg, 0), unit: '°' }
        ],
        headers: ['θ (°)', 'B (T)', 'N', 'Φ (mWb)', 'ε (V)', 'ε_tepe (V)'],
        row: [fmt(deg, 0), fmt(st.B, 1), fmt(st.N, 0), fmt(phi * 1000, 1), fmt(emf, 2), fmt(emfMax, 2)],
        plot: {
          title: 'İndüksiyon EMK’sı – Bobin Açısı',
          xLabel: 'θ (°)',
          yLabel: 'EMK (V)',
          xMin: 0,
          xMax: 360,
          yMin: -Math.max(1, Math.ceil(emfMax * 1.15)),
          yMax: Math.max(1, Math.ceil(emfMax * 1.15)),
          color: PALETTE.red,
          curveFn: (d) => emfMax * Math.sin(deg2rad(d)),
          point: { x: deg, y: emf }
        }
      };
    },
    setup3D(vp) {
      const THREE = vp.THREE;
      if (!THREE) return {};
      vp.setCamera([3.45, 3.10, 7.0], [0, 0.30, 0], 1.08);
      addFieldBench3D(vp, 2.6, 0.5);
      addFieldRotorStand3D(vp, 0.5);
      const fields = [-0.22, 0.5, 1.22].map(y => {
        const arrow = vp.makeArrow3D(0x138fbb, 0.024);
        return { arrow, y };
      });
      const readout = addInstrumentDisplay(vp, vp.simRoot, [0, 1.99, 0.17], 2.0, 0.54);
      const coilGroup = new THREE.Group();
      coilGroup.position.set(0, 0.5, 0);
      const frame = new THREE.Mesh(
        vp.track(new THREE.TorusGeometry(1.1, 0.06, 12, 4)),
        vp.track(new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.6, roughness: 0.25 }))
      );
      frame.rotation.z = Math.PI / 4;
      coilGroup.add(frame);
      const nArrow = vp.makeArrow3D(0x10b981, 0.032);
      vp.simRoot.add(coilGroup);
      return { coilGroup, nArrow, fields, readout };
    },
    update3D(vp, ctx, st) {
      if (!ctx || !ctx.coilGroup) return;
      ctx.coilGroup.rotation.y = (st.theta || 0) + Math.PI / 2;
      const aSc = clamp(Math.sqrt(Number(st.A || 0.1) / 0.1), 0.65, 1.45);
      const nSc = clamp(0.8 + Number(st.N || 40) / 180, 0.8, 1.35);
      ctx.coilGroup.scale.set(aSc, aSc, nSc);
      const nx = Math.cos(st.theta || 0);
      const nz = -Math.sin(st.theta || 0);
      ctx.nArrow.set([0, 0.5, 0], [nx * 1.1, 0, nz * 1.1]);
      ctx.fields.forEach(({ arrow, y }) => {
        const span = 3.24 + Math.min(0.80, st.B * 0.51);
        arrow.set([-span / 2, y, -0.32], [span, 0, 0]);
      });
      const val = fmt(st.N * st.B * st.A * st.omega * Math.sin(st.theta), 2);
      ctx.readout.paint(val, g => {
        g.font = '700 37px system-ui';
        g.fillStyle = '#e4f9ff';
        g.fillText('İndüksiyon gerilimi', 19, 54);
        g.font = '650 46px system-ui';
        g.fillStyle = '#ffd18f';
        g.fillText(val + ' V', 19, 110);
      });
    },
    render3D(vp, st) {
      if (!vp._ctx) vp._ctx = this.setup3D(vp, st);
      this.update3D(vp, vp._ctx, st);
    }
  },

  /* =========================================================================
   * FİZ.11.2.13 — İdeal Transformatör
   * ========================================================================= */
  {
    code: 'FİZ.11.2.13',
    grade: 11,
    theme: 'Elektrik ve Manyetizma',
    mode: '2d',
    supports3D: true,
    title: 'İdeal Transformatör',
    skill: 'Sistem Analizi',
    outcome: 'İdeal transformatörde sarım sayısı, gerilim ve akım oranlarını güç korunumu ile açıklar.',
    context: 'Şehir şebekesinde gerilimi yükselten ve ev aletlerinde düşüren lamine demir çekirdekli transformatör.',
    steps: [
      'Sekonder sarım sayısını primerden büyük yaparak yükseltici transformatörde gerilimin nasıl arttığını gözlemle.',
      'Gerilim yükselirken sekonder akımının primer akımından küçük olduğunu ve gücün korunduğunu doğrula.',
      'Sekonder sarım sayısını primerden küçük seçerek alçaltıcı transformatör tasarımını dene.'
    ],
    misconception: 'Yükseltici transformatörün enerji veya güç ürettiği sanılır. Oysa ideal transformatörde giriş ve çıkış gücü eşittir; gerilim artarken akım aynı oranda azalır.',
    boundary: 'İdeal transformatörde çekirdek fuko akımı, histerezis ve bakır direnç kayıpları (%100 verim) ihmal edilir; yalnızca alternatif akımla çalışır.',
    legend: [
      { color: PALETTE.amber, label: 'Primer Sargı' },
      { color: PALETTE.emerald, label: 'Sekonder Sargı' },
      { color: PALETTE.cyan, label: 'Manyetik Akı' }
    ],
    controls: [
      { id: 'Vp', label: 'Primer Gerilim', min: 20, max: 240, step: 10, default: 120, unit: 'V' },
      { id: 'Np', label: 'Primer Sarım', min: 50, max: 1000, step: 25, default: 200, unit: '' },
      { id: 'Ns', label: 'Sekonder Sarım', min: 50, max: 1000, step: 25, default: 400, unit: '' },
      { id: 'RL', label: 'Yük Direnci', min: 10, max: 200, step: 10, default: 60, unit: 'Ω' }
    ],
    presets: [
      { label: 'Yükseltici (2×)', values: { Vp: 120, Np: 200, Ns: 400, RL: 60 } },
      { label: 'Alçaltıcı (220→55 V)', values: { Vp: 220, Np: 400, Ns: 100, RL: 20 } },
      { label: 'Adaptör (220→22 V)', values: { Vp: 220, Np: 1000, Ns: 100, RL: 15 } },
      { label: 'Yalıtım (1:1)', values: { Vp: 120, Np: 250, Ns: 250, RL: 50 } }
    ],
    probe: {
      question: 'İdeal bir transformatörde primer sarım sayısı N_p = 200, sekonder sarım sayısı N_s = 600\'dür. Primerden 6 A akım geçtiğine göre sekonderden geçen akım kaç A olur?',
      options: ['2 A', '6 A', '12 A', '18 A'],
      correct: 0,
      explanation: 'İdeal transformatörde güç korunduğu için sarım sayısı 3 katına çıkınca gerilim 3 kat artar, akım ise üçte birine (2 A) düşer.'
    },
    init(st) {
      st.phase = 0;
    },
    update(st, dt) {
      st.phase = (st.phase + dt * 4.2) % (Math.PI * 2);
    },
    render2D(lab, st) {
      lab.setView(0, -0.1, 13.6);
      const ctx = lab.ctx;

      const Vs = st.Vp * (st.Ns / st.Np);
      const Is = Vs / st.RL;
      const Ip = Is * (st.Ns / st.Np);
      const P = Vs * Is;
      const flux = Math.sin(st.phase);
      const iWave = Math.cos(st.phase);

      // 1. Photorealistic Laminated Silicon-Steel Core with pulsating magnetic flux Φ(t)
      const outerW = 4.5, outerH = 3.5, legW = 0.88;
      lab.drawLaminatedCore(0, 0.25, outerW, outerH, legW, {
        flux,
        phase: st.phase,
        showFluxAlways: true
      });

      // 2. Wire-by-wire 3D-shaded helical copper windings around Primary & Secondary legs
      const pLegX = -(outerW - legW) * 0.5;
      const sLegX = +(outerW - legW) * 0.5;
      const visNp = clamp(Math.round(st.Np / 42), 5, 22);
      const visNs = clamp(Math.round(st.Ns / 42), 5, 22);

      lab.drawCopperCoil(pLegX, 0.25, legW, 2.05, visNp, {
        phase: st.phase,
        current: iWave * clamp(Ip / 3, 0.2, 1),
        tint: 'copper'
      });
      lab.drawCopperCoil(sLegX, 0.25, legW, 2.05, visNs, {
        phase: -st.phase,
        current: iWave * clamp(Is / 3, 0.2, 1),
        tint: 'emerald'
      });

      // 3. Insulated braided laboratory test leads (Primary left & Secondary right)
      const drawLead = (x1, y1, x2, y2, color) => {
        const a = lab.toScreen(x1, y1);
        const b = lab.toScreen(x2, y2);
        const mx = (a.x + b.x) * 0.5;
        ctx.save();
        ctx.strokeStyle = 'rgba(0,0,0,0.35)';
        ctx.lineWidth = 4.6;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(a.x, a.y + 2);
        ctx.bezierCurveTo(mx, a.y + 2, mx, b.y + 2, b.x, b.y + 2);
        ctx.stroke();

        ctx.strokeStyle = color;
        ctx.lineWidth = 3.0;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.bezierCurveTo(mx, a.y, mx, b.y, b.x, b.y);
        ctx.stroke();
        ctx.restore();
      };

      // Photorealistic oak laboratory workbench under apparatus
      lab.drawLabBench(-3.05, -6.4, 6.2, { thickness: 0.44, ticks: false });

      // Primary leads (AC Source -> Primary coil terminals)
      drawLead(-3.75, 0.92, pLegX - 0.54, 1.24, '#ef4444');
      drawLead(-3.75, -0.42, pLegX - 0.54, -0.74, '#64748b');
      drawBezierChargeBeads(lab, -3.75, 0.92, pLegX - 0.54, 1.24, st.phase, Ip / 3, '#f59e0b');
      drawBezierChargeBeads(lab, -3.75, -0.42, pLegX - 0.54, -0.74, st.phase + Math.PI, Ip / 3, '#94a3b8');

      // Secondary leads connected strictly to the E27 Lamp Holder Socket's Left & Right Brass Binding Posts + parallel Voltmeter taps
      const bulbX = 4.55, bulbY = 1.25, bulbR = 0.54;
      const sockTermY = bulbY - bulbR * 1.42;
      const sockTermL = bulbX - bulbR * 0.82;
      const sockTermR = bulbX + bulbR * 0.82;
      drawLead(sLegX + 0.54, 1.24, sockTermL, sockTermY, '#10b981');
      drawLead(sLegX + 0.54, -0.74, sockTermR, sockTermY, '#64748b');
      drawBezierChargeBeads(lab, sLegX + 0.54, 1.24, sockTermL, sockTermY, -st.phase, Is / 3, '#10b981');
      drawBezierChargeBeads(lab, sLegX + 0.54, -0.74, sockTermR, sockTermY, -st.phase + Math.PI, Is / 3, '#94a3b8');
      // Parallel Voltmeter tap leads from socket terminals down to V_s analog meter
      drawLead(sockTermL, sockTermY, 4.15, -0.82, '#10b981');
      drawLead(sockTermR, sockTermY, 4.95, -0.82, '#64748b');

      // 4. Realistic AC Power Supply with Live Sine-Wave Oscilloscope (Left)
      lab.drawACSource(-4.85, 0.25, 2.2, 2.15, st.phase, st.Vp, PALETTE.amber);

      // 5. Realistic Analog Primary Ammeter (Bottom-Left)
      lab.drawAnalogGauge(-4.85, -2.05, 0.84, Ip, Math.max(10, Ip * 1.35), 'I_p', 'A', PALETTE.amber);

      // 6. Realistic Incandescent Load Bulb in E27 Socket glowing with real power P = Vs^2 / RL (Right)
      const bulbBrightness = clamp(Math.pow(P / 350, 0.55), 0.08, 1.15);
      lab.drawIncandescentBulb(bulbX, bulbY, bulbR, bulbBrightness, {
        label: `Yük (${fmt(P, 0)} W)`
      });

      // 7. Realistic Analog Secondary Voltmeter (Bottom-Right)
      lab.drawAnalogGauge(4.55, -1.65, 0.96, Vs, Math.max(250, Vs * 1.25), 'V_s', 'V', PALETTE.emerald);

      // Clean collision-free labels
      lab.queueLabel(`Primer: ${st.Np}`, pLegX, -1.92, { color: PALETTE.amber });
      lab.queueLabel(`Sekonder: ${st.Ns}`, sLegX, -1.92, { color: PALETTE.emerald });
      lab.queueLabel('Manyetik Akı', 0, 2.28, { color: PALETTE.cyan });

      // Direct on-apparatus touch-scrub handles (drag directly on coils, AC source, or bulb!)
      lab.registerScrubHandle('tf_np', pLegX, 0.25, (dx, dy) => {
        st.Np = clamp(Math.round((st.Np + (dx - dy) * 2.4) / 25) * 25, 50, 1000);
        if (st.syncUI) st.syncUI();
      }, { radius: 28, color: PALETTE.amber, hint: '⇄ N_p' });

      lab.registerScrubHandle('tf_ns', sLegX, 0.25, (dx, dy) => {
        st.Ns = clamp(Math.round((st.Ns + (dx - dy) * 2.4) / 25) * 25, 50, 1000);
        if (st.syncUI) st.syncUI();
      }, { radius: 28, color: PALETTE.emerald, hint: '⇄ N_s' });

      lab.registerScrubHandle('tf_vp', -4.85, 0.25, (dx, dy) => {
        st.Vp = clamp(Math.round((st.Vp + (dx - dy) * 0.9) / 10) * 10, 20, 240);
        if (st.syncUI) st.syncUI();
      }, { radius: 30, color: PALETTE.amber, hint: '⇄ V_p' });

      lab.registerScrubHandle('tf_rl', 4.55, 1.18, (dx, dy) => {
        st.RL = clamp(Math.round((st.RL + (dx - dy) * 0.5) / 5) * 5, 10, 200);
        if (st.syncUI) st.syncUI();
      }, { radius: 24, color: PALETTE.emerald, hint: '⇄ R_L' });
    },
    measure(st) {
      const Vs = st.Vp * (st.Ns / st.Np);
      const Is = Vs / st.RL;
      const P = Vs * Is;
      const Ip = P / st.Vp;
      const typeTxt = st.Ns > st.Np ? 'Yükseltici' : st.Ns < st.Np ? 'Alçaltıcı' : 'Yalıtım (1:1)';

      return {
        metrics: [
          { label: 'Sekonder Gerilim', value: fmt(Vs, 1), unit: 'V' },
          { label: 'Primer Akım', value: fmt(Ip, 2), unit: 'A' },
          { label: 'Sekonder Akım', value: fmt(Is, 2), unit: 'A' },
          { label: 'Aktarılan Güç', value: fmt(P, 1), unit: 'W' },
          { label: 'Tür', value: typeTxt, unit: '' }
        ],
        headers: ['V_p (V)', 'N_p', 'N_s', 'V_s (V)', 'I_p (A)', 'I_s (A)'],
        row: [fmt(st.Vp, 0), fmt(st.Np, 0), fmt(st.Ns, 0), fmt(Vs, 1), fmt(Ip, 2), fmt(Is, 2)],
        plot: {
          title: 'Gerilim – Sarım Sayısı',
          xLabel: 'N_s (sarım)',
          yLabel: 'V_s (V)',
          xMin: 0,
          xMax: 1000,
          yMin: 0,
          yMax: Math.max(250, Math.ceil((st.Vp * 1000) / st.Np * 1.1)),
          color: PALETTE.emerald,
          curveFn: (ns) => st.Vp * (ns / st.Np),
          point: { x: st.Ns, y: Vs }
        }
      };
    },
    setup3D(vp) {
      const THREE = vp.THREE;
      if (!THREE) return {};
      vp.setCamera([3.05, 3.42, 6.65], [0, 0.58, 0], 1.14);
      const root = vp.simRoot;
      addBench(vp, 7.4, 2.95, -0.99);
      const base = new THREE.Mesh(vp.track(new THREE.BoxGeometry(4.15, 0.20, 1.43)), pbrMat(vp, 'darkSteel'));
      base.position.set(0, -0.89, 0);
      base.receiveShadow = true;
      root.add(base);
      const cover = new THREE.Mesh(vp.track(new THREE.BoxGeometry(3.7, 0.055, 0.67)), pbrMat(vp, 'steel'));
      cover.position.set(0, 1.99, 0);
      root.add(cover);
      for (const x of [-1.59, 1.59]) {
        const collar = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.89, 0.11, 0.94)), pbrMat(vp, 'darkSteel'));
        collar.position.set(x, 1.38, 0);
        const lower = collar.clone();
        lower.position.y = -0.15;
        root.add(collar, lower);
      }
      addLabPowerSupply(vp, root, -2.79, -0.99, 0.36);
      const powerA = [-2.53, -0.78, 0.73], powerB = [-2.77, -0.78, 0.73];
      addJumperCable(vp, root, powerA, [-1.5, -0.15, 0.45], 0.09, 0xf59e0b);
      addJumperCable(vp, root, powerB, [-1.5, 1.39, 0.45], 0.23, 0xbc373b);
      const readout = addInstrumentDisplay(vp, root, [2.35, 1.82, 0.34], 1.80, 0.52);
      const bulbStand = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.18, 0.24, 1.27, 22)), pbrMat(vp, 'darkSteel'));
      bulbStand.position.set(2.55, -0.36, 0);
      const fitting = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.18, 0.18, 0.24, 22)), pbrMat(vp, 'brass'));
      fitting.position.set(2.55, 0.23, 0);
      root.add(bulbStand, fitting);
      addJumperCable(vp, root, [1.5, -0.15, 0.45], [2.45, 0.04, 0.18], 0.16, 0x35b592);
      addJumperCable(vp, root, [1.5, 1.39, 0.45], [2.65, 0.15, 0.18], 0.25, 0x16839e);
      const coreMat = vp.track(new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.65, roughness: 0.35 }));
      const leftLeg = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.6, 2.8, 0.6)), coreMat);
      leftLeg.position.set(-1.5, 0.6, 0);
      const rightLeg = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.6, 2.8, 0.6)), coreMat);
      rightLeg.position.set(1.5, 0.6, 0);
      const topBar = new THREE.Mesh(vp.track(new THREE.BoxGeometry(3.6, 0.6, 0.6)), coreMat);
      topBar.position.set(0, 1.7, 0);
      const botBar = new THREE.Mesh(vp.track(new THREE.BoxGeometry(3.6, 0.6, 0.6)), coreMat);
      botBar.position.set(0, -0.5, 0);
      const pCoil = new THREE.Group();
      const sCoil = new THREE.Group();
      const ringGeo = vp.track(new THREE.TorusGeometry(0.45, 0.045, 10, 24));
      const pMat = vp.track(new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.5, roughness: 0.3 }));
      const sMat = vp.track(new THREE.MeshStandardMaterial({ color: 0x10b981, metalness: 0.5, roughness: 0.3 }));
      const maxTurns = 22;
      const pRings = [];
      const sRings = [];
      for (let i = 0; i < maxTurns; i++) {
        const pr = new THREE.Mesh(ringGeo, pMat);
        pr.rotation.x = Math.PI / 2;
        pCoil.add(pr);
        pRings.push(pr);
        const sr = new THREE.Mesh(ringGeo, sMat);
        sr.rotation.x = Math.PI / 2;
        sCoil.add(sr);
        sRings.push(sr);
      }
      const loadBulbMat = vp.track(new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xfbbf24, emissiveIntensity: 0.6, roughness: 0.2 }));
      const loadBulb = new THREE.Mesh(vp.track(new THREE.SphereGeometry(0.28, 18, 16)), loadBulbMat);
      loadBulb.position.set(2.55, 0.6, 0);
      vp.simRoot.add(leftLeg, rightLeg, topBar, botBar, pCoil, sCoil, loadBulb);
      return { pCoil, sCoil, pRings, sRings, loadBulbMat, readout, lastNp: -1, lastNs: -1 };
    },
    update3D(vp, ctx, st) {
      if (!ctx || !ctx.pRings) return;
      const syncPool = (rings, xPos, count) => {
        const turns = clamp(Math.round(count / 44), 3, rings.length);
        for (let i = 0; i < rings.length; i++) {
          const r = rings[i];
          if (i < turns) {
            r.visible = true;
            const y = -0.1 + (1.4 * i) / Math.max(1, turns - 1);
            r.position.set(xPos, y, 0);
          } else {
            r.visible = false;
          }
        }
      };
      if (ctx.lastNp !== st.Np) {
        syncPool(ctx.pRings, -1.5, st.Np);
        ctx.lastNp = st.Np;
      }
      if (ctx.lastNs !== st.Ns) {
        syncPool(ctx.sRings, 1.5, st.Ns);
        ctx.lastNs = st.Ns;
      }
      const secondary = st.Vp * st.Ns / st.Np;
      const power = secondary ** 2 / st.RL;
      ctx.loadBulbMat.emissiveIntensity = clamp(Math.log10(1 + power) * 0.65, 0, 2.8);
      const val = fmt(secondary, 1);
      ctx.readout.paint(val + '|' + st.Np + '|' + st.Ns, g => {
        g.font = '700 38px system-ui';
        g.fillStyle = '#e4f9ff';
        g.fillText('Sekonder gerilim', 19, 53);
        g.font = '650 47px system-ui';
        g.fillStyle = '#94e8d7';
        g.fillText(val + ' V', 19, 113);
      });
    },
    render3D(vp, st) {
      if (!vp._ctx) vp._ctx = this.setup3D(vp, st);
      this.update3D(vp, vp._ctx, st);
    }
  }
];
