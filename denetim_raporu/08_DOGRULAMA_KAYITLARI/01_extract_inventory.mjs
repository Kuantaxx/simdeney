import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const ROOT = '/Users/hasanbozkurt/Desktop/sim';
const OUT_DIR = path.join(ROOT, 'denetim_raporu');
const LOG_DIR = path.join(OUT_DIR, '08_DOGRULAMA_KAYITLARI');
fs.mkdirSync(LOG_DIR, { recursive: true });

const { ALL_SIMS, LEGACY_SIM_CODES } = await import(pathToFileURL(path.join(ROOT, 'src/sims/index.js')).href);
const { experimentLibrary } = await import(pathToFileURL(path.join(ROOT, 'src/core/sandbox_experiments.js')).href);

// Locate exact source file and line number for each sim.code
const simFiles = [];
function walkJs(dir) {
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, ent.name);
    if (ent.isDirectory()) walkJs(full);
    else if (ent.name.endsWith('.js')) simFiles.push(full);
  }
}
walkJs(path.join(ROOT, 'src'));

const fileLinesCache = new Map();
for (const f of simFiles) {
  fileLinesCache.set(f, fs.readFileSync(f, 'utf8').split('\n'));
}

function findSimSource(code) {
  const escaped = code.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const re = new RegExp(`code\\s*:\\s*['"\`]${escaped}['"\`]`);
  for (const [f, lines] of fileLinesCache.entries()) {
    if (!f.includes('/src/sims/')) continue;
    for (let i = 0; i < lines.length; i++) {
      if (re.test(lines[i])) {
        return { file: path.relative(ROOT, f), line: i + 1 };
      }
    }
  }
  return { file: 'BİLİNMİYOR', line: 0 };
}

function find3DRigSource(sim) {
  const escaped = sim.code.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const re = new RegExp(`['"\`]${escaped}['"\`]`);
  const matches = [];
  for (const [f, lines] of fileLinesCache.entries()) {
    if (!f.includes('rigs3d')) continue;
    for (let i = 0; i < lines.length; i++) {
      if (re.test(lines[i])) {
        matches.push(`${path.relative(ROOT, f)}:${i + 1}`);
        break;
      }
    }
  }
  if (matches.length) return matches.join('; ');
  const g = Number(sim.grade);
  if (g === 9) return 'src/core/rigs3d_g9.js (varsayılan rig)';
  if (g === 10 || sim.code === 'FİZ.11.1.5') return 'src/core/rigs3d_g10.js (varsayılan rig)';
  if (g === 11) return 'src/core/rigs3d_g11.js (varsayılan rig)';
  return 'src/core/rigs3d_g12.js (varsayılan rig)';
}

const inventory = [];

for (let idx = 0; idx < ALL_SIMS.length; idx++) {
  const sim = ALL_SIMS[idx];
  const src = findSimSource(sim.code);
  const rig3dSrc = sim.supports3D ? find3DRigSource(sim) : 'Yok';
  const simId = `SIM_${String(idx + 1).padStart(3, '0')}`;

  // Smoke check init + update + measure in Node
  let headlessNodeStatus = 'OK';
  let errorDetail = '';
  try {
    const defaults = Object.fromEntries((sim.controls || []).map(c => [c.id, c.default]));
    const activeScreen = sim.screens?.[0]?.id;
    const state = { t: 0, syncUI() {}, ...defaults, ...(activeScreen ? { activeScreen } : {}) };
    sim.init?.(state);
    sim.update?.(state, 1 / 60);
    const m = sim.measure?.(state);
    if (!m || !Array.isArray(m.metrics)) {
      headlessNodeStatus = 'UYARI: measure() eksik';
    }
  } catch (err) {
    headlessNodeStatus = 'HATA';
    errorDetail = err.message;
  }

  inventory.push({
    simId,
    code: sim.code,
    outcomeCode: sim.outcomeCode || sim.code,
    title: sim.title,
    grade: sim.grade,
    theme: sim.theme,
    skill: sim.skill || '',
    dim2D: typeof sim.render === 'function' ? 'Evet' : 'Hayır',
    dim3D: sim.supports3D ? 'Evet' : 'Hayır',
    screensCount: sim.screens ? sim.screens.length : 1,
    screensList: sim.screens ? sim.screens.map(s => `${s.id}:${s.label || s.title || ''}`).join(' | ') : 'Tek Ekran',
    controlsCount: (sim.controls || []).length,
    hasProbe: Boolean(sim.probe),
    hasPoe: Boolean(sim.poe || sim.probe),
    source2D: `${src.file}:${src.line}`,
    source3D: rig3dSrc,
    tech: 'HTML5 Canvas 2B + Three.js WebGL 3B + KaTeX (ES Modules)',
    launchMethod: `URL: http://127.0.0.1:8080/?sim=${encodeURIComponent(sim.code)} veya Fizik-Stüdyo.command`,
    status: headlessNodeStatus,
    notes: errorDetail
  });
}

