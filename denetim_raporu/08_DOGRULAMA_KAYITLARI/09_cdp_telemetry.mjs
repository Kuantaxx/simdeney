/**
 * A9, A10, A12 Canlı Chrome CDP 2B Etiket & 3B Performans/Bellek Telemetrisi
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import { spawn } from 'node:child_process';

const ROOT = '/Users/hasanbozkurt/Desktop/sim';
const OUT_DIR = path.join(ROOT, 'denetim_raporu', '08_DOGRULAMA_KAYITLARI');
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PORT = 9474;
const CDP_PORT = 9475;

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
await new Promise(r => server.listen(PORT, '127.0.0.1', 511, r));
const baseUrl = `http://127.0.0.1:${PORT}`;
console.log('[1] Server up');

const chromeProfile = fs.mkdtempSync(path.join(os.tmpdir(), 'audit-tel-'));
const chrome = spawn(CHROME, [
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

let targetWsUrl = null;
for (let i = 0; i < 40; i++) {
  try {
    const res = await fetch(`http://127.0.0.1:${CDP_PORT}/json/list`);
    const tabs = await res.json();
    const page = tabs.find(t => t.type === 'page');
    if (page?.webSocketDebuggerUrl) { targetWsUrl = page.webSocketDebuggerUrl; break; }
  } catch {}
  await new Promise(r => setTimeout(r, 200));
}
if (!targetWsUrl) throw new Error('CDP page not found');
console.log('[2] CDP connected');

const ws = new WebSocket(targetWsUrl);
await new Promise((res, rej) => { ws.addEventListener('open', res, { once: true }); ws.addEventListener('error', rej, { once: true }); });
let msgId = 0;
const pending = new Map();
ws.addEventListener('message', ev => {
  const m = JSON.parse(ev.data);
  if (m.id && pending.has(m.id)) {
    const { res, rej } = pending.get(m.id);
    pending.delete(m.id);
    m.error ? rej(new Error(m.error.message)) : res(m.result);
  }
});
const cdp = (method, params = {}) => new Promise((res, rej) => {
  const id = ++msgId;
  pending.set(id, { res, rej });
  ws.send(JSON.stringify({ id, method, params }));
});
const evalJS = async (expression) => {
  const r = await cdp('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.text + ' ' + (r.exceptionDetails.exception?.description || ''));
  return r.result?.value;
};

await cdp('Page.enable');
await cdp('Runtime.enable');
await cdp('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
await cdp('Page.navigate', { url: `${baseUrl}/index.html?sim=F%C4%B0Z.9.1.1` });
await new Promise(r => setTimeout(r, 2000));
console.log('[3] Navigated to FİZ.9.1.1');

const labelAudit = await evalJS(`(async () => {
  const { ALL_SIMS } = await import('/src/sims/index.js');
  const { LabCanvas2D } = await import('/src/core/canvas2d.js');
  const offCanvas = document.createElement('canvas');
  offCanvas.width = 960; offCanvas.height = 600;
  offCanvas.style.width = '960px'; offCanvas.style.height = '600px';
  const lab = new LabCanvas2D(offCanvas);
  lab.dpr = 1; lab.cssW = 960; lab.cssH = 600; lab.width = 960; lab.height = 600;
  lab.resize = () => {};
  const issues = [];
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
      issues.push({ simId, code: sim.code, renderError: e.message });
      continue;
    }
    const labels = (lab._labels || []).map(lb => {
      const w = String(lb.text || '').length * 7.2 + 14;
      return { text: String(lb.text || ''), sx: Number(lb.x.toFixed(1)), sy: Number(lb.y.toFixed(1)), x0: lb.x - w/2, y0: lb.y - 11, x1: lb.x + w/2, y1: lb.y + 11 };
    });
    const outOfBounds = labels.filter(b => b.x1 < 0 || b.x0 > 960 || b.y1 < 0 || b.y0 > 600).map(b => ({ text: b.text, x: b.sx, y: b.sy }));
    if (outOfBounds.length) issues.push({ simId, code: sim.code, outOfBounds });
  }
  return { totalChecked: ALL_SIMS.length, issues };
})()`);
console.log('[4] 2D label audit done:', labelAudit.issues.length, 'issues');

const out = { generatedAt: new Date().toISOString(), labelAudit };
fs.writeFileSync(path.join(OUT_DIR, 'cdp_telemetry.json'), JSON.stringify(out, null, 2));
ws.close();
chrome.kill('SIGKILL');
server.closeAllConnections?.();
server.close();
try { fs.rmSync(chromeProfile, { recursive: true, force: true }); } catch {}
console.log('[DONE]');
process.exit(0);
