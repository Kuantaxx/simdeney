/**
 * A1–A6, A10, A12, A14 Kapsamlı 116 Simülasyon Derin Doğrulama Motoru
 */
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { spawn } from 'node:child_process';
import { pathToFileURL } from 'node:url';

const ROOT = '/Users/hasanbozkurt/Desktop/sim';
const OUT_DIR = path.join(ROOT, 'denetim_raporu', '08_DOGRULAMA_KAYITLARI');
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';

const { ALL_SIMS } = await import(pathToFileURL(path.join(ROOT, 'src/sims/index.js')).href);
const { solveCircuitMNA } = await import(pathToFileURL(path.join(ROOT, 'src/core/sandbox_lab.js')).href);
const { blackbodyReading, photoelectricSignal } = await import(pathToFileURL(path.join(ROOT, 'src/core/sandbox_experiments.js')).href);
const { MISSIONS } = await import(pathToFileURL(path.join(ROOT, 'src/core/socratic_missions.js')).href);

function parseNum(v) {
  if (typeof v === 'number') return v;
  if (typeof v !== 'string') return NaN;
  const cleaned = v.replace(/[^\d.,+\-eE]/g, '').replace(',', '.');
  if (!cleaned || cleaned === '-' || cleaned === '.') return NaN;
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : NaN;
}

const fpsDivergences = [];
const boundaryErrors = [];
const deadControlTriage = [];
const probeIssues = [];
const untracked3D = [];

