/**
 * TYMM Fizik Laboratuvarı v2 — 11. Sınıf Ek Simülasyonlar B (Optik)
 * FİZ.11.3.1, FİZ.11.3.3, FİZ.11.3.6, FİZ.11.3.7, FİZ.11.3.8, FİZ.11.3.10
 */
import { clamp, deg2rad, rad2deg, fmt, solveSnell, solveOptics, wavelengthToColor } from '../../core/math.js';
import { PALETTE } from '../../core/canvas2d.js';
import { addBench, addInstrumentDisplay, addOpticalLantern, addOpticalPost,
  orientCylinderSegment, pbrMat, wavelengthToHex } from '../../core/rigs3d_helpers.js';

const DEPTH_MEDIA = {
  water: { name: 'Su', n: 1.33, fill: 'rgba(6, 182, 212, 0.16)', stroke: 'rgba(6, 182, 212, 0.75)' },
  glass: { name: 'Cam', n: 1.50, fill: 'rgba(59, 130, 246, 0.16)', stroke: 'rgba(59, 130, 246, 0.75)' },
  diamond: { name: 'Elmas', n: 2.42, fill: 'rgba(139, 92, 246, 0.18)', stroke: 'rgba(139, 92, 246, 0.78)' }
};

const PRISM_GLASS = {
  flint: { name: 'Kurşunlu Cam', A: 1.60, B: 0.018 },
  crown: { name: 'Taç Cam', A: 1.50, B: 0.008 },
  quartz: { name: 'Kuvars', A: 1.45, B: 0.004 }
};

const SPECTRUM_NM = [680, 610, 575, 535, 490, 450, 405];

const FIBER_LENGTH = 9;
const FIBER_CORE_RADIUS = 0.85;

function fiberOptics(state) {
  const entry = deg2rad(state.alphaIn);
  const beta = Math.asin(Math.sin(entry) / state.nCore);
  const slope = Math.tan(beta);
  const incidence = 90 - rad2deg(beta);
  const wall = solveSnell(state.nCore, state.nClad, incidence);
  const reachesWall = slope * FIBER_LENGTH > FIBER_CORE_RADIUS;
  const reachesEnd = !reachesWall || wall.isTIR;
  const status = !reachesWall ? 'Doğrudan geçiş' : (wall.isTIR ? 'Tam yansıma' : 'Kabuğa kaçak');
  return { entry, slope, incidence, wall, reachesWall, reachesEnd, status };
}

