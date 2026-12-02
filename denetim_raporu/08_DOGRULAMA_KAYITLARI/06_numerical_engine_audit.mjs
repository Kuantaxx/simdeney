/**
 * A6 (Sayısal Yöntem, Zaman Adımı/FPS Bağımsızlığı, Korunum Kayması, Sınır Değerler)
 * + Grafik Tutarlılığı + POE/Probe Soru Bütünlüğü Denetim Betiği — Salt Okunur Mod
 */
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const ROOT = '/Users/hasanbozkurt/Desktop/sim';
const OUT_DIR = path.join(ROOT, 'denetim_raporu', '08_DOGRULAMA_KAYITLARI');
fs.mkdirSync(OUT_DIR, { recursive: true });

const { ALL_SIMS } = await import(pathToFileURL(path.join(ROOT, 'src/sims/index.js')).href);

function parseFirstNumber(str) {
  if (typeof str === 'number') return str;
  const s = String(str ?? '').replace(/\s+/g, ' ').trim();
  // Match scientific or decimal (both comma and dot)
  const m = s.match(/[-+]?\d+(?:[.,]\d+)?(?:e[-+]?\d+)?/i);
  if (!m) return NaN;
  return Number(m[0].replace(',', '.'));
}

function runSimForDuration(sim, overrides, durationSec, fps) {
  const defaults = Object.fromEntries((sim.controls || []).map(c => [c.id, c.default]));
  const activeScreen = sim.screens?.[0]?.id;
  const state = { t: 0, syncUI() {}, ...defaults, ...(activeScreen ? { activeScreen } : {}), ...overrides };
  sim.init?.(state);
  const dt = 1 / fps;
  const steps = Math.round(durationSec * fps);
  for (let k = 0; k < steps; k++) {
    if (state.finished || state.done || state.landed || state.collided || state.stopped || state.exploded || state.tripped) {
      break;
    }
    state.t = (state.t || 0) + dt;
    sim.update?.(state, dt);
  }
  const m = sim.measure?.(state);
  return { state, measurement: m };
}

const results = {
  fpsDivergence: [],
  extremeInputFailures: [],
  longRunIssues: [],
  graphIssues: [],
  probePoeIssues: [],
  missingMetadata: [],
  perSimSummary: []
};

