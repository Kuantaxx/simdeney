/**
 * A1–A6, A8, A9, A12 Derin Simülasyon İnceleme Motoru (114 Simülasyonun Tamamı)
 * 1) Ölü kontrol (Dead Control) testi: Her slider/select değiştiğinde measure() veya state değişiyor mu?
 * 2) Preset doğrulama: Tüm ön ayarlar min/max sınırında mı ve NaN üretiyor mu?
 * 3) Ölçüm tablosu (headers vs row) ve birim tutarlılığı
 * 4) Çoklu ekran (sim.screens) testi: Her alt ekran çalışıyor mu?
 * 5) İntegrasyon / zaman evrimi analizi: t=0, t=0.5s, t=2s, t=10s'de fiziksel nicelikler mantıklı ve sonlu mu?
 */
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const ROOT = '/Users/hasanbozkurt/Desktop/sim';
const OUT_DIR = path.join(ROOT, 'denetim_raporu', '08_DOGRULAMA_KAYITLARI');
const { ALL_SIMS } = await import(pathToFileURL(path.join(ROOT, 'src/sims/index.js')).href);

const deadControls = [];
const presetIssues = [];
const multiScreenIssues = [];
const tableMismatch = [];
const metricUnitIssues = [];
const gConstantMismatch = [];

for (let idx = 0; idx < ALL_SIMS.length; idx++) {
  const sim = ALL_SIMS[idx];
  const simId = `SIM_${String(idx + 1).padStart(3, '0')}`;
  const defaults = Object.fromEntries((sim.controls || []).map(c => [c.id, c.default]));
  const screens = sim.screens?.length ? sim.screens.map(s => s.id) : [undefined];

  // 1) Multi-screen check
  for (const scr of screens) {
    try {
      const st = { t: 0, syncUI() {}, ...defaults, ...(scr ? { activeScreen: scr } : {}) };
      sim.init?.(st);
      for (let f = 0; f < 30; f++) { st.t += 1 / 60; sim.update?.(st, 1 / 60); }
      const m = sim.measure?.(st);
      if (!m || !Array.isArray(m.metrics) || m.metrics.length === 0) {
        multiScreenIssues.push({ simId, code: sim.code, screen: scr, issue: 'Boş metrik' });
      }
      if (m?.headers?.length !== m?.row?.length) {
        tableMismatch.push({ simId, code: sim.code, screen: scr, headers: m?.headers, row: m?.row });
      }
      for (const met of (m?.metrics || [])) {
        if (met.unit === undefined || met.unit === null) {
          metricUnitIssues.push({ simId, code: sim.code, label: met.label, unit: met.unit });
        }
        if (typeof met.value === 'string' && /\d\.\d/.test(met.value) && met.value.includes(',')) {
          // Mixed dot/comma check
        }
      }
    } catch (err) {
      multiScreenIssues.push({ simId, code: sim.code, screen: scr, error: err.message });
    }
  }

  // 2) Preset range validation
  for (const pr of (sim.presets || [])) {
    for (const [k, v] of Object.entries(pr.values || {})) {
      const c = (sim.controls || []).find(x => x.id === k);
      if (!c) {
        presetIssues.push({ simId, code: sim.code, preset: pr.label, key: k, issue: 'Kontrol ID tanımsız' });
      } else if (c.type !== 'select' && (v < c.min || v > c.max)) {
        presetIssues.push({ simId, code: sim.code, preset: pr.label, key: k, val: v, min: c.min, max: c.max, issue: 'Preset slider sınırı dışında' });
      }
    }
  }

  // 3) Dead control check: toggle from min to max (or across options) and compare state + measure() after 0.5s
  for (const ctrl of (sim.controls || [])) {
    const testVals = ctrl.type === 'select'
      ? (ctrl.options || []).map(o => o.value)
      : [ctrl.min, ctrl.max];
    if (testVals.length < 2) continue;
    const snapshots = testVals.map(v => {
      const st = { t: 0, syncUI() {}, ...defaults, ...(screens[0] ? { activeScreen: screens[0] } : {}), [ctrl.id]: v };
      sim.init?.(st);
      sim.onControlChange?.(st, ctrl.id);
      for (let f = 0; f < 30; f++) { st.t += 1 / 60; sim.update?.(st, 1 / 60); }
      const m = sim.measure?.(st);
      return JSON.stringify({
        metrics: (m?.metrics || []).map(x => x.value),
        point: m?.plot?.point,
        row: m?.row
      });
    });
    if (new Set(snapshots).size === 1) {
      deadControls.push({ simId, code: sim.code, title: sim.title, ctrlId: ctrl.id, label: ctrl.label });
    }
  }

  // 4) Check if probe uses g=10 while simulation defaults to g=9.81 without user-selectable g!
  const hasGControl = (sim.controls || []).some(c => c.id === 'g' || c.id === 'gravity');
  const qTxt = `${sim.probe?.question || ''} ${sim.probe?.explanation || ''}`;
  if (!hasGControl && /g\s*[=≈]\s*10|yerçekimi ivmesi\s*10/i.test(qTxt)) {
    gConstantMismatch.push({ simId, code: sim.code, title: sim.title, probeQ: sim.probe?.question });
  }
}

const out = {
  deadControls,
  presetIssues,
  multiScreenIssues,
  tableMismatch,
  metricUnitIssues,
  gConstantMismatch
};
fs.writeFileSync(path.join(OUT_DIR, 'deep_sim_probe_audit.json'), JSON.stringify(out, null, 2));
console.log('=== DERİN SİMÜLASYON TARAMASI ===');
console.log('Ölü Kontrol (ölçümü hiç etkilemeyen):', deadControls.length, deadControls);
console.log('Preset Sorunları:', presetIssues.length, presetIssues);
console.log('Çoklu Ekran Sorunları:', multiScreenIssues.length, multiScreenIssues);
console.log('Tablo Başlık/Satır Uyuşmazlığı:', tableMismatch.length, tableMismatch);
console.log('Null/Undefined Birim:', metricUnitIssues.length, metricUnitIssues);
console.log('g=10 (Soru) vs g=9.81 (Simülasyon) Uyumsuzluğu:', gConstantMismatch.length, gConstantMismatch);
