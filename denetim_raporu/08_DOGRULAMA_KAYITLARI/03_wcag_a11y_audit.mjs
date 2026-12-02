/**
 * A11 – Erişilebilirlik & Kapsayıcılık Denetim Betiği (WCAG 2.1 Kontrast, Renk Körlüğü Emülasyonu,
 * Klavye Odak, ARIA Etiketleri, 44x44px Dokunmatik Hedefler, prefers-reduced-motion)
 */
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';

const ROOT = '/Users/hasanbozkurt/Desktop/sim';
const OUT_DIR = path.join(ROOT, 'denetim_raporu');
const LOG_DIR = path.join(OUT_DIR, '08_DOGRULAMA_KAYITLARI');
const SHOT_DIR = path.join(OUT_DIR, 'simulasyonlar', 'ekran_goruntuleri');
fs.mkdirSync(LOG_DIR, { recursive: true });
fs.mkdirSync(SHOT_DIR, { recursive: true });

const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png',
  '.jpg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json'
};
const server = http.createServer((req, res) => {
  const clean = decodeURIComponent((req.url || '/').split('?')[0]);
  const full = path.resolve(ROOT, clean === '/' ? 'index.html' : clean.replace(/^\/+/, ''));
  if (!full.startsWith(ROOT) || full.startsWith(OUT_DIR) || !fs.existsSync(full) || !fs.statSync(full).isFile()) {
    res.writeHead(404); res.end(); return;
  }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(full).toLowerCase()] || 'application/octet-stream' });
  fs.createReadStream(full).pipe(res);
});
await new Promise(r => server.listen(18768, '127.0.0.1', 511, r));

const prof = fs.mkdtempSync(path.join(os.tmpdir(), 'a11y-cdp-'));
const chrome = spawn('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', [
  '--headless=new', '--remote-debugging-port=9348', '--window-size=1440,900',
  '--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--no-first-run',
  `--user-data-dir=${prof}`, 'about:blank'
], { stdio: 'ignore' });