function clipRaySeg(x0, y0, x1, y1, xMin, xMax, yMin, yMax) {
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

function drawOpticalBenchMountB(lab, wx, topY, benchY, opts = {}) {
  const ctx = lab.ctx;
  const pTop = lab.toScreen(wx, topY);
  const pBot = lab.toScreen(wx, benchY);
  const stemW = opts.stemW || 6;
  const riderW = opts.riderW || 26;

  ctx.save();
  const postGrad = ctx.createLinearGradient(pTop.x - stemW * 0.5, 0, pTop.x + stemW * 0.5, 0);
  postGrad.addColorStop(0, '#334155');
  postGrad.addColorStop(0.42, '#e2e8f0');
  postGrad.addColorStop(1, '#1e293b');
  ctx.fillStyle = postGrad;
  ctx.fillRect(pTop.x - stemW * 0.5, pTop.y, stemW, Math.max(0, pBot.y - pTop.y - 6));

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

  ctx.fillStyle = '#eab308';
  ctx.beginPath();
  ctx.arc(pBot.x + riderW * 0.25, pBot.y - 4.5, 2.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawOpticalArrow(lab, wx, hWorld, opts = {}) {
  const ctx = lab.ctx;
  const pBase = lab.toScreen(wx, 0);
  const pTip = lab.toScreen(wx, hWorld);
  const color = opts.color || PALETTE.amber;
  const dashed = Boolean(opts.dashed);
  const totalPx = Math.abs(pTip.y - pBase.y);
  if (totalPx < 4) return;

  const dir = hWorld >= 0 ? -1 : 1;
  const flicker = dashed ? 0 : Math.sin((opts.time || 0) * 9.5 + wx * 3) * 1.0;

  if (!dashed && opts.benchY !== undefined && hWorld > 0) {
    drawOpticalBenchMountB(lab, wx, 0, opts.benchY, { stemW: 4.5, riderW: 22 });
  }

  const waxH = totalPx * 0.68;
  const flameH = totalPx * 0.30;
  const waxW = clamp(totalPx * 0.19, 6, 15);
  const flameW = clamp(waxW * 0.82, 4.5, 11);

  const yWaxEnd = pBase.y + dir * waxH;
  const yFlameBase = yWaxEnd + dir * Math.max(2, totalPx * 0.03);
  const yFlameTip = pTip.y;
  const yFlameMid = (yFlameBase + yFlameTip) * 0.52;

  ctx.save();
  if (dashed) ctx.globalAlpha = 0.68;

  // Volumetric flame halo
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

  // Brass candle cup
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

  // Cylindrical ivory wax candle body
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

  // Braided wick & teardrop flame
  ctx.strokeStyle = dashed ? '#c4b5fd' : '#1e293b';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(pBase.x, yWaxEnd);
  ctx.lineTo(pBase.x, yFlameBase + dir * 2);
  ctx.stroke();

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
  ctx.bezierCurveTo(pTip.x + flameW * 0.95, yFlameMid - dir * flameH * 0.1, pTip.x + flameW * 0.85, yFlameBase, pTip.x, yFlameBase);
  ctx.bezierCurveTo(pTip.x - flameW * 0.85, yFlameBase, pTip.x - flameW * 0.95, yFlameMid - dir * flameH * 0.1, pTip.x + flicker * 0.45, yFlameTip);
  ctx.closePath();
  ctx.fill();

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

function drawFocalDot(lab, wx, label, color = PALETTE.cyan) {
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
  lab.queueLabel(label, wx, -0.46, { color });
}

function tracePrisms(st) {
  const prism = (x, reverse = false) => reverse
    ? [[x + 0.95, 1.5], [x - 0.95, 1.5], [x, -1.5]]
    : [[x - 0.95, -1.5], [x + 0.95, -1.5], [x, 1.5]];
  const prisms = [prism(-1.75)];
  if (st.layout !== 'single') prisms.push(prism(1.75, st.layout === 'opposed'));
  const angle = deg2rad(st.angle);
  let origin = [-6, -0.25];
  let direction = [Math.cos(angle), Math.sin(angle)];
  let medium = -1;
  let reflections = 0;
  const entered = new Set();
  const segments = [];
  const interfaces = [];

  for (let i = 0; i < 12; i++) {
    let nearest = null;
    prisms.forEach((vertices, index) => {
      if (medium !== -1 && medium !== index) return;
      vertices.forEach(([x, y], edge) => {
        const next = vertices[(edge + 1) % vertices.length];
        const ex = next[0] - x;
        const ey = next[1] - y;
        const determinant = direction[0] * ey - direction[1] * ex;
        if (Math.abs(determinant) < 1e-8) return;
        const dx = x - origin[0];
        const dy = y - origin[1];
        const distance = (dx * ey - dy * ex) / determinant;
        const u = (dx * direction[1] - dy * direction[0]) / determinant;
        if (distance <= 1e-6 || u < 0 || u > 1 || (nearest && distance >= nearest.distance)) return;
        const length = Math.hypot(ex, ey);
        nearest = { index, distance, normal: [ey / length, -ex / length] };
      });
    });
    if (!nearest) {
      segments.push([origin, [origin[0] + 9 * direction[0], origin[1] + 9 * direction[1]]]);
      break;
    }

    const hit = [origin[0] + nearest.distance * direction[0], origin[1] + nearest.distance * direction[1]];
    const leaving = medium !== -1;
    segments.push([origin, hit]);
    const normal = nearest.normal.map(component => component * (leaving ? -1 : 1));
    const cosI = -(normal[0] * direction[0] + normal[1] * direction[1]);
    const ratio = leaving ? st.n : 1 / st.n;
    const cosT2 = 1 - ratio ** 2 * (1 - cosI ** 2);
    interfaces.push({ point: hit, normal, reflected: cosT2 < 0 });
    if (cosT2 < 0) {
      direction = direction.map((component, axis) => component + 2 * cosI * normal[axis]);
      reflections += 1;
    } else {
      const scale = ratio * cosI - Math.sqrt(cosT2);
      direction = direction.map((component, axis) => ratio * component + scale * normal[axis]);
      medium = leaving ? -1 : nearest.index;
      if (!leaving) entered.add(medium);
    }
    origin = hit;
  }
  return {
    prisms, segments, interfaces, reflections, visited: entered.size,
    exitAngle: medium === -1 && entered.size > 0 ? rad2deg(Math.atan2(direction[1], direction[0])) : null
  };
}

const PRISM_SYSTEM_SIM = {
  code: 'FİZ.11.3.8',
  grade: 11,
  theme: 'Optik',
  mode: '2d',
  supports3D: false,
  title: 'Tek ve Birleşik Prizmalarda Işın Yolu',
  skill: 'FBAB11 • Tümdengelimsel Akıl Yürütme',
  outcome: 'Tek renkli ışının tek prizmada ve farklı yönlerde dizilmiş prizmalarda izlediği yolu kırılma ve tam yansıma ile açıklar.',
  context: 'Havada duran bir veya iki cam prizmaya tek renkli bir ışın gönderin. Her yüzeyde kırılma, kritik açı aşıldığında içeride tam yansıma gerçekleşir.',
  steps: [
    'Işının tek prizmanın iki yüzeyinde hangi yöne kırılacağını çizerek tahmin edin. Sahnedeki yol ile karşılaştırın.',
    'İkinci prizmayı ekleyin. Aynı ve ters yönlerdeki düzeneklerde ışının kaç prizmadan geçtiğini ve çıkış açısını kaydedin.',
    'Giriş yönünü ve kırılma indisini değiştirin. Işının başka bir yüze yöneldiği veya tam yansıdığı bir ayarı açıklayın.'
  ],
  misconception: 'Bir prizma düzeninde her sınırda ışığın diğer ortama geçeceği düşünülür. Yoğun ortamdan az yoğun ortama geçişte tam yansıma gerçekleşebilir.',
  boundary: 'Prizma kesitleri iki boyutlu, yüzeyler düz ve cam homojen kabul edilir. Kısmi yansıma ve soğurma çizilmez.',
  controls: [
    { id: 'layout', label: 'Prizma düzeni', type: 'select', default: 'opposed', options: [
      { value: 'single', label: 'Tek prizma' }, { value: 'aligned', label: 'Aynı yönlü iki prizma' }, { value: 'opposed', label: 'Ters yönlü iki prizma' }
    ] },
    { id: 'angle', label: 'Giriş yönü (yatayla)', min: -18, max: 18, step: 1, default: 0, unit: '°' },
    { id: 'n', label: 'Cam kırılma indisi', min: 1.15, max: 1.75, step: 0.05, default: 1.35 }
  ],
  probe: {
    question: 'Camdan havaya giden ışın cam-hava sınırına kritik açıdan büyük açıyla gelirse ne olur?',
    options: ['Tam yansıma', 'Normal boyunca geçiş', 'Renk ayrışması', 'Işın hızının sıfırlanması'],
    correct: 0,
    explanation: 'Camdan havaya geçişte kritik açı aşıldığında ışın cam içinde tam yansır.'
  },
  init() {},
  update() {},
  render2D(lab, st) {
    const { ctx, colors } = lab;
    const light = lab.isDark ? '#a7f3d0' : '#047857';
    const reflected = lab.isDark ? '#fcd34d' : '#92400e';
    const benchY = -2.66;
    lab.setView(-0.2, 0, 15.8, '', 7.2);
    const result = tracePrisms(st);
    lab.drawCircuitPanel(-7.57, 3.18, 7.10, -3.27);
    lab.drawLabBench(benchY, -7.01, 6.61, { thickness: 0.26, ticks: false, material: 'steel' });
    const referenceStart = lab.toScreen(-6, -0.25);
    const referenceEnd = lab.toScreen(6.65, -0.25);
    ctx.save();
    ctx.setLineDash([4, 5]);
    ctx.strokeStyle = lab.isDark ? '#789cae' : '#6e8091';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(referenceStart.x, referenceStart.y);
    ctx.lineTo(referenceEnd.x, referenceEnd.y);
    ctx.stroke();
    ctx.restore();

    for (const [index, prism] of result.prisms.entries()) {
      const vertices = prism.map(([x, y]) => lab.toScreen(x, y));
      const x = prism[2][0];
      const y = Math.min(...prism.map(point => point[1]));
      drawOpticalBenchMountB(lab, x, y + 0.03, benchY);
      lab.drawBlock(x, y - 0.08, 1.54, 0.16, { color: '#52667a' });
      ctx.save();
      const glass = ctx.createLinearGradient(vertices[0].x, vertices[2].y, vertices[1].x, vertices[0].y);
      glass.addColorStop(0, 'rgba(186,230,253,0.66)');
      glass.addColorStop(0.24, 'rgba(125,211,252,0.42)');
      glass.addColorStop(0.54, 'rgba(14,116,144,0.20)');
      glass.addColorStop(1, 'rgba(56,189,248,0.42)');
      ctx.beginPath();
      ctx.moveTo(vertices[0].x, vertices[0].y);
      for (const p of vertices.slice(1)) ctx.lineTo(p.x, p.y);
      ctx.closePath();
      ctx.fillStyle = glass;
      ctx.fill();
      ctx.strokeStyle = lab.isDark ? '#67cbe8' : '#1b7893';
      ctx.lineWidth = 2.2;
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.58)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(vertices[0].x + 2, vertices[0].y);
      ctx.lineTo(vertices[2].x, vertices[2].y + (prism[2][1] > 0 ? 3 : -3));
      ctx.stroke();
      ctx.restore();
      lab.queueLabel(`Prizma ${index + 1}`, x, 1.93, { color: colors.text, plain: true, bold: true });
    }

    drawOpticalBenchMountB(lab, -6.58, -0.43, benchY);
    for (const [[a, b], [x, y]] of result.segments) {
      const endpoint = clipRaySeg(a, b, x, y, -6.68, 6.68, -2.51, 2.6);
      lab.drawLightRay(a, b, endpoint.x, endpoint.y, {
        color: light, chevron: Math.hypot(endpoint.x - a, endpoint.y - b) > 0.72
      });
    }
    for (const { point: [x, y], normal: [nx, ny], reflected: tir } of result.interfaces) {
      const p = lab.toScreen(x, y);
      const normalStart = lab.toScreen(x - nx * 0.36, y - ny * 0.36);
      const normalEnd = lab.toScreen(x + nx * 0.36, y + ny * 0.36);
      ctx.save();
      ctx.strokeStyle = tir ? reflected : colors.textMuted;
      ctx.lineWidth = 1.35;
      ctx.setLineDash([2.5, 3]);
      ctx.beginPath();
      ctx.moveTo(normalStart.x, normalStart.y);
      ctx.lineTo(normalEnd.x, normalEnd.y);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.beginPath();
      ctx.arc(p.x, p.y, 2.8, 0, 2 * Math.PI);
      ctx.fillStyle = tir ? reflected : light;
      ctx.fill();
      ctx.restore();
    }
    lab.drawLaserHousing(-6, -0.25, deg2rad(st.angle), light, clamp(lab.scale * 0.039, 0.48, 1.25));
    lab.queueLabel(`Giriş ${fmt(st.angle, 0)}°`, -5.38, 2.65, { color: colors.text });
    lab.queueLabel(`Cam n = ${fmt(st.n, 2)}`, -0.19, 2.65, { color: colors.text });
    const status = result.exitAngle == null ? 'Çıkış ışını yok' : `Çıkış ${fmt(result.exitAngle, 1)}°`;
    lab.queueLabel(status, 5.13, 2.65, { color: colors.text, bold: true });
    if (result.reflections) {
      lab.queueLabel(`Tam yansıma ${result.reflections}`, 0.3, -2.85, { color: reflected, bold: true });
    }
  },
  measure(st) {
    const result = tracePrisms(st);
    const exit = result.exitAngle == null ? '—' : fmt(result.exitAngle, 1);
    return {
      metrics: [
        { label: 'Girilen prizma sayısı', value: result.visited, unit: 'adet' },
        { label: 'Tam yansıma sayısı', value: result.reflections, unit: 'adet' },
        { label: 'Son çıkış yönü', value: exit, unit: '°' }
      ],
      headers: ['Düzen', 'Giriş yönü (°)', 'n', 'Prizma sayısı', 'Tam yansıma', 'Çıkış yönü (°)'],
      row: [st.layout === 'single' ? 'Tek' : st.layout === 'aligned' ? 'Aynı yönlü' : 'Ters yönlü', st.angle, st.n, result.visited, result.reflections, exit]
    };
  }
};

export const GRADE11_EXTRA_B = [
  PRISM_SYSTEM_SIM,
  /* =========================================================================
   * FİZ.11.3.1 — Işık Şiddeti, Işık Akısı ve Aydınlanma Fotometresi
   * ========================================================================= */
  {
    code: 'FİZ.11.3.1',
    grade: 11,
    theme: 'Optik',
    mode: '2d',
    title: 'Işık Akısı ve Aydınlanma',
    skill: 'Fotometrik Ters Kare Analizi',
    outcome: 'Noktasal ışık kaynağının toplam ışık akısı ve perde üzerindeki aydınlanma şiddeti arasındaki ilişkileri analiz eder.',
    context: 'Optik ray üzerinde hareket ettirilen fotometre perdesiyle mesafe ve yüzey açısına bağlı lüks (lx) ölçümü.',
    steps: [
      'Perde uzaklığını (d) 1.0 m\'den 2.0 m\'ye çıkararak aydınlanma şiddetinin (E) 1/4 oranında azaldığını doğrula.',
      'Yüzey eğim açısını 0°\'den 60°\'ye getirerek eğik düşen ışınlar nedeniyle yüzeydeki aydınlanmanın yarıya düştüğünü gözlemle.',
      'Işık şiddetini artırarak kaynaktan tüm uzaya yayılan toplam ışık akısının mesafeden bağımsız olduğunu, yalnızca kaynağın gücüne bağlı olduğunu incele.'
    ],
    misconception: 'Işık kaynağından uzaklaştıkça toplam ışık akısının azaldığı sanılır. Oysa noktasal kaynağın tüm uzaya yaydığı toplam ışık akısı mesafeye bağlı olmadan sabittir; uzaklaştıkça yalnızca birim yüzeye düşen aydınlanma şiddeti azalır.',
    boundary: 'Noktasal izotropik ışık kaynağı ve soğurmasız hava ortamı kabul edilir.',
    legend: [
      { color: PALETTE.amber, label: 'Işık Kaynağı' },
      { color: PALETTE.emerald, label: 'Perde Normali' },
      { color: PALETTE.cyan, label: 'Fotometre Perdesi' }
    ],
    controls: [
      { id: 'I', label: 'Işık Şiddeti', min: 20, max: 400, step: 10, default: 160, unit: 'cd' },
      { id: 'd', label: 'Perde Uzaklığı', min: 0.6, max: 4.0, step: 0.1, default: 1.6, unit: 'm' },
      { id: 'alpha', label: 'Yüzey Eğim Açısı', min: 0, max: 75, step: 5, default: 0, unit: '°' }
    ],
    presets: [
      { label: 'Dik (0°)', values: { I: 160, d: 1.6, alpha: 0 } },
      { label: '2 Kat Uzaklık', values: { I: 160, d: 3.2, alpha: 0 } },
      { label: 'Eğik (60°)', values: { I: 160, d: 1.6, alpha: 60 } }
    ],
    probe: {
      question: 'Işık şiddeti 200 cd olan noktasal kaynağa 2 m uzaklıktaki dik bir perde üzerinde oluşan aydınlanma şiddeti kaç lüks (lx) olur?',
      options: ['25 lx', '50 lx', '100 lx', '200 lx'],
      correct: 1,
      explanation: 'Aydınlanma şiddeti ışık şiddetiyle doğru, uzaklığın karesiyle ters orantılıdır. 200 cd kaynak 2 m uzaklıkta dik olarak 50 lx aydınlanma oluşturur.'
    },
    init(st) {
      st.pulseT = 0;
    },
    update(st, dt) {
      st.pulseT = ((st.pulseT || 0) + dt * 0.65) % 1000;
    },
    render2D(lab, st) {
      lab.setView(0, 0, 11.0);
      const ctx = lab.ctx;
      const c = lab.colors;

      const srcX = -3.4;
      const scrX = srcX + st.d * 1.75;
      const rad = deg2rad(st.alpha);
      const E = (st.I / (st.d * st.d)) * Math.cos(rad);

      // Graduated optical bench rail & precision sliding carrier mounts
      lab.drawLabBench(-2.05, -5.0, 5.0, { thickness: 0.35, ticks: true });
      drawOpticalBenchMountB(lab, srcX, -0.58, -2.05, { stemW: 5, riderW: 24 });
      drawOpticalBenchMountB(lab, scrX, 0, -2.05, { stemW: 6, riderW: 28 });

      // Optical bench axis
      const pAL = lab.toScreen(-5.0, 0);
      const pAR = lab.toScreen(5.0, 0);
      ctx.save();
      ctx.strokeStyle = c.axis;
      ctx.lineWidth = 1.4;
      ctx.setLineDash([6, 5]);
      ctx.beginPath();
      ctx.moveTo(pAL.x, pAL.y);
      ctx.lineTo(pAR.x, pAR.y);
      ctx.stroke();
      ctx.restore();

      // Tilted screen geometry centered at (scrX, 0)
      const halfH = 1.65;
      // Screen normal points toward (-cos α, sin α); screen tangent is (sin α, cos α)
      const tx = Math.sin(rad);
      const ty = Math.cos(rad);
      const topX = scrX + tx * halfH;
      const topY = ty * halfH;
      const botX = scrX - tx * halfH;
      const botY = -ty * halfH;

      // Light rays from source to screen using lab.drawLightRay
      for (const u of [-0.82, -0.41, 0, 0.41, 0.82]) {
        const hitX = scrX + tx * halfH * u;
        const hitY = ty * halfH * u;
        lab.drawLightRay(srcX, 0, hitX, hitY, { color: PALETTE.amber, chevron: u === 0 });
      }

      // Photorealistic incandescent point light source at (srcX, 0)
      const bulbBright = clamp(st.I / 320, 0.2, 1.25);
      lab.drawIncandescentBulb(srcX, 0, 0.42, bulbBright, { label: 'Kaynak (I)' });

      // Analog Lux Meter Gauge (top-left, clear of rays and screen)
      lab.drawAnalogGauge(-3.75, 1.95, 0.85, E, 400, 'Lüksmetre', 'lx', PALETTE.amber);

      // Volumetric irradiance wash + studio anodized photometer screen carriage
      ctx.save();
      const pSrc = lab.toScreen(srcX, 0);
      const pScr = lab.toScreen(scrX, 0);
      const pTop = lab.toScreen(topX, topY);
      const pBot = lab.toScreen(botX, botY);
      const bright = clamp(E / 150, 0.18, 1.0);

      // Soft warm illumination halo falling onto the photometer face
      const wash = ctx.createRadialGradient(pSrc.x, pSrc.y, 8, pScr.x, pScr.y, Math.max(80, Math.abs(pScr.x - pSrc.x) * 1.15));
      wash.addColorStop(0, `rgba(253, 224, 71, ${(bright * 0.22).toFixed(3)})`);
      wash.addColorStop(1, 'rgba(253, 224, 71, 0)');
      ctx.fillStyle = wash;
      ctx.beginPath();
      ctx.moveTo(pSrc.x, pSrc.y);
      ctx.lineTo(pTop.x, pTop.y);
      ctx.lineTo(pBot.x, pBot.y);
      ctx.closePath();
      ctx.fill();

      // Matte aluminum housing backing + illuminated diffuser screen strip
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 12;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(pTop.x, pTop.y);
      ctx.lineTo(pBot.x, pBot.y);
      ctx.stroke();

      ctx.strokeStyle = `rgba(250, 204, 21, ${bright})`;
      ctx.lineWidth = 7.5;
      ctx.beginPath();
      ctx.moveTo(pTop.x, pTop.y);
      ctx.lineTo(pBot.x, pBot.y);
      ctx.stroke();

      ctx.strokeStyle = PALETTE.cyan;
      ctx.lineWidth = 1.8;
      ctx.stroke();

      // Surface normal at screen center
      const nx = -Math.cos(rad) * 1.45;
      const ny = Math.sin(rad) * 1.45;
      const pScrC = lab.toScreen(scrX, 0);
      const pNormEnd = lab.toScreen(scrX + nx, ny);
      ctx.strokeStyle = PALETTE.emerald;
      ctx.setLineDash([5, 4]);
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(pScrC.x, pScrC.y);
      ctx.lineTo(pNormEnd.x, pNormEnd.y);
      ctx.stroke();
      ctx.restore();

      if (st.alpha > 2) {
        lab.drawAngleArc(scrX, 0, 1.05, Math.PI - rad, Math.PI, 'α', PALETTE.emerald);
      }

      lab.queueLabel('Perde (E)', scrX, -halfH - 0.55, { color: PALETTE.cyan });

      lab.registerHandle('screen', scrX, 0, (wx) => {
        st.d = Number(clamp((wx - srcX) / 1.75, 0.6, 4.0).toFixed(2));
        if (st.syncUI) st.syncUI();
      }, { radius: 16, color: PALETTE.cyan });
    },
    measure(st) {
      const phi = 4 * Math.PI * st.I;
      const rad = deg2rad(st.alpha);
      const E = (st.I / (st.d * st.d)) * Math.cos(rad);
      const eAtMin = (st.I / (0.6 * 0.6)) * Math.max(0.1, Math.cos(rad));
      return {
        metrics: [
          { label: 'Aydınlanma', value: fmt(E, 2), unit: 'lx' },
          { label: 'Işık Akısı', value: fmt(phi, 0), unit: 'lm' },
          { label: 'Uzaklık', value: fmt(st.d, 2), unit: 'm' },
          { label: 'Eğim Katsayısı', value: fmt(Math.cos(rad), 2), unit: '' }
        ],
        headers: ['I (cd)', 'Φ (lm)', 'd (m)', 'α (°)', 'E (lx)'],
        row: [fmt(st.I, 0), fmt(phi, 0), fmt(st.d, 2), fmt(st.alpha, 0), fmt(E, 2)],
        plot: {
          title: 'Aydınlanma – Uzaklık',
          xLabel: 'd (m)',
          yLabel: 'Aydınlanma (lx)',
          xMin: 0.6,
          xMax: 4.0,
          yMin: 0,
          yMax: eAtMin * 1.1,
          color: PALETTE.amber,
          curveFn: (dx) => (st.I / (dx * dx)) * Math.cos(rad),
          point: { x: st.d, y: E }
        }
      };
    }
  },

  /* =========================================================================
   * FİZ.11.3.3 — Küresel Aynaların Özellikleri: Odak, Merkez ve Özel Işınlar
   * ========================================================================= */
  {
    code: 'FİZ.11.3.3',
    grade: 11,
    theme: 'Optik',
    mode: '2d',
    title: 'Küresel Aynalarda Özel Işınlar',
    skill: 'Geometrik Işın İzleme',
    outcome: 'Çukur ve tümsek aynalarda odak uzaklığı, merkez (M), tepe noktası (T) ve dört temel özel ışının yansıma kurallarını analiz eder.',
    context: 'Optik bankta çukur (yakınsak) ve tümsek (ıraksak) küresel aynaların özel ışın yansıma diyagramları.',
    steps: [
      'Çukur ayna seçiliyken asal eksene paralel gelen ışının gerçek odaktan geçtiğini, merkezin odak uzaklığının iki katı konumunda yer aldığını gözlemle.',
      'Işın modunu "Merkez" ve "Tepe Noktası" seçeneklerine alarak normal doğrultudaki geri yansımayı ve simetrik tepe yansımasını incele.',
      'Ayna türünü "Tümsek Ayna" yaparak paralel gelen ışının ayna arkasındaki sanal odaktan (F) geliyormuş gibi ıraksadığını doğrula.'
    ],
    misconception: 'Tümsek aynada ışınların gerçekten ayna arkasındaki odak noktasından geçtiği sanılır. Oysa ışınlar ayna ön yüzeyinden ıraksayarak yansır; yalnızca kesikli geri uzantıları sanal odakta kesişir.',
    boundary: 'Paraksiyel (küçük açıklık açılı) küresel ayna yaklaşımı geçerlidir; küresel sapma ihmal edilir.',
    legend: [
      { color: PALETTE.red, label: 'Paralel Işın' },
      { color: PALETTE.emerald, label: 'Odaktan Gelen' },
      { color: PALETTE.amber, label: 'Merkezden Gelen' },
      { color: PALETTE.violet, label: 'Tepe Noktası' }
    ],
    controls: [
      {
        id: 'mirrorType',
        type: 'select',
        label: 'Ayna Türü',
        default: 'concave',
        options: [
          { value: 'concave', label: 'Çukur Ayna' },
          { value: 'convex', label: 'Tümsek Ayna' }
        ]
      },
      { id: 'fMag', label: 'Odak Uzaklığı', min: 1.0, max: 2.6, step: 0.2, default: 1.8, unit: 'm' },
      {
        id: 'rayMode',
        type: 'select',
        label: 'Özel Işın',
        default: 'all',
        options: [
          { value: 'all', label: 'Tümü' },
          { value: 'parallel', label: '1. Paralel' },
          { value: 'focus', label: '2. Odak' },
          { value: 'center', label: '3. Merkez' },
          { value: 'vertex', label: '4. Tepe Noktası' }
        ]
      }
    ],
    presets: [
      { label: 'Çukur – Tümü', values: { mirrorType: 'concave', fMag: 1.8, rayMode: 'all' } },
      { label: 'Tümsek – Tümü', values: { mirrorType: 'convex', fMag: 1.8, rayMode: 'all' } },
      { label: 'Paralel Işın', values: { mirrorType: 'concave', fMag: 2.0, rayMode: 'parallel' } }
    ],
    probe: {
      question: 'Eğrilik yarıçapı R = 40 cm olan bir çukur aynanın asal eksenine paralel gelen ışın, aynadan yansıdıktan sonra tepe noktasından kaç cm uzakta asal ekseni keser?',
      options: ['10 cm', '20 cm', '40 cm', '80 cm'],
      correct: 1,
      explanation: 'Küresel aynalarda odak uzaklığı eğrilik yarıçapının yarısıdır (20 cm). Paralel gelen ışın odaktan geçer.'
    },
    init(st) {
      st.pulseT = 0;
    },
    update(st, dt) {
      st.pulseT = ((st.pulseT || 0) + dt * 0.65) % 1000;
    },
    render2D(lab, st) {
      lab.setView(0, 0, 12.5);
      const ctx = lab.ctx;
      const c = lab.colors;
      const isConcave = st.mirrorType === 'concave';
      const f = st.fMag;
      const R = 2 * f;
      const housingScale = clamp(lab.scale * 0.023, 0.44, 1);

      // Graduated optical bench rail & precision sliding mirror carrier
      lab.drawLabBench(-2.6, -6.0, 6.0, { thickness: 0.34, ticks: true });
      drawOpticalBenchMountB(lab, 0, -2.35, -2.6, { stemW: 7, riderW: 30 });

      // Optical axis & subtle curvature circle arc centered at M
      const pAL = lab.toScreen(-6.0, 0);
      const pAR = lab.toScreen(6.0, 0);
      const pM = lab.toScreen(isConcave ? -R : R, 0);
      ctx.save();
      ctx.strokeStyle = lab.isDark ? 'rgba(245, 158, 11, 0.14)' : 'rgba(180, 83, 9, 0.14)';
      ctx.lineWidth = 1.2;
      ctx.setLineDash([4, 5]);
      ctx.beginPath();
      if (isConcave) {
        ctx.arc(pM.x, pM.y, R * lab.scale, -0.52, 0.52);
      } else {
        ctx.arc(pM.x, pM.y, R * lab.scale, Math.PI - 0.52, Math.PI + 0.52);
      }
      ctx.stroke();

      ctx.strokeStyle = c.axis;
      ctx.lineWidth = 1.5;
      ctx.setLineDash([7, 5]);
      ctx.beginPath();
      ctx.moveTo(pAL.x, pAL.y);
      ctx.lineTo(pAR.x, pAR.y);
      ctx.stroke();
      ctx.restore();

      // Photorealistic silvered spherical mirror at vertex (0, 0)
      lab.drawPhotorealisticMirror(0, 0, 4.8, isConcave ? 'concave' : 'convex', { benchY: -2.6 });

      // Key points: F, M, T + R = 2f dimension bracket below axis
      const fx = isConcave ? -f : f;
      const mx = isConcave ? -R : R;
      drawFocalDot(lab, fx, 'F', PALETTE.cyan);
      drawFocalDot(lab, mx, 'M', PALETTE.amber);
      drawFocalDot(lab, 0, 'T', PALETTE.emerald);

      // Subtle R = 2f bracket below bench line
      const brY = -1.95;
      const pB0 = lab.toScreen(0, brY);
      const pBM = lab.toScreen(mx, brY);
      ctx.save();
      ctx.strokeStyle = 'rgba(245, 158, 11, 0.55)';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(pB0.x, pB0.y - 4); ctx.lineTo(pB0.x, pB0.y + 4);
      ctx.moveTo(pB0.x, pB0.y); ctx.lineTo(pBM.x, pBM.y);
      ctx.moveTo(pBM.x, pBM.y - 4); ctx.lineTo(pBM.x, pBM.y + 4);
      ctx.stroke();
      ctx.restore();
      lab.queueLabel(`R = 2f = ${fmt(R, 1)} m`, mx * 0.5, brY - 0.30, { color: PALETTE.amber, size: 11 });

      const show = (k) => st.rayMode === 'all' || st.rayMode === k;

      // 1. Parallel ray at y = 1.45 with anodized laser diode emitter & focal caustic glow
      if (show('parallel')) {
        const yP = 1.45;
        lab.drawLightRay(-5.4, yP, 0, yP, { color: PALETTE.red });
        lab.drawLaserHousing(-5.4, yP, 0, PALETTE.red, housingScale);
        if (isConcave) {
          // Reflects through (-f, 0)
          const slope = (0 - yP) / (-f - 0);
          lab.drawLightRay(0, yP, -5.2, yP + slope * -5.2, { color: PALETTE.red });
          // Glowing caustic spot at real focus F
          const pF = lab.toScreen(-f, 0);
          ctx.save();
          const cGlow = ctx.createRadialGradient(pF.x, pF.y, 1, pF.x, pF.y, 18);
          cGlow.addColorStop(0, 'rgba(254, 240, 138, 0.85)');
          cGlow.addColorStop(0.45, 'rgba(239, 68, 68, 0.35)');
          cGlow.addColorStop(1, 'rgba(239, 68, 68, 0)');
          ctx.fillStyle = cGlow;
          ctx.beginPath();
          ctx.arc(pF.x, pF.y, 18, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        } else {
          // Diverges as if from (+f, 0)
          const slope = (yP - 0) / (0 - f);
          lab.drawLightRay(0, yP, -4.8, yP + slope * -4.8, { color: PALETTE.red });
          lab.drawLightRay(0, yP, f, 0, { color: PALETTE.red, dashed: true });
        }
      }

      // 2. Ray through / toward F
      if (show('focus')) {
        const yHit = -1.1;
        if (isConcave) {
          const slope = (yHit - 0) / (0 - -f);
          const sy = slope * (-4.8 + f);
          lab.drawLightRay(-4.8, sy, 0, yHit, { color: PALETTE.emerald });
          lab.drawLaserHousing(-4.8, sy, Math.atan2(yHit - sy, 4.8), PALETTE.emerald, housingScale);
          lab.drawLightRay(0, yHit, -5.2, yHit, { color: PALETTE.emerald });
        } else {
          const slope = (0 - yHit) / (f - 0);
          const sy = yHit + slope * -4.8;
          lab.drawLightRay(-4.8, sy, 0, yHit, { color: PALETTE.emerald });
          lab.drawLaserHousing(-4.8, sy, Math.atan2(yHit - sy, 4.8), PALETTE.emerald, housingScale);
          lab.drawLightRay(0, yHit, f, 0, { color: PALETTE.emerald, dashed: true });
          lab.drawLightRay(0, yHit, -5.2, yHit, { color: PALETTE.emerald });
        }
      }

      // 3. Ray through / toward M (reflects straight back on itself!)
      if (show('center')) {
        const yHit = 0.72;
        if (isConcave) {
          const slope = (yHit - 0) / (0 - -R);
          const sy = slope * (-5.2 + R);
          lab.drawLightRay(-5.2, sy, 0, yHit, { color: PALETTE.amber });
          lab.drawLightRay(0, yHit, -5.2, sy, { color: PALETTE.amber });
          lab.drawLaserHousing(-5.2, sy, Math.atan2(yHit - sy, 5.2), PALETTE.amber, housingScale);
        } else {
          const slope = (0 - yHit) / (R - 0);
          const sy = yHit + slope * -5.0;
          lab.drawLightRay(-5.0, sy, 0, yHit, { color: PALETTE.amber });
          lab.drawLightRay(0, yHit, -5.0, sy, { color: PALETTE.amber });
          lab.drawLightRay(0, yHit, R, 0, { color: PALETTE.amber, dashed: true });
          lab.drawLaserHousing(-5.0, sy, Math.atan2(yHit - sy, 5.0), PALETTE.amber, housingScale);
        }
      }

      // 4. Ray to vertex T(0,0) (symmetric reflection with equal angle arcs)
      if (show('vertex')) {
        const vAng = Math.atan2(1.35, 4.4);
        lab.drawLightRay(-4.4, 1.35, 0, 0, { color: PALETTE.violet });
        lab.drawLightRay(0, 0, -4.4, -1.35, { color: PALETTE.violet });
        lab.drawLaserHousing(-4.4, 1.35, -vAng, PALETTE.violet, housingScale);
        if (st.rayMode === 'vertex') {
          lab.drawAngleArc(0, 0, 1.2, Math.PI - vAng, Math.PI, 'θ', PALETTE.violet);
          lab.drawAngleArc(0, 0, 1.2, Math.PI, Math.PI + vAng, 'θ', PALETTE.violet);
        }
      }

      // Direct drag handle on focal point F to adjust focal length f
      lab.registerHandle('focal_pt', fx, 0, (wx) => {
        st.fMag = Number(clamp(Math.abs(wx), 1.0, 2.6).toFixed(1));
        if (st.syncUI) st.syncUI();
      }, { radius: 15, color: PALETTE.cyan, hint: 'Odak (F)' });
    },
    measure(st) {
      const isConcave = st.mirrorType === 'concave';
      const fSigned = isConcave ? st.fMag : -st.fMag;
      const R = 2 * st.fMag;
      return {
        metrics: [
          { label: 'Odak Uzaklığı', value: fmt(fSigned, 2), unit: 'm' },
          { label: 'Eğrilik Yarıçapı', value: fmt(R, 2), unit: 'm' },
          { label: 'Odak Türü', value: isConcave ? 'Gerçek Odak' : 'Sanal Odak', unit: '' },
          { label: 'R / f Oranı', value: '2.00', unit: '' }
        ],
        headers: ['Ayna', 'f (m)', 'R (m)', 'Odak Türü'],
        row: [isConcave ? 'Çukur' : 'Tümsek', fmt(fSigned, 2), fmt(R, 2), isConcave ? 'Gerçek' : 'Sanal'],
        plot: {
          title: 'Yarıçap – Odak Uzaklığı',
          xLabel: '|f| (m)',
          yLabel: 'Yarıçap (m)',
          xMin: 1.0,
          xMax: 2.8,
          yMin: 0,
          yMax: 6.0,
          color: PALETTE.cyan,
          curveFn: (fx) => 2 * fx,
          point: { x: st.fMag, y: R }
        }
      };
    }
  },

  /* =========================================================================
   * FİZ.11.3.6 — Saydam Ortamlarda Görünür Derinlik
   * ========================================================================= */
  {
    code: 'FİZ.11.3.6',
    grade: 11,
    theme: 'Optik',
    mode: '2d',
    title: 'Görünür Derinlik ve Kırılma',
    skill: 'Kırılma ve Algı Analizi',
    outcome: 'Görünür derinliğin cisim ortamı ile gözlemci ortamının kırılma indislerine nasıl bağlı olduğunu ışın diyagramıyla açıklar.',
    context: 'Havuz tabanındaki madeni paranın veya su altındaki balığın olduğundan daha sığ görünmesi.',
    steps: [
      'Su (n = 1.33) ortamında cismin kırılan ışınlarının normalden uzaklaştığını ve kesikli uzantılarının daha yukarıda kesiştiğini gözlemle.',
      'Ortamı Cam (n = 1.50) ve Elmas (n = 2.42) yaparak kırıcılık indisi arttıkça görünür derinliğin (h_görünür) nasıl küçüldüğünü incele.',
      'Gözlemci ortamının indisini (n_göz) artırarak ortamlar arası indis farkı azaldıkça görünür derinliğin gerçek derinliğe yaklaştığını doğrula.'
    ],
    misconception: 'Su içindeki cismin ışığın yavaşlaması yüzünden daha derinde göründüğü sanılır. Oysa az yoğun ortama geçen ışın normalden uzaklaşarak kırılır ve uzantısı yüzeye daha yakın bir noktada kesişir.',
    boundary: 'Ölçüm düşeye yakın bakışın küçük açı limitidir. Çizilen ışınlar Snell yasasıyla kırılır.',
    legend: [
      { color: PALETTE.amber, label: 'Gerçek Cisim' },
      { color: PALETTE.violet, label: 'Görünür Konum' },
      { color: PALETTE.emerald, label: 'Kırılan Işınlar' }
    ],
    controls: [
      {
        id: 'medium',
        type: 'select',
        label: 'Alt Ortam',
        default: 'water',
        options: [
          { value: 'water', label: 'Su (n = 1.33)' },
          { value: 'glass', label: 'Cam (n = 1.50)' },
          { value: 'diamond', label: 'Elmas (n = 2.42)' }
        ]
      },
      { id: 'hReal', label: 'Gerçek Derinlik', min: 1.0, max: 3.6, step: 0.2, default: 2.6, unit: 'm' },
      { id: 'nObs', label: 'Gözlemci Ortamı', min: 1.0, max: 1.5, step: 0.05, default: 1.0, unit: '' }
    ],
    presets: [
      { label: 'Hava → Su', values: { medium: 'water', hReal: 2.6, nObs: 1.0 } },
      { label: 'Hava → Cam', values: { medium: 'glass', hReal: 2.6, nObs: 1.0 } },
      { label: 'Hava → Elmas', values: { medium: 'diamond', hReal: 2.6, nObs: 1.0 } }
    ],
    probe: {
      question: 'Kırıcılık indisi n = 1.33 olan su dolu havuzun tabanında 2.66 m derinlikte duran bir taş, havadan (n = 1.0) dik olarak bakan gözlemciye kaç metre derinlikte görünür?',
      options: ['1.33 m', '2.00 m', '2.66 m', '3.54 m'],
      correct: 1,
      explanation: 'Havadan suya dik bakan gözlemci cismi 2.00 m derinlikte görür.'
    },
    init(st) {
      st.pulseT = 0;
    },
    update(st, dt) {
      st.pulseT = ((st.pulseT || 0) + dt * 0.65) % 1000;
    },
    render2D(lab, st) {
      lab.setView(0, -0.75, 12.4, '', 8.1);
      const ctx = lab.ctx;
      const c = lab.colors;
      const med = DEPTH_MEDIA[st.medium] || DEPTH_MEDIA.water;
      const hApp = st.hReal * (st.nObs / med.n);

      // Lab bench base under transparent medium tank
      lab.drawLabBench(-4.4, -5.8, 5.8, { thickness: 0.32 });

      // Studio glass aquarium tank (y < 0) with multi-stop depth gradient & glass bevels
      const pTL = lab.toScreen(-5.8, 0);
      const pBR = lab.toScreen(5.8, -4.4);
      const tankW = pBR.x - pTL.x;
      const tankH = pBR.y - pTL.y;
      ctx.save();
      const liqGrad = ctx.createLinearGradient(0, pTL.y, 0, pBR.y);
      liqGrad.addColorStop(0, med.fill);
      liqGrad.addColorStop(1, lab.isDark ? 'rgba(15, 23, 42, 0.55)' : 'rgba(14, 116, 144, 0.25)');
      ctx.fillStyle = liqGrad;
      ctx.fillRect(pTL.x, pTL.y, tankW, tankH);

      // Tank glass frame walls + floor bevel
      ctx.strokeStyle = lab.isDark ? 'rgba(148, 163, 184, 0.45)' : 'rgba(71, 85, 105, 0.42)';
      ctx.lineWidth = 4;
      ctx.strokeRect(pTL.x, pTL.y, tankW, tankH);

      // Liquid meniscus & specular surface ripple highlight
      const surfGrad = ctx.createLinearGradient(pTL.x, pTL.y, pBR.x, pTL.y);
      surfGrad.addColorStop(0, 'rgba(255, 255, 255, 0.05)');
      surfGrad.addColorStop(0.5, med.stroke);
      surfGrad.addColorStop(1, 'rgba(255, 255, 255, 0.05)');
      ctx.strokeStyle = surfGrad;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(pTL.x + 2, pTL.y);
      ctx.lineTo(pBR.x - 2, pTL.y);
      ctx.stroke();

      // Normal at x = 0
      const pNT = lab.toScreen(0, 2.8);
      const pNB = lab.toScreen(0, -4.0);
      ctx.strokeStyle = c.axis;
      ctx.setLineDash([6, 5]);
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(pNT.x, pNT.y);
      ctx.lineTo(pNB.x, pNB.y);
      ctx.stroke();
      ctx.restore();

      // Two symmetric paraxial rays from real object (0, -hReal) to surface (±xs, 0)
      const xs = Math.min(0.35, st.hReal * 0.14 * Math.min(1, st.nObs / med.n));
      const incidence = rad2deg(Math.atan2(xs, st.hReal));
      const refraction = solveSnell(med.n, st.nObs, incidence);
      const outSlopeX = Math.tan(refraction.radR);
      const rayAppDepth = xs / outSlopeX;

      for (const sgn of [-1, 1]) {
        const sx = sgn * xs;
        lab.drawLightRay(0, -st.hReal, sx, 0, { color: PALETTE.red });
        // Refracted ray going up into observer medium
        const topY = 2.4;
        const topX = sx + sgn * outSlopeX * topY;
        lab.drawLightRay(sx, 0, topX, topY, { color: PALETTE.emerald });
        // Dashed backward extension to apparent image (0, -hApp)
        lab.drawLightRay(sx, 0, 0, -rayAppDepth, { color: PALETTE.violet, dashed: true });
      }

      lab.drawMechanicsBody(0, -st.hReal, 0, { color: PALETTE.amber, disk: true, minPx: 10 });
      const pApp = lab.toScreen(0, -hApp);
      const sameDepth = Math.abs(hApp - st.hReal) < 0.01;
      ctx.save();
      if (!sameDepth) {
        ctx.setLineDash([4, 3]);
        ctx.fillStyle = 'rgba(139, 92, 246, 0.28)';
        ctx.strokeStyle = PALETTE.violet;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(pApp.x, pApp.y, 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();

      // Precision studio observer eye optic at top
      const pEye = lab.toScreen(0, 2.65);
      ctx.save();
      ctx.strokeStyle = c.text;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.ellipse(pEye.x, pEye.y, 18, 10, 0, 0, Math.PI * 2);
      ctx.stroke();
      const irisGrad = ctx.createRadialGradient(pEye.x - 1.5, pEye.y - 1.5, 1, pEye.x, pEye.y, 6);
      irisGrad.addColorStop(0, '#67e8f9');
      irisGrad.addColorStop(1, '#0891b2');
      ctx.fillStyle = irisGrad;
      ctx.beginPath();
      ctx.arc(pEye.x, pEye.y, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(pEye.x, pEye.y, 2.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      lab.queueLabel(`Gözlemci (n = ${fmt(st.nObs, 2)})`, 2.2, 2.35, { color: c.textMuted });
      lab.queueLabel(`${med.name} (n = ${fmt(med.n, 2)})`, -3.6, -0.45, { color: med.stroke });
      lab.queueLabel(sameDepth ? 'Görüntü cisimle aynı derinlikte' : 'Gerçek cisim', 1.25, -st.hReal, { color: PALETTE.amber });
      if (!sameDepth) lab.queueLabel('Görünür konum', -1.45, -hApp, { color: PALETTE.violet });
    },
    measure(st) {
      const med = DEPTH_MEDIA[st.medium] || DEPTH_MEDIA.water;
      const hApp = st.hReal * (st.nObs / med.n);
      const shift = st.hReal - hApp;
      return {
        metrics: [
          { label: 'Görünür Derinlik', value: fmt(hApp, 2), unit: 'm' },
          { label: 'Gerçek Derinlik', value: fmt(st.hReal, 2), unit: 'm' },
          { label: 'Düşey Kayma', value: fmt(shift, 2), unit: 'm' },
          { label: 'Ortam İndisi', value: fmt(med.n, 2), unit: '' }
        ],
        headers: ['Ortam', 'n_ortam', 'n_göz', 'h_gerçek (m)', 'h_görünür (m)'],
        row: [med.name, fmt(med.n, 2), fmt(st.nObs, 2), fmt(st.hReal, 2), fmt(hApp, 2)],
        plot: {
          title: 'Görünür Derinlik – İndis',
          xLabel: 'n_ortam',
          yLabel: 'Derinlik (m)',
          xMin: 1.0,
          xMax: 2.6,
          yMin: 0,
          yMax: st.hReal * Math.max(1.15, st.nObs * 1.1),
          color: PALETTE.violet,
          curveFn: (nx) => st.hReal * (st.nObs / Math.max(0.5, nx)),
          point: { x: med.n, y: hApp }
        }
      };
    }
  },

  /* =========================================================================
   * FİZ.11.3.7 — Fiber Optik Kablo ve Tam Yansıma
   * ========================================================================= */
  {
    code: 'FİZ.11.3.7',
    grade: 11,
    theme: 'Optik',
    mode: '2d',
    supports3D: true,
    title: 'Fiber Optik Kablo ve Tam Yansıma',
    skill: 'Sınır Açısı ve İletim Analizi',
    outcome: 'Çekirdek kırıcılık indisi kabuk indisinden büyük olan fiber optik kabloda ışığın tam yansıma ile kayıpsız iletimini analiz eder.',
    context: 'Yüksek hızlı fiber optik internet kablolarında ve tıbbi endoskoplarda lazer sinyali iletimi.',
    steps: [
      'Giriş açısını küçük tutarak ışının çekirdek-kabuk sınırına sınır açısından büyük açıyla çarpıp çoklu tam yansımayla iletildiğini gözlemle.',
      'Giriş açısını artırarak duvar gelme açısı sınır açısının altına düştüğünde ışının kabuğa kaçtığını ve sinyal kaybı oluştuğunu incele.',
      'Çekirdek indisini artırıp kabuk indisini azaltarak sayısal açıklığın nasıl genişlediğini doğrula.'
    ],
    misconception: 'Fiber optik kablonun iç duvarlarının ayna ile kaplandığı sanılır. Oysa yansıma metal kaplamadan değil, çekirdek indisinin kabuk indisinden büyük olmasından doğan %100 verimli tam yansımadan kaynaklanır.',
    boundary: 'Basamak indisli, kayıpsız ve sonlu uzunlukta bir fiber modellenir. Sınırda kısmi yansıma ihmal edilir. Duvara ulaşmayan ışın doğrudan alıcıya çıkar.',
    legend: [
      { color: PALETTE.emerald, label: 'Tam Yansıma' },
      { color: PALETTE.red, label: 'Kaçak Işın' },
      { color: PALETTE.cyan, label: 'Çekirdek ve Kabuk' }
    ],
    controls: [
      { id: 'nCore', label: 'Çekirdek İndisi', min: 1.40, max: 1.80, step: 0.02, default: 1.56, unit: '' },
      { id: 'nClad', label: 'Kabuk İndisi', min: 1.10, max: 1.54, step: 0.02, default: 1.36, unit: '' },
      { id: 'alphaIn', label: 'Giriş Açısı', min: 5, max: 60, step: 1, default: 22, unit: '°' }
    ],
    presets: [
      { label: 'Tam Yansıma', values: { nCore: 1.56, nClad: 1.36, alphaIn: 22 } },
      { label: 'Sinyal Kaçağı', values: { nCore: 1.50, nClad: 1.44, alphaIn: 45 } },
      { label: 'Geniş Açıklık', values: { nCore: 1.76, nClad: 1.24, alphaIn: 40 } }
    ],
    probe: {
      question: 'Bir fiber optik kabloda lazer ışınının çekirdek içinde tam iç yansımayla ilerleyebilmesi için hangi koşul mutlaka sağlanmalıdır?',
      options: [
        'n_çekirdek < n_kabuk ve duvar gelme açısı θ < θ_c',
        'n_çekirdek > n_kabuk ve duvar gelme açısı θ > θ_c',
        'n_çekirdek = n_kabuk',
        'Işın duvara tam dik (θ = 0°) gelmelidir'
      ],
      correct: 1,
      explanation: 'Tam yansıma yalnızca ışın daha yoğun ortamdan daha az yoğun ortama geçerken ve gelme açısı sınır açısından büyük olduğunda gerçekleşir.'
    },
    init(st) {
      st.pulseT = 0;
    },
    update(st, dt) {
      st.pulseT = ((st.pulseT || 0) + dt * 0.65) % 1000;
    },
    render2D(lab, st) {
      lab.setView(-0.25, 0, 13.7, '', 6);
      const ctx = lab.ctx;
      const xStart = -3.8;
      const xEnd = xStart + FIBER_LENGTH;
      const coreH = FIBER_CORE_RADIUS;
      const cladH = 1.55;

      // Optical bench rail + fiber cradle mounts under fiber optic assembly
      lab.drawLabBench(-2.25, -5.6, 5.8, { thickness: 0.32, ticks: true });
      drawOpticalBenchMountB(lab, -1.8, -cladH, -2.25, { stemW: 6, riderW: 26 });
      drawOpticalBenchMountB(lab, 3.0, -cladH, -2.25, { stemW: 6, riderW: 26 });

      // Cylindrical borosilicate fiber optic core & protective anodized cladding
      const pCladTL = lab.toScreen(xStart, cladH);
      const pCladBR = lab.toScreen(xEnd, -cladH);
      const pCoreTL = lab.toScreen(xStart, coreH);
      const pCoreBR = lab.toScreen(xEnd, -coreH);
      const cladW = pCladBR.x - pCladTL.x;
      const cladPxH = pCladBR.y - pCladTL.y;
      const coreW = pCoreBR.x - pCoreTL.x;
      const corePxH = pCoreBR.y - pCoreTL.y;
      ctx.save();
      const cladGrad = ctx.createLinearGradient(0, pCladTL.y, 0, pCladBR.y);
      cladGrad.addColorStop(0, 'rgba(71, 85, 105, 0.44)');
      cladGrad.addColorStop(0.5, 'rgba(30, 41, 59, 0.24)');
      cladGrad.addColorStop(1, 'rgba(71, 85, 105, 0.46)');
      ctx.fillStyle = cladGrad;
      ctx.fillRect(pCladTL.x, pCladTL.y, cladW, cladPxH);
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.45)';
      ctx.lineWidth = 1.6;
      ctx.strokeRect(pCladTL.x, pCladTL.y, cladW, cladPxH);

      const coreGrad = ctx.createLinearGradient(0, pCoreTL.y, 0, pCoreBR.y);
      coreGrad.addColorStop(0, 'rgba(34, 211, 238, 0.28)');
      coreGrad.addColorStop(0.28, 'rgba(165, 243, 252, 0.08)');
      coreGrad.addColorStop(0.72, 'rgba(6, 182, 212, 0.14)');
      coreGrad.addColorStop(1, 'rgba(34, 211, 238, 0.26)');
      ctx.fillStyle = coreGrad;
      ctx.fillRect(pCoreTL.x, pCoreTL.y, coreW, corePxH);
      ctx.strokeStyle = PALETTE.cyan;
      ctx.lineWidth = 2.2;
      ctx.strokeRect(pCoreTL.x, pCoreTL.y, coreW, corePxH);

      // Translucent emerald Acceptance Cone (±α_max = ±arcsin(NA)) at fiber entrance
      const na = st.nCore > st.nClad ? Math.sqrt(st.nCore * st.nCore - st.nClad * st.nClad) : 0;
      const alphaMaxRad = Math.asin(Math.min(1, na));
      if (alphaMaxRad > 0.04) {
        const pEnt = lab.toScreen(xStart, 0);
        const coneLen = 1.85 * lab.scale;
        const cGrad = ctx.createRadialGradient(pEnt.x, pEnt.y, 6, pEnt.x, pEnt.y, coneLen);
        cGrad.addColorStop(0, 'rgba(16, 185, 129, 0.24)');
        cGrad.addColorStop(1, 'rgba(16, 185, 129, 0.02)');
        ctx.fillStyle = cGrad;
        ctx.beginPath();
        ctx.moveTo(pEnt.x, pEnt.y);
        ctx.arc(pEnt.x, pEnt.y, coneLen, Math.PI - alphaMaxRad, Math.PI + alphaMaxRad);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = 'rgba(16, 185, 129, 0.45)';
        ctx.setLineDash([4, 4]);
        ctx.lineWidth = 1.2;
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // Machined SMA entry coupler collar at left facet + optical photodetector receiver at right facet
      const collarGrad = ctx.createLinearGradient(pCladTL.x - 10, pCladTL.y, pCladTL.x + 8, pCladBR.y);
      collarGrad.addColorStop(0, '#475569');
      collarGrad.addColorStop(0.5, '#1e293b');
      collarGrad.addColorStop(1, '#0f172a');
      ctx.fillStyle = collarGrad;
      ctx.fillRect(pCladTL.x - 8, pCladTL.y - 4, 12, cladPxH + 8);
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.55)';
      ctx.lineWidth = 1.2;
      ctx.strokeRect(pCladTL.x - 8, pCladTL.y - 4, 12, cladPxH + 8);

      // Right-end optical receiver module with glowing signal LED
      ctx.fillStyle = collarGrad;
      ctx.beginPath();
      ctx.roundRect(pCladBR.x - 2, pCladTL.y - 4, 24, cladPxH + 8, [0, 5, 5, 0]);
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      // Entry refraction from air (n=1) into core (n1) at (xStart, 0)
      const { entry: radIn, slope, wall: wallSnell, reachesEnd, status } = fiberOptics(st);
      const rayColor = reachesEnd ? PALETTE.emerald : PALETTE.red;

      // Receiver signal LED indicator
      const pLed = lab.toScreen(xEnd + 0.16, 0);
      ctx.save();
      ctx.fillStyle = rayColor;
      ctx.beginPath();
      ctx.arc(pLed.x, pLed.y, 5, 0, Math.PI * 2);
      ctx.fill();
      if (reachesEnd) {
        const lGlow = ctx.createRadialGradient(pLed.x, pLed.y, 2, pLed.x, pLed.y, 16);
        lGlow.addColorStop(0, 'rgba(16, 185, 129, 0.72)');
        lGlow.addColorStop(1, 'rgba(16, 185, 129, 0)');
        ctx.fillStyle = lGlow;
        ctx.beginPath();
        ctx.arc(pLed.x, pLed.y, 16, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // Incoming ray in air + anodized laser diode emitter housing
      const incLen = 1.85;
      const laserX = xStart - incLen * Math.cos(radIn);
      const laserY = -incLen * Math.sin(radIn);
      lab.drawLightRay(laserX, laserY, xStart, 0, { color: PALETTE.amber });
      lab.drawLaserHousing(laserX, laserY, radIn, PALETTE.amber);

      // Interactive drag handle on laser housing to sweep entry angle alphaIn
      lab.registerHandle('fiber_laser', laserX, laserY, (wx, wy) => {
        const ang = rad2deg(Math.atan2(-wy, Math.max(0.2, xStart - wx)));
        st.alphaIn = Math.round(clamp(ang, 5, 60));
        if (st.syncUI) st.syncUI();
      }, { radius: 18, color: PALETTE.amber, hint: 'Giriş Açısı (α)' });

      // Propagate ray inside core + collect vertices for animated optical signal pulses
      let cx = xStart;
      let cy = 0;
      let dirY = 1;
      const rayPts = [[laserX, laserY], [xStart, 0]];

      for (let bounce = 0; bounce < 10 && cx < xEnd; bounce++) {
        const targetY = dirY > 0 ? coreH : -coreH;
        const dxToWall = Math.abs(targetY - cy) / slope;
        if (cx + dxToWall >= xEnd) {
          const endY = cy + dirY * (xEnd - cx) * slope;
          lab.drawLightRay(cx, cy, xEnd, endY, { color: rayColor });
          rayPts.push([xEnd, endY]);
          break;
        }
        const nx = cx + dxToWall;
        lab.drawLightRay(cx, cy, nx, targetY, { color: rayColor });
        rayPts.push([nx, targetY]);

        // Wall normal dashed line at first bounce point
        if (bounce === 0) {
          const pN1 = lab.toScreen(nx, targetY + 0.55);
          const pN2 = lab.toScreen(nx, targetY - 0.65);
          ctx.save();
          ctx.strokeStyle = lab.colors.axis;
          ctx.setLineDash([4, 3]);
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(pN1.x, pN1.y);
          ctx.lineTo(pN2.x, pN2.y);
          ctx.stroke();
          ctx.restore();
        }

        if (!wallSnell.isTIR) {
          // Ray leaks out into cladding!
          const leakRad = wallSnell.radR != null ? wallSnell.radR : deg2rad(60);
          const leakDx = Math.sin(leakRad) * 1.4;
          const leakDy = dirY * Math.cos(leakRad) * 1.4;
          lab.drawLightRay(nx, targetY, nx + leakDx, targetY + leakDy, { color: PALETTE.red });
          lab.queueLabel('Kaçak Işın', nx + leakDx * 0.6, targetY + dirY * 0.95, { color: PALETTE.red });
          break;
        }
        cx = nx;
        cy = targetY;
        dirY = -dirY;
      }

      // Animated luminous optical data pulses flowing along the TIR ray path
      if (rayPts.length >= 2) {
        let totalLen = 0;
        const segLens = [];
        for (let i = 0; i < rayPts.length - 1; i++) {
          const l = Math.hypot(rayPts[i + 1][0] - rayPts[i][0], rayPts[i + 1][1] - rayPts[i][1]);
          segLens.push(l);
          totalLen += l;
        }
        if (totalLen > 1e-4) {
          ctx.save();
          for (let p = 0; p < 5; p++) {
            let d = (((Number(st.pulseT || 0) + p / 5) % 1) + 1) % 1 * totalLen;
            for (let i = 0; i < segLens.length; i++) {
              if (d <= segLens[i] || i === segLens.length - 1) {
                const frac = segLens[i] > 1e-6 ? clamp(d / segLens[i], 0, 1) : 0;
                const px = rayPts[i][0] + (rayPts[i + 1][0] - rayPts[i][0]) * frac;
                const py = rayPts[i][1] + (rayPts[i + 1][1] - rayPts[i][1]) * frac;
                const sp = lab.toScreen(px, py);
                ctx.fillStyle = '#ffffff';
                ctx.globalAlpha = 0.92;
                ctx.beginPath();
                ctx.arc(sp.x, sp.y, 4.2, 0, Math.PI * 2);
                ctx.fill();
                ctx.fillStyle = rayColor;
                ctx.globalAlpha = 0.38;
                ctx.beginPath();
                ctx.arc(sp.x, sp.y, 9.5, 0, Math.PI * 2);
                ctx.fill();
                break;
              }
              d -= segLens[i];
            }
          }
          ctx.restore();
        }
      }

      lab.queueLabel(`Çekirdek (n₁ = ${fmt(st.nCore, 2)})`, 0.7, 0.25, { color: PALETTE.cyan });
      lab.queueLabel(`Kabuk (n₂ = ${fmt(st.nClad, 2)})`, 0.7, -cladH - 0.35, { color: PALETTE.slate });
      lab.queueLabel(status, 0.7, cladH + 0.55, { color: rayColor });
    },
    measure(st) {
      const { incidence, wall, reachesWall, status } = fiberOptics(st);
      const critDeg = wall.criticalDeg;
      const valid = critDeg !== null;
      const na = valid ? Math.sqrt(st.nCore * st.nCore - st.nClad * st.nClad) : 0;
      return {
        metrics: [
          { label: 'Sınır Açısı', value: valid ? fmt(critDeg, 1) : 'Yok', unit: valid ? '°' : '' },
          { label: 'Duvar Açısı', value: reachesWall ? fmt(incidence, 1) : 'Temas yok', unit: reachesWall ? '°' : '' },
          { label: 'Sayısal Açıklık', value: fmt(na, 2), unit: '' },
          { label: 'İletim', value: status, unit: '' }
        ],
        headers: ['n₁', 'n₂', 'α_giriş (°)', 'θ_duvar (°)', 'θ_s (°)', 'İletim'],
        row: [fmt(st.nCore, 2), fmt(st.nClad, 2), fmt(st.alphaIn, 0), reachesWall ? fmt(incidence, 1) : '—', valid ? fmt(critDeg, 1) : '—', status],
        plot: {
          title: 'Sınır Açısı – Çekirdek İndisi',
          xLabel: 'n₁',
          yLabel: 'Sınır açısı (°)',
          xMin: 1.40,
          xMax: 1.80,
          yMin: 35,
          yMax: 90,
          color: PALETTE.emerald,
          curveFn: (nx) => nx > st.nClad ? rad2deg(Math.asin(st.nClad / nx)) : NaN,
          point: valid ? { x: st.nCore, y: critDeg } : null
        }
      };
    },
    setup3D(vp) {
      const THREE = vp.THREE;
      if (!THREE) return {};
      vp.setCamera([3.55, 3.2, 7.1], [0, 1.12, 0], 1.14);
      const root = vp.simRoot;
      const axis = 1.32;
      addBench(vp, 9.06, 2.64, 0);
      const radius = FIBER_CORE_RADIUS * (6.4 / FIBER_LENGTH);
      const steel = pbrMat(vp, 'darkSteel');
      const copper = pbrMat(vp, 'brass');
      const tube = (rho, material) => {
        const mesh = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(rho, rho, 6.4, 48, 1, true)), material);
        mesh.rotation.z = Math.PI / 2;
        mesh.position.y = axis;
        root.add(mesh);
      };
      tube(radius, vp.track(new THREE.MeshStandardMaterial({ color: 0x39b8d4, transparent: true,
        opacity: 0.15, roughness: 0.18, depthWrite: false, side: THREE.DoubleSide })));
      tube(0.78, vp.track(new THREE.MeshStandardMaterial({ color: 0x718dbe, transparent: true,
        opacity: 0.13, roughness: 0.20, depthWrite: false, side: THREE.DoubleSide })));
      for (const x of [-2.72, 2.72]) {
        const rider = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.34, 0.13, 1.53)), steel);
        rider.position.set(x, 0.067, 0);
        const foot = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.21, 0.46, 0.76)), steel);
        foot.position.set(x, 0.34, 0);
        const clampRing = new THREE.Mesh(vp.track(new THREE.TorusGeometry(0.785, 0.044, 12, 40)), copper);
        clampRing.position.set(x, axis, 0);
        clampRing.rotation.y = Math.PI / 2;
        root.add(rider, foot, clampRing);
      }
      const rail = new THREE.Mesh(vp.track(new THREE.BoxGeometry(8.6, 0.055, 0.48)), steel);
      rail.position.set(0, 0.0275, 0);
      const receiverMaterial = vp.track(new THREE.MeshStandardMaterial({
        color: 0x0f5b57, roughness: 0.35, emissive: 0x33ddae, emissiveIntensity: 0
      }));
      const receiver = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.67, 0.67, 0.12, 40)), receiverMaterial);
      receiver.rotation.z = Math.PI / 2;
      receiver.position.set(3.26, axis, 0);
      addOpticalPost(vp, root, 3.39, 0.055, 0, axis - 0.65);
      const source = addOpticalLantern(vp, root, -4.0, axis - 0.21, 0, 0xcff9ff).group;
      const sourceStand = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.10, 1, 0.12)), steel);
      const sourcePlate = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.48, 0.09, 0.62)), steel);
      root.add(rail, receiver, sourceStand, sourcePlate);
      const beamGeo = vp.track(new THREE.CylinderGeometry(0.015, 0.015, 1, 9));
      const incoming = new THREE.Mesh(beamGeo, vp.track(new THREE.MeshBasicMaterial({ color: 0xb7f2fc })));
      const material = vp.track(new THREE.MeshBasicMaterial({ color: 0x20dbab }));
      const beams = Array.from({ length: 10 }, () => new THREE.Mesh(beamGeo, material));
      const pulseGeo = vp.track(new THREE.SphereGeometry(0.044, 12, 10));
      const pulses = Array.from({ length: 4 }, () => new THREE.Mesh(pulseGeo, vp.track(new THREE.MeshBasicMaterial({ color: 0xeafeff }))));
      root.add(incoming, ...beams, ...pulses);
      const readout = addInstrumentDisplay(vp, root, [0.68, 2.47, 0.1], 2.54, 0.69);
      return { axis, radius, receiverMaterial, source, sourceStand, sourcePlate, material, incoming, beams, pulses, readout };
    },
    update3D(vp, ctx, st) {
      if (!ctx?.beams) return;
      const { slope, wall, reachesEnd, entry, status } = fiberOptics(st);
      const { axis, radius } = ctx;
      ctx.material.color.setHex(reachesEnd ? 0x0fcc9c : 0xff594b);
      ctx.receiverMaterial.emissiveIntensity = reachesEnd ? 0.50 : 0;
      const inputX = -3.2 - 0.79 * Math.cos(entry);
      const inputY = axis - 0.79 * Math.sin(entry);
      ctx.source.rotation.z = entry;
      ctx.source.position.set(inputX - 0.25 * Math.cos(entry), inputY - 0.25 * Math.sin(entry), 0);
      ctx.sourceStand.scale.y = Math.max(0.05, ctx.source.position.y - 0.09);
      ctx.sourceStand.position.set(ctx.source.position.x, (ctx.source.position.y + 0.09) / 2, 0);
      ctx.sourcePlate.position.set(ctx.source.position.x, 0.084, 0);
      orientCylinderSegment(vp.THREE, ctx.incoming, inputX, inputY, 0, -3.2, axis, 0);
      let x = -3.2;
      let y = axis;
      let sign = 1;
      const points = [[x, y]];
      for (let i = 0; i < 8; i++) {
        const wallY = axis + sign * radius;
        const advance = Math.abs(wallY - y) / Math.max(1e-8, slope);
        if (x + advance >= 3.2) {
          points.push([3.2, y + sign * (3.2 - x) * slope]);
          break;
        }
        x += advance;
        y = wallY;
        points.push([x, y]);
        if (!wall.isTIR) {
          points.push([Math.min(3.2, x + Math.sin(wall.radR)), y + sign * Math.cos(wall.radR)]);
          break;
        }
        sign *= -1;
      }
      let pathLength = 0;
      const spans = [];
      ctx.beams.forEach((beam, i) => {
        const b = points[i + 1];
        beam.visible = Boolean(b);
        if (!b) return;
        const a = points[i];
        orientCylinderSegment(vp.THREE, beam, ...a, 0, ...b, 0);
        const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
        spans.push({ a, b, start: pathLength, length });
        pathLength += length;
      });
      ctx.pulses.forEach((pulse, i) => {
        const progress = ((st.pulseT || 0) + i / ctx.pulses.length) % 1 * pathLength;
        const segment = spans.find(span => progress < span.start + span.length);
        pulse.visible = Boolean(segment);
        if (!segment) return;
        const { a, b, start, length } = segment;
        const f = (progress - start) / length;
        pulse.position.set(a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, 0.023);
      });
      ctx.readout.paint(status + '|' + st.alphaIn, g => {
        g.font = '700 39px system-ui';
        g.fillStyle = reachesEnd ? '#a9f3d9' : '#ffb4a7';
        g.fillText(status, 20, 58);
        g.font = '640 32px system-ui';
        g.fillStyle = '#d3ebf5';
        g.fillText('Giriş: ' + st.alphaIn + '°   ·   ' + (reachesEnd ? 'Alıcı etkin' : 'Alıcıda sinyal yok'), 20, 115);
      });
    },
    render3D(vp, st) {
      if (!vp._ctx) vp._ctx = this.setup3D(vp, st);
      this.update3D(vp, vp._ctx, st);
    }
  },

  /* =========================================================================
   * FİZ.11.3.8 — Prizmalarda Işığın İzlediği Yol ve Renklere Ayrılma
   * ========================================================================= */
  {
    code: 'FİZ.11.3.8-tayf',
    outcomeCode: 'FİZ.11.3.8',
    grade: 11,
    theme: 'Optik',
    mode: '2d',
    supports3D: true,
    title: 'Prizmada Renk Ayrışması',
    skill: 'Renk Ayrışması ve Tayf',
    outcome: 'Cam prizmanın kırıcılık indisinin dalga boyuna bağlı değişimi nedeniyle beyaz ışığın renklere ayrılmasını ve sapma açısını analiz eder.',
    context: 'Newton\'un prizma deneyi: beyaz ışığın kırmızıdan mora 7 tayf rengine ayrılması.',
    steps: [
      'Beyaz ışığın cam prizmadan geçerken iki kez kırıldığını, en az kırmızının (680 nm) ve en çok morun (405 nm) saptığını gözlemle.',
      'Cam türünü Kurşunlu Cam, Taç Cam ve Kuvars arasında değiştirerek yüksek renk ayrışmalı kurşunlu camda renk yelpazesinin genişlediğini incele.',
      'Gelme açısını değiştirerek en küçük sapma açısı ve prizma içinde tam yansıma koşullarını araştır.'
    ],
    misconception: 'Prizmanın beyaz ışığa yeni renkler eklediği sanılır. Oysa beyaz ışık zaten tüm görünür dalga boylarının bileşimidir; prizma yalnızca dalga boyuna göre farklı açılarda kırarak renkleri ayırır.',
    boundary: 'Işığın dalga boyu küçüldükçe (mavi-mor uca gidildikçe) ortamın kırılma indisinin arttığı renk ayrışması modeli kullanılır.',
    legend: [
      { color: '#f8fafc', label: 'Beyaz Işın' },
      { color: PALETTE.red, label: 'Kırmızı (En Az Sapma)' },
      { color: PALETTE.violet, label: 'Mor (En Çok Sapma)' }
    ],
    controls: [
      { id: 'theta1', label: 'Gelme Açısı', min: 25, max: 75, step: 1, default: 48, unit: '°' },
      { id: 'apexDeg', label: 'Tepe Açısı', min: 45, max: 68, step: 1, default: 60, unit: '°' },
      {
        id: 'glassType',
        type: 'select',
        label: 'Prizma Camı',
        default: 'flint',
        options: [
          { value: 'flint', label: 'Kurşunlu Cam (Yüksek)' },
          { value: 'crown', label: 'Taç Cam (Orta)' },
          { value: 'quartz', label: 'Kuvars (Düşük)' }
        ]
      }
    ],
    presets: [
      { label: 'Newton Deneyi (60°)', values: { theta1: 48, apexDeg: 60, glassType: 'flint' } },
      { label: 'Taç Cam (60°)', values: { theta1: 48, apexDeg: 60, glassType: 'crown' } },
      { label: 'Dar Prizma (48°)', values: { theta1: 42, apexDeg: 48, glassType: 'flint' } }
    ],
    probe: {
      question: 'Cam prizmaya gelen beyaz ışık renklere ayrıldığında kırmızı ve mor ışık için hangisi doğrudur?',
      options: [
        'Kırmızı ışık daha çok kırılır, camdaki hızı daha küçüktür.',
        'Mor ışık daha çok kırılır, çünkü camın kırıcılık indisi kısa dalga boyunda daha büyüktür.',
        'Her iki renk prizmadan aynı açıyla çıkar.',
        'Prizma beyaz ışığı soğurup yeni fotonlar üretir.'
      ],
      correct: 1,
      explanation: 'Camda kırıcılık indisi dalga boyu küçüldükçe artar; mor ışığın kırıcılık indisi kırmızıdan büyüktür. Bu nedenle mor ışık en büyük sapma açısına uğrar.'
    },
    init(st) {
      st.pulseT = 0;
    },
    update(st, dt) {
      st.pulseT = ((st.pulseT || 0) + dt * 0.65) % 1000;
    },
    render2D(lab, st) {
      lab.setView(-0.2, -0.80, 12.7, '', 8.0);
      const ctx = lab.ctx;
      const c = lab.colors;
      const glass = PRISM_GLASS[st.glassType] || PRISM_GLASS.flint;
      const A = deg2rad(st.apexDeg);
      const halfA = A * 0.5;

      // Isosceles prism centered around x = -0.3
      const apexX = -0.3;
      const apexY = 2.0;
      const baseY = -1.7;
      const hP = apexY - baseY;
      const halfBase = hP * Math.tan(halfA);
      const pTop = lab.toScreen(apexX, apexY);
      const pBL = lab.toScreen(apexX - halfBase, baseY);
      const pBR = lab.toScreen(apexX + halfBase, baseY);

      // Receiver and source sit on the same rail below the possible beam paths.
      const railY = -4.05;
      const scrX = 3.6;
      const screenTop = 1.20;
      const screenBottom = -3.47;
      lab.drawLabBench(railY, -5.95, 5.45, { thickness: 0.32, ticks: true, material: 'steel' });
      drawOpticalBenchMountB(lab, apexX, baseY - 0.18, railY);
      drawOpticalBenchMountB(lab, scrX + 0.13, screenBottom, railY, { stemW: 8, riderW: 28 });
      const pedTL = lab.toScreen(apexX - halfBase * 1.06, baseY);
      const pedBR = lab.toScreen(apexX + halfBase * 1.06, baseY - 0.18);
      ctx.save();
      const pedGrad = ctx.createLinearGradient(pedTL.x, 0, pedBR.x, 0);
      pedGrad.addColorStop(0, '#334155');
      pedGrad.addColorStop(0.5, '#64748b');
      pedGrad.addColorStop(1, '#1e293b');
      ctx.fillStyle = pedGrad;
      ctx.fillRect(pedTL.x, pedTL.y, pedBR.x - pedTL.x, pedBR.y - pedTL.y);

      // Crown/Flint optical glass prism with multi-stop facet sheen & caustic rim
      const prismGrad = ctx.createLinearGradient(pBL.x, pTop.y, pBR.x, pBR.y);
      prismGrad.addColorStop(0, 'rgba(186, 230, 253, 0.32)');
      prismGrad.addColorStop(0.45, c.glassFill);
      prismGrad.addColorStop(1, 'rgba(56, 189, 248, 0.16)');
      ctx.fillStyle = prismGrad;
      ctx.strokeStyle = c.glassStroke;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(pTop.x, pTop.y);
      ctx.lineTo(pBL.x, pBL.y);
      ctx.lineTo(pBR.x, pBR.y);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Inner crystal bevel highlight along left incidence edge
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.42)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(pTop.x, pTop.y + 4);
      ctx.lineTo(pBL.x + 5, pBL.y - 3);
      ctx.stroke();
      ctx.restore();

      // Entry point on left face at mid-height
      const hit1X = apexX - halfBase * 0.48;
      const hit1Y = apexY - hP * 0.48;
      // Outward normal of left face: angle = π - halfA
      const norm1Ang = Math.PI - halfA;
      const rad1 = deg2rad(st.theta1);
      // Incoming beam approaches from angle norm1Ang + rad1 (from below-left)
      const inDirAng = norm1Ang + rad1;
      const srcX = hit1X + Math.cos(inDirAng) * 3.4;
      const srcY = hit1Y + Math.sin(inDirAng) * 3.4;
      drawOpticalBenchMountB(lab, srcX - 0.36, srcY - 0.10, railY, { stemW: 5, riderW: 22 });
      lab.drawLightRay(srcX, srcY, hit1X, hit1Y, { color: lab.isDark ? '#f8fafc' : '#334155' });
      lab.drawLaserHousing(srcX, srcY, Math.atan2(hit1Y - srcY, hit1X - srcX), '#f8fafc', clamp(lab.scale * 0.04, 0.58, 1));

      // Dashed normal at entry face + incidence angle arc θ₁
      const n1A = lab.toScreen(hit1X + Math.cos(norm1Ang) * 1.35, hit1Y + Math.sin(norm1Ang) * 1.35);
      const n1B = lab.toScreen(hit1X - Math.cos(norm1Ang) * 0.95, hit1Y - Math.sin(norm1Ang) * 0.95);
      ctx.save();
      ctx.strokeStyle = c.axis;
      ctx.setLineDash([4, 4]);
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(n1A.x, n1A.y);
      ctx.lineTo(n1B.x, n1B.y);
      ctx.stroke();
      ctx.restore();
      lab.drawAngleArc(hit1X, hit1Y, 0.95, norm1Ang, norm1Ang + rad1, 'θ₁', PALETTE.amber);

      // Interactive drag handle on white light emitter to sweep θ₁
      lab.registerHandle('prism_beam', srcX, srcY, (wx, wy) => {
        const ang = Math.atan2(wy - hit1Y, wx - hit1X);
        let diff = rad2deg(ang - norm1Ang);
        if (diff < -180) diff += 360;
        if (diff > 180) diff -= 360;
        st.theta1 = Math.round(clamp(diff, 25, 75));
        if (st.syncUI) st.syncUI();
      }, { radius: 18, color: PALETTE.amber, hint: 'Gelme Açısı (θ₁)' });

      // The marked line is the receiving face, not the center of the housing.
      const pScrT = lab.toScreen(scrX, screenTop);
      const pScrB = lab.toScreen(scrX, screenBottom);
      const screenWidth = clamp(lab.scale * 0.26, 6, 14);
      ctx.save();
      ctx.fillStyle = '#223345';
      ctx.strokeStyle = '#748b9b';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(pScrT.x, pScrT.y, screenWidth, pScrB.y - pScrT.y, 3);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = '#d6e2e7';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(pScrT.x, pScrT.y + 3);
      ctx.lineTo(pScrT.x, pScrB.y - 3);
      ctx.stroke();
      ctx.restore();

      // Right face line passes through (apexX, apexY) with direction (sin(halfA), -cos(halfA))
      const rfDx = Math.sin(halfA);
      const rfDy = -Math.cos(halfA);
      const norm2Ang = halfA; // outward normal of right face

      // Trace 7 visible wavelengths + smooth volumetric rainbow fan & screen band
      const exitPts = [];
      for (const nm of SPECTRUM_NM) {
        const lamUm = nm * 1e-3;
        const n = glass.A + glass.B / (lamUm * lamUm);
        const r1 = Math.asin(clamp(Math.sin(rad1) / n, -0.99, 0.99));
        // Ray direction inside prism: opposite of norm1Ang rotated by +r1
        const inPrismAng = (norm1Ang - Math.PI) + r1;
        const dx = Math.cos(inPrismAng);
        const dy = Math.sin(inPrismAng);

        // Intersect internal ray with right face
        const denom = dx * rfDy - dy * rfDx;
        if (Math.abs(denom) < 1e-5) continue;
        const tRay = ((apexX - hit1X) * rfDy - (apexY - hit1Y) * rfDx) / denom;
        const hit2X = hit1X + dx * tRay;
        const hit2Y = hit1Y + dy * tRay;
        const col = wavelengthToColor(nm);
        lab.drawLightRay(hit1X, hit1Y, hit2X, hit2Y, { color: col, chevron: false });

        const r2 = A - r1;
        const sinT2 = n * Math.sin(r2);
        if (Math.abs(sinT2) <= 1 + 1e-12) {
          const theta2 = Math.asin(clamp(sinT2, -1, 1));
          const outAng = norm2Ang - theta2;
          const cosO = Math.cos(outAng);
          const sinO = Math.sin(outAng);
          const distToScr = cosO > 1e-5 ? (scrX - hit2X) / cosO : -1;
          const hitY = hit2Y + sinO * distToScr;
          const hitsScreen = distToScr > 0 && hitY >= screenBottom && hitY <= screenTop;
          const endpoint = hitsScreen ? { x: scrX, y: hitY } : clipRaySeg(
            hit2X, hit2Y, hit2X + cosO * 10, hit2Y + sinO * 10, -5.9, 5.5, railY + 0.05, 2.85
          );
          const { x: ex, y: ey } = endpoint;
          exitPts.push({ h2x: hit2X, h2y: hit2Y, ex, ey, col, hitsScreen });
          lab.drawLightRay(hit2X, hit2Y, ex, ey, {
            color: col,
            chevron: nm === 680 || nm === 405
          });
        } else {
          // Total Internal Reflection (TIR) off the right face back toward the prism base!
          const reflAng = (norm2Ang + Math.PI) + r2;
          const rdx = Math.cos(reflAng);
          const rdy = Math.sin(reflAng);
          const tBase = rdy < -0.05 ? clamp((baseY - hit2Y) / rdy, 0.2, 2.5) : 1.4;
          lab.drawLightRay(hit2X, hit2Y, hit2X + rdx * tBase, hit2Y + rdy * tBase, {
            color: col,
            dashed: true,
            chevron: false
          });
        }
      }

      // Smooth volumetric rainbow dispersion fan + glowing band on projection screen
      if (exitPts.length >= 2) {
        ctx.save();
        ctx.globalCompositeOperation = lab.isDark ? 'screen' : 'multiply';
        for (let i = 0; i < exitPts.length - 1; i++) {
          const a = exitPts[i];
          const b = exitPts[i + 1];
          const pa0 = lab.toScreen(a.h2x, a.h2y);
          const pa1 = lab.toScreen(a.ex, a.ey);
          const pb1 = lab.toScreen(b.ex, b.ey);
          const pb0 = lab.toScreen(b.h2x, b.h2y);
          ctx.fillStyle = a.col;
          ctx.globalAlpha = lab.isDark ? 0.22 : 0.16;
          ctx.beginPath();
          ctx.moveTo(pa0.x, pa0.y);
          ctx.lineTo(pa1.x, pa1.y);
          ctx.lineTo(pb1.x, pb1.y);
          ctx.lineTo(pb0.x, pb0.y);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();

      }

      ctx.save();
      for (const pt of exitPts.filter(point => point.hitsScreen)) {
        const ps = lab.toScreen(scrX, pt.ey);
        ctx.fillStyle = pt.col;
        ctx.fillRect(ps.x, ps.y - 1.5, screenWidth - 1, 3);
      }
      ctx.restore();
      lab.queueLabel(`Prizma (${glass.name})`, apexX, baseY - 0.50, { color: PALETTE.cyan });
      lab.queueLabel('Tayf ekranı', scrX, screenTop + 0.46, { color: PALETTE.violet, size: 11 });
      lab.queueLabel('Beyaz ışık', srcX - 0.20, srcY + 0.57, { color: c.text });
    },
    measure(st) {
      const glass = PRISM_GLASS[st.glassType] || PRISM_GLASS.flint;
      const calcN = (nm) => {
        const u = nm * 1e-3;
        return glass.A + glass.B / (u * u);
      };
      const calcDelta = (nm) => {
        const n = calcN(nm);
        const A = deg2rad(st.apexDeg);
        const t1 = deg2rad(st.theta1);
        const r1 = Math.asin(clamp(Math.sin(t1) / n, -0.99, 0.99));
        const r2 = A - r1;
        const s2 = n * Math.sin(r2);
        if (Math.abs(s2) > 1 + 1e-12) return null;
        return rad2deg(t1 + Math.asin(clamp(s2, -1, 1)) - A);
      };
      const nRed = calcN(680);
      const nViolet = calcN(405);
      const dRed = calcDelta(680);
      const dViolet = calcDelta(405);
      const spread = dRed === null || dViolet === null ? null : Math.abs(dViolet - dRed);
      return {
        metrics: [
          { label: 'Kırmızı Sapma', value: dRed === null ? 'Tam yansıma' : fmt(dRed, 1), unit: dRed === null ? '' : '°' },
          { label: 'Mor Sapma', value: dViolet === null ? 'Tam yansıma' : fmt(dViolet, 1), unit: dViolet === null ? '' : '°' },
          { label: 'Açısal Ayrılma', value: spread === null ? '—' : fmt(spread, 2), unit: spread === null ? '' : '°' },
          { label: 'n_mor / n_kırmızı', value: `${fmt(nViolet, 3)} / ${fmt(nRed, 3)}`, unit: '' }
        ],
        headers: ['Cam', 'θ₁ (°)', 'δ_K (°)', 'δ_M (°)', 'Δδ (°)'],
        row: [glass.name, fmt(st.theta1, 0), dRed === null ? '—' : fmt(dRed, 1), dViolet === null ? '—' : fmt(dViolet, 1), spread === null ? '—' : fmt(spread, 2)],
        plot: {
          title: 'Kırıcılık İndisi – Dalga Boyu',
          xLabel: 'λ (nm)',
          yLabel: 'Kırıcılık indisi',
          xMin: 400,
          xMax: 700,
          yMin: glass.A,
          yMax: calcN(400) + 0.02,
          color: PALETTE.violet,
          curveFn: calcN,
          point: { x: 535, y: calcN(535) }
        }
      };
    },
    setup3D(vp) {
      const THREE = vp.THREE;
      if (!THREE) return {};
      vp.setCamera([-1.8, 3.8, 7.9], [0, 1.46, 0], 1.14);
      const root = vp.simRoot;
      addBench(vp, 7.10, 2.7, 0);
      const toRig = (x, y) => [x * 0.60, (y + 4.05) * 0.60 + 0.14, 0];
      const makeBox = (width, height, depth, material, position) => {
        const mesh = new THREE.Mesh(vp.track(new THREE.BoxGeometry(width, height, depth)), material);
        mesh.position.fromArray(position);
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        root.add(mesh);
        return mesh;
      };
      makeBox(6.9, 0.13, 0.52, pbrMat(vp, 'darkSteel'), [0, 0.065, 0]);
      for (const z of [-0.20, 0.20]) {
        makeBox(6.8, 0.025, 0.042, pbrMat(vp, 'steel'), [0, 0.14, z]);
      }
      const apex = [-0.3, 2.0];
      const baseY = -1.7;
      const centerX = toRig(apex[0], baseY)[0];
      const baseHeight = toRig(apex[0], baseY)[1];
      addOpticalPost(vp, root, centerX, 0.14, 0, baseHeight - 0.19);
      const saddle = makeBox(2.8, 0.13, 0.75, pbrMat(vp, 'darkSteel'), [centerX, baseHeight - 0.065, 0]);
      const shape = new THREE.Shape();
      shape.moveTo(-1, 0);
      shape.lineTo(1, 0);
      shape.lineTo(0, (apex[1] - baseY) * 0.6);
      shape.closePath();
      const prismGeo = vp.track(new THREE.ExtrudeGeometry(shape, { depth: 0.56, bevelEnabled: false }));
      prismGeo.translate(0, 0, -0.28);
      const glass = new THREE.Mesh(prismGeo, vp.track(new THREE.MeshStandardMaterial({
        color: 0x68cce3, transparent: true, opacity: 0.28, roughness: 0.18, depthWrite: false
      })));
      const edges = new THREE.LineSegments(vp.track(new THREE.EdgesGeometry(prismGeo)),
        vp.track(new THREE.LineBasicMaterial({ color: 0x197f9c })));
      const prism = new THREE.Group();
      prism.position.set(centerX, baseHeight, 0);
      prism.add(glass, edges);
      root.add(prism);

      const screenX = 3.6;
      const screenBottom = -3.47;
      const screenTop = 1.20;
      const [sx, sy] = toRig(screenX, (screenBottom + screenTop) / 2);
      const screenHeight = (screenTop - screenBottom) * 0.60;
      makeBox(0.12, screenHeight + 0.12, 0.95, pbrMat(vp, 'darkSteel'), [sx + 0.075, sy, 0]);
      makeBox(0.014, screenHeight, 0.81, pbrMat(vp, 'ceramic'), [sx + 0.007, sy, 0]);
      addOpticalPost(vp, root, sx, 0.14, 0, toRig(screenX, screenBottom)[1] - 0.14);
      const source = addOpticalLantern(vp, root, -2.3, 1.2, 0, 0xffffff).group;
      const sourceStem = makeBox(0.09, 1, 0.10, pbrMat(vp, 'steel'), [-2.3, 0.60, 0]);
      const sourceFoot = makeBox(0.42, 0.08, 0.40, pbrMat(vp, 'castIron'), [-2.3, 0.18, 0]);
      const beamGeo = vp.track(new THREE.CylinderGeometry(0.012, 0.012, 1, 10));
      const spotGeo = vp.track(new THREE.SphereGeometry(0.040, 12, 8));
      const makeRay = material => {
        const ray = new THREE.Mesh(beamGeo, material);
        root.add(ray);
        return ray;
      };
      const incident = makeRay(vp.track(new THREE.MeshBasicMaterial({ color: 0xfef5da })));
      const spectrum = SPECTRUM_NM.map(nm => {
        const color = wavelengthToHex(nm);
        const material = vp.track(new THREE.MeshBasicMaterial({ color }));
        const spot = new THREE.Mesh(spotGeo, material);
        spot.scale.set(0.6, 1.0, 3.0);
        root.add(spot);
        return { nm, internal: makeRay(material), outgoing: makeRay(material), spot };
      });
      const readout = addInstrumentDisplay(vp, root, [2.18, 3.56, 0.22], 1.8, 0.52);
      return { toRig, apex, baseY, prism, saddle, screenX, screenBottom, screenTop,
        source, sourceStem, sourceFoot, incident, spectrum, readout };
    },
    update3D(vp, ctx, st) {
      if (!ctx?.spectrum) return;
      const { apex, baseY, toRig, screenX, screenBottom, screenTop } = ctx;
      const A = deg2rad(st.apexDeg);
      const halfA = A * 0.5;
      const incidence = deg2rad(st.theta1);
      const material = PRISM_GLASS[st.glassType] || PRISM_GLASS.flint;
      const halfBase = (apex[1] - baseY) * Math.tan(halfA);
      ctx.prism.scale.x = halfBase * 0.60;
      ctx.saddle.scale.x = (2 * halfBase * 0.60 + 0.14) / 2.8;

      const entry = [apex[0] - halfBase * 0.48, apex[1] - (apex[1] - baseY) * 0.48];
      const sourceAngle = Math.PI - halfA + incidence;
      const source = [entry[0] + Math.cos(sourceAngle) * 3.4, entry[1] + Math.sin(sourceAngle) * 3.4];
      const [sourceX, sourceY] = toRig(...source);
      ctx.source.rotation.z = sourceAngle - Math.PI;
      ctx.source.position.set(sourceX + Math.cos(sourceAngle) * 0.25, sourceY + Math.sin(sourceAngle) * 0.25, 0);
      ctx.sourceStem.position.set(ctx.source.position.x, (ctx.source.position.y + 0.22) / 2, 0);
      ctx.sourceStem.scale.y = Math.max(0.05, ctx.source.position.y - 0.22);
      ctx.sourceFoot.position.x = ctx.source.position.x;
      const setRay = (ray, a, b) => orientCylinderSegment(vp.THREE, ray, ...toRig(...a), ...toRig(...b));
      setRay(ctx.incident, source, entry);

      const face = [Math.sin(halfA), -Math.cos(halfA)];
      let hits = 0;
      let reflections = 0;
      for (const ray of ctx.spectrum) {
        const n = material.A + material.B / (ray.nm * 1e-3) ** 2;
        const r = Math.asin(clamp(Math.sin(incidence) / n, -0.99, 0.99));
        const d = [Math.cos(r - halfA), Math.sin(r - halfA)];
        const cross = d[0] * face[1] - d[1] * face[0];
        const travel = ((apex[0] - entry[0]) * face[1] - (apex[1] - entry[1]) * face[0]) / cross;
        const exit = [entry[0] + d[0] * travel, entry[1] + d[1] * travel];
        setRay(ray.internal, entry, exit);
        const sinExit = n * Math.sin(A - r);
        let end;
        let hitsScreen = false;
        if (Math.abs(sinExit) <= 1 + 1e-12) {
          const angle = halfA - Math.asin(clamp(sinExit, -1, 1));
          const dx = Math.cos(angle);
          const dy = Math.sin(angle);
          const reach = dx > 1e-6 ? (screenX - exit[0]) / dx : -1;
          const screenY = exit[1] + dy * reach;
          hitsScreen = reach > 0 && screenY >= screenBottom && screenY <= screenTop;
          end = hitsScreen ? { x: screenX, y: screenY }
            : clipRaySeg(...exit, exit[0] + dx * 10, exit[1] + dy * 10, -5.85, 5.55, -3.95, 2.80);
        } else {
          reflections++;
          const angle = halfA + Math.PI + (A - r);
          const dx = Math.cos(angle);
          const dy = Math.sin(angle);
          const toBase = dy < -0.05 ? clamp((baseY - exit[1]) / dy, 0.2, 2.5) : 1.4;
          end = { x: exit[0] + dx * toBase, y: exit[1] + dy * toBase };
        }
        setRay(ray.outgoing, exit, [end.x, end.y]);
        ray.spot.visible = hitsScreen;
        if (hitsScreen) {
          hits++;
          ray.spot.position.fromArray(toRig(end.x, end.y));
          ray.spot.position.x -= 0.020;
        }
      }
      ctx.readout.paint(st.glassType + '|' + hits + '|' + reflections, g => {
        g.font = '700 37px system-ui';
        g.fillStyle = '#e1f4f7';
        g.fillText(material.name, 20, 54);
        g.font = '600 26px system-ui';
        g.fillStyle = '#b3dce3';
        g.fillText(`Ekrana ulaşan: ${hits}/7   Tam yansıma: ${reflections}`, 20, 106);
      });
    },
    render3D(vp, st) {
      if (!vp._ctx) vp._ctx = this.setup3D(vp, st);
      this.update3D(vp, vp._ctx, st);
    }
  },

  /* =========================================================================
   * FİZ.11.3.10 — Merceklerde Görüntü Oluşumu ve Büyüteç
   * ========================================================================= */
  {
    code: 'FİZ.11.3.10',
    grade: 11,
    theme: 'Optik',
    mode: '2d',
    title: 'Merceklerde Görüntü ve Büyüteç',
    skill: 'Geometrik Optik Modelleme',
    outcome: 'İnce ve kalın kenarlı merceklerde gerçek ters ve sanal düz (büyüteç) görüntü oluşumunu 3 asal ışınla analiz eder.',
    context: 'Büyüteç (d_o < f), projeksiyon cihazı (f < d_o < 2f) ve miyop gözlüğü (kalın kenarlı mercek) görüntü oluşumu.',
    steps: [
      'İnce kenarlı mercekte cismi odak ile mercek arasına (d_o < f) getirerek büyüteç modunda düz, sanal ve büyütülmüş görüntüyü gözlemle.',
      'Cismi odağın dışına (d_o > f) sürükleyerek merceğin diğer tarafında gerçek ve ters görüntü oluşumunu incele.',
      'Mercek türünü "Kalın Kenarlı" yaparak cismin her konumda daima odak-mercek arasında düz, sanal ve küçük görüntü oluşturduğunu doğrula.'
    ],
    misconception: 'İnce kenarlı merceğin her zaman büyütülmüş ve düz görüntü oluşturduğu sanılır. Oysa düz ve büyütülmüş büyüteç görüntüsü yalnızca cisim odak uzaklığı içindeyken (d_o < f) oluşur.',
    boundary: 'İnce mercek yaklaşımı geçerlidir; mercek kalınlığı ihmal edilir ve asal eksene yakın ışınlar tek odakta toplanır.',
    legend: [
      { color: PALETTE.amber, label: 'Cisim' },
      { color: PALETTE.emerald, label: 'Gerçek Görüntü' },
      { color: PALETTE.violet, label: 'Sanal Görüntü' }
    ],
    controls: [
      {
        id: 'lensType',
        type: 'select',
        label: 'Mercek Türü',
        default: 'convex',
        options: [
          { value: 'convex', label: 'İnce Kenarlı' },
          { value: 'concave', label: 'Kalın Kenarlı' }
        ]
      },
      { id: 'fMag', label: 'Odak Uzaklığı', min: 1.0, max: 2.8, step: 0.2, default: 1.8, unit: 'm' },
      { id: 'dObj', label: 'Cisim Uzaklığı', min: 0.6, max: 5.2, step: 0.1, default: 1.1, unit: 'm' },
      { id: 'hObj', label: 'Cisim Boyu', min: 0.5, max: 1.6, step: 0.1, default: 0.9, unit: 'm' }
    ],
    presets: [
      { label: 'Büyüteç', values: { lensType: 'convex', fMag: 1.8, dObj: 1.1, hObj: 0.9 } },
      { label: 'Gerçek Ters', values: { lensType: 'convex', fMag: 1.6, dObj: 4.0, hObj: 1.2 } },
      { label: 'Kalın Kenarlı', values: { lensType: 'concave', fMag: 1.8, dObj: 3.0, hObj: 1.2 } }
    ],
    probe: {
      question: 'Odak uzaklığı f = 15 cm olan ince kenarlı bir merceği büyüteç olarak kullanmak için cisim merceğe hangi mesafede tutulmalıdır?',
      options: [
        'd_o > 30 cm',
        'd_o = 30 cm',
        '15 cm < d_o < 30 cm',
        'd_o < 15 cm'
      ],
      correct: 3,
      explanation: 'İnce kenarlı mercekte düz, sanal ve büyütülmüş (büyüteç) görüntü yalnızca cisim odak ile mercek arasındayken (15 cm\'den yakında) elde edilir.'
    },
    init(st) {
      st.pulseT = 0;
    },
    update(st, dt) {
      st.pulseT = ((st.pulseT || 0) + dt * 0.65) % 1000;
    },
    render2D(lab, st) {
      lab.setView(0, 0, 13.0);
      const ctx = lab.ctx;
      const c = lab.colors;
      const isConvex = st.lensType === 'convex';
      const f = isConvex ? st.fMag : -st.fMag;
      const sol = solveOptics(f, st.dObj, st.hObj);

      // Graduated optical bench rail & precision lens carrier mount
      lab.drawLabBench(-2.95, -6.4, 6.4, { thickness: 0.28, ticks: true, material: 'steel' });
      drawOpticalBenchMountB(lab, 0, -2.7, -2.95, { stemW: 7, riderW: 30 });

      // Optical axis
      const pAL = lab.toScreen(-6.4, 0);
      const pAR = lab.toScreen(6.4, 0);
      ctx.save();
      ctx.strokeStyle = c.axis;
      ctx.lineWidth = 1.5;
      ctx.setLineDash([7, 5]);
      ctx.beginPath();
      ctx.moveTo(pAL.x, pAL.y);
      ctx.lineTo(pAR.x, pAR.y);
      ctx.stroke();
      ctx.restore();

      // Photorealistic borosilicate glass lens at x = 0
      lab.drawGlassOptic(0, 0, 5.4, isConvex ? 'convex' : 'concave');

      // Focal points F, F', 2F, 2F'
      drawFocalDot(lab, -st.fMag, 'F', PALETTE.cyan);
      drawFocalDot(lab, st.fMag, "F'", PALETTE.cyan);
      drawFocalDot(lab, -2 * st.fMag, '2F', PALETTE.blue);
      drawFocalDot(lab, 2 * st.fMag, "2F'", PALETTE.blue);

      // Photorealistic glowing wax candle object at -dObj
      const xObj = -st.dObj;
      drawOpticalArrow(lab, xObj, st.hObj, { color: PALETTE.amber, label: 'Cisim', benchY: -2.95, time: st.t || 0 });

      // 3 Principal Rays using lab.drawLightRay (with clipped virtual extensions)
      // Ray 1: Parallel to optical axis -> through far focus (convex) or away from near focus (concave)
      lab.drawLightRay(xObj, st.hObj, 0, st.hObj, { color: PALETTE.red });
      if (isConvex) {
        const slope1 = (0 - st.hObj) / (st.fMag - 0);
        lab.drawLightRay(0, st.hObj, 6.0, st.hObj + slope1 * 6.0, { color: PALETTE.red });
        if (!sol.atFocus && !sol.isReal) {
          const vp = clipRaySeg(0, st.hObj, sol.dImg, sol.hImg, -6.2, 0, -3.2, 3.2);
          lab.drawLightRay(0, st.hObj, vp.x, vp.y, { color: PALETTE.violet, dashed: true });
        }
      } else {
        const slope1 = (st.hObj - 0) / (0 - -st.fMag);
        lab.drawLightRay(0, st.hObj, 6.0, st.hObj + slope1 * 6.0, { color: PALETTE.red });
        lab.drawLightRay(0, st.hObj, -st.fMag, 0, { color: PALETTE.violet, dashed: true });
      }

      // Ray 2: Through optical center (0, 0) undeviated
      const slope2 = -st.hObj / st.dObj;
      lab.drawLightRay(xObj, st.hObj, 6.0, slope2 * 6.0, { color: PALETTE.emerald });
      if (!sol.atFocus && !sol.isReal && sol.dImg < xObj) {
        const vp = clipRaySeg(xObj, st.hObj, sol.dImg, sol.hImg, -6.2, 0, -3.2, 3.2);
        lab.drawLightRay(xObj, st.hObj, vp.x, vp.y, { color: PALETTE.violet, dashed: true });
      }

      // Ray 3: Through near focus -> exits parallel (when well inside lens aperture)
      if (!sol.atFocus && Math.abs(sol.hImg) < 3.2) {
        lab.drawLightRay(xObj, st.hObj, 0, sol.hImg, { color: PALETTE.cyan, chevron: false });
        lab.drawLightRay(0, sol.hImg, 6.0, sol.hImg, { color: PALETTE.cyan });
        if (!sol.isReal) {
          const vp = clipRaySeg(0, sol.hImg, sol.dImg, sol.hImg, -6.2, 0, -3.2, 3.2);
          lab.drawLightRay(0, sol.hImg, vp.x, vp.y, { color: PALETTE.violet, dashed: true });
        }
      }

      // Draw Photorealistic Image candle if finite and within view
      if (!sol.atFocus && Math.abs(sol.dImg) <= 6.2 && Math.abs(sol.hImg) <= 3.1) {
        drawOpticalArrow(lab, sol.dImg, sol.hImg, {
          color: sol.isReal ? PALETTE.emerald : PALETTE.violet,
          dashed: !sol.isReal,
          label: sol.isReal ? 'Gerçek Görüntü' : 'Sanal Görüntü',
          time: st.t || 0
        });
      } else if (sol.atFocus) {
        lab.queueLabel('Görüntü Sonsuzda', 2.6, 2.2, { color: PALETTE.amber, bold: true });
      }

      // Live optical mode banner at top
      const isMagnifier = isConvex && !sol.atFocus && !sol.isReal;
      const modeText = sol.atFocus
        ? 'Cisim odakta · Görüntü sonsuzda'
        : isMagnifier
          ? `Büyüteç · Sanal, düz · ${fmt(Math.abs(sol.magnification), 2)}×`
          : `${sol.isReal ? 'Gerçek' : 'Sanal'}, ${sol.isInverted ? 'ters' : 'düz'} · ${fmt(Math.abs(sol.magnification), 2)}×`;
      lab.queueLabel(modeText, 0, 3.1, {
        color: isMagnifier ? PALETTE.violet : sol.isReal ? PALETTE.emerald : PALETTE.cyan,
        size: 13,
        bold: true
      });

      lab.registerHandle('obj', xObj, st.hObj, (wx, wy) => {
        st.dObj = Number(clamp(-wx, 0.6, 5.2).toFixed(2));
        st.hObj = Number(clamp(wy, 0.5, 1.6).toFixed(2));
        if (st.syncUI) st.syncUI();
      }, { radius: 16, color: PALETTE.amber, hint: 'Cisim' });

      lab.registerHandle('lens_f', -st.fMag, 0, (wx) => {
        st.fMag = Number(clamp(Math.abs(wx), 1.0, 2.8).toFixed(1));
        if (st.syncUI) st.syncUI();
      }, { radius: 14, color: PALETTE.cyan, hint: 'Odak (F)' });
    },
    measure(st) {
      const isConvex = st.lensType === 'convex';
      const f = isConvex ? st.fMag : -st.fMag;
      const sol = solveOptics(f, st.dObj, st.hObj);
      const mAbs = Math.abs(sol.magnification);
      const imgType = sol.atFocus
        ? 'Sonsuzda'
        : `${sol.isReal ? 'Gerçek' : 'Sanal'}, ${sol.isInverted ? 'Ters' : 'Düz'}`;
      return {
        metrics: [
          { label: 'Görüntü Uzaklığı', value: sol.atFocus ? '∞' : fmt(sol.dImg, 2), unit: sol.atFocus ? '' : 'm' },
          { label: 'Büyütme', value: sol.atFocus ? '∞' : fmt(sol.magnification, 2), unit: '×' },
          { label: 'Görüntü Boyu', value: sol.atFocus ? '∞' : fmt(sol.hImg, 2), unit: sol.atFocus ? '' : 'm' },
          { label: 'Görüntü Türü', value: imgType, unit: '' }
        ],
        headers: ['Mercek', 'f (m)', 'd_o (m)', 'd_i (m)', 'M (×)'],
        row: [isConvex ? 'İnce' : 'Kalın', fmt(f, 2), fmt(st.dObj, 2), sol.atFocus ? '∞' : fmt(sol.dImg, 2), sol.atFocus ? '∞' : fmt(sol.magnification, 2)],
        plot: {
          title: 'Büyütme – Cisim Uzaklığı',
          xLabel: 'd_o (m)',
          yLabel: 'Bağıl büyütme',
          xMin: 0.6,
          xMax: 5.2,
          yMin: 0,
          yMax: sol.atFocus ? 6 : Math.max(6, Math.min(30, Math.ceil(mAbs * 1.1))),
          color: PALETTE.violet,
          curveFn: (dx) => {
            const den = Math.abs(dx - f);
            return den < 0.05 ? NaN : Math.abs(f) / den;
          },
          point: sol.atFocus ? null : { x: st.dObj, y: mAbs }
        }
      };
    }
  }
];
