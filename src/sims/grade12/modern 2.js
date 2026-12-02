/**
 * 12. Sınıf TYMM Fizik — Atom Fiziğine Giriş ve Modern Fizik
 * FİZ.12.4.1 (2B), FİZ.12.4.2 (2B), FİZ.12.4.3 (2B), FİZ.12.4.7 (3B)
 */
import { CONST, clamp, deg2rad, rad2deg, fmt, sci, wavelengthToColor } from '../../core/math.js';
import { addInstrumentDisplay } from '../../core/rigs3d_helpers.js';
import { PALETTE } from '../../core/canvas2d.js';

const METALS = {
  Cs: { name: 'Sezyum (Cs)', W0: 2.14, color: '#eab308' },
  Na: { name: 'Sodyum (Na)', W0: 2.28, color: '#f97316' },
  Zn: { name: 'Çinko (Zn)', W0: 4.30, color: '#64748b' },
  Pt: { name: 'Platin (Pt)', W0: 5.65, color: '#cbd5e1' }
};

function photonColorForNm(nm) {
  if (nm < 380) return '#a855f7'; // UV violet
  if (nm > 750) return '#991b1b'; // IR deep red
  return wavelengthToColor(nm);
}

function kelvinToBlackbodyRGB(kelvin) {
  const t = clamp(kelvin, 1200, 12000) / 100;
  let r, g, b;
  if (t <= 66) {
    r = 255;
    g = clamp(99.4708025861 * Math.log(t) - 161.1195681661, 0, 255);
    b = t <= 19 ? 0 : clamp(138.5177312231 * Math.log(t - 10) - 305.0447927307, 0, 255);
  } else {
    r = clamp(329.698727446 * Math.pow(t - 60, -0.1332047592), 0, 255);
    g = clamp(288.1221695283 * Math.pow(t - 60, -0.0755148492), 0, 255);
    b = 255;
  }
  return [Math.round(r), Math.round(g), Math.round(b)];
}

const WIEN_NM_K = 2.897771955e6;
const PLANCK_PEAK_X = 4.9651142317;
const PLANCK_PEAK_DENOM = Math.expm1(PLANCK_PEAK_X);
const SPECTRUM_MIN = 150;
const SPECTRUM_MAX = 2500;

function planckNormalized(wavelengthNm, temperature) {
  const ratio = WIEN_NM_K / (temperature * wavelengthNm);
  return ratio ** 5 * PLANCK_PEAK_DENOM / Math.expm1(PLANCK_PEAK_X * ratio);
}

function rayleighJeansNormalized(wavelengthNm, temperature) {
  const ratio = WIEN_NM_K / (temperature * wavelengthNm);
  return ratio ** 4 * PLANCK_PEAK_DENOM / PLANCK_PEAK_X;
}

const CATHODE_X = -2.42;
const ANODE_X = 2.4;
const ELECTRON_SPEED_SCALE = 2.4;

function photoelectricReading(state) {
  const metal = METALS[state.metal] || METALS.Na;
  const ePhoton = CONST.hc_eVnm / state.lambda;
  const ekMax = Math.max(0, ePhoton - metal.W0);
  const collectedFraction = ekMax > 0 ? clamp(1 + state.voltage / ekMax, 0, 1) : 0;
  const currentMA = 12 * state.intensity / 100 * collectedFraction;
  return { metal, ePhoton, ekMax, currentMA };
}

const ORBITALS = {
  '1s': { n: 1, l: 0, m: '0', nodes: 0, label: '1s', radius: 5.5 },
  '2pz': { n: 2, l: 1, m: '0', nodes: 1, label: '2p_z', radius: 11 },
  '3dz2': { n: 3, l: 2, m: '0', nodes: 2, label: '3d_z²', radius: 21 },
  '3dxy': { n: 3, l: 2, m: '±2', nodes: 2, label: '3d_xy', radius: 21 }
};

function orbitalProfile(n, radius) {
  if (n === 1) return 4 * radius ** 2 * Math.exp(-2 * radius);
  if (n === 2) return radius ** 4 * Math.exp(-radius) / 24;
  return 16 * radius ** 6 * Math.exp(-2 * radius / 3) / (81 ** 2 * 30);
}

const orbitalSections = new Map();

function orbitalSection(key, meta) {
  if (orbitalSections.has(key)) return orbitalSections.get(key);
  const cells = [];
  let peak = 0;
  const half = 34;
  for (let row = -half; row <= half; row++) {
    for (let col = -half; col <= half; col++) {
      const x = col / half;
      const y = row / half;
      const radius = Math.hypot(x, y) * meta.radius;
      if (radius > meta.radius) continue;
      const cos = radius === 0 ? 0 : y * meta.radius / radius;
      const angular = key === '1s' ? 1 : key === '2pz' ? cos :
        key === '3dz2' ? (3 * cos ** 2 - 1) / 2 : Math.sin(2 * Math.atan2(y, x));
      const psi = radius ** meta.l * Math.exp(-radius / meta.n) * angular;
      const density = psi ** 2;
      peak = Math.max(peak, density);
      cells.push({ x, y, density, phase: psi >= 0 ? 1 : -1 });
    }
  }
  const section = cells.filter(cell => cell.density > peak * 0.003)
    .map(cell => ({ ...cell, intensity: Math.sqrt(cell.density / peak) }));
  orbitalSections.set(key, section);
  return section;
}

/** Deterministic PRNG for clean reproducible 3D Monte-Carlo orbital clouds */
function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Sample the exact separable hydrogen density for the displayed n, l = n−1 states. */
function sampleOrbitalCloud(orbital, count = 2500) {
  const rand = mulberry32(orbital.charCodeAt(0) * 131 + orbital.length * 997);
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const n = Number(orbital[0]);
  const visualScale = [0, 0.55, 0.31, 0.19][n];

  for (let i = 0; i < count; i++) {
    // r/a₀ follows a Gamma distribution with shape 2n+1 and rate 2/n.
    let radius = 0;
    for (let j = 0; j < 2 * n + 1; j++) radius -= Math.log(1 - rand());
    radius *= n * visualScale / 2;

    let vertical, azimuth, angular;
    do {
      vertical = 2 * rand() - 1;
      azimuth = 2 * Math.PI * rand();
      if (orbital === '1s') angular = 1;
      else if (orbital === '2pz') angular = vertical;
      else if (orbital === '3dz2') angular = (3 * vertical ** 2 - 1) / 2;
      else angular = (1 - vertical ** 2) * Math.sin(2 * azimuth);
    } while (rand() >= angular ** 2);

    const transverse = radius * Math.sqrt(1 - vertical ** 2);
    positions.set([transverse * Math.cos(azimuth), radius * vertical, transverse * Math.sin(azimuth)], i * 3);
    colors.set(angular >= 0 ? [0.14, 0.78, 0.96] : [0.68, 0.36, 0.98], i * 3);
  }
  return { positions, colors };
}