let wsUrl;
for (let i = 0; i < 30; i++) {
  try {
    const r = await fetch('http://127.0.0.1:9348/json/list');
    const j = await r.json();
    wsUrl = j.find(x => x.type === 'page')?.webSocketDebuggerUrl;
    if (wsUrl) break;
  } catch {}
  await new Promise(r => setTimeout(r, 200));
}
const ws = new WebSocket(wsUrl);
await new Promise(r => ws.addEventListener('open', r, { once: true }));
let id = 0;
const pending = new Map();
ws.addEventListener('message', ev => {
  const m = JSON.parse(ev.data);
  if (m.id && pending.has(m.id)) {
    const p = pending.get(m.id); pending.delete(m.id);
    m.error ? p.reject(new Error(m.error.message)) : p.resolve(m.result);
  }
});
const cdp = (method, params = {}) => new Promise((resolve, reject) => {
  const cur = ++id; pending.set(cur, { resolve, reject });
  ws.send(JSON.stringify({ id: cur, method, params }));
});
const evalJS = async (expression) => (await cdp('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true })).result?.value;

await cdp('Page.enable');
await cdp('Runtime.enable');
await cdp('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
await cdp('Page.navigate', { url: 'http://127.0.0.1:18768/?sim=F%C4%B0Z.9.2.4' });
await new Promise(r => setTimeout(r, 1500));

// Close any modal so main studio UI is visible
await evalJS(`(() => { window.__closeGuideModal__?.(); })()`);
await new Promise(r => setTimeout(r, 200));

// Audit across all available UI themes!
const themes = await evalJS(`Array.from(document.querySelectorAll('#themeSelect option')).map(o => o.value)`) || ['okul-lab'];

const themeContrastResults = {};
for (const th of themes) {
  await evalJS(`(async () => {
    const sel = document.getElementById('themeSelect');
    if (sel) { sel.value = ${JSON.stringify(th)}; sel.dispatchEvent(new Event('change')); }
    await new Promise(r => setTimeout(r, 150));
  })()`);

  themeContrastResults[th] = await evalJS(`(() => {
    function parseRGBA(str) {
      const m = String(str || '').match(/rgba?\\((\\d+),\\s*(\\d+),\\s*(\\d+)(?:,\\s*([\\d.]+))?\\)/);
      if (!m) return [0, 0, 0, 0];
      return [Number(m[1]), Number(m[2]), Number(m[3]), m[4] === undefined ? 1 : Number(m[4])];
    }
    function blend(fg, bg) {
      const a = fg[3] + bg[3] * (1 - fg[3]);
      if (a === 0) return [255, 255, 255, 1];
      return [
        (fg[0] * fg[3] + bg[0] * bg[3] * (1 - fg[3])) / a,
        (fg[1] * fg[3] + bg[1] * bg[3] * (1 - fg[3])) / a,
        (fg[2] * fg[3] + bg[2] * bg[3] * (1 - fg[3])) / a,
        a
      ];
    }
    function effBg(el) {
      const chain = [];
      let cur = el;
      while (cur && cur.nodeType === 1) {
        chain.unshift(parseRGBA(getComputedStyle(cur).backgroundColor));
        cur = cur.parentElement;
      }
      let acc = [245, 247, 246, 1];
      for (const c of chain) acc = blend(c, acc);
      return acc;
    }
    function lum([r, g, b]) {
      const f = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
      return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
    }
    function ratio(c1, c2) {
      const l1 = lum(c1), l2 = lum(c2);
      return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
    }

    const lowContrast = [];
    const smallTouch = [];
    const missingAria = [];

    const allVisible = Array.from(document.querySelectorAll('button, a, input, select, label, span, p, h1, h2, h3, kbd'));
    for (const el of allVisible) {
      const rect = el.getBoundingClientRect();
      if (rect.width < 2 || rect.height < 2) continue;
      const cs = getComputedStyle(el);
      if (cs.visibility === 'hidden' || cs.display === 'none' || Number(cs.opacity) < 0.1) continue;

      const tag = el.tagName.toLowerCase();
      if (['button', 'a', 'input', 'select'].includes(tag)) {
        if (rect.width < 44 || rect.height < 44) {
          smallTouch.push({
            tag, id: el.id || '', cls: el.className?.toString().slice(0, 40) || '',
            text: (el.textContent || el.getAttribute('aria-label') || '').trim().slice(0, 30),
            w: Math.round(rect.width), h: Math.round(rect.height)
          });
        }
        const accName = (el.textContent || '').trim() || el.getAttribute('aria-label') || el.getAttribute('aria-labelledby') || el.getAttribute('title');
        if (!accName && el.type !== 'range' && el.type !== 'checkbox') {
          missingAria.push({ tag, id: el.id || '', cls: el.className?.toString().slice(0, 40) || '' });
        }
        if (el.type === 'range' && !el.getAttribute('aria-label') && !el.id && !el.closest('label')) {
          missingAria.push({ tag: 'input[range]', cls: el.className?.toString().slice(0, 40) || '' });
        }
      }

      // Direct text node check
      const hasDirectText = Array.from(el.childNodes).some(n => n.nodeType === 3 && n.textContent.trim().length > 0);
      if (hasDirectText) {
        const bg = effBg(el);
        const fg = blend(parseRGBA(cs.color), bg);
        const cr = ratio(fg, bg);
        const fontSize = parseFloat(cs.fontSize);
        const bold = Number(cs.fontWeight) >= 700;
        const minReq = (fontSize >= 24 || (fontSize >= 18.66 && bold)) ? 3.0 : 4.5;
        if (cr < minReq) {
          lowContrast.push({
            tag, id: el.id || '', cls: el.className?.toString().slice(0, 40) || '',
            text: el.textContent.trim().slice(0, 35),
            contrast: Number(cr.toFixed(2)), required: minReq,
            fontSize: Math.round(fontSize * 10) / 10
          });
        }
      }
    }
    return {
      lowContrastCount: lowContrast.length,
      lowContrastSample: lowContrast.slice(0, 25),
      smallTouchCount: smallTouch.length,
      smallTouchSample: smallTouch.slice(0, 25),
      missingAriaCount: missingAria.length,
      missingAriaSample: missingAria.slice(0, 20)
    };
  })()`);
}

// Color blindness vision deficiency screenshots (A11)
for (const def of ['protanopia', 'deuteranopia', 'tritanopia']) {
  await cdp('Emulation.setEmulatedVisionDeficiency', { type: def });
  await new Promise(r => setTimeout(r, 120));
  const { data } = await cdp('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(path.join(SHOT_DIR, `A11Y_${def}.png`), Buffer.from(data, 'base64'));
}
await cdp('Emulation.setEmulatedVisionDeficiency', { type: 'none' });

// Check prefers-reduced-motion support in CSS & JS
const reducedMotionCheck = (() => {
  let cssCount = 0, jsCount = 0;
  for (const f of fs.readdirSync(path.join(ROOT, 'css')).filter(x => x.endsWith('.css'))) {
    const t = fs.readFileSync(path.join(ROOT, 'css', f), 'utf8');
    cssCount += (t.match(/prefers-reduced-motion/g) || []).length;
  }
  for (const f of fs.readdirSync(path.join(ROOT, 'src/core')).filter(x => x.endsWith('.js'))) {
    const t = fs.readFileSync(path.join(ROOT, 'src/core', f), 'utf8');
    jsCount += (t.match(/prefers-reduced-motion/g) || []).length;
  }
  return { cssOccurrences: cssCount, jsOccurrences: jsCount };
})();

ws.close();
chrome.kill('SIGKILL');
server.close();
await new Promise(r => setTimeout(r, 200));
fs.rmSync(prof, { recursive: true, force: true });

const a11yOut = { themes, themeContrastResults, reducedMotionCheck };
fs.writeFileSync(path.join(LOG_DIR, 'wcag_a11y_audit.json'), JSON.stringify(a11yOut, null, 2));
console.log('=== WCAG & ERİŞİLEBİLİRLİK ÖZETİ ===');
for (const [th, r] of Object.entries(themeContrastResults)) {
  console.log(`Tema [${th}]: Düşük Kontrast=${r.lowContrastCount}, Küçük Dokunmatik (<44px)=${r.smallTouchCount}, Eksik ARIA=${r.missingAriaCount}`);
}
console.log('prefers-reduced-motion kullanımı:', reducedMotionCheck);