for (let idx = 0; idx < ALL_SIMS.length; idx++) {
  const sim = ALL_SIMS[idx];
  const simId = `SIM_${String(idx + 1).padStart(3, '0')}`;
  const defaults = Object.fromEntries((sim.controls || []).map(c => [c.id, c.default]));
  const minVals = Object.fromEntries((sim.controls || []).map(c => [c.id, c.type === 'select' ? c.options?.[0]?.value : c.min]));
  const maxVals = Object.fromEntries((sim.controls || []).map(c => [c.id, c.type === 'select' ? c.options?.[c.options.length - 1]?.value : c.max]));

  // 1) 30 FPS vs 144 FPS after 1.5 s
  const runAtFps = (fps) => {
    const st = { t: 0, syncUI() {}, ...defaults };
    sim.init?.(st);
    const dt = 1 / fps;
    const steps = Math.round(1.5 * fps);
    for (let i = 0; i < steps; i++) {
      if (st.finished || st.done || st.landed || st.stopped) break;
      st.t += dt;
      sim.update?.(st, dt);
    }
    return sim.measure?.(st);
  };
  const m30 = runAtFps(30);
  const m144 = runAtFps(144);
  if (m30?.metrics && m144?.metrics) {
    for (let k = 0; k < Math.min(m30.metrics.length, m144.metrics.length); k++) {
      const a = parseNum(m30.metrics[k].value);
      const b = parseNum(m144.metrics[k].value);
      if (Number.isFinite(a) && Number.isFinite(b) && Math.max(Math.abs(a), Math.abs(b)) > 1e-6) {
        const relPct = Math.abs(a - b) / Math.max(Math.abs(a), Math.abs(b)) * 100;
        if (relPct > 1.0) {
          fpsDivergences.push({
            simId, code: sim.code, title: sim.title,
            metric: m30.metrics[k].label,
            val30: m30.metrics[k].value, val144: m144.metrics[k].value,
            relErrPct: Number(relPct.toFixed(3))
          });
        }
      }
    }
  }

  // 2) All-min & All-max boundary stress
  for (const [tag, cfg] of [['allMin', minVals], ['allMax', maxVals], ['defaults', defaults]]) {
    try {
      const st = { t: 0, syncUI() {}, ...cfg };
      sim.init?.(st);
      for (let i = 0; i < 90; i++) {
        if (st.finished || st.done) break;
        st.t += 1 / 60;
        sim.update?.(st, 1 / 60);
      }
      const m = sim.measure?.(st);
      for (const met of (m?.metrics || [])) {
        const s = String(met.value);
        if (/NaN|Infinity|undefined/.test(s)) {
          boundaryErrors.push({ simId, code: sim.code, tag, metric: met.label, value: s });
        }
      }
    } catch (e) {
      boundaryErrors.push({ simId, code: sim.code, tag, error: e.message });
    }
  }

  // 3) Dead control verification
  const srcJoined = [
    sim.init?.toString() || '',
    sim.update?.toString() || '',
    sim.onControlChange?.toString() || '',
    sim.render2D?.toString() || '',
    sim.setup3D?.toString() || '',
    sim.update3D?.toString() || '',
    sim.render3D?.toString() || '',
    sim.measure?.toString() || ''
  ].join('\n');
  for (const c of (sim.controls || [])) {
    const usedInMeasure = (sim.measure?.toString() || '').includes(c.id);
    const usedInCode = srcJoined.includes(c.id);
    if (!usedInCode) {
      deadControlTriage.push({ simId, code: sim.code, ctrlId: c.id, label: c.label, status: 'UNUSED_ANYWHERE' });
    } else if (!usedInMeasure && !(sim.update?.toString() || '').includes(c.id)) {
      deadControlTriage.push({ simId, code: sim.code, ctrlId: c.id, label: c.label, status: 'VISUAL_OR_MODE_ONLY' });
    }
  }

  // 4) Probe sanity
  if (!sim.probe || !Array.isArray(sim.probe.options) || sim.probe.correct < 0 || sim.probe.correct >= sim.probe.options.length) {
    probeIssues.push({ simId, code: sim.code, issue: 'Geçersiz veya eksik probe' });
  }

  // 5) Check native setup3D / render3D for raw `new THREE.` geometry/material calls without `vp.track`
  const threeSrc = `${sim.setup3D?.toString() || ''}\n${sim.render3D?.toString() || ''}\n${sim.update3D?.toString() || ''}`;
  const rawNews = threeSrc.match(/new THREE\.(Box|Sphere|Cylinder|Cone|Torus|Plane|Buffer|Tube|Lathe|MeshStandard|MeshBasic|MeshPhysical|LineBasic|PointsMaterial|CanvasTexture|Extrude)[A-Za-z]*\s*\(/g) || [];
  let untrackedCount = 0;
  for (const line of threeSrc.split('\n')) {
    if (/new THREE\.(Box|Sphere|Cylinder|Cone|Torus|Plane|Buffer|Tube|Lathe|MeshStandard|MeshBasic|MeshPhysical|LineBasic|PointsMaterial|CanvasTexture|Extrude)[A-Za-z]*\s*\(/.test(line)
        && !line.includes('vp.track(') && !line.includes('dispose(')) {
      untrackedCount++;
    }
  }
  if (untrackedCount > 0) {
    untracked3D.push({ simId, code: sim.code, untrackedCalls: untrackedCount, totalNewCalls: rawNews.length });
  }
}

// Check static rigs3d_*.js for untracked THREE allocations without vp.track or dispose
const rigsAudit = [];
for (const fname of fs.readdirSync(path.join(ROOT, 'src/core')).filter(f => f.startsWith('rigs3d_') && f.endsWith('.js'))) {
  const txt = fs.readFileSync(path.join(ROOT, 'src/core', fname), 'utf8');
  const lines = txt.split('\n');
  let rawCount = 0;
  const sampleLines = [];
  lines.forEach((ln, idx) => {
    if (/new THREE\.(Box|Sphere|Cylinder|Cone|Torus|Plane|Buffer|Tube|Lathe|MeshStandard|MeshBasic|MeshPhysical|LineBasic|PointsMaterial|CanvasTexture|Extrude)[A-Za-z]*\s*\(/.test(ln)
        && !ln.includes('vp.track(') && !ln.includes('dispose(')) {
      rawCount++;
      if (sampleLines.length < 5) sampleLines.push(idx + 1);
    }
  });
  if (rawCount > 0) rigsAudit.push({ file: `src/core/${fname}`, untrackedLinesCount: rawCount, sampleLines });
}

// Sandbox & Missions check
const sandboxChecks = [];
{
  const circ = {
    components: [
      { id: 'c1', type: 'battery', x: 0, y: 0, rot: 0, voltage: 12 },
      { id: 'c2', type: 'resistor', x: 2, y: 0, rot: 0, resistance: 10 },
      { id: 'c3', type: 'resistor', x: 4, y: 0, rot: 0, resistance: 20 }
    ],
    wires: [
      { id: 'w1', from: { compId: 'c1', pin: 'b' }, to: { compId: 'c2', pin: 'a' } },
      { id: 'w2', from: { compId: 'c2', pin: 'b' }, to: { compId: 'c3', pin: 'a' } },
      { id: 'w3', from: { compId: 'c3', pin: 'b' }, to: { compId: 'c1', pin: 'a' } }
    ]
  };
  solveCircuitMNA(circ);
  const resC2 = circ.solution?.compResults?.get('c2');
  sandboxChecks.push({ check: 'Sandbox MNA Seri Devre (12V, 10+20 ohm)', I_obs: resC2?.current ?? resC2?.I, I_exp: 0.4, fault: circ.solution?.fault });
  const bb = blackbodyReading(5800);
  const pe = photoelectricSignal({ metal: 'sodium', voltage: 0 }, [{ wavelength: 400, intensity: 100 }]);
  sandboxChecks.push({ check: 'Sandbox Wien 5800K', peakNm: bb.peakNm, expectedNm: 2897771.955 / 5800 });
  sandboxChecks.push({ check: 'Sandbox Fotoelektrik 400nm Na', ekMax_eV: pe.maxEnergy, expected: 1239.84198 / 400 - 2.28 });
}

const missionBrokenRefs = [];
for (const [k, m] of Object.entries(MISSIONS || {})) {
  const code = m?.simCode || k;
  const found = ALL_SIMS.find(s => s.code === code);
  if (!found) missionBrokenRefs.push({ key: k, simCode: code, title: m?.title });
}

console.log('Node phase complete:', {
  fpsDivergences: fpsDivergences.length,
  boundaryErrors: boundaryErrors.length,
  unusedAnywhere: deadControlTriage.filter(x => x.status === 'UNUSED_ANYWHERE').length,
  untracked3DSims: untracked3D.length,
  rigsAudit: rigsAudit.length,
  missionBrokenRefs: missionBrokenRefs.length
});

fs.writeFileSync(path.join(OUT_DIR, 'node_deep_audit.json'), JSON.stringify({
  fpsDivergences, boundaryErrors, deadControlTriage, probeIssues, untracked3D, rigsAudit, missionBrokenRefs, sandboxChecks
}, null, 2));

// 6) Live Headless Chrome CDP Audit (fast with explicit timeouts)
const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2'
};
const server = http.createServer((req, res) => {
  const urlPath = decodeURIComponent(req.url.split('?')[0]);
  const rel = urlPath === '/' ? 'index.html' : urlPath.replace(/^\/+/, '');
  const full = path.resolve(ROOT, rel);
  if (!full.startsWith(ROOT) || !fs.existsSync(full) || fs.statSync(full).isDirectory()) {
    res.writeHead(404); res.end('Not found'); return;
  }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(full)] || 'application/octet-stream' });
  fs.createReadStream(full).pipe(res);
});
await new Promise(r => server.listen(0, '127.0.0.1', 511, r));
const port = server.address().port;
const baseUrl = `http://127.0.0.1:${port}`;

