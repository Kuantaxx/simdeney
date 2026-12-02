/**
 * 9. Sınıf Fizik — Eksik MEB TYMM Simülasyonları (12 Modül)
 * TYMM: FİZ.9.1.2, FİZ.9.1.3, FİZ.9.1.4, FİZ.9.2.1, FİZ.9.2.5, FİZ.9.2.7,
 *       FİZ.9.3.3, FİZ.9.3.6, FİZ.9.4.2, FİZ.9.4.3, FİZ.9.4.4, FİZ.9.4.5
 */
import { CONST, clamp, lerp, deg2rad, fmt, sci, solveWaterPhase, calorimeter } from '../../core/math.js';
import { PALETTE, drawRichText } from '../../core/canvas2d.js';
import { addBench, addInstrumentDisplay, customMat, pbrMat } from '../../core/rigs3d_helpers.js';

const SIGMA_SB = 5.670374419e-8; // Stefan-Boltzmann W/(m^2·K^4)
const M_EARTH = 5.9722e24;       // kg
const R_EARTH = 6.371e6;         // m

const BRANCHES_912 = [
  { name: 'Mekanik', device: 'Asma Köprü', focus: 'Kuvvet, Denge ve Hareket', color: PALETTE.emerald, metric: 'Köprü Salınımı', unit: 'cm' },
  { name: 'Termodinamik', device: 'Vakumlu Termos', focus: 'Isı Yalıtımı ve Sıcaklık', color: PALETTE.orange, metric: 'İçecek Sıcaklığı', unit: '°C' },
  { name: 'Elektromanyetizma', device: 'Manyetik Tren', focus: 'Manyetik Kaldırma ve Akım', color: PALETTE.blue, metric: 'Tren Hızı', unit: 'km/sa' },
  { name: 'Optik', device: 'Fiber Optik Hat', focus: 'Kırılma ve Tam Yansıma', color: PALETTE.cyan, metric: 'Veri Hızı', unit: 'Gb/s' },
  { name: 'Katıhal Fiziği', device: 'Işık Diyodu ve Mikroçip', focus: 'Yarı İletken Kristal Yapı', color: PALETTE.indigo, metric: 'Işık Parlaklığı', unit: 'lm' },
  { name: 'Atom Fiziği', device: 'Lazer Işın Kaynağı', focus: 'Elektron Enerji Geçişleri', color: PALETTE.violet, metric: 'Lazer Gücü', unit: 'mW' },
  { name: 'Nükleer Fizik', device: 'Tıbbi Tarama Halkası', focus: 'Çekirdek Işıması ve Algılama', color: PALETTE.red, metric: 'Görüntü Netliği', unit: '%' },
  { name: 'Yüksek Enerji ve Plazma', device: 'Uzay İyon Motoru', focus: 'İyonize Gaz ve Plazma Akışı', color: PALETTE.amber, metric: 'İtki Kuvveti', unit: 'mN' }
];

function computeBranchVal(branchIdx, powerPct) {
  const p = clamp(powerPct / 100, 0.1, 1.0);
  switch (branchIdx) {
    case 0: return 2.0 + p * 18.0; // Bridge sway cm
    case 1: return 92 - (1 - p) * 48; // Thermos temperature °C
    case 2: return 120 + p * 480; // Maglev speed km/h
    case 3: return 10 + p * 90; // Fiber Gbps
    case 4: return 40 + p * 460; // LED lumens
    case 5: return 5 + p * 95; // Laser mW
    case 6: return 35 + p * 64; // PET clarity %
    default: return 15 + p * 235; // Ion thruster mN
  }
}

const CENTERS_914 = [
  { name: 'TÜBİTAK UZAY (Türkiye)', role: 'Uydu Sistem Mühendisi', project: 'İMECE / TÜRKSAT Yer Gözlem Görevi', mode: 'orbit', color: PALETTE.emerald },
  { name: 'CERN (İsviçre / Fransa)', role: 'Yüksek Enerji Fizikçisi', project: 'Parçacık Hızlandırıcı Dedektörü', mode: 'lhc', color: PALETTE.violet },
  { name: 'ASELSAN (Türkiye)', role: 'Elektro-Optik ve Radar Mühendisi', project: 'Faz Dizinli Hava Radarı', mode: 'radar', color: PALETTE.cyan },
  { name: 'TENMAK (Türkiye)', role: 'Radyasyon Güvenliği Fizikçisi', project: 'İzotop ve Zırhlama Laboratuvarı', mode: 'shield', color: PALETTE.amber }
];

const RESEARCH_RANGES = {
  orbit: { parameter: 'altKm', min: 500, max: 3500, initial: 2000 },
  lhc: { parameter: 'beamTeV', min: 1, max: 14, initial: 8.5 },
  radar: { parameter: 'radarKm', min: 50, max: 300, initial: 200 },
  shield: { parameter: 'shieldCm', min: 0, max: 20, initial: 12 }
};
const RADAR_TARGETS = [
  { rFrac: 0.34, baseA: 0.7, speed: 0.08 },
  { rFrac: 0.56, baseA: 2.3, speed: -0.06 },
  { rFrac: 0.74, baseA: 4.1, speed: 0.05 },
  { rFrac: 0.90, baseA: 5.4, speed: -0.04 }
];

function researchFraction(mode, value) {
  const { min, max } = RESEARCH_RANGES[mode];
  return clamp((value - min) / (max - min), 0, 1);
}

function researchSetup(state, mode) {
  const { parameter, initial } = RESEARCH_RANGES[mode];
  const value = Number(state[parameter] ?? initial);
  return { value, fraction: researchFraction(mode, value) };
}

function orbitalSpeed(altKm) {
  return Math.sqrt(CONST.G * M_EARTH / (R_EARTH + altKm * 1000)) / 1000;
}

function simulatedTrackCount(energyTeV, precision) {
  return Math.round(8 + researchFraction('lhc', energyTeV) * 26 + precision * 3);
}

function simulatedDoseRate(thicknessCm) {
  return 100 * Math.exp(-0.58 * thicknessCm);
}

const DERIVED_921 = [
  { name: 'Kuvvet', symbol: 'N', tool: 'Dinamometre', expM: 1, expL: 1, expT: -2, color: PALETTE.red },
  { name: 'Basınç', symbol: 'Pa', tool: 'Manometre', expM: 1, expL: -1, expT: -2, color: PALETTE.amber },
  { name: 'Enerji / İş', symbol: 'J', tool: 'Kalorimetre / İş Ölçer', expM: 1, expL: 2, expT: -2, color: PALETTE.emerald },
  { name: 'Güç', symbol: 'W', tool: 'Wattmetre', expM: 1, expL: 2, expT: -3, color: PALETTE.violet },
  { name: 'Sürat', symbol: 'm/s', tool: 'Hızölçer / Fotokapı', expM: 0, expL: 1, expT: -1, color: PALETTE.cyan }
];

const FUNDAMENTAL_SI = [
  { name: 'Kütle', unit: 'kg', tool: 'Eşit Kollu Terazi' },
  { name: 'Işık Şiddeti', unit: 'cd', tool: 'Fotometre' },
  { name: 'Sıcaklık', unit: 'K', tool: 'Termometre' },
  { name: 'Akım Şiddeti', unit: 'A', tool: 'Ampermetre' },
  { name: 'Madde Miktarı', unit: 'mol', tool: 'Gaz Sayacı' },
  { name: 'Uzunluk', unit: 'm', tool: 'Çelik Cetvel' },
  { name: 'Zaman', unit: 's', tool: 'Kronometre' }
];

function evalFourForces(logR) {
  const r = Math.pow(10, logR);
  // Relative dimensionless coupling strength vs scale r (m)
  // Strong: 1 at r <= 1.5e-15 m, Yukawa drop beyond
  const strongLog = logR <= -15 ? 0 : Math.max(-45, -(r / 1.4e-15 - 1) * 0.4343);
  // Electromagnetic: ~1/137 = 10^-2.14 at microscopic scales, screens out for neutral macroscopic bodies
  const emLog = logR > -5 ? Math.max(-42, -2.14 - (logR + 5) * 4.2) : -2.14;
  // Weak: ~10^-6 at 10^-18 m, Yukawa range ~2e-18 m
  const weakLog = logR <= -17.5 ? -6 : Math.max(-45, -6 - Math.pow(10, logR + 17.5) * 0.25);
  // Gravity: ~6e-39 between two protons, scales up with macroscopic mass ~ (r/10^-15)^3 -> becomes dominant at macroscopic/planetary scales
  const gravMacroBoost = logR > -5 ? Math.min(42, (logR + 5) * 3.5) : 0;
  const gravLog = -38.2 + gravMacroBoost;

  let dominant = 'Güçlü Nükleer Kuvvet';
  let carrier = 'Gluon';
  let rangeType = 'Kısa Menzil (Çekirdek İçi)';
  if (logR > -14.2 && emLog >= gravLog) {
    dominant = 'Elektromanyetik Kuvvet';
    carrier = 'Foton';
    rangeType = 'Sonsuz Menzil';
  } else if (logR > -14.2 && gravLog > emLog) {
    dominant = 'Kütle Çekim Kuvveti';
    carrier = 'Graviton (Kuramsal)';
    rangeType = 'Sonsuz Menzil';
  }
  return { strongLog, emLog, weakLog, gravLog, dominant, carrier, rangeType };
}

const HEAT_SAMPLES = [
  { name: 'Su', specificHeat: CONST.c_water, color: '#39c4dc' },
  { name: 'Alüminyum', specificHeat: 900, color: '#a4b6c9' },
  { name: 'Demir', specificHeat: 450, color: '#9298ef' },
  { name: 'Bakır', specificHeat: 385, color: '#ed9b62' }
];

function sampleTemperature(sample, mass, heatJ) {
  return 20 + heatJ / (mass * sample.specificHeat);
}

function heatTransferPowers(temperature, conductivity, length) {
  const delta = temperature - 300;
  return [
    conductivity * 0.01 * delta / length,
    25 * 0.05 * delta,
    0.85 * SIGMA_SB * 0.05 * (temperature ** 4 - 300 ** 4)
  ];
}

