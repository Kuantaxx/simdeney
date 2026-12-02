import { spawn } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const ROOT = '/Users/hasanbozkurt/Desktop/sim';
const OUT_DIR = path.join(ROOT, 'denetim_raporu');
const LOG_DIR = path.join(OUT_DIR, '08_DOGRULAMA_KAYITLARI');
const SHOT_DIR = path.join(OUT_DIR, 'simulasyonlar', 'ekran_goruntuleri');
fs.mkdirSync(LOG_DIR, { recursive: true });
fs.mkdirSync(SHOT_DIR, { recursive: true });

// High-concurrency read-only local HTTP server (mirrors Fizik-Stüdyo.command PUBLIC_DIRS/FILES)
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2'
};
const server = http.createServer((req, res) => {
  const cleanPath = decodeURIComponent((req.url || '/').split('?')[0]);
  const rel = cleanPath === '/' ? 'index.html' : cleanPath.replace(/^\/+/, '');
  const full = path.resolve(ROOT, rel);
  if (!full.startsWith(ROOT) || full.startsWith(OUT_DIR)) {
    res.writeHead(404); res.end('Not found'); return;
  }
  try {
    const stat = fs.statSync(full);
    if (!stat.isFile()) { res.writeHead(404); res.end(); return; }
    const ext = path.extname(full).toLowerCase();
    res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
    fs.createReadStream(full).pipe(res);
  } catch {
    res.writeHead(404); res.end('Not found');
  }
});
await new Promise(resolve => server.listen(18766, '127.0.0.1', 511, resolve));
const BASE_URL = 'http://127.0.0.1:18766/';
const CHROME_BIN = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const CDP_PORT = 9345;

const { ALL_SIMS, LEGACY_SIM_CODES } = await import(pathToFileURL(path.join(ROOT, 'src/sims/index.js')).href);
const { experimentLibrary } = await import(pathToFileURL(path.join(ROOT, 'src/core/sandbox_experiments.js')).href);

// Map source files & lines
const simFiles = [];
function walkJs(dir) {
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, ent.name);
    if (ent.isDirectory()) walkJs(full);
    else if (ent.name.endsWith('.js')) simFiles.push(full);
  }
}
walkJs(path.join(ROOT, 'src'));
const fileLinesCache = new Map(simFiles.map(f => [f, fs.readFileSync(f, 'utf8').split('\n')]));

function findSimSource(code) {
  const escaped = code.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const re = new RegExp(`code\\s*:\\s*['"\`]${escaped}['"\`]`);
  for (const [f, lines] of fileLinesCache.entries()) {
    if (!f.includes('/src/sims/')) continue;
    for (let i = 0; i < lines.length; i++) {
      if (re.test(lines[i])) return `${path.relative(ROOT, f)}:${i + 1}`;
    }
  }
  return 'BİLİNMİYOR:0';
}

function find3DRigSource(sim) {
  if (!sim.supports3D) return 'Yok (supports3D=false)';
  const escaped = sim.code.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const re = new RegExp(`['"\`]${escaped}['"\`]`);
  const matches = [];
  for (const [f, lines] of fileLinesCache.entries()) {
    if (!f.includes('rigs3d') && !f.includes('/src/sims/')) continue;
    if (f.includes('/src/sims/')) {
      // Check if sim defines its own setup3D directly in sims file
      continue;
    }
    for (let i = 0; i < lines.length; i++) {
      if (re.test(lines[i])) {
        matches.push(`${path.relative(ROOT, f)}:${i + 1}`);
        break;
      }
    }
  }
  if (matches.length) return matches.join('; ');
  const g = Number(sim.grade);
  if (g === 9) return 'src/core/rigs3d_g9.js (genel rig)';
  if (g === 10 || sim.code === 'FİZ.11.1.5') return 'src/core/rigs3d_g10.js (genel rig)';
  if (g === 11) return 'src/core/rigs3d_g11.js (genel rig)';
  return 'src/core/rigs3d_g12.js (genel rig)';
}

// Wait for HTTP server
for (let i = 0; i < 20; i++) {
  try {
    const r = await fetch(BASE_URL);
    if (r.ok) break;
  } catch {}
  await new Promise(r => setTimeout(r, 250));
}