const userDataDir = `/tmp/agy_chrome_deep_${Date.now()}`;
const chromeProc = spawn(CHROME, [
  '--headless=new', '--no-sandbox', '--disable-gpu-sandbox',
  '--disable-background-timer-throttling', '--disable-renderer-backgrounding',
  '--use-gl=angle', '--use-angle=swiftshader', '--enable-webgl',
  '--ignore-gpu-blocklist', '--window-size=1440,900',
  '--remote-debugging-port=0', `--user-data-dir=${userDataDir}`, 'about:blank'
], { stdio: ['ignore', 'pipe', 'pipe'] });

let wsEndpoint = null;
await new Promise((resolve, reject) => {
  const t0 = setTimeout(() => reject(new Error('CDP timeout')), 15000);
  chromeProc.stderr.on('data', d => {
    const m = d.toString().match(/DevTools listening on (ws:\/\/[^\s]+)/);
    if (m && !wsEndpoint) { wsEndpoint = m[1]; clearTimeout(t0); resolve(); }
  });
});
const listRes = await fetch(wsEndpoint.replace('ws://', 'http://').replace(/\/devtools\/browser\/.*/, '/json/list'));
const pageTarget = (await listRes.json()).find(t => t.type === 'page');
const ws = new WebSocket(pageTarget.webSocketDebuggerUrl);
await new Promise(r => ws.addEventListener('open', r));