for (let idx = 0; idx < ALL_SIMS.length; idx++) {
  const sim = ALL_SIMS[idx];
  const simId = `SIM_${String(idx + 1).padStart(3, '0')}`;
  const simEntry = {
    simId,
    code: sim.code,
    title: sim.title,
    fpsIndependent: true,
    maxFpsRelDiffPct: 0,
    extremeClean: true,
    longRunClean: true,
    graphClean: true,
    metaClean: true
  };

  // 1. Metadata & Pedagogical fields check (A8)
  const missingFields = [];
  if (!sim.outcome) missingFields.push('outcome');
  if (!sim.context) missingFields.push('context');
  if (!sim.misconception) missingFields.push('misconception');
  if (!sim.boundary) missingFields.push('boundary (idealleştirme varsayımları)');
  if (!Array.isArray(sim.steps) || sim.steps.length === 0) missingFields.push('steps');
  if (!sim.probe) missingFields.push('probe (ölçme sorusu)');
  if (!sim.poe) missingFields.push('poe (ayrı tahmin-gözlem-açıklama alanı)');
  if (missingFields.length) {
    simEntry.metaClean = false;
    results.missingMetadata.push({ simId, code: sim.code, missingFields });
  }

  // 2. Probe / POE validation
  for (const [kind, qObj] of [['probe', sim.probe], ['poe', sim.poe]]) {
    if (!qObj) continue;
    const opts = qObj.options || qObj.choices || [];
    const ans = qObj.answer ?? qObj.correctIndex ?? qObj.correct;
    if (!qObj.question && !qObj.q && !qObj.prompt) {
      results.probePoeIssues.push({ simId, code: sim.code, kind, issue: 'Soru metni eksik' });
    }
    if (!Array.isArray(opts) || opts.length < 2) {
      results.probePoeIssues.push({ simId, code: sim.code, kind, issue: `Seçenek sayısı yetersiz (${opts.length})` });
    } else if (typeof ans === 'number' && (ans < 0 || ans >= opts.length)) {
      results.probePoeIssues.push({ simId, code: sim.code, kind, issue: `Doğru cevap indeksi sınır dışı (${ans}/${opts.length})` });
    }
  }

  // 3. FPS Independence Test: 30 FPS vs 60 FPS vs 144 FPS at T = 1.5s
  try {
    const r30 = runSimForDuration(sim, {}, 1.5, 30);
    const r60 = runSimForDuration(sim, {}, 1.5, 60);
    const r144 = runSimForDuration(sim, {}, 1.5, 144);

    const m30 = r30.measurement?.metrics || [];
    const m144 = r144.measurement?.metrics || [];
    for (let j = 0; j < Math.min(m30.length, m144.length); j++) {
      const label = m144[j].label || `metric_${j}`;
      // Skip pure time readout if stopped at slightly different Discrete frame
      if (/^(süre|zaman|t)$/i.test(label.trim())) continue;
      const v30 = parseFirstNumber(m30[j].value);
      const v144 = parseFirstNumber(m144[j].value);
      if (Number.isFinite(v30) && Number.isFinite(v144)) {
        const denom = Math.max(Math.abs(v144), 1e-6);
        const relDiff = Math.abs(v30 - v144) / denom;
        if (Math.abs(v144) > 1e-3 && relDiff > simEntry.maxFpsRelDiffPct / 100) {
          simEntry.maxFpsRelDiffPct = Number((relDiff * 100).toFixed(3));
        }
        if (Math.abs(v144) > 1e-2 && relDiff > 0.015) {
          simEntry.fpsIndependent = false;
          results.fpsDivergence.push({
            simId,
            code: sim.code,
            metric: label,
            val30fps: m30[j].value,
            val60fps: r60.measurement?.metrics?.[j]?.value,
            val144fps: m144[j].value,
            relDiffPct: Number((relDiff * 100).toFixed(2)),
            stoppedEarly30: Boolean(r30.state.finished || r30.state.landed || r30.state.collided || r30.state.stopped),
            stoppedEarly144: Boolean(r144.state.finished || r144.state.landed || r144.state.collided || r144.state.stopped)
          });
        }
      }
    }
  } catch (err) {
    simEntry.fpsIndependent = false;
    results.fpsDivergence.push({ simId, code: sim.code, error: err.message });
  }

  // 4. Long-run stability (30 seconds @ 60 FPS = 1800 frames) & unbounded array growth check
  try {
    const rLong = runSimForDuration(sim, {}, 30.0, 60);
    const badMetrics = (rLong.measurement?.metrics || []).filter(m =>
      !m || m.value == null || /\b(NaN|undefined|Infinity)\b/.test(String(m.value))
    );
    const hugeArrays = Object.entries(rLong.state)
      .filter(([, v]) => Array.isArray(v) && v.length > 2000)
      .map(([k, v]) => `${k}(len=${v.length})`);
    if (badMetrics.length || hugeArrays.length) {
      simEntry.longRunClean = false;
      results.longRunIssues.push({ simId, code: sim.code, badMetrics, hugeArrays });
    }
  } catch (err) {
    simEntry.longRunClean = false;
    results.longRunIssues.push({ simId, code: sim.code, error: err.message });
  }

  // 5. Extreme / Out-of-range / Zero / Negative input injection test (A6 + A12 input validation)
  for (const ctrl of (sim.controls || [])) {
    if (ctrl.type === 'select') continue;
    const probeVals = [ctrl.min, ctrl.max, 0, -1, 1e6];
    for (const val of probeVals) {
      // Distinguish slider-allowed values vs unvalidated programmatic/URL override values
      const inRange = val >= ctrl.min && val <= ctrl.max;
      try {
        const defaults = Object.fromEntries((sim.controls || []).map(c => [c.id, c.default]));
        const st = { t: 0, syncUI() {}, ...defaults, [ctrl.id]: val };
        sim.init?.(st);
        sim.onControlChange?.(st, ctrl.id);
        for (let f = 0; f < 20; f++) {
          st.t += 1 / 60;
          sim.update?.(st, 1 / 60);
        }
        const m = sim.measure?.(st);
        const hasNaN = (m?.metrics || []).some(x => /\b(NaN|undefined|Infinity)\b/.test(String(x.value)));
        const plotNaN = m?.plot?.point && (!Number.isFinite(m.plot.point.x) || !Number.isFinite(m.plot.point.y));
        if (hasNaN || plotNaN) {
          if (inRange) simEntry.extremeClean = false;
          results.extremeInputFailures.push({
            simId,
            code: sim.code,
            control: ctrl.id,
            injectedValue: val,
            inSliderRange: inRange,
            hasNaNMetric: hasNaN,
            hasNaNPlot: Boolean(plotNaN)
          });
        }
      } catch (err) {
        if (inRange) simEntry.extremeClean = false;
        results.extremeInputFailures.push({
          simId,
          code: sim.code,
          control: ctrl.id,
          injectedValue: val,
          inSliderRange: inRange,
          thrownError: err.message
        });
      }
    }
  }

  // 6. Graph / Plot inspection
  try {
    const r = runSimForDuration(sim, {}, 1.0, 60);
    const plots = [r.measurement?.plot, ...(r.measurement?.plots || [])].filter(Boolean);
    if (plots.length === 0) {
      results.graphIssues.push({ simId, code: sim.code, issue: 'Tanımlı grafik (plot) yok' });
    }
    for (const p of plots) {
      if (!p.xLabel || !p.yLabel) {
        simEntry.graphClean = false;
        results.graphIssues.push({ simId, code: sim.code, issue: `Eksik eksen etiketi: x="${p.xLabel}" y="${p.yLabel}"` });
      } else {
        // Check if axis labels include units in parentheses or brackets (except dimensionless)
        if (!/[(\[]/.test(p.xLabel) && !/boyutsuz|oran|indis|sayı|katsayı|verim|derece/i.test(p.xLabel)) {
          results.graphIssues.push({ simId, code: sim.code, issue: `X ekseni etiketinde birim parantezi görünmüyor: "${p.xLabel}"` });
        }
        if (!/[(\[]/.test(p.yLabel) && !/boyutsuz|oran|indis|sayı|katsayı|verim|şiddet|genlik/i.test(p.yLabel)) {
          results.graphIssues.push({ simId, code: sim.code, issue: `Y ekseni etiketinde birim parantezi görünmüyor: "${p.yLabel}"` });
        }
      }
      if (!(p.xMax > p.xMin) || !(p.yMax > p.yMin)) {
        simEntry.graphClean = false;
        results.graphIssues.push({ simId, code: sim.code, issue: `Geçersiz eksen aralığı: x=[${p.xMin},${p.xMax}], y=[${p.yMin},${p.yMax}]` });
      }
    }
  } catch (err) {
    simEntry.graphClean = false;
    results.graphIssues.push({ simId, code: sim.code, issue: err.message });
  }

  results.perSimSummary.push(simEntry);
}

fs.writeFileSync(path.join(OUT_DIR, 'numerical_engine_audit.json'), JSON.stringify(results, null, 2));
console.log('=== SAYISAL MOTOR VE KARARLILIK DENETİMİ ÖZETİ ===');
console.log('FPS Sapması (>%1.5) tespit edilen metrik sayısı:', results.fpsDivergence.length);
console.log('Slider aralığı İÇİ sınır hatası:', results.extremeInputFailures.filter(x => x.inSliderRange).length);
console.log('Slider aralığı DIŞI (URL/override) girdi çökme/NaN sayısı:', results.extremeInputFailures.filter(x => !x.inSliderRange).length);
console.log('Uzun süreli çalışma (30s) bellek/dizi büyümesi veya NaN:', results.longRunIssues.length);
console.log('Grafik etiket/aralık bulgu adayı:', results.graphIssues.length);
console.log('Eksik meta/pedagoji alanı:', results.missingMetadata.length);
console.log('Probe/POE soru sorunu:', results.probePoeIssues.length);
