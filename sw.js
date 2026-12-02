// Keep the app shell, modules and classroom assets together for offline use.
const scope = self.registration.scope;
const cachePrefix = `tymm-fizik:${scope}:`;
const cacheName = `${cachePrefix}8.12.0`;
const OFFLINE_FILES = [
  './',
  './index.html',
  './manifest.webmanifest',
  './css/studio.css',
  './vendor/app-bundle.js',
  './vendor/three-lab-bundle.js',
  './vendor/katex.min.js',
  './vendor/katex.min.css',
  './src/core/app.js',
  './src/core/engine3d.js',
  './src/core/canvas2d.js',
  './src/core/math.js',
  './src/core/oscilloscope.js',
  './src/core/lab_tools.js',
  './src/core/studio_features.js',
  './src/core/advanced_features.js',
  './src/core/extra_lab_tools.js',
  './src/core/lab3d_home.js',
  './src/core/rigs3d_registry.js',
  './src/core/rigs3d_helpers.js',
  './src/core/rigs3d_g9.js',
  './src/core/rigs3d_g10.js',
  './src/core/rigs3d_g11.js',
  './src/core/rigs3d_g12.js',
  './src/sims/index.js',
  './assets/ataturk_portre.jpg',
  './src/core/school_lab_scene.js',
  './src/core/ataturk_portrait_data.js',
  './src/core/ekin_portrait_data.js',
  './src/core/audio_fx.js',
  './src/core/sandbox_lab.js',
  './src/core/sandbox_apparatus.js',
  './src/core/sandbox_experiments.js',
  './src/core/sandbox_save.js',
  './src/core/sandbox_heat.js',
  './css/sandbox.css',
  './css/sandbox_circuit.css',
  './src/core/socratic_missions.js',
  './src/core/companion_ekin_fiz.js',
  './src/core/home_hero_sim.js',
  './src/core/qr.js',
  './src/core/rigs3d_mechanics_fluids.js',
  './src/core/rigs3d_em_optics_modern.js',
  './src/sims/grade9/index.js',
  './src/sims/grade9/vectors_motion.js',
  './src/sims/grade9/fluids.js',
  './src/sims/grade9/heat_science.js',
  './src/sims/grade9/extra_tymm.js',
  './src/sims/grade10/index.js',
  './src/sims/grade10/kinematics.js',
  './src/sims/grade10/projectiles.js',
  './src/sims/grade10/energy.js',
  './src/sims/grade10/electricity.js',
  './src/sims/grade10/waves.js',
  './src/sims/grade10/extra_tymm.js',
  './src/sims/grade11/index.js',
  './src/sims/grade11/dynamics.js',
  './src/sims/grade11/electromagnetism.js',
  './src/sims/grade11/optics.js',
  './src/sims/grade11/extra_tymm_a.js',
  './src/sims/grade11/extra_tymm_b.js',
  './src/sims/grade12/index.js',
  './src/sims/grade12/mechanics.js',
  './src/sims/grade12/shm.js',
  './src/sims/grade12/waves_em.js',
  './src/sims/grade12/modern.js',
  './src/sims/grade12/extra_tymm.js',
  './assets/icon_app.svg',
  './assets/ekin_cutout.png',
  './assets/ekin_avatar.jpg',
  './assets/bench_oak.jpg',
  './assets/brushed_steel.jpg',
  './assets/home/cat-electricity.jpg',
  './assets/home/cat-mechanics.jpg',
  './assets/home/cat-optics.jpg',
  './assets/home/cat-waves.jpg',
  './assets/home/school-electricity.webp',
  './assets/home/school-mechanics.webp',
  './assets/home/school-optics.webp',
  './assets/home/school-waves.webp',
  './vendor/fonts/KaTeX_AMS-Regular.woff2',
  './vendor/fonts/KaTeX_Caligraphic-Bold.woff2',
  './vendor/fonts/KaTeX_Caligraphic-Regular.woff2',
  './vendor/fonts/KaTeX_Fraktur-Bold.woff2',
  './vendor/fonts/KaTeX_Fraktur-Regular.woff2',
  './vendor/fonts/KaTeX_Main-Bold.woff2',
  './vendor/fonts/KaTeX_Main-BoldItalic.woff2',
  './vendor/fonts/KaTeX_Main-Italic.woff2',
  './vendor/fonts/KaTeX_Main-Regular.woff2',
  './vendor/fonts/KaTeX_Math-BoldItalic.woff2',
  './vendor/fonts/KaTeX_Math-Italic.woff2',
  './vendor/fonts/KaTeX_SansSerif-Bold.woff2',
  './vendor/fonts/KaTeX_SansSerif-Italic.woff2',
  './vendor/fonts/KaTeX_SansSerif-Regular.woff2',
  './vendor/fonts/KaTeX_Script-Regular.woff2',
  './vendor/fonts/KaTeX_Size1-Regular.woff2',
  './vendor/fonts/KaTeX_Size2-Regular.woff2',
  './vendor/fonts/KaTeX_Size3-Regular.woff2',
  './vendor/fonts/KaTeX_Size4-Regular.woff2',
  './vendor/fonts/KaTeX_Typewriter-Regular.woff2',
];

const offlineURLs = new Set(OFFLINE_FILES.map((file) => new URL(file, scope).href));
const entryURL = new URL('index.html', scope).href;

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(cacheName);
    await cache.addAll([...offlineURLs].map((url) => new Request(url, { cache: 'reload' })));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((key) =>
      key !== cacheName && key.startsWith(cachePrefix)
    ).map((key) => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  url.search = '';
  const key = url.href;
  if (!offlineURLs.has(key)) return;

  event.respondWith((async () => {
    try {
      return await fetch(request);
    } catch {
      const cache = await caches.open(cacheName);
      return (await cache.match(request.mode === 'navigate' ? entryURL : key)) || Response.error();
    }
  })());
});
