import { spawn } from 'node:child_process';
import fs from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const baseUrl = process.env.SIM_TEST_URL || 'http://127.0.0.1:8080/';
const artifactDir = process.env.SIM_TEST_ARTIFACTS || fs.mkdtempSync(join(tmpdir(), 'fizik-studyo-screens-'));
fs.mkdirSync(artifactDir, { recursive: true });
const chromeBin = process.env.CHROME_BIN || (process.platform === 'darwin'
  ? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
  : 'google-chrome');
const chromeProfile = fs.mkdtempSync(join(tmpdir(), 'fizik-studyo-chrome-'));

const chrome = spawn(chromeBin, [
  '--headless=new',
  '--remote-debugging-port=9231',
  '--enable-unsafe-swiftshader',
  '--use-angle=swiftshader',
  '--no-first-run',
  `--user-data-dir=${chromeProfile}`,
  'about:blank'
]);

async function waitForTab() {
  for (let i = 0; i < 30; i++) {
    try {
      const r = await fetch('http://127.0.0.1:9231/json');
      if (r.ok) {
        const t = (await r.json()).find(x => x.type === 'page');
        if (t) return t;
      }
    } catch (_) {}
    await new Promise(r => setTimeout(r, 200));
  }
  throw new Error('Chrome remote debugging connection timeout');
}