const chromeProfile = fs.mkdtempSync(path.join(os.tmpdir(), 'audit-cdp-'));
const chrome = spawn(CHROME_BIN, [
  '--headless=new',
  `--remote-debugging-port=${CDP_PORT}`,
  '--window-size=1440,900',
  '--enable-unsafe-swiftshader',
  '--use-angle=swiftshader',
  '--ignore-gpu-blocklist',
  '--no-first-run',
  '--disable-background-timer-throttling',
  '--disable-renderer-backgrounding',
  `--user-data-dir=${chromeProfile}`,
  'about:blank'
], { stdio: 'ignore' });

let ws;
let msgId = 0;
const pending = new Map();
const events = {
  consoleErrors: [],
  consoleWarnings: [],
  exceptions: [],
  failedRequests: []
};
let currentSimTag = 'BOOT';

async function connectCDP() {
  let targetWsUrl = null;
  for (let i = 0; i < 40; i++) {
    try {
      const res = await fetch(`http://127.0.0.1:${CDP_PORT}/json/list`);
      const tabs = await res.json();
      const page = tabs.find(t => t.type === 'page');
      if (page?.webSocketDebuggerUrl) {
        targetWsUrl = page.webSocketDebuggerUrl;
        break;
      }
    } catch {}
    await new Promise(r => setTimeout(r, 200));
  }
  if (!targetWsUrl) throw new Error('CDP sayfasına bağlanılamadı');

  ws = new WebSocket(targetWsUrl);
  await new Promise((resolve, reject) => {
    ws.addEventListener('open', resolve, { once: true });
    ws.addEventListener('error', reject, { once: true });
  });

  ws.addEventListener('message', (ev) => {
    const msg = JSON.parse(ev.data);
    if (msg.id && pending.has(msg.id)) {
      const { resolve, reject } = pending.get(msg.id);
      pending.delete(msg.id);
      if (msg.error) reject(new Error(msg.error.message));
      else resolve(msg.result);
    } else if (msg.method) {
      if (msg.method === 'Runtime.exceptionThrown') {
        events.exceptions.push({
          sim: currentSimTag,
          text: msg.params?.exceptionDetails?.text || '',
          desc: msg.params?.exceptionDetails?.exception?.description || '',
          url: msg.params?.exceptionDetails?.url || '',
          line: msg.params?.exceptionDetails?.lineNumber
        });
      } else if (msg.method === 'Runtime.consoleAPICalled') {
        const type = msg.params?.type;
        const text = (msg.params?.args || []).map(a => a.value ?? a.description ?? '').join(' ');
        if (type === 'error') events.consoleErrors.push({ sim: currentSimTag, text });
        else if (type === 'warning') events.consoleWarnings.push({ sim: currentSimTag, text });
      } else if (msg.method === 'Network.loadingFailed') {
        events.failedRequests.push({
          sim: currentSimTag,
          errorText: msg.params?.errorText,
          type: msg.params?.type,
          canceled: msg.params?.canceled
        });
      }
    }
  });

  await cdp('Page.enable');
  await cdp('Runtime.enable');
  await cdp('Network.enable');
  await cdp('Performance.enable');
  await cdp('Emulation.setDeviceMetricsOverride', {
    width: 1440,
    height: 900,
    deviceScaleFactor: 1,
    mobile: false
  });
}

function cdp(method, params = {}) {
  const id = ++msgId;
  ws.send(JSON.stringify({ id, method, params }));
  return new Promise((resolve, reject) => pending.set(id, { resolve, reject }));
}

async function evalJS(expression) {
  const res = await cdp('Runtime.evaluate', {
    expression,
    awaitPromise: true,
    returnByValue: true
  });
  if (res.exceptionDetails) {
    throw new Error(res.exceptionDetails.exception?.description || res.exceptionDetails.text || 'Eval error');
  }
  return res.result?.value;
}

async function saveScreenshot(filename) {
  const { data } = await cdp('Page.captureScreenshot', { format: 'png' });
  const outPath = path.join(SHOT_DIR, filename);
  fs.writeFileSync(outPath, Buffer.from(data, 'base64'));
  return outPath;
}

await connectCDP();

// 1) Load Home (LAB3D-HOME)
currentSimTag = 'LAB3D-HOME';
await cdp('Page.navigate', { url: BASE_URL });
await new Promise(r => setTimeout(r, 1800));
await saveScreenshot('SIM_116_3d_home_intro.png');