export const GRADE12_MODERN = [
  // =========================================================================
  // FİZ.12.4.1 — Planck Sabitinin Modern Fiziğin Doğuşundaki Etkisi: Siyah Cisim Işıması
  // =========================================================================
  {
    code: 'FİZ.12.4.1',
    grade: 12,
    theme: 'Madde ve Doğası',
    mode: '2d',
    supports3D: true,
    title: 'Siyah Cisim Işıması ve Planck',
    skill: 'Bilimsel Çıkarım Yapma',
    outcome: 'Siyah cisim ışıması deney verilerini inceleyerek klasik kuramın morötesi bölgede neden başarısız olduğunu ve Planck’ın kesikli enerji kuantumu hipotezinin modern fiziği nasıl başlattığını açıklar.',
    context: 'Isıtılmış bir oyuk fırın, akkor ampul filamanı veya yıldız yüzeyi sıcaklığı arttıkça rengini koyu kırmızıdan turuncuya, beyaza ve mavi-beyaza çevirir; klasik fizik bu tayfın kısa dalga boyu ucunu açıklayamamıştır.',
    steps: [
      'Model seçimini "Planck ve Klasik" konumunda tutarak sıcaklığı 2000 K’den 7000 K’ye çıkarın; siyah cisim fırınının rengini ve tayf tepesinin hangi yöne kaydığını gözlemleyin.',
      'Klasik kuram eğrisi ile Planck kuantum eğrisini karşılaştırın; uzun dalga boylarında (kızılötesi) örtüşen iki eğrinin morötesi bölgede neden ayrıldığını inceleyin.',
      'Tepe dalga boyu ve toplam ışıma akısı okumalarını tabloya kaydederek sıcaklığın siyah cisim ışıması üzerindeki etkisini genelleyin.'
    ],
    misconception: 'Siyah cismin siyah renkte olduğu veya yalnızca görünür ışık yaydığı sanılır; oysa ideal siyah cisim üzerine düşen tüm ışınımı soğurur ve sıcaklığına bağlı sürekli bir tayfta ışıma yapar.',
    boundary: 'İdeal oyuk siyah cisim ışıyıcısı (yayıcılık 1) modellenmiştir; tayf şiddeti eğrileri seçilen sıcaklıktaki tepe değerine göre normalize edilmiştir.',
    legend: [
      { color: PALETTE.emerald, label: 'Planck Modeli' },
      { color: PALETTE.red, label: 'Klasik Kuram' },
      { color: PALETTE.amber, label: 'Tepe Dalga Boyu' }
    ],
    controls: [
      { id: 'T', label: 'Sıcaklık', min: 1500, max: 8000, step: 100, default: 3200, unit: 'K' },
      {
        id: 'modelModu',
        type: 'select',
        label: 'Tayf Modeli',
        default: 'karsilastir',
        options: [
          { value: 'karsilastir', label: 'Planck ve Klasik' },
          { value: 'planck', label: 'Yalnızca Planck' }
        ]
      }
    ],
    presets: [
      { label: 'Kızıl Fırın (1800 K)', values: { T: 1800, modelModu: 'karsilastir' } },
      { label: 'Akkor Filaman (3000 K)', values: { T: 3000, modelModu: 'karsilastir' } },
      { label: 'Güneş Yüzeyi (5800 K)', values: { T: 5800, modelModu: 'karsilastir' } },
      { label: 'Mavi Yıldız (8000 K)', values: { T: 8000, modelModu: 'karsilastir' } }
    ],
    probe: {
      question: 'Bir siyah cisim oyuk fırınının sıcaklığı 2500 K’den 6000 K’ye çıkarıldığında ışıma tayfında ne gözlenir?',
      options: [
        'Tepe dalga boyu kızılötesine kayar ve toplam ışıma azalır.',
        'Tepe dalga boyu daha kısa dalga boylarına kayar, cisim beyazlaşır ve ışıma şiddeti hızla artar.',
        'Klasik kuram morötesi bölgede sıfıra iner.',
        'Yalnızca tek bir dalga boyunda kesikli çizgi yayınlanır.'
      ],
      correct: 1,
      explanation: 'Sıcaklık arttıkça siyah cismin yaydığı toplam enerji çok hızlı artar ve maksimum ışımanın dalga boyu kızılötesinden görünür/morötesi bölgeye doğru kısalır.'
    },
    init(state) {
      state.glowPhase = 0;
    },
    update(state, dt) {
      state.glowPhase = (state.glowPhase + dt * 2.4) % (Math.PI * 200);
    },
    render2D(lab, state) {
      const compact = lab.width < 650 && lab.height >= lab.width * 0.65;
      lab.setView(0, compact ? -0.34 : -0.05, compact ? 9.5 : 12.6, '', compact ? 10.65 : 7.4);
      const ctx = lab.ctx;
      const c = lab.colors;

      const [r, g, b] = kelvinToBlackbodyRGB(state.T);
      const bbColor = `rgb(${r}, ${g}, ${b})`;
      const bbGlow = `rgba(${r}, ${g}, ${b}, 0.55)`;
      const peakNm = WIEN_NM_K / state.T;

      // Grounded studio spectrometer bench
      lab.drawLabBench(compact ? 1.12 : -2.95, compact ? -3.6 : -5.8, compact ? 3.6 : 6.0, { thickness: 0.34, ticks: false });

      // Left Apparatus: Insulated Blackbody Cavity Furnace + Glowing Thermal Sphere
      const furX = compact ? 0 : -3.35;
      const furY = compact ? 2.52 : 0.55;
      const furP = lab.toScreen(furX, furY);
      const furW = 2.6 * lab.scale;
      const furH = 2.4 * lab.scale;

      ctx.save();
      // Ceramic insulated outer furnace housing
      const furGrad = ctx.createLinearGradient(furP.x - furW * 0.5, furP.y - furH * 0.5, furP.x + furW * 0.5, furP.y + furH * 0.5);
      furGrad.addColorStop(0, '#475569');
      furGrad.addColorStop(0.5, '#1e293b');
      furGrad.addColorStop(1, '#09090b');
      ctx.fillStyle = furGrad;
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(furP.x - furW * 0.5, furP.y - furH * 0.5, furW, furH, 12);
      ctx.fill();
      ctx.stroke();

      // Inner spherical blackbody cavity glowing with Planckian RGB color
      const cavR = 0.72 * lab.scale;
      const pulse = 1 + 0.03 * Math.sin(state.glowPhase || 0);
      const outerHalo = ctx.createRadialGradient(furP.x, furP.y, cavR * 0.3, furP.x, furP.y, cavR * 1.9 * pulse);
      outerHalo.addColorStop(0, bbColor);
      outerHalo.addColorStop(0.45, bbGlow);
      outerHalo.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = outerHalo;
      ctx.beginPath();
      ctx.arc(furP.x, furP.y, cavR * 1.9 * pulse, 0, Math.PI * 2);
      ctx.fill();

      const cavGrad = ctx.createRadialGradient(furP.x - 4, furP.y - 4, 2, furP.x, furP.y, cavR);
      cavGrad.addColorStop(0, '#ffffff');
      cavGrad.addColorStop(0.35, bbColor);
      cavGrad.addColorStop(1, '#09090b');
      ctx.fillStyle = cavGrad;
      ctx.beginPath();
      ctx.arc(furP.x, furP.y, cavR, 0, Math.PI * 2);
      ctx.fill();

      // Right pinhole aperture emitting thermal beam toward spectrometer
      if (!compact) {
        const apP = lab.toScreen(furX + 1.32, furY);
        const beamEnd = lab.toScreen(-0.35, furY);
        const beamGrad = ctx.createLinearGradient(apP.x, apP.y, beamEnd.x, beamEnd.y);
        beamGrad.addColorStop(0, bbColor);
        beamGrad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = beamGrad;
        ctx.globalAlpha = 0.42;
        ctx.beginPath();
        ctx.moveTo(apP.x, apP.y - 6);
        ctx.lineTo(beamEnd.x, beamEnd.y - 26);
        ctx.lineTo(beamEnd.x, beamEnd.y + 26);
        ctx.lineTo(apP.x, apP.y + 6);
        ctx.closePath();
        ctx.fill();
        ctx.globalAlpha = 1;
      }
      ctx.restore();

      // Interactive temperature scrub handle directly on furnace
      lab.registerScrubHandle('bb_temp', furX, furY, (dx, _dy, start) => {
        state.T = clamp(Math.round((start + dx * 18) / 100) * 100, 1500, 8000);
        if (state.syncUI) state.syncUI();
      }, { radius: 26, color: bbColor, getValue: () => state.T, hint: `${state.T} K` });

      // Right Studio Panel: Live Planck Quantum vs Classical UV Catastrophe Curve
      const pTL = lab.toScreen(compact ? -4.08 : -0.35, compact ? 0.50 : 2.75);
      const pBR = lab.toScreen(compact ? 4.08 : 5.85, compact ? -3.65 : -1.05);
      const pw = pBR.x - pTL.x;
      const ph = pBR.y - pTL.y;

      ctx.save();
      ctx.fillStyle = lab.isDark ? 'rgba(9, 14, 28, 0.90)' : 'rgba(15, 23, 42, 0.94)';
      ctx.strokeStyle = '#475569';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.roundRect(pTL.x, pTL.y, pw, ph, 10);
      ctx.fill();
      ctx.stroke();

      const gx0 = pTL.x + Math.min(38, pw * 0.16);
      const gy0 = pBR.y - Math.min(28, ph * 0.24);
      const gw = Math.max(1, pBR.x - gx0 - Math.min(16, pw * 0.10));
      const gh = Math.max(1, gy0 - pTL.y - Math.min(24, ph * 0.28));

      // Subtle visible band highlight (380-750 nm) inside the 150-2500 nm plot
      const minNm = SPECTRUM_MIN;
      const maxNm = SPECTRUM_MAX;
      const xVisL = gx0 + ((380 - minNm) / (maxNm - minNm)) * gw;
      const xVisR = gx0 + ((750 - minNm) / (maxNm - minNm)) * gw;
      const visGrad = ctx.createLinearGradient(xVisL, 0, xVisR, 0);
      visGrad.addColorStop(0.0, 'rgba(124, 58, 237, 0.25)');
      visGrad.addColorStop(0.25, 'rgba(37, 99, 235, 0.25)');
      visGrad.addColorStop(0.5, 'rgba(34, 197, 94, 0.25)');
      visGrad.addColorStop(0.75, 'rgba(234, 179, 8, 0.25)');
      visGrad.addColorStop(1.0, 'rgba(220, 38, 38, 0.25)');
      ctx.fillStyle = visGrad;
      ctx.fillRect(xVisL, gy0 - gh, xVisR - xVisL, gh);

      // Axes & labels
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(gx0, gy0 - gh); ctx.lineTo(gx0, gy0); ctx.lineTo(gx0 + gw, gy0);
      ctx.stroke();

      ctx.fillStyle = '#e2e8f0';
      ctx.font = '700 10px "Outfit", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(state.modelModu === 'karsilastir' ? 'Planck ve Rayleigh–Jeans' : 'Planck tayfı', pTL.x + pw * 0.5, pTL.y + 13, Math.max(1, pw - 8));
      ctx.fillStyle = '#94a3b8';
      ctx.font = '600 9px "JetBrains Mono", monospace';
      ctx.fillText('Dalga Boyu (nm)', gx0 + gw * 0.5, pBR.y - 8);
      if (gw > 200) ctx.fillText('Görünür', (xVisL + xVisR) * 0.5, gy0 - gh + 11);

      const yMaxNorm = 1.35;
      // Classical Rayleigh-Jeans curve (diverging in UV)
      if (state.modelModu === 'karsilastir') {
        ctx.strokeStyle = PALETTE.red;
        ctx.lineWidth = 2.0;
        ctx.setLineDash([5, 4]);
        ctx.beginPath();
        let started = false;
        for (let i = 0; i <= 120; i++) {
          const nm = minNm + ((maxNm - minNm) * i) / 120;
          const val = rayleighJeansNormalized(nm, state.T);
          if (val > yMaxNorm * 1.15) continue;
          const px = gx0 + ((nm - minNm) / (maxNm - minNm)) * gw;
          const py = gy0 - clamp(val / yMaxNorm, 0, 1) * gh;
          if (!started) { ctx.moveTo(px, py); started = true; } else ctx.lineTo(px, py);
        }
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // Planck quantum curve
      ctx.beginPath();
      ctx.moveTo(gx0, gy0);
      for (let i = 0; i <= 140; i++) {
        const nm = minNm + ((maxNm - minNm) / 140) * i;
        const val = planckNormalized(nm, state.T);
        const px = gx0 + ((nm - minNm) / (maxNm - minNm)) * gw;
        const py = gy0 - clamp(val / yMaxNorm, 0, 1) * gh;
        ctx.lineTo(px, py);
      }
      ctx.lineTo(gx0 + gw, gy0);
      ctx.closePath();
      ctx.fillStyle = 'rgba(16, 185, 129, 0.22)';
      ctx.fill();

      ctx.strokeStyle = PALETTE.emerald;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      for (let i = 0; i <= 140; i++) {
        const nm = minNm + ((maxNm - minNm) / 140) * i;
        const val = planckNormalized(nm, state.T);
        const px = gx0 + ((nm - minNm) / (maxNm - minNm)) * gw;
        const py = gy0 - clamp(val / yMaxNorm, 0, 1) * gh;
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.stroke();

      // Peak wavelength marker dot
      const peakX = gx0 + clamp((peakNm - minNm) / (maxNm - minNm), 0, 1) * gw;
      const peakY = gy0 - planckNormalized(peakNm, state.T) / yMaxNorm * gh;
      ctx.fillStyle = PALETTE.amber;
      ctx.beginPath();
      ctx.arc(peakX, peakY, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.restore();

      // Bottom UV-Vis-IR Continuous Spectrum Bar (150..2500 nm)
      const barL = lab.toScreen(compact ? -4.0 : -5.1, compact ? -4.18 : -2.02);
      const barR = lab.toScreen(compact ? 4.0 : 5.6, compact ? -4.76 : -2.48);
      const bw = barR.x - barL.x;
      const bh = barR.y - barL.y;
      ctx.save();
      ctx.fillStyle = '#050811';
      ctx.beginPath();
      ctx.roundRect(barL.x, barL.y, bw, bh, 5);
      ctx.fill();

      const uVisL = (380 - minNm) / (maxNm - minNm);
      const uVisR = (750 - minNm) / (maxNm - minNm);
      const fullSpec = ctx.createLinearGradient(barL.x, 0, barR.x, 0);
      fullSpec.addColorStop(0.0, '#3b0764');
      fullSpec.addColorStop(uVisL * 0.95, '#7c3aed');
      fullSpec.addColorStop(uVisL, '#3b82f6');
      fullSpec.addColorStop((uVisL + uVisR) * 0.5, '#22c55e');
      fullSpec.addColorStop(uVisR, '#ef4444');
      fullSpec.addColorStop(Math.min(1, uVisR + 0.08), '#7f1d1d');
      fullSpec.addColorStop(1.0, '#1c1917');
      ctx.fillStyle = fullSpec;
      ctx.beginPath();
      ctx.roundRect(barL.x + 2, barL.y + 2, bw - 4, bh - 4, 4);
      ctx.fill();

      // Peak marker needle on spectrum bar
      const barPeakX = barL.x + clamp((peakNm - minNm) / (maxNm - minNm), 0, 1) * bw;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(barPeakX, barL.y - 4);
      ctx.lineTo(barPeakX, barR.y + 4);
      ctx.stroke();

      ctx.fillStyle = c.textMuted;
      ctx.font = '600 9px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      const shortSpectrumLabels = bw < 250;
      ctx.fillText(shortSpectrumLabels ? 'UV' : 'Morötesi', barL.x + bw * uVisL / 2, barR.y + 13);
      ctx.fillText(shortSpectrumLabels ? 'Gör.' : 'Görünür', barL.x + bw * ((uVisL + uVisR) * 0.5), barR.y + 13);
      ctx.fillText(shortSpectrumLabels ? 'IR' : 'Kızılötesi', barL.x + bw * 0.65, barR.y + 13);
      ctx.restore();

      lab.queueLabel(`Oyuk fırın · ${state.T} K`, furX, furY + 1.64, { color: bbColor });
      lab.queueLabel(`Tepe · ${fmt(peakNm, 0)} nm`, compact ? 2.25 : furX, compact ? 2.5 : -1.25, { color: PALETTE.amber });
    },
    setup3D(vp) {
      const THREE = vp.THREE;
      if (!THREE) return {};
      vp.setCamera([2.5, 2.5, 6.5], [0, 1.57, 0], 1.25);
      vp.makeStudioBench(5.2, 2.6, 0);

      const stand = new THREE.Mesh(
        vp.track(new THREE.BoxGeometry(2.4, 0.22, 1.9)),
        vp.pbr ? vp.pbr('darkSteel') : vp.track(new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.55 }))
      );
      stand.position.set(-0.4, 0.11, 0);
      stand.castShadow = true;

      // Ceramic furnace housing + copper cooling rings + aperture flange
      const casing = new THREE.Mesh(
        vp.track(new THREE.CylinderGeometry(0.95, 0.95, 1.42, 40)),
        vp.pbr ? vp.pbr('steel') : vp.track(new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.35, metalness: 0.7 }))
      );
      casing.rotation.z = Math.PI / 2;
      casing.position.set(-0.4, 1.25, 0);
      casing.castShadow = true;

      const copperMat = vp.pbr ? vp.pbr('copper') : casing.material;
      [-0.85, -0.4, 0.05].forEach((cx) => {
        const ring = new THREE.Mesh(vp.track(new THREE.TorusGeometry(0.97, 0.045, 10, 32)), copperMat);
        ring.rotation.y = Math.PI / 2;
        ring.position.set(cx, 1.25, 0);
        vp.simRoot.add(ring);
      });

      const flange = new THREE.Mesh(vp.track(new THREE.TorusGeometry(0.46, 0.09, 12, 28)), vp.pbr ? vp.pbr('brass') : casing.material);
      flange.rotation.y = Math.PI / 2;
      flange.position.set(0.38, 1.25, 0);

      const coreMat = vp.track(new THREE.MeshStandardMaterial({
        color: 0xff9933, emissive: 0xff6600, emissiveIntensity: 0.95, roughness: 0.15
      }));
      const core = new THREE.Mesh(vp.track(new THREE.SphereGeometry(0.42, 28, 20)), coreMat);
      core.scale.set(0.11, 1, 1);
      core.position.set(0.33, 1.25, 0);

      // Brass spectrometer collimator pointing at aperture
      const specPost = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.06, 0.08, 1.15, 14)), vp.pbr ? vp.pbr('darkSteel') : casing.material);
      specPost.position.set(1.65, 0.58, 0);
      const specBarrel = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.14, 0.18, 0.9, 18)), vp.pbr ? vp.pbr('brass') : casing.material);
      specBarrel.rotation.z = Math.PI / 2;
      specBarrel.position.set(1.55, 1.25, 0);

      const beamMat = vp.track(new THREE.MeshStandardMaterial({
        color: 0xff9933, emissive: 0xff6600, emissiveIntensity: 0.85, transparent: true, opacity: 0.65
      }));
      const beam = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.06, 0.24, 0.85, 16)), beamMat);
      beam.rotation.z = Math.PI / 2;
      beam.position.set(0.85, 1.25, 0);

      vp.simRoot.add(stand, casing, flange, core, specPost, specBarrel, beam);

      const display = addInstrumentDisplay(vp, vp.simRoot, [0.25, 2.96, 0], 2.75);
      const ctx3D = { core, coreMat, beam, beamMat, display };
      return ctx3D;
    },
    update3D(vp, ctx3D, state) {
      if (!ctx3D?.coreMat) return;
      const plot = this.measure(state).plot;
      const compare = Boolean(plot.secondaryFn);
      ctx3D.display.paint(`${state.T}:${compare}`, (g) => {
        g.fillStyle = '#e2e8f0';
        g.font = '600 24px system-ui';
        g.fillText('Tayf  ·  ' + fmt(plot.point.x, 0) + ' nm', 28, 39);
        g.strokeStyle = '#64748b';
        g.strokeRect(30, 57, 450, 170);
        g.save();
        g.beginPath();
        g.rect(30, 57, 450, 170);
        g.clip();
        const xFor = nm => 30 + 450 * (nm - plot.xMin) / (plot.xMax - plot.xMin);
        const yFor = value => 227 - 157 * value / plot.yMax;
        const trace = (curve, color, dash) => {
          g.strokeStyle = color;
          g.lineWidth = 3;
          g.setLineDash(dash);
          g.beginPath();
          for (let i = 0; i <= 150; i++) {
            const nm = plot.xMin + (plot.xMax - plot.xMin) * i / 150;
            g[i ? 'lineTo' : 'moveTo'](xFor(nm), yFor(curve(nm)));
          }
          g.stroke();
          g.setLineDash([]);
        };
        trace(plot.curveFn, '#5eead4', []);
        if (compare) trace(plot.secondaryFn, '#fb7185', [8, 6]);
        g.fillStyle = '#fbbf24';
        g.beginPath();
        g.arc(xFor(plot.point.x), yFor(plot.point.y), 5, 0, 2 * Math.PI);
        g.fill();
        g.restore();
      });
      const [r, g, b] = kelvinToBlackbodyRGB(state.T);
      const colHex = (r << 16) | (g << 8) | b;
      ctx3D.coreMat.color.setHex(colHex);
      ctx3D.coreMat.emissive.setHex(colHex);
      ctx3D.coreMat.emissiveIntensity = 0.55 + ((state.T - 1500) / 6500) * 1.15;
      if (ctx3D.beamMat) {
        ctx3D.beamMat.color.setHex(colHex);
        ctx3D.beamMat.emissive.setHex(colHex);
      }
    },
    render3D(vp, state, ctx3D) {
      this.update3D(vp, ctx3D, state);
    },
    measure(state) {
      const peakNm = WIEN_NM_K / state.T;
      const sigma = 5.670374e-8;
      const powerKWm2 = (sigma * Math.pow(state.T, 4)) / 1000;
      const bandLabel = peakNm < 380 ? 'Morötesi' : peakNm <= 750 ? 'Görünür Bölge' : 'Kızılötesi';
      const peakPhotonEV = CONST.hc_eVnm / peakNm;

      return {
        metrics: [
          { label: 'Sıcaklık', value: fmt(state.T, 0), unit: 'K' },
          { label: 'Tepe Dalga Boyu', value: fmt(peakNm, 0), unit: 'nm' },
          { label: 'Tepe Bölgesi', value: bandLabel, unit: '' },
          { label: 'Tepe Foton Enerjisi', value: fmt(peakPhotonEV, 2), unit: 'eV' },
          { label: 'Işıma Akısı', value: fmt(powerKWm2, 0), unit: 'kW/m²' }
        ],
        headers: ['Sıcaklık (K)', 'Tepe Dalga Boyu (nm)', 'Tayf Bölgesi', 'Tepe Foton Enerjisi (eV)', 'Işıma Akısı (kW/m²)'],
        row: [fmt(state.T, 0), fmt(peakNm, 0), bandLabel, fmt(peakPhotonEV, 2), fmt(powerKWm2, 0)],
        plot: {
          title: 'Planck ve Klasik Karşılaştırma',
          xLabel: 'Dalga Boyu (nm)',
          yLabel: 'Bağıl ışıma',
          xMin: SPECTRUM_MIN,
          xMax: SPECTRUM_MAX,
          yMin: 0,
          yMax: 1.35,
          color: PALETTE.emerald,
          curveFn: (nm) => planckNormalized(nm, state.T),
          secondaryFn: state.modelModu === 'karsilastir'
            ? (nm) => rayleighJeansNormalized(nm, state.T)
            : undefined,
          secondaryColor: PALETTE.red,
          point: { x: peakNm, y: planckNormalized(peakNm, state.T) }
        }
      };
    }
  },

  // =========================================================================
  // FİZ.12.4.2 — Fotoelektrik Olayı
  // =========================================================================
  {
    code: 'FİZ.12.4.2',
    grade: 12,
    theme: 'Madde ve Doğası',
    mode: '2d',
    title: 'Fotoelektrik Olayı Deneyi',
    skill: 'Deney Tasarımı',
    outcome: 'Metal yüzeyden elektron sökülmesi için eşik dalga boyu/frekansını, maksimum kinetik enerjiyi ve kesme gerilimini deneysel olarak analiz eder.',
    context: 'Güneş panelleri, fotoselli kapılar ve dijital kamera sensörleri ışığın tanecikli foton doğasına dayanan fotoelektrik olayla çalışır.',
    steps: [
      'a) Gözlemleme: Sezyum metalinde dalga boyunu 650 nm’den 400 nm’ye düşürerek fotoelektronların hangi eşik değerinde katottan sökülmeye başladığını gözlemleyin.',
      'b) İlişkilendirme: Işık şiddetini artırdığınızda sökülen elektron sayısının (fotoakım) arttığını, ancak maksimum kinetik enerji ve kesme geriliminin değişmediğini karşılaştırın.',
      'c) Çıkarım Yapma: Ters gerilimi kesme değerinin altına çekerek en hızlı elektronların bile anoda ulaşamadığı durumu inceleyin ve foton enerjisi ile kinetik enerji ilişkisini genelleştirin.'
    ],
    misconception: 'Işık şiddetini artırmanın sökülen elektronların kinetik enerjisini artıracağı sanılır; oysa E_k,max yalnızca foton frekansına (λ) ve metalin bağlanma enerjisine (W₀) bağlıdır.',
    boundary: 'Tek renkli ışık ve düzgün elektrik alan kullanılır. Fotoelektronların başlangıç enerjileri 0 ile E_k,max arasında düzgün dağılır ve hareket elektrotlara dik kabul edilir. Fotoakım ölçeği şematiktir.',
    legend: [
      { color: PALETTE.violet, label: 'Gelen Fotonlar' },
      { color: PALETTE.cyan, label: 'Fotoelektronlar' },
      { color: PALETTE.amber, label: 'Üreteç Gerilimi' }
    ],
    controls: [
      {
        id: 'metal',
        type: 'select',
        label: 'Katot Metali',
        default: 'Na',
        options: [
          { value: 'Cs', label: 'Sezyum (W₀ = 2,14 eV)' },
          { value: 'Na', label: 'Sodyum (W₀ = 2,28 eV)' },
          { value: 'Zn', label: 'Çinko (W₀ = 4,30 eV)' },
          { value: 'Pt', label: 'Platin (W₀ = 5,65 eV)' }
        ]
      },
      { id: 'lambda', label: 'Dalga Boyu (λ)', min: 180, max: 680, step: 5, default: 360, unit: 'nm' },
      { id: 'intensity', label: 'Işık Şiddeti', min: 0, max: 100, step: 5, default: 60, unit: '%' },
      { id: 'voltage', label: 'Üreteç Gerilimi', min: -4.0, max: 4.0, step: 0.1, default: 0.0, unit: 'V' }
    ],
    presets: [
      { label: 'Sodyum – Morötesi', values: { metal: 'Na', lambda: 340, intensity: 70, voltage: 0.0 } },
      { label: 'Eşik Altı (Kırmızı)', values: { metal: 'Na', lambda: 620, intensity: 100, voltage: 0.0 } },
      { label: 'Kesme Gerilimi', values: { metal: 'Cs', lambda: 320, intensity: 80, voltage: -1.8 } }
    ],
    probe: {
      question: 'Bağlanma enerjisi W₀ = 2,3 eV olan sodyum metale 4,1 eV enerjili fotonlar düşürülüyor. Fotoelektrik akımı tamamen durdurmak için gereken kesme gerilimi kaç Volt’tur?',
      options: ['1,8 V', '2,3 V', '4,1 V', '6,4 V'],
      correct: 0,
      explanation: 'Foton enerjisinin bağlanma enerjisini aşan kısmı fotoelektronlara maksimum kinetik enerji olarak aktarılır (4,1 − 2,3 = 1,8 eV); bu elektronları durdurmak için 1,8 V kesme gerilimi gerekir.'
    },
    _photoelectricScene(state) {
      return {
        ...photoelectricReading(state),
        beamColor: photonColorForNm(state.lambda),
        beamLevel: state.intensity / 100,
        cathodeX: CATHODE_X,
        anodeX: ANODE_X
      };
    },
    init(state) {
      state.electrons = [];
      state.spawnAcc = 0;
    },
    onControlChange(state) {
      this.init(state);
    },
    update(state, dt) {
      const { ekMax } = photoelectricReading(state);
      if (ekMax > 0) {
        state.spawnAcc += state.intensity / 100 * 14 * dt;
        while (state.spawnAcc >= 1) {
          state.spawnAcc -= 1;
          const energy = ekMax * Math.random();
          state.electrons.push({ x: CATHODE_X, y: (Math.random() - 0.5) * 1.5,
            vx: ELECTRON_SPEED_SCALE * Math.sqrt(energy) });
        }
      }
      const acceleration = ELECTRON_SPEED_SCALE ** 2 * state.voltage / (2 * (ANODE_X - CATHODE_X));
      for (let i = state.electrons.length - 1; i >= 0; i--) {
        const electron = state.electrons[i];
        const turnTime = acceleration < 0 && electron.vx > 0 ? -electron.vx / acceleration : Infinity;
        const travel = Math.min(dt, turnTime);
        const furthest = electron.x + electron.vx * travel + 0.5 * acceleration * travel ** 2;
        electron.x += electron.vx * dt + 0.5 * acceleration * dt ** 2;
        electron.vx += acceleration * dt;
        if (furthest >= ANODE_X - 1e-12 || electron.x < CATHODE_X) state.electrons.splice(i, 1);
      }
      if (state.electrons.length > 96) state.electrons.splice(0, state.electrons.length - 96);
    },
    render2D(lab, state) {
      lab.setView(0, -0.22, 10.8);
      const ctx = lab.ctx;
      const c = lab.colors;
      const { metal: mInfo, ekMax, currentMA } = photoelectricReading(state);
      const rayCol = photonColorForNm(state.lambda);

      // Ground apparatus on photorealistic laboratory bench
      lab.drawLabBench(-1.58, -4.4, 4.4, { thickness: 0.30, ticks: false });

      // Insulated ceramic/rubber cradles supporting the quartz vacuum tube on the bench
      [-2.05, 2.05].forEach((sx) => {
        const pTop = lab.toScreen(sx, -1.28);
        const pBot = lab.toScreen(sx, -1.58);
        ctx.save();
        ctx.fillStyle = '#334155';
        ctx.strokeStyle = '#64748b';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.roundRect(pTop.x - 10, pTop.y, 20, pBot.y - pTop.y, [3, 3, 0, 0]);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      });

      // Volumetric glowing light cone from tunable UV/visible lamp onto curved cathode
      const lampOrigin = lab.toScreen(0.05, 2.55);
      const cathTop = lab.toScreen(-2.35, 0.92);
      const cathBot = lab.toScreen(-2.35, -0.92);
      ctx.save();
      const coneGrad = ctx.createLinearGradient(lampOrigin.x, lampOrigin.y, cathTop.x, (cathTop.y + cathBot.y) * 0.5);
      coneGrad.addColorStop(0, rayCol);
      coneGrad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = coneGrad;
      ctx.globalAlpha = (state.intensity / 100) * 0.24;
      ctx.beginPath();
      ctx.moveTo(lampOrigin.x - 10, lampOrigin.y - 6);
      ctx.lineTo(lampOrigin.x + 12, lampOrigin.y + 8);
      ctx.lineTo(cathBot.x, cathBot.y);
      ctx.lineTo(cathTop.x, cathTop.y);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      // Evacuated quartz glass vacuum tube capsule with realistic thickness & specular glare
      const tL = lab.toScreen(-3.18, 1.32);
      const tR = lab.toScreen(3.18, -1.32);
      const tubeW = tR.x - tL.x;
      const tubeH = tR.y - tL.y;
      ctx.save();
      // Subtle internal vacuum glass shading
      const vacGrad = ctx.createLinearGradient(0, tL.y, 0, tR.y);
      if (lab.isDark) {
        vacGrad.addColorStop(0, 'rgba(186, 230, 253, 0.18)');
        vacGrad.addColorStop(0.25, 'rgba(15, 23, 42, 0.42)');
        vacGrad.addColorStop(0.75, 'rgba(15, 23, 42, 0.54)');
        vacGrad.addColorStop(1, 'rgba(56, 189, 248, 0.16)');
      } else {
        vacGrad.addColorStop(0, 'rgba(255, 255, 255, 0.65)');
        vacGrad.addColorStop(0.35, 'rgba(186, 230, 253, 0.22)');
        vacGrad.addColorStop(1, 'rgba(14, 165, 233, 0.18)');
      }
      ctx.fillStyle = vacGrad;
      lab._roundRect(ctx, tL.x, tL.y, tubeW, tubeH, tubeH * 0.48);
      ctx.fill();

      // Double-wall borosilicate quartz outline
      ctx.strokeStyle = c.glassStroke;
      ctx.lineWidth = 2.8;
      lab._roundRect(ctx, tL.x, tL.y, tubeW, tubeH, tubeH * 0.48);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
      ctx.lineWidth = 1.1;
      lab._roundRect(ctx, tL.x + 3.5, tL.y + 3.5, tubeW - 7, tubeH - 7, (tubeH - 7) * 0.48);
      ctx.stroke();

      // Curved specular glass glare highlight along upper wall
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.42)';
      ctx.lineWidth = 3.2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(tL.x + tubeH * 0.46, tL.y + 10);
      ctx.lineTo(tR.x - tubeH * 0.46, tL.y + 10);
      ctx.stroke();

      // Brass vacuum end-flange feedthrough collars on left & right domes
      [-3.18, 3.18].forEach((ex, idx) => {
        const ep = lab.toScreen(ex, 0);
        const fGrad = ctx.createLinearGradient(0, ep.y - 16, 0, ep.y + 16);
        fGrad.addColorStop(0, '#78350f');
        fGrad.addColorStop(0.45, '#fde68a');
        fGrad.addColorStop(1, '#78350f');
        ctx.fillStyle = fGrad;
        ctx.strokeStyle = '#451a03';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.roundRect(idx === 0 ? ep.x - 10 : ep.x, ep.y - 14, 10, 28, 3);
        ctx.fill();
        ctx.stroke();
      });
      ctx.restore();

      // Curved concave metallic cathode plate (C) on left
      const cathC = lab.toScreen(-2.42, 0);
      const cathH = 0.96 * lab.scale;
      ctx.save();
      // Active photo-excitation sheen when E_photon > W0
      if (ekMax > 0 && state.intensity > 0) {
        const exGlow = ctx.createRadialGradient(cathC.x + 6, cathC.y, 4, cathC.x + 6, cathC.y, cathH * 0.95);
        exGlow.addColorStop(0, rayCol);
        exGlow.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = exGlow;
        ctx.globalAlpha = 0.25 + (state.intensity / 100) * 0.22;
        ctx.beginPath();
        ctx.arc(cathC.x + 6, cathC.y, cathH * 0.95, -Math.PI * 0.45, Math.PI * 0.45);
        ctx.fill();
        ctx.globalAlpha = 1;
      }

      // Concave curved metallic cathode arc
      ctx.strokeStyle = mInfo.color;
      ctx.lineWidth = 10;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(cathC.x + 12, cathC.y - cathH);
      ctx.quadraticCurveTo(cathC.x - 14, cathC.y, cathC.x + 12, cathC.y + cathH);
      ctx.stroke();
      // Specular metallic inner reflection on cathode
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(cathC.x + 11, cathC.y - cathH + 4);
      ctx.quadraticCurveTo(cathC.x - 10, cathC.y, cathC.x + 11, cathC.y + cathH - 4);
      ctx.stroke();

      // Cathode support stem to left feedthrough
      const stemL = lab.toScreen(-3.18, 0);
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(stemL.x, stemL.y);
      ctx.lineTo(cathC.x - 2, cathC.y);
      ctx.stroke();

      // Collector Anode plate & stem on right (A)
      const anodC = lab.toScreen(2.46, 0);
      const stemR = lab.toScreen(3.18, 0);
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(anodC.x + 4, anodC.y);
      ctx.lineTo(stemR.x, stemR.y);
      ctx.stroke();

      const anGrad = ctx.createLinearGradient(anodC.x - 6, anodC.y - cathH, anodC.x + 6, anodC.y + cathH);
      anGrad.addColorStop(0, '#cbd5e1');
      anGrad.addColorStop(0.5, '#64748b');
      anGrad.addColorStop(1, '#334155');
      ctx.fillStyle = anGrad;
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.roundRect(anodC.x - 5, anodC.y - cathH * 0.92, 10, cathH * 1.84, 4);
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      // Incident photon light rays hitting curved cathode from glowing tunable lamp
      const rayCount = Math.ceil(state.intensity / 25);
      for (let i = 0; i < rayCount; i++) {
        const offset = (i - (rayCount - 1) * 0.5) * 0.34;
        lab.drawLightRay(-0.08 + offset * 0.65, 2.52, -2.36, offset, { color: rayCol });
      }
      // Glowing tunable monochromator lamp housing + glowing aperture bloom
      lab.drawLaserHousing(0.08, 2.66, Math.atan2(-2.52, -2.32), state.intensity > 0 ? rayCol : PALETTE.slate);
      const lAp = lab.toScreen(-0.02, 2.54);
      ctx.save();
      const lampGlow = ctx.createRadialGradient(lAp.x, lAp.y, 1, lAp.x, lAp.y, 20);
      lampGlow.addColorStop(0, '#ffffff');
      lampGlow.addColorStop(0.35, rayCol);
      lampGlow.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = lampGlow;
      ctx.globalAlpha = 0.85 * state.intensity / 100;
      ctx.beginPath();
      ctx.arc(lAp.x, lAp.y, 20, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Flying glowing photoelectrons with subtle velocity trails inside vacuum tube
      ctx.save();
      for (const el of state.electrons) {
        const p = lab.toScreen(el.x, el.y);
        // Subtle motion trail behind electron
        const tx = p.x - clamp(el.vx * 3.8, -18, 18);
        const ty = p.y;
        ctx.strokeStyle = 'rgba(34, 211, 238, 0.45)';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(tx, ty);
        ctx.lineTo(p.x, p.y);
        ctx.stroke();

        // Outer radial glow
        const eGlow = ctx.createRadialGradient(p.x, p.y, 1, p.x, p.y, 10);
        eGlow.addColorStop(0, 'rgba(186, 230, 253, 0.95)');
        eGlow.addColorStop(0.45, 'rgba(6, 182, 212, 0.55)');
        eGlow.addColorStop(1, 'rgba(6, 182, 212, 0)');
        ctx.fillStyle = eGlow;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 10, 0, Math.PI * 2);
        ctx.fill();

        // Crisp electron core
        ctx.fillStyle = '#e0f2fe';
        ctx.beginPath();
        ctx.arc(p.x, p.y, 3.4, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // External circuit wiring from brass feedthroughs to variable DC supply & ammeter
      const wCath = lab.toScreen(-3.26, 0);
      const wAnod = lab.toScreen(3.26, 0);
      const wMidL = lab.toScreen(-3.65, 0);
      const wMidR = lab.toScreen(3.65, 0);
      const wBotL = lab.toScreen(-3.65, -2.52);
      const wBotR = lab.toScreen(3.65, -2.52);
      ctx.save();
      ctx.strokeStyle = lab.isDark ? '#94a3b8' : '#475569';
      ctx.lineWidth = 2.6;
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(wCath.x, wCath.y);
      ctx.lineTo(wMidL.x, wMidL.y);
      ctx.lineTo(wBotL.x, wBotL.y);
      ctx.lineTo(wBotR.x, wBotR.y);
      ctx.lineTo(wMidR.x, wMidR.y);
      ctx.lineTo(wAnod.x, wAnod.y);
      ctx.stroke();

      // Adjustable DC power supply module on bottom-left wire with live polarity
      const batP = lab.toScreen(-1.35, -2.52);
      ctx.fillStyle = lab.isDark ? '#18181b' : '#f1f5f9';
      ctx.strokeStyle = PALETTE.amber;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.roundRect(batP.x - 42, batP.y - 18, 84, 36, 7);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = PALETTE.amber;
      ctx.font = '700 11px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const signStr = state.voltage > 0.01 ? '+' : '';
      ctx.fillText(`${signStr}${fmt(state.voltage, 1)} V`, batP.x, batP.y);
      // Dynamic + / - polarity indicators on left & right terminals of DC supply
      ctx.font = '700 11px "Outfit", sans-serif';
      const rightPos = state.voltage >= 0;
      ctx.fillStyle = rightPos ? PALETTE.blue : PALETTE.red;
      ctx.fillText(rightPos ? '−' : '+', batP.x - 52, batP.y - 10);
      ctx.fillStyle = rightPos ? PALETTE.red : PALETTE.blue;
      ctx.fillText(rightPos ? '+' : '−', batP.x + 52, batP.y - 10);
      ctx.restore();

      lab.queueLabel(`Katot (${state.metal})`, -2.5, 1.56, { color: mInfo.color });
      lab.queueLabel('Anot', 2.5, 1.56, { color: c.textMuted });

      lab.drawAnalogGauge(1.45, -2.52, 0.70, currentMA, 12.0, 'I', 'mA', currentMA > 0 ? PALETTE.emerald : PALETTE.red, false);

      // Direct drag handles on lamp housing (to sweep lambda) and DC power supply (to sweep voltage) directly on canvas
      lab.registerScrubHandle('lamp_lambda', 0.08, 2.66, (dx, _dy, start) => {
        state.lambda = clamp(Math.round((start + dx * 0.8) / 5) * 5, 180, 680);
        if (state.syncUI) state.syncUI();
      }, { radius: 24, color: rayCol, getValue: () => state.lambda, hint: `${state.lambda} nm` });

      lab.registerScrubHandle('psu_voltage', -1.35, -2.52, (dx, _dy, start) => {
        state.voltage = clamp(Math.round((start + dx * 0.05) * 10) / 10, -4.0, 4.0);
        if (state.syncUI) state.syncUI();
      }, { radius: 22, color: PALETTE.amber, getValue: () => state.voltage, hint: `${fmt(state.voltage, 1)} V` });
    },
    measure(state) {
      const { metal, ePhoton, ekMax, currentMA } = photoelectricReading(state);
      const lambda0 = CONST.hc_eVnm / metal.W0;
      const frequency = CONST.c / (state.lambda * 1e-9) * 1e-14;
      const stopping = ekMax > 0 ? fmt(-ekMax, 2) : '—';

      return {
        metrics: [
          { label: 'Foton Enerjisi E_f', value: fmt(ePhoton, 2), unit: 'eV' },
          { label: 'E_k,max', value: fmt(ekMax, 2), unit: 'eV' },
          { label: 'Kesme Gerilimi', value: stopping, unit: ekMax > 0 ? 'V' : '' },
          { label: 'Eşik Dalga Boyu λ₀', value: fmt(lambda0, 0), unit: 'nm' },
          { label: 'Fotoakım I', value: fmt(currentMA, 2), unit: 'mA' }
        ],
        headers: ['Metal', 'λ (nm)', 'E_foton (eV)', 'W₀ (eV)', 'E_k,max (eV)', 'V_kesme (V)', 'V_anot−katot (V)', 'I (mA)'],
        row: [metal.name, fmt(state.lambda, 0), fmt(ePhoton, 2), fmt(metal.W0, 2), fmt(ekMax, 2), stopping, fmt(state.voltage, 1), fmt(currentMA, 2)],
        plot: {
          title: 'Maksimum Kinetik Enerji',
          xLabel: 'Frekans (10¹⁴ Hz)',
          yLabel: 'E_k (eV)',
          xMin: 4,
          xMax: 17,
          yMin: 0,
          yMax: 5.5,
          color: PALETTE.cyan,
          curveFn: (f14) => Math.max(0, CONST.hc_eVnm * f14 * 1e5 / CONST.c - metal.W0),
          point: { x: frequency, y: ekMax }
        }
      };
    }
  },

  // =========================================================================
  // FİZ.12.4.3 — Fotoelektrik Etkinin Teknoloji Uygulamaları
  // =========================================================================
  {
    code: 'FİZ.12.4.3',
    grade: 12,
    theme: 'Madde ve Doğası',
    mode: '2d',
    title: 'Fotoelektrik Uygulamaları',
    skill: 'Bilimsel Sorgulama',
    outcome: 'Fotosel kapı, fotovoltaik güneş paneli ve akıllı sokak aydınlatması düzeneklerini inceleyerek fotoelektrik etkinin günlük teknoloji uygulamalarındaki çalışma ilkelerini değerlendirir.',
    context: 'Otomatik açılan alışveriş merkezi kapıları, çatılardaki güneş panelleri ve hava karardığında kendiliğinden yanan sokak lambaları ışık enerjisinin elektrik sinyaline dönüştürülmesine dayanır.',
    steps: [
      'Uygulama seçicisinden "Fotosel Kapı" modunu açın; sahnedeki kişi/engel tutamacını ışın yoluna sürükleyerek fotosel akımının kesilmesini ve kapı kanatlarının açılmasını gözlemleyin.',
      '"Güneş Paneli" moduna geçin; ışık şiddetini ve ışık rengini (dalga boyunu) değiştirerek wattmetre göstergesinde üretilen elektrik gücünün nasıl değiştiğini kaydedin.',
      '"Sokak Lambası" modunda ortam aydınlığını %100’den %15’e düşürerek fotosel rölenin lambayı hangi eşik aydınlıkta devreye aldığını belirleyin ve enerji tasarrufunu açıklayın.'
    ],
    misconception: 'Güneş pillerinin çalışması için güneşin yalnızca ısıtmasının yeterli olduğu veya sokak lambalarının her ışık renginde aynı elektrik sinyalini ürettiği sanılır; oysa cihazlar yalnızca eşik enerjiyi aşan fotonlara yanıt verir.',
    boundary: 'Silisyum için yaklaşık 1100 nm kesim dalga boyu ve şematik tayf yanıtı kullanılır. Röleler algılayıcı akımını karşılaştırır. Kapı ve lamba harici kaynaktan, panel sabit gerilimli yük modelinden beslenir.',
    legend: [
      { color: PALETTE.amber, label: 'Gelen Işık' },
      { color: PALETTE.emerald, label: 'Fotosel Akımı ve Güç' },
      { color: PALETTE.cyan, label: 'Algılayıcı ve Röle' }
    ],
    controls: [
      {
        id: 'uygulama',
        type: 'select',
        label: 'Uygulama',
        default: 'kapi',
        options: [
          { value: 'kapi', label: 'Fotosel Kapı' },
          { value: 'gunes', label: 'Güneş Paneli' },
          { value: 'lamba', label: 'Sokak Lambası' }
        ]
      },
      { id: 'isikSiddeti', label: 'Işık Şiddeti', min: 0, max: 100, step: 5, default: 80, unit: '%' },
      { id: 'lambdaNm', label: 'Dalga Boyu', min: 280, max: 1200, step: 10, default: 540, unit: 'nm' },
      { id: 'engelKonum', label: 'Engel Konumu', min: -2.6, max: 2.6, step: 0.1, default: 1.8, unit: 'm', visibleWhen: (st) => st.uygulama === 'kapi' }
    ],
    presets: [
      { label: 'Kapı: Işın Açık', values: { uygulama: 'kapi', isikSiddeti: 85, lambdaNm: 650, engelKonum: 1.8 } },
      { label: 'Kapı: Işın Kesildi', values: { uygulama: 'kapi', isikSiddeti: 85, lambdaNm: 650, engelKonum: 0.0 } },
      { label: 'Güneş Paneli', values: { uygulama: 'gunes', isikSiddeti: 95, lambdaNm: 520, engelKonum: 1.8 } },
      { label: 'Sokak Lambası (Gece)', values: { uygulama: 'lamba', isikSiddeti: 20, lambdaNm: 560, engelKonum: 1.8 } }
    ],
    probe: {
      question: 'Otomatik fotoselli bir sokak aydınlatması gündüz kapalı kalıp hava karardığında kendiliğinden yanmaktadır. Bu sistemde ışık şiddeti eşik değerin altına düştüğünde ne olur?',
      options: [
        'Sensör akımı artar ve lamba devresini keser.',
        'Sensör üzerindeki fotoelektrik akım eşik altına iner ve röle lamba devresini kapatarak lambayı yakar.',
        'Sokak lambası doğrudan güneş ışığından elektrik üretmeye başlar.',
        'Işık hızı azaldığı için lamba ısınarak yanar.'
      ],
      correct: 1,
      explanation: 'Ortam aydınlığı düştüğünde fotoselde oluşan akım azalır; kontrol rölesi bu düşüşü algılayarak sokak lambasının güç devresini otomatik olarak açar.'
    },
    _computeApp(state) {
      const rayColor = state.lambdaNm < 380 ? '#a855f7' : (state.lambdaNm > 750 ? '#ef4444' : wavelengthToColor(state.lambdaNm));
      const ePhoton = CONST.hc_eVnm / state.lambdaNm;
      const wavelength = state.lambdaNm;
      const spectralEff = wavelength < 1100 ? clamp((wavelength - 240) / 300, 0, 1)
        * clamp((1100 - wavelength) / 190, 0, 1) : 0;

      if (state.uygulama === 'kapi') {
        const blocked = Math.abs(state.engelKonum) < 0.72;
        const currentMA = blocked ? 0 : state.isikSiddeti / 100 * 18 * spectralEff;
        const doorShouldOpen = currentMA < 2.7;
        return {
          mode: 'kapi',
          rayColor,
          ePhoton,
          blocked,
          doorShouldOpen,
          currentMA,
          powerMW: doorShouldOpen ? 45 : 4,
          status: doorShouldOpen ? 'Algılayıcı zayıf · Açma komutu' : 'Işın algılandı · Kapama komutu'
        };
      }
      if (state.uygulama === 'gunes') {
        const currentMA = (state.isikSiddeti / 100) * 42.0 * spectralEff;
        const powerMW = currentMA * 5.2;
        return {
          mode: 'gunes',
          rayColor,
          ePhoton,
          blocked: false,
          doorShouldOpen: false,
          currentMA,
          powerMW,
          status: powerMW > 40 ? 'Verimli Enerji Üretimi' : powerMW > 2 ? 'Düşük Güç Üretimi' : 'Üretim Yok'
        };
      }
      // lamba
      const sensorMA = (state.isikSiddeti / 100) * 15.0 * spectralEff;
      const lampOn = sensorMA < 5.25;
      return {
        mode: 'lamba',
        rayColor,
        ePhoton,
        blocked: false,
        doorShouldOpen: false,
        currentMA: sensorMA,
        powerMW: lampOn ? 120 : 0,
        lampOn,
        status: lampOn ? 'Gece – Lamba Açık' : 'Gündüz – Lamba Kapalı'
      };
    },
    init(state) {
      state.doorOpen = Number(this._computeApp(state).doorShouldOpen);
      state.animPhase = 0;
    },
    onControlChange(state, _reason, playing) {
      if (!playing) state.doorOpen = Number(this._computeApp(state).doorShouldOpen);
    },
    update(state, dt) {
      const info = this._computeApp(state);
      const targetDoor = info.doorShouldOpen ? 1.0 : 0.0;
      if (!Number.isFinite(state.doorOpen)) state.doorOpen = targetDoor;
      state.doorOpen += (targetDoor - state.doorOpen) * Math.min(1, dt * 6);
      state.animPhase = (state.animPhase + dt * 2.8) % (Math.PI * 200);
    },
    render2D(lab, state) {
      lab.setView(0, -0.1, 12.6);
      const ctx = lab.ctx;
      const c = lab.colors;
      const info = this._computeApp(state);

      // Grounded laboratory application bench
      lab.drawLabBench(-2.65, -5.8, 5.8, { thickness: 0.34, ticks: false, material: 'steel' });

      if (info.mode === 'kapi') {
        // Automatic Photocell Sliding Glass Door Assembly
        const benchY = -2.65;
        const beamY = -1.15;
        lab.drawCircuitPanel(-4.21, 2.53, 4.21, benchY);
        // Fixed side pockets and rails house both moving glass leaves.
        for (const x of [-3.04, 3.04]) {
          lab.drawBlock(x, -0.20, 1.44, 4.49, { color: '#a2bdc3' });
        }
        for (const x of [-3.89, 3.89]) {
          lab.drawBlock(x, -0.19, 0.18, 4.85, { color: '#294954' });
        }
        lab.drawBlock(0, 2.24, 7.91, 0.42, { color: '#263e4a' });
        lab.drawBlock(0, benchY + 0.07, 7.91, 0.14, { color: '#456371' });

        ctx.save();
        const ledP = lab.toScreen(0, 2.23);
        ctx.fillStyle = info.doorShouldOpen ? '#58dbaa' : '#fa845d';
        ctx.beginPath();
        ctx.arc(ledP.x, ledP.y, clamp(lab.scale * 0.068, 2.5, 6), 0, Math.PI * 2);
        ctx.fill();

        // Two sliding glass door panels
        const openShift = clamp(state.doorOpen || 0, 0, 1) * 1.45;
        const drawLeaf = (x1, x2) => {
          const p1 = lab.toScreen(x1, 2.05);
          const p2 = lab.toScreen(x2, -2.62);
          ctx.fillStyle = lab.isDark ? 'rgba(56, 189, 248, 0.16)' : 'rgba(14, 165, 233, 0.22)';
          ctx.strokeStyle = '#38bdf8';
          ctx.lineWidth = 2;
          ctx.fillRect(p1.x, p1.y, p2.x - p1.x, p2.y - p1.y);
          ctx.strokeRect(p1.x, p1.y, p2.x - p1.x, p2.y - p1.y);
        };
        drawLeaf(-2.35 - openShift, -0.02 - openShift);
        drawLeaf(0.02 + openShift, 2.35 + openShift);
        ctx.restore();

        // Optical emitter on left post (-3.4) & photocell receiver on right post (+3.4)
        lab.drawBlock(-3.41, (beamY + benchY) / 2, 0.13, beamY - benchY, { color: '#38535e' });
        lab.drawBlock(3.55, (beamY + benchY) / 2, 0.13, beamY - benchY, { color: '#38535e' });
        lab.drawLaserHousing(-3.50, beamY, 0, info.rayColor, clamp(lab.scale * 0.024, 0.45, 1));

        const recP = lab.toScreen(3.55, beamY);
        ctx.save();
        ctx.fillStyle = '#1e293b';
        ctx.strokeStyle = !info.doorShouldOpen ? PALETTE.emerald : PALETTE.red;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.roundRect(recP.x - 10, recP.y - 16, 20, 32, 4);
        ctx.fill();
        ctx.stroke();
        ctx.restore();

        // Laser beam stops at pedestrian barrier if blocked!
        const endX = info.blocked ? state.engelKonum - 0.38 : 3.42;
        if (state.isikSiddeti > 0 && endX > -3.4) {
          lab.drawLightRay(-3.45, beamY, endX, beamY, { color: info.rayColor });
          const span = endX - (-3.45);
          ctx.save();
          ctx.fillStyle = info.rayColor;
          for (let k = 0; k < 5; k++) {
            const u = (((state.animPhase || 0) * 0.22 + k / 5) % 1 + 1) % 1;
            const pp = lab.toScreen(-3.45 + span * u, beamY);
            ctx.globalAlpha = 0.85;
            ctx.beginPath();
            ctx.arc(pp.x, pp.y, 3.6, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        }

        // Draggable pedestrian/barrier block
        const bx = state.engelKonum;
        const barrierTop = beamY + (0.72 - Math.abs(bx)) * 0.42;
        const by = (barrierTop + benchY) * 0.5;
        lab.drawBlock(bx, by, 0.76, barrierTop - benchY, {
          color: info.blocked ? PALETTE.amber : PALETTE.slate,
          label: 'Engel'
        });
        lab.registerHandle('pedestrian_drag', bx, by, (wx) => {
          state.engelKonum = clamp(Math.round(wx * 10) / 10, -2.6, 2.6);
          if (state.syncUI) state.syncUI();
        }, { radius: 22, color: PALETTE.amber, hint: 'Sürükle (Işını Kes)' });

        lab.drawAnalogGauge(4.83, 0.9, 0.72, info.currentMA, 20, 'Fotosel', 'mA', PALETTE.emerald, false);
        lab.queueLabel(info.doorShouldOpen ? 'Açma komutu' : 'Kapama komutu', 0, 2.90, { color: info.doorShouldOpen ? PALETTE.emerald : PALETTE.cyan });
      } else if (info.mode === 'gunes') {
        // Photovoltaic Solar Panel Array + Overhead Tunable Light Source
        const sunX = -2.8;
        const sunY = 1.6 + (state.isikSiddeti / 100) * 1.1;
        const sunP = lab.toScreen(sunX, sunY);
        const sunR = 18 + (state.isikSiddeti / 100) * 14;

        ctx.save();
        const sGlow = ctx.createRadialGradient(sunP.x, sunP.y, 4, sunP.x, sunP.y, sunR * 2.4);
        sGlow.addColorStop(0, '#ffffff');
        sGlow.addColorStop(0.35, info.rayColor);
        sGlow.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = sGlow;
        ctx.globalAlpha = 0.25 + (state.isikSiddeti / 100) * 0.75;
        ctx.beginPath();
        ctx.arc(sunP.x, sunP.y, sunR * 2.4, 0, Math.PI * 2);
        ctx.fill();

        ctx.globalAlpha = 1;
        ctx.fillStyle = info.rayColor;
        ctx.beginPath();
        ctx.arc(sunP.x, sunP.y, sunR * 0.72, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // Direct vertical drag handle on light source to adjust intensity
        lab.registerHandle('sun_intensity', sunX, sunY, (_wx, wy) => {
          const pct = clamp(Math.round(((wy - 1.6) / 1.1) * 20) * 5, 0, 100);
          state.isikSiddeti = pct;
          if (state.syncUI) state.syncUI();
        }, { radius: 22, color: PALETTE.amber, hint: 'Işık Şiddeti' });

        // Tilted Silicon PV Panel on anodized stand
        const pvX = 0.0;
        const pvY = -1.2;
        const pvP = lab.toScreen(pvX, pvY);
        ctx.save();
        // Stand post
        const pBase = lab.toScreen(pvX, -2.65);
        ctx.strokeStyle = '#94a3b8';
        ctx.lineWidth = 7;
        ctx.beginPath();
        ctx.moveTo(pvP.x, pvP.y);
        ctx.lineTo(pBase.x, pBase.y);
        ctx.stroke();

        ctx.translate(pvP.x, pvP.y);
        ctx.rotate(-0.38);
        const pvGrad = ctx.createLinearGradient(-95, -16, 95, 16);
        pvGrad.addColorStop(0, '#1e3a8a');
        pvGrad.addColorStop(0.5, '#1d4ed8');
        pvGrad.addColorStop(1, '#0f172a');
        ctx.fillStyle = pvGrad;
        ctx.strokeStyle = '#94a3b8';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.roundRect(-95, -14, 190, 28, 4);
        ctx.fill();
        ctx.stroke();

        // Silicon wafer cell grid
        ctx.strokeStyle = 'rgba(147, 197, 253, 0.55)';
        ctx.lineWidth = 1;
        for (let gx = -70; gx <= 70; gx += 28) {
          ctx.beginPath();
          ctx.moveTo(gx, -12); ctx.lineTo(gx, 12);
          ctx.stroke();
        }
        ctx.restore();

        // Photon rays striking PV array
        if (state.isikSiddeti > 5) {
          const nRays = Math.max(2, Math.round(state.isikSiddeti / 22));
          for (let i = 0; i < nRays; i++) {
            const ox = (i - (nRays - 1) * 0.5) * 0.55;
            lab.drawLightRay(sunX + ox * 0.4, sunY - 0.3, pvX + ox, pvY + 0.25 + ox * 0.35, { color: info.rayColor });
          }
        }

        // Circuit wire to Wattmeter & Load Bulb
        const bright = clamp(info.powerMW / 180, 0, 1.1);
        lab.drawCord(pvX + 1.1, pvY - 0.85, 3.6, -2.05, PALETTE.amber);
        lab.drawAnalogGauge(4.2, 0.9, 0.84, info.powerMW, 220, 'Güç', 'mW', PALETTE.emerald, false);
        lab.drawIncandescentBulb(3.6, -1.65, 0.48, bright, { label: 'Yük Lambası' });
        lab.queueLabel(info.status, 0.2, 2.65, { color: PALETTE.emerald });
      } else {
        // Smart Streetlamp Mode (LDR / Photocell Relay)
        const sunX = -3.6;
        const sunY = 0.6 + (state.isikSiddeti / 100) * 2.1;
        const sunP = lab.toScreen(sunX, sunY);
        const skyAlpha = clamp(state.isikSiddeti / 100, 0.05, 1.0);

        ctx.save();
        // Ambient twilight/daylight sky backdrop box
        const skyTL = lab.toScreen(-5.4, 2.85);
        const skyBR = lab.toScreen(5.4, -2.65);
        ctx.fillStyle = lab.isDark
          ? `rgba(14, 165, 233, ${skyAlpha * 0.20})`
          : `rgba(56, 189, 248, ${skyAlpha * 0.28})`;
        ctx.fillRect(skyTL.x, skyTL.y, skyBR.x - skyTL.x, skyBR.y - skyTL.y);

        // Sun / Moon indicator orb
        const orbGrad = ctx.createRadialGradient(sunP.x, sunP.y, 2, sunP.x, sunP.y, 26);
        orbGrad.addColorStop(0, '#ffffff');
        orbGrad.addColorStop(0.45, info.lampOn ? '#94a3b8' : '#fbbf24');
        orbGrad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = orbGrad;
        ctx.beginPath();
        ctx.arc(sunP.x, sunP.y, 26, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        lab.registerHandle('daylight_drag', sunX, sunY, (_wx, wy) => {
          const pct = clamp(Math.round(((wy - 0.6) / 2.1) * 20) * 5, 0, 100);
          state.isikSiddeti = pct;
          if (state.syncUI) state.syncUI();
        }, { radius: 22, color: PALETTE.amber, hint: 'Ortam Aydınlığı' });

        // Streetlamp steel pole & overhanging LED luminaire
        const poleBase = lab.toScreen(1.4, -2.65);
        const poleTop = lab.toScreen(1.4, 2.15);
        const armTip = lab.toScreen(0.15, 2.15);
        ctx.save();
        ctx.strokeStyle = '#64748b';
        ctx.lineWidth = 8;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(poleBase.x, poleBase.y);
        ctx.lineTo(poleTop.x, poleTop.y);
        ctx.lineTo(armTip.x, armTip.y);
        ctx.stroke();

        // Photocell sensor dome on top of lamp housing
        ctx.fillStyle = info.lampOn ? PALETTE.cyan : PALETTE.amber;
        ctx.beginPath();
        ctx.arc(armTip.x + 12, armTip.y - 8, 6, Math.PI, 0);
        ctx.fill();

        // Glowing warm LED streetlamp cone when ambient light < 35%
        if (info.lampOn) {
          const coneP = lab.toScreen(0.15, 2.02);
          const gFloorL = lab.toScreen(-1.3, -2.65);
          const gFloorR = lab.toScreen(1.6, -2.65);
          const lightCone = ctx.createLinearGradient(coneP.x, coneP.y, coneP.x, gFloorL.y);
          lightCone.addColorStop(0, 'rgba(253, 224, 71, 0.72)');
          lightCone.addColorStop(1, 'rgba(253, 224, 71, 0.05)');
          ctx.fillStyle = lightCone;
          ctx.beginPath();
          ctx.moveTo(coneP.x - 10, coneP.y);
          ctx.lineTo(coneP.x + 10, coneP.y);
          ctx.lineTo(gFloorR.x, gFloorR.y);
          ctx.lineTo(gFloorL.x, gFloorL.y);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();

        lab.drawIncandescentBulb(0.15, 1.98, 0.42, info.lampOn ? 1.0 : 0.05, { label: '' });
        lab.drawAnalogGauge(4.2, 0.65, 0.78, info.currentMA, 16, 'Fotosel', 'mA', PALETTE.cyan, false);
        lab.queueLabel(info.status, 0, 2.68, { color: info.lampOn ? PALETTE.amber : PALETTE.emerald });
      }
    },
    measure(state) {
      const info = this._computeApp(state);
      const peakPower = 220;

      return {
        metrics: [
          { label: 'Sistem Durumu', value: info.status, unit: '' },
          { label: 'Fotosel Akımı', value: fmt(info.currentMA, 2), unit: 'mA' },
          { label: info.mode === 'gunes' ? 'Üretilen Güç' : 'Tüketilen Güç', value: fmt(info.powerMW, 1), unit: 'mW' },
          { label: 'Foton Enerjisi', value: fmt(info.ePhoton, 2), unit: 'eV' }
        ],
        headers: ['Uygulama', 'Işık Şiddeti (%)', 'Dalga Boyu (nm)', 'Fotosel Akımı (mA)', 'Güç (mW)'],
        row: [
          state.uygulama === 'kapi' ? 'Fotosel Kapı' : (state.uygulama === 'gunes' ? 'Güneş Paneli' : 'Akıllı Lamba'),
          fmt(state.isikSiddeti, 0),
          fmt(state.lambdaNm, 0),
          fmt(info.currentMA, 2),
          fmt(info.powerMW, 1)
        ],
        plot: {
          title: ({ kapi: 'Kapı Algılayıcısı · Fotosel Akımı', gunes: 'Güneş Paneli · Üretilen Güç', lamba: 'Sokak Lambası · Fotosel Akımı' })[info.mode],
          xLabel: 'Işık Şiddeti (%)',
          yLabel: info.mode === 'gunes' ? 'Güç (mW)' : 'Akım (mA)',
          xMin: 0,
          xMax: 100,
          yMin: 0,
          yMax: info.mode === 'gunes' ? peakPower : 22,
          color: info.mode === 'gunes' ? PALETTE.emerald : PALETTE.cyan,
          curveFn: (pct) => {
            const tmp = { ...state, isikSiddeti: pct };
            const res = this._computeApp(tmp);
            return info.mode === 'gunes' ? res.powerMW : res.currentMA;
          },
          point: {
            x: state.isikSiddeti,
            y: info.mode === 'gunes' ? info.powerMW : info.currentMA
          }
        }
      };
    }
  },

  // =========================================================================
  // FİZ.12.4.7 — Modern Atom Teorisi: 3B Kuantum Elektron Olasılık Bulutu (3D)
  // =========================================================================
  {
    code: 'FİZ.12.4.7',
    grade: 12,
    theme: 'Madde ve Doğası',
    mode: '3d',
    title: 'Kuantum Elektron Bulutu',
    skill: 'Modelleme',
    outcome: 'Modern atom teorisinde elektronun kesin yörüngeler yerine Schrödinger dalga fonksiyonunun karesi |ψ|² ile tanımlanan 3B orbital olasılık bulutlarında bulunduğunu görselleştirir.',
    context: 'Heisenberg belirsizlik ilkesi gereği elektronun konumu ve momentumu aynı anda kesin ölçülemez; 1s, 2p ve 3d orbitalleri elektronun bulunma olasılığının yoğunlaştığı 3B bölgelerdir.',
    steps: [
      'a) Gözlemleme: 1s orbitalini seçin ve elektron olasılık bulutunun çekirdek etrafında küresel simetrik dağıldığını 3B döndürerek gözlemleyin.',
      'b) İlişkilendirme: 2p_z orbitaline geçerek iki kutuplu (dambıl) yapıyı ve çekirdek düzleminde elektron bulunma olasılığının sıfır olduğu düğüm yüzeyini kuantum sayılarıyla ilişkilendirin.',
      'c) Çıkarım Yapma: 3d_z² ve 3d_xy orbitallerini karşılaştırarak baş kuantum sayısı n ve açısal momentum kuantum sayısı l arttıkça orbital geometrisinin nasıl değiştiğine dair çıkarımda bulunun.'
    ],
    misconception: 'Elektron bulutundaki her noktanın ayrı bir elektron olduğu sanılır; oysa tüm bulut TEK bir elektronun farklı anlarda bulunma olasılık dağılımını (|ψ|²) temsil eder.',
    boundary: 'Hidrojen orbitalleri kullanılır. 2B kesitte parlaklık olasılık yoğunluğunu, iki renk dalga fonksiyonunun faz işaretini temsil eder. 3B bulut olasılık yoğunluğundan örneklenir. Büyütme orbital seçimine bağlıdır.',
    legend: [
      { color: PALETTE.red, label: 'Atom Çekirdeği' },
      { color: PALETTE.cyan, label: 'Pozitif Faz' },
      { color: PALETTE.violet, label: 'Negatif Faz' }
    ],
    controls: [
      {
        id: 'orbital',
        type: 'select',
        label: 'Kuantum Orbitali',
        default: '2pz',
        options: [
          { value: '1s', label: '1s (Küresel)' },
          { value: '2pz', label: '2p_z (Çift Lob)' },
          { value: '3dz2', label: '3d_z² (Halka ve Lob)' },
          { value: '3dxy', label: '3d_xy (Yonca)' }
        ]
      },
      { id: 'spinSpeed', label: 'Görünüm Dönüş Hızı', min: 0.0, max: 1.5, step: 0.1, default: 0.4, unit: 'rad/s' }
    ],
    presets: [
      { label: '1s Temel Hal', values: { orbital: '1s', spinSpeed: 0.3 } },
      { label: '2p_z Orbitali', values: { orbital: '2pz', spinSpeed: 0.4 } },
      { label: '3d_z² Orbitali', values: { orbital: '3dz2', spinSpeed: 0.5 } },
      { label: '3d_xy Yonca', values: { orbital: '3dxy', spinSpeed: 0.5 } }
    ],
    probe: {
      question: 'Modern kuantum atom modelinde |ψ(r,θ,φ)|² ifadesi fiziksel olarak neyi temsil eder?',
      options: [
        'Elektronun yörünge hızını',
        'Elektronun belirli bir hacim elemanında bulunma olasılık yoğunluğunu',
        'Çekirdeğin elektrik yük yoğunluğunu',
        'Fotonun dalga boyunu'
      ],
      correct: 1,
      explanation: 'Born yorumuna göre dalga fonksiyonunun genliğinin karesi |ψ|², elektronun o noktada bulunma olasılık yoğunluğunu verir.'
    },
    init(state) {
      state.rotY = 0;
    },
    update(state, dt) {
      state.rotY += state.spinSpeed * dt;
    },
    render2D(lab, state) {
      const compact = lab.width < 650 && lab.height >= lab.width * 0.65;
      lab.setView(0, compact ? -0.45 : 0, compact ? 9.1 : 12.6, '', compact ? 11.7 : 7.1);
      const { ctx } = lab;
      const key = state.orbital in ORBITALS ? state.orbital : '1s';
      const meta = ORBITALS[key];
      const x = compact ? 0 : -2.9;
      const y = compact ? 1.93 : 0;
      const radiusWorld = compact ? 2.55 : 2.62;
      const center = lab.toScreen(x, y);
      const plotRadius = radiusWorld * lab.scale;
      // With the physical z axis vertical in 3B, the equatorial section uses Three.js x–z.
      // Its positive scene yaw becomes a positive canvas rotation after the vertical axis flip.
      const rotPhase = Number(state.rotY || 0);
      const angle = key === '3dxy' ? rotPhase : 0;
      const points = orbitalSection(key, meta);

      ctx.save();
      const frame = ctx.createRadialGradient(center.x, center.y, 0, center.x, center.y, plotRadius);
      frame.addColorStop(0, '#142840');
      frame.addColorStop(1, '#07121d');
      ctx.fillStyle = frame;
      ctx.strokeStyle = '#627e97';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(center.x, center.y, plotRadius, 0, 2 * Math.PI);
      ctx.fill();
      ctx.stroke();

      ctx.save();
      ctx.translate(center.x, center.y);
      ctx.rotate(angle);
      const pixel = 2 * plotRadius / 69;
      for (const cell of points) {
        const shimmer = 0.88 + 0.12 * Math.sin(rotPhase * 3.0 + cell.x * 5.0 + cell.y * 5.0);
        ctx.globalAlpha = cell.intensity * 0.76 * shimmer;
        ctx.fillStyle = cell.phase > 0 ? '#67e8f9' : '#bd95fa';
        ctx.fillRect(cell.x * plotRadius - pixel * 0.5, -cell.y * plotRadius - pixel * 0.5, pixel + 0.16, pixel + 0.16);
      }
      // Azimuthal viewing-plane sweep indicator so 2D clearly reflects spinSpeed & Play
      ctx.globalAlpha = 0.55;
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(0, 0, plotRadius * 0.94, rotPhase, rotPhase + 0.65);
      ctx.stroke();
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.arc(Math.cos(rotPhase + 0.65) * plotRadius * 0.94, Math.sin(rotPhase + 0.65) * plotRadius * 0.94, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 1.2;
      ctx.setLineDash([4, 4]);
      const directions = key === '2pz' ? [0] : key === '3dz2' ? [Math.atan(Math.SQRT1_2), -Math.atan(Math.SQRT1_2)] :
        key === '3dxy' ? [0, Math.PI / 2] : [];
      for (const direction of directions) {
        ctx.beginPath();
        ctx.moveTo(-plotRadius * Math.cos(direction), -plotRadius * Math.sin(direction));
        ctx.lineTo(plotRadius * Math.cos(direction), plotRadius * Math.sin(direction));
        ctx.stroke();
      }
      ctx.restore();

      const peakRadius = meta.n ** 2;
      ctx.strokeStyle = 'rgba(222,233,247,.45)';
      ctx.lineWidth = 1;
      ctx.setLineDash([2, 5]);
      ctx.beginPath();
      ctx.arc(center.x, center.y, plotRadius * peakRadius / meta.radius, 0, 2 * Math.PI);
      ctx.stroke();
      ctx.setLineDash([]);
      lab.drawMechanicsBody(x, y, 0, { color: PALETTE.orange, minPx: 5.5 });
      ctx.restore();
      lab.queueLabel(`${meta.label} · ${key === '3dxy' ? 'xy · ' : 'xz · '}|ψ|²`, x, y + radiusWorld + 0.34, { color: PALETTE.cyan });

      const a = compact ? lab.toScreen(-3.72, -1.35) : lab.toScreen(0.6, 2.62);
      const b = compact ? lab.toScreen(3.72, -5.18) : lab.toScreen(5.6, -2.62);
      const maxR = Math.max(12, meta.radius + 3);
      const peak = orbitalProfile(meta.n, peakRadius);
      const panelWidth = b.x - a.x;
      const panelHeight = b.y - a.y;
      const axisLeft = a.x + Math.min(22, panelWidth * 0.15);
      const axisRight = b.x - Math.min(17, panelWidth * 0.12);
      const axisTop = a.y + Math.min(30, panelHeight * 0.28);
      const axisBottom = b.y - Math.min(32, panelHeight * 0.23);
      const plotW = axisRight - axisLeft;
      const plotH = axisBottom - axisTop;
      const curveX = radius => axisLeft + plotW * radius / maxR;
      const curveY = radius => axisBottom - plotH * orbitalProfile(meta.n, radius) / (peak * 1.12);
      ctx.save();
      ctx.fillStyle = '#102034';
      ctx.strokeStyle = '#617f98';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.roundRect(a.x, a.y, b.x - a.x, b.y - a.y, 9);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = '#506980';
      ctx.beginPath();
      ctx.moveTo(axisLeft, axisTop);
      ctx.lineTo(axisLeft, axisBottom);
      ctx.lineTo(axisRight, axisBottom);
      ctx.stroke();
      ctx.strokeStyle = '#84e5ed';
      ctx.lineWidth = 2.3;
      ctx.beginPath();
      for (let i = 0; i <= 92; i++) {
        const r = maxR * i / 92;
        if (i === 0) ctx.moveTo(curveX(r), curveY(r));
        else ctx.lineTo(curveX(r), curveY(r));
      }
      ctx.stroke();
      ctx.fillStyle = '#ffd18a';
      ctx.beginPath();
      ctx.arc(curveX(peakRadius), curveY(peakRadius), 4.2, 0, 2 * Math.PI);
      ctx.fill();
      ctx.fillStyle = '#dbe8f5';
      ctx.font = '600 10px "Inter", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Radyal olasılık yoğunluğu', (a.x + b.x) / 2, a.y + Math.min(17, panelHeight * 0.23), Math.max(1, panelWidth - 8));
      ctx.textAlign = 'left';
      ctx.fillText(`Tepe: ${peakRadius} a₀`, axisLeft, b.y - 4, Math.max(1, plotW * 0.62));
      ctx.textAlign = 'right';
      ctx.fillText(`${maxR} a₀`, axisRight, b.y - 4, Math.max(1, plotW * 0.35));
      ctx.restore();
    },
    setup3D(vp, state) {
      const THREE = vp.THREE;
      if (!THREE) return {};
      vp.setCamera([3.3, 2.85, 6.8], [0, 2.3, 0]);
      vp.stageGroup.visible = false;

      const backdrop = new THREE.Mesh(
        vp.track(new THREE.SphereGeometry(20,28,18)),
        vp.track(new THREE.MeshBasicMaterial({color:0x081a2c,side:THREE.BackSide,toneMapped:false,fog:false}))
      );
      backdrop.position.y = 2.3;
      vp.simRoot.add(backdrop);
      const cloudGroup = new THREE.Group();
      cloudGroup.position.y = 2.3;
      vp.simRoot.add(cloudGroup);

      // Nucleus at the origin of the rotating orbital coordinates
      const nucMat = vp.track(new THREE.MeshStandardMaterial({
        color: 0xef4444, emissive: 0xef4444, emissiveIntensity: 0.45, roughness: 0.25
      }));
      const nucleus = new THREE.Mesh(vp.track(new THREE.SphereGeometry(0.10, 24, 18)), nucMat);
      cloudGroup.add(nucleus);

      // Faint 3D coordinate axes through nucleus
      const addAxis = (p1, p2, col) => {
        const g = vp.track(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(...p1), new THREE.Vector3(...p2)]));
        cloudGroup.add(new THREE.Line(g, vp.track(new THREE.LineBasicMaterial({ color: col, transparent: true, opacity: 0.56, toneMapped:false }))));
      };
      addAxis([-2.6, 0, 0], [2.6, 0, 0], 0xef4444);
      addAxis([0, -2.6, 0], [0, 2.6, 0], 0x9cb8ca);
      addAxis([0, 0, -2.6], [0, 0, 2.6], 0x3b82f6);

      for (const [symbol, position, color] of [
        ['x', [2.68, 0, 0], '#fda4af'],
        ['y', [0, 0, 2.68], '#93c5fd'],
        ['z', [0, 2.68, 0], '#e2e8f0']
      ]) {
        const axisLabel = vp.addSceneLabel(symbol, position, color);
        axisLabel.scale.set(0.31, 0.31, 1);
        cloudGroup.add(axisLabel);
      }

      const { positions, colors } = sampleOrbitalCloud(state.orbital, 4200);
      const ptsGeo = vp.track(new THREE.BufferGeometry());
      ptsGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      ptsGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

      const dot = document.createElement('canvas');
      dot.width = dot.height = 32;
      const draw = dot.getContext('2d');
      const glow = draw.createRadialGradient(16, 16, 2, 16, 16, 16);
      glow.addColorStop(0, '#fff');
      glow.addColorStop(0.55, 'rgba(255,255,255,0.68)');
      glow.addColorStop(1, 'rgba(255,255,255,0)');
      draw.fillStyle = glow;
      draw.fillRect(0, 0, 32, 32);
      const ptsMat = vp.track(new THREE.PointsMaterial({
        map: vp.track(new THREE.CanvasTexture(dot)),
        size: 0.075,
        depthWrite: false,
        vertexColors: true,
        transparent: true,
        opacity: 0.75,
        toneMapped: false,
        sizeAttenuation: true
      }));
      const points = new THREE.Points(ptsGeo, ptsMat);
      cloudGroup.add(points);
      const readout=addInstrumentDisplay(vp,vp.simRoot,[0,4.62,-0.59],2.08,0.55);
      return { cloudGroup, ptsGeo, orbital: state.orbital, readout };
    },
    update3D(vp, ctx3D, state) {
      if (!ctx3D || !ctx3D.cloudGroup) return;
      if (ctx3D.orbital !== state.orbital) {
        const { positions, colors } = sampleOrbitalCloud(state.orbital, 4200);
        ctx3D.ptsGeo.attributes.position.array.set(positions);
        ctx3D.ptsGeo.attributes.color.array.set(colors);
        ctx3D.ptsGeo.attributes.position.needsUpdate = true;
        ctx3D.ptsGeo.attributes.color.needsUpdate = true;
        ctx3D.orbital = state.orbital;
        ctx3D.ptsGeo.computeBoundingSphere();
      }
      ctx3D.cloudGroup.rotation.y = state.rotY;
      const meta=ORBITALS[state.orbital] || ORBITALS['1s'];
      ctx3D.readout?.paint(state.orbital, g=>{
        g.fillStyle='#e7f8ff';
        g.font='650 40px system-ui';
        g.fillText('Elektron olasılık yoğunluğu',24,60);
        g.fillStyle='#a0e2ee';
        g.font='500 34px system-ui';
        g.fillText(`n = ${meta.n}   ℓ = ${meta.l}   ·   ${meta.nodes} düğüm yüzeyi`,24,111);
      });
    },
    measure(state) {
      const meta = ORBITALS[state.orbital] || ORBITALS['1s'];
      const radius = meta.n ** 2;
      const energy = -13.6 / meta.n ** 2;
      const peakVal = orbitalProfile(meta.n, radius);
      return {
        metrics: [
          { label: 'Kuantum (n, l, m)', value: `(${meta.n}, ${meta.l}, ${meta.m})`, unit: '' },
          { label: 'Enerji Düzeyi E_n', value: fmt(energy, 2), unit: 'eV' },
          { label: 'En Olası Yarıçap', value: fmt(radius, 1), unit: 'a₀' },
          { label: 'Düğüm Yüzeyi', value: String(meta.nodes), unit: 'adet' }
        ],
        headers: ['Orbital', 'n', 'l', 'E_n (eV)', 'r_max (a₀)', 'Düğüm'],
        row: [state.orbital, String(meta.n), String(meta.l), fmt(energy, 2), fmt(radius, 1), String(meta.nodes)],
        plot: {
          title: 'Radyal Olasılık Dağılımı',
          xLabel: 'r / a₀',
          yLabel: 'Radyal olasılık yoğunluğu (1/a₀)',
          xMin: 0,
          xMax: Math.max(12, meta.radius + 3),
          yMin: 0,
          yMax: Math.max(0.25, Number((peakVal * 1.18).toFixed(2))),
          color: PALETTE.cyan,
          curveFn: (rv) => orbitalProfile(meta.n, Math.max(0, rv)),
          point: { x: radius, y: peakVal }
        }
      };
    }
  }
];