// Add Sandbox / Special Interactive Simulations in Pool
const specialSims = [
  {
    simId: `SIM_${String(inventory.length + 1).padStart(3, '0')}`,
    code: 'SANDBOX-LAB',
    outcomeCode: 'ÇOKLU (9–12 Serbest Deney)',
    title: 'Serbest Deney Laboratuvarı (Devre, Optik, Mekanik, Dalga, Alan, Akışkan, Gaz, Isı, Kuantum)',
    grade: '9-12',
    theme: 'Serbest Laboratuvar (9 Modül, 39 Hazır Kurulum)',
    skill: 'FBAB7 Deney Yapma / FBAB9 Model Oluşturma',
    dim2D: 'Evet',
    dim3D: 'Hayır',
    screensCount: Object.keys(experimentLibrary).length + 1,
    screensList: [...Object.keys(experimentLibrary), 'heat'].join(' | '),
    controlsCount: 25,
    hasProbe: false,
    hasPoe: false,
    source2D: 'src/core/sandbox_lab.js:1; src/core/sandbox_experiments.js:1; src/core/sandbox_heat.js:1',
    source3D: 'Yok',
    tech: 'HTML5 Canvas 2B + Düğüm Tabanlı Devre/Işın/Parçacık Çözücü',
    launchMethod: 'Üst menü "Serbest Lab" / "Serbest deney" butonu (?view=sandbox)',
    status: 'OK',
    notes: `Hazır deney sayısı: ${Object.values(experimentLibrary).reduce((a, b) => a + b.length, 0)} + Isı modülü`
  },
  {
    simId: `SIM_${String(inventory.length + 2).padStart(3, '0')}`,
    code: 'LAB3D-HOME',
    outcomeCode: 'GENEL (3B Okul Laboratuvarı)',
    title: '3 Boyutlu Gezilebilir Fizik Laboratuvarı & FİZ/Ekin Karşılama Sahnesi',
    grade: '9-12',
    theme: 'Sanal Okul Laboratuvarı Ortamı',
    skill: 'Laboratuvar Keşfi ve İstasyon Yönlendirme',
    dim2D: 'Evet (Minimap)',
    dim3D: 'Evet',
    screensCount: 1,
    screensList: '3B Okul Laboratuvarı Odası + 4 Sınıf İstasyonu',
    controlsCount: 4,
    hasProbe: false,
    hasPoe: false,
    source2D: 'src/core/home_hero_sim.js:1',
    source3D: 'src/core/lab3d_home.js:1; src/core/school_lab_scene.js:1',
    tech: 'Three.js WebGL Birinci Şahıs (WASD) 3B Sahne + Canvas 2B Önizleme',
    launchMethod: 'Açılış ekranı varsayılan görünüm (http://127.0.0.1:8080/)',
    status: 'OK',
    notes: 'Katalog harici etkileşimli ana 3B sahne ve canlı hero simülasyonu'
  }
];

const fullInventory = [...inventory, ...specialSims];

fs.writeFileSync(path.join(LOG_DIR, 'inventory_raw.json'), JSON.stringify({
  totalCurriculumSims: inventory.length,
  totalWithSpecial: fullInventory.length,
  byGrade: {
    9: inventory.filter(s => s.grade === 9).length,
    10: inventory.filter(s => s.grade === 10).length,
    11: inventory.filter(s => s.grade === 11).length,
    12: inventory.filter(s => s.grade === 12).length
  },
  legacyMappings: Object.fromEntries(LEGACY_SIM_CODES),
  items: fullInventory
}, null, 2));

console.log(`Toplam Müfredat Simülasyonu: ${inventory.length}`);
console.log('Sınıflara Göre Dağılım:', {
  9: inventory.filter(s => s.grade === 9).length,
  10: inventory.filter(s => s.grade === 10).length,
  11: inventory.filter(s => s.grade === 11).length,
  12: inventory.filter(s => s.grade === 12).length
});
for (const item of fullInventory) {
  console.log(`${item.simId} | ${item.code} | G${item.grade} | 2B:${item.dim2D} 3B:${item.dim3D} | ${item.title} (${item.source2D})`);
}