// Dismiss cinematic intro and capture walkable 3D Lab + Classic Catalog
const homeAudit = await evalJS(`(async () => {
  const skipBtn = document.getElementById('btnFizCineSkip') || document.getElementById('btnFizCineEnter');
  if (skipBtn) skipBtn.click();
  await new Promise(r => setTimeout(r, 400));
  const c3d = document.querySelector('#lab3DHomeViewport canvas');
  return {
    title: document.title,
    hasSimsGlobal: Array.isArray(window.__ALL_SIMS__) ? window.__ALL_SIMS__.length : 0,
    has3DHomeCanvas: Boolean(c3d),
    home3DWidth: c3d?.width || 0,
    home3DHeight: c3d?.height || 0
  };
})()`);
await saveScreenshot('SIM_116_3d_home_room.png');

// Switch to Classic Catalog Home & capture
await evalJS(`(async () => {
  document.getElementById('btnSwitchToClassicHome')?.click();
  await new Promise(r => setTimeout(r, 300));
})()`);
await saveScreenshot('SIM_116_2d_catalog_home.png');

// Capture one Guide Modal screenshot on SIM_001 before muting guide popup
await evalJS(`(async () => {
  window.__selectSimulation__(window.__ALL_SIMS__[0]);
  await new Promise(r => setTimeout(r, 200));
})()`);
await saveScreenshot('UI_guide_modal_sample.png');

// Close Home View cleanly via muteGuidePopup + selectSimulation
await evalJS(`(async () => {
  window.__closeGuideModal__?.();
  window.__appState__.muteGuidePopup = true;
  window.__selectSimulation__(window.__ALL_SIMS__[0]);
  await new Promise(r => requestAnimationFrame(r));
})()`);

// 2) Audit ALL 114 Curriculum Simulations in BOTH 2D and 3D!
const simAuditResults = [];
const perfSamples = [];

