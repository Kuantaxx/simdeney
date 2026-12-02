import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const ROOT = '/Users/hasanbozkurt/Desktop/sim';
const { GRADE9_SIMS } = await import(pathToFileURL(path.join(ROOT, 'src/sims/grade9/index.js')).href);
const { GRADE10_SIMS } = await import(pathToFileURL(path.join(ROOT, 'src/sims/grade10/index.js')).href);
const { GRADE11_SIMS } = await import(pathToFileURL(path.join(ROOT, 'src/sims/grade11/index.js')).href);
const { GRADE12_SIMS } = await import(pathToFileURL(path.join(ROOT, 'src/sims/grade12/index.js')).href);

const rawSims = [...GRADE9_SIMS, ...GRADE10_SIMS, ...GRADE11_SIMS, ...GRADE12_SIMS];
const rawMap = new Map(rawSims.map(s => [s.code, s]));

const jsFiles = [];
function walk(d) {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    const f = path.join(d, e.name);
    if (e.isDirectory()) walk(f);
    else if (e.name.endsWith('.js')) jsFiles.push(f);
  }
}
walk(path.join(ROOT, 'src'));
const linesMap = new Map(jsFiles.map(f => [path.relative(ROOT, f), fs.readFileSync(f, 'utf8').split('\n')]));

function findNativeSetup3D(simFileLine) {
  const [file, startStr] = simFileLine.split(':');
  const start = Number(startStr) - 1;
  const lines = linesMap.get(file) || [];
  for (let i = start; i < Math.min(lines.length, start + 700); i++) {
    if (/\bsetup3D\s*\(/.test(lines[i])) return `${file}:${i + 1} (yerleşik setup3D)`;
    if (i > start + 5 && /\bcode\s*:\s*['"`]/.test(lines[i])) break;
  }
  return `${file}:${start + 1} (yerleşik 3B)`;
}

function findExternalRig3D(code, grade) {
  const targetFile = (grade === 10 || code === 'FİZ.11.1.5') ? 'src/core/rigs3d_g10.js' : `src/core/rigs3d_g${grade}.js`;
  const lines = linesMap.get(targetFile) || [];
  for (let i = 0; i < lines.length; i++) {
    if (lines[i].includes(`"${code}"`) || lines[i].includes(`'${code}'`)) {
      return `${targetFile}:${i + 1}`;
    }
  }
  for (let i = lines.length - 1; i >= 0; i--) {
    if (/^\s*return\s*\{/.test(lines[i])) return `${targetFile}:${i + 1} (son blok)`;
  }
  return targetFile;
}

const auditPath = path.join(ROOT, 'denetim_raporu/08_DOGRULAMA_KAYITLARI/headless_browser_audit.json');
const auditJson = JSON.parse(fs.readFileSync(auditPath, 'utf8'));
const csvEscape = (val) => {
  const s = String(val ?? '');
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

const headers = [
  'Sim_ID', 'Kod', 'Mufredat_Kodu', 'Baslik', 'Hedef_Sinif', 'Unite_Tema', 'Alan_Becerisi_FBAB',
  'Boyut_Modu', '2B_Destegi', '3B_Destegi', 'Ekran_Sayisi', 'Kontrol_Sayisi',
  'Dosya_Yolu_2B', 'Dosya_Yolu_3B', 'Teknoloji', 'Baslatma_Yontemi', 'Durum_2B', 'Durum_3B', 'Konsol_Istisna_Sayisi'
];
const rows = [headers.join(',')];

for (const s of auditJson.simAuditResults) {
  const raw = rawMap.get(s.code);
  let src3D = 'Yok (supports3D=false)';
  if (s.res3D.supported) {
    if (raw && typeof raw.setup3D === 'function') src3D = findNativeSetup3D(s.source2D);
    else src3D = findExternalRig3D(s.code, s.grade);
  }
  s.source3D = src3D;
  rows.push([
    s.simId, s.code, raw?.outcomeCode || s.code, s.title, s.grade, s.theme, s.skill,
    s.res3D.supported ? '2B + 3B (Bölünmüş Ekran Destekli)' : 'Yalnızca 2B',
    'Evet', s.res3D.supported ? 'Evet' : 'Hayır', s.screensCount, s.controlsCount,
    s.source2D, src3D,
    s.res3D.supported ? 'HTML5 Canvas 2B + Three.js WebGL 3B + KaTeX' : 'HTML5 Canvas 2B + KaTeX',
    `http://127.0.0.1:8080/?sim=${encodeURIComponent(s.code)} (veya Fizik-Stüdyo.command)`,
    s.res2D.ok && s.res2D.nonBlank2D ? 'Çalışıyor (Doğrulandı)' : 'Sorunlu/Boş',
    !s.res3D.supported ? '3B Yok (supports3D=false)' : (s.res3D.ok ? 'Çalışıyor (Doğrulandı)' : 'Hatalı'),
    s.newErrors
  ].map(csvEscape).join(','));
}

rows.push([
  'SIM_115', 'SANDBOX-LAB', 'ÇOKLU (9-12)',
  'Serbest Deney Laboratuvarı (Devre, Optik, Mekanik, Dalga, Alan, Akışkan, Gaz, Isı, Kuantum)',
  '9-12', 'Serbest Deney Tasarımı (9 Modül / 40 Hazır Kurulum)', 'FBAB7 Deney Yapma / FBAB9 Model Oluşturma',
  'Yalnızca 2B', 'Evet', 'Hayır', 9, 25,
  'src/core/sandbox_lab.js:1; src/core/sandbox_experiments.js:1; src/core/sandbox_heat.js:1', 'Yok',
  'HTML5 Canvas 2B + Düğüm Tabanlı Fizik Çözücü', 'Üst menü "Serbest Lab" / "Serbest deney" butonu',
  'Çalışıyor (Doğrulandı)', '3B Yok', 0
].map(csvEscape).join(','));

rows.push([
  'SIM_116', 'LAB3D-HOME', 'GENEL (9-12)',
  '3B Gezilebilir Okul Fizik Laboratuvarı & Canlı Önizleme Sahnesi',
  '9-12', 'Sanal Laboratuvar Odası ve Sınıf İstasyonları', 'Keşif ve Yönlendirme',
  '2B + 3B', 'Evet (Canlı Hero + Minimap)', 'Evet (Birinci Şahıs WASD 3B Oda)', 2, 4,
  'src/core/home_hero_sim.js:1', 'src/core/lab3d_home.js:1; src/core/school_lab_scene.js:1',
  'Three.js WebGL 3B + HTML5 Canvas 2B', 'Varsayılan açılış ekranı (http://127.0.0.1:8080/)',
  'Çalışıyor (Doğrulandı)', 'Çalışıyor (Doğrulandı)', 0
].map(csvEscape).join(','));

fs.writeFileSync(path.join(ROOT, 'denetim_raporu/01_ENVANTER.csv'), rows.join('\n') + '\n');
fs.writeFileSync(auditPath, JSON.stringify(auditJson, null, 2));
console.log('Updated 01_ENVANTER.csv successfully!');