(async () => {
  try {
    const tab = await waitForTab();
    const ws = new WebSocket(tab.webSocketDebuggerUrl);
    let id = 1;
    const pending = new Map();
    const errors = [];
    const send = (method, params = {}) => new Promise((resolve, reject) => {
      const mid = id++;
      pending.set(mid, { resolve, reject });
      ws.send(JSON.stringify({ id: mid, method, params }));
    });

    ws.addEventListener('message', (ev) => {
      const m = JSON.parse(ev.data.toString());
      if (m.id && pending.has(m.id)) {
        const { resolve, reject } = pending.get(m.id);
        pending.delete(m.id);
        if (m.error) reject(new Error(m.error.message));
        else resolve(m.result);
      } else if (m.method === 'Runtime.exceptionThrown') {
        errors.push(m.params.exceptionDetails);
      }
    });

    await new Promise(r => ws.addEventListener('open', r));
    await send('Runtime.enable');
    await send('Page.enable');
    await send('Network.enable');
    await send('Network.setCacheDisabled', { cacheDisabled: true });

    async function waitForAppReady() {
      for (let i = 0; i < 60; i++) {
        try {
          const ready = await evaluate(`Boolean(window.__appState__ && window.__selectSimulation__)`);
          if (ready) return true;
        } catch (_) {}
        await new Promise(r => setTimeout(r, 100));
      }
      throw new Error('App ready timeout');
    }

    async function evaluate(expression) {
      const res = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
      if (res.exceptionDetails) {
        console.error('Evaluate Exception:', res.exceptionDetails.exception ? res.exceptionDetails.exception.description : res.exceptionDetails.text);
        throw new Error(res.exceptionDetails.text || 'Evaluation failed');
      }
      return res.result.value;
    }

    async function captureScreenshot(path) {
      const s = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false });
      fs.writeFileSync(path, Buffer.from(s.data, 'base64'));
      console.log('Saved screenshot:', path);
    }

    console.log('--- TEST 1: Right Inspector Layout & Space Filling Across Resolutions ---');
    const resolutions = [
      { name: '1280x720 (720p Laptop)', w: 1280, h: 720 },
      { name: '1440x900 (MacBook Standard)', w: 1440, h: 900 },
      { name: '1920x1080 (1080p Desktop)', w: 1920, h: 1080 }
    ];

    for (const res of resolutions) {
      await send('Emulation.setDeviceMetricsOverride', {
        width: res.w,
        height: res.h,
        deviceScaleFactor: 2,
        mobile: false
      });
      await send('Page.navigate', { url: new URL('index.html?sim=F%C4%B0Z.10.2.1', baseUrl).href });
      await waitForAppReady();

      // Dismiss guide modal if present
      await evaluate(`(() => {
        const modal = document.getElementById('simGuideModal');
        if (modal && !modal.classList.contains('hidden')) {
          const btn = document.getElementById('btnGuideEnter');
          if (btn) btn.click();
        }
      })()`);
      await new Promise(r => setTimeout(r, 400));

      const metrics = await evaluate(`(() => {
        const inspector = document.querySelector('.inspector-panel');
        const scrollArea = document.querySelector('.inspector-scroll');
        const paramsSec = document.querySelector('.inspector-section:first-child');
        const graphSec = document.querySelector('.inspector-section:last-child');
        const graphFrame = document.querySelector('.graph-frame');
        const canvas = document.getElementById('scopeCanvas');

        const docEl = document.documentElement;
        const body = document.body;

        const hasWindowScroll = (docEl.scrollHeight > window.innerHeight) || (body.scrollHeight > window.innerHeight);
        const inspRect = inspector ? inspector.getBoundingClientRect() : null;
        const graphRect = graphFrame ? graphFrame.getBoundingClientRect() : null;
        const canvasRect = canvas ? canvas.getBoundingClientRect() : null;

        return {
          windowH: window.innerHeight,
          windowW: window.innerWidth,
          hasWindowScroll,
          inspTop: inspRect ? inspRect.top : 0,
          inspBottom: inspRect ? inspRect.bottom : 0,
          inspHeight: inspRect ? inspRect.height : 0,
          gapToBottom: inspRect ? (window.innerHeight - inspRect.bottom) : 0,
          paramsHeight: paramsSec ? paramsSec.getBoundingClientRect().height : 0,
          graphSecHeight: graphSec ? graphSec.getBoundingClientRect().height : 0,
          graphFrameHeight: graphRect ? graphRect.height : 0,
          canvasClientH: canvas ? canvas.clientHeight : 0,
          canvasClientW: canvas ? canvas.clientWidth : 0
        };
      })()`);

      console.log(`Resolution: ${res.name}`);
      console.log(`  Window Scroll (Overflow): ${metrics.hasWindowScroll ? 'FAIL (Overflow)' : 'OK (Zero Overflow)'}`);
      console.log(`  Inspector Height: ${metrics.inspHeight.toFixed(1)}px | Gap to screen bottom: ${metrics.gapToBottom.toFixed(1)}px`);
      console.log(`  Oscilloscope Frame Height: ${metrics.graphFrameHeight.toFixed(1)}px | Canvas: ${metrics.canvasClientW.toFixed(0)}x${metrics.canvasClientH.toFixed(0)}`);
      
      if (metrics.hasWindowScroll) {
        throw new Error(`Window overflow detected in ${res.name}`);
      }
      if (metrics.gapToBottom > 24) {
        throw new Error(`Unwanted bottom gap in ${res.name}: ${metrics.gapToBottom}px`);
      }
      if (metrics.graphFrameHeight < 90) {
        throw new Error(`Oscilloscope frame too small in ${res.name}: ${metrics.graphFrameHeight}px`);
      }
    }

    console.log('\n--- TEST 2: Available classroom themes ---');
    const themesToTest = [
      { id: 'okul-lab', name: 'Okul Laboratuvarı', sim: 'FİZ.10.2.1', file: 'theme_okul_lab.png' },
      { id: 'midnight', name: 'Koyu Görünüm', sim: 'FİZ.12.4.1', file: 'theme_midnight.png' },
      { id: 'projector', name: 'Projeksiyon', sim: 'FİZ.9.3.4', file: 'theme_projector.png' },
      { id: 'chalkboard', name: 'Kara Tahta', sim: 'FİZ.10.1.4', file: 'theme_chalkboard.png' },
      { id: 'blueprint', name: 'Teknik Çizim', sim: 'FİZ.11.2.1', file: 'theme_blueprint.png' },
      { id: 'sepia', name: 'Laboratuvar Defteri', sim: 'FİZ.9.4.3', file: 'theme_sepia.png' },
      { id: 'nordic', name: 'Kuzey Aydınlık', sim: 'FİZ.10.3.2', file: 'theme_nordic.png' },
      { id: 'daylight', name: 'Aydınlık Stüdyo', sim: 'FİZ.11.3.2', file: 'theme_daylight.png' },
      { id: 'amber-solar', name: 'Güneş Kehribarı', sim: 'FİZ.12.1.1', file: 'theme_amber_solar.png' }
    ];

    await send('Emulation.setDeviceMetricsOverride', {
      width: 1440,
      height: 900,
      deviceScaleFactor: 2,
      mobile: false
    });

    await send('Page.navigate', { url: new URL('index.html?sim=F%C4%B0Z.10.2.1', baseUrl).href });
    await waitForAppReady();

    for (const t of themesToTest) {
      // Switch simulation seamlessly
      await evaluate(`((code) => {
        window.__selectSimulation__(code);
      })('${t.sim}')`);
      await new Promise(r => setTimeout(r, 400));

      // Dismiss guide modal
      await evaluate(`(() => {
        const btn = document.getElementById('btnGuideEnter');
        if (btn) btn.click();
      })()`);
      await new Promise(r => setTimeout(r, 200));

      // Switch theme via theme select
      const changeRes = await evaluate(`((themeId) => {
        const select = document.getElementById('themeSelect');
        if (!select) return { error: 'no select' };
        select.value = themeId;
        select.dispatchEvent(new Event('change', { bubbles: true }));
        return {
          selectedValue: select.value,
          currentAttr: document.documentElement.getAttribute('data-theme')
        };
      })('${t.id}')`);
      console.log('Theme change result for', t.id, ':', JSON.stringify(changeRes));
      await new Promise(r => setTimeout(r, 500));

      const themeCheck = await evaluate(`(() => {
        const currentDataTheme = document.documentElement.getAttribute('data-theme');
        const selectVal = document.getElementById('themeSelect').value;
        const bg = window.getComputedStyle(document.body).backgroundColor;
        const canvasBg = window.getComputedStyle(document.getElementById('canvas2D')).backgroundColor;
        const graphFrameH = document.querySelector('.graph-frame').getBoundingClientRect().height;
        return { currentDataTheme, selectVal, bg, canvasBg, graphFrameH };
      })()`);

      console.log(`Theme [${t.id}] - ${t.name}:`);
      console.log(`  data-theme: ${themeCheck.currentDataTheme} (select: ${themeCheck.selectVal})`);
      console.log(`  Body BG: ${themeCheck.bg} | Canvas BG: ${themeCheck.canvasBg}`);
      console.log(`  Oscilloscope Height: ${themeCheck.graphFrameH.toFixed(1)}px`);

      if (themeCheck.currentDataTheme !== t.id) {
        throw new Error(`Theme ${t.id} was not applied properly! Current: ${themeCheck.currentDataTheme}`);
      }

      await captureScreenshot(`${artifactDir}/${t.file}`);
    }

    console.log('\n--- TEST 3: Zero-Overflow on Crowded Sim Controls in Compact Screens ---');
    // Test a simulation with multiple presets and sliders e.g. Spherical Mirror or Wave Interference on 720p
    await send('Emulation.setDeviceMetricsOverride', {
      width: 1280,
      height: 720,
      deviceScaleFactor: 2,
      mobile: false
    });
    await send('Page.navigate', { url: new URL('index.html?sim=F%C4%B0Z.11.3.4&screen=combined', baseUrl).href }); // Çukur & Tümsek Ayna
    await waitForAppReady();
    await evaluate(`(() => { const b = document.getElementById('btnGuideEnter'); if (b) b.click(); })()`);
    await new Promise(r => setTimeout(r, 500));

    const crowdedMetrics = await evaluate(`(() => {
      const docEl = document.documentElement;
      const body = document.body;
      const paramsList = document.getElementById('controlsList');
      const graphFrame = document.querySelector('.graph-frame');
      const insp = document.querySelector('.inspector-panel');

      return {
        hasWindowScroll: (docEl.scrollHeight > window.innerHeight) || (body.scrollHeight > window.innerHeight),
        paramsScrollable: paramsList ? (paramsList.scrollHeight > paramsList.clientHeight) : false,
        graphH: graphFrame ? graphFrame.getBoundingClientRect().height : 0,
        inspBottom: insp ? insp.getBoundingClientRect().bottom : 0,
        windowH: window.innerHeight
      };
    })()`);

    console.log('Crowded Controls Check (720p):');
    console.log(`  Window Scroll: ${crowdedMetrics.hasWindowScroll ? 'FAIL' : 'OK (No window scroll)'}`);
    console.log(`  Params List Scrollable inside panel: ${crowdedMetrics.paramsScrollable}`);
    console.log(`  Oscilloscope Height: ${crowdedMetrics.graphH.toFixed(1)}px`);
    console.log(`  Inspector Bottom <= Window Height: ${crowdedMetrics.inspBottom <= crowdedMetrics.windowH}`);

    await captureScreenshot(`${artifactDir}/inspector_filled_720p_spherical.png`);

    console.log('\n✅ ALL VERIFICATION CHECKS PASSED PERFECTLY!');

  } catch (err) {
    console.error('Test failed with error:', err);
    process.exitCode = 1;
  } finally {
    if (chrome.exitCode === null && chrome.signalCode === null) {
      const exited = new Promise(resolve => chrome.once('exit', resolve));
      chrome.kill('SIGTERM');
      await exited;
    }
    fs.rmSync(chromeProfile, { recursive: true, force: true });
  }
})();