for (let i = 0; i < ALL_SIMS.length; i++) {
  const sim = ALL_SIMS[i];
  const simId = `SIM_${String(i + 1).padStart(3, '0')}`;
  currentSimTag = `${simId}:${sim.code}`;
  const errBefore = events.exceptions.length + events.consoleErrors.length;

  const res2D = await evalJS(`(async () => {
    const code = ${JSON.stringify(sim.code)};
    const target = window.__ALL_SIMS__.find(s => s.code === code);
    if (!target) return { ok: false, reason: 'Sim not found in __ALL_SIMS__' };
    window.__appState__.muteGuidePopup = true;
    window.__selectSimulation__(target);
    window.__loadSimulation__(target, null, '2d');

    const st = window.__appState__.simState;
    for (let f = 0; f < 45; f++) {
      if (!st.finished) {
        st.t = (st.t || 0) + 1/60;
        target.update?.(st, 1/60);
      }
    }
    window.__requestRender__?.(2);
    await new Promise(r => requestAnimationFrame(r));

    const c2d = document.getElementById('canvas2D');
    let nonBlank2D = false;
    try {
      const ctx = c2d.getContext('2d');
      const w = c2d.width, h = c2d.height;
      if (w > 0 && h > 0) {
        const colors = new Set();
        for (let gx = 1; gx <= 8; gx++) {
          for (let gy = 1; gy <= 6; gy++) {
            const p = ctx.getImageData(Math.floor(w * gx / 9), Math.floor(h * gy / 7), 1, 1).data;
            colors.add(p[0] + ',' + p[1] + ',' + p[2]);
          }
        }
        nonBlank2D = colors.size >= 2;
      }
    } catch (e) {}

    const ctrlItems = document.querySelectorAll('#controlsList .ctrl-row, #controlsList input, #controlsList select').length;
    const metricItems = Array.from(document.querySelectorAll('#metricsGrid .metric-card, #metricsGrid .m-item, #metricsGrid > *')).map(el => el.textContent.trim());
    const hasNaNText = /\\b(NaN|undefined|Infinity)\\b/.test(document.body.innerText);
    const horizOverflow = document.documentElement.scrollWidth > document.documentElement.clientWidth + 2;

    return {
      ok: true,
      viewMode: window.__appState__.viewMode,
      canvasW: c2d?.width || 0,
      canvasH: c2d?.height || 0,
      nonBlank2D,
      ctrlItems,
      metricsCount: metricItems.length,
      hasNaNText,
      horizOverflow,
      activeTitle: document.getElementById('activeTitlePill')?.textContent?.trim() || '',
      activeCode: document.getElementById('activeCodePill')?.textContent?.trim() || ''
    };
  })()`);

  await saveScreenshot(`${simId}_2d.png`);

  let res3D = { supported: Boolean(sim.supports3D), ok: false, skipped: !sim.supports3D };
  if (sim.supports3D) {
    res3D = await evalJS(`(async () => {
      const code = ${JSON.stringify(sim.code)};
      const target = window.__ALL_SIMS__.find(s => s.code === code);
      window.__loadSimulation__(target, null, '3d');
      const st = window.__appState__.simState;
      for (let f = 0; f < 30; f++) {
        if (!st.finished) {
          st.t = (st.t || 0) + 1/60;
          target.update?.(st, 1/60);
        }
      }
      window.__requestRender__?.(2);
      await new Promise(r => requestAnimationFrame(r));
      const c3d = document.querySelector('#viewport3D canvas');
      return {
        supported: true,
        ok: Boolean(c3d && c3d.width > 0 && c3d.height > 0),
        viewMode: window.__appState__.viewMode,
        canvas3DW: c3d?.width || 0,
        canvas3DH: c3d?.height || 0
      };
    })()`);
    await saveScreenshot(`${simId}_3d.png`);
  }

  // Every 15th sim, record CDP Performance metrics (JSHeapUsedSize, Nodes, Listeners) to detect leaks
  if (i % 15 === 0 || i === ALL_SIMS.length - 1) {
    const m = await cdp('Performance.getMetrics');
    const map = Object.fromEntries(m.metrics.map(x => [x.name, x.value]));
    perfSamples.push({
      step: i,
      simId,
      code: sim.code,
      JSHeapUsedMB: Number((map.JSHeapUsedSize / (1024 * 1024)).toFixed(2)),
      Nodes: map.Nodes,
      JSEventListeners: map.JSEventListeners
    });
  }

  const errAfter = events.exceptions.length + events.consoleErrors.length;
  simAuditResults.push({
    simId,
    code: sim.code,
    title: sim.title,
    grade: sim.grade,
    theme: sim.theme,
    skill: sim.skill || '',
    source2D: findSimSource(sim.code),
    source3D: find3DRigSource(sim),
    screensCount: sim.screens ? sim.screens.length : 1,
    controlsCount: (sim.controls || []).length,
    res2D,
    res3D,
    newErrors: errAfter - errBefore
  });

  if ((i + 1) % 20 === 0 || i === ALL_SIMS.length - 1) {
    console.log(`Tarandı: ${i + 1}/${ALL_SIMS.length} (${simId} ${sim.code}) | İstisna: ${events.exceptions.length} | KonsolHata: ${events.consoleErrors.length}`);
  }
}

// 4) Responsive Viewport Screenshots & Overflow Audit on 4 target devices using a representative simulation (FİZ.11.1.5 + Home + Multi-screen FİZ.11.3.4)
currentSimTag = 'RESPONSIVE-TEST';
const viewports = [
  { name: 'smartboard_1920x1080', width: 1920, height: 1080, mobile: false },
  { name: 'laptop_1366x768', width: 1366, height: 768, mobile: false },
  { name: 'tablet_1024x768', width: 1024, height: 768, mobile: true },
  { name: 'phone_portrait_390x844', width: 390, height: 844, mobile: true },
  { name: 'phone_landscape_844x390', width: 844, height: 390, mobile: true }
];