let msgId = 0;
const pending = new Map();
ws.addEventListener('message', ev => {
  const d = JSON.parse(ev.data);
  if (d.id && pending.has(d.id)) {
    const { res, rej } = pending.get(d.id);
    pending.delete(d.id);
    d.error ? rej(new Error(d.error.message)) : res(d.result);
  }
});
const cdp = (method, params = {}) => Promise.race([
  new Promise((res, rej) => {
    const id = ++msgId;
    pending.set(id, { res, rej });
    ws.send(JSON.stringify({ id, method, params }));
  }),
  new Promise((_, rej) => setTimeout(() => rej(new Error(`CDP timeout: ${method}`)), 30000))
]);
const evalJS = async (expression) => {
  const r = await cdp('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.text);
  return r.result?.value;
};

await cdp('Page.enable');
await cdp('Runtime.enable');
await cdp('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
await cdp('Page.navigate', { url: `${baseUrl}/index.html?sim=F%C4%B0Z.9.1.1` });
await new Promise(r => setTimeout(r, 2500));

const live2DLabelAudit = await evalJS(`(async () => {
  const { ALL_SIMS } = await import('/src/sims/index.js');
  const { LabCanvas2D } = await import('/src/core/canvas2d.js');
  const labelAudit = [];
  const offCanvas = document.createElement('canvas');
  offCanvas.width = 960; offCanvas.height = 600;
  const lab = new LabCanvas2D(offCanvas);
  lab.resize = () => {};
  lab.cssW = 960; lab.cssH = 600;

  for (let i = 0; i < ALL_SIMS.length; i++) {
    const sim = ALL_SIMS[i];
    const simId = 'SIM_' + String(i + 1).padStart(3, '0');
    const defaults = Object.fromEntries((sim.controls || []).map(c => [c.id, c.default]));
    const st = { t: 0.4, syncUI(){}, ...defaults };
    sim.init?.(st);
    for (let f = 0; f < 24; f++) { st.t += 1/60; sim.update?.(st, 1/60); }
    lab.beginFrame();
    try {
      sim.render2D?.(lab, st);
      lab.endFrame();
    } catch (e) {
      labelAudit.push({ simId, code: sim.code, renderError: e.message });
      continue;
    }
    const labels = (lab._labels || []).map(lb => {
      const p = lab.toScreen ? lab.toScreen(lb.x, lb.y) : { x: lb.x, y: lb.y };
      const w = (String(lb.text || '').length * 7.2 + 14);
      const h = 22;
      return { text: String(lb.text || ''), sx: p.x, sy: p.y, x0: p.x - w/2, y0: p.y - h/2, x1: p.x + w/2, y1: p.y + h/2 };
    });
    const outOfBounds = labels.filter(b => b.x1 < 0 || b.x0 > 960 || b.y1 < 0 || b.y0 > 600).map(b => b.text);
    if (outOfBounds.length) {
      labelAudit.push({ simId, code: sim.code, totalLabels: labels.length, outOfBounds });
    }
  }
  return { totalChecked: ALL_SIMS.length, labelIssues: labelAudit };
})()`);

// 3D frame benchmark using real app navigation on 6 representative scenes + LAB3D-HOME
const sampleCodes = ['FİZ.9.2.4', 'FİZ.11.2.5', 'FİZ.11.2.9', 'FİZ.12.1.6', 'FİZ.12.4.7', 'LAB3D-HOME'];
const threePerf = [];
for (const code of sampleCodes) {
  const url = code === 'LAB3D-HOME'
    ? `${baseUrl}/index.html`
    : `${baseUrl}/index.html?sim=${encodeURIComponent(code)}&view=3d`;
  await cdp('Page.navigate', { url });
  await new Promise(r => setTimeout(r, 900));
  const stats = await evalJS(`(async () => {
    const start = performance.now();
    let frames = 0;
    await Promise.race([
      new Promise(res => {
        function step() {
          frames++;
          if (frames >= 12) res();
          else requestAnimationFrame(step);
        }
        requestAnimationFrame(step);
      }),
      new Promise(res => setTimeout(res, 1500))
    ]);
    const elapsed = performance.now() - start;
    return {
      frames,
      elapsedMs: Number(elapsed.toFixed(1)),
      fps: frames > 0 ? Number((frames / (elapsed / 1000)).toFixed(1)) : 0,
      avgFrameMs: frames > 0 ? Number((elapsed / frames).toFixed(2)) : null
    };
  })()`);
  threePerf.push({ code, ...stats });
}

ws.close();
chromeProc.kill('SIGKILL');
server.close();
try { fs.rmSync(userDataDir, { recursive: true, force: true }); } catch {}

const summary = {
  generatedAt: new Date().toISOString(),
  totalCurriculumSims: ALL_SIMS.length,
  fpsDivergences,
  boundaryErrors,
  deadControlTriageCount: {
    unusedAnywhere: deadControlTriage.filter(x => x.status === 'UNUSED_ANYWHERE').length,
    visualOrModeOnly: deadControlTriage.filter(x => x.status === 'VISUAL_OR_MODE_ONLY').length
  },
  deadControlTriage,
  probeIssues,
  untracked3D,
  rigsAudit,
  missionBrokenRefs,
  sandboxChecks,
  live2DLabelAudit,
  threePerf
};

fs.writeFileSync(path.join(OUT_DIR, 'deep_116_audit.json'), JSON.stringify(summary, null, 2));
console.log(JSON.stringify({
  fpsDivergences,
  boundaryErrors,
  unusedAnywhere: summary.deadControlTriageCount.unusedAnywhere,
  unusedItems: deadControlTriage.filter(x => x.status === 'UNUSED_ANYWHERE'),
  probeIssues,
  untracked3DCount: untracked3D.length,
  untracked3D: untracked3D.slice(0, 15),
  rigsAudit,
  missionBrokenRefs,
  sandboxChecks,
  labelIssues: live2DLabelAudit.labelIssues,
  threePerf
}, null, 2));