export const GRADE9_EXTRA_TYMM = [
  /* =========================================================================
   * 1. FİZ.9.1.2 — Fiziğin 8 Alt Dalı: Teknolojik Cihazları İncele
   * ========================================================================= */
  {
    code: 'FİZ.9.1.2',
    grade: 9,
    theme: 'Fizik Bilimi ve Kariyer Keşfi',
    mode: '2d',
    title: 'Fiziğin Alt Dalları',
    skill: 'FBAB2 • Sınıflandırma ve İlişkilendirme',
    outcome: 'Günlük yaşam ve teknolojideki gerçek sistemleri inceleyerek fiziğin 8 alt dalını (Mekanik, Termodinamik, Elektromanyetizma, Optik, Katıhal, Atom, Nükleer, Yüksek Enerji ve Plazma) niteliklerine göre sınıflandırır.',
    context: 'Asma köprüden manyetik hızlı trene, fiber optik internetten uzay iyon motoruna kadar modern teknolojilerin çalışma düzeneklerini çalıştırıp hangi fizik alt dalına ait olduklarını keşfedin.',
    steps: [
      'a) Gözlemleme: Cihaz seçiciden Manyetik Tren, Vakumlu Termos, Fiber Optik Hat ve Uzay İyon Motoru düzeneklerini sırayla çalıştırın.',
      'b) İlişkilendirme: Çalışma gücünü değiştirerek her cihazın fiziksel tepkisinin (hız, sıcaklık, veri hızı, itki) nasıl değiştiğini gözlemleyin.',
      'c) Sınıflandırma: Benzer olayları inceleyen cihazları fiziğin 8 temel alt dalıyla eşleştirin ve Atom Fiziği ile Nükleer Fizik farkını ayırt edin.'
    ],
    misconception: 'Atom fiziği ile nükleer fiziğin aynı olduğu sanılır; oysa lazer gibi elektron geçişlerine dayalı teknolojiler atom fiziğinin, tıbbi tarama gibi çekirdek ışımasına dayalı sistemler ise nükleer fiziğin alanıdır.',
    boundary: 'Her teknolojik cihaz lise 9. sınıf düzeyinde temel fiziksel çalışma prensibiyle görsel olarak modellenmiştir.',
    legend: [
      { color: PALETTE.emerald, label: 'Mekanik / Optik' },
      { color: PALETTE.blue, label: 'Elektromanyetik / Katıhal' },
      { color: PALETTE.amber, label: 'Isıl / Nükleer / Plazma' }
    ],
    controls: [
      {
        id: 'branch',
        label: 'Teknolojik Cihaz',
        type: 'select',
        default: 2,
        options: BRANCHES_912.map((b, idx) => ({ value: idx, label: `${b.device} (${b.name})` }))
      },
      { id: 'powerPct', label: 'Çalışma Gücü', min: 15, max: 100, step: 5, default: 65, unit: '%' }
    ],
    presets: [
      { label: 'Manyetik Tren', values: { branch: 2, powerPct: 80 } },
      { label: 'Asma Köprü', values: { branch: 0, powerPct: 60 } },
      { label: 'Tıbbi Tarama', values: { branch: 6, powerPct: 75 } },
      { label: 'İyon Motoru', values: { branch: 7, powerPct: 90 } }
    ],
    probe: {
      question: 'Süper iletken mıknatıslarla raylara değmeden havada giden manyetik hızlı trenler doğrudan fiziğin hangi alt dalının uygulama alanıdır?',
      options: ['Termodinamik', 'Elektromanyetizma', 'Optik', 'Nükleer Fizik'],
      correct: 1,
      explanation: 'Manyetik alan, elektrik akımı ve manyetik kaldırma prensipleri Elektromanyetizma alt dalının konusudur.'
    },
    init(state) {
      state.phase = 0;
    },
    update(state, dt) {
      state.phase = (state.phase || 0) + dt;
    },
    render2D(lab, state) {
      lab.setView(0, 0.2, 16);
      const ctx = lab.ctx;
      const c = lab.colors;
      const bIdx = clamp(Math.round(Number(state.branch) || 0), 0, 7);
      const info = BRANCHES_912[bIdx];
      const t = state.phase || 0;
      const pFrac = clamp((state.powerPct || 65) / 100, 0.15, 1.0);
      const val = computeBranchVal(bIdx, state.powerPct || 65);

      lab.drawLabBench(-2.95, -7.8, 7.8, { thickness: 0.42, ticks: true });

      if (bIdx === 0) {
        const sway = Math.sin(t * (2 + pFrac * 3)) * (0.08 + pFrac * 0.28);
        const pL = lab.toScreen(-5.6, -0.8);
        const pR = lab.toScreen(3.8, -0.8);
        const pTL = lab.toScreen(-3.6, 2.4);
        const pTR = lab.toScreen(1.8, 2.4);
        const midX = (pL.x + pR.x) * 0.5;
        const deckY = pL.y + sway * lab.scale;
        ctx.save();
        [pTL.x, pTR.x].forEach((tx) => {
          ctx.fillStyle = '#475569';
          ctx.fillRect(tx - 8, pTL.y, 16, pL.y + 80 - pTL.y);
          ctx.strokeStyle = '#94a3b8';
          ctx.lineWidth = 1.6;
          ctx.strokeRect(tx - 8, pTL.y, 16, pL.y + 80 - pTL.y);
        });
        ctx.strokeStyle = PALETTE.emerald;
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.moveTo(pL.x, pL.y);
        ctx.lineTo(pTL.x, pTL.y);
        ctx.quadraticCurveTo(midX, deckY - 10, pTR.x, pTR.y);
        ctx.lineTo(pR.x, pR.y);
        ctx.stroke();
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.65)';
        ctx.lineWidth = 1.3;
        for (let i = 1; i <= 7; i++) {
          const u = i / 8;
          const cx = lerp(pTL.x, pTR.x, u);
          const cyCab = (1 - u) * (1 - u) * pTL.y + 2 * (1 - u) * u * (deckY - 10) + u * u * pTR.y;
          ctx.beginPath();
          ctx.moveTo(cx, cyCab);
          ctx.lineTo(cx, deckY);
          ctx.stroke();
        }
        ctx.strokeStyle = '#e2e8f0';
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.moveTo(pL.x, pL.y);
        ctx.quadraticCurveTo(midX, deckY, pR.x, pR.y);
        ctx.stroke();
        ctx.restore();
        const uCar = (t * 0.25) % 1;
        const carX = lerp(-5.0, 3.2, uCar);
        const carY = -0.8 - sway * 2 * uCar * (1 - uCar) + 0.18;
        lab.drawCart(carX, carY, 0.95, 0.36, { color: PALETTE.emerald, wheelAngle: t * 4 });
      } else if (bIdx === 1) {
        const oTL = lab.toScreen(-3.2, 2.3);
        const oBR = lab.toScreen(1.4, -2.5);
        const iTL = lab.toScreen(-2.6, 1.8);
        const iBR = lab.toScreen(0.8, -2.1);
        ctx.save();
        const shG = ctx.createLinearGradient(oTL.x, 0, oBR.x, 0);
        shG.addColorStop(0, '#334155');
        shG.addColorStop(0.5, '#64748b');
        shG.addColorStop(1, '#1e293b');
        ctx.fillStyle = shG;
        ctx.beginPath();
        ctx.roundRect(oTL.x, oTL.y, oBR.x - oTL.x, oBR.y - oTL.y, 18);
        ctx.fill();
        ctx.fillStyle = '#090d16';
        ctx.beginPath();
        ctx.roundRect(oTL.x + 12, oTL.y + 16, (oBR.x - oTL.x) - 24, (oBR.y - oTL.y) - 28, 12);
        ctx.fill();
        const liqG = ctx.createLinearGradient(0, iTL.y, 0, iBR.y);
        liqG.addColorStop(0, '#f97316');
        liqG.addColorStop(1, '#b91c1c');
        ctx.fillStyle = liqG;
        ctx.beginPath();
        ctx.roundRect(iTL.x, iTL.y + 24, iBR.x - iTL.x, iBR.y - iTL.y - 24, 8);
        ctx.fill();
        for (let k = 0; k < 14; k++) {
          const mx = lerp(iTL.x + 14, iBR.x - 14, (Math.sin(t * (2 + pFrac * 4) + k * 1.9) + 1) * 0.5);
          const my = lerp(iTL.y + 38, iBR.y - 14, (Math.cos(t * (1.8 + pFrac * 3.6) + k * 2.3) + 1) * 0.5);
          ctx.fillStyle = '#fef08a';
          ctx.beginPath();
          ctx.arc(mx, my, 3.6, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
        lab.drawThermometer(-4.5, -2.3, 4.2, val, 0, 100);
        lab.queueLabel('Vakum Yalıtım Boşluğu', -0.9, 2.75, { color: PALETTE.orange });
      } else if (bIdx === 2) {
        const railY = -1.39;
        const railLeft = -6.75;
        const railRight = 5.65;
        const levH = 0.25 + pFrac * 0.35 + Math.sin(t * 5) * 0.04;
        const trainX = -4.25 + (t * (1.8 + pFrac * 5.2)) % 7.45;
        const bodyBottom = railY + levH;
        const railEnd = lab.toScreen(railRight, railY - 0.5);
        const railStart = lab.toScreen(railLeft, railY);

        for (const x of [-5.55, -2.10, 1.35, 4.8]) {
          lab.drawBlock(x, -2.42, 0.38, 1.06, { color: '#526975' });
          lab.drawBlock(x, -2.85, 0.94, 0.19, { color: '#2f4e5e' });
        }
        ctx.save();
        const rails = ctx.createLinearGradient(railStart.x, railStart.y, railStart.x, railEnd.y);
        rails.addColorStop(0, '#b2c3cb');
        rails.addColorStop(0.22, '#607c8c');
        rails.addColorStop(1, '#233f51');
        ctx.fillStyle = rails;
        ctx.strokeStyle = '#284355';
        ctx.lineWidth = 1.05;
        ctx.beginPath();
        ctx.roundRect(railStart.x, railStart.y, railEnd.x - railStart.x, railEnd.y - railStart.y, 2);
        ctx.fill();
        ctx.stroke();

        for (let segment = 0; segment < 11; segment++) {
          const mid = lerp(railLeft + 0.57, railRight - 0.57, segment / 10);
          const left = lab.toScreen(mid - 0.40, railY - 0.10);
          const right = lab.toScreen(mid + 0.40, railY - 0.36);
          const energized = Math.abs(mid - trainX) < 2;
          ctx.fillStyle = energized ? '#28bad3' : '#47788d';
          ctx.fillRect(left.x, left.y, right.x - left.x, right.y - left.y);
        }

        for (const offset of [-1.23, 0, 1.23]) {
          const bottom = lab.toScreen(trainX + offset, railY + 0.035);
          const top = lab.toScreen(trainX + offset, bodyBottom);
          const curve = 0.34 * lab.scale;
          ctx.strokeStyle = lab.isDark ? '#72d5e9' : '#237f9d';
          ctx.lineWidth = 1.25;
          ctx.beginPath();
          ctx.moveTo(bottom.x, bottom.y);
          ctx.bezierCurveTo(bottom.x + curve, bottom.y, top.x + curve, top.y, top.x, top.y);
          ctx.stroke();
        }

        const toTrain = (x, y) => lab.toScreen(trainX + x, bodyBottom + y);
        const rear = toTrain(-1.87, 0.13);
        const roof = toTrain(-1.35, 1.0);
        const roofEnd = toTrain(0.91, 1.0);
        const nose = toTrain(1.93, 0.19);
        const tip = toTrain(2.04, 0.13);
        const bottom = toTrain(1.66, 0.07);
        const shell = ctx.createLinearGradient(rear.x, roof.y, rear.x, rear.y);
        shell.addColorStop(0, '#effcff');
        shell.addColorStop(0.54, '#90d3e8');
        shell.addColorStop(0.59, '#34798e');
        shell.addColorStop(1, '#214f6a');
        ctx.fillStyle = shell;
        ctx.strokeStyle = '#27495b';
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        ctx.moveTo(rear.x, rear.y);
        ctx.quadraticCurveTo(rear.x, roof.y, roof.x, roof.y);
        ctx.lineTo(roofEnd.x, roofEnd.y);
        ctx.quadraticCurveTo(nose.x - lab.scale * 0.28, roofEnd.y, tip.x, tip.y);
        ctx.lineTo(bottom.x, bottom.y);
        ctx.lineTo(rear.x, bottom.y);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        for (const offset of [-1.40, -0.72, -0.04, 0.64]) {
          const a = toTrain(offset, 0.81);
          const b = toTrain(offset + 0.48, 0.57);
          ctx.fillStyle = '#244f65';
          ctx.beginPath();
          ctx.roundRect(a.x, a.y, b.x - a.x, b.y - a.y, 1.5);
          ctx.fill();
        }
        const lamp = toTrain(1.57, 0.30);
        ctx.fillStyle = '#fff1a9';
        ctx.beginPath();
        ctx.arc(lamp.x, lamp.y, clamp(lab.scale * 0.075, 1.2, 3.3), 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        lab.queueLabel('Manyetik ray', 0, -2.16, { color: c.text, plain: true });
        lab.queueLabel('Kaldırma boşluğu', 3.72, railY + 0.72, { color: PALETTE.blue });
      } else if (bIdx === 3) {
        const pL = lab.toScreen(-5.4, 0.2);
        const pR = lab.toScreen(3.4, 0.2);
        ctx.save();
        ctx.strokeStyle = 'rgba(6, 182, 212, 0.24)';
        ctx.lineWidth = 44;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(pL.x, pL.y);
        ctx.bezierCurveTo(pL.x + 140, pL.y - 95, pR.x - 140, pR.y + 95, pR.x, pR.y);
        ctx.stroke();
        ctx.strokeStyle = PALETTE.cyan;
        ctx.lineWidth = 2.4;
        ctx.stroke();
        for (let k = 0; k < 6; k++) {
          const u = (t * (0.45 + pFrac * 1.1) + k / 6) % 1;
          const x = (1 - u) ** 3 * pL.x + 3 * (1 - u) ** 2 * u * (pL.x + 140) + 3 * (1 - u) * u ** 2 * (pR.x - 140) + u ** 3 * pR.x;
          const y = (1 - u) ** 3 * pL.y + 3 * (1 - u) ** 2 * u * (pL.y - 95) + 3 * (1 - u) * u ** 2 * (pR.y + 95) + u ** 3 * pR.y;
          ctx.fillStyle = '#fde047';
          ctx.beginPath();
          ctx.arc(x, y, 5.5, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
        lab.drawLaserHousing(-5.8, 0.2, -0.35, PALETTE.cyan);
        lab.queueLabel('Fiber Optik Tam Yansıma', -1.0, 2.5, { color: PALETTE.cyan });
      } else if (bIdx === 4) {
        const cTL = lab.toScreen(-4.4, 2.0);
        const cBR = lab.toScreen(2.2, -1.9);
        ctx.save();
        ctx.fillStyle = '#0f172a';
        ctx.strokeStyle = PALETTE.indigo;
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.roundRect(cTL.x, cTL.y, cBR.x - cTL.x, cBR.y - cTL.y, 12);
        ctx.fill();
        ctx.stroke();
        const cols = ['#ef4444', '#10b981', '#3b82f6'];
        for (let r = 0; r < 4; r++) {
          for (let col = 0; col < 6; col++) {
            const lx = lerp(cTL.x + 34, cBR.x - 34, col / 5);
            const ly = lerp(cTL.y + 32, cBR.y - 32, r / 3);
            const pulse = 0.45 + 0.55 * pFrac * (0.7 + 0.3 * Math.sin(t * 5 + r + col));
            ctx.fillStyle = cols[(r + col) % 3];
            ctx.globalAlpha = pulse;
            ctx.beginPath();
            ctx.arc(lx, ly, 10 + pFrac * 4, 0, Math.PI * 2);
            ctx.fill();
            ctx.globalAlpha = 1;
            ctx.fillStyle = '#ffffff';
            ctx.beginPath();
            ctx.arc(lx, ly, 3.5, 0, Math.PI * 2);
            ctx.fill();
          }
        }
        ctx.restore();
        lab.queueLabel('Mikroçip ve Işık Diyodu Dizisi', -1.1, 2.6, { color: PALETTE.indigo });
      } else if (bIdx === 5) {
        const cavL = lab.toScreen(-4.8, 1.4);
        const cavR = lab.toScreen(1.4, -1.0);
        ctx.save();
        ctx.fillStyle = 'rgba(139, 92, 246, 0.16)';
        ctx.strokeStyle = PALETTE.violet;
        ctx.lineWidth = 2.4;
        ctx.fillRect(cavL.x, cavL.y, cavR.x - cavL.x, cavR.y - cavL.y);
        ctx.strokeRect(cavL.x, cavL.y, cavR.x - cavL.x, cavR.y - cavL.y);
        for (let a = 0; a < 5; a++) {
          const ax = lerp(cavL.x + 35, cavR.x - 35, a / 4);
          const ay = (cavL.y + cavR.y) * 0.5 + Math.sin(a * 2.4) * 18;
          ctx.fillStyle = '#c4b5fd';
          ctx.beginPath();
          ctx.arc(ax, ay, 7.5, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
        lab.drawLightRay(-4.4, 0.2, 4.4, 0.2, { color: PALETTE.violet, width: 3.0 + pFrac * 2.5 });
        lab.queueLabel('Uyarılmış Atomlardan Lazer Işını', -1.0, 2.4, { color: PALETTE.violet });
      } else if (bIdx === 6) {
        const cp = lab.toScreen(-1.1, 0.2);
        const rPx = 2.15 * lab.scale;
        ctx.save();
        ctx.strokeStyle = '#334155';
        ctx.lineWidth = 22;
        ctx.beginPath();
        ctx.arc(cp.x, cp.y, rPx, 0, Math.PI * 2);
        ctx.stroke();
        const gAng = t * 1.4;
        for (let k = 0; k < 12; k++) {
          const a = (k * Math.PI * 2) / 12;
          const dx = cp.x + Math.cos(a) * rPx;
          const dy = cp.y + Math.sin(a) * rPx;
          const hit = Math.abs(Math.sin(a - gAng)) < 0.24;
          ctx.fillStyle = hit ? PALETTE.red : '#64748b';
          ctx.beginPath();
          ctx.arc(dx, dy, hit ? 7.5 : 5, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.strokeStyle = PALETTE.amber;
        ctx.lineWidth = 2.4;
        ctx.setLineDash([6, 4]);
        ctx.beginPath();
        ctx.moveTo(cp.x - Math.cos(gAng) * rPx, cp.y - Math.sin(gAng) * rPx);
        ctx.lineTo(cp.x + Math.cos(gAng) * rPx, cp.y + Math.sin(gAng) * rPx);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = PALETTE.red;
        ctx.beginPath();
        ctx.arc(cp.x, cp.y, 8, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        lab.queueLabel('Tıbbi Tarama Dedektör Halkası', -1.1, 2.95, { color: PALETTE.red });
      } else {
        const noz = lab.toScreen(-2.6, 0.2);
        ctx.save();
        const bG = ctx.createLinearGradient(noz.x - 110, noz.y - 46, noz.x, noz.y + 46);
        bG.addColorStop(0, '#475569');
        bG.addColorStop(0.5, '#cbd5e1');
        bG.addColorStop(1, '#1e293b');
        ctx.fillStyle = bG;
        ctx.beginPath();
        ctx.roundRect(noz.x - 115, noz.y - 44, 115, 88, 10);
        ctx.fill();
        const plumeLen = 140 + pFrac * 185;
        const plG = ctx.createLinearGradient(noz.x, noz.y, noz.x + plumeLen, noz.y);
        plG.addColorStop(0, 'rgba(186, 230, 253, 0.92)');
        plG.addColorStop(0.35, 'rgba(56, 189, 248, 0.65)');
        plG.addColorStop(1, 'rgba(139, 92, 246, 0)');
        ctx.fillStyle = plG;
        ctx.beginPath();
        ctx.moveTo(noz.x, noz.y - 26);
        ctx.lineTo(noz.x + plumeLen, noz.y - 6);
        ctx.lineTo(noz.x + plumeLen, noz.y + 6);
        ctx.lineTo(noz.x, noz.y + 26);
        ctx.closePath();
        ctx.fill();
        for (let k = 0; k < 14; k++) {
          const u = (t * (1.2 + pFrac * 2.4) + k / 14) % 1;
          const px = noz.x + u * plumeLen;
          const py = noz.y + Math.sin(k * 3.1) * (18 * (1 - u * 0.5));
          ctx.fillStyle = '#ffffff';
          ctx.globalAlpha = 1 - u;
          ctx.beginPath();
          ctx.arc(px, py, 3.2, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
        ctx.restore();
        lab.queueLabel('Uzay İyon Motoru: Plazma Akışı', -0.4, 2.55, { color: PALETTE.amber });
      }

      const maxG = bIdx === 2 ? 600 : bIdx === 4 ? 500 : bIdx === 7 ? 260 : 110;
      lab.drawAnalogGauge(5.45, 1.35, 0.98, val, maxG, info.metric.split(' ')[0], info.unit, info.color, false);

      lab.queueLabel(`Alt Dal: ${info.name} • ${info.focus}`, 0, 3.65, { color: info.color });
      lab.queueLabel(`Cihaz: ${info.device}`, 0, -3.45, { color: c.text });
    },
    measure(state) {
      const bIdx = clamp(Math.round(Number(state.branch) || 0), 0, 7);
      const info = BRANCHES_912[bIdx];
      const val = computeBranchVal(bIdx, state.powerPct || 65);
      const yMax = Math.ceil(computeBranchVal(bIdx, 100) * 1.15);
      return {
        metrics: [
          { label: 'Fizik Alt Dalı', value: info.name, unit: '' },
          { label: info.metric, value: fmt(val, 1), unit: info.unit },
          { label: 'İnceleme Alanı', value: info.focus, unit: '' },
          { label: 'Çalışma Gücü', value: fmt(state.powerPct || 65, 0), unit: '%' }
        ],
        headers: ['Alt Dal', 'Cihaz', 'Güç (%)', `${info.metric} (${info.unit})`],
        row: [info.name, info.device, fmt(state.powerPct || 65, 0), fmt(val, 1)],
        plot: {
          title: `${info.device} – ${info.metric}`,
          xLabel: 'Çalışma Gücü (%)',
          yLabel: `${info.metric} (${info.unit})`,
          xMin: 15,
          xMax: 100,
          yMin: 0,
          yMax,
          color: info.color,
          curveFn: (pv) => computeBranchVal(bIdx, pv),
          point: { x: state.powerPct || 65, y: val }
        }
      };
    }
  },

  /* =========================================================================
   * 2. FİZ.9.1.3 — Bilime Yön Verenler: Tarihi Keşif Deneyleri Masası
   * ========================================================================= */
  {
    code: 'FİZ.9.1.3',
    grade: 9,
    theme: 'Fizik Bilimi ve Kariyer Keşfi',
    mode: '2d',
    title: 'Bilime Yön Verenler',
    skill: 'FBAB12 • Deneysel Kanıt ve Bilimsel Yöntem',
    outcome: 'Galileo, El-Cezeri ve Newton gibi bilime yön veren bilim insanlarının kontrollü deneylerle doğa yasalarını nasıl keşfettiklerini uygulamalı olarak analiz eder.',
    context: 'Bilimsel bilgi masa başında değil kontrollü deneylerle büyür. Galileo’nun çanlı eğik düzlemini, El-Cezeri’nin mekanik su çarkını ve Newton’ın karanlık oda prizmasını doğrudan çalıştırarak tarihe yön veren keşifleri yeniden yaşayın.',
    steps: [
      'a) Gözlemleme: Galileo deneyinde eğim açısını ayarlayıp pirinç kürenin eşit zaman aralıklarında 1–3–5 birim yol alarak çanları çalmasını izleyin.',
      'b) İlişkilendirme: El-Cezeri su çarkında su akışını artırarak çarkın dönme ritminin ve mekanik zaman göstergesinin nasıl hızlandığını inceleyin.',
      'c) Çıkarım Yapma: Newton’ın karanlık oda deneyinde prizma açısını değiştirerek beyaz güneş ışığının renklere ayrıldığını deneysel kanıtla doğrulayın.'
    ],
    misconception: 'Bilimsel yasaların tek seferde değişmez kurallar olarak bulunduğu sanılır; oysa fizik bilgisi gözlem, hipotez ve tekrarlanabilir kontrollü deneylerle sürekli gelişir.',
    boundary: 'Küre rampada kaymadan yuvarlanır. Yuvarlanma direnci ihmal edilir. Su akışı sabit kabul edilir ve prizma için camın kırılma modeli kullanılır.',
    legend: [
      { color: PALETTE.amber, label: 'Tarihi Düzenek' },
      { color: PALETTE.cyan, label: 'Hareket / Işık İzi' },
      { color: PALETTE.emerald, label: 'Deneysel Kanıt' }
    ],
    controls: [
      {
        id: 'scientist',
        label: 'Bilim İnsanı',
        type: 'select',
        default: 0,
        options: [
          { value: 0, label: 'Galileo (1604) — Eğik Düzlem' },
          { value: 1, label: 'El-Cezeri (1206) — Su Çarkı' },
          { value: 2, label: 'Newton (1666) — Prizma' }
        ]
      },
      { id: 'angleDeg', label: 'Eğim / Prizma Açısı', min: 10, max: 55, step: 5, default: 25, unit: '°', visibleWhen: (st) => Math.round(Number(st.scientist) || 0) !== 1 },
      { id: 'driveLevel', label: 'Akış / Işık Şiddeti', min: 20, max: 100, step: 10, default: 70, unit: '%', visibleWhen: (st) => Math.round(Number(st.scientist) || 0) === 1 }
    ],
    presets: [
      { label: 'Galileo Eğik Düzlem', values: { scientist: 0, angleDeg: 25, driveLevel: 70 } },
      { label: 'El-Cezeri Su Çarkı', values: { scientist: 1, angleDeg: 25, driveLevel: 80 } },
      { label: 'Newton Prizma Tayfı', values: { scientist: 2, angleDeg: 45, driveLevel: 90 } }
    ],
    probe: {
      question: 'Galileo’nun eğik düzlem deneyinde küre serbest bırakıldığında eşit zaman aralıklarında aldığı yolların giderek artması (1, 3, 5...) neyi kanıtlar?',
      options: [
        'Cisimlerin sabit hızla yuvarlandığını',
        'Serbest bırakılan cisimlerin düzgün hızlandığını (ivmelendiğini)',
        'Ağır cisimlerin hareket edemediğini',
        'Eğimin harekete etkisi olmadığını'
      ],
      correct: 1,
      explanation: 'Eşit zaman aralıklarında alınan yolların 1, 3, 5 oranında artması cismin hızının zamanla düzgün arttığının (ivmeli hareketin) doğrudan deneysel kanıtıdır.'
    },
    init(state) {
      state.finished = false;
    },
    onControlChange(state, id) {
      if (id === 'scientist' || id === 'angleDeg') {
        state.t = 0;
        state.finished = false;
      }
    },
    update(state, dt) {
      void dt;
      const scIdx = clamp(Math.round(Number(state.scientist) || 0), 0, 2);
      if (scIdx === 0) {
        const ang = deg2rad(clamp(state.angleDeg || 25, 10, 55));
        const aRamp = (5 / 7) * CONST.g * Math.sin(ang);
        const tMax = Math.sqrt((2 * 10.2) / Math.max(0.5, aRamp));
        if ((state.t || 0) >= tMax) {
          state.t = tMax;
          state.finished = true;
        }
      } else {
        state.finished = false;
      }
    },
    render2D(lab, state) {
      const { ctx, colors: c } = lab;
      const scIdx = clamp(Math.round(Number(state.scientist) || 0), 0, 2);
      const t = state.t || 0;
      const ang = deg2rad(clamp(state.angleDeg || 25, 10, 55));
      if (scIdx === 0) {
        const trackPeak = -2.45 + 10.2 * Math.sin(ang);
        const upperEdge = Math.max(3.95, trackPeak + 1.58);
        lab.setView(0, (upperEdge - 3.45) * 0.5, 16, '', upperEdge + 3.45);
      } else {
        lab.setView(0, 0.2, 16);
      }

      lab.drawLabBench(-2.9, -7.8, 7.8, { thickness: 0.42, ticks: true });

      if (scIdx === 0) {
        const L = 10.2;
        const x1 = -5.4;
        const y2 = -2.45;
        const y1 = y2 + L * Math.sin(ang);
        const x2 = x1 + L * Math.cos(ang);
        const aRamp = (5 / 7) * CONST.g * Math.sin(ang);
        const tMax = Math.sqrt((2 * L) / Math.max(0.5, aRamp));
        const tLoc = Math.min(tMax, t);
        const sDist = Math.min(L, 0.5 * aRamp * tLoc * tLoc);
        const ballRadius = 0.28;
        const scale = lab.scale;
        const p1 = lab.toScreen(x1, y1);
        const p2 = lab.toScreen(x2, y2);

        for (const point of [0.0, 0.51]) {
          const x = lerp(x1, x2, point);
          const height = lerp(y1, y2, point) + 2.86;
          lab.drawBlock(x, -2.86 + height * 0.5, 0.38, height, { color: '#486171' });
          lab.drawBlock(x, -2.81, 1.25, 0.17, { color: '#263f50' });
          const guide = lab.toScreen(x + 0.13, -2.68);
          const guideEnd = lab.toScreen(x + 0.13, -2.86 + height - 0.20);
          ctx.save();
          ctx.strokeStyle = '#a4bdc5';
          ctx.lineWidth = 1.1;
          ctx.beginPath();
          ctx.moveTo(guide.x, guide.y);
          ctx.lineTo(guideEnd.x, guideEnd.y);
          ctx.stroke();
          ctx.restore();
        }
        lab.drawBlock(x2, -2.75, 0.78, 0.29, { color: '#2f4859' });

        ctx.save();
        ctx.translate(p1.x, p1.y);
        ctx.rotate(ang);
        const length = Math.hypot(p2.x - p1.x, p2.y - p1.y);
        const deckDepth = scale * 0.4;
        const ramp = ctx.createLinearGradient(0, 0, 0, deckDepth);
        ramp.addColorStop(0, '#e2bc85');
        ramp.addColorStop(0.28, '#bb8553');
        ramp.addColorStop(1, '#6d472c');
        ctx.fillStyle = ramp;
        ctx.strokeStyle = '#795432';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.roundRect(-deckDepth * 0.4, 0, length + deckDepth * 0.8, deckDepth, 2);
        ctx.fill();
        ctx.stroke();
        ctx.strokeStyle = '#fff1cc';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(0, 1);
        ctx.lineTo(length, 1);
        ctx.stroke();
        ctx.strokeStyle = '#795635';
        ctx.lineWidth = 0.85;
        for (let tick = 0; tick < 17; tick++) {
          const x = length * tick / 16;
          ctx.beginPath();
          ctx.moveTo(x, 2);
          ctx.lineTo(x, deckDepth * (tick % 4 ? 0.40 : 0.68));
          ctx.stroke();
        }
        ctx.restore();

        [1 / 16, 4 / 16, 9 / 16, 16 / 16].forEach((u, idx) => {
          const bx = lerp(x1, x2, u) + Math.sin(ang) * 0.10;
          const by = lerp(y1, y2, u) + 0.61;
          const bell = lab.toScreen(bx, by);
          const r = clamp(scale * 0.12, 2.1, 8);
          const ringing = Math.abs(sDist / L - u) < 0.035;
          ctx.save();
          ctx.strokeStyle = '#986025';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(bell.x, bell.y + r);
          ctx.lineTo(bell.x, bell.y + scale * 0.54);
          ctx.stroke();
          ctx.fillStyle = ringing ? '#f9d37c' : '#d89234';
          ctx.beginPath();
          ctx.arc(bell.x, bell.y, r, Math.PI, 0);
          ctx.lineTo(bell.x + r, bell.y + r * 0.37);
          ctx.lineTo(bell.x - r, bell.y + r * 0.37);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = lab.isDark ? '#ffe2ab' : '#795126';
          drawRichText(ctx, `${idx + 1}Δt`, bell.x, bell.y - r - 6, 9, '700', 'center');
          ctx.restore();
        });

        const uBall = sDist / L;
        const ballX = lerp(x1, x2, uBall) + Math.sin(ang) * ballRadius;
        const ballY = lerp(y1, y2, uBall) + Math.cos(ang) * ballRadius;
        lab.drawMechanicsBody(ballX, ballY, ballRadius, { color: '#b98748', minPx: 4 });

        const headingY = Math.max(3.55, y1 + 1.06);
        lab.queueLabel('Galileo’nun eğik düzlemi', 0.15, headingY, { bold: true });
        lab.queueLabel('Eşit sürelerde artan yol', (x1 + x2) * 0.5, -3.2, { color: c.text, plain: true });
      } else if (scIdx === 1) {
        const flow = clamp((state.driveLevel || 70) / 100, 0.2, 1.0);
        const wheelAng = t * (0.8 + flow * 2.8);
        const pW = lab.toScreen(-1.2, -0.15);
        const rPx = 1.95 * lab.scale;

        ctx.save();
        const aq = lab.toScreen(-5.6, 2.3);
        ctx.fillStyle = '#475569';
        ctx.fillRect(aq.x, aq.y - 12, pW.x - aq.x - 10, 22);
        ctx.strokeStyle = PALETTE.cyan;
        ctx.lineWidth = 5 + flow * 8;
        ctx.beginPath();
        ctx.moveTo(pW.x - 12, aq.y);
        ctx.quadraticCurveTo(pW.x + 28, aq.y + 8, pW.x + 42, pW.y - rPx + 24);
        ctx.stroke();

        ctx.strokeStyle = '#d97706';
        ctx.lineWidth = 7;
        ctx.beginPath();
        ctx.arc(pW.x, pW.y, rPx, 0, Math.PI * 2);
        ctx.stroke();
        for (let k = 0; k < 8; k++) {
          const a = wheelAng + (k * Math.PI * 2) / 8;
          const px = pW.x + Math.cos(a) * rPx;
          const py = pW.y + Math.sin(a) * rPx;
          ctx.strokeStyle = '#b45309';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(pW.x, pW.y);
          ctx.lineTo(px, py);
          ctx.stroke();
          ctx.fillStyle = Math.cos(a) > 0 ? PALETTE.cyan : '#f59e0b';
          ctx.beginPath();
          ctx.arc(px, py, 9, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();

        lab.drawAnalogGauge(4.5, 0.3, 1.35, (wheelAng * 12) % 60, 60, 'Su Saati', 'dk', PALETTE.cyan, false);
        lab.queueLabel('El-Cezeri (1206): Mekanik Su Saati', 0, 3.65, { color: PALETTE.cyan });
      } else {
        const apexX = -0.6;
        const apexY = 1.9;
        const baseY = -1.8;
        const halfB = 2.0;
        const pTop = lab.toScreen(apexX, apexY);
        const pBL = lab.toScreen(apexX - halfB, baseY);
        const pBR = lab.toScreen(apexX + halfB, baseY);

        ctx.save();
        const prG = ctx.createLinearGradient(pBL.x, pTop.y, pBR.x, pBR.y);
        prG.addColorStop(0, 'rgba(186, 230, 253, 0.34)');
        prG.addColorStop(1, 'rgba(56, 189, 248, 0.14)');
        ctx.fillStyle = prG;
        ctx.strokeStyle = '#7dd3fc';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(pTop.x, pTop.y);
        ctx.lineTo(pBL.x, pBL.y);
        ctx.lineTo(pBR.x, pBR.y);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();

        const inY = -0.2 + (state.angleDeg - 25) * 0.035;
        lab.drawLightRay(-6.2, inY - 0.6, apexX - 0.9, 0.1, { color: '#f8fafc', width: 3.6 });
        const colors = ['#ef4444', '#f97316', '#facc15', '#22c55e', '#38bdf8', '#6366f1', '#a855f7'];
        colors.forEach((col, i) => {
          const spread = (i - 3) * (0.12 + (state.angleDeg / 55) * 0.14);
          lab.drawLightRay(apexX + 0.8, 0.05 - i * 0.04, 5.4, -0.35 - spread * 3.8, { color: col, width: 2.6, chevron: i === 3 });
        });
        lab.queueLabel('Newton (1666): Beyaz Işığın Renkleri', 0, 3.65, { color: PALETTE.emerald });
      }
    },
    measure(state) {
      const scIdx = clamp(Math.round(Number(state.scientist) || 0), 0, 2);
      const ang = deg2rad(clamp(state.angleDeg || 25, 10, 55));
      if (scIdx === 0) {
        const aRamp = (5 / 7) * CONST.g * Math.sin(ang);
        return {
          metrics: [
            { label: 'Bilim İnsanı', value: 'Galileo', unit: '' },
            { label: 'Rampa İvmesi', value: fmt(aRamp, 2), unit: 'm/s²' },
            { label: 'Eğim Açısı', value: fmt(state.angleDeg, 0), unit: '°' },
            { label: 'Yöntem', value: 'Kontrollü Deney', unit: '' }
          ],
          headers: ['Eğim (°)', 'İvme (m/s²)'],
          row: [fmt(state.angleDeg, 0), fmt(aRamp, 2)],
          plot: {
            title: 'Eğim Açısı – İvme',
            xLabel: 'Eğim Açısı (°)',
            yLabel: 'İvme (m/s²)',
            xMin: 10,
            xMax: 55,
            yMin: 0,
            yMax: 6,
            color: PALETTE.amber,
            curveFn: (deg) => (5 / 7) * CONST.g * Math.sin(deg2rad(deg)),
            point: { x: state.angleDeg, y: aRamp }
          }
        };
      }
      if (scIdx === 1) {
        const rpm = 8 + (state.driveLevel || 70) * 0.35;
        return {
          metrics: [
            { label: 'Bilim İnsanı', value: 'El-Cezeri', unit: '' },
            { label: 'Çark Hızı', value: fmt(rpm, 1), unit: 'dev/dk' },
            { label: 'Su Akışı', value: fmt(state.driveLevel, 0), unit: '%' },
            { label: 'Yöntem', value: 'Mekanik Tasarım', unit: '' }
          ],
          headers: ['Su Akışı (%)', 'Çark Hızı (dev/dk)'],
          row: [fmt(state.driveLevel, 0), fmt(rpm, 1)],
          plot: {
            title: 'Su Akışı – Çark Hızı',
            xLabel: 'Su Akışı (%)',
            yLabel: 'Çark hızı (dev/dk)',
            xMin: 20,
            xMax: 100,
            yMin: 0,
            yMax: 50,
            color: PALETTE.cyan,
            curveFn: (f) => 8 + f * 0.35,
            point: { x: state.driveLevel, y: rpm }
          }
        };
      }
      const sepDeg = 2.4 + (state.angleDeg || 25) * 0.22;
      return {
        metrics: [
          { label: 'Bilim İnsanı', value: 'Newton', unit: '' },
          { label: 'Tayf Yayılımı', value: fmt(sepDeg, 1), unit: '°' },
          { label: 'Prizma Açısı', value: fmt(state.angleDeg, 0), unit: '°' },
          { label: 'Yöntem', value: 'Optik Kanıt', unit: '' }
        ],
        headers: ['Açı (°)', 'Tayf Yayılımı (°)'],
        row: [fmt(state.angleDeg, 0), fmt(sepDeg, 1)],
        plot: {
          title: 'Prizma Açısı – Renk Ayrışması',
          xLabel: 'Prizma Açısı (°)',
          yLabel: 'Açısal ayrılma (°)',
          xMin: 10,
          xMax: 55,
          yMin: 0,
          yMax: 18,
          color: PALETTE.emerald,
          curveFn: (deg) => 2.4 + deg * 0.22,
          point: { x: state.angleDeg, y: sepDeg }
        }
      };
    }
  },

  /* =========================================================================
   * 3. FİZ.9.1.4 — Fizikte Kariyer Keşfi: Bilim Araştırma Merkezleri Görev Stüdyosu
   * ========================================================================= */
  {
    code: 'FİZ.9.1.4',
    grade: 9,
    theme: 'Fizik Bilimi ve Kariyer Keşfi',
    mode: '2d',
    supports3D: true,
    title: 'Bilim Araştırma Merkezleri',
    skill: 'KB2.6 • Bilim Araştırma Merkezleri ve Fizikte Kariyer',
    outcome: 'TÜBİTAK UZAY, CERN, ASELSAN ve TENMAK gibi ulusal ve uluslararası bilim araştırma merkezlerindeki fizik temelli görevleri ve kariyer alanlarını keşfeder.',
    context: 'Dört farklı bilim merkezinin görev konsoluna geçin: Uydu yer taraması yapın, hızlandırıcı dedektöründe parçacık çarpıştırın, ASELSAN radarında hava hedeflerini izleyin veya TENMAK laboratuvarında radyasyon zırhlama güvenliğini sağlayın.',
    steps: [
      'TÜBİTAK UZAY konsolunda yörünge yüksekliğini değiştirerek tarama genişliği ve yörünge hızını karşılaştırın.',
      'CERN konsolunda çarpışma enerjisini artırın ve çarpışma dedektöründe oluşan parçacık izi sayısının nasıl arttığını inceleyin.',
      'ASELSAN konsolunda menzili değiştirip gösterim alanına giren hedef sayısını gözlemleyin.',
      'TENMAK konsolunda kurşun zırhı değiştirip temsili doz hızını karşılaştırın. Bir kariyer sorusu yazın ve kurum kaynağından bulduğunuz bilgiyi not edin.'
    ],
    misconception: 'Fizik okuyanların yalnızca teorik masa başı işler yaptığı sanılır; oysa uydu mühendisliği, radar sistemleri, tıbbi radyasyon güvenliği ve parçacık dedektörleri doğrudan uygulamalı fizik kariyerleridir.',
    boundary: 'Yörünge dairesel kabul edilir. Tarama genişliği, iz sayısı, radar hedefleri ve doz hızı temsili değerlerdir; gerçek aygıt verisi veya güvenlik eşiği değildir.',
    legend: [
      { color: PALETTE.blue, label: 'TÜBİTAK UZAY — Uydu' },
      { color: PALETTE.violet, label: 'CERN — Hızlandırıcı' },
      { color: PALETTE.cyan, label: 'ASELSAN — Hava Radarı' },
      { color: PALETTE.amber, label: 'TENMAK — Zırhlama' }
    ],
    controls: [
      {
        id: 'center',
        label: 'Araştırma Merkezi',
        type: 'select',
        default: 0,
        options: CENTERS_914.map((ct, idx) => ({ value: idx, label: ct.name }))
      },
      { id: 'altKm', label: 'Yörünge Yüksekliği', min: 500, max: 3500, step: 100, default: 2000, unit: 'km', visibleWhen: (st) => Math.round(Number(st.center) || 0) === 0 },
      { id: 'beamTeV', label: 'Çarpışma Enerjisi', min: 1, max: 14, step: 0.5, default: 8.5, unit: 'TeV', visibleWhen: (st) => Math.round(Number(st.center) || 0) === 1 },
      { id: 'radarKm', label: 'Radar Menzili', min: 50, max: 300, step: 10, default: 200, unit: 'km', visibleWhen: (st) => Math.round(Number(st.center) || 0) === 2 },
      { id: 'shieldCm', label: 'Kurşun Zırh Kalınlığı', min: 0, max: 20, step: 1, default: 12, unit: 'cm', visibleWhen: (st) => Math.round(Number(st.center) || 0) === 3 },
      { id: 'precision', label: 'Sensör Hassasiyeti', min: 1, max: 5, step: 1, default: 3, unit: 'svy', visibleWhen: (st) => Math.round(Number(st.center) || 0) !== 3 }
    ],
    presets: [
      { label: 'TÜBİTAK — Yer Uydusu', values: { center: 0, altKm: 1600, precision: 4 } },
      { label: 'CERN — Hızlandırıcı', values: { center: 1, beamTeV: 13.0, precision: 5 } },
      { label: 'ASELSAN — Hava Radarı', values: { center: 2, radarKm: 240, precision: 4 } },
      { label: 'TENMAK — Radyasyon Zırhı', values: { center: 3, shieldCm: 14, precision: 3 } }
    ],
    probe: {
      question: 'TENMAK radyasyon güvenliği laboratuvarında kaynağın önüne konulan kurşun zırh kalınlığı artırıldığında dedektörün ölçtüğü doz hızı nasıl değişir?',
      options: ['Hızla artar', 'Belirgin biçimde azalır', 'Hiç değişmez', 'Önce artar sonra sabitlenir'],
      correct: 1,
      explanation: 'Yoğun kurşun zırh tabakası yüksek enerjili ışınların büyük kısmını soğurduğu için kalınlık arttıkça dedektöre ulaşan radyasyon dozu hızla azalır.'
    },
    init(state) {
      state.angle = 0;
      state.time = 0;
      state.burst = 0;
    },
    update(state, dt) {
      const cIdx = clamp(Math.round(Number(state.center) || 0), 0, CENTERS_914.length - 1);
      const mode = CENTERS_914[cIdx].mode;
      const { value, fraction: p } = researchSetup(state, mode);
      state.time = (state.time || 0) + dt;
      if (mode === 'orbit') {
        const radiusKm = R_EARTH / 1000 + value;
        const speed = 1500 * orbitalSpeed(value) / radiusKm;
        state.angle = ((state.angle || 0) + dt * speed) % (Math.PI * 2);
      } else if (mode === 'lhc') {
        const speed = lerp(1.8, 4.2, p);
        const prev = state.angle || 0;
        state.angle = (prev + dt * speed) % (Math.PI * 2);
        if (Math.sin(prev) <= 0.96 && Math.sin(state.angle) > 0.96) {
          state.burst = 1.0;
        }
        state.burst = Math.max(0, (state.burst || 0) - dt * 2.1);
      } else if (mode === 'radar') {
        const sweepSpeed = 1.15 + (state.precision || 3) * 0.22;
        state.angle = ((state.angle || 0) + dt * sweepSpeed) % (Math.PI * 2);
      } else {
        state.angle = ((state.angle || 0) + dt * 2.4) % (Math.PI * 2);
      }
    },
    render2D(lab, state) {
      lab.setView(0, 0.05, 15.6);
      const ctx = lab.ctx;
      const c = lab.colors;
      const cIdx = clamp(Math.round(Number(state.center) || 0), 0, CENTERS_914.length - 1);
      const info = CENTERS_914[cIdx];
      const { value, fraction: p } = researchSetup(state, info.mode);
      const prec = clamp(Number(state.precision) || 3, 1, 5);
      const ang = state.angle || 0;
      const t = state.time || 0;

      // Studio mission console base bench
      lab.drawLabBench(-3.3, -7.6, 7.6, { thickness: 0.42, ticks: true });

      if (info.mode === 'orbit') {
        // TÜBİTAK UZAY: Earth + ground-observation satellite + scanning swath cone
        const vOrb = orbitalSpeed(value);
        const swathKm = Math.round(120 + p * 680);
        const visR = lerp(1.75, 3.05, p);
        const cp = lab.toScreen(-0.8, 0.15);
        const er = 1.08 * lab.scale;

        ctx.save();
        // Dashed orbit path
        ctx.strokeStyle = info.color;
        ctx.setLineDash([6, 5]);
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.arc(cp.x, cp.y, visR * lab.scale, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);

        // Earth atmosphere glow
        const atmG = ctx.createRadialGradient(cp.x, cp.y, er * 0.85, cp.x, cp.y, er * 1.32);
        atmG.addColorStop(0, 'rgba(56, 189, 248, 0.36)');
        atmG.addColorStop(1, 'rgba(56, 189, 248, 0)');
        ctx.fillStyle = atmG;
        ctx.beginPath();
        ctx.arc(cp.x, cp.y, er * 1.32, 0, Math.PI * 2);
        ctx.fill();

        // Satellite position
        const sx = -0.8 + visR * Math.cos(ang);
        const sy = 0.15 + visR * Math.sin(ang);
        const spSat = lab.toScreen(sx, sy);

        // Translucent green ground-scan swath cone from satellite to Earth surface
        const coneHalfAngle = lerp(0.24, 0.46, p);
        const toEarthAng = Math.atan2(cp.y - spSat.y, cp.x - spSat.x);
        const distToSurface = Math.max(10, visR * lab.scale - er * 0.92);
        const leftX = spSat.x + Math.cos(toEarthAng - coneHalfAngle) * distToSurface;
        const leftY = spSat.y + Math.sin(toEarthAng - coneHalfAngle) * distToSurface;
        const rightX = spSat.x + Math.cos(toEarthAng + coneHalfAngle) * distToSurface;
        const rightY = spSat.y + Math.sin(toEarthAng + coneHalfAngle) * distToSurface;
        const coneG = ctx.createLinearGradient(spSat.x, spSat.y, (leftX + rightX) / 2, (leftY + rightY) / 2);
        coneG.addColorStop(0, 'rgba(16, 185, 129, 0.50)');
        coneG.addColorStop(1, 'rgba(16, 185, 129, 0.10)');
        ctx.fillStyle = coneG;
        ctx.beginPath();
        ctx.moveTo(spSat.x, spSat.y);
        ctx.lineTo(leftX, leftY);
        ctx.lineTo(rightX, rightY);
        ctx.closePath();
        ctx.fill();

        // 3D shaded Earth
        const earthG = ctx.createRadialGradient(cp.x - er * 0.32, cp.y - er * 0.32, 4, cp.x, cp.y, er);
        earthG.addColorStop(0, '#38bdf8');
        earthG.addColorStop(0.58, '#0284c7');
        earthG.addColorStop(1, '#0c4a6e');
        ctx.fillStyle = earthG;
        ctx.beginPath();
        ctx.arc(cp.x, cp.y, er, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#10b981';
        ctx.beginPath();
        ctx.arc(cp.x - 14, cp.y - 9, 15, 0, Math.PI * 2);
        ctx.arc(cp.x + 15, cp.y + 11, 12, 0, Math.PI * 2);
        ctx.fill();

        // Spacecraft with gold foil bus & blue photovoltaic wings
        ctx.translate(spSat.x, spSat.y);
        ctx.rotate(-ang);
        ctx.fillStyle = '#1d4ed8';
        ctx.strokeStyle = '#93c5fd';
        ctx.lineWidth = 1.2;
        ctx.fillRect(-24, -4.5, 16, 9);
        ctx.strokeRect(-24, -4.5, 16, 9);
        ctx.fillRect(8, -4.5, 16, 9);
        ctx.strokeRect(8, -4.5, 16, 9);
        ctx.fillStyle = '#f59e0b';
        ctx.strokeStyle = '#fef08a';
        ctx.beginPath();
        ctx.roundRect(-6.5, -6.5, 13, 13, 2.5);
        ctx.fill();
        ctx.stroke();
        ctx.restore();

        lab.drawAnalogGauge(5.1, 1.15, 1.05, vOrb, 8.5, 'Yörünge Hızı', 'km/s', info.color, false);
        lab.drawAnalogGauge(5.1, -1.45, 0.95, swathKm, 900, 'Tarama Genişliği', 'km', PALETTE.emerald, false);
        lab.drawVector(sx, sy, -Math.sin(ang) * 1.25, Math.cos(ang) * 1.25, { color: PALETTE.emerald, label: 'Hız' });
      } else if (info.mode === 'lhc') {
        // CERN: Superconducting accelerator ring + detector collision shower
        const visR = 2.45;
        const cp = lab.toScreen(-0.8, 0.15);
        const rPx = visR * lab.scale;
        const energyTeV = value;
        const tracks = simulatedTrackCount(energyTeV, prec);

        ctx.save();
        // Cryostat tunnel glow
        const tunG = ctx.createRadialGradient(cp.x, cp.y, Math.max(0, rPx - 16), cp.x, cp.y, rPx + 16);
        tunG.addColorStop(0, 'rgba(139, 92, 246, 0)');
        tunG.addColorStop(0.5, 'rgba(139, 92, 246, 0.34)');
        tunG.addColorStop(1, 'rgba(139, 92, 246, 0)');
        ctx.strokeStyle = tunG;
        ctx.lineWidth = 26;
        ctx.beginPath();
        ctx.arc(cp.x, cp.y, rPx, 0, Math.PI * 2);
        ctx.stroke();

        ctx.strokeStyle = info.color;
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.arc(cp.x, cp.y, rPx, 0, Math.PI * 2);
        ctx.stroke();

        // 8 superconducting blue dipoles + 4 amber detector stations
        for (let k = 0; k < 8; k++) {
          const a = (k * Math.PI) / 4;
          const mx = cp.x + Math.cos(a) * rPx;
          const my = cp.y - Math.sin(a) * rPx;
          ctx.save();
          ctx.translate(mx, my);
          ctx.rotate(-a);
          if (k % 2 === 0) {
            ctx.fillStyle = '#d97706';
            ctx.strokeStyle = '#fef08a';
            ctx.lineWidth = 1.4;
            ctx.beginPath();
            ctx.roundRect(-9, -7, 18, 14, 3);
            ctx.fill();
            ctx.stroke();
          } else {
            ctx.fillStyle = '#2563eb';
            ctx.strokeStyle = '#93c5fd';
            ctx.lineWidth = 1.3;
            ctx.beginPath();
            ctx.roundRect(-6, -9, 12, 18, 4);
            ctx.fill();
            ctx.stroke();
          }
          ctx.restore();
        }

        // Counter-rotating luminous proton bunches
        const sp1 = lab.toScreen(-0.8 + visR * Math.cos(ang), 0.15 + visR * Math.sin(ang));
        const sp2 = lab.toScreen(-0.8 + visR * Math.cos(-ang + Math.PI), 0.15 + visR * Math.sin(-ang + Math.PI));
        [[sp1, PALETTE.amber], [sp2, PALETTE.cyan]].forEach(([sp, col]) => {
          const g = ctx.createRadialGradient(sp.x, sp.y, 1, sp.x, sp.y, 14);
          g.addColorStop(0, '#ffffff');
          g.addColorStop(0.42, col);
          g.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(sp.x, sp.y, 14, 0, Math.PI * 2);
          ctx.fill();
        });

        // Central circular detector preview displaying collision shower tracks!
        const detR = rPx * 0.56;
        ctx.fillStyle = 'rgba(15, 23, 42, 0.90)';
        ctx.strokeStyle = '#64748b';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(cp.x, cp.y, detR, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        const pulse = 0.45 + 0.55 * Math.max(state.burst || 0, 0.35 + 0.3 * Math.sin(t * 4));
        const rayCount = Math.min(24, Math.max(6, Math.round(tracks * 0.55)));
        for (let i = 0; i < rayCount; i++) {
          const ta = (i * Math.PI * 2) / rayCount + 0.18 * Math.sin(i * 3.1);
          const len = detR * (0.48 + 0.44 * ((i * 7) % 5) / 4) * pulse;
          const curve = (i % 2 === 0 ? 1 : -1) * 16;
          ctx.strokeStyle = i % 3 === 0 ? '#f59e0b' : (i % 3 === 1 ? '#38bdf8' : '#c084fc');
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(cp.x, cp.y);
          ctx.quadraticCurveTo(
            cp.x + Math.cos(ta + 0.25) * len * 0.55 + curve * 0.25,
            cp.y + Math.sin(ta + 0.25) * len * 0.55,
            cp.x + Math.cos(ta) * len,
            cp.y + Math.sin(ta) * len
          );
          ctx.stroke();
        }
        // Collision core flash
        const coreG = ctx.createRadialGradient(cp.x, cp.y, 1, cp.x, cp.y, 18 * pulse);
        coreG.addColorStop(0, '#ffffff');
        coreG.addColorStop(0.5, 'rgba(250, 204, 21, 0.75)');
        coreG.addColorStop(1, 'rgba(139, 92, 246, 0)');
        ctx.fillStyle = coreG;
        ctx.beginPath();
        ctx.arc(cp.x, cp.y, 18 * pulse, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        lab.drawAnalogGauge(5.1, 1.15, 1.05, energyTeV, 15, 'Çarpışma Enerjisi', 'TeV', info.color, false);
        lab.drawAnalogGauge(5.1, -1.45, 0.95, tracks, 55, 'Parçacık İzi', 'adet', PALETTE.amber, false);
      } else if (info.mode === 'radar') {
        // ASELSAN: Active Phased-Array Air Defense PPI Radar Console
        const cp = lab.toScreen(-0.8, 0.15);
        const radR = 2.65 * lab.scale;
        const maxRangeKm = value;
        const activeR = radR * maxRangeKm / RESEARCH_RANGES.radar.max;

        ctx.save();
        // Dark radar bezel & phosphor display
        const bezelG = ctx.createRadialGradient(cp.x, cp.y, radR * 0.1, cp.x, cp.y, radR * 1.08);
        bezelG.addColorStop(0, '#042f2e');
        bezelG.addColorStop(0.85, '#021c1e');
        bezelG.addColorStop(1, '#1e293b');
        ctx.fillStyle = bezelG;
        ctx.strokeStyle = '#334155';
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.arc(cp.x, cp.y, radR, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Concentric range rings & crosshairs
        ctx.strokeStyle = 'rgba(16, 185, 129, 0.28)';
        ctx.lineWidth = 1.2;
        for (let r = 1; r <= 4; r++) {
          ctx.beginPath();
          ctx.arc(cp.x, cp.y, (radR * r) / 4, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.beginPath();
        ctx.moveTo(cp.x - radR, cp.y);
        ctx.lineTo(cp.x + radR, cp.y);
        ctx.moveTo(cp.x, cp.y - radR);
        ctx.lineTo(cp.x, cp.y + radR);
        ctx.stroke();

        // Active range ring highlight
        ctx.strokeStyle = 'rgba(34, 211, 238, 0.72)';
        ctx.setLineDash([5, 4]);
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(cp.x, cp.y, activeR, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);

        // Sweeping phosphor green radar wedge
        const sweepSteps = 18;
        for (let s = 0; s < sweepSteps; s++) {
          const a0 = ang - (s * 0.045);
          const a1 = a0 - 0.048;
          ctx.fillStyle = `rgba(16, 185, 129, ${(0.34 * (1 - s / sweepSteps)).toFixed(3)})`;
          ctx.beginPath();
          ctx.moveTo(cp.x, cp.y);
          ctx.arc(cp.x, cp.y, activeR, -a0, -a1, false);
          ctx.closePath();
          ctx.fill();
        }
        // Leading sweep line
        ctx.strokeStyle = '#34d399';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(cp.x, cp.y);
        ctx.lineTo(cp.x + Math.cos(ang) * activeR, cp.y - Math.sin(ang) * activeR);
        ctx.stroke();

        // 4 aerial targets orbiting slowly; flare when inside active range and swept!
        let detectedCount = 0;
        RADAR_TARGETS.forEach((tg) => {
          const tR = radR * tg.rFrac;
          if (tg.rFrac * RESEARCH_RANGES.radar.max <= maxRangeKm) {
            detectedCount++;
            const ta = ((tg.baseA + t * tg.speed) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
            const diff = ((ang - ta) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
            const glow = Math.max(0.28, 1 - diff / 3.2);
            const tx = cp.x + Math.cos(ta) * tR;
            const ty = cp.y - Math.sin(ta) * tR;

            ctx.fillStyle = `rgba(34, 211, 238, ${glow.toFixed(2)})`;
            ctx.beginPath();
            ctx.arc(tx, ty, 5.5, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = `rgba(250, 204, 21, ${(glow * 0.9).toFixed(2)})`;
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.arc(tx, ty, 11 + (1 - glow) * 6, 0, Math.PI * 2);
            ctx.stroke();
          }
        });
        ctx.restore();

        lab.drawAnalogGauge(5.1, 1.15, 1.05, maxRangeKm, 350, 'Radar Menzili', 'km', info.color, false);
        lab.drawAnalogGauge(5.1, -1.45, 0.95, detectedCount, 4, 'Tespit Edilen', 'hedef', PALETTE.emerald, false);
      } else {
        // TENMAK: Medical Isotope Radiation Shielding & Geiger Safety Console
        const thickCm = value;
        const doseRate = simulatedDoseRate(thickCm); // µSv/h
        const lowReading = doseRate < 20;

        // Isotope source collimator on left
        const srcPos = lab.toScreen(-5.4, 0.25);
        const wallPos = lab.toScreen(-1.1, 0.25);
        const detPos = lab.toScreen(2.7, 0.25);
        const wallW = p * 78;

        ctx.save();
        // Lead source housing
        ctx.fillStyle = '#334155';
        ctx.strokeStyle = '#94a3b8';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(srcPos.x - 36, srcPos.y - 36, 72, 72, 10);
        ctx.fill();
        ctx.stroke();

        // Glowing isotope core
        const isoG = ctx.createRadialGradient(srcPos.x + 12, srcPos.y, 2, srcPos.x + 12, srcPos.y, 24);
        isoG.addColorStop(0, '#fef08a');
        isoG.addColorStop(0.5, '#f59e0b');
        isoG.addColorStop(1, 'rgba(245, 158, 11, 0)');
        ctx.fillStyle = isoG;
        ctx.beginPath();
        ctx.arc(srcPos.x + 12, srcPos.y, 24, 0, Math.PI * 2);
        ctx.fill();

        // Incident high-energy rays from source to shield wall
        for (let r = -2; r <= 2; r++) {
          const yOff = r * 14;
          const phase = (t * 90 + r * 18) % 60;
          ctx.strokeStyle = 'rgba(245, 158, 11, 0.85)';
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          for (let x = srcPos.x + 32; x <= wallPos.x - wallW / 2; x += 6) {
            const wy = srcPos.y + yOff + Math.sin((x - phase) * 0.16) * 4.5;
            if (x === srcPos.x + 32) ctx.moveTo(x, wy);
            else ctx.lineTo(x, wy);
          }
          ctx.stroke();
        }

        // Adjustable lead shielding barrier
        const wallG = ctx.createLinearGradient(wallPos.x - wallW / 2, 0, wallPos.x + wallW / 2, 0);
        wallG.addColorStop(0, '#475569');
        wallG.addColorStop(0.5, '#94a3b8');
        wallG.addColorStop(1, '#334155');
        ctx.fillStyle = wallG;
        ctx.strokeStyle = '#cbd5e1';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(wallPos.x - wallW / 2, wallPos.y - 84, wallW, 168, 6);
        ctx.fill();
        ctx.stroke();

        // Attenuated rays passing through barrier to Geiger detector
        const passRatio = clamp(doseRate / 100, 0.04, 1);
        const passedLines = Math.max(1, Math.round(passRatio * 5));
        for (let i = 0; i < passedLines; i++) {
          const yOff = (i - (passedLines - 1) / 2) * 16;
          const phase = (t * 90 + i * 21) % 60;
          ctx.strokeStyle = lowReading
            ? `rgba(16, 185, 129, ${(0.35 + passRatio * 0.5).toFixed(2)})`
            : `rgba(239, 68, 68, ${(0.45 + passRatio * 0.5).toFixed(2)})`;
          ctx.lineWidth = 1.9;
          ctx.beginPath();
          for (let x = wallPos.x + wallW / 2; x <= detPos.x - 24; x += 6) {
            const wy = detPos.y + yOff + Math.sin((x - phase) * 0.16) * 3.5;
            if (x === wallPos.x + wallW / 2) ctx.moveTo(x, wy);
            else ctx.lineTo(x, wy);
          }
          ctx.stroke();
        }

        // Cylindrical Geiger-Müller detector probe on right
        ctx.fillStyle = '#1e293b';
        ctx.strokeStyle = lowReading ? PALETTE.emerald : PALETTE.red;
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.roundRect(detPos.x - 24, detPos.y - 44, 48, 88, 12);
        ctx.fill();
        ctx.stroke();

        // Live status LED on detector
        ctx.fillStyle = lowReading ? '#10b981' : '#ef4444';
        ctx.beginPath();
        ctx.arc(detPos.x, detPos.y - 20, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        lab.drawAnalogGauge(5.4, 1.15, 1.05, doseRate, 100, 'Doz Hızı', 'µSv/h', lowReading ? PALETTE.emerald : PALETTE.red, false);
        lab.drawAnalogGauge(5.4, -1.45, 0.95, thickCm, RESEARCH_RANGES.shield.max, 'Kurşun Zırh', 'cm', info.color, false);
        lab.queueLabel('İzotop Kaynağı', -5.4, -1.65, { color: PALETTE.amber });
        lab.queueLabel(`Kurşun Zırh (${fmt(thickCm, 1)} cm)`, -1.1, -2.55, { color: c.text });
        lab.queueLabel('Temsili dedektör okuması', 2.7, -1.65, { color: lowReading ? PALETTE.emerald : PALETTE.red });
      }

      lab.queueLabel(`${info.name} — ${info.role}`, -0.8, 3.75, { color: info.color });
      lab.queueLabel(`Görev: ${info.project}`, -0.8, -3.05, { color: c.text });
    },
    setup3D(vp) {
      const THREE = vp.THREE;
      if (!THREE) return {};
      vp.setCamera([2.1, 5.2, 7.8], [0, 0.72, 0]);
      addBench(vp, 6.85, 5.65, -0.44);
      const fabric = pbrMat(vp, 'darkSteel');
      const hardware = pbrMat(vp, 'steel');
      const brass = pbrMat(vp, 'brass');
      const add = (group, geo, mat, x, y, z) => {
        const part = new THREE.Mesh(vp.track(geo), mat);
        part.position.set(x, y, z);
        part.castShadow = !mat.transparent;
        part.receiveShadow = true;
        group.add(part);
        return part;
      };
      const box = (group, mat, w, h, d, x, y, z) =>
        add(group, new THREE.BoxGeometry(w, h, d), mat, x, y, z);
      const base = (group, w, d) => box(group, fabric, w, 0.12, d, 0, -0.37, 0);
      const surface = document.createElement('canvas');
      surface.width = 256;
      surface.height = 128;
      const g = surface.getContext('2d');
      g.fillStyle = '#1975a4';
      g.fillRect(0, 0, 256, 128);
      g.fillStyle = '#68a383';
      g.strokeStyle = '#438c7a';
      g.lineWidth = 2;
      // Stylized classroom globe silhouette, independent of the orbit calculations.
      const continents = [
        [[17,41],[26,26],[47,21],[52,31],[64,34],[59,48],[49,55],[46,68],[39,62],[35,50],[25,49]],
        [[45,61],[62,67],[70,80],[61,101],[57,113],[51,106],[49,84],[43,73]],
        [[103,48],[113,37],[119,32],[126,35],[129,27],[153,23],[176,21],[197,28],[215,36],[211,51],[200,57],[195,48],[183,65],[168,59],[158,55],[147,60],[140,50],[137,41],[124,45],[118,48]],
        [[109,53],[120,48],[134,53],[142,68],[132,83],[126,93],[118,83],[116,71],[109,65]],
        [[149,54],[160,54],[163,71],[154,74]], [[184,76],[193,71],[207,72],[204,78],[195,79]],
        [[190,88],[204,82],[215,84],[221,99],[208,106],[190,100]], [[60,14],[79,14],[76,30],[66,33]]
      ];
      for (const shape of continents) {
        g.beginPath();
        shape.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
        g.closePath();
        g.fill();
        g.stroke();
      }
      g.fillStyle = '#d7eff4';
      g.fillRect(0, 0, 256, 7);
      g.fillRect(0, 122, 256, 6);
      const globeMap = vp.track(new THREE.CanvasTexture(surface));
      globeMap.colorSpace = THREE.SRGBColorSpace;

      // 1. Orbit Group (TÜBİTAK UZAY)
      const orbitGroup = new THREE.Group();
      const earth = new THREE.Mesh(
        vp.track(new THREE.SphereGeometry(1.05, 32, 24)),
        vp.track(new THREE.MeshStandardMaterial({ map: globeMap, roughness: 0.53 }))
      );
      earth.position.y = 0.8;
      orbitGroup.add(earth);
      const exhibit = add(orbitGroup, new THREE.CylinderGeometry(1.40, 1.57, 0.15, 48), fabric, 0, -0.33, 0);
      const cradle = add(orbitGroup, new THREE.TorusGeometry(0.98, 0.036, 10, 64), brass, 0, 0.80, 0);
      cradle.rotation.y = Math.PI / 7;
      for (const x of [-0.94, 0.94]) box(orbitGroup, hardware, 0.08, 0.95, 0.10, x, 0.19, 0);
      exhibit.receiveShadow = true;
      const orbRing = new THREE.Mesh(
        vp.track(new THREE.TorusGeometry(2.5, 0.03, 8, 64)),
        vp.track(new THREE.MeshBasicMaterial({ color: 0x94a3b8, transparent: true, opacity: 0.55 }))
      );
      orbRing.rotation.x = Math.PI / 2;
      orbRing.position.y = 0.8;
      orbitGroup.add(orbRing);
      const sat = new THREE.Group();
      const satBody = new THREE.Mesh(
        vp.track(new THREE.BoxGeometry(0.28, 0.22, 0.28)),
        vp.track(new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.6, roughness: 0.3 }))
      );
      const satPanel = new THREE.Mesh(
        vp.track(new THREE.BoxGeometry(0.88, 0.03, 0.24)),
        vp.track(new THREE.MeshStandardMaterial({ color: 0x1d4ed8, metalness: 0.4 }))
      );
      sat.add(satBody, satPanel);
      const solarCell = customMat(vp, { color: 0x427dba, roughness: 0.35, metalness: 0.45 });
      for (const dir of [-1, 1]) {
        for (let col = 0; col < 3; col++) {
          for (const row of [-1, 1]) {
            box(sat, solarCell, 0.071, 0.010, 0.087, dir * (0.18 + col * 0.078), 0.018, row * 0.053);
          }
        }
      }
      const antenna = add(sat, new THREE.CylinderGeometry(0.089, 0.035, 0.043, 16), hardware, 0, 0.139, 0);
      antenna.rotation.x = -Math.PI * 0.26;
      orbitGroup.add(sat);
      vp.simRoot.add(orbitGroup);

      // 2. LHC Group (CERN)
      const lhcGroup = new THREE.Group();
      base(lhcGroup, 5.55, 5.1);
      const cryostat = pbrMat(vp, 'steel', 0x347d9e);
      for (let i = 0; i < 12; i++) {
        const a = i * Math.PI / 6;
        const x = 2.4 * Math.cos(a);
        const z = 2.4 * Math.sin(a);
        box(lhcGroup, hardware, 0.16, 0.78, 0.16, x, 0.12, z);
        const module = box(lhcGroup, cryostat, 0.38, 0.27, 0.51, x, 0.49, z);
        module.rotation.y = -a;
      }
      const torus = new THREE.Mesh(
        vp.track(new THREE.TorusGeometry(2.4, 0.14, 16, 64)),
        vp.track(new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.4, metalness: 0.6 }))
      );
      torus.rotation.x = Math.PI / 2;
      torus.position.y = 0.6;
      lhcGroup.add(torus);
      const p1 = new THREE.Mesh(
        vp.track(new THREE.SphereGeometry(0.16, 16, 16)),
        vp.track(new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xf59e0b, emissiveIntensity: 0.8 }))
      );
      const p2 = new THREE.Mesh(
        vp.track(new THREE.SphereGeometry(0.16, 16, 16)),
        vp.track(new THREE.MeshStandardMaterial({ color: 0x06b6d4, emissive: 0x06b6d4, emissiveIntensity: 0.8 }))
      );
      lhcGroup.add(p1, p2);
      const detector = new THREE.Group();
      detector.position.set(0, 0.59, 2.4);
      for (const radius of [0.25, 0.36, 0.48]) {
        const layer = add(detector, new THREE.TorusGeometry(radius, 0.026, 9, 32), brass, 0, 0, 0);
        layer.rotation.y = Math.PI / 2;
      }
      const eventLamp = add(detector, new THREE.SphereGeometry(0.097, 12, 10),
        customMat(vp, { color: 0xf3c558, emissive: 0xff9922, emissiveIntensity: 1 }), 0, 0, 0);
      lhcGroup.add(detector);
      vp.simRoot.add(lhcGroup);

      // 3. Radar Group (ASELSAN)
      const radarGroup = new THREE.Group();
      base(radarGroup, 5.43, 5.12);
      const radarDisk = new THREE.Mesh(
        vp.track(new THREE.CylinderGeometry(2.4, 2.4, 0.12, 48)),
        vp.track(new THREE.MeshStandardMaterial({ color: 0x064e3b, roughness: 0.6 }))
      );
      radarDisk.position.y = 0.2;
      radarGroup.add(radarDisk);
      const radarTrace = customMat(vp, { color: 0x5aae9e, emissive: 0x18735f, emissiveIntensity: 0.4 });
      for (const radius of [0.60, 1.2, 1.8, 2.38]) {
        const scaleRing = add(radarGroup, new THREE.TorusGeometry(radius, 0.012, 6, 64), radarTrace, 0, 0.267, 0);
        scaleRing.rotation.x = Math.PI / 2;
      }
      box(radarGroup, radarTrace, 4.71, 0.012, 0.018, 0, 0.267, 0);
      box(radarGroup, radarTrace, 0.018, 0.012, 4.71, 0, 0.267, 0);
      const echoMat = customMat(vp, { color: 0xaaf5ec, emissive: 0x36cabc, emissiveIntensity: 0.85 });
      const radarTargets = RADAR_TARGETS.map(() => add(radarGroup,
        new THREE.SphereGeometry(0.074, 12, 10), echoMat, 0, 0.296, 0));
      const sweepArm = new THREE.Mesh(
        vp.track(new THREE.BoxGeometry(2.2, 0.06, 0.08)),
        vp.track(new THREE.MeshStandardMaterial({ color: 0x34d399, emissive: 0x10b981, emissiveIntensity: 0.7 }))
      );
      sweepArm.position.set(1.1, 0.3, 0);
      const sweepPivot = new THREE.Group();
      sweepPivot.add(sweepArm);
      radarGroup.add(sweepPivot);
      vp.simRoot.add(radarGroup);

      // 4. Shield Group (TENMAK)
      const shieldGroup = new THREE.Group();
      base(shieldGroup, 5.86, 2.65);
      for (const x of [-2.2, 2.2]) {
        box(shieldGroup, hardware, 0.9, 0.11, 1.03, x, -0.24, 0);
        box(shieldGroup, fabric, 0.18, 0.61, 0.28, x, 0.09, 0);
      }
      for (const z of [-1.03, 1.03]) box(shieldGroup, hardware, 4.1, 0.055, 0.056, 0, -0.23, z);
      const moduleBase = box(shieldGroup, fabric, 0.94, 0.32, 2.18, 0, -0.14, 0);
      moduleBase.castShadow = false;
      const srcBox = new THREE.Mesh(
        vp.track(new THREE.BoxGeometry(0.8, 0.8, 0.8)),
        vp.track(new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xd97706, emissiveIntensity: 0.45 }))
      );
      srcBox.position.set(-2.2, 0.7, 0);
      const leadWall = new THREE.Mesh(
        vp.track(new THREE.BoxGeometry(0.4, 1.8, 1.8)),
        vp.track(new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.7, roughness: 0.35 }))
      );
      leadWall.position.set(0, 0.9, 0);
      const detCyl = new THREE.Mesh(
        vp.track(new THREE.CylinderGeometry(0.32, 0.32, 1.2, 20)),
        vp.track(new THREE.MeshStandardMaterial({ color: 0x10b981, metalness: 0.4, roughness: 0.4 }))
      );
      detCyl.position.set(2.2, 0.7, 0);
      detCyl.rotation.z = Math.PI / 2;
      const detectionWindow = add(shieldGroup, new THREE.CylinderGeometry(0.27, 0.27, 0.055, 24),
        brass, 1.59, 0.70, 0);
      detectionWindow.rotation.z = Math.PI / 2;
      shieldGroup.add(srcBox, leadWall, detCyl);
      vp.simRoot.add(shieldGroup);

      const display = addInstrumentDisplay(vp, vp.simRoot, [0, 2.08, -1.55], 3.12, 0.75);
      return { orbitGroup, earth, orbRing, sat, lhcGroup, p1, p2, eventLamp,
        radarGroup, radarTargets, sweepPivot, sweepArm, shieldGroup, leadWall, detCyl, display };
    },
    update3D(vp, ctx, state) {
      if (!ctx || !ctx.orbitGroup) return;
      const cIdx = clamp(Math.round(Number(state.center) || 0), 0, CENTERS_914.length - 1);
      const mode = CENTERS_914[cIdx].mode;
      const { value, fraction: p } = researchSetup(state, mode);
      const prec = clamp(Number(state.precision) || 3, 1, 5);
      const precScale = 0.72 + prec * 0.14;
      const ang = state.angle || 0;

      ctx.orbitGroup.visible = mode === 'orbit';
      ctx.lhcGroup.visible = mode === 'lhc';
      ctx.radarGroup.visible = mode === 'radar';
      const headings = {
        orbit: 'Uydu yörüngesi',
        lhc: 'Parçacık demetleri',
        radar: 'Radar menzili',
        shield: 'Malzeme ve zayıflama'
      };
      const descriptions = {
        orbit: `${fmt(value, 0)} km  ·  ${fmt(orbitalSpeed(value), 2)} km/s`,
        lhc: `${fmt(value, 1)} TeV  ·  ${simulatedTrackCount(value, prec)} iz`,
        radar: `${fmt(value, 0)} km  ·  ${RADAR_TARGETS.filter(t => t.rFrac * RESEARCH_RANGES.radar.max <= value).length} hedef`,
        shield: `${fmt(value, 0)} cm  ·  ${fmt(simulatedDoseRate(value), 2)} µSv/sa`
      };
      const detail = descriptions[mode];
      ctx.display.paint(`${mode}|${detail}`, g => {
        g.textAlign = 'center';
        g.fillStyle = '#9fcae7';
        g.font = '600 28px system-ui';
        g.fillText(headings[mode], 256, 43);
        g.fillStyle = '#eff9fc';
        g.font = '600 34px system-ui';
        g.fillText(detail, 256, 92);
      });
      ctx.shieldGroup.visible = mode === 'shield';

      if (mode === 'orbit') {
        const visR = lerp(1.7, 3.0, p);
        const sc = visR / 2.5;
        ctx.orbRing.scale.set(sc, sc, 1);
        ctx.sat.position.set(Math.cos(ang) * visR, 0.8, Math.sin(ang) * visR);
        ctx.sat.rotation.y = -ang;
        ctx.sat.scale.setScalar(precScale);
        ctx.earth.rotation.y = ang * 0.13;
      } else if (mode === 'lhc') {
        ctx.p1.position.set(Math.cos(ang) * 2.4, 0.6, Math.sin(ang) * 2.4);
        ctx.p2.position.set(Math.cos(Math.PI - ang) * 2.4, 0.6, Math.sin(Math.PI - ang) * 2.4);
        ctx.p1.scale.setScalar(precScale);
        ctx.p2.scale.setScalar(precScale);
        ctx.eventLamp.scale.setScalar(1 + 2.2 * (state.burst || 0));
        ctx.eventLamp.visible = (state.burst || 0) > 0.02;
      } else if (mode === 'radar') {
        ctx.sweepPivot.rotation.y = -ang;
        const sweepScale = value / RESEARCH_RANGES.radar.max;
        ctx.sweepArm.scale.set(sweepScale, 1, precScale);
        ctx.sweepArm.position.x = 1.1 * sweepScale;
        ctx.radarTargets.forEach((target, i) => {
          const specification = RADAR_TARGETS[i];
          const distance = specification.rFrac * 2.4;
          const position = specification.baseA + (state.time || 0) * specification.speed;
          target.visible = specification.rFrac <= sweepScale;
          target.position.set(distance * Math.cos(position), 0.30, distance * Math.sin(position));
        });
      } else {
        ctx.leadWall.visible = value > 0;
        ctx.leadWall.scale.x = p * 3.2;
        if (ctx.detCyl) ctx.detCyl.material.color.setHex(simulatedDoseRate(value) < 20 ? 0x10b981 : 0xef4444);
      }
    },
    render3D(vp, ctx, state) {
      return this.update3D(vp, ctx, state);
    },
    measure(state) {
      const cIdx = clamp(Math.round(Number(state.center) || 0), 0, CENTERS_914.length - 1);
      const info = CENTERS_914[cIdx];
      const { value, fraction: p } = researchSetup(state, info.mode);
      const { min, max } = RESEARCH_RANGES[info.mode];
      const prec = clamp(Number(state.precision) || 3, 1, 5);

      if (info.mode === 'orbit') {
        const altKm = value;
        const vOrb = orbitalSpeed(altKm);
        const swathKm = Math.round(120 + p * 680);
        return {
          metrics: [
            { label: 'Yörünge Yüksekliği', value: fmt(altKm, 0), unit: 'km' },
            { label: 'Yörünge Hızı', value: fmt(vOrb, 2), unit: 'km/s' },
            { label: 'Yer Tarama Genişliği', value: fmt(swathKm, 0), unit: 'km' },
            { label: 'Yer Çözünürlüğü', value: fmt(6.0 - prec * 0.9, 1), unit: 'm' }
          ],
          headers: ['Merkez', 'Yükseklik (km)', 'Hız (km/s)', 'Tarama genişliği (km)'],
          row: ['TÜBİTAK UZAY', fmt(altKm, 0), fmt(vOrb, 2), fmt(swathKm, 0)],
          plot: {
            title: 'Yörünge Yüksekliği – Uydu Hızı',
            xLabel: 'Yükseklik (km)',
            yLabel: 'Uydu hızı (km/s)',
            xMin: min,
            xMax: max,
            yMin: 5.5,
            yMax: 8.2,
            color: info.color,
            curveFn: orbitalSpeed,
            point: { x: altKm, y: vOrb }
          }
        };
      }

      if (info.mode === 'lhc') {
        const energyTeV = value;
        const tracks = simulatedTrackCount(energyTeV, prec);
        return {
          metrics: [
            { label: 'Çarpışma Enerjisi', value: fmt(energyTeV, 1), unit: 'TeV' },
            { label: 'Parçacık İzi', value: fmt(tracks, 0), unit: 'adet' },
            { label: 'Sensör Hassasiyeti', value: fmt(prec, 0), unit: 'svy' },
            { label: 'Kariyer Rolü', value: 'Parçacık Fiz.', unit: '' }
          ],
          headers: ['Merkez', 'Enerji (TeV)', 'İz Sayısı'],
          row: ['CERN', fmt(energyTeV, 1), fmt(tracks, 0)],
          plot: {
            title: 'Çarpışma Enerjisi – Parçacık İzi',
            xLabel: 'Çarpışma enerjisi (TeV)',
            yLabel: 'İz sayısı',
            xMin: min,
            xMax: max,
            yMin: 0,
            yMax: 55,
            color: info.color,
            curveFn: (energy) => simulatedTrackCount(energy, prec),
            point: { x: energyTeV, y: tracks }
          }
        };
      }

      if (info.mode === 'radar') {
        const rangeKm = value;
        const targetCount = (range) => RADAR_TARGETS.filter(target => target.rFrac * max <= range).length;
        const targets = targetCount(rangeKm);
        return {
          metrics: [
            { label: 'Radar Menzili', value: fmt(rangeKm, 0), unit: 'km' },
            { label: 'Tespit Hedef', value: fmt(targets, 0), unit: 'adet' },
            { label: 'Tarama Hassasiyeti', value: fmt(prec, 0), unit: 'svy' },
            { label: 'Kariyer Rolü', value: 'Radar Müh.', unit: '' }
          ],
          headers: ['Merkez', 'Menzil (km)', 'Hedef'],
          row: ['ASELSAN', fmt(rangeKm, 0), fmt(targets, 0)],
          plot: {
            title: 'Radar Menzili – Tespit Edilen Hedef',
            xLabel: 'Radar menzili (km)',
            yLabel: 'Hedef sayısı',
            xMin: min,
            xMax: max,
            yMin: 0,
            yMax: RADAR_TARGETS.length,
            color: info.color,
            curveFn: targetCount,
            point: { x: rangeKm, y: targets }
          }
        };
      }

      // shield (TENMAK)
      const thickCm = value;
      const doseRate = simulatedDoseRate(thickCm);
      return {
        metrics: [
          { label: 'Kurşun Zırh', value: fmt(thickCm, 1), unit: 'cm' },
          { label: 'Doz Hızı', value: fmt(doseRate, 1), unit: 'µSv/h' },
          { label: 'Kaynak Okumasına Oran', value: fmt(doseRate, 1), unit: '%' },
          { label: 'Kariyer Rolü', value: 'Sağlık Fiz.', unit: '' }
        ],
        headers: ['Merkez', 'Kalınlık (cm)', 'Temsili doz hızı (µSv/h)'],
        row: ['TENMAK', fmt(thickCm, 1), fmt(doseRate, 1)],
        plot: {
          title: 'Zırh Kalınlığı – Doz Hızı',
          xLabel: 'Zırh kalınlığı (cm)',
          yLabel: 'Doz hızı (µSv/h)',
          xMin: min,
          xMax: max,
          yMin: 0,
          yMax: 110,
          color: info.color,
          curveFn: simulatedDoseRate,
          point: { x: thickCm, y: doseRate }
        }
      };
    }
  },

  /* =========================================================================
   * 4. FİZ.9.2.1 — Temel ve Türetilmiş Fiziksel Nicelikler (KISA MUZ & SI Boyut Analizi)
   * ========================================================================= */
  {
    code: 'FİZ.9.2.1',
    grade: 9,
    theme: 'Kuvvet ve Hareket',
    mode: '2d',
    title: 'Temel ve Türetilmiş Nicelikler',
    skill: 'FBAB2 • Sınıflandırma ve Ölçüm',
    outcome: 'SI birim sistemindeki 7 temel büyüklüğü ölçü aletleriyle eşleştirir; türetilmiş niceliklerin temel ölçümlerden nasıl ortaya çıktığını deneysel olarak sınıflandırır.',
    context: 'Soldaki 7 kalibre edilmiş temel ölçü aletinden (Terazi, Cetvel, Kronometre, Termometre, Ampermetre, Fotometre, Gaz Sayacı) hangilerinin sağdaki dinamik deney tezgâhını beslediğini gözlemleyin.',
    steps: [
      'a) Gözlemleme: Türetilmiş büyüklük seçiciden Kuvvet (N), Basınç (Pa), Enerji (J) ve Güç (W) düzeneklerini seçerek hangi temel ölçü aletlerinin devreye girdiğini izleyin.',
      'b) İlişkilendirme: Kütle, uzunluk ve zaman sürgülerini değiştirerek sağdaki dinamik düzeneğin hareket hızını ve ibre tepkisini karşılaştırın.',
      'c) Çıkarım Yapma: Aynı kütle ve mesafe altında süre kısaldıkça kuvvet ve güç okumalarının nasıl büyüdüğünü grafikten çıkarın.'
    ],
    misconception: 'Kuvvet (Newton) ve ağırlığın temel büyüklük olduğu sanılır; oysa temel büyüklük kütle (kg) olup kuvvet; kütle, uzunluk ve zaman ölçümlerinden türetilmiş bir niceliktir.',
    boundary: 'SI birim sisteminde 7 temel büyüklük tanımlıdır; bu tezgâhta mekanik türetilmiş nicelikler kütle, uzunluk ve zaman ölçümleri üzerinden incelenir.',
    legend: [
      { color: PALETTE.emerald, label: 'Aktif Temel Alet' },
      { color: PALETTE.red, label: 'Türetilmiş Düzenek' },
      { color: PALETTE.slate, label: 'Pasif Temel Alet' }
    ],
    controls: [
      {
        id: 'derived',
        label: 'Türetilmiş Büyüklük',
        type: 'select',
        default: 0,
        options: DERIVED_921.map((d, idx) => ({ value: idx, label: `${d.name} [${d.symbol}]` }))
      },
      { id: 'mVal', label: 'Kütle', min: 1, max: 20, step: 1, default: 5, unit: 'kg', visibleWhen: (st) => Math.round(Number(st.derived) || 0) !== 4 },
      { id: 'lVal', label: 'Uzunluk', min: 1, max: 10, step: 0.5, default: 4, unit: 'm' },
      { id: 'tVal', label: 'Zaman', min: 0.5, max: 5.0, step: 0.5, default: 2.0, unit: 's' }
    ],
    presets: [
      { label: 'Kuvvet (N)', values: { derived: 0, mVal: 5, lVal: 4, tVal: 2.0 } },
      { label: 'Basınç (Pa)', values: { derived: 1, mVal: 10, lVal: 2, tVal: 1.0 } },
      { label: 'Enerji (J)', values: { derived: 2, mVal: 4, lVal: 5, tVal: 2.0 } },
      { label: 'Güç (W)', values: { derived: 3, mVal: 6, lVal: 4, tVal: 2.0 } }
    ],
    probe: {
      question: 'Aşağıdaki fiziksel niceliklerden hangisi SI birim sisteminde doğrudan tek bir temel ölçü aletiyle ölçülen temel bir büyüklüktür?',
      options: ['Kuvvet (Newton)', 'Elektrik Akım Şiddeti (Amper)', 'Enerji (Joule)', 'Basınç (Pascal)'],
      correct: 1,
      explanation: 'SI sistemindeki 7 temel büyüklükten biri Elektrik Akım Şiddeti (Ampermetre ile ölçülür); Kuvvet, Enerji ve Basınç ise türetilmiş büyüklüklerdir.'
    },
    init() {},
    update() {},
    render2D(lab, state) {
      const narrow = lab.width - lab.insets.left - lab.insets.right < 610;
      lab.setView(0, 0, narrow ? 12.2 : 16.2, '', narrow ? 14.0 : 8.2);
      const { ctx, colors: c } = lab;
      const dIdx = clamp(Math.round(Number(state.derived) || 0), 0, DERIVED_921.length - 1);
      const d = DERIVED_921[dIdx];
      const val = state.mVal ** d.expM * state.lVal ** d.expL * state.tVal ** d.expT;
      const t = state.t || 0;
      const rigX = narrow ? 0 : 3.7;
      const rigY = narrow ? -3.1 : 0;
      const listX = narrow ? 0 : -4.4;
      const listY = narrow ? 3.15 : 0;
      const accent = lab.isDark ? '#65dcc5' : '#07695f';

      const active = new Set();
      if (d.expM !== 0) active.add(0);
      if (d.expL !== 0) active.add(5);
      if (d.expT !== 0) active.add(6);

      const listHalfW = narrow ? 5.65 : 3.15;
      const listHalfH = narrow ? 3.12 : 3.62;
      const rigHalfW = narrow ? 5.65 : 3.65;
      const rigHalfH = narrow ? 2.99 : 3.62;
      lab.drawCircuitPanel(listX - listHalfW, listY + listHalfH, listX + listHalfW, listY - listHalfH);
      lab.drawCircuitPanel(rigX - rigHalfW, rigY + rigHalfH, rigX + rigHalfW, rigY - rigHalfH);
      lab.queueLabel('SI temel nicelikleri', listX, listY + listHalfH - 0.48, { plain: true, bold: true, size: 13 });
      lab.queueLabel(`${d.name} · ${fmt(val, 2)} ${d.symbol}`, rigX, rigY + rigHalfH - 0.48,
        { color: d.color, bold: true, size: 13 });

      FUNDAMENTAL_SI.forEach((item, i) => {
        const halfWidth = narrow ? 2.53 : 2.68;
        const halfHeight = narrow ? 0.53 : 0.34;
        const x = narrow ? (i % 2 ? 2.73 : -2.73) : listX;
        const y = listY + (narrow ? 1.70 - Math.floor(i / 2) * 1.18 : 2.34 - i * 0.81);
        const left = lab.toScreen(x - halfWidth, y + halfHeight);
        const right = lab.toScreen(x + halfWidth, y - halfHeight);
        const mid = lab.toScreen(x, y);
        const bw = right.x - left.x;
        const bh = right.y - left.y;
        const on = active.has(i);

        ctx.save();
        ctx.fillStyle = on ? (lab.isDark ? '#17463f' : '#dcf3ee') : c.pillBg;
        ctx.strokeStyle = on ? accent : c.pillBorder;
        ctx.lineWidth = on ? 1.2 : 0.75;
        ctx.beginPath();
        ctx.roundRect(left.x, left.y, bw, bh, 4);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = on ? accent : c.textMuted;
        ctx.beginPath();
        ctx.arc(left.x + 7, mid.y, 2.6, 0, Math.PI * 2);
        ctx.fill();

        const textSize = clamp(lab.scale * (narrow ? 0.38 : 0.21), 8.5, 13.5);
        const draw = (label, yPx, size, weight) => {
          ctx.font = `${weight} ${size}px system-ui, sans-serif`;
          ctx.textAlign = 'left';
          ctx.textBaseline = 'middle';
          ctx.fillText(label, left.x + 14, yPx, Math.max(1, bw - 21));
        };
        ctx.fillStyle = c.text;
        const name = `${item.name} (${item.unit})`;
        if (narrow || bw < 225) {
          draw(name, mid.y - bh * 0.23, textSize, 650);
          ctx.fillStyle = on ? accent : c.textMuted;
          draw(item.tool, mid.y + bh * 0.22, textSize * 0.92, 500);
        } else {
          draw(`${name}   ·   ${item.tool}`, mid.y, textSize, 600);
        }
        ctx.restore();
      });

      const deck = rigY - 1.65;
      lab.drawLabBench(deck, rigX - rigHalfW + 0.35, rigX + rigHalfW - 0.35, { thickness: 0.22, material: 'steel' });
      if (dIdx === 0 || dIdx === 4) {
        const cycle = (t * clamp(1.2 / state.tVal, 0.4, 2.6)) % 1;
        const carX = rigX + lerp(-2.45, 0.42, dIdx === 0 ? cycle * cycle : cycle);
        lab.drawCart(carX, deck, 1.22, 0.54, { color: d.color, label: dIdx === 0 ? `${state.mVal} kg` : '', wheelAngle: carX * 2 });
        const mastX = rigX + 1.73;
        lab.drawBlock(mastX, deck + 0.13, 1.04, 0.26, { color: '#355569' });
        lab.drawBlock(mastX, deck + 0.78, 0.27, 1.28, { color: '#728896' });
        if (dIdx === 0) {
          lab.drawSpring(carX + 0.68, deck + 0.57, mastX, deck + 0.57, 11, 0.2, '#607c88');
          lab.drawVector(carX + 0.44, deck + 0.90, clamp(val * 0.04, 0.38, 0.92), 0, { color: d.color, label: 'F' });
        } else {
          lab.drawBlock(mastX - 0.38, deck + 1.28, 0.94, 0.21, { color: '#2b4f67' });
          lab.drawVector(carX + 0.62, deck + 0.93, clamp(val * 0.20, 0.39, 0.92), 0, { color: d.color, label: 'v' });
        }
      } else if (dIdx === 1) {
        const pistonY = rigY + 0.34 - clamp(val / 25, 0.15, 0.75) * 1.05 + Math.sin(t * 2) * 0.06;
        const left = lab.toScreen(rigX - 1.45, rigY + 0.54);
        const right = lab.toScreen(rigX + 1.45, deck);
        const topFluid = lab.toScreen(rigX, pistonY);
        ctx.save();
        ctx.fillStyle = lab.isDark ? '#945c28' : '#e8b35f';
        ctx.fillRect(left.x, topFluid.y, right.x - left.x, right.y - topFluid.y);
        ctx.strokeStyle = c.metal;
        ctx.lineWidth = 2;
        ctx.strokeRect(left.x, left.y, right.x - left.x, right.y - left.y);
        ctx.restore();
        lab.drawBlock(rigX, pistonY + 0.10, 2.87, 0.20, { color: '#6e8897' });
        lab.drawBlock(rigX, pistonY + 0.60, 0.30, 1.0, { color: '#6e8897' });
        lab.drawVector(rigX, pistonY + 1.62, 0, -0.61, { color: d.color, label: 'F' });
      } else {
        const lift = 0.5 - 0.5 * Math.cos(t * clamp(3.0 / state.tVal, 0.8, 4.0));
        const loadY = rigY + lerp(-1.19, 0.53, lift);
        lab.drawBlock(rigX - 1.94, deck + 1.47, 0.30, 2.94, { color: '#6e8897' });
        lab.drawBlock(rigX - 1.03, deck + 2.95, 2.12, 0.21, { color: '#4c6576' });
        lab.drawPulley(rigX, deck + 2.61, 0.39, lift * Math.PI * 2);
        lab.drawCord(rigX, deck + 2.24, rigX, loadY + 0.34, c.metal);
        lab.drawBlock(rigX, loadY, 1.12, 0.61, { color: d.color, label: `${state.mVal} kg` });
      }

      lab.queueLabel(d.tool, rigX, rigY - rigHalfH + 0.56, { color: c.text, plain: true, bold: true });
    },
    measure(state) {
      const dIdx = clamp(Math.round(Number(state.derived) || 0), 0, DERIVED_921.length - 1);
      const d = DERIVED_921[dIdx];
      const evalAtT = (tv) => Math.pow(state.mVal, d.expM) * Math.pow(state.lVal, d.expL) * Math.pow(Math.max(0.4, tv), d.expT);
      const val = evalAtT(state.tVal);
      const yMax = Math.max(10, Math.ceil(evalAtT(0.5) * 1.1));
      const siBreakdown = ['kg·m/s²', 'kg/(m·s²)', 'kg·m²/s²', 'kg·m²/s³', 'm/s'][dIdx] || d.symbol;
      return {
        metrics: [
          { label: d.name, value: fmt(val, 2), unit: d.symbol },
          { label: 'SI Temel Açılımı', value: siBreakdown, unit: '' },
          { label: 'Ölçü Aleti', value: d.tool, unit: '' },
          { label: 'Sınıf', value: 'Türetilmiş', unit: '' }
        ],
        headers: ['Nicelik', 'm (kg)', 'L (m)', 't (s)', `Sonuç (${d.symbol})`],
        row: [d.name, fmt(state.mVal, 0), fmt(state.lVal, 1), fmt(state.tVal, 1), fmt(val, 2)],
        plot: {
          title: `${d.name} – Zaman`,
          xLabel: 'Zaman (s)',
          yLabel: `${d.name} (${d.symbol})`,
          xMin: 0.5,
          xMax: 5.0,
          yMin: 0,
          yMax,
          color: d.color,
          curveFn: evalAtT,
          point: { x: state.tVal, y: Math.min(yMax, val) }
        }
      };
    }
  },

  /* =========================================================================
   * 5. FİZ.9.2.5 — Doğadaki Dört Temel Kuvvet
   * ========================================================================= */
  {
    code: 'FİZ.9.2.5',
    grade: 9,
    theme: 'Kuvvet ve Hareket',
    mode: '2d',
    title: 'Doğadaki Dört Temel Kuvvet',
    skill: 'FBAB2 • Sınıflandırma ve Karşılaştırma',
    outcome: 'Güçlü nükleer, elektromanyetik, zayıf nükleer ve kütle çekim kuvvetlerinin etki menzillerini ve bağıl şiddetlerini karşılaştırır.',
    context: 'Etkileşim mesafesini çekirdek ölçeğinden (10^-15 m) gezegen ölçeğine (10^7 m) değiştirerek hangi temel kuvvetin baskın olduğunu ve menzil farklarını keşfedin.',
    steps: [
      'Mesafe mertebesini n = -15 (çekirdek içi) yapıp Güçlü Nükleer Kuvvetin neden en şiddetli kuvvet olduğunu gözlemleyin.',
      'Mesafeyi n = -10 (atom çapı) düzeyine getirerek nükleer kuvvetlerin sıfırlandığını ve Elektromanyetik Kuvvetin baskın hale geldiğini inceleyin.',
      'Mesafeyi n = +7 (Dünya-Ay ölçeği) yaparak elektriksel olarak nötr gök cisimleri arasında yalnızca Kütle Çekim Kuvvetinin hakim olduğunu doğrulayın.'
    ],
    misconception: 'Kütle çekim kuvvetinin en güçlü kuvvet olduğu sanılır; oysa iki proton arasındaki kütle çekimi güçlü nükleer kuvvetten yaklaşık 10^38 kat daha zayıftır, ancak sonsuz menzilli ve daima çekici olduğu için kozmik ölçekte baskındır.',
    boundary: 'Bağıl şiddetler logaritmik (log_10) ölçekte, kısa menzilli nükleer kuvvetler ise Yukawa sönümlenme yaklaşımıyla gösterilir.',
    legend: [
      { color: PALETTE.red, label: 'Güçlü Nükleer' },
      { color: PALETTE.blue, label: 'Elektromanyetik' },
      { color: PALETTE.violet, label: 'Zayıf Nükleer' },
      { color: PALETTE.amber, label: 'Kütle Çekim' }
    ],
    controls: [
      { id: 'logR', label: 'Mesafe (10^n m)', min: -16, max: 7, step: 0.5, default: -15, unit: 'n' }
    ],
    presets: [
      { label: 'Çekirdek (10^-15 m)', values: { logR: -15 } },
      { label: 'Atom (10^-10 m)', values: { logR: -10 } },
      { label: 'Günlük (10^0 m)', values: { logR: 0 } },
      { label: 'Gezegen (10^7 m)', values: { logR: 7 } }
    ],
    probe: {
      question: 'Atom çekirdeğindeki pozitif yüklü protonların elektriksel itmeye rağmen dağılmadan bir arada kalmasını sağlayan temel kuvvet hangisidir?',
      options: ['Kütle Çekim Kuvveti', 'Zayıf Nükleer Kuvvet', 'Güçlü Nükleer Kuvvet', 'Elektromanyetik Kuvvet'],
      correct: 2,
      explanation: 'Güçlü nükleer kuvvet çekirdek ölçeğinde (~10^-15 m) elektromanyetik itmeden yaklaşık 137 kat daha güçlüdür ve nükleonları bir arada tutar.'
    },
    init(state) {
      state.phase = 0;
    },
    update(state, dt) {
      state.phase = (state.phase || 0) + dt;
    },
    render2D(lab, state) {
      const compact = lab.width - lab.insets.left - lab.insets.right < 600;
      lab.setView(0, compact ? 0.02 : 0.2, compact ? 10.5 : 16, '', compact ? 14.0 : 9.0);
      const ctx = lab.ctx;
      const c = lab.colors;
      const f = evalFourForces(state.logR);
      const t = state.phase || 0;

      const benchY = compact ? -5.22 : -2.62;
      lab.drawLabBench(benchY, compact ? -4.72 : -7.71, compact ? 4.72 : 7.71,
        { thickness: 0.32, ticks: true, material: 'steel' });

      // Left panel: Anodized spectrometer frame + 4 relative strength bars (log scale from -45 to +5)
      const bars = [
        { name: 'Güçlü', val: f.strongLog, color: PALETTE.red },
        { name: 'EM', val: f.emLog, color: PALETTE.blue },
        { name: 'Zayıf', val: f.weakLog, color: PALETTE.violet },
        { name: 'Çekim', val: f.gravLog, color: PALETTE.amber }
      ];

      const chartX = compact ? 0 : -3.59;
      const chartHalf = compact ? 4.65 : 3.56;
      const baseY = compact ? 0.77 : -1.94;
      const maxH = compact ? 3.72 : 4.18;
      const pnlTL = lab.toScreen(chartX - chartHalf, baseY + maxH + 0.70);
      const pnlBR = lab.toScreen(chartX + chartHalf, baseY - 0.55);
      ctx.save();
      ctx.fillStyle = lab.isDark ? 'rgba(15, 23, 42, 0.86)' : 'rgba(248, 250, 252, 0.92)';
      ctx.strokeStyle = c.metalLight;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.roundRect(pnlTL.x, pnlTL.y, pnlBR.x - pnlTL.x, pnlBR.y - pnlTL.y, 10);
      ctx.fill();
      ctx.stroke();

      const chartStart = lab.toScreen(chartX - chartHalf + 0.95, baseY);
      const chartEnd = lab.toScreen(chartX + chartHalf - 0.28, baseY);
      ctx.strokeStyle = c.gridMajor;
      ctx.lineWidth = 1;
      ctx.fillStyle = c.textMuted;
      ctx.font = `600 ${clamp(lab.scale * 0.18, 8, 11)}px system-ui`;
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      [-45, -35, -25, -15, -5, 5].forEach((refValue) => {
        const y = chartStart.y - (refValue + 45) / 50 * maxH * lab.scale;
        ctx.beginPath();
        ctx.moveTo(chartStart.x, y);
        ctx.lineTo(chartEnd.x, y);
        ctx.stroke();
        ctx.fillText(String(refValue), chartStart.x - 4, y);
      });
      ctx.restore();
      lab.queueLabel('Bağıl kuvvet · log₁₀', chartX + 0.35, baseY + maxH + 0.35,
        { color: c.text, plain: true, bold: true });

      bars.forEach((b, i) => {
        const innerLeft = chartX - chartHalf + 0.95;
        const slot = (2 * chartHalf - 1.23) / bars.length;
        const bx = innerLeft + (i + 0.50) * slot;
        const hW = clamp((b.val + 45) / 50, 0, 1) * maxH;
        const pTop = lab.toScreen(bx - slot * 0.27, baseY + hW);
        const pBot = lab.toScreen(bx + slot * 0.27, baseY);
        const bw = pBot.x - pTop.x;
        const bh = pBot.y - pTop.y;
        ctx.save();
        // Metallic 3D bar gradient
        const bGrad = ctx.createLinearGradient(pTop.x, 0, pBot.x, 0);
        bGrad.addColorStop(0, b.color);
        bGrad.addColorStop(0.45, '#ffffff');
        bGrad.addColorStop(1, b.color);
        ctx.fillStyle = b.color;
        ctx.globalAlpha = 0.88;
        ctx.beginPath();
        ctx.roundRect(pTop.x, pBot.y - Math.max(1, bh), bw, Math.max(1, bh), Math.min(5, bw / 4, bh / 2));
        ctx.fill();
        // Specular center highlight strip
        ctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
        if (bh > 6) ctx.fillRect(pTop.x + bw * 0.22, pTop.y + 3, bw * 0.22, bh - 6);
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
        ctx.lineWidth = 1.2;
        ctx.stroke();
        ctx.restore();
        lab.queueLabel(b.name, bx, baseY - 0.27, { color: c.text, plain: true });
      });

      // Right panel: Precision Brushed Metallic Observation Bezel Lens
      const cx = compact ? 0 : 3.55;
      const cy = compact ? -2.48 : 0.45;
      const cp = lab.toScreen(cx, cy);
      const rPx = 2.25 * lab.scale;
      const pBenchR = lab.toScreen(cx, benchY);

      ctx.save();
      // Steel pedestal connecting lens bezel to bench
      const pilG = ctx.createLinearGradient(cp.x - 8, 0, cp.x + 8, 0);
      pilG.addColorStop(0, '#334155');
      pilG.addColorStop(0.5, '#cbd5e1');
      pilG.addColorStop(1, '#1e293b');
      ctx.fillStyle = pilG;
      ctx.fillRect(cp.x - 7, cp.y + rPx, 14, pBenchR.y - (cp.y + rPx));
      ctx.fillStyle = '#d97706';
      ctx.fillRect(cp.x - 16, pBenchR.y - 6, 32, 6);

      // Outer metallic bezel ring
      const bezG = ctx.createLinearGradient(cp.x - rPx, cp.y - rPx, cp.x + rPx, cp.y + rPx);
      bezG.addColorStop(0, lab.isDark ? '#94a3b8' : '#e2e8f0');
      bezG.addColorStop(0.5, lab.isDark ? '#475569' : '#94a3b8');
      bezG.addColorStop(1, lab.isDark ? '#1e293b' : '#475569');
      ctx.fillStyle = bezG;
      ctx.beginPath();
      ctx.arc(cp.x, cp.y, rPx + 8, 0, Math.PI * 2);
      ctx.fill();

      // Deep space dark lens backdrop
      const lBg = ctx.createRadialGradient(cp.x - rPx * 0.2, cp.y - rPx * 0.2, 6, cp.x, cp.y, rPx);
      lBg.addColorStop(0, '#1e293b');
      lBg.addColorStop(1, '#090d16');
      ctx.fillStyle = lBg;
      ctx.strokeStyle = state.logR <= -14.2 ? PALETTE.red : state.logR < 2.5 ? PALETTE.blue : PALETTE.amber;
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.arc(cp.x, cp.y, rPx, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      if (state.logR <= -14.2) {
        // Protons & neutrons bound by gluon springs
        lab.drawSpring(cx - 0.55, cy + 0.35, cx + 0.55, cy + 0.38, 6, 0.22, PALETTE.amber);
        lab.drawSpring(cx - 0.38, cy - 0.50, cx + 0.50, cy - 0.42, 6, 0.22, PALETTE.amber);
        const pts = [[-0.58, 0.38], [0.58, 0.42], [-0.40, -0.52], [0.52, -0.44]];
        pts.forEach(([ox, oy], idx) => {
          const jx = Math.sin(t * 7 + idx) * 0.05;
          const sp = lab.toScreen(cx + ox + jx, cy + oy);
          const ng = ctx.createRadialGradient(sp.x - 4, sp.y - 4, 1, sp.x, sp.y, 16);
          if (idx % 2 === 0) {
            ng.addColorStop(0, '#fca5a5');
            ng.addColorStop(0.5, '#ef4444');
            ng.addColorStop(1, '#7f1d1d');
          } else {
            ng.addColorStop(0, '#93c5fd');
            ng.addColorStop(0.5, '#3b82f6');
            ng.addColorStop(1, '#1e3a8a');
          }
          ctx.fillStyle = ng;
          ctx.beginPath();
          ctx.arc(sp.x, sp.y, 15.5, 0, Math.PI * 2);
          ctx.fill();
        });
      } else if (state.logR < 2.5) {
        // Atom / EM attraction with photon exchange
        ctx.strokeStyle = PALETTE.blue;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(cp.x, cp.y, 1.45 * lab.scale, 0, Math.PI * 2);
        ctx.stroke();
        const nucG = ctx.createRadialGradient(cp.x - 3, cp.y - 3, 1, cp.x, cp.y, 12);
        nucG.addColorStop(0, '#fca5a5');
        nucG.addColorStop(0.5, '#ef4444');
        nucG.addColorStop(1, '#7f1d1d');
        ctx.fillStyle = nucG;
        ctx.beginPath();
        ctx.arc(cp.x, cp.y, 11.5, 0, Math.PI * 2);
        ctx.fill();
        const ex = cp.x + Math.cos(t * 2.5) * 1.45 * lab.scale;
        const ey = cp.y + Math.sin(t * 2.5) * 1.45 * lab.scale;
        ctx.fillStyle = PALETTE.cyan;
        ctx.beginPath();
        ctx.arc(ex, ey, 7.5, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Planetary gravity orbit with 3D shaded sun & planet
        ctx.strokeStyle = PALETTE.amber;
        ctx.setLineDash([5, 5]);
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(cp.x, cp.y, 1.55 * lab.scale, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        const sunG = ctx.createRadialGradient(cp.x - 5, cp.y - 5, 2, cp.x, cp.y, 20);
        sunG.addColorStop(0, '#fef08a');
        sunG.addColorStop(0.55, '#f59e0b');
        sunG.addColorStop(1, '#b45309');
        ctx.fillStyle = sunG;
        ctx.beginPath();
        ctx.arc(cp.x, cp.y, 19, 0, Math.PI * 2);
        ctx.fill();
        const px = cp.x + Math.cos(t * 1.2) * 1.55 * lab.scale;
        const py = cp.y + Math.sin(t * 1.2) * 1.55 * lab.scale;
        ctx.fillStyle = '#38bdf8';
        ctx.beginPath();
        ctx.arc(px, py, 9.5, 0, Math.PI * 2);
        ctx.fill();
      }

      // Lens specular highlight crescent
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.32)';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(cp.x, cp.y, rPx * 0.84, -Math.PI * 0.78, -Math.PI * 0.42);
      ctx.stroke();
      ctx.restore();

      // Interactive horizontal log-scale rail at bottom bench so user can drag directly
      const railY = compact ? -6.10 : -3.28;
      const railLeft = compact ? -4.03 : -6.2;
      const railRight = -railLeft;
      const rL = lab.toScreen(railLeft, railY);
      const rR = lab.toScreen(railRight, railY);
      ctx.save();
      ctx.strokeStyle = c.metalLight;
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(rL.x, rL.y);
      ctx.lineTo(rR.x, rR.y);
      ctx.stroke();
      ctx.restore();
      const knobX = lerp(railLeft, railRight, (state.logR + 16) / 23);
      lab.registerHandle('force_range', knobX, railY, (wx) => {
        const u = clamp((wx - railLeft) / (railRight - railLeft), 0, 1);
        state.logR = Math.round((-16 + u * 23) * 2) / 2;
        if (state.syncUI) state.syncUI();
      }, { color: PALETTE.red, radius: 13 });

      lab.queueLabel(`Mesafe: 10^${fmt(state.logR, 1)} m • Baskın: ${f.dominant}`, 0, compact ? 5.82 : 3.65, { color: c.text });
      lab.queueLabel(`Taşıyıcı: ${f.carrier} • ${f.rangeType}`, cx, compact ? -5.49 : -2.86, { color: PALETTE.amber });
    },
    measure(state) {
      const f = evalFourForces(state.logR);
      return {
        metrics: [
          { label: 'Etkileşim Mesafesi', value: `10^${fmt(state.logR, 1)}`, unit: 'm' },
          { label: 'Baskın Kuvvet', value: f.dominant.split(' ')[0], unit: '' },
          { label: 'Taşıyıcı Parçacık', value: f.carrier, unit: '' },
          { label: 'Menzil', value: f.rangeType.split(' ')[0], unit: '' }
        ],
        headers: ['Mesafe Mertebesi', 'Baskın Kuvvet', 'Taşıyıcı', 'Menzil'],
        row: [`10^${fmt(state.logR, 1)} m`, f.dominant, f.carrier, f.rangeType],
        plot: {
          title: 'Güçlü Nükleer Kuvvet – Mesafe',
          xLabel: 'Mesafe Mertebesi (n)',
          yLabel: 'Bağıl kuvvet, log₁₀',
          xMin: -16,
          xMax: 7,
          yMin: -46,
          yMax: 4,
          color: PALETTE.red,
          curveFn: (lr) => evalFourForces(lr).strongLog,
          point: { x: state.logR, y: f.strongLog }
        }
      };
    }
  },

  /* =========================================================================
   * 6. FİZ.9.2.7 — Hareket Türleri: Öteleme, Dönme, Titreşim ve Sikloid
   * ========================================================================= */
  {
    code: 'FİZ.9.2.7',
    grade: 9,
    theme: 'Kuvvet ve Hareket',
    mode: '2d',
    title: 'Hareket Türleri ve Yuvarlanma',
    skill: 'FBAB2 • Hareket Analizi ve Sınıflandırma',
    outcome: 'Öteleme, dönme ve titreşim hareketlerini ayırt eder; kaymadan yuvarlanan bir tekerleğin hem öteleme hem dönme hareketi yaparak sikloid yörüngesi çizdiğini analiz eder.',
    context: 'Kaymadan yuvarlanan bir bisiklet tekerleğinin üzerindeki reflektör noktasının izlediği sikloid eğrisini, doğrusal öteleme yapan araba ve titreşim yapan basit sarkaç ile eş zamanlı karşılaştırın.',
    steps: [
      'Yuvarlanan tekerleğin üzerindeki kırmızı noktanın yere değdiği anda hızının sıfır, tepe noktasında ise kütle merkezi hızının iki katı olduğunu gözlemleyin.',
      'Tekerlek yarıçapı ve açısal hız değerlerini artırarak tekerleğin ilerleme hızının nasıl değiştiğini inceleyin.',
      'Üst paneldeki doğrusal öteleme (araba) ve titreşim (sarkaç) hareketlerinin yörüngelerini tekerleğin bileşik hareketiyle karşılaştırın.'
    ],
    misconception: 'Yuvarlanan tekerleğin üzerindeki her noktanın yere göre aynı hızda hareket ettiği sanılır; oysa öteleme ve dönme hızlarının vektörel toplamı nedeniyle yerle temas noktasının anlık hızı sıfır, tepe noktasının hızı ise merkez hızının iki katı olur.',
    boundary: 'Tekerlek yatay düzlemde kaymadan yuvarlanır; sarkaç küçük açılı sönümsüz harmonik titreşim yapar.',
    legend: [
      { color: PALETTE.red, label: 'Sikloid ve Kenar Hızı' },
      { color: PALETTE.emerald, label: 'Kütle Merkezi Hızı' },
      { color: PALETTE.indigo, label: 'Titreşim (Sarkaç)' }
    ],
    controls: [
      { id: 'radius', label: 'Tekerlek Yarıçapı', min: 0.6, max: 1.6, step: 0.1, default: 1.0, unit: 'm' },
      { id: 'omega', label: 'Açısal Hız', min: 0.5, max: 3.5, step: 0.25, default: 1.5, unit: 'rad/s' }
    ],
    presets: [
      { label: 'Standart (R = 1 m)', values: { radius: 1.0, omega: 1.5 } },
      { label: 'Hızlı Dönme', values: { radius: 0.9, omega: 3.0 } },
      { label: 'Büyük Tekerlek', values: { radius: 1.5, omega: 1.0 } }
    ],
    probe: {
      question: 'Kaymadan yuvarlanan bir tekerleğin kütle merkezi v süratiyle ilerlerken, tekerleğin en üst noktasının ve yere değen en alt noktasının yere göre anlık süratleri sırasıyla nedir?',
      options: ['v ve v', '2v ve 0', '0 ve 2v', '2v ve v'],
      correct: 1,
      explanation: 'Üst noktada öteleme (v) ve dönme (v) hızları aynı yönlü toplanır (2v); yere değen alt noktada ise zıt yönlü olduklarından birbirini sıfırlar (0).'
    },
    init(state) {
      state.rollT = 0;
      state.finished = false;
    },
    onControlChange(state) {
      state.rollT = 0;
      state.finished = false;
    },
    update(state, dt) {
      const maxSpan = 12.0;
      const vCm = Math.max(0.05, state.radius * state.omega);
      const tEnd = maxSpan / vCm;
      state.rollT = Math.min(tEnd, (state.rollT || 0) + dt);
      if (state.rollT >= tEnd) state.finished = true;
    },
    render2D(lab, state) {
      lab.setView(0, 0.7, 17.3, '', 8.9);
      const ctx = lab.ctx;
      const c = lab.colors;

      const R = state.radius;
      const w = state.omega;
      const t = state.rollT || 0;
      const phi = w * t; // total rotation angle rad
      const xStart = -6.0;
      const yGround = -2.2;
      const cx = xStart + R * phi;
      const cy = yGround + R;

      lab.drawCircuitPanel(-8.12, 4.78, -0.25, 1.42);
      lab.drawCircuitPanel(0.25, 4.78, 8.12, 1.42);
      lab.drawCircuitPanel(-8.12, 1.13, 8.12, -3.38);
      lab.drawLabBench(yGround, -7.78, 7.78, { thickness: 0.29, ticks: true, material: 'steel' });

      // Glowing cycloid trail behind wheel
      ctx.save();
      ctx.strokeStyle = PALETTE.red;
      ctx.globalAlpha = 0.24;
      ctx.lineWidth = 7;
      ctx.beginPath();
      const steps = 120;
      for (let i = 0; i <= steps; i++) {
        const a = (i / steps) * phi;
        const px = xStart + R * (a - Math.sin(a));
        const py = yGround + R * (1 - Math.cos(a));
        const sp = lab.toScreen(px, py);
        if (i === 0) ctx.moveTo(sp.x, sp.y);
        else ctx.lineTo(sp.x, sp.y);
      }
      ctx.stroke();

      ctx.globalAlpha = 0.96;
      ctx.lineWidth = 2.8;
      ctx.stroke();

      // Contact shadow under rolling wheel
      const pContact = lab.toScreen(cx, yGround);
      ctx.fillStyle = 'rgba(0, 0, 0, 0.30)';
      ctx.beginPath();
      ctx.ellipse(pContact.x, pContact.y + 1, R * 0.48 * lab.scale, 4.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Wheel body
      lab.drawPulley(cx, cy, R, phi);

      // Rim reflector point P (starts at bottom at phi = 0) with luminous LED halo
      const px = xStart + R * (phi - Math.sin(phi));
      const py = yGround + R * (1 - Math.cos(phi));
      const sp = lab.toScreen(px, py);
      ctx.save();
      const ledG = ctx.createRadialGradient(sp.x, sp.y, 1, sp.x, sp.y, 14);
      ledG.addColorStop(0, '#ffffff');
      ledG.addColorStop(0.45, PALETTE.red);
      ledG.addColorStop(1, 'rgba(239, 68, 68, 0)');
      ctx.fillStyle = ledG;
      ctx.beginPath();
      ctx.arc(sp.x, sp.y, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Velocity vectors: v_cm and instantaneous v_P
      const vCm = R * w;
      const vPx = R * w * (1 - Math.cos(phi));
      const vPy = R * w * Math.sin(phi);
      const vScale = Math.min(0.45, 1.34 / Math.max(0.01, 2 * vCm));
      lab.drawVector(cx, cy, vCm * vScale, 0, { color: PALETTE.emerald, label: 'v_km' });
      if (Math.hypot(vPx, vPy) > 0.08) {
        lab.drawVector(px, py, vPx * vScale, vPy * vScale, { color: PALETTE.red, label: 'v_P' });
      }

      // Top-left comparison: Pure Translation (Öteleme) on anodized linear rail with stroboscopic markers
      const transY = 2.08;
      lab.drawLabBench(transY, -7.58, -0.83, { thickness: 0.22, ticks: true, material: 'steel' });
      const cartX = -6.0 + ((vCm * t) % 4.0);
      // Stroboscopic equal-spacing trail dots behind cart
      ctx.save();
      for (let g = -5.6; g < cartX - 0.5; g += 0.7) {
        const gp = lab.toScreen(g, transY + 0.35);
        ctx.fillStyle = 'rgba(59, 130, 246, 0.35)';
        ctx.beginPath();
        ctx.arc(gp.x, gp.y, 4, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
      lab.drawCart(cartX, transY, 1.15, 0.44, { color: PALETTE.blue, wheelAngle: 0 });
      lab.drawVector(cartX + 0.58, transY + 0.42, clamp(vCm * 0.28, 0.35, 1.1), 0, { color: PALETTE.cyan, label: 'v' });
      lab.queueLabel('Öteleme', -4.2, 4.27, { color: c.text, bold: true, plain: true });

      // Top-right comparison: Vibration (Titreşim - Harmonic Pendulum with equilibrium axis & sweep envelope)
      const pivX = 4.1;
      const pivY = 3.74;
      const Lpend = 1.50;
      const thPend = 0.44 * Math.cos(Math.sqrt(CONST.g / Lpend) * t);
      const bx = pivX + Lpend * Math.sin(thPend);
      const by = pivY - Lpend * Math.cos(thPend);
      const pendBase = 1.80;
      lab.drawBlock(pivX, pendBase, 4.65, 0.18, { color: '#455f70' });
      for (const side of [-1, 1]) {
        lab.drawBlock(pivX + side * 1.93, (pendBase + pivY) * 0.5, 0.15, pivY - pendBase, { color: '#667e8f' });
      }
      lab.drawBlock(pivX, pivY + 0.03, 4.03, 0.15, { color: '#455f70' });
      // Dashed vertical equilibrium axis + swing arc
      const pEqT = lab.toScreen(pivX, pivY);
      const pEqB = lab.toScreen(pivX, pivY - Lpend);
      ctx.save();
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = c.axis;
      ctx.beginPath();
      ctx.moveTo(pEqT.x, pEqT.y);
      ctx.lineTo(pEqB.x, pEqB.y);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(99, 102, 241, 0.35)';
      ctx.beginPath();
      ctx.arc(pEqT.x, pEqT.y, Lpend * lab.scale, Math.PI * 0.5 - 0.44, Math.PI * 0.5 + 0.44);
      ctx.stroke();
      ctx.restore();
      lab.drawCord(pivX, pivY, bx, by, lab.isDark ? '#bdc7df' : '#405771');
      lab.drawCircuitTerminal(pivX, pivY, '#aabec9');
      const bp = lab.toScreen(bx, by);
      ctx.save();
      const radius = clamp(0.26 * lab.scale, 4, 16);
      const bobG = ctx.createRadialGradient(bp.x - radius * 0.29, bp.y - radius * 0.32, 0, bp.x, bp.y, radius);
      bobG.addColorStop(0, '#a5b4fc');
      bobG.addColorStop(0.55, PALETTE.indigo);
      bobG.addColorStop(1, '#312e81');
      ctx.fillStyle = bobG;
      ctx.beginPath();
      ctx.arc(bp.x, bp.y, radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      lab.queueLabel('Titreşim', pivX, 4.27, { color: c.text, bold: true, plain: true });
      lab.queueLabel('Yuvarlanma ve sikloid', 0, -2.97, { color: c.text, bold: true, plain: true });
    },
    measure(state) {
      const R = state.radius;
      const w = state.omega;
      const phi = w * (state.rollT || 0);
      const vCm = R * w;
      const vRim = 2 * R * w * Math.abs(Math.sin(phi * 0.5));
      const T = (2 * Math.PI) / w;
      const phiMod = phi % (Math.PI * 2);
      return {
        metrics: [
          { label: 'Kütle Merkezi Hızı', value: fmt(vCm, 2), unit: 'm/s' },
          { label: 'Kenar Nokta Hızı', value: fmt(vRim, 2), unit: 'm/s' },
          { label: 'Dönme Periyodu', value: fmt(T, 2), unit: 's' },
          { label: 'Dönme Açısı', value: fmt((phi * 180) / Math.PI, 0), unit: '°' }
        ],
        headers: ['R (m)', 'ω (rad/s)', 'v_km (m/s)', 'v_P (m/s)'],
        row: [fmt(R, 1), fmt(w, 2), fmt(vCm, 2), fmt(vRim, 2)],
        plot: {
          title: 'Kenar Nokta Yüksekliği – Açı',
          xLabel: 'Dönme Açısı (rad)',
          yLabel: 'Yükseklik (m)',
          xMin: 0,
          xMax: Math.PI * 2,
          yMin: 0,
          yMax: Math.max(2.2, R * 2.2),
          color: PALETTE.red,
          curveFn: (a) => R * (1 - Math.cos(a)),
          point: { x: phiMod, y: R * (1 - Math.cos(phiMod)) }
        }
      };
    }
  },

  /* =========================================================================
   * 7. FİZ.9.3.3 — Pascal İlkesi ve Hidrolik Kaldırma Sistemi
   * ========================================================================= */
  {
    code: 'FİZ.9.3.3',
    grade: 9,
    theme: 'Akışkanlar',
    mode: '2d',
    title: 'Pascal İlkesi ve Hidrolik',
    skill: 'FBAB5 • Basınç İletimi ve İş Korunumu',
    outcome: 'Kapalı bir kaptaki sıkıştırılamaz sıvıya uygulanan basıncın sıvının her noktasına aynen iletildiğini (Pascal İlkesi) ve hidrolik sistemlerde kuvvet kazancının işten kazanç sağlamadığını analiz eder.',
    context: 'Oto servislerindeki hidrolik araç krikolarında küçük pistona uygulanan kuvvetin büyük pistonda nasıl katlanarak kaldırma kuvvetine dönüştüğünü inceleyin.',
    steps: [
      'Giriş kuvveti ve büyük piston alanını artırarak çıkış kuvvetinin nasıl büyüdüğünü gözlemleyin.',
      'Her iki piston altındaki sıvı basıncının eşit olduğunu kontrol edin.',
      'Küçük piston daha fazla yol alırken büyük pistonun daha az yükseldiğini ve yapılan işin korunduğunu doğrulayın.'
    ],
    misconception: 'Hidrolik sistemlerin enerjiden veya işten kazanç sağladığı sanılır; oysa kuvvetten sağlanan kazanç oranında yoldan kayıp vardır, dolayısıyla toplam iş değişmez.',
    boundary: 'Sıvı sıkıştırılamaz, pistonlar sürtünmesiz ve aynı yatay referans seviyesinde dengede kabul edilir.',
    legend: [
      { color: PALETTE.red, label: 'Giriş Kuvveti' },
      { color: PALETTE.emerald, label: 'Çıkış Kuvveti' },
      { color: PALETTE.cyan, label: 'Hidrolik Yağ' }
    ],
    controls: [
      { id: 'f1', label: 'Giriş Kuvveti', min: 100, max: 1000, step: 50, default: 400, unit: 'N' },
      { id: 'a1', label: 'Küçük Piston Alanı', min: 0.01, max: 0.05, step: 0.005, default: 0.02, unit: 'm²' },
      { id: 'a2', label: 'Büyük Piston Alanı', min: 0.10, max: 0.80, step: 0.05, default: 0.40, unit: 'm²' },
      { id: 'h1', label: 'Küçük Piston İnişi', min: 0.05, max: 0.50, step: 0.05, default: 0.25, unit: 'm' }
    ],
    presets: [
      { label: 'Oto Krikosu (20×)', values: { f1: 500, a1: 0.02, a2: 0.40, h1: 0.30 } },
      { label: 'Ağır Kamyon (40×)', values: { f1: 400, a1: 0.02, a2: 0.80, h1: 0.40 } },
      { label: 'Düşük Oran (5×)', values: { f1: 600, a1: 0.04, a2: 0.20, h1: 0.20 } }
    ],
    probe: {
      question: 'Bir hidrolik krikoda 0.02 m² alana sahip küçük pistona 300 N kuvvet uygulanıyor. Büyük pistonun alanı 0.50 m² ise büyük pistondaki kaldırma kuvveti kaç N olur?',
      options: ['1500 N', '3000 N', '7500 N', '15000 N'],
      correct: 2,
      explanation: 'Pascal ilkesine göre sıvı basıncı her iki pistonda eşittir. Büyük pistonun alanı küçük pistonun 25 katı olduğundan çıkış kuvveti de giriş kuvvetinin 25 katı (7500 N) olur.'
    },
    init() {},
    update() {},
    render2D(lab, state) {
      lab.setView(0, 0.66, 13.7, '', 8.6);
      const ctx = lab.ctx;
      const c = lab.colors;

      const P = state.f1 / state.a1; // Pa
      const gain = state.a2 / state.a1;
      const f2 = state.f1 * gain;
      const h2 = state.h1 / gain;

      // Visual widths proportional to piston areas
      const w1 = clamp(0.75 + state.a1 * 18, 0.85, 1.7);
      const w2 = clamp(1.8 + state.a2 * 3.4, 2.0, 4.4);
      const x1 = -3.4;
      const x2 = 2.0;
      const yBot = -2.4;
      const y1 = 0.7 - state.h1 * 2.2;
      const y2 = 0.2 + clamp(h2 * 14, 0, 1.5);

      const shellTop = Math.max(1.78, y2 + 0.43);
      lab.drawCircuitPanel(-6.30, 4.35, 6.31, -3.21);
      lab.drawLabBench(yBot - 0.18, -5.73, 5.64, { thickness: 0.31, ticks: true, material: 'steel' });
      for (const [x, w, y] of [[x1, w1, 1.49], [x2, w2, shellTop]]) {
        lab.drawBlock(x, yBot - 0.04, w + 0.46, 0.29, { color: '#304f5c' });
        lab.drawBlock(x - w * 0.5 - 0.075, (y + yBot) * 0.5, 0.15, y - yBot, { color: '#79929f' });
        lab.drawBlock(x + w * 0.5 + 0.075, (y + yBot) * 0.5, 0.15, y - yBot, { color: '#79929f' });
      }

      // Hydraulic fluid U-pipe body with contact shadow & borosilicate specular highlights
      ctx.save();
      const chL = lab.toScreen(x1 - w1 * 0.5, yBot + 0.75);
      const chR = lab.toScreen(x2 + w2 * 0.5, yBot);
      ctx.fillStyle = 'rgba(0, 0, 0, 0.26)';
      ctx.fillRect(chL.x - 4, chR.y - 2, (chR.x - chL.x) + 8, 5);

      const fillGrad = ctx.createLinearGradient(0, lab.toScreen(0, 1.5).y, 0, lab.toScreen(0, yBot).y);
      fillGrad.addColorStop(0, 'rgba(56, 189, 248, 0.48)');
      fillGrad.addColorStop(0.5, 'rgba(6, 182, 212, 0.62)');
      fillGrad.addColorStop(1, 'rgba(2, 132, 199, 0.84)');
      ctx.fillStyle = fillGrad;

      const drawFluidRect = (cxW, widthW, topY, botY) => {
        const p1 = lab.toScreen(cxW - widthW * 0.5, topY);
        const p2 = lab.toScreen(cxW + widthW * 0.5, botY);
        ctx.fillRect(p1.x, p1.y, p2.x - p1.x, p2.y - p1.y);
        // Glass specular glare strip along left inner wall
        ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
        ctx.fillRect(p1.x + 5, p1.y + 4, 7, Math.max(4, p2.y - p1.y - 8));
        ctx.fillStyle = fillGrad;
      };
      drawFluidRect(x1, w1, y1, yBot);
      drawFluidRect(x2, w2, y2, yBot);
      // Connecting bottom channel
      ctx.fillRect(chL.x, chL.y, chR.x - chL.x, chR.y - chL.y);

      // Cylinder steel walls with brass top collars
      ctx.strokeStyle = c.metalLight;
      ctx.lineWidth = 3.2;
      const strokeTube = (cxW, widthW, topY) => {
        const pL1 = lab.toScreen(cxW - widthW * 0.5, topY);
        const pL2 = lab.toScreen(cxW - widthW * 0.5, yBot);
        const pR1 = lab.toScreen(cxW + widthW * 0.5, topY);
        const pR2 = lab.toScreen(cxW + widthW * 0.5, yBot);
        ctx.beginPath();
        ctx.moveTo(pL1.x, pL1.y);
        ctx.lineTo(pL2.x, pL2.y);
        ctx.moveTo(pR1.x, pR1.y);
        ctx.lineTo(pR2.x, pR2.y);
        ctx.stroke();

        // Brass cylinder gland flanges at top rim
        ctx.fillStyle = '#d97706';
        ctx.fillRect(pL1.x - 5, pL1.y - 3, 8, 7);
        ctx.fillRect(pR1.x - 3, pR1.y - 3, 8, 7);
      };
      strokeTube(x1, w1, 1.5);
      strokeTube(x2, w2, shellTop);
      ctx.beginPath();
      ctx.moveTo(lab.toScreen(x1 - w1 * 0.5, yBot).x, lab.toScreen(0, yBot).y);
      ctx.lineTo(lab.toScreen(x2 + w2 * 0.5, yBot).x, lab.toScreen(0, yBot).y);
      ctx.stroke();

      // Hydraulic pressure tap stem rising from connecting channel to analog dial gauge
      const gX = -1.25;
      const gY = 0.85;
      const stemBot = lab.toScreen(gX, yBot + 0.75);
      const stemTop = lab.toScreen(gX, gY - 0.95);
      ctx.strokeStyle = '#d97706';
      ctx.lineWidth = 3.4;
      ctx.beginPath();
      ctx.moveTo(stemBot.x, stemBot.y);
      ctx.lineTo(stemTop.x, stemTop.y);
      ctx.stroke();
      ctx.restore();

      // Realistic analog hydraulic pressure gauge (Bourdon manometer)
      lab.drawAnalogGauge(gX, gY, 0.98, P / 1000, 100, 'P_sıvı', 'kPa', PALETTE.cyan, false);

      // Left and right pistons with chrome hydraulic shafts
      const p1S = lab.toScreen(x1, y1 + 0.32);
      ctx.save();
      const rodHalf = clamp(lab.scale * 0.10, 2, 7);
      const rodHeight = lab.scale * 0.37;
      const rodG1 = ctx.createLinearGradient(p1S.x - rodHalf, 0, p1S.x + rodHalf, 0);
      rodG1.addColorStop(0, '#475569');
      rodG1.addColorStop(0.5, '#f8fafc');
      rodG1.addColorStop(1, '#1e293b');
      ctx.fillStyle = rodG1;
      ctx.fillRect(p1S.x - rodHalf, p1S.y - rodHeight, rodHalf * 2, rodHeight);
      ctx.fillStyle = '#d97706';
      ctx.fillRect(p1S.x - rodHalf * 2.4, p1S.y - rodHeight - 4, rodHalf * 4.8, 5);
      ctx.restore();

      lab.drawBlock(x1, y1 + 0.16, w1 * 0.96, 0.32, { color: PALETTE.slate, label: 'A_1' });
      lab.drawBlock(x2, y2 + 0.18, w2 * 0.96, 0.36, { color: PALETTE.slate, label: 'A_2' });

      // Car / heavy load resting on large piston
      lab.drawCart(x2, y2 + 0.36, Math.min(2.6, w2 * 0.85), 0.72, { color: PALETTE.blue, label: 'Yük' });

      // Force vectors ONLY (pressure P is scalar, NOT drawn as a force arrow!)
      const f1Len = clamp(0.8 + (state.f1 / 1000) * 1.1, 0.7, 1.9);
      const f2Len = clamp(1.1 + Math.log10(Math.max(1, gain)) * 1.1, 1.1, 2.5);
      lab.drawVector(x1, y1 + 0.65 + f1Len, 0, -f1Len, { color: PALETTE.red, label: 'F_1' });
      lab.drawVector(x2, y2 + 0.36, 0, f2Len, { color: PALETTE.emerald, label: 'F_2' });

      // Interactive handle on small piston to push down / pull up h1
      lab.registerHandle('piston1', x1, y1 + 0.45, (wx, wy) => {
        state.h1 = clamp(Math.round(((0.7 - (wy - 0.45)) / 2.2) * 20) / 20, 0.05, 0.50);
        if (state.syncUI) state.syncUI();
      }, { color: PALETTE.red, radius: 13 });

      // Scalar pressure badge inside fluid
      lab.queueLabel(`Sıvı Basıncı: ${fmt(P / 1000, 1)} kPa`, -0.6, yBot + 0.38, { color: PALETTE.cyan });
      lab.queueLabel(`Kuvvet kazancı: ${fmt(gain, 1)} kat`, -3.18, 3.80, { color: PALETTE.amber });
      lab.queueLabel('Giriş pistonu', x1, -2.81, { color: c.text, plain: true });
      lab.queueLabel('Kaldırma pistonu', x2, -2.81, { color: c.text, plain: true });
    },
    measure(state) {
      const P = state.f1 / state.a1;
      const gain = state.a2 / state.a1;
      const f2 = state.f1 * gain;
      const h2 = state.h1 / gain;
      const work = state.f1 * state.h1;
      return {
        metrics: [
          { label: 'Sıvı Basıncı', value: fmt(P / 1000, 2), unit: 'kPa' },
          { label: 'Çıkış Kuvveti', value: fmt(f2, 0), unit: 'N' },
          { label: 'Büyük Piston Çıkışı', value: fmt(h2 * 100, 2), unit: 'cm' },
          { label: 'Yapılan İş', value: fmt(work, 1), unit: 'J' }
        ],
        headers: ['F_1 (N)', 'A_2/A_1', 'P (kPa)', 'F_2 (N)', 'W (J)'],
        row: [fmt(state.f1, 0), fmt(gain, 1), fmt(P / 1000, 2), fmt(f2, 0), fmt(work, 1)],
        plot: {
          title: 'Çıkış Kuvveti – Piston Alanı',
          xLabel: 'Büyük Piston Alanı (m²)',
          yLabel: 'Çıkış kuvveti (kN)',
          xMin: 0.10,
          xMax: 0.80,
          yMin: 0,
          yMax: Math.max(5, Math.ceil((state.f1 * (0.80 / state.a1)) / 1000 * 1.15)),
          color: PALETTE.emerald,
          curveFn: (a2v) => (state.f1 * (a2v / state.a1)) / 1000,
          point: { x: state.a2, y: f2 / 1000 }
        }
      };
    }
  },

  /* =========================================================================
   * 8. FİZ.9.3.6 — Kaldırma Kuvvetinin Kökeni: Hidrostatik Basınç Kuvveti Farkı
   * ========================================================================= */
  {
    code: 'FİZ.9.3.6',
    grade: 9,
    theme: 'Akışkanlar',
    mode: '2d',
    title: 'Kaldırma Kuvvetinin Kökeni',
    skill: 'FBAB5 • Nedensel Analiz ve Kuvvet Bileşkesi',
    outcome: 'Sıvı içindeki bir cisme etki eden kaldırma kuvvetinin, alt ve üst yüzeylere etki eden hidrostatik basınç kuvvetlerinin farkından kaynaklandığını kanıtlar.',
    context: 'Sıvı içine tamamen batırılmış bir dikdörtgen prizmanın yan yüzeylerindeki basınç kuvvetlerinin birbirini sıfırladığını, alt yüzeydeki daha büyük basıncın ise net yukarı yönlü kaldırma kuvveti oluşturduğunu gözlemleyin.',
    steps: [
      'Üst yüzey derinliği h_1’i artırdığınızda hem F_üst hem F_alt kuvvetlerinin aynı miktarda arttığını, ancak aralarındaki fark olan net kaldırma kuvvetinin değişmediğini gözlemleyin.',
      'Prizma yüksekliği H veya taban alanı A’yı artırarak batan hacim büyüdükçe kaldırma kuvvetinin doğrusal arttığını doğrulayın.',
      'Sıvı özkütlesi değiştirildiğinde kaldırma kuvvetinin özkütleyle doğru orantılı değiştiğini inceleyin.'
    ],
    misconception: 'Tamamen sıvı içindeki bir cisim derine indikçe kaldırma kuvvetinin arttığı sanılır; oysa derinlik arttıkça alt ve üst yüzey basınçları eşit miktarda arttığından aralarındaki basınç kuvveti farkı sabit kalır.',
    boundary: 'Sıvı sıkıştırılamaz ve homojen özkütleli kabul edilir; prizma tamamen sıvı içindedir.',
    legend: [
      { color: PALETTE.red, label: 'Üst Yüzey Kuvveti' },
      { color: PALETTE.emerald, label: 'Alt Yüzey Kuvveti' },
      { color: PALETTE.amber, label: 'Net Kaldırma' },
      { color: PALETTE.blue, label: 'Yan Kuvvetler' }
    ],
    controls: [
      { id: 'rhoL', label: 'Sıvı Özkütlesi', min: 700, max: 1600, step: 50, default: 1000, unit: 'kg/m³' },
      { id: 'depth', label: 'Üst Yüzey Derinliği', min: 0.2, max: 2.2, step: 0.1, default: 0.8, unit: 'm' },
      { id: 'blockH', label: 'Prizma Yüksekliği', min: 0.4, max: 1.5, step: 0.1, default: 0.8, unit: 'm' },
      { id: 'area', label: 'Taban Alanı', min: 0.2, max: 1.0, step: 0.1, default: 0.5, unit: 'm²' }
    ],
    presets: [
      { label: 'Sığ Konum (0.3 m)', values: { rhoL: 1000, depth: 0.3, blockH: 0.8, area: 0.5 } },
      { label: 'Derin Konum (2.0 m)', values: { rhoL: 1000, depth: 2.0, blockH: 0.8, area: 0.5 } },
      { label: 'Yoğun Sıvı (1300)', values: { rhoL: 1300, depth: 0.8, blockH: 1.0, area: 0.6 } }
    ],
    probe: {
      question: 'Tamamen su içinde bulunan bir dikdörtgen prizma daha derine itildiğinde F_üst, F_alt ve net kaldırma kuvveti F_k nasıl değişir?',
      options: [
        'Üçü de artar',
        'F_üst ve F_alt artar, F_k değişmez',
        'F_alt artar, F_üst ve F_k değişmez',
        'Üçü de değişmez'
      ],
      correct: 1,
      explanation: 'Prizma daha derine indiğinde üst ve alt yüzeylerdeki sıvı basınçları eşit miktarda artar; dolayısıyla F_üst ve F_alt kuvvetleri büyür ancak aralarındaki fark olan net kaldırma kuvveti F_k sabit kalır.'
    },
    init() {},
    update() {},
    render2D(lab, state) {
      lab.setView(0, 0.0, 14.5);
      const ctx = lab.ctx;
      const c = lab.colors;

      const rho = state.rhoL;
      const h1 = state.depth;
      const H = state.blockH;
      const A = state.area;

      const fTop = rho * CONST.g * h1 * A;
      const fBot = rho * CONST.g * (h1 + H) * A;
      const fK = fBot - fTop; // = rho * g * A * H

      // Laboratory bench & photorealistic borosilicate glass beaker
      const surfY = 2.6;
      const tankBotY = -2.8;
      const tankH = 5.8;
      const fluidHex = rho >= 1200 ? '#8b5cf6' : rho <= 850 ? '#eab308' : '#0ea5e9';
      lab.drawLabBench(tankBotY, -7.4, 7.4, { thickness: 0.42, ticks: true });

      // Contact shadow under tank
      const tSh = lab.toScreen(0, tankBotY);
      ctx.save();
      ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
      ctx.beginPath();
      ctx.ellipse(tSh.x, tSh.y + 1, 4.3 * lab.scale, 6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      lab.drawGlassBeaker(0, tankBotY, 8.4, tankH, (surfY - tankBotY) / tankH, fluidHex);

      // Submerged prism
      const visScaleY = 1.15;
      const blockTopY = surfY - h1 * visScaleY;
      const blockBotY = blockTopY - H * visScaleY;
      const blockW = clamp(1.2 + A * 1.4, 1.3, 2.6);
      const cy = (blockTopY + blockBotY) * 0.5;
      lab.drawBlock(0, cy, blockW, H * visScaleY, { color: PALETTE.slate, label: 'Prizma' });

      // Depth dimension brackets for h₁ and h₂ = h₁ + H inside tank
      const pSurfL = lab.toScreen(-3.6, surfY);
      const pTopL = lab.toScreen(-3.6, blockTopY);
      const pBotL = lab.toScreen(-3.6, blockBotY);
      ctx.save();
      ctx.strokeStyle = PALETTE.amber;
      ctx.lineWidth = 1.6;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.moveTo(pSurfL.x, pSurfL.y);
      ctx.lineTo(pBotL.x, pBotL.y);
      ctx.moveTo(pTopL.x - 6, pTopL.y);
      ctx.lineTo(lab.toScreen(-blockW * 0.5, blockTopY).x, pTopL.y);
      ctx.moveTo(pBotL.x - 6, pBotL.y);
      ctx.lineTo(lab.toScreen(-blockW * 0.5, blockBotY).x, pBotL.y);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();

      // Hydrostatic pressure intensity arrows along tank interior wall (growing with depth)
      ctx.save();
      for (let dStep = 0.5; dStep <= 4.2; dStep += 0.9) {
        const yP = surfY - dStep;
        if (yP < tankBotY + 0.35) break;
        const pLen = 0.25 + dStep * 0.22;
        const pW1 = lab.toScreen(-4.1, yP);
        const pW2 = lab.toScreen(-4.1 + pLen, yP);
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.45)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(pW1.x, pW1.y);
        ctx.lineTo(pW2.x, pW2.y);
        ctx.stroke();
      }
      ctx.restore();

      // Force vectors proportional to forces — labels spaced clearly OUTSIDE prism block!
      const kScale = 1.0 / 16000;
      const vTopLen = clamp(fTop * kScale, 0.35, 1.6);
      const vBotLen = clamp(fBot * kScale, 0.55, 2.0);
      const vSideLen = clamp(((fTop + fBot) * 0.5) * kScale * 0.7, 0.35, 1.2);
      const vFkLen = clamp(fK * kScale, 0.45, 1.9);

      lab.drawVector(0, blockTopY + vTopLen, 0, -vTopLen, { color: PALETTE.red });
      lab.queueLabel(`F_üst: ${fmt(fTop / 1000, 2)} kN`, 0, blockTopY + vTopLen + 0.32, { color: PALETTE.red });

      lab.drawVector(0, blockBotY - vBotLen, 0, vBotLen, { color: PALETTE.emerald });
      lab.queueLabel(`F_alt: ${fmt(fBot / 1000, 2)} kN`, 0, blockBotY - vBotLen - 0.34, { color: PALETTE.emerald });

      // Symmetric cancelling side forces positioned clear of block body
      lab.drawVector(-blockW * 0.5 - vSideLen, cy, vSideLen, 0, { color: PALETTE.blue });
      lab.queueLabel('F_sol', -blockW * 0.5 - vSideLen - 0.55, cy, { color: PALETTE.blue });
      lab.drawVector(blockW * 0.5 + vSideLen, cy, -vSideLen, 0, { color: PALETTE.blue });
      lab.queueLabel('F_sağ', blockW * 0.5 + vSideLen + 0.55, cy, { color: PALETTE.blue });

      // Resultant buoyancy force beside tank + clean telemetry dial gauge
      lab.drawVector(5.2, cy - vFkLen * 0.5, 0, vFkLen, { color: PALETTE.amber, label: 'F_k' });
      lab.drawAnalogGauge(5.85, 1.55, 0.96, fK / 1000, 25, 'Net', 'kN', PALETTE.amber, false);

      // Direct drag handle on prism to vary depth h₁ directly on canvas
      lab.registerHandle('prism_depth', 0, cy, (wx, wy) => {
        const newTopY = wy + (H * visScaleY) * 0.5;
        const newH1 = (surfY - newTopY) / visScaleY;
        state.depth = clamp(Math.round(newH1 * 10) / 10, 0.2, 2.2);
        if (state.syncUI) state.syncUI();
      }, { color: PALETTE.amber, radius: 15 });

      lab.queueLabel(`h₁: ${fmt(h1, 1)} m`, -3.35, (surfY + blockTopY) * 0.5, { color: PALETTE.amber });
      lab.queueLabel('Yatay bileşke = 0', -4.9, cy - 1.28, { color: PALETTE.blue });
      lab.queueLabel(`Kaldırma: ${fmt(fK / 1000, 2)} kN`, 0, 3.45, { color: PALETTE.amber });
    },
    measure(state) {
      const V = state.blockH * state.area;
      const fTop = state.rhoL * CONST.g * state.depth * state.area;
      const fBot = state.rhoL * CONST.g * (state.depth + state.blockH) * state.area;
      const fK = fBot - fTop;
      return {
        metrics: [
          { label: 'Üst Kuvvet', value: fmt(fTop / 1000, 2), unit: 'kN' },
          { label: 'Alt Kuvvet', value: fmt(fBot / 1000, 2), unit: 'kN' },
          { label: 'Kaldırma Kuvveti', value: fmt(fK / 1000, 2), unit: 'kN' },
          { label: 'Batan Hacim', value: fmt(V, 2), unit: 'm³' }
        ],
        headers: ['h_1 (m)', 'F_üst (kN)', 'F_alt (kN)', 'F_k (kN)'],
        row: [fmt(state.depth, 1), fmt(fTop / 1000, 2), fmt(fBot / 1000, 2), fmt(fK / 1000, 2)],
        plot: {
          title: 'Kaldırma Kuvveti – Yükseklik',
          xLabel: 'Prizma Yüksekliği (m)',
          yLabel: 'Kaldırma kuvveti (kN)',
          xMin: 0.4,
          xMax: 1.5,
          yMin: 0,
          yMax: Math.max(5, Math.ceil((state.rhoL * CONST.g * state.area * 1.5) / 1000 * 1.15)),
          color: PALETTE.amber,
          curveFn: (hv) => (state.rhoL * CONST.g * state.area * hv) / 1000,
          point: { x: state.blockH, y: fK / 1000 }
        }
      };
    }
  },

  /* =========================================================================
   * 9. FİZ.9.4.2 — Öz Isı ve Isı Sığası (Q = m·c·ΔT Sıcaklık Yarışı)
   * ========================================================================= */
  {
    code: 'FİZ.9.4.2',
    grade: 9,
    theme: 'Enerji',
    mode: '2d',
    title: 'Öz Isı ve Isı Sığası',
    skill: 'FBAB7 • Kontrollü Deney ve Grafik Yorumlama',
    outcome: 'Öz ısının ayırt edici bir özellik, ısı sığasının ise kütleye bağlı olduğunu kavrar; eşit ısı alan farklı maddelerin sıcaklık artış hızlarını karşılaştırır.',
    context: 'Eşit kütleli Su, Alüminyum, Demir ve Bakır numuneleri özdeş elektrikli ısıtıcılarla aynı süre ısıtıldığında, öz ısısı küçük olan metallerin sudan çok daha hızlı ısındığını canlı termometrelerle inceleyin.',
    steps: [
      'Isıtma süresini 0 s’den 120 s’ye artırarak Bakır ve Su arasındaki sıcaklık artış farkını gözlemleyin.',
      'Kütleyi iki katına çıkardığınızda tüm maddelerin sıcaklık artışlarının nasıl yarıya düştüğünü doğrulayın.',
      'Denizlerin karalara göre neden daha geç ısınıp daha geç soğuduğunu suyun yüksek öz ısısıyla ilişkilendirin.'
    ],
    misconception: 'Aynı süre ısıtılan farklı maddelerin eşit sıcaklığa ulaşacağı veya ısı sığasının öz ısı ile aynı (ayırt edici) olduğu sanılır; oysa ısı sığası kütleye bağlıdır.',
    boundary: 'Isıtıcı verimi %100 kabul edilir, çevreye ısı kaybı ve hal değişimi sınırları ihmal edilir (başlangıç T_0 = 20 °C).',
    legend: [
      { color: PALETTE.cyan, label: 'Su (4184)' },
      { color: PALETTE.slate, label: 'Alüminyum (900)' },
      { color: PALETTE.indigo, label: 'Demir (450)' },
      { color: PALETTE.orange, label: 'Bakır (385)' }
    ],
    controls: [
      { id: 'power', label: 'Isıtıcı Gücü', min: 100, max: 1000, step: 50, default: 400, unit: 'W' },
      { id: 'mass', label: 'Blok Kütlesi', min: 0.5, max: 3.0, step: 0.5, default: 1.0, unit: 'kg' },
      { id: 'timeS', label: 'Isıtma Süresi', min: 0, max: 150, step: 5, default: 60, unit: 's' }
    ],
    presets: [
      { label: 'Standart (1 kg, 60 s)', values: { power: 400, mass: 1.0, timeS: 60 } },
      { label: 'Yüksek Güç (800 W)', values: { power: 800, mass: 1.0, timeS: 80 } },
      { label: 'Büyük Kütle (2.5 kg)', values: { power: 400, mass: 2.5, timeS: 60 } }
    ],
    probe: {
      question: 'Başlangıç sıcaklıkları 20 °C olan 1 kg su (c = 4184 J/kg·K) ve 1 kg bakır (c = 385 J/kg·K) özdeş ısıtıcılarla eşit süre ısıtılıyor. Hangisi doğrudur?',
      options: [
        'Suyun sıcaklığı daha fazla artar',
        'İkisinin de sıcaklığı aynı miktarda artar',
        'Bakırın sıcaklık artışı suyun yaklaşık 11 katı olur',
        'Bakır suya göre daha fazla ısı almıştır'
      ],
      correct: 2,
      explanation: 'Özdeş ısıtıcılarla eşit süre ısıtılan iki madde eşit miktarda ısı alır. Eşit kütlede öz ısısı küçük olan maddenin sıcaklık artışı öz ısısıyla ters orantılı olarak daha büyük (~11 kat) olur.'
    },
    init(state) {
      state.finished = false;
    },
    onControlChange(state, id) {
      if (id === 'replay') {
        state.timeS = 0;
        state.finished = false;
      } else if (id === 'timeS') {
        state.finished = state.timeS >= 150;
      }
    },
    update(state, dt) {
      if (state.finished) return;
      if (typeof state.timeS === 'number' && state.timeS < 150) {
        state.timeS = Math.min(150, state.timeS + dt * 12);
        if (state.timeS >= 150) state.finished = true;
        state.syncUI?.();
      }
    },
    render2D(lab, state) {
      const compact = lab.width < 650;
      lab.setView(0, -0.1, compact ? 9.8 : 16, '', compact ? 12 : 7.8);
      const { ctx } = lab;
      const heat = state.power * state.timeS;
      const range = Math.max(100, Math.ceil(sampleTemperature(HEAT_SAMPLES[3], state.mass, state.power * 150) / 100) * 100);

      HEAT_SAMPLES.forEach((sample, index) => {
        const x = compact ? (index % 2 === 0 ? -2.3 : 2.3) : (index - 1.5) * 3.65;
        const base = compact ? (index < 2 ? 0.95 : -4.32) : -2.05;
        const temp = sampleTemperature(sample, state.mass, heat);
        const sampleX = x - 0.54;
        const width = compact ? 3.65 : 3.28;
        const a = lab.toScreen(x - width / 2, base + 3.9);
        const b = lab.toScreen(x + width / 2, base - 0.45);
        const gradient = ctx.createLinearGradient(a.x, a.y, a.x, b.y);
        gradient.addColorStop(0, lab.isDark ? '#293a4d' : '#e9f0f7');
        gradient.addColorStop(1, lab.isDark ? '#101c29' : '#c7d6e5');
        ctx.save();
        ctx.fillStyle = gradient;
        ctx.strokeStyle = sample.color;
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        ctx.roundRect(a.x, a.y, b.x - a.x, b.y - a.y, 8);
        ctx.fill();
        ctx.stroke();

        const plateTop = lab.toScreen(sampleX - 0.88, base + 0.35);
        const plateBottom = lab.toScreen(sampleX + 0.88, base);
        ctx.fillStyle = '#25384a';
        ctx.fillRect(plateTop.x, plateTop.y, plateBottom.x - plateTop.x, plateBottom.y - plateTop.y);
        ctx.strokeStyle = heat > 0 ? '#efac66' : '#899bac';
        ctx.beginPath();
        ctx.moveTo(plateTop.x, plateTop.y);
        ctx.lineTo(plateBottom.x, plateTop.y);
        ctx.stroke();
        ctx.restore();

        if (index === 0) lab.drawGlassBeaker(sampleX, base + 0.35, 1.64, 1.54, 0.57, sample.color);
        else lab.drawBlock(sampleX, base + 0.98, 1.49, 1.26, { color: sample.color });

        lab.drawThermometer(x + 0.96, base + 0.26, 2.65, temp, 20, range);
        lab.queueLabel(sample.name, x, base + 3.45, { color: sample.color });
        lab.queueLabel(`${fmt(temp, 1)} °C`, sampleX, base + 2.36, { color: sample.color });
      });
      lab.queueLabel(`${fmt(heat / 1000, 1)} kJ / numune`, 0, compact ? 0.08 : -3.05, { color: PALETTE.amber });
    },
    measure(state) {
      const Q = state.power * state.timeS;
      const [tSu, tAl, tFe, tCu] = HEAT_SAMPLES.map(sample => sampleTemperature(sample, state.mass, Q));
      return {
        metrics: [
          { label: 'Su Sıcaklığı', value: fmt(tSu, 1), unit: '°C' },
          { label: 'Alüminyum', value: fmt(tAl, 1), unit: '°C' },
          { label: 'Demir', value: fmt(tFe, 1), unit: '°C' },
          { label: 'Bakır', value: fmt(tCu, 1), unit: '°C' }
        ],
        headers: ['Süre (s)', 'Q (kJ)', 'T_Su (°C)', 'T_Al (°C)', 'T_Fe (°C)', 'T_Cu (°C)'],
        row: [fmt(state.timeS, 0), fmt(Q / 1000, 1), fmt(tSu, 1), fmt(tAl, 1), fmt(tFe, 1), fmt(tCu, 1)],
        plot: {
          title: 'Bakır Sıcaklığı – Süre',
          xLabel: 'Süre (s)',
          yLabel: 'T (°C)',
          xMin: 0,
          xMax: 150,
          yMin: 20,
          yMax: Math.max(80, Math.ceil(20 + (state.power * 150) / (state.mass * 385) * 1.1)),
          color: PALETTE.orange,
          curveFn: (tv) => sampleTemperature(HEAT_SAMPLES[3], state.mass, state.power * tv),
          point: { x: state.timeS, y: tCu }
        }
      };
    }
  },

  /* =========================================================================
   * 10. FİZ.9.4.3 — Hâl Değişimi: Erime ve Buharlaşma Isısı (-20 °C Buz -> 120 °C Buhar)
   * ========================================================================= */
  {
    code: 'FİZ.9.4.3',
    grade: 9,
    theme: 'Enerji',
    mode: '2d',
    title: 'Hâl Değişimi ve Isınma Eğrisi',
    skill: 'FBAB5 • Faz Geçişi ve Isınma Eğrisi Analizi',
    outcome: 'Saf bir maddenin hâl değiştirirken ısı almaya devam etmesine rağmen sıcaklığının sabit kaldığını ısınma eğrisi üzerinde analiz eder.',
    context: '1 atm basınçta -20 °C sıcaklıktaki buza düzenli ısı vererek erime (0 °C) ve kaynama (100 °C) platolarında sıcaklığın neden sabit kaldığını ve faz oranlarını gözlemleyin.',
    steps: [
      'Verilen ısı Q’yu 0 kJ’den başlayarak artırın; 0 °C erime platosunda buzun eriyip suya dönüşürken sıcaklığın sabit kaldığını gözlemleyin.',
      '100 °C kaynama platosunun erime platosundan neden çok daha uzun olduğunu (buharlaşma ısısının erime ısısından çok daha büyük olmasıyla) karşılaştırın.',
      'Kütle m’yi değiştirdiğinizde plato uzunluklarının kütleyle doğru orantılı uzadığını doğrulayın.'
    ],
    misconception: 'Hâl değişimi sırasında maddeye ısı verilmesine rağmen sıcaklık artmadığı için iç enerjinin değişmediği sanılır; oysa alınan ısı moleküller arası bağları koparmaya (potansiyel enerjiye) harcanır ve iç enerji artar.',
    boundary: 'Saf su için 1 atm ve sabit öz ısılar kabul edilir. Model, −20 °C buzdan başlayıp 200 °C buhar sınırında veya 1800 kJ enerji sınırında durur. Kap ve faz hacimleri şematiktir.',
    legend: [
      { color: PALETTE.cyan, label: 'Katı (Buz)' },
      { color: PALETTE.blue, label: 'Sıvı (Su)' },
      { color: PALETTE.amber, label: 'Gaz (Buhar)' }
    ],
    controls: [
      { id: 'mass', label: 'Su / Buz Kütlesi', min: 0.2, max: 1.5, step: 0.1, default: 0.5, unit: 'kg' },
      { id: 'qKJ', label: 'Hedef Isı', min: 0, max: 1800, step: 1, default: 240, unit: 'kJ' }
    ],
    presets: [
      { label: 'Erime (0 °C)', values: { mass: 0.5, qKJ: 105 } },
      { label: 'Sıvı (50 °C)', values: { mass: 0.5, qKJ: 293 } },
      { label: 'Kaynama (100 °C)', values: { mass: 0.5, qKJ: 900 } },
      { label: 'Buhar (>100 °C)', values: { mass: 0.5, qKJ: 1620 } }
    ],
    probe: {
      question: '1 atm basınçta 0 °C’deki buz tamamen eriyene kadar ısıtılırken aşağıdakilerden hangisi gerçekleşir?',
      options: [
        'Sıcaklık artar, iç enerji sabit kalır',
        'Sıcaklık sabit kalır, moleküllerin potansiyel enerjisi ve iç enerji artar',
        'Hem sıcaklık hem iç enerji sabit kalır',
        'Buzun kütlesi artar'
      ],
      correct: 1,
      explanation: 'Erime sırasında sıcaklık 0 °C’de sabit kalır; ancak alınan erime ısısı kristal bağları kırmak için moleküller arası potansiyel enerjiye dönüşür, dolayısıyla iç enerji artar.'
    },
    init() {},
    update(state, dt) {
      const { limitKJ } = solveWaterPhase(state.mass, state.qKJ);
      if (state.qKJ >= limitKJ) return;
      state.qKJ = Math.min(limitKJ, state.qKJ + 140 * dt);
      state.syncUI?.();
    },
    render2D(lab, state) {
      const compact = lab.width < 640;
      lab.setView(0, compact ? -0.45 : 0, compact ? 9.1 : 15.7, '', compact ? 12.1 : 8.1);
      const ctx = lab.ctx;
      const c = lab.colors;
      const st = solveWaterPhase(state.mass, state.qKJ);
      const t = state.t || 0;

      // Laboratory workbench underneath burner and heating-curve monitor
      const offsetY = compact ? 2.06 : 0;
      lab.drawLabBench(-2.35 + offsetY, compact ? -3.8 : -7.8, compact ? 3.8 : 7.8,
        { thickness: 0.36, ticks: true });

      // Left: Photorealistic Borosilicate Glass Beaker on Electric Hotplate
      const bx = compact ? 0.25 : -3.8;
      const bTop = lab.toScreen(bx - 1.9, 2.25 + offsetY);
      const bBot = lab.toScreen(bx + 1.9, -1.92 + offsetY);
      const beakerW = bBot.x - bTop.x;
      const beakerH = bBot.y - bTop.y;

      // Electric hotplate chassis under beaker
      const hpL = lab.toScreen(bx - 2.05, -1.92 + offsetY);
      const hpR = lab.toScreen(bx + 2.05, -2.35 + offsetY);
      ctx.save();
      ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
      ctx.beginPath();
      ctx.ellipse((hpL.x + hpR.x) * 0.5, hpR.y + 1, (hpR.x - hpL.x) * 0.52, 4.5, 0, 0, Math.PI * 2);
      ctx.fill();
      const hpG = ctx.createLinearGradient(hpL.x, hpL.y, hpL.x, hpR.y);
      hpG.addColorStop(0, lab.isDark ? '#475569' : '#cbd5e1');
      hpG.addColorStop(1, lab.isDark ? '#1e293b' : '#475569');
      ctx.fillStyle = hpG;
      ctx.strokeStyle = c.metalLight;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(hpL.x, hpL.y, hpR.x - hpL.x, hpR.y - hpL.y, 6);
      ctx.fill();
      ctx.stroke();
      if (state.qKJ > 0) {
        ctx.strokeStyle = '#fb923c';
        ctx.lineWidth = 3;
        ctx.beginPath();
        for (let k = 0; k <= 6; k++) {
          const cx = lerp(hpL.x + 14, hpR.x - 14, k / 6);
          const cy = hpL.y + (k % 2 === 0 ? -1 : 2);
          if (k === 0) ctx.moveTo(cx, cy);
          else ctx.lineTo(cx, cy);
        }
        ctx.stroke();
      }
      ctx.restore();

      lab.drawGlassBeaker(bx, -1.92 + offsetY, 3.8, 4.17, clamp(st.fWater * 0.65, 0, 0.90), '#3b82f6');

      ctx.save();
      // Ice blocks ONLY when fIce > 0.01 (never in liquid/boiling/steam!)
      if (st.fIce > 0.01 && st.T <= 0.01) {
        const iceSize = Math.min(34, beakerW * 0.25) * Math.sqrt(st.fIce);
        const floatY = bBot.y - Math.max(iceSize * 0.6, beakerH * 0.65 * st.fWater);
        [-0.23, 0.17, -0.06].forEach((position, i) => {
          const ox = position * beakerW;
          const oy = floatY - (i === 2 ? iceSize * 0.45 : 0);
          const ix = bTop.x + beakerW * 0.5 + ox - iceSize * 0.5;
          const iy = oy - iceSize * 0.5;
          const ig = ctx.createLinearGradient(ix, iy, ix + iceSize, iy + iceSize);
          ig.addColorStop(0, 'rgba(224, 242, 254, 0.95)');
          ig.addColorStop(1, 'rgba(125, 211, 252, 0.80)');
          ctx.fillStyle = ig;
          ctx.strokeStyle = PALETTE.cyan;
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.roundRect(ix, iy, iceSize, iceSize * 0.85, 5);
          ctx.fill();
          ctx.stroke();
        });
      }

      // Active boiling bubbles inside liquid water at 100 °C
      if (st.fWater > 0.02 && st.fSteam > 0) {
        const waterH = beakerH * 0.65 * st.fWater;
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.82)';
        ctx.fillStyle = 'rgba(224, 242, 254, 0.45)';
        ctx.lineWidth = 1.5;
        for (let b = 0; b < 9; b++) {
          const bxOff = bTop.x + beakerW * (0.12 + ((b * 37) % 77) / 100);
          const progress = ((t * 1.4 + b * 0.29) % 1);
          const byOff = bBot.y - 6 - progress * Math.max(8, waterH - 10);
          const br = 2.5 + (b % 3) * 1.6;
          ctx.beginPath();
          ctx.arc(bxOff + Math.sin(t * 6 + b) * 3, byOff, br, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
      }

      // Rising translucent steam wisps when boiling or superheated steam
      if (st.fSteam > 0.01) {
        ctx.strokeStyle = lab.isDark ? 'rgba(226, 232, 240, 0.55)' : 'rgba(100, 116, 139, 0.48)';
        ctx.lineWidth = 2.6;
        for (let k = 0; k < 6; k++) {
          const sx = bTop.x + beakerW * (0.16 + k * 0.13);
          const rise = ((t * 48 + k * 21) % 72);
          ctx.globalAlpha = clamp(1 - rise / 72, 0.1, 0.85) * clamp(0.35 + st.fSteam * 0.65, 0.35, 1);
          ctx.beginPath();
          ctx.moveTo(sx, bTop.y + 8 - rise);
          ctx.quadraticCurveTo(sx + 9 * Math.sin(t * 4 + k), bTop.y - 12 - rise, sx, bTop.y - 32 - rise);
          ctx.stroke();
        }
        ctx.globalAlpha = 1;
      }
      ctx.restore();

      // Live capillary thermometer next to beaker (pauses visibly at 0°C and 100°C plateaus!)
      lab.drawThermometer(bx - 2.45, -1.85 + offsetY, 4.1, st.T, -25, 205);

      const gTL = compact ? lab.toScreen(-3.72, -1.45) : lab.toScreen(0.15, 2.45);
      const gBR = compact ? lab.toScreen(3.72, -5.45) : lab.toScreen(6.95, -2.12);
      const gW = gBR.x - gTL.x;
      const gH = gBR.y - gTL.y;
      const maxT = Math.max(110, solveWaterPhase(state.mass, st.limitKJ).T + 10);
      const mapQ = (q) => gTL.x + 38 + q / st.limitKJ * (gW - 50);
      const mapT = (temp) => gBR.y - 23 - (temp + 25) / (maxT + 25) * (gH - 38);

      ctx.save();
      ctx.fillStyle = '#101e2c';
      ctx.strokeStyle = '#648096';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.roundRect(gTL.x, gTL.y, gW, gH, 8);
      ctx.fill();
      ctx.stroke();

      const limits = [0, st.Q1, st.Q1 + st.Q2, st.Q1 + st.Q2 + st.Q3,
        st.Q1 + st.Q2 + st.Q3 + st.Q4, st.limitKJ];
      const colors = ['#759af6', '#77e3eb', '#58a9ee', '#ffd089', '#fa996f'];
      ctx.font = '600 9px "Inter", system-ui, sans-serif';
      ctx.textAlign = 'right';
      for (const temp of [0, 100]) {
        const y = mapT(temp);
        ctx.strokeStyle = '#3c5268';
        ctx.setLineDash([3, 4]);
        ctx.beginPath();
        ctx.moveTo(mapQ(0), y);
        ctx.lineTo(mapQ(st.limitKJ), y);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = '#dce9f8';
        ctx.fillText(`${temp}°`, mapQ(0) - 5, y + 3);
      }
      for (let i = 0; i < colors.length; i++) {
        if (limits[i] >= st.limitKJ) break;
        const from = limits[i];
        const to = Math.min(limits[i + 1], st.limitKJ);
        ctx.strokeStyle = colors[i];
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(mapQ(from), mapT(solveWaterPhase(state.mass, from).T));
        ctx.lineTo(mapQ(to), mapT(solveWaterPhase(state.mass, to).T));
        ctx.stroke();
      }
      ctx.fillStyle = '#dce9f8';
      ctx.fillText(`${fmt(st.limitKJ, 0)} kJ`, mapQ(st.limitKJ), gBR.y - 7);
      ctx.textAlign = 'left';
      ctx.fillText('0', mapQ(0), gBR.y - 7);
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(mapQ(st.heatKJ), mapT(st.T), 4.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      lab.queueLabel(st.phase, bx, 2.7 + offsetY, { color: PALETTE.amber });
      lab.queueLabel(`${fmt(st.T, 1)} °C · ${fmt(st.heatKJ, 1)} kJ`, bx, compact ? -0.85 : -2.98,
        { color: c.text });
    },
    measure(state) {
      const st = solveWaterPhase(state.mass, state.qKJ);
      return {
        metrics: [
          { label: 'Sıcaklık', value: fmt(st.T, 1), unit: '°C' },
          { label: 'Hâl / Evre', value: st.phase.split(' (')[0], unit: '' },
          { label: 'Aktarılan Isı', value: fmt(st.heatKJ, 1), unit: 'kJ' },
          { label: 'Sıvı Oranı', value: fmt(st.fWater * 100, 0), unit: '%' },
          { label: 'Buhar Oranı', value: fmt(st.fSteam * 100, 0), unit: '%' }
        ],
        headers: ['Q (kJ)', 'T (°C)', 'Faz', 'Buz/Su/Buhar (%)'],
        row: [
          fmt(st.heatKJ, 1),
          fmt(st.T, 1),
          st.phase,
          `${fmt(st.fIce * 100, 0)}/${fmt(st.fWater * 100, 0)}/${fmt(st.fSteam * 100, 0)}`
        ],
        plot: {
          title: 'Isınma Eğrisi (Sıcaklık – Isı)',
          xLabel: 'Verilen Isı (kJ)',
          yLabel: 'T (°C)',
          xMin: 0,
          xMax: st.limitKJ,
          yMin: -25,
          yMax: Math.max(120, Math.ceil(solveWaterPhase(state.mass, st.limitKJ).T / 50) * 50),
          color: PALETTE.amber,
          curveFn: (qv) => solveWaterPhase(state.mass, qv).T,
          point: { x: st.heatKJ, y: st.T }
        }
      };
    }
  },

  /* =========================================================================
   * 11. FİZ.9.4.4 — Isıl Denge ve Kalorimetre Kabı
   * ========================================================================= */
  {
    code: 'FİZ.9.4.4',
    grade: 9,
    theme: 'Enerji',
    mode: '2d',
    title: 'Isıl Denge ve Kalorimetre',
    skill: 'FBAB5 • Enerji Korunumu ve Isıl Denge',
    outcome: 'Farklı sıcaklıktaki iki madde ısıca yalıtılmış kalorimetre kabında bir araya getirildiğinde ısı akışının sıcaktan soğuğa doğru gerçekleştiğini ve denge sıcaklığına (T_d) ulaşıldığını analiz eder.',
    context: 'Sıcak metal bloğu veya sıcak suyu soğuk su dolu yalıtımlı kalorimetre kabına bırakarak her iki maddenin sıcaklıklarının üstel olarak ortak bir ısıl denge sıcaklığında buluşmasını gözlemleyin.',
    steps: [
      'Sıcak cisim olarak Saf Su seçip her iki kütleyi eşitlediğinizde denge sıcaklığının başlangıç sıcaklıklarının tam ortasında oluştuğunu doğrulayın.',
      'Sıcak cismi Demir veya Bakır seçtiğinizde öz ısısı küçük olduğu için denge sıcaklığının soğuk suyun sıcaklığına çok daha yakın kaldığını gözlemleyin.',
      'Alınan ısının verilen ısıya eşit olduğunu ölçüm tablosundan takip ederek sıcaklıktaki düşüş ve yükseliş miktarlarını karşılaştırın.'
    ],
    misconception: 'Farklı maddeler karıştırıldığında denge sıcaklığının her zaman başlangıç sıcaklıklarının tam ortası olacağı sanılır; oysa denge sıcaklığı ısı sığası (kütle ile öz ısı çarpımı) büyük olan maddenin sıcaklığına daha yakındır.',
    boundary: 'Kap yalıtımlıdır. İki numune kendi içinde eş sıcaklıklı kabul edilir ve aralarında sabit 950 W/K ısıl iletkenlik kullanılır. Kap çeperinin ısı sığası ihmal edilir.',
    legend: [
      { color: PALETTE.red, label: 'Sıcak Cisim' },
      { color: PALETTE.blue, label: 'Soğuk Su' },
      { color: PALETTE.emerald, label: 'Denge Sıcaklığı' }
    ],
    controls: [
      { id: 'm1', label: 'Sıcak Cisim Kütlesi', min: 0.5, max: 3.0, step: 0.5, default: 1.0, unit: 'kg' },
      { id: 't1', label: 'Sıcak Başlangıç', min: 50, max: 95, step: 5, default: 85, unit: '°C' },
      { id: 'm2', label: 'Soğuk Su Kütlesi', min: 0.5, max: 3.0, step: 0.5, default: 2.0, unit: 'kg' },
      { id: 't2', label: 'Soğuk Başlangıç', min: 5, max: 40, step: 5, default: 20, unit: '°C' },
      {
        id: 'c1',
        label: 'Sıcak Madde',
        type: 'select',
        default: 4184,
        options: [
          { value: 4184, label: 'Saf Su (4184)' },
          { value: 900, label: 'Alüminyum (900)' },
          { value: 450, label: 'Demir (450)' },
          { value: 385, label: 'Bakır (385)' }
        ]
      }
    ],
    presets: [
      { label: 'Eşit Kütleli Su', values: { m1: 1.5, t1: 80, m2: 1.5, t2: 20, c1: 4184 } },
      { label: 'Demir + Soğuk Su', values: { m1: 1.0, t1: 95, m2: 2.0, t2: 20, c1: 450 } },
      { label: 'Çok Sıcak Su + Az Soğuk', values: { m1: 3.0, t1: 85, m2: 1.0, t2: 15, c1: 4184 } }
    ],
    probe: {
      question: 'Isıca yalıtılmış bir kapta 80 °C’deki 1 kg demir blok (c = 450 J/kg·K), 20 °C’deki 1 kg su (c = 4184 J/kg·K) içine bırakılıyor. Denge sıcaklığı hangi aralıkta olur?',
      options: [
        'Tam 50 °C',
        '50 °C ile 80 °C arasında (demire yakın)',
        '20 °C ile 50 °C arasında (suya çok yakın)',
        '80 °C’nin üzerinde'
      ],
      correct: 2,
      explanation: 'Suyun ısı sığası (m·c) demirin yaklaşık 9.3 katı olduğu için denge sıcaklığı suya çok yakın (~25.8 °C) olur.'
    },
    init() {},
    onControlChange(state) {
      state.t = 0;
    },
    update() {},
    render2D(lab, state) {
      const compact = lab.width - lab.insets.left - lab.insets.right < 465;
      lab.setView(0, compact ? 0.65 : 0.25, 14.5, '', compact ? 10.4 : 9.65);
      const ctx = lab.ctx;
      const c = lab.colors;

      const c1 = Number(state.c1) || 4184;
      const { C1, C2, Td, t, curT1, curT2 } = calorimeter(state);
      const dTNow = Math.abs(curT1 - curT2);
      const isWater1 = c1 === 4184;
      const matName1 = c1 === 4184 ? 'Sıcak Su' : (c1 === 900 ? 'Alüminyum' : (c1 === 450 ? 'Demir' : 'Bakır'));

      // Laboratory workbench underneath insulated Dewar calorimeter
      lab.drawLabBench(-2.65, -7.8, 7.8, { thickness: 0.44, ticks: true });

      const vTL = lab.toScreen(-3.55, 1.85);
      const vBR = lab.toScreen(3.55, -2.55);
      const calW = vBR.x - vTL.x;
      const calH = vBR.y - vTL.y;

      ctx.save();
      // Contact shadow on bench
      ctx.fillStyle = 'rgba(0, 0, 0, 0.30)';
      ctx.beginPath();
      ctx.ellipse((vTL.x + vBR.x) * 0.5, vBR.y + 4, calW * 0.56, 6, 0, 0, Math.PI * 2);
      ctx.fill();

      // Outer brushed aluminum Dewar casing
      const outerG = ctx.createLinearGradient(vTL.x - 22, 0, vBR.x + 22, 0);
      outerG.addColorStop(0, lab.isDark ? '#1e293b' : '#94a3b8');
      outerG.addColorStop(0.22, lab.isDark ? '#475569' : '#e2e8f0');
      outerG.addColorStop(0.52, lab.isDark ? '#334155' : '#cbd5e1');
      outerG.addColorStop(0.82, lab.isDark ? '#475569' : '#e2e8f0');
      outerG.addColorStop(1, lab.isDark ? '#0f172a' : '#64748b');
      ctx.fillStyle = outerG;
      ctx.strokeStyle = c.metalLight;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(vTL.x - 22, vTL.y - 4, calW + 44, calH + 14, 14);
      ctx.fill();
      ctx.stroke();

      // Cutaway EPS foam thermal insulation layer with stippled bead texture
      ctx.fillStyle = lab.isDark ? '#27272a' : '#f1f5f9';
      ctx.strokeStyle = lab.isDark ? '#52525b' : '#94a3b8';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.roundRect(vTL.x - 14, vTL.y + 4, calW + 28, calH - 2, 10);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = lab.isDark ? 'rgba(255, 255, 255, 0.14)' : 'rgba(100, 116, 139, 0.20)';
      for (let fy = vTL.y + 12; fy < vBR.y - 6; fy += 14) {
        ctx.beginPath();
        ctx.arc(vTL.x - 7, fy, 2.4, 0, Math.PI * 2);
        ctx.arc(vBR.x + 7, fy, 2.4, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // Inner borosilicate glass calorimeter chamber colored dynamically by cold water curT2
      const warmU = clamp((curT2 - 5) / 85, 0, 1);
      const toHex2 = (v) => clamp(Math.round(v), 0, 255).toString(16).padStart(2, '0');
      const waterHex = `#${toHex2(lerp(56, 239, warmU))}${toHex2(lerp(189, 108, warmU))}${toHex2(lerp(248, 82, warmU))}`;
      const fillFrac = clamp(0.60 + (state.m2 / 3.0) * 0.24, 0.60, 0.86);
      lab.drawGlassBeaker(0, -2.4, 6.7, 4.15, fillFrac, waterHex);

      // Submerged hot sample: warm liquid mixing vessel if Saf Su, or gleaming metal ingot if Al/Fe/Cu
      const hotU = clamp((curT1 - 5) / 90, 0, 1);
      const hR = Math.round(lerp(56, 239, hotU));
      const hG = Math.round(lerp(189, 68, hotU));
      const hB = Math.round(lerp(248, 68, hotU));
      const sampleCy = -0.95;

      if (isWater1) {
        // Warm water mixing plume / inner glass flask inside calorimeter
        const pPlume = lab.toScreen(0, sampleCy);
        const rPlume = lab.scale * (0.62 + state.m1 * 0.14);
        ctx.save();
        const mixG = ctx.createRadialGradient(pPlume.x, pPlume.y, 1, pPlume.x, pPlume.y, rPlume * 1.35);
        mixG.addColorStop(0, `rgba(${hR}, ${hG}, ${hB}, 0.90)`);
        mixG.addColorStop(0.65, `rgba(${hR}, ${hG}, ${hB}, 0.45)`);
        mixG.addColorStop(1, `rgba(${hR}, ${hG}, ${hB}, 0)`);
        ctx.fillStyle = mixG;
        ctx.beginPath();
        ctx.arc(pPlume.x, pPlume.y, rPlume * 1.35, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
        ctx.lineWidth = 1.6;
        ctx.setLineDash([5, 4]);
        ctx.beginPath();
        ctx.arc(pPlume.x, pPlume.y, rPlume * 0.72, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = '#ffffff';
        ctx.font = '700 11px "Inter", system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(`m₁ (${fmt(state.m1, 1)} kg)`, pPlume.x, pPlume.y);
        ctx.restore();
      } else {
        // Metallic ingot scaled slightly by mass m1 with thermal glow aura
        const ingW = clamp(1.45 + state.m1 * 0.35, 1.55, 2.45);
        const ingH = clamp(1.15 + state.m1 * 0.2, 1.2, 1.75);
        const pIng = lab.toScreen(0, sampleCy);
        if (dTNow > 1.0) {
          ctx.save();
          const auraG = ctx.createRadialGradient(pIng.x, pIng.y, 12, pIng.x, pIng.y, 76);
          auraG.addColorStop(0, `rgba(251, 146, 60, ${clamp(dTNow / 75, 0.1, 0.55)})`);
          auraG.addColorStop(1, 'rgba(251, 146, 60, 0)');
          ctx.fillStyle = auraG;
          ctx.beginPath();
          ctx.arc(pIng.x, pIng.y, 76, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
        lab.drawBlock(0, sampleCy, ingW, ingH, {
          color: `rgb(${hR}, ${hG}, ${hB})`,
          label: `${matName1} (${fmt(state.m1, 1)} kg)`
        });
      }

      // Keep the schematic heat-transfer rings within the calorimeter cutaway.
      if (dTNow > 0.6) {
        ctx.save();
        const cp = lab.toScreen(0, sampleCy);
        ctx.beginPath();
        ctx.rect(vTL.x + 2, vTL.y + 2, calW - 4, calH - 4);
        ctx.clip();
        ctx.strokeStyle = PALETTE.amber;
        ctx.lineWidth = 2.2;
        for (let k = 0; k < 3; k++) {
          const rad = 42 + ((t * 34 + k * 26) % 78);
          ctx.globalAlpha = clamp(1 - (rad - 42) / 78, 0, 0.82) * clamp(dTNow / 20, 0.25, 1);
          ctx.beginPath();
          ctx.arc(cp.x, cp.y, rad, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.restore();
      }

      // Machined insulated calorimeter lid + animated brass stirring rod
      const stirOff = Math.sin(t * 4.2) * 0.22;
      const pLidL = lab.toScreen(-3.95, 2.08);
      const pLidR = lab.toScreen(3.95, 1.76);
      const pStirTop = lab.toScreen(2.15, 2.55 + stirOff);
      const pStirBot = lab.toScreen(2.15, -1.75 + stirOff);
      ctx.save();
      // Brass stirrer rod passing through lid grommet into water
      ctx.strokeStyle = '#d97706';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(pStirTop.x, pStirTop.y);
      ctx.lineTo(pStirBot.x, pStirBot.y);
      ctx.stroke();
      // Stirrer ring blade & insulated top knob
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.ellipse(pStirBot.x, pStirBot.y, 12, 4.5, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#0f172a';
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.roundRect(pStirTop.x - 10, pStirTop.y - 6, 20, 10, 4);
      ctx.fill();
      ctx.stroke();

      // Insulated lid slab
      const lidG = ctx.createLinearGradient(0, pLidL.y, 0, pLidR.y);
      lidG.addColorStop(0, lab.isDark ? '#475569' : '#cbd5e1');
      lidG.addColorStop(1, lab.isDark ? '#1e293b' : '#64748b');
      ctx.fillStyle = lidG;
      ctx.strokeStyle = c.metalLight;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.roundRect(pLidL.x, pLidL.y, pLidR.x - pLidL.x, pLidR.y - pLidL.y, 6);
      ctx.fill();
      ctx.stroke();

      // Temperature sensor probe leads connecting thermometers cleanly into sample & water
      const drawProbeLead = (fromWx, fromWy, toWx, toWy, col) => {
        const p1 = lab.toScreen(fromWx, fromWy);
        const pMid1 = lab.toScreen(fromWx, 2.38);
        const pMid2 = lab.toScreen(toWx, 2.38);
        const p2 = lab.toScreen(toWx, toWy);
        ctx.strokeStyle = col;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(pMid1.x, pMid1.y);
        ctx.lineTo(pMid2.x, pMid2.y);
        ctx.lineTo(p2.x, p2.y);
        ctx.stroke();
        // Probe tip bead
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.arc(p2.x, p2.y, 3.6, 0, Math.PI * 2);
        ctx.fill();
      };
      drawProbeLead(-5.55, 1.8, -0.55, sampleCy + 0.25, PALETTE.red);
      drawProbeLead(5.55, 1.8, 1.45, -1.35, PALETTE.blue);
      ctx.restore();

      // Two photorealistic capillary glass thermometers for T_1(t) and T_2(t)
      lab.drawThermometer(-5.85, -2.15, 4.15, curT1, 0, 100);
      lab.queueLabel(`T₁: ${fmt(curT1, 1)} °C`, -5.85, compact ? -2.72 : 2.55, { color: PALETTE.red });
      lab.drawThermometer(5.85, -2.15, 4.15, curT2, 0, 100);
      lab.queueLabel(`T₂: ${fmt(curT2, 1)} °C`, 5.85, compact ? -2.72 : 2.55, { color: PALETTE.blue });

      // Top Thermal Equilibrium Convergence Scale & Heat-Capacity Weight Bar
      const barY = compact ? 4.15 : 3.35;
      const pBarL = lab.toScreen(-4.5, barY);
      const pBarR = lab.toScreen(4.5, barY);
      const barW = pBarR.x - pBarL.x;
      ctx.save();
      // Background instrument pill
      ctx.fillStyle = c.pillBg;
      ctx.strokeStyle = c.pillBorder;
      ctx.lineWidth = 1.4;
      lab._roundRect(ctx, pBarL.x - 16, pBarL.y - 26, barW + 32, 48, 10);
      ctx.fill();
      ctx.stroke();

      // Thermal gradient track from T2 (cold blue) to T1 (hot red)
      const trackG = ctx.createLinearGradient(pBarL.x, 0, pBarR.x, 0);
      trackG.addColorStop(0, PALETTE.blue);
      trackG.addColorStop(0.5, PALETTE.amber);
      trackG.addColorStop(1, PALETTE.red);
      ctx.fillStyle = trackG;
      lab._roundRect(ctx, pBarL.x, pBarL.y - 4, barW, 8, 4);
      ctx.fill();

      const tSpan = Math.max(1, state.t1 - state.t2);
      const mapTempX = (tv) => pBarL.x + clamp((tv - state.t2) / tSpan, 0, 1) * barW;
      const xTd = mapTempX(Td);
      const xCur1 = mapTempX(curT1);
      const xCur2 = mapTempX(curT2);

      // Equilibrium T_d target diamond marker
      ctx.fillStyle = PALETTE.emerald;
      ctx.beginPath();
      ctx.moveTo(xTd, pBarL.y - 12);
      ctx.lineTo(xTd + 6, pBarL.y);
      ctx.lineTo(xTd, pBarL.y + 12);
      ctx.lineTo(xTd - 6, pBarL.y);
      ctx.closePath();
      ctx.fill();

      // Live converging markers for curT1 and curT2
      ctx.fillStyle = PALETTE.red;
      ctx.beginPath(); ctx.arc(xCur1, pBarL.y, 5.5, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.4; ctx.stroke();

      ctx.fillStyle = PALETTE.blue;
      ctx.beginPath(); ctx.arc(xCur2, pBarL.y, 5.5, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.4; ctx.stroke();

      ctx.fillStyle = c.textMuted;
      ctx.font = '700 9.5px "JetBrains Mono", monospace';
      ctx.textAlign = 'left';
      ctx.fillText(lab.width < 640 ? `${state.t2} °C` : `${state.t2} °C · ${fmt(C2 / 1000, 1)} kJ/K`, pBarL.x, pBarL.y - 14);
      ctx.textAlign = 'right';
      ctx.fillText(lab.width < 640 ? `${state.t1} °C` : `${state.t1} °C · ${fmt(C1 / 1000, 1)} kJ/K`, pBarR.x, pBarL.y - 14);
      ctx.fillStyle = PALETTE.emerald;
      ctx.textAlign = 'center';
      ctx.fillText(`Denge T_d = ${fmt(Td, 1)} °C`, xTd, pBarL.y + 18);
      ctx.restore();

      const statusText = dTNow < 0.8
        ? `Dengeye yakın · ${fmt(Td, 1)} °C`
        : `${matName1} → Soğuk su`;
      lab.queueLabel(statusText, 0, -3.22, { color: dTNow < 0.8 ? PALETTE.emerald : PALETTE.amber });
    },
    measure(state) {
      const { Td, t, tMax, temperature, curT1, curT2, qTransfer, C2 } = calorimeter(state);
      return {
        metrics: [
          { label: 'Denge Sıcaklığı', value: fmt(Td, 1), unit: '°C' },
          { label: 'Aktarılan Isı', value: fmt(qTransfer / 1000, 1), unit: 'kJ' },
          { label: 'Sıcak Cisim', value: fmt(curT1, 1), unit: '°C' },
          { label: 'Soğuk Su', value: fmt(curT2, 1), unit: '°C' }
        ],
        headers: ['Süre (s)', 'T_1 (°C)', 'T_2 (°C)', 'T_d (°C)', 'Q₁ (kJ)', 'Q₂ (kJ)'],
        row: [fmt(t, 2), fmt(curT1, 1), fmt(curT2, 1), fmt(Td, 1), fmt(-qTransfer / 1000, 2), fmt(C2 * (curT2 - state.t2) / 1000, 2)],
        plot: {
          title: 'Sıcaklık – Zaman (Isıl Denge)',
          xLabel: 'Zaman (s)',
          yLabel: 'T (°C)',
          xMin: 0,
          xMax: tMax,
          yMin: Math.max(0, state.t2 - 5),
          yMax: Math.min(105, state.t1 + 5),
          color: PALETTE.red,
          curveFn: (tv) => temperature(state.t1, tv),
          secondaryFn: (tv) => temperature(state.t2, tv),
          secondaryColor: PALETTE.blue,
          point: { x: t, y: curT1 }
        }
      };
    }
  },

  /* =========================================================================
   * 12. FİZ.9.4.5 — Isı Aktarım Yolları: İletim, Konveksiyon ve Işıma
   * ========================================================================= */
  {
    code: 'FİZ.9.4.5',
    grade: 9,
    theme: 'Enerji',
    mode: '2d',
    title: 'Isı Aktarım Yolları',
    skill: 'FBAB9 • Modelleme ve Karşılaştırma',
    outcome: 'Isının iletim (katılar), konveksiyon (akışkanlar) ve ışıma (elektromanyetik dalgalar) yollarıyla nasıl aktarıldığını fiziksel bağıntılarıyla karşılaştırır.',
    context: 'Metal çubukta molekülden moleküle iletimle ısı geçişini, ısınan sıvıda konveksiyon akım halkalarını ve kızgın küreden boşluğa yayılan elektromanyetik ışıma gücünü tek laboratuvarda inceleyin.',
    steps: [
      'İletim modunda malzemeyi Bakır’dan Cam’a değiştirerek aynı uç sıcaklıklarında ısı iletim gücünün nasıl değiştiğini gözlemleyin.',
      'Konveksiyon modunda ısınan akışkanın özkütlesi azaldığı için yükseldiğini, soğuyan kısmın ise kenarlardan aşağı inerek kapalı döngü oluşturduğunu inceleyin.',
      'Işıma modunda vakum fanusundaki ısı kaynağının sıcaklığını artırarak maddesel ortam olmadan elektromanyetik dalgalarla ısının yayılmasını doğrulayın.'
    ],
    misconception: 'Isının boşlukta (uzayda) iletim veya konveksiyonla yayılabileceği sanılır; oysa boşlukta maddesel ortam bulunmadığından Güneş’ten Dünya’ya ısı yalnızca ışıma (elektromanyetik dalga) yoluyla ulaşır.',
    boundary: 'Çevre 300 K kabul edilir. Çubuk kararlı rejimdedir. Konveksiyon için sabit etkin ısı taşınım katsayısı kullanılır ve akış çizgileri şematiktir. Işıma grafiği 300 K çevreye net ısı aktarımını gösterir.',
    legend: [
      { color: PALETTE.red, label: 'Sıcak / Yükselen Akım' },
      { color: PALETTE.blue, label: 'Soğuk / Alçalan Akım' },
      { color: PALETTE.amber, label: 'Işıma (Boşlukta)' }
    ],
    controls: [
      {
        id: 'modeIdx',
        label: 'Aktarım Yolu',
        type: 'select',
        default: 0,
        options: [
          { value: 0, label: 'İletim (Katı Çubuk)' },
          { value: 1, label: 'Konveksiyon (Akışkan)' },
          { value: 2, label: 'Işıma (Vakum)' }
        ]
      },
      { id: 'tHot', label: 'Sıcak Kaynak', min: 340, max: 1100, step: 20, default: 600, unit: 'K' },
      {
        id: 'kMat',
        label: 'Çubuk Malzemesi',
        type: 'select',
        default: 401,
        visibleWhen: (st) => Math.round(Number(st.modeIdx) || 0) === 0,
        options: [
          { value: 401, label: 'Bakır (401)' },
          { value: 237, label: 'Alüminyum (237)' },
          { value: 80, label: 'Demir (80)' },
          { value: 1, label: 'Cam (1)' }
        ]
      },
      { id: 'length', label: 'Çubuk Uzunluğu', min: 0.2, max: 1.0, step: 0.1, default: 0.5, unit: 'm', visibleWhen: (st) => Math.round(Number(st.modeIdx) || 0) === 0 }
    ],
    presets: [
      { label: 'Bakır İletim', values: { modeIdx: 0, tHot: 600, kMat: 401, length: 0.5 } },
      { label: 'Cam Yalıtım', values: { modeIdx: 0, tHot: 600, kMat: 1, length: 0.5 } },
      { label: 'Konveksiyon', values: { modeIdx: 1, tHot: 500, kMat: 401, length: 0.5 } },
      { label: 'Işıma (1000 K)', values: { modeIdx: 2, tHot: 1000, kMat: 401, length: 0.5 } }
    ],
    probe: {
      question: 'Güneş’ten gelen enerjinin uzay boşluğunu geçerek Dünya’yı ısıtması hangi ısı aktarım yoluyla gerçekleşir?',
      options: ['İletim', 'Konveksiyon', 'Işıma (Radyasyon)', 'İletim ve Konveksiyon'],
      correct: 2,
      explanation: 'İletim ve konveksiyon maddesel ortam gerektirir; ışıma ise elektromanyetik dalgalarla boşlukta da yayılabilir.'
    },
    init() {},
    update() {},
    render2D(lab, state) {
      lab.setView(0, 0.2, 16);
      const ctx = lab.ctx;
      const c = lab.colors;
      const mode = clamp(Math.round(Number(state.modeIdx) || 0), 0, 2);
      const t = state.t || 0;
      const T0 = 300;
      const dT = Math.max(0, state.tHot - T0);

      lab.drawCircuitPanel(-7.85, 3.86, 7.85, -3.27);
      const methods = ['Katıda iletim', 'Sıvıda konveksiyon', 'Boşlukta ışıma'];
      lab.queueLabel(methods[mode], 0, 3.28, { color: c.text, plain: true, bold: true, size: 14 });

      if (mode === 0) {
        const rodHalf = 1.55 + state.length * 2.1;
        const bench = -2.27;
        lab.drawLabBench(bench, -7.2, 7.2, { thickness: 0.24, ticks: true, material: 'steel' });
        const rodTop = lab.toScreen(-rodHalf, 0.83);
        const rodBottom = lab.toScreen(rodHalf, -0.58);
        const w = rodBottom.x - rodTop.x;
        const h = rodBottom.y - rodTop.y;
        ctx.save();
        const heat = ctx.createLinearGradient(rodTop.x, 0, rodBottom.x, 0);
        heat.addColorStop(0, '#bb4d29');
        heat.addColorStop(0.35, '#b97246');
        heat.addColorStop(0.67, '#71868e');
        heat.addColorStop(1, '#31597e');
        ctx.fillStyle = heat;
        ctx.strokeStyle = '#334755';
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.roundRect(rodTop.x, rodTop.y, w, h, 3);
        ctx.fill();
        ctx.stroke();
        ctx.restore();

        for (const side of [-1, 1]) {
          const hot = side < 0;
          const x = side * (rodHalf + 1.0);
          const shell = hot ? '#9d4b35' : '#34607e';
          const clampColor = hot ? '#d78c55' : '#79abc5';
          lab.drawBlock(x, bench + 0.12, 2.15, 0.24, { color: '#40596a' });
          lab.drawBlock(x - side * 0.56, -1.55, 0.27, 1.23, { color: '#68838d' });
          lab.drawBlock(x + side * 0.56, -1.55, 0.27, 1.23, { color: '#68838d' });
          lab.drawBlock(x, 0.08, 2.06, 2.18, { color: shell });
          lab.drawBlock(x - side * 0.78, 0.11, 0.24, 1.84, { color: clampColor });
          const scaleMark = lab.toScreen(x + side * 0.18, -0.45);
          ctx.save();
          ctx.strokeStyle = hot ? '#f0ac79' : '#a9d4e5';
          ctx.lineWidth = 1.1;
          for (let slot = 0; slot < 3; slot++) {
            const y = scaleMark.y + slot * clamp(lab.scale * 0.11, 1.5, 6);
            const length = lab.scale * 0.38;
            ctx.beginPath();
            ctx.moveTo(scaleMark.x - length, y);
            ctx.lineTo(scaleMark.x + length, y);
            ctx.stroke();
          }
          ctx.restore();
          lab.queueLabel(hot ? 'Isıtıcı' : 'Soğutucu', x, 1.58, { color: c.text, plain: true, bold: true });
          lab.queueLabel(hot ? `${state.tHot} K` : '300 K', x, 0.48, { color: hot ? '#af5033' : '#256486' });
        }

        const count = 13;
        ctx.save();
        ctx.strokeStyle = '#f4dfc4';
        ctx.fillStyle = '#fff4df';
        ctx.globalAlpha = 0.83;
        for (let i = 0; i < count; i++) {
          const u = (i + 0.5) / count;
          const amp = (1 - u * 0.75) * clamp(dT / 800, 0.15, 1.0) * 0.14;
          const px = lerp(-rodHalf, rodHalf, u) + Math.sin(t * 18 + i * 1.3) * amp;
          const py = 0.14 + Math.cos(t * 15 + i * 1.9) * amp;
          const atom = lab.toScreen(px, py);
          ctx.beginPath();
          ctx.arc(atom.x, atom.y, clamp(lab.scale * 0.062, 1.1, 3.8), 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();

        const sampleXs = [-rodHalf * 0.52, 0, rodHalf * 0.52];
        for (const [i, x] of sampleXs.entries()) {
          const fraction = (x + rodHalf) / (2 * rodHalf);
          const value = state.tHot - fraction * dT;
          const sensorY = i === 1 ? 2.29 : 1.57;
          lab.drawCord(x, 0.80, x, sensorY - 0.28, lab.isDark ? '#aac3ca' : '#516e7d');
          lab.drawCircuitTerminal(x, 0.87, '#5895a6');
          lab.queueLabel(`${fmt(value, 0)} K`, x, sensorY, { color: c.text, bold: true });
        }
        for (const fraction of [0.20, 0.50, 0.80]) {
          const x = lerp(-rodHalf, rodHalf, fraction);
          lab.drawVector(x - 0.29, -1.24, 0.58, 0, { color: PALETTE.amber });
        }
      } else if (mode === 1) {
        // Laboratory bench + Borosilicate glass convection beaker
        lab.drawLabBench(-2.48, -7.2, 7.2, { thickness: 0.27, material: 'steel' });
        lab.drawGlassBeaker(0, -2.0, 8.0, 4.5, 0.88, '#06b6d4');

        ctx.save();
        lab.drawBlock(0, -2.16, 2.92, 0.57, { color: '#40596a' });
        lab.drawCircuitTerminal(0.85, -2.25, '#d7975f');
        lab.drawCircuitTerminal(-0.85, -2.25, '#d7975f');

        // Heater centered under the beaker.
        const hL = lab.toScreen(-1.3, -2.0);
        const hR = lab.toScreen(1.3, -2.12);
        ctx.fillStyle = PALETTE.red;
        ctx.fillRect(hL.x, hL.y, hR.x - hL.x, hR.y - hL.y);

        // Animated convection tracer parcels (left CCW, right CW)
        const speed = 0.7 + (dT / 800) * 1.4;
        for (const side of [-1, 1]) {
          const center = lab.toScreen(side * 1.85, 0.1);
          ctx.strokeStyle = 'rgba(207,241,250,.5)';
          ctx.lineWidth = 1.1;
          ctx.setLineDash([3, 4]);
          ctx.beginPath();
          ctx.ellipse(center.x, center.y, 1.35 * lab.scale, 1.45 * lab.scale, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([]);
          lab.drawVector(side * 0.5, -0.45, 0, 0.87, { color: PALETTE.red });
          lab.drawVector(side * 3.2, 0.48, 0, -0.87, { color: PALETTE.blue });
        }
        for (let side of [-1, 1]) {
          for (let k = 0; k < 10; k++) {
            const ang = (t * speed + (k * Math.PI * 2) / 10) % (Math.PI * 2);
            const wx = side * (1.85 - 1.35 * Math.cos(ang));
            const wy = 0.1 + 1.45 * Math.sin(ang);
            const sp = lab.toScreen(wx, wy);
            const isRising = Math.cos(ang) > 0;
            ctx.fillStyle = isRising ? PALETTE.red : PALETTE.blue;
            ctx.beginPath();
            ctx.arc(sp.x, sp.y, clamp(lab.scale * 0.13, 2.7, 6), 0, Math.PI * 2);
            ctx.fill();
          }
        }
        ctx.restore();

        lab.queueLabel('Yükselen akış', -3.25, 2.66, { color: PALETTE.red });
        lab.queueLabel('Alçalan akış', 3.25, 2.66, { color: PALETTE.blue });
      } else {
        // Vacuum bell jar studio apparatus showing infrared electromagnetic radiation across empty space
        lab.drawLabBench(-2.64, -7.2, 7.2, { thickness: 0.26, material: 'steel' });
        lab.drawBlock(-0.2, -2.44, 10.18, 0.32, { color: '#40596a' });
        lab.drawBlock(4.92, -2.22, 0.48, 0.26, { color: '#68838d' });
        lab.drawCord(5.05, -2.20, 5.60, -2.20, '#68838d');
        lab.drawCircuitTerminal(5.60, -2.20, '#447b91');
        const cp = lab.toScreen(-1.4, 0.1);
        const glowU = (state.tHot - 340) / 760;
        ctx.save();
        // Vacuum glass bell jar dome on bench
        const jarL = lab.toScreen(-5.0, -2.35);
        const jarR = lab.toScreen(4.6, -2.35);
        const jarTop = lab.toScreen(-0.2, 3.0);
        const jarGrad = ctx.createLinearGradient(jarL.x, jarTop.y, jarR.x, jarL.y);
        jarGrad.addColorStop(0, 'rgba(148, 163, 184, 0.12)');
        jarGrad.addColorStop(0.5, 'rgba(56, 189, 248, 0.05)');
        jarGrad.addColorStop(1, 'rgba(148, 163, 184, 0.14)');
        ctx.fillStyle = jarGrad;
        ctx.strokeStyle = lab.isDark ? '#809fae' : '#688b9a';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(jarL.x, jarL.y);
        ctx.lineTo(jarL.x, jarTop.y + 1.52 * lab.scale);
        ctx.quadraticCurveTo((jarL.x + jarR.x) * 0.5, jarTop.y - 0.82 * lab.scale, jarR.x, jarTop.y + 1.52 * lab.scale);
        ctx.lineTo(jarR.x, jarR.y);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Expanding electromagnetic radiation wave rings inside vacuum
        ctx.save();
        ctx.clip();
        for (let k = 0; k < 5; k++) {
          const rWorld = 0.76 + ((t * 1.64 + k * 0.64) % 3.2);
          const rad = rWorld * lab.scale;
          ctx.strokeStyle = glowU > 0.5 ? PALETTE.amber : PALETTE.red;
          ctx.lineWidth = 2.4;
          ctx.globalAlpha = clamp(1 - (rWorld - 0.76) / 3.2, 0, 0.86);
          ctx.setLineDash([8, 6]);
          ctx.beginPath();
          ctx.arc(cp.x, cp.y, rad, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.setLineDash([]);
        ctx.globalAlpha = 1;

        ctx.restore();

        // Hot glowing sphere mounted on insulated stand
        const standB = lab.toScreen(-1.4, -2.35);
        ctx.strokeStyle = '#64748b';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(cp.x, cp.y + 0.6 * lab.scale);
        ctx.lineTo(standB.x, standB.y);
        ctx.stroke();

        ctx.restore();
        lab.drawMechanicsBody(-1.4, 0.1, 0.7, { color: state.tHot >= 750 ? '#ed8c46' : '#bd6046' });
        lab.queueLabel('Vakum', 1.85, 2.16, { color: PALETTE.cyan });
        lab.queueLabel(`Kaynak · ${state.tHot} K`, -1.4, -2.95, { color: c.text });
      }
    },
    measure(state) {
      const mode = clamp(Math.round(Number(state.modeIdx) || 0), 0, 2);
      const mechanism = ['İletim', 'Konveksiyon', 'Işıma'][mode];
      const color = [PALETTE.red, PALETTE.cyan, PALETTE.amber][mode];
      const k = Number(state.kMat);
      const powers = heatTransferPowers(state.tHot, k, state.length);
      const curveFn = temperature => heatTransferPowers(temperature, k, state.length)[mode];
      const delta = state.tHot - 300;
      return {
        metrics: [
          { label: 'Aktarım Yolu', value: mechanism, unit: '' },
          { label: 'Net Aktarım Gücü', value: fmt(powers[mode], 1), unit: 'W' },
          { label: 'Sıcaklık Farkı', value: fmt(delta, 0), unit: 'K' }
        ],
        headers: ['Yol', 'T_s (K)', 'ΔT (K)', 'Net Aktarım Gücü (W)'],
        row: [mechanism, fmt(state.tHot, 0), fmt(delta, 0), fmt(powers[mode], 1)],
        plot: {
          title: `${mechanism} Gücü – Sıcaklık`,
          xLabel: 'Kaynak sıcaklığı (K)',
          yLabel: 'Net aktarım gücü (W)',
          xMin: 300,
          xMax: 1100,
          yMin: 0,
          yMax: Math.max(10, Math.ceil(1.1 * curveFn(1100))),
          color,
          curveFn,
          point: { x: state.tHot, y: powers[mode] }
        }
      };
    }
  }
];