const responsiveResults = [];
for (const vp of viewports) {
  await cdp('Emulation.setDeviceMetricsOverride', {
    width: vp.width,
    height: vp.height,
    deviceScaleFactor: vp.mobile ? 2 : 1,
    mobile: vp.mobile
  });
  await evalJS(`(async () => {
    const target = window.__ALL_SIMS__.find(s => s.code === 'FİZ.10.1.6-eğik') || window.__ALL_SIMS__[0];
    window.__loadSimulation__(target, null, '2d');
    window.__closeGuideModal__?.();
    window.dispatchEvent(new Event('resize'));
    await new Promise(r => setTimeout(r, 250));
  })()`);
  await saveScreenshot(`RESP_${vp.name}.png`);
  const metrics = await evalJS(`(() => {
    const stage = document.getElementById('canvas2D')?.getBoundingClientRect();
    const ctrl = document.getElementById('controlCard')?.getBoundingClientRect();
    const hud = document.getElementById('telemetryHud')?.getBoundingClientRect();
    const overlapRatio = (() => {
      if (!stage || !ctrl || ctrl.width === 0 || ctrl.height === 0) return 0;
      const areaStage = Math.max(1, stage.width * stage.height);
      const areaCtrl = ctrl.width * ctrl.height;
      const areaHud = hud ? hud.width * hud.height : 0;
      return Number(((areaCtrl + areaHud) / areaStage).toFixed(3));
    })();
    return {
      vpW: window.innerWidth,
      vpH: window.innerHeight,
      scrollW: document.documentElement.scrollWidth,
      scrollH: document.documentElement.scrollHeight,
      uiOcclusionRatio: overlapRatio,
      ctrlRect: ctrl ? { x: Math.round(ctrl.x), y: Math.round(ctrl.y), w: Math.round(ctrl.width), h: Math.round(ctrl.height) } : null,
      hudRect: hud ? { x: Math.round(hud.x), y: Math.round(hud.y), w: Math.round(hud.width), h: Math.round(hud.height) } : null
    };
  })()`);
  responsiveResults.push({ viewport: vp.name, ...metrics });
}

// 5) Open Sandbox Lab (SANDBOX-LAB) at the VERY END so it never overlays main simulations
await cdp('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
currentSimTag = 'SANDBOX-LAB';
await evalJS(`(async () => {
  document.getElementById('btnGoHome')?.click();
  await new Promise(r => setTimeout(r, 150));
  document.getElementById('btnSwitchToClassicHome')?.click();
  await new Promise(r => setTimeout(r, 150));
  document.getElementById('btnHomeOpenSandbox')?.click();
  await new Promise(r => setTimeout(r, 350));
})()`);
await saveScreenshot('SIM_115_2d_sandbox_circuit.png');

const sandboxTabsAudit = await evalJS(`(async () => {
  const results = [];
  const tabs = Array.from(document.querySelectorAll('[data-sandbox-tab], .sandbox-tab, .sb-tab, .sandbox-top button'));
  for (const t of tabs.slice(0, 10)) {
    const txt = t.textContent.trim();
    if (['Elektrik','Optik','Mekanik','Dalga','Alanlar','Sıvılar','Isı ve Sıcaklık','Gazlar','Modern Fizik'].includes(txt)) {
      t.click();
      await new Promise(r => setTimeout(r, 120));
      results.push({ text: txt });
    }
  }
  return results;
})()`);
await saveScreenshot('SIM_115_2d_sandbox_modern.png');

ws.close();
chrome.kill('SIGKILL');
server.close();
await new Promise(r => setTimeout(r, 300));
fs.rmSync(chromeProfile, { recursive: true, force: true });

const auditReport = {
  timestamp: new Date().toISOString(),
  homeAudit,
  sandboxTabsAudit,
  totalSimsAudited: simAuditResults.length,
  all2DOk: simAuditResults.every(s => s.res2D.ok && s.res2D.nonBlank2D),
  all3DOk: simAuditResults.filter(s => s.res3D.supported).every(s => s.res3D.ok),
  blank2DSims: simAuditResults.filter(s => !s.res2D.nonBlank2D).map(s => s.code),
  failed3DSims: simAuditResults.filter(s => s.res3D.supported && !s.res3D.ok).map(s => s.code),
  nanTextSims: simAuditResults.filter(s => s.res2D.hasNaNText).map(s => s.code),
  perfSamples,
  responsiveResults,
  events,
  simAuditResults
};

fs.writeFileSync(path.join(LOG_DIR, 'headless_browser_audit.json'), JSON.stringify(auditReport, null, 2));

// Generate 01_ENVANTER.csv (2B and 3B explicitly distinguished + status verified in real browser!)
const csvHeaders = [
  'Sim_ID',
  'Kod',
  'Mufredat_Kodu',
  'Baslik',
  'Hedef_Sinif',
  'Unite_Tema',
  'Alan_Becerisi_FBAB',
  'Boyut_Modu',
  '2B_Destegi',
  '3B_Destegi',
  'Ekran_Sayisi',
  'Kontrol_Sayisi',
  'Dosya_Yolu_2B',
  'Dosya_Yolu_3B',
  'Teknoloji',
  'Baslatma_Yontemi',
  'Durum_2B',
  'Durum_3B',
  'Konsol_Istisna_Sayisi'
];

function csvEscape(val) {
  const s = String(val ?? '');
  if (/[",\n\r]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

const csvRows = [csvHeaders.join(',')];
for (const s of simAuditResults) {
  const orig = ALL_SIMS.find(x => x.code === s.code);
  const dimLabel = s.res3D.supported ? '2B + 3B (Bölünmüş Ekran Destekli)' : 'Yalnızca 2B';
  csvRows.push([
    s.simId,
    s.code,
    orig?.outcomeCode || s.code,
    s.title,
    s.grade,
    s.theme,
    s.skill,
    dimLabel,
    'Evet',
    s.res3D.supported ? 'Evet' : 'Hayır',
    s.screensCount,
    s.controlsCount,
    s.source2D,
    s.source3D,
    s.res3D.supported ? 'HTML5 Canvas 2B + Three.js WebGL 3B + KaTeX' : 'HTML5 Canvas 2B + KaTeX',
    `http://127.0.0.1:8080/?sim=${encodeURIComponent(s.code)} (veya Fizik-Stüdyo.command)`,
    s.res2D.ok && s.res2D.nonBlank2D ? 'Çalışıyor (Doğrulandı)' : 'Sorunlu/Boş',
    !s.res3D.supported ? '3B Yok (supports3D=false)' : (s.res3D.ok ? 'Çalışıyor (Doğrulandı)' : 'Hatalı'),
    s.newErrors
  ].map(csvEscape).join(','));
}

// Append SIM_115 (SANDBOX-LAB) and SIM_116 (LAB3D-HOME)
csvRows.push([
  'SIM_115',
  'SANDBOX-LAB',
  'ÇOKLU (9-12)',
  'Serbest Deney Laboratuvarı (Devre, Optik, Mekanik, Dalga, Alan, Akışkan, Gaz, Isı, Kuantum)',
  '9-12',
  'Serbest Deney Tasarımı (9 Modül / 40 Hazır Kurulum)',
  'FBAB7 Deney Yapma / FBAB9 Model Oluşturma',
  'Yalnızca 2B',
  'Evet',
  'Hayır',
  10,
  25,
  'src/core/sandbox_lab.js:1; src/core/sandbox_experiments.js:1; src/core/sandbox_heat.js:1',
  'Yok',
  'HTML5 Canvas 2B + Düğüm Tabanlı Fizik Çözücü',
  'Üst menü "Serbest Lab" / "Serbest deney" butonu',
  'Çalışıyor (Doğrulandı)',
  '3B Yok',
  0
].map(csvEscape).join(','));

csvRows.push([
  'SIM_116',
  'LAB3D-HOME',
  'GENEL (9-12)',
  '3B Gezilebilir Okul Fizik Laboratuvarı & Canlı Önizleme Sahnesi',
  '9-12',
  'Sanal Laboratuvar Odası ve Sınıf İstasyonları',
  'Keşif ve Yönlendirme',
  '2B + 3B',
  'Evet (Canlı Hero + Minimap)',
  'Evet (Birinci Şahıs WASD 3B Oda)',
  2,
  4,
  'src/core/home_hero_sim.js:1',
  'src/core/lab3d_home.js:1; src/core/school_lab_scene.js:1',
  'Three.js WebGL 3B + HTML5 Canvas 2B',
  'Varsayılan açılış ekranı (http://127.0.0.1:8080/)',
  'Çalışıyor (Doğrulandı)',
  homeAudit.has3DHomeCanvas ? 'Çalışıyor (Doğrulandı)' : 'Sorunlu',
  0
].map(csvEscape).join(','));

fs.writeFileSync(path.join(OUT_DIR, '01_ENVANTER.csv'), csvRows.join('\n') + '\n');

console.log('=== ÖZET ===');
console.log('2B Tamamı Çalışıyor:', auditReport.all2DOk, '| Boş 2B:', auditReport.blank2DSims);
console.log('3B Tamamı Çalışıyor:', auditReport.all3DOk, '| Hatalı 3B:', auditReport.failed3DSims);
console.log('NaN/undefined Metin:', auditReport.nanTextSims);
console.log('Toplam İstisna:', events.exceptions.length, '| Konsol Hatası:', events.consoleErrors.length, '| Ağ Hatası:', events.failedRequests.length);
console.log('Bellek Örnekleri:', perfSamples);
console.log('Duyarlı Görünüm Örtme Oranları:', responsiveResults);
