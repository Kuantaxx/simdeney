/**
 * FİZİK STÜDYO — Museum-Grade 3D Architectural Physics Laboratory Hall
 * 4 Grade Stations (9, 10, 11, 12) in a navigable Swiss Science Museum / CERN-inspired
 * architectural studio hall with procedural PBR textures, studio PMREM reflections,
 * school laboratory lighting and 3D apparatus.
 * Supports WASD/Arrow walking, drag-to-look, click-to-station, minimap teleport,
 * automatic proximity docking, and graceful 2.5D canvas fallback when WebGL is unavailable.
 */

import { buildSchoolLabInterior, createSchoolFloorTextures } from './school_lab_scene.js?v=8.5.0';

export const STATION_CONFIGS = [
  {
    grade: 9,
    title: '9. Sınıf',
    subtitle: 'Kuvvet, Akışkanlar ve Isı',
    colorHex: '#10b981',
    colorInt: 0x10b981,
    pos: { x: -6.2, z: -1.4 },
    viewPos: { x: -3.2, y: 2.35, z: 2.4 },
    lookAt: { x: -6.2, y: 1.55, z: -1.4 },
    schoolPos: { x: -4.50, z: -0.15 },
    schoolViewPos: { x: -3.15, y: 1.82, z: 2.75 },
    schoolLookAt: { x: -4.50, y: 1.25, z: -0.15 },
    schoolRotY: 0,
    schoolSignY: 2.98
  },
  {
    grade: 10,
    title: '10. Sınıf',
    subtitle: 'İvmeli Hareket, Atışlar ve Elektrik',
    colorHex: '#0ea5e9',
    colorInt: 0x0ea5e9,
    pos: { x: -5.4, z: -8.6 },
    viewPos: { x: -2.8, y: 2.35, z: -4.4 },
    lookAt: { x: -5.4, y: 1.55, z: -8.6 },
    schoolPos: { x: -2.15, z: -3.15 },
    schoolViewPos: { x: -1.45, y: 1.82, z: -0.25 },
    schoolLookAt: { x: -2.15, y: 1.25, z: -3.15 },
    schoolRotY: 0,
    schoolSignY: 3.18
  },
  {
    grade: 11,
    title: '11. Sınıf',
    subtitle: 'Dinamik, Manyetizma ve Optik',
    colorHex: '#f59e0b',
    colorInt: 0xf59e0b,
    pos: { x: 5.4, z: -8.6 },
    viewPos: { x: 2.8, y: 2.35, z: -4.4 },
    lookAt: { x: 5.4, y: 1.55, z: -8.6 },
    schoolPos: { x: 2.15, z: -3.15 },
    schoolViewPos: { x: 1.45, y: 1.82, z: -0.25 },
    schoolLookAt: { x: 2.15, y: 1.25, z: -3.15 },
    schoolRotY: 0,
    schoolSignY: 3.18
  },
  {
    grade: 12,
    title: '12. Sınıf',
    subtitle: 'Çembersel, Dalga ve Modern Fizik',
    colorHex: '#8b5cf6',
    colorInt: 0x8b5cf6,
    pos: { x: 6.2, z: -1.4 },
    viewPos: { x: 3.2, y: 2.35, z: 2.4 },
    lookAt: { x: 6.2, y: 1.55, z: -1.4 },
    schoolPos: { x: 4.50, z: -0.15 },
    schoolViewPos: { x: 3.15, y: 1.82, z: 2.75 },
    schoolLookAt: { x: 4.50, y: 1.25, z: -0.15 },
    schoolRotY: 0,
    schoolSignY: 2.98
  }
];
const STATIONS = STATION_CONFIGS;

const SPAWN_CAM = { x: 0, y: 2.9, z: 9.8, yaw: 0, pitch: -0.14 };
const SCHOOL_SPAWN_CAM = { x: 0, y: 2.38, z: 7.85, yaw: 0, pitch: -0.14 };

const LIGHTING_THEMES = {
  studio: {
    bg: 0x131926,
    fogDensity: 0.0145,
    exposure: 1.18,
    hemiSky: 0xdbeafe,
    hemiGround: 0x1e2536,
    hemiIntensity: 0.88,
    keyColor: 0xfff0d8,
    keyIntensity: 1.48,
    fillColor: 0xbcd8ff,
    fillIntensity: 0.56,
    rimColor: 0xffe4bc,
    rimIntensity: 0.42,
    skylightColor: 0xfff2dc,
    skylightEmissive: 0xffd9a0,
    skylightIntensity: 1.15,
    ceilingShell: 0x1a2232,
    pillarColor: 0x263145,
    plinthColor: 0x1f293b,
    wallShowcaseBack: 0x182234,
    wallShowcaseEmissive: 0x1e3a5f,
    wallShowcaseEmissiveInt: 0.24,
    deskFrame: 0x1b2331,
    daisColor: 0xd8e2f2,
    coneOpacity: 0.115,
    moteColor: 0xffe8b6,
    moteOpacity: 0.42,
    stationLightIntensity: 2.1,
    stationAccentIntensity: 0.9,
    minimapBg: 'rgba(19, 25, 38, 0.88)',
    minimapBorder: 'rgba(203, 213, 225, 0.32)',
    minimapCone: 'rgba(226, 232, 240, 0.24)',
    minimapPlayer: '#ffffff'
  },
  school: {
    bg: 0xd9d4cb,
    fogDensity: 0.0014,
    exposure: 1.07,
    hemiSky: 0xf4f8fc,
    hemiGround: 0x6b6155,
    hemiIntensity: 0.62,
    keyColor: 0xfff3de,
    keyIntensity: 1.85,
    fillColor: 0xd4e6f9,
    fillIntensity: 0.42,
    rimColor: 0xffe8c4,
    rimIntensity: 0.34,
    skylightColor: 0xffffff,
    skylightEmissive: 0xf8fafc,
    skylightIntensity: 1.38,
    ceilingShell: 0xf1f5f9,
    pillarColor: 0xe2e8f0,
    plinthColor: 0xdbe2ea,
    wallShowcaseBack: 0xf8fafc,
    wallShowcaseEmissive: 0xe2e8f0,
    wallShowcaseEmissiveInt: 0.18,
    deskFrame: 0x242930,
    daisColor: 0xdbe2ea,
    coneOpacity: 0.020,
    moteColor: 0xfff8e6,
    moteOpacity: 0.14,
    stationLightIntensity: 0.82,
    stationAccentIntensity: 0.10,
    minimapBg: 'rgba(246, 243, 238, 0.92)',
    minimapBorder: 'rgba(68, 64, 58, 0.24)',
    minimapCone: 'rgba(38, 42, 49, 0.18)',
    minimapPlayer: '#1f242b'
  }
};

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function seededRandom(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function configureTexture(THREE, tex, { repeatX = 1, repeatY = 1, srgb = true, anisotropy = 8 } = {}) {
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  if (srgb && THREE.SRGBColorSpace) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.anisotropy = anisotropy;
  tex.needsUpdate = true;
  return tex;
}

function drawRoundedRect(ctx, x, y, w, h, r) {
  if (typeof ctx.roundRect === 'function') {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
    return;
  }
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

/**
 * Procedural Honed Architectural Terrazzo / Slate Floor (Albedo + Roughness)
 */
function createTerrazzoTextures(THREE, maxAniso) {
  const size = 512;

  const cMap = document.createElement('canvas');
  cMap.width = size;
  cMap.height = size;
  const ctx = cMap.getContext('2d');

  const cRough = document.createElement('canvas');
  cRough.width = size;
  cRough.height = size;
  const rctx = cRough.getContext('2d');

  // Base honed stone tone
  ctx.fillStyle = '#1b2332';
  ctx.fillRect(0, 0, size, size);

  rctx.fillStyle = '#585858';
  rctx.fillRect(0, 0, size, size);

  const rand = seededRandom(9017);

  // Subtle mineral clouding
  for (let i = 0; i < 42; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const rad = 28 + rand() * 78;
    const g = ctx.createRadialGradient(x, y, 2, x, y, rad);
    const alpha = 0.055;
    g.addColorStop(0, `rgba(148,163,184,${alpha})`);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }

  // Fine mineral terrazzo aggregate chips
  const chipPalette = ['#283449', '#324159', '#141b28', '#475569', '#5a4d3c', '#1e293b'];

  for (let i = 0; i < 1650; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const w = 1.6 + rand() * 5.2;
    const h = 1.2 + rand() * 3.8;
    const ang = rand() * Math.PI;
    const col = chipPalette[Math.floor(rand() * chipPalette.length)];

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(ang);
    ctx.fillStyle = col;
    ctx.globalAlpha = 0.45 + rand() * 0.45;
    ctx.beginPath();
    ctx.moveTo(-w * 0.5, -h * 0.3);
    ctx.lineTo(w * 0.45, -h * 0.5);
    ctx.lineTo(w * 0.5, h * 0.4);
    ctx.lineTo(-w * 0.35, h * 0.5);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Slightly glossier polished stone chips in roughness map
    const shade = Math.round(52 + rand() * 56);
    rctx.fillStyle = `rgb(${shade},${shade},${shade})`;
    rctx.fillRect(x - w * 0.35, y - h * 0.35, w * 0.7, h * 0.7);
  }

  // Architectural honed slab tile seams (2x2 slabs per tile)
  const step = size / 2;
  ctx.strokeStyle = 'rgba(10, 14, 22, 0.55)';
  ctx.lineWidth = 2;
  rctx.strokeStyle = '#c8c8c8'; // Grout seams are rougher
  rctx.lineWidth = 3;

  for (let i = 0; i <= 2; i++) {
    const p = i * step;
    ctx.beginPath();
    ctx.moveTo(p, 0);
    ctx.lineTo(p, size);
    ctx.moveTo(0, p);
    ctx.lineTo(size, p);
    ctx.stroke();

    rctx.beginPath();
    rctx.moveTo(p, 0);
    rctx.lineTo(p, size);
    rctx.moveTo(0, p);
    rctx.lineTo(size, p);
    rctx.stroke();
  }

  // Hairline light chamfer highlight next to seams
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.12)';
  ctx.lineWidth = 1;
  for (let i = 0; i < 2; i++) {
    const p = i * step + 2;
    ctx.beginPath();
    ctx.moveTo(p, 0);
    ctx.lineTo(p, size);
    ctx.moveTo(0, p);
    ctx.lineTo(size, p);
    ctx.stroke();
  }

  const map = configureTexture(THREE, new THREE.CanvasTexture(cMap), {
    repeatX: 7,
    repeatY: 7,
    srgb: true,
    anisotropy: maxAniso
  });
  const roughnessMap = configureTexture(THREE, new THREE.CanvasTexture(cRough), {
    repeatX: 7,
    repeatY: 7,
    srgb: false,
    anisotropy: maxAniso
  });
  return { map, roughnessMap };
}

/**
 * Procedural Warm Walnut / Architectural Oak Wood-Grain Texture (Albedo + Roughness)
 */
function createWalnutTextures(THREE, maxAniso) {
  const w = 512;
  const h = 512;
  const cMap = document.createElement('canvas');
  cMap.width = w;
  cMap.height = h;
  const ctx = cMap.getContext('2d');

  const cRough = document.createElement('canvas');
  cRough.width = w;
  cRough.height = h;
  const rctx = cRough.getContext('2d');

  // Rich warm walnut base gradient
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, '#5a3a24');
  grad.addColorStop(0.35, '#4c301d');
  grad.addColorStop(0.7, '#634129');
  grad.addColorStop(1, '#492d1b');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  rctx.fillStyle = '#787878';
  rctx.fillRect(0, 0, w, h);

  const rand = seededRandom(7731);

  // Subtle plank bands
  const planks = 4;
  const plankH = h / planks;
  for (let p = 0; p < planks; p++) {
    const y0 = p * plankH;
    const toneShift = (rand() - 0.5) * 16;
    ctx.fillStyle = toneShift > 0
      ? `rgba(210, 155, 105, ${Math.abs(toneShift) / 220})`
      : `rgba(22, 12, 6, ${Math.abs(toneShift) / 140})`;
    ctx.fillRect(0, y0, w, plankH);

    // Organic horizontal wood fibers
    for (let i = 0; i < 68; i++) {
      const fy = y0 + rand() * plankH;
      const amp = 1.5 + rand() * 5.5;
      const freq = 0.008 + rand() * 0.015;
      const phase = rand() * Math.PI * 2;
      const isDark = rand() > 0.35;

      ctx.strokeStyle = isDark
        ? `rgba(34, 19, 10, ${0.14 + rand() * 0.22})`
        : `rgba(176, 122, 78, ${0.09 + rand() * 0.14})`;
      ctx.lineWidth = 0.8 + rand() * 2.1;
      ctx.beginPath();
      for (let x = 0; x <= w; x += 16) {
        const y = fy + Math.sin(x * freq + phase) * amp;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();

      const rv = isDark ? 142 : 98;
      rctx.strokeStyle = `rgba(${rv},${rv},${rv},0.28)`;
      rctx.lineWidth = 1.4;
      rctx.beginPath();
      rctx.moveTo(0, fy);
      rctx.lineTo(w, fy);
      rctx.stroke();
    }

    // Subtle plank join seam
    ctx.fillStyle = 'rgba(24, 14, 7, 0.38)';
    ctx.fillRect(0, y0, w, 1.5);
    rctx.fillStyle = '#b4b4b4';
    rctx.fillRect(0, y0, w, 2);
  }

  const map = configureTexture(THREE, new THREE.CanvasTexture(cMap), {
    repeatX: 1,
    repeatY: 1,
    srgb: true,
    anisotropy: maxAniso
  });
  const roughnessMap = configureTexture(THREE, new THREE.CanvasTexture(cRough), {
    repeatX: 1,
    repeatY: 1,
    srgb: false,
    anisotropy: maxAniso
  });
  return { map, roughnessMap };
}

/**
 * Procedural Brushed Anodized Metal Texture
 */
function createBrushedMetalTexture(THREE, baseHex, maxAniso) {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, size, size);

  const rand = seededRandom(5521);
  for (let i = 0; i < 420; i++) {
    const y = rand() * size;
    const light = rand() > 0.5;
    ctx.fillStyle = light
      ? `rgba(255,255,255,${0.025 + rand() * 0.045})`
      : `rgba(0,0,0,${0.03 + rand() * 0.05})`;
    ctx.fillRect(0, y, size, 1);
  }
  return configureTexture(THREE, new THREE.CanvasTexture(c), {
    repeatX: 2,
    repeatY: 2,
    srgb: true,
    anisotropy: maxAniso
  });
}

/**
 * Procedural Acoustic Wood-Slat Architectural Wall Panel Texture
 */
function createAcousticSlatTexture(THREE, maxAniso) {
  const w = 512;
  const h = 512;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');

  // Dark acoustic felt backing
  ctx.fillStyle = '#0f141e';
  ctx.fillRect(0, 0, w, h);

  const slatCount = 16;
  const pitch = w / slatCount;
  const slatW = pitch * 0.64;
  const rand = seededRandom(8081);

  for (let i = 0; i < slatCount; i++) {
    const x = i * pitch + (pitch - slatW) * 0.5;
    const g = ctx.createLinearGradient(x, 0, x + slatW, 0);
    g.addColorStop(0, '#4f3827');
    g.addColorStop(0.22, '#624631');
    g.addColorStop(0.85, '#473222');
    g.addColorStop(1, '#2b1d13');
    ctx.fillStyle = g;
    ctx.fillRect(x, 0, slatW, h);

    // Fine vertical wood grain lines per slat
    for (let k = 0; k < 6; k++) {
      const gx = x + 2 + rand() * (slatW - 4);
      ctx.fillStyle = 'rgba(18, 10, 5, 0.24)';
      ctx.fillRect(gx, 0, 1, h);
    }
  }

  // Subtle horizontal architectural shadow reveal
  ctx.fillStyle = 'rgba(6, 9, 15, 0.55)';
  ctx.fillRect(0, h * 0.5 - 2, w, 4);

  return configureTexture(THREE, new THREE.CanvasTexture(c), {
    repeatX: 2,
    repeatY: 1,
    srgb: true,
    anisotropy: maxAniso
  });
}

/**
 * Soft Vertical Gradient Texture for Volumetric Spotlight Cones
 */
function createSpotlightConeTexture(THREE) {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 256;
  const ctx = c.getContext('2d');
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0.0, 'rgba(255, 246, 228, 0.85)');
  grad.addColorStop(0.25, 'rgba(255, 246, 228, 0.36)');
  grad.addColorStop(0.7, 'rgba(255, 246, 228, 0.09)');
  grad.addColorStop(1.0, 'rgba(255, 246, 228, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 256);

  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  return tex;
}

/**
 * Soft Radial Sprite Texture for Ambient Floating Dust Motes
 */
function createDustSpriteTexture(THREE) {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 30);
  g.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
  g.addColorStop(0.35, 'rgba(255, 248, 232, 0.45)');
  g.addColorStop(1, 'rgba(255, 248, 232, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);

  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  return tex;
}

/**
 * Procedural Studio Environment Map (Equirectangular -> PMREM)
 */
function createStudioEnvMap(THREE, renderer, mode) {
  if (!THREE.PMREMGenerator || !THREE.EquirectangularReflectionMapping) return null;
  const isSchool = mode === 'school';
  const w = isSchool ? 1024 : 512;
  const h = isSchool ? 512 : 256;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');

  // Base architectural studio gradient (ceiling -> horizon -> floor)
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  if (isSchool) {
    // High-dynamic-contrast Nordic daylight architectural lab interior dome
    // Deeper slate/shadow band at mid-horizon gives brass, copper, steel & flint glass authentic specular roll-off
    bg.addColorStop(0.0, '#d8d0c5');
    bg.addColorStop(0.18, '#c8bfb2');
    bg.addColorStop(0.36, '#8e867c');
    bg.addColorStop(0.47, '#544f4a');
    bg.addColorStop(0.52, '#69625a');
    bg.addColorStop(0.62, '#9e958a');
    bg.addColorStop(0.82, '#b9b0a4');
    bg.addColorStop(1.0, '#c6beb2');
  } else {
    bg.addColorStop(0.0, '#364359');
    bg.addColorStop(0.22, '#222c3f');
    bg.addColorStop(0.48, '#172030');
    bg.addColorStop(0.54, '#111724');
    bg.addColorStop(1.0, '#0c101a');
  }
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  if (isSchool) {
    // 1. Warm 3500K recessed architectural linear ceiling light troughs (crisp specular highlights on top of metals)
    for (let i = 0; i < 4; i++) {
      const tx = (i + 0.5) * (w / 4);
      const glow = ctx.createRadialGradient(tx, h * 0.13, 6, tx, h * 0.13, w * 0.095);
      glow.addColorStop(0, 'rgba(255, 246, 230, 0.96)');
      glow.addColorStop(0.35, 'rgba(255, 236, 206, 0.42)');
      glow.addColorStop(1, 'rgba(255, 236, 206, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(tx - w * 0.11, 0, w * 0.22, h * 0.30);

      // Crisp bright linear luminaire core
      ctx.fillStyle = '#fff9ee';
      ctx.fillRect(tx - w * 0.068, h * 0.105, w * 0.136, h * 0.024);
      // Subtle dark recessed baffle edge
      ctx.fillStyle = 'rgba(42, 38, 34, 0.45)';
      ctx.fillRect(tx - w * 0.072, h * 0.131, w * 0.144, h * 0.006);
    }

    // 2. Tall Nordic daylight curtain-wall windows on the left (crisp sky + mullion bars reflected in glass & chrome)
    const winGlow = ctx.createRadialGradient(w * 0.24, h * 0.37, 20, w * 0.24, h * 0.37, w * 0.20);
    winGlow.addColorStop(0, 'rgba(240, 248, 255, 0.92)');
    winGlow.addColorStop(0.50, 'rgba(224, 238, 252, 0.40)');
    winGlow.addColorStop(1, 'rgba(224, 238, 252, 0)');
    ctx.fillStyle = winGlow;
    ctx.fillRect(w * 0.03, h * 0.16, w * 0.44, h * 0.42);

    for (let k = 0; k < 3; k++) {
      const wx = w * (0.08 + k * 0.112);
      const wy = h * 0.22;
      const ww = w * 0.092;
      const wh = h * 0.27;
      const paneGrad = ctx.createLinearGradient(0, wy, 0, wy + wh);
      paneGrad.addColorStop(0, '#ffffff');
      paneGrad.addColorStop(0.55, '#eef6ff');
      paneGrad.addColorStop(1, '#dce9f7');
      ctx.fillStyle = paneGrad;
      ctx.fillRect(wx, wy, ww, wh);

      // Crisp dark aluminum window mullions for realistic reflections on curved glass & brass
      ctx.fillStyle = '#2d333b';
      ctx.fillRect(wx + ww * 0.49, wy, ww * 0.03, wh);
      ctx.fillRect(wx, wy + wh * 0.48, ww, wh * 0.035);
      ctx.strokeStyle = '#232830';
      ctx.lineWidth = 3;
      ctx.strokeRect(wx, wy, ww, wh);
    }

    // 3. Subtle dark chalkboard & slate workbench reflection band at front/back horizon for crisp metallic contrast
    const darkContrastGrad = ctx.createLinearGradient(w * 0.42, 0, w * 0.58, 0);
    darkContrastGrad.addColorStop(0, 'rgba(24, 29, 36, 0)');
    darkContrastGrad.addColorStop(0.3, 'rgba(24, 29, 36, 0.72)');
    darkContrastGrad.addColorStop(0.7, 'rgba(24, 29, 36, 0.72)');
    darkContrastGrad.addColorStop(1, 'rgba(24, 29, 36, 0)');
    ctx.fillStyle = darkContrastGrad;
    ctx.fillRect(w * 0.42, h * 0.34, w * 0.16, h * 0.18);

    // 4. Warm honey-oak acoustic slatted right wall bounce with vertical slat rhythm
    const oakBounce = ctx.createLinearGradient(w * 0.58, 0, w * 0.94, 0);
    oakBounce.addColorStop(0, 'rgba(186, 132, 76, 0.0)');
    oakBounce.addColorStop(0.22, 'rgba(186, 132, 76, 0.68)');
    oakBounce.addColorStop(0.78, 'rgba(176, 122, 68, 0.62)');
    oakBounce.addColorStop(1, 'rgba(176, 122, 68, 0.0)');
    ctx.fillStyle = oakBounce;
    ctx.fillRect(w * 0.57, h * 0.24, w * 0.38, h * 0.28);

    ctx.fillStyle = 'rgba(48, 32, 18, 0.26)';
    for (let s = 0; s < 18; s++) {
      ctx.fillRect(w * (0.61 + s * 0.017), h * 0.25, 3, h * 0.26);
    }

    // 5. Subtle warm sunbeam bounce on terrazzo floor + horizon architectural highlight strip
    const floorBounce = ctx.createRadialGradient(w * 0.72, h * 0.68, 12, w * 0.72, h * 0.68, w * 0.24);
    floorBounce.addColorStop(0, 'rgba(255, 244, 224, 0.55)');
    floorBounce.addColorStop(1, 'rgba(255, 244, 224, 0)');
    ctx.fillStyle = floorBounce;
    ctx.fillRect(w * 0.46, h * 0.52, w * 0.50, h * 0.34);

    ctx.fillStyle = 'rgba(255, 250, 242, 0.28)';
    ctx.fillRect(0, h * 0.495, w, 4);
  } else {
    // Overhead skylight softboxes (warm studio 3800K / daylight 5800K)
    const skylightColor = 'rgba(255, 238, 210, 0.92)';
    for (let i = 0; i < 4; i++) {
      const sx = (i + 0.5) * (w / 4);
      const g = ctx.createRadialGradient(sx, h * 0.14, 4, sx, h * 0.14, 58);
      g.addColorStop(0, skylightColor);
      g.addColorStop(0.45, 'rgba(255,220,175,0.38)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.fillRect(sx - 64, 0, 128, h * 0.42);
    }

    // Horizon architectural rim strips for crisp metallic highlights
    ctx.fillStyle = 'rgba(186, 214, 255, 0.24)';
    ctx.fillRect(0, h * 0.45, w, 6);
    ctx.fillStyle = 'rgba(255, 214, 165, 0.22)';
    ctx.fillRect(w * 0.15, h * 0.36, w * 0.22, 10);
    ctx.fillRect(w * 0.65, h * 0.36, w * 0.22, 10);
  }

  const eqTex = new THREE.CanvasTexture(c);
  eqTex.mapping = THREE.EquirectangularReflectionMapping;
  if (THREE.SRGBColorSpace) eqTex.colorSpace = THREE.SRGBColorSpace;
  eqTex.needsUpdate = true;

  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();
  const envRT = pmrem.fromEquirectangular(eqTex);
  eqTex.dispose();
  pmrem.dispose();
  return envRT;
}

function escapeHtmlLab(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function readVisitedSimCodes() {
  try {
    const raw = typeof localStorage !== 'undefined' ? (localStorage.getItem('tymm_visited_sims_v2') ?? localStorage.getItem('tymm_visited_sims')) : null;
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? new Set(parsed.filter((c) => typeof c === 'string')) : new Set();
  } catch (_) {
    return new Set();
  }
}

/**
 * Shared 64x64 Gaussian Radial Fake-Bloom Halo Sprite Texture (zero square clipping)
 */
function createBloomHaloTexture(THREE) {
  const size = 64;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  const img = ctx.createImageData(size, size);
  const data = img.data;
  const half = (size - 1) * 0.5;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dx = (x - half) / half;
      const dy = (y - half) / half;
      const r2 = dx * dx + dy * dy;
      const falloff = r2 >= 1 ? 0 : Math.exp(-r2 * 4.2) * Math.pow(1 - r2, 1.2);
      const idx = (y * size + x) * 4;
      data[idx] = 255;
      data[idx + 1] = 255;
      data[idx + 2] = 255;
      data[idx + 3] = Math.round(clamp(falloff * 255, 0, 255));
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(c);
  if (THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Crisp Museum-Grade Frosted Glass Plaque Signage + TYMM Mastery Progress Bar
 */
function makeSignTexture(THREE, title, subtitle, countText, colorHex, mode = 'studio', doneCount = 0, totalCount = 0) {
  const isSchool = mode === 'school';
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 368;
  const ctx = c.getContext('2d');

  // Subtle frosted architectural glass plaque / high-contrast architectural lab signage
  drawRoundedRect(ctx, 18, 18, 988, 332, isSchool ? 10 : 28);
  const bg = ctx.createLinearGradient(0, 18, 0, 350);
  if (isSchool) {
    bg.addColorStop(0, 'rgba(252, 250, 247, 0.96)');
    bg.addColorStop(0.55, 'rgba(245, 242, 237, 0.95)');
    bg.addColorStop(1, 'rgba(235, 231, 224, 0.94)');
  } else {
    bg.addColorStop(0, 'rgba(22, 30, 46, 0.90)');
    bg.addColorStop(1, 'rgba(15, 21, 34, 0.86)');
  }
  ctx.fillStyle = bg;
  ctx.fill();

  // Hairline architectural anodized aluminum / charcoal glass frame border
  ctx.strokeStyle = isSchool
    ? 'rgba(30, 36, 44, 0.42)'
    : 'rgba(226, 232, 240, 0.18)';
  ctx.lineWidth = isSchool ? 3.5 : 3;
  ctx.stroke();

  if (isSchool) {
    // Sleek brushed anodized charcoal-aluminum top mounting bar
    drawRoundedRect(ctx, 18, 14, 988, 26, 5);
    const barGrad = ctx.createLinearGradient(0, 14, 0, 40);
    barGrad.addColorStop(0, '#2a313b');
    barGrad.addColorStop(0.5, '#1d2229');
    barGrad.addColorStop(1, '#14181e');
    ctx.fillStyle = barGrad;
    ctx.fill();

    // Brushed aluminum specular edge highlight
    ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
    ctx.fillRect(26, 16, 972, 1.8);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
    ctx.fillRect(26, 37, 972, 1.2);

    // Subtle diagonal architectural glass reflection band
    ctx.save();
    drawRoundedRect(ctx, 20, 40, 984, 308, 8);
    ctx.clip();
    const diagSheen = ctx.createLinearGradient(120, 20, 480, 360);
    diagSheen.addColorStop(0, 'rgba(255, 255, 255, 0.0)');
    diagSheen.addColorStop(0.42, 'rgba(255, 255, 255, 0.28)');
    diagSheen.addColorStop(0.55, 'rgba(255, 255, 255, 0.08)');
    diagSheen.addColorStop(1, 'rgba(255, 255, 255, 0.0)');
    ctx.fillStyle = diagSheen;
    ctx.fillRect(20, 40, 984, 308);
    ctx.restore();
  }

  // Subtle top specular sheen
  drawRoundedRect(ctx, 22, isSchool ? 42 : 22, 980, isSchool ? 74 : 96, isSchool ? 8 : 24);
  const sheen = ctx.createLinearGradient(0, isSchool ? 42 : 22, 0, isSchool ? 116 : 118);
  sheen.addColorStop(0, isSchool ? 'rgba(255,255,255,0.52)' : 'rgba(255,255,255,0.09)');
  sheen.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = sheen;
  ctx.fill();

  // Refined thin vertical colored accent bar (Swiss museum / Nordic STEM index style)
  drawRoundedRect(ctx, 56, isSchool ? 64 : 54, isSchool ? 11 : 12, isSchool ? 248 : 260, 5);
  ctx.fillStyle = colorHex;
  ctx.fill();

  // Small architectural micro-header
  ctx.fillStyle = isSchool ? '#334155' : '#94a3b8';
  ctx.font = '700 22px "JetBrains Mono", ui-monospace, monospace';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(isSchool ? 'FİZİK LABORATUVARI  •  İSTASYON' : 'FİZİK İSTASYONU', 98, isSchool ? 84 : 76);

  // Clean Swiss / Nordic architectural title (high contrast charcoal ink)
  ctx.fillStyle = isSchool ? '#0f172a' : '#f8fafc';
  ctx.font = '800 82px Outfit, -apple-system, BlinkMacSystemFont, sans-serif';
  ctx.fillText(title, 96, isSchool ? 156 : 150);

  // Subtle divider line
  ctx.fillStyle = isSchool
    ? 'rgba(15, 23, 42, 0.16)'
    : 'rgba(226, 232, 240, 0.12)';
  ctx.fillRect(98, 208, 860, 2);

  // Subtitle
  ctx.fillStyle = isSchool ? '#334155' : '#cbd5e1';
  ctx.font = '600 35px Outfit, -apple-system, BlinkMacSystemFont, sans-serif';
  ctx.fillText(subtitle, 98, 252);

  // Experiment count architectural pill
  const pillW = 224;
  const pillH = 62;
  const pillX = 958 - pillW;
  const pillY = 114;
  drawRoundedRect(ctx, pillX, pillY, pillW, pillH, isSchool ? 12 : 16);
  ctx.fillStyle = isSchool ? 'rgba(15, 23, 42, 0.08)' : `${colorHex}24`;
  ctx.fill();
  ctx.strokeStyle = isSchool ? 'rgba(15, 23, 42, 0.28)' : `${colorHex}88`;
  ctx.lineWidth = isSchool ? 2.2 : 2.5;
  ctx.stroke();

  if (isSchool) {
    // Refined grade color accent dot inside the pill
    ctx.beginPath();
    ctx.arc(pillX + 28, pillY + pillH / 2, 6.5, 0, Math.PI * 2);
    ctx.fillStyle = colorHex;
    ctx.fill();
  }

  ctx.fillStyle = isSchool ? '#0f172a' : '#f8fafc';
  ctx.font = '700 30px "JetBrains Mono", ui-monospace, monospace';
  ctx.textAlign = 'center';
  ctx.fillText(countText, pillX + pillW / 2 + (isSchool ? 8 : 0), pillY + pillH / 2 + 1);

  // Sleek TYMM Mastery Progress Bar ("${done}/${total} Tamamlandı")
  const safeTotal = Math.max(0, Number(totalCount) || 0);
  const safeDone = clamp(Number(doneCount) || 0, 0, safeTotal || 999);
  const ratio = safeTotal > 0 ? clamp(safeDone / safeTotal, 0, 1) : 0;

  const barX = 98;
  const barY = 298;
  const barW = 556;
  const barH = 14;
  drawRoundedRect(ctx, barX, barY, barW, barH, 7);
  ctx.fillStyle = isSchool
    ? 'rgba(15, 23, 42, 0.12)'
    : 'rgba(148, 163, 184, 0.16)';
  ctx.fill();
  ctx.strokeStyle = isSchool
    ? 'rgba(15, 23, 42, 0.18)'
    : 'rgba(203, 213, 225, 0.20)';
  ctx.lineWidth = 1.4;
  ctx.stroke();

  if (ratio > 0) {
    const fillW = Math.max(16, Math.round(barW * ratio));
    ctx.save();
    if (!isSchool) {
      ctx.shadowColor = colorHex;
      ctx.shadowBlur = 12;
    }
    drawRoundedRect(ctx, barX, barY, fillW, barH, 7);
    ctx.fillStyle = colorHex;
    ctx.fill();
    ctx.restore();
  }

  ctx.fillStyle = safeDone > 0 ? (isSchool ? '#0f172a' : colorHex) : (isSchool ? '#334155' : '#94a3b8');
  ctx.font = '700 22px "JetBrains Mono", ui-monospace, monospace';
  ctx.textAlign = 'right';
  ctx.fillText(`${safeDone}/${safeTotal} Tamamlandı`, 958, barY + barH * 0.5 + 1);

  const tex = new THREE.CanvasTexture(c);
  if (THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Miniature Telemetry Console Tablet Texture on Each Workbench + TYMM Mastery Bar
 */
function makeConsoleScreenTexture(THREE, st, doneCount = 0, totalCount = 0) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 160;
  const ctx = c.getContext('2d');

  ctx.fillStyle = '#0c1322';
  ctx.fillRect(0, 0, 256, 160);

  // Subtle grid
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.14)';
  ctx.lineWidth = 1;
  for (let x = 16; x < 256; x += 24) {
    ctx.beginPath();
    ctx.moveTo(x, 32);
    ctx.lineTo(x, 114);
    ctx.stroke();
  }
  for (let y = 32; y <= 114; y += 20) {
    ctx.beginPath();
    ctx.moveTo(14, y);
    ctx.lineTo(242, y);
    ctx.stroke();
  }

  // Top bar
  ctx.fillStyle = st.colorHex;
  ctx.fillRect(14, 12, 52, 5);
  ctx.fillStyle = '#e2e8f0';
  ctx.font = '700 15px "JetBrains Mono", monospace';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(`ODA-${st.grade}`, 174, 21);

  // Crisp telemetry waveform
  ctx.strokeStyle = st.colorHex;
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  for (let x = 18; x <= 238; x += 4) {
    const u = (x - 18) / 220;
    const y = 76 - Math.sin(u * Math.PI * (2 + st.grade * 0.35)) * 26 * Math.exp(-Math.abs(u - 0.5) * 1.4);
    if (x === 18) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();

  // Bottom TYMM Mastery Progress Bar ("${done}/${total} Tamamlandı")
  const safeTotal = Math.max(0, Number(totalCount) || 0);
  const safeDone = clamp(Number(doneCount) || 0, 0, safeTotal || 999);
  const ratio = safeTotal > 0 ? clamp(safeDone / safeTotal, 0, 1) : 0;

  ctx.fillStyle = '#cbd5e1';
  ctx.font = '600 11px "JetBrains Mono", monospace';
  ctx.textAlign = 'left';
  ctx.fillText(`${safeDone}/${safeTotal} Tamamlandı`, 14, 130);

  ctx.fillStyle = st.colorHex;
  ctx.textAlign = 'right';
  ctx.fillText(`${Math.round(ratio * 100)}%`, 242, 130);

  const bx = 14;
  const by = 136;
  const bw = 228;
  const bh = 9;
  drawRoundedRect(ctx, bx, by, bw, bh, 4.5);
  ctx.fillStyle = 'rgba(148, 163, 184, 0.20)';
  ctx.fill();

  if (ratio > 0) {
    const fw = Math.max(8, Math.round(bw * ratio));
    ctx.save();
    ctx.shadowColor = st.colorHex;
    ctx.shadowBlur = 7;
    drawRoundedRect(ctx, bx, by, fw, bh, 4.5);
    ctx.fillStyle = st.colorHex;
    ctx.fill();
    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(c);
  if (THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export class Lab3DHomeController {
  constructor(opts = {}) {
    const {
      viewportEl,
      container,
      minimapEl,
      drawerEl,
      hudDockEl,
      sims,
      allSims,
      onLaunchSim,
      onStationChange,
      onLaunchSimByCode,
      onSceneAction
    } = opts;
    this.viewportEl = viewportEl || container || null;
    this.container = this.viewportEl;
    this.minimapEl = minimapEl;
    this.drawerEl = drawerEl;
    this.hudDockEl = hudDockEl;
    this.sims = sims || allSims || [];
    this.allSims = this.sims;
    this.onLaunchSim = onLaunchSim;
    this.onStationChange = onStationChange;
    this.onLaunchSimByCode = onLaunchSimByCode || null;
    this.onSceneAction = onSceneAction || null;

    this._simByCode = new Map();
    this.allSims.forEach((s) => {
      if (s && s.code) {
        this._simByCode.set(s.code, s);
        this._simByCode.set(s.code.replace(/İ/g, 'I').toUpperCase(), s);
      }
    });

    this.THREE = window.THREE || null;
    this.useWebGL = false;
    this.running = false;
    this._hibernated = false;
    this._disposed = false;
    this.rafId = null;
    this.lastTime = 0;
    this.elapsed = 0;
    this.lightingMode = 'school';
    this._appliedLightingMode = null;
    this.schoolHallGroup = null;
    this._schoolBuildDeps = null;
    this._drawerOffsetPx = 0;
    this._highlightedGrades = null;
    this._zoomLaunchTimer = null;

    // Camera / Player state
    this.player = {
      x: SCHOOL_SPAWN_CAM.x,
      y: SCHOOL_SPAWN_CAM.y,
      z: SCHOOL_SPAWN_CAM.z,
      yaw: SCHOOL_SPAWN_CAM.yaw,
      pitch: SCHOOL_SPAWN_CAM.pitch,
      vx: 0,
      vz: 0
    };
    this.keys = new Set();
    this.dragging = false;
    this.dragMoved = false;
    this.lastPointer = { x: 0, y: 0 };
    this._touchPinch = { active: false, lastDist: 0, lastMidX: 0, lastMidY: 0 };
    this._touchVel = { forward: 0, strafe: 0 };
    this._pointerClientX = 0;
    this._pointerClientY = 0;
    this._pointerDirty = false;
    this._hoveredTarget = null;
    this._lastTooltipKey = '';

    // Smooth autopilot flight
    this.flight = null;
    this.fizIntroMode = false;
    this.fizFlight = null;

    // Active docked station
    this.activeGrade = null;
    this.activeUnit = 'all';
    this.searchQuery = '';
    this.hoveredGrade = null;

    // Three.js references & caches
    this.scene = null;
    this.camera = null;
    this.renderer = null;
    this.raycaster = null;
    this.envRenderTarget = null;
    this._envCache = {};
    this._signTexCache = new Map();
    this.stationMeshes = [];
    this.apparatusPickables = [];
    this.stationRings = new Map();
    this.stationSignRefs = [];
    this.consoleScreenRefs = [];
    this.animParts = {
      bloomSprites: []
    };
    this.themeRefs = {
      lights: {},
      stationLights: [],
      stationAccentLights: [],
      coneMaterials: [],
      skylightMaterials: [],
      materials: {},
      floorTextures: {},
      slatTextures: {},
      dustPoints: null
    };

    // Diegetic 3D hover tooltip DOM element
    this.hoverTooltipEl = null;

    // Fallback 2.5D canvas
    this.fallbackCanvas = null;
    this.fallbackCtx = null;

    this._initRenderer();
    this._bindEvents();
    this._renderHudDock();
  }

  _ensureHoverTooltipEl() {
    if (!this.container) return;
    if (!this.hoverTooltipEl) {
      const tip = document.createElement('div');
      tip.className = 'lab3d-diegetic-tooltip hidden';
      tip.style.pointerEvents = 'none';
      this.hoverTooltipEl = tip;
    }
    if (this.hoverTooltipEl.parentElement !== this.container) {
      this.container.appendChild(this.hoverTooltipEl);
    }
  }

  _hideHoverTooltip() {
    if (this.hoverTooltipEl && !this.hoverTooltipEl.classList.contains('hidden')) {
      this.hoverTooltipEl.classList.add('hidden');
    }
    this._lastTooltipKey = '';
  }

  _getGradeMastery(grade, visitedSet = null) {
    const vSet = visitedSet || readVisitedSimCodes();
    const gNum = Number(grade);
    let total = 0;
    let done = 0;
    for (let i = 0; i < this.allSims.length; i++) {
      const s = this.allSims[i];
      if (Number(s.grade) === gNum) {
        total++;
        if (vSet.has(s.code)) done++;
      }
    }
    return { done, total };
  }

  _getSignTexture(st, countText, mode, visitedSet = null) {
    const cacheKey = `${st.grade}|${mode}`;
    let tex = this._signTexCache.get(cacheKey);
    if (!tex && this.THREE) {
      const { done, total } = this._getGradeMastery(st.grade, visitedSet);
      tex = makeSignTexture(this.THREE, st.title, st.subtitle, countText, st.colorHex, mode, done, total);
      this._signTexCache.set(cacheKey, tex);
    }
    return tex;
  }

  refreshMasterySigns() {
    if (!this.useWebGL || !this.THREE) return;
    const oldCached = Array.from(this._signTexCache.values());
    this._signTexCache.clear();
    const visitedSet = readVisitedSimCodes();

    this.stationSignRefs.forEach((ref) => {
      ref.material.map = this._getSignTexture(ref.st, ref.countText, this.lightingMode, visitedSet);
      ref.material.needsUpdate = true;
    });

    this.consoleScreenRefs.forEach((cRef) => {
      const prevTex = cRef.material.map;
      const { done, total } = this._getGradeMastery(cRef.st.grade, visitedSet);
      cRef.material.map = makeConsoleScreenTexture(this.THREE, cRef.st, done, total);
      cRef.material.needsUpdate = true;
      if (prevTex) prevTex.dispose();
    });

    oldCached.forEach((tex) => {
      if (tex) tex.dispose();
    });
  }

  _initRenderer() {
    if (!this.viewportEl) return;
    if (this.THREE) {
      try {
        const THREE = this.THREE;
        this.scene = new THREE.Scene();

        const w = Math.max(320, this.viewportEl.clientWidth || window.innerWidth);
        const h = Math.max(240, this.viewportEl.clientHeight || window.innerHeight);
        this.camera = new THREE.PerspectiveCamera(52, w / h, 0.1, 110);

        this.renderer = new THREE.WebGLRenderer({
          antialias: true,
          alpha: false,
          powerPreference: 'high-performance'
        });
        this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
        this.renderer.setSize(w, h);
        this.renderer.shadowMap.enabled = true;
        this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
        if (THREE.ACESFilmicToneMapping !== undefined) {
          this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
        }
        if (THREE.SRGBColorSpace) {
          this.renderer.outputColorSpace = THREE.SRGBColorSpace;
        }

        this.viewportEl.innerHTML = '';
        this.viewportEl.appendChild(this.renderer.domElement);
        this._ensureHoverTooltipEl();
        this.raycaster = new THREE.Raycaster();
        this.useWebGL = true;
        this._build3DLabScene();
        this._applySchoolLighting();
        return;
      } catch (err) {
        console.warn('3D Home WebGL unavailable, activating 2.5D interactive lab canvas:', err);
      }
    }

    // Graceful 2.5D interactive perspective canvas fallback
    this.useWebGL = false;
    this.fallbackCanvas = document.createElement('canvas');
    this.fallbackCanvas.className = 'lab3d-fallback-canvas';
    this.viewportEl.innerHTML = '';
    this.viewportEl.appendChild(this.fallbackCanvas);
    this._ensureHoverTooltipEl();
    this.fallbackCtx = this.fallbackCanvas.getContext('2d');
  }

  _createGlassMaterial(THREE, opts = {}) {
    if (THREE.MeshPhysicalMaterial) {
      return new THREE.MeshPhysicalMaterial({
        color: opts.color ?? 0xe8f4fc,
        roughness: opts.roughness ?? 0.05,
        metalness: opts.metalness ?? 0.04,
        transparent: true,
        opacity: opts.opacity ?? 0.34,
        ior: opts.ior ?? 1.52,
        reflectivity: opts.reflectivity ?? 0.95,
        clearcoat: 1.0,
        clearcoatRoughness: opts.clearcoatRoughness ?? 0.04,
        envMapIntensity: opts.envMapIntensity ?? 1.65,
        side: opts.side ?? THREE.FrontSide
      });
    }
    return new THREE.MeshStandardMaterial({
      color: opts.color ?? 0xe8f4fc,
      roughness: opts.roughness ?? 0.08,
      metalness: 0.25,
      transparent: true,
      opacity: opts.opacity ?? 0.38,
      side: opts.side ?? THREE.FrontSide
    });
  }

  _build3DLabScene() {
    const THREE = this.THREE;
    const scene = this.scene;
    const maxAniso = Math.min(8, this.renderer.capabilities?.getMaxAnisotropy?.() || 4);

    // Pre-generate procedural PBR textures for dome hall themes ('school' textures are lazy-built)
    this.themeRefs.floorTextures.studio = createTerrazzoTextures(THREE, maxAniso);
    this.themeRefs.slatTextures.studio = createAcousticSlatTexture(THREE, maxAniso);

    const walnutTex = createWalnutTextures(THREE, maxAniso);
    const brushedBrassTex = createBrushedMetalTexture(THREE, '#c8a45d', maxAniso);
    const brushedAluminumTex = createBrushedMetalTexture(THREE, '#cbd5e1', maxAniso);
    const brushedSteelTex = createBrushedMetalTexture(THREE, '#334155', maxAniso);
    const coneTex = createSpotlightConeTexture(THREE);
    const dustTex = createDustSpriteTexture(THREE);
    const bloomHaloTex = createBloomHaloTexture(THREE);

    // Shared architectural PBR materials
    const brassMat = new THREE.MeshStandardMaterial({
      color: 0xd8b46a,
      map: brushedBrassTex,
      metalness: 0.88,
      roughness: 0.24,
      envMapIntensity: 1.25
    });
    const copperMat = new THREE.MeshStandardMaterial({
      color: 0xc97443,
      map: brushedBrassTex,
      metalness: 0.86,
      roughness: 0.26,
      envMapIntensity: 1.2
    });
    const aluminumMat = new THREE.MeshStandardMaterial({
      color: 0xdbe3ec,
      map: brushedAluminumTex,
      metalness: 0.82,
      roughness: 0.28,
      envMapIntensity: 1.15
    });
    const darkSteelMat = new THREE.MeshStandardMaterial({
      color: 0x263143,
      map: brushedSteelTex,
      metalness: 0.72,
      roughness: 0.36,
      envMapIntensity: 1.05
    });
    const walnutMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: walnutTex.map,
      roughnessMap: walnutTex.roughnessMap,
      roughness: 0.44,
      metalness: 0.06,
      envMapIntensity: 0.85
    });

    // Pooled shared workbench & apparatus materials (created once across all 4 benches)
    const obsidianMat = new THREE.MeshStandardMaterial({
      color: 0x171e28,
      roughness: 0.28,
      metalness: 0.55
    });
    const darkAnodizedMat = new THREE.MeshStandardMaterial({
      color: 0x0f151e,
      roughness: 0.34,
      metalness: 0.62
    });
    const satinTitaniumMat = new THREE.MeshStandardMaterial({
      color: 0xb8c5d6,
      roughness: 0.24,
      metalness: 0.82
    });
    const smokedGlassMat = this._createGlassMaterial(THREE, {
      color: 0x101c2a,
      opacity: 0.72,
      roughness: 0.08,
      metalness: 0.18,
      envMapIntensity: 1.6
    });
    const bridgeGlassMat = this._createGlassMaterial(THREE, {
      color: 0x1e2f42,
      opacity: 0.42,
      roughness: 0.07,
      metalness: 0.12,
      envMapIntensity: 1.5
    });
    const clearGlassMat = this._createGlassMaterial(THREE, {
      color: 0xdff4ff,
      opacity: 0.26,
      roughness: 0.04
    });
    const carbonMat = new THREE.MeshStandardMaterial({
      color: 0x18212d,
      roughness: 0.28,
      metalness: 0.62
    });
    const titaniumMat = new THREE.MeshStandardMaterial({
      color: 0xc2cfde,
      roughness: 0.22,
      metalness: 0.85
    });
    const cyanEmitMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0ea5e9,
      emissiveIntensity: 1.15,
      roughness: 0.15,
      metalness: 0.15
    });
    const pickHitMat = new THREE.MeshBasicMaterial({ visible: false });

    const floorMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: this.themeRefs.floorTextures.studio.map,
      roughnessMap: this.themeRefs.floorTextures.studio.roughnessMap,
      roughness: 0.56,
      metalness: 0.14,
      envMapIntensity: 1.0
    });
    const slatWallMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: this.themeRefs.slatTextures.studio,
      roughness: 0.68,
      metalness: 0.05,
      envMapIntensity: 0.55
    });
    const pillarMat = new THREE.MeshStandardMaterial({
      color: 0x263145,
      map: brushedSteelTex,
      roughness: 0.46,
      metalness: 0.45,
      envMapIntensity: 0.9
    });
    const plinthMat = new THREE.MeshStandardMaterial({
      color: 0x1f293b,
      roughness: 0.52,
      metalness: 0.18,
      envMapIntensity: 0.8
    });
    const showcaseBackMat = new THREE.MeshStandardMaterial({
      color: 0x182234,
      emissive: 0x1e3a5f,
      emissiveIntensity: 0.24,
      roughness: 0.55,
      metalness: 0.12
    });
    const showcaseGlassMat = this._createGlassMaterial(THREE, {
      color: 0xe6f2fa,
      opacity: 0.18,
      roughness: 0.06
    });
    const ceilingShellMat = new THREE.MeshStandardMaterial({
      color: 0x1a2232,
      roughness: 0.72,
      metalness: 0.18,
      side: THREE.DoubleSide
    });
    const skylightMat = new THREE.MeshStandardMaterial({
      color: 0xfff2dc,
      emissive: 0xffd9a0,
      emissiveIntensity: 1.15,
      roughness: 0.2,
      metalness: 0.0
    });
    const daisMat = new THREE.MeshStandardMaterial({
      color: 0xd8e2f2,
      map: this.themeRefs.floorTextures.studio.map,
      roughnessMap: this.themeRefs.floorTextures.studio.roughnessMap,
      roughness: 0.48,
      metalness: 0.22,
      envMapIntensity: 0.85
    });
    const deskFrameMat = new THREE.MeshStandardMaterial({
      color: 0x1b2331,
      map: brushedSteelTex,
      roughness: 0.36,
      metalness: 0.72,
      envMapIntensity: 1.05
    });

    this.themeRefs.materials = {
      floorMat,
      slatWallMat,
      pillarMat,
      plinthMat,
      showcaseBackMat,
      ceilingShellMat,
      daisMat,
      deskFrameMat,
      walnutMat,
      walnutTex
    };
    this.themeRefs.skylightMaterials.push(skylightMat);

    // 1. Multi-light Architectural Studio Rig
    const hemi = new THREE.HemisphereLight(0xdbeafe, 0x1e2536, 0.88);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfff0d8, 1.48);
    keyLight.position.set(7.5, 16, 9.5);
    keyLight.castShadow = true;
    const shadowRes = (this.renderer.capabilities?.maxTextureSize || 2048) >= 4096 ? 4096 : 2048;
    keyLight.shadow.mapSize.set(shadowRes, shadowRes);
    keyLight.shadow.radius = 2.4;
    keyLight.shadow.camera.near = 2;
    keyLight.shadow.camera.far = 42;
    const d = 15;
    keyLight.shadow.camera.left = -d;
    keyLight.shadow.camera.right = d;
    keyLight.shadow.camera.top = d;
    keyLight.shadow.camera.bottom = -d;
    keyLight.shadow.bias = -0.00045;
    scene.add(keyLight);
    scene.add(keyLight.target);

    const fillLight = new THREE.DirectionalLight(0xbcd8ff, 0.56);
    fillLight.position.set(-10, 10, -8);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight(0xffe4bc, 0.42);
    rimLight.position.set(0, 8, -17);
    scene.add(rimLight);

    this.themeRefs.lights = { hemi, keyLight, fillLight, rimLight };

    // 2. Honed Architectural Circular Terrazzo Floor + Brass Inlay Geometry (inside domeHallGroup!)
    const domeHallGroup = new THREE.Group();
    this.domeHallGroup = domeHallGroup;
    scene.add(domeHallGroup);

    const hallCenterZ = -3.5;
    const atriumZ = -4.8;

    const floor = new THREE.Mesh(
      new THREE.CylinderGeometry(16.8, 16.8, 0.28, 64),
      floorMat
    );
    floor.position.set(0, -0.14, hallCenterZ);
    floor.receiveShadow = true;
    domeHallGroup.add(floor);

    // Flush architectural brass floor inlay rings centered on the atrium
    [2.35, 6.9, 11.4, 15.1].forEach((r, idx) => {
      const w = idx === 0 ? 0.055 : 0.032;
      const inlay = new THREE.Mesh(
        new THREE.RingGeometry(r - w, r + w, 72),
        brassMat
      );
      inlay.rotation.x = -Math.PI / 2;
      inlay.position.set(0, 0.006, atriumZ);
      inlay.receiveShadow = true;
      domeHallGroup.add(inlay);
    });

    // Subtle radial architectural brass compass lines
    for (let i = 0; i < 8; i++) {
      const ang = (i * Math.PI) / 4;
      const lineLen = 9.0;
      const strip = new THREE.Mesh(
        new THREE.BoxGeometry(0.022, 0.008, lineLen),
        brassMat
      );
      const midR = 2.35 + lineLen * 0.5;
      strip.position.set(Math.sin(ang) * midR, 0.004, atriumZ + Math.cos(ang) * midR);
      strip.rotation.y = ang;
      domeHallGroup.add(strip);
    }

    // 3. Architectural Circular Dome Hall: Columns, Acoustic Wood-Slat Bays & Glass Showcases
    const wallRadius = 15.8;
    const bayCount = 12;
    const bayWidth = (2 * Math.PI * wallRadius) / bayCount - 0.55;

    for (let i = 0; i < bayCount; i++) {
      const a = (i * Math.PI * 2) / bayCount;
      const px = Math.cos(a) * wallRadius;
      const pz = hallCenterZ + Math.sin(a) * wallRadius;

      // Sculpted architectural column with stone plinth & brass collar
      const colGroup = new THREE.Group();
      colGroup.position.set(px, 0, pz);
      colGroup.lookAt(0, 0, hallCenterZ);

      const colBase = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.72, 0.86), plinthMat);
      colBase.position.y = 0.36;
      colBase.receiveShadow = true;
      colGroup.add(colBase);

      const colBrassTrim = new THREE.Mesh(new THREE.BoxGeometry(0.90, 0.05, 0.90), brassMat);
      colBrassTrim.position.y = 0.73;
      colGroup.add(colBrassTrim);

      const colShaft = new THREE.Mesh(new THREE.BoxGeometry(0.58, 6.4, 0.62), pillarMat);
      colShaft.position.y = 3.92;
      colShaft.castShadow = true;
      colShaft.receiveShadow = true;
      colGroup.add(colShaft);

      // Subtle vertical brass reveal inlay on inner face of column
      const colAccent = new THREE.Mesh(new THREE.BoxGeometry(0.05, 5.8, 0.04), brassMat);
      colAccent.position.set(0, 3.9, 0.31);
      colGroup.add(colAccent);

      domeHallGroup.add(colGroup);

      // Alternating Acoustic Wood-Slat Wall Bays & Recessed Illuminated Glass Showcases
      const aMid = a + Math.PI / bayCount;
      const bx = Math.cos(aMid) * (wallRadius + 0.18);
      const bz = hallCenterZ + Math.sin(aMid) * (wallRadius + 0.18);

      const bayGroup = new THREE.Group();
      bayGroup.position.set(bx, 0, bz);
      bayGroup.lookAt(0, 0, hallCenterZ);

      // Continuous low architectural stone baseboard
      const wainscot = new THREE.Mesh(new THREE.BoxGeometry(bayWidth + 0.25, 0.72, 0.26), plinthMat);
      wainscot.position.set(0, 0.36, 0);
      bayGroup.add(wainscot);

      if (i % 2 === 0) {
        // Warm Acoustic Wood-Slat Wall Panel
        const slatPanel = new THREE.Mesh(new THREE.BoxGeometry(bayWidth, 6.2, 0.16), slatWallMat);
        slatPanel.position.set(0, 3.82, -0.05);
        slatPanel.receiveShadow = true;
        bayGroup.add(slatPanel);

        // Top brass cornice bar
        const cornice = new THREE.Mesh(new THREE.BoxGeometry(bayWidth, 0.06, 0.24), brassMat);
        cornice.position.set(0, 6.9, 0.04);
        bayGroup.add(cornice);
      } else {
        // Recessed Museum Glass Laboratory Showcase Bay
        const backPanel = new THREE.Mesh(new THREE.BoxGeometry(bayWidth, 6.2, 0.14), showcaseBackMat);
        backPanel.position.set(0, 3.82, -0.45);
        bayGroup.add(backPanel);

        // Warm backlit museum header cove strip
        const coveLight = new THREE.Mesh(new THREE.BoxGeometry(bayWidth - 0.5, 0.09, 0.18), skylightMat);
        coveLight.position.set(0, 6.55, -0.22);
        bayGroup.add(coveLight);

        // Two floating architectural display shelves inside showcase
        [2.3, 4.1].forEach((sy) => {
          const shelf = new THREE.Mesh(new THREE.BoxGeometry(bayWidth - 0.7, 0.055, 0.42), brassMat);
          shelf.position.set(0, sy, -0.22);
          bayGroup.add(shelf);
        });

        // Subtle geometric museum artifacts on shelves
        const artifactA = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), brassMat);
        artifactA.position.set(-1.3, 2.58, -0.22);
        const artifactB = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.045, 10, 28), aluminumMat);
        artifactB.position.set(1.2, 2.60, -0.22);
        const artifactC = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 0.52, 18), copperMat);
        artifactC.position.set(0, 4.40, -0.22);
        bayGroup.add(artifactA, artifactB, artifactC);

        // Architectural glass showcase pane + mullions
        const glassPane = new THREE.Mesh(new THREE.PlaneGeometry(bayWidth - 0.18, 5.95), showcaseGlassMat);
        glassPane.position.set(0, 3.78, 0.06);
        bayGroup.add(glassPane);

        [-bayWidth * 0.18, bayWidth * 0.18].forEach((mx) => {
          const mullion = new THREE.Mesh(new THREE.BoxGeometry(0.055, 6.05, 0.08), darkSteelMat);
          mullion.position.set(mx, 3.8, 0.06);
          bayGroup.add(mullion);
        });
      }

      domeHallGroup.add(bayGroup);
    }

    // 4. Coffered Circular Architectural Ceiling Dome & Recessed Skylights
    const ceilingGroup = new THREE.Group();
    ceilingGroup.position.set(0, 7.15, hallCenterZ);

    // Outer perimeter architectural fascia ring
    const fascia = new THREE.Mesh(
      new THREE.CylinderGeometry(16.1, 16.1, 0.65, 48, 1, true),
      ceilingShellMat
    );
    fascia.position.y = 0.25;
    ceilingGroup.add(fascia);

    // Outer coffered ceiling deck with central skylight oculus cutout
    const deckRing = new THREE.Mesh(
      new THREE.RingGeometry(6.4, 16.2, 48),
      ceilingShellMat
    );
    deckRing.rotation.x = Math.PI / 2;
    deckRing.position.y = 0.0;
    ceilingGroup.add(deckRing);

    // Recessed luminous skylight oculus dome above center
    const oculusRim = new THREE.Mesh(
      new THREE.TorusGeometry(6.45, 0.16, 14, 64),
      brassMat
    );
    oculusRim.rotation.x = Math.PI / 2;
    oculusRim.position.y = -0.04;
    ceilingGroup.add(oculusRim);

    const oculusSkylight = new THREE.Mesh(
      new THREE.CircleGeometry(6.38, 48),
      skylightMat
    );
    oculusSkylight.rotation.x = Math.PI / 2;
    oculusSkylight.position.y = 0.72;
    ceilingGroup.add(oculusSkylight);

    // Recessed vertical oculus drum
    const oculusDrum = new THREE.Mesh(
      new THREE.CylinderGeometry(6.42, 6.42, 0.75, 48, 1, true),
      ceilingShellMat
    );
    oculusDrum.position.y = 0.36;
    ceilingGroup.add(oculusDrum);

    // 12 Radial architectural ceiling ribs + recessed radial skylight coffers
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI * 2) / 12;
      const rib = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.28, 9.6), darkSteelMat);
      const rMid = 11.2;
      rib.position.set(Math.sin(a) * rMid, -0.1, Math.cos(a) * rMid);
      rib.rotation.y = a;
      ceilingGroup.add(rib);

      if (i % 2 === 0) {
        const aCoffer = a + Math.PI / 12;
        const coffer = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.08, 4.4), skylightMat);
        coffer.position.set(Math.sin(aCoffer) * 10.6, 0.02, Math.cos(aCoffer) * 10.6);
        coffer.rotation.y = aCoffer;
        ceilingGroup.add(coffer);
      }
    }

    // Suspended architectural ceiling track-light ring
    const trackRing = new THREE.Mesh(
      new THREE.TorusGeometry(8.9, 0.075, 10, 64),
      darkSteelMat
    );
    trackRing.rotation.x = Math.PI / 2;
    trackRing.position.y = -0.68;
    ceilingGroup.add(trackRing);

    domeHallGroup.add(ceilingGroup);

    // 5. Central Atrium Sculpture at (0, 0, -4.8): Foucault Pendulum & Armillary Sphere
    this._buildAtriumSculpture(THREE, domeHallGroup, {
      atriumZ,
      plinthMat,
      brassMat,
      darkSteelMat,
      glassMat: this._createGlassMaterial(THREE, { color: 0xfff8e7, opacity: 0.42, roughness: 0.05 })
    });

    // 6. Build the 4 Interactive Grade Stations
    const visitedSet = readVisitedSimCodes();
    const schoolRodUnitGeo = new THREE.CylinderGeometry(0.0075, 0.0075, 1.0, 10);
    const schoolRodMat = new THREE.MeshStandardMaterial({
      color: 0x262c34,
      roughness: 0.34,
      metalness: 0.72,
      envMapIntensity: 1.25
    });
    const schoolSignFrameMat = new THREE.MeshStandardMaterial({
      color: 0xd0d7e0,
      map: brushedAluminumTex,
      roughness: 0.24,
      metalness: 0.86,
      envMapIntensity: 1.45
    });
    const schoolSignGlassBackMat = this._createGlassMaterial(THREE, {
      color: 0xe6edf4,
      opacity: 0.28,
      roughness: 0.08,
      ior: 1.52,
      envMapIntensity: 1.55
    });
    const schoolSlateMat = new THREE.MeshStandardMaterial({
      color: 0x242930,
      roughness: 0.40,
      metalness: 0.14,
      envMapIntensity: 1.0
    });
    const schoolOakMat = new THREE.MeshStandardMaterial({
      color: 0xe6be90,
      map: walnutTex.map,
      roughnessMap: walnutTex.roughnessMap,
      roughness: 0.52,
      metalness: 0.04,
      envMapIntensity: 0.82
    });
    const schoolCubbyBackMat = new THREE.MeshStandardMaterial({
      color: 0x1e2329,
      roughness: 0.72,
      metalness: 0.06
    });
    const schoolPedestalMat = new THREE.MeshStandardMaterial({
      color: 0x262c34,
      roughness: 0.48,
      metalness: 0.16,
      envMapIntensity: 0.92
    });
    const schoolTabletMat = new THREE.MeshStandardMaterial({
      color: 0x1b2027,
      roughness: 0.34,
      metalness: 0.38,
      envMapIntensity: 1.15
    });
    const stationHitGeo = new THREE.CylinderGeometry(2.35, 2.35, 4.15, 16);
    this.stationInstances = [];
    STATIONS.forEach((st) => {
      const count = this.allSims.filter((s) => Number(s.grade) === st.grade).length;
      const group = new THREE.Group();
      group.position.set(st.pos.x, 0, st.pos.z);
      group.lookAt(0, 0, 2.5);
      const domeRotY = group.rotation.y;

      // Flush brass conduit strip from central atrium to station (dome hall only)
      const dx = st.pos.x;
      const dz = st.pos.z - atriumZ;
      const dist = Math.hypot(dx, dz);
      const conduit = new THREE.Mesh(
        new THREE.BoxGeometry(0.06, 0.012, Math.max(0.5, dist - 3.9)),
        brassMat
      );
      conduit.position.set(dx * 0.5, 0.008, atriumZ + dz * 0.5);
      conduit.lookAt(st.pos.x, 0.008, st.pos.z);
      domeHallGroup.add(conduit);

      // Chamfered architectural terrazzo station dais (hidden in rectangular school lab!)
      const daisGroup = new THREE.Group();
      const dais = new THREE.Mesh(
        new THREE.CylinderGeometry(2.22, 2.38, 0.14, 48),
        daisMat
      );
      dais.position.y = 0.07;
      dais.receiveShadow = true;
      daisGroup.add(dais);

      const brassRim = new THREE.Mesh(
        new THREE.TorusGeometry(2.26, 0.028, 10, 64),
        brassMat
      );
      brassRim.rotation.x = Math.PI / 2;
      brassRim.position.y = 0.14;
      daisGroup.add(brassRim);

      const dockRing = new THREE.Mesh(
        new THREE.TorusGeometry(2.36, 0.032, 10, 64),
        new THREE.MeshStandardMaterial({
          color: st.colorInt,
          emissive: st.colorInt,
          emissiveIntensity: 0.65,
          roughness: 0.25,
          metalness: 0.4
        })
      );
      dockRing.rotation.x = Math.PI / 2;
      dockRing.position.y = 0.035;
      daisGroup.add(dockRing);
      group.add(daisGroup);
      this.stationRings.set(st.grade, dockRing);

      // Architectural Laboratory Workbench (pooled materials + corner HUD mastery screen + Nordic school monolith)
      const { sciFiBenchGroup, schoolBenchGroup } = this._buildWorkbench(THREE, group, st, {
        aluminumMat,
        brassMat,
        obsidianMat,
        darkAnodizedMat,
        satinTitaniumMat,
        smokedGlassMat,
        bridgeGlassMat,
        schoolSlateMat,
        schoolOakMat,
        schoolCubbyBackMat,
        schoolPedestalMat,
        schoolTabletMat,
        visitedSet
      });

      // Ceiling track spotlight fixture & volumetric light cone (dome hall only!)
      const domeRigGroup = new THREE.Group();
      const fixtureHeight = 6.45;
      const fixtureHousing = new THREE.Mesh(
        new THREE.CylinderGeometry(0.11, 0.14, 0.34, 16),
        darkSteelMat
      );
      fixtureHousing.position.set(0, fixtureHeight, 0.15);
      domeRigGroup.add(fixtureHousing);

      const fixtureLens = new THREE.Mesh(
        new THREE.CircleGeometry(0.115, 16),
        skylightMat
      );
      fixtureLens.rotation.x = Math.PI / 2;
      fixtureLens.position.set(0, fixtureHeight - 0.175, 0.15);
      domeRigGroup.add(fixtureLens);

      // Subtle additive volumetric spotlight cone
      const coneMat = new THREE.MeshBasicMaterial({
        color: 0xfff3de,
        map: coneTex,
        transparent: true,
        opacity: 0.115,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide
      });
      this.themeRefs.coneMaterials.push(coneMat);

      const coneH = 5.35;
      const volCone = new THREE.Mesh(
        new THREE.CylinderGeometry(0.24, 2.25, coneH, 32, 1, true),
        coneMat
      );
      volCone.position.set(0, fixtureHeight - 0.18 - coneH * 0.5, 0.10);
      domeRigGroup.add(volCone);
      group.add(domeRigGroup);

      // Warm architectural light + gentle grade-tinted fill bounce
      const warmSpot = new THREE.PointLight(0xfff4e0, 2.1, 10.5, 1.5);
      warmSpot.position.set(0, 4.35, 0.55);
      group.add(warmSpot);
      this.themeRefs.stationLights.push(warmSpot);

      const accentFill = new THREE.PointLight(st.colorInt, 0.9, 6.2, 1.8);
      accentFill.position.set(0, 2.1, 0.85);
      group.add(accentFill);
      this.themeRefs.stationAccentLights.push(accentFill);

      // Museum-grade suspended glass plaque signboard (cached per mode + mastery bar)
      const countText = `${count} Deney`;
      const signTex = this._getSignTexture(st, countText, this.lightingMode, visitedSet);
      const signMat = new THREE.MeshBasicMaterial({
        map: signTex,
        transparent: true,
        opacity: this.lightingMode === 'school' ? 0.98 : 1.0,
        alphaTest: 0.04,
        side: THREE.DoubleSide
      });
      const sign = new THREE.Mesh(new THREE.PlaneGeometry(2.92, 1.05), signMat);
      sign.position.set(0, 3.28, -0.18);

      // Slim 3D brushed-aluminum architectural glass frame around the suspended plaque (school mode)
      const schoolSignFrame = new THREE.Group();
      const fw = 2.86;
      const fh = 0.99;
      const fThick = 0.022;
      const fDepth = 0.032;
      // Top & bottom slim brushed-aluminum channel rails
      const topRail = new THREE.Mesh(new THREE.BoxGeometry(fw + fThick * 2, fThick * 1.45, fDepth * 1.15), schoolRodMat);
      topRail.position.set(0, fh * 0.5 + fThick * 0.3, -0.008);
      const botRail = new THREE.Mesh(new THREE.BoxGeometry(fw + fThick * 2, fThick, fDepth), schoolSignFrameMat);
      botRail.position.set(0, -fh * 0.5 - fThick * 0.1, -0.008);
      // Left & right slim brushed-aluminum vertical stiles
      const sideRailGeo = new THREE.BoxGeometry(fThick, fh + fThick * 0.6, fDepth);
      const leftRail = new THREE.Mesh(sideRailGeo, schoolSignFrameMat);
      leftRail.position.set(-fw * 0.5 - fThick * 0.4, 0, -0.008);
      const rightRail = new THREE.Mesh(sideRailGeo, schoolSignFrameMat);
      rightRail.position.set(fw * 0.5 + fThick * 0.4, 0, -0.008);
      // Subtle laminated glass backing pane for realistic thickness & specular edge catch
      const glassBacking = new THREE.Mesh(new THREE.BoxGeometry(fw, fh, 0.012), schoolSignGlassBackMat);
      glassBacking.position.set(0, 0, -0.010);
      // Machined aluminum suspension clamp collars along top rail
      [-1.12, 1.12].forEach((cx) => {
        const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.024, 0.048, 14), schoolSignFrameMat);
        collar.position.set(cx, fh * 0.5 + 0.034, -0.010);
        schoolSignFrame.add(collar);
      });
      schoolSignFrame.add(topRail, botRail, leftRail, rightRail, glassBacking);
      schoolSignFrame.visible = this.lightingMode === 'school';
      sign.add(schoolSignFrame);
      group.add(sign);

      // Ultra-thin architectural suspension rods holding the plaque (dome hall only)
      const suspGroup = new THREE.Group();
      [-1.12, 1.12].forEach((sx) => {
        const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 3.35, 8), aluminumMat);
        rod.position.set(sx, 5.45, -0.18);
        suspGroup.add(rod);
      });
      group.add(suspGroup);

      // Ultra-slim anodized architectural ceiling drop rods + ceiling rosettes reaching y = 4.45m (school mode only)
      const schoolSuspGroup = new THREE.Group();
      const schoolRods = [];
      [-1.12, 1.12].forEach((sx) => {
        const rod = new THREE.Mesh(schoolRodUnitGeo, schoolRodMat);
        rod.userData.baseSx = sx;
        schoolSuspGroup.add(rod);
        schoolRods.push(rod);

        const canopy = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.036, 0.024, 14), schoolSignFrameMat);
        canopy.position.set(sx * 0.86, 4.455, -0.195);
        schoolSuspGroup.add(canopy);
      });
      schoolSuspGroup.visible = false;
      group.add(schoolSuspGroup);

      this.stationInstances.push({
        st,
        group,
        sign,
        schoolSignFrame,
        schoolRods,
        domeRotY,
        daisGroup,
        domeRigGroup,
        suspGroup,
        schoolSuspGroup,
        sciFiBenchGroup,
        schoolBenchGroup
      });

      this.stationSignRefs.push({
        st,
        countText,
        material: signMat
      });

      // Invisible clickable hitbox covering the whole station
      const hitbox = new THREE.Mesh(stationHitGeo, pickHitMat);
      hitbox.position.y = 2.05;
      hitbox.userData.stationGrade = st.grade;
      group.add(hitbox);
      this.stationMeshes.push(hitbox);

      // Sculpted Museum-Grade 3D Physics Apparatus + Portal Hitboxes + Fake-Bloom Halo
      this._buildStationApparatus(THREE, group, st.grade, st.colorInt, {
        brassMat,
        copperMat,
        aluminumMat,
        darkSteelMat,
        clearGlassMat,
        carbonMat,
        titaniumMat,
        cyanEmitMat,
        pickHitMat,
        bloomHaloTex
      });

      scene.add(group);
    });

    // 7. Ambient Floating Golden/Sunlit Dust Motes drifting through the dome hall
    this._buildDustMotes(THREE, domeHallGroup, dustTex, hallCenterZ);
    // Defer heavy school classroom geometry & procedural textures until first switch to 'school'
    this._schoolBuildDeps = { brassMat, aluminumMat, maxAniso };
    this.schoolHallGroup = null;
  }

  _buildAtriumSculpture(THREE, scene, { atriumZ, plinthMat, brassMat, darkSteelMat, glassMat }) {
    const atrium = new THREE.Group();
    atrium.position.set(0, 0, atriumZ);

    // Multi-tiered architectural terrazzo & brass plinth
    const lowerStep = new THREE.Mesh(
      new THREE.CylinderGeometry(1.72, 1.85, 0.16, 48),
      plinthMat
    );
    lowerStep.position.y = 0.08;
    lowerStep.receiveShadow = true;
    atrium.add(lowerStep);

    const upperPlinth = new THREE.Mesh(
      new THREE.CylinderGeometry(1.18, 1.32, 0.62, 48),
      plinthMat
    );
    upperPlinth.position.y = 0.45;
    upperPlinth.castShadow = true;
    upperPlinth.receiveShadow = true;
    atrium.add(upperPlinth);

    const plinthCollar = new THREE.Mesh(
      new THREE.TorusGeometry(1.20, 0.032, 12, 64),
      brassMat
    );
    plinthCollar.rotation.x = Math.PI / 2;
    plinthCollar.position.y = 0.76;
    atrium.add(plinthCollar);

    // Engraved compass dial ring on top of plinth
    const dialPlate = new THREE.Mesh(
      new THREE.CylinderGeometry(1.06, 1.06, 0.02, 48),
      darkSteelMat
    );
    dialPlate.position.y = 0.77;
    atrium.add(dialPlate);

    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI * 2) / 12;
      const tick = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.012, 0.16), brassMat);
      tick.position.set(Math.sin(a) * 0.88, 0.785, Math.cos(a) * 0.88);
      tick.rotation.y = a;
      atrium.add(tick);
    }

    // Subtle warm uplight inside atrium sculpture
    const atriumLight = new THREE.PointLight(0xffe9c2, 1.6, 8.5, 1.6);
    atriumLight.position.set(0, 2.25, 0);
    atrium.add(atriumLight);

    // Armillary Sphere cradle struts
    const cradleBase = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.34, 0.24, 24), brassMat);
    cradleBase.position.y = 0.89;
    atrium.add(cradleBase);

    const armillaryCenterY = 2.15;

    // Outer fixed meridian brass ring
    const outerMeridian = new THREE.Mesh(
      new THREE.TorusGeometry(1.12, 0.034, 14, 64),
      brassMat
    );
    outerMeridian.position.y = armillaryCenterY;
    atrium.add(outerMeridian);

    // Precessing Armillary Ecliptic Ring 1
    const armRing1 = new THREE.Mesh(
      new THREE.TorusGeometry(0.94, 0.028, 12, 64),
      brassMat
    );
    armRing1.position.y = armillaryCenterY;
    atrium.add(armRing1);

    // Precessing Armillary Ring 2
    const armRing2 = new THREE.Mesh(
      new THREE.TorusGeometry(0.74, 0.022, 12, 56),
      brassMat
    );
    armRing2.position.y = armillaryCenterY;
    atrium.add(armRing2);

    // Luminous crystal core inside the armillary sphere
    const crystalCore = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.24, 1),
      new THREE.MeshStandardMaterial({
        color: 0xfff5e0,
        emissive: 0xf59e0b,
        emissiveIntensity: 0.45,
        roughness: 0.12,
        metalness: 0.25
      })
    );
    crystalCore.position.y = armillaryCenterY;
    atrium.add(crystalCore);

    const crystalShell = new THREE.Mesh(
      new THREE.SphereGeometry(0.36, 24, 24),
      glassMat
    );
    crystalShell.position.y = armillaryCenterY;
    atrium.add(crystalShell);

    // Foucault Pendulum suspended from ceiling oculus (y = 7.8 -> bob swings gently above dial)
    const pendulumPivot = new THREE.Group();
    pendulumPivot.position.set(0, 7.65, 0);

    const cableLen = 6.38;
    const cable = new THREE.Mesh(
      new THREE.CylinderGeometry(0.008, 0.008, cableLen, 8),
      brassMat
    );
    cable.position.y = -cableLen * 0.5;
    pendulumPivot.add(cable);

    // Turned brass Foucault bob (LatheGeometry if available, fallback sphere)
    let bob;
    if (THREE.LatheGeometry) {
      const pts = [
        new THREE.Vector2(0.0, -0.26),
        new THREE.Vector2(0.06, -0.16),
        new THREE.Vector2(0.17, -0.02),
        new THREE.Vector2(0.16, 0.08),
        new THREE.Vector2(0.07, 0.18),
        new THREE.Vector2(0.015, 0.22)
      ];
      bob = new THREE.Mesh(new THREE.LatheGeometry(pts, 24), brassMat);
    } else {
      bob = new THREE.Mesh(new THREE.SphereGeometry(0.16, 20, 20), brassMat);
    }
    bob.position.y = -cableLen;
    bob.castShadow = true;
    pendulumPivot.add(bob);

    atrium.add(pendulumPivot);
    scene.add(atrium);
    this.atriumSculptureGroup = atrium;

    this.animParts.coreOrb = crystalCore;
    this.animParts.crystalShell = crystalShell;
    this.animParts.holoR1 = armRing1;
    this.animParts.holoR2 = armRing2;
    this.animParts.foucaultPivot = pendulumPivot;
  }

  _buildWorkbench(THREE, parentGroup, st, {
    aluminumMat,
    brassMat,
    obsidianMat,
    darkAnodizedMat,
    satinTitaniumMat,
    smokedGlassMat,
    bridgeGlassMat,
    schoolSlateMat,
    schoolOakMat,
    schoolCubbyBackMat,
    schoolPedestalMat,
    schoolTabletMat,
    visitedSet
  }) {
    // Keep futuristic carbon-titanium bench inside sciFiBenchGroup 
    const sciFiBenchGroup = new THREE.Group();
    const group = sciFiBenchGroup;
    // Per-station calibrated accent LED & HUD materials (base structural materials are pooled in _build3DLabScene)
    const accentGlowMat = new THREE.MeshStandardMaterial({
      color: st.colorInt,
      emissive: st.colorInt,
      emissiveIntensity: 1.35,
      roughness: 0.18,
      metalness: 0.15
    });
    const cyanHudMat = new THREE.MeshBasicMaterial({
      color: st.colorInt,
      transparent: true,
      opacity: 0.85
    });

    // 1. TWO-TIER CHAMFERED OBSIDIAN-CARBON TITANIUM DECK (exact top surface y = 1.062)
    // Lower tapered sub-chassis slab
    const subChassis = new THREE.Mesh(new THREE.BoxGeometry(2.68, 0.046, 1.24), darkAnodizedMat);
    subChassis.position.set(0, 0.976, 0);
    subChassis.castShadow = true;
    subChassis.receiveShadow = true;
    group.add(subChassis);

    // Continuous recessed perimeter LED energy strip glowing in st.colorInt around the bevel channel
    const ledStripW = 2.80;
    const ledStripD = 1.36;
    const ledY = 1.004;
    const ledFrontBackGeo = new THREE.BoxGeometry(ledStripW, 0.014, 0.016);
    [-ledStripD * 0.5, ledStripD * 0.5].forEach((z) => {
      const strip = new THREE.Mesh(ledFrontBackGeo, accentGlowMat);
      strip.position.set(0, ledY, z);
      group.add(strip);
    });
    const ledSideGeo = new THREE.BoxGeometry(0.016, 0.014, ledStripD);
    [-ledStripW * 0.5, ledStripW * 0.5].forEach((x) => {
      const strip = new THREE.Mesh(ledSideGeo, accentGlowMat);
      strip.position.set(x, ledY, 0);
      group.add(strip);
    });

    // Upper obsidian-carbon titanium main deck slab (top at y = 1.052)
    const upperDeck = new THREE.Mesh(new THREE.BoxGeometry(2.86, 0.042, 1.42), obsidianMat);
    upperDeck.position.set(0, 1.031, 0);
    upperDeck.castShadow = true;
    upperDeck.receiveShadow = true;
    group.add(upperDeck);

    // Satin brushed-titanium perimeter bevel rim framing the smoked-glass instrumentation inset
    const rimY = 1.056;
    const rimFBGeo = new THREE.BoxGeometry(2.88, 0.014, 0.055);
    [-0.688, 0.688].forEach((z) => {
      const rim = new THREE.Mesh(rimFBGeo, satinTitaniumMat);
      rim.position.set(0, rimY, z);
      group.add(rim);
    });
    const rimLRGeo = new THREE.BoxGeometry(0.055, 0.014, 1.32);
    [-1.412, 1.412].forEach((x) => {
      const rim = new THREE.Mesh(rimLRGeo, satinTitaniumMat);
      rim.position.set(x, rimY, 0);
      group.add(rim);
    });

    // Flush inset dark smoked-glass instrumentation surface (exact top surface y = 1.062)
    const glassDeck = new THREE.Mesh(new THREE.BoxGeometry(2.74, 0.012, 1.30), smokedGlassMat);
    glassDeck.position.set(0, 1.056, 0);
    glassDeck.receiveShadow = true;
    group.add(glassDeck);

    // Subtle precision etched calibration grid lines under the glass surface
    const gridMat = new THREE.MeshBasicMaterial({
      color: st.colorInt,
      transparent: true,
      opacity: 0.18
    });
    [-0.42, 0.42].forEach((gx) => {
      const line = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.002, 1.18), gridMat);
      line.position.set(gx, 1.0625, 0);
      group.add(line);
    });
    const centerLine = new THREE.Mesh(new THREE.BoxGeometry(2.58, 0.002, 0.006), gridMat);
    centerLine.position.set(0, 1.0625, -0.06);
    group.add(centerLine);

    // 2. THREE FLUSH EMBEDDED INDUCTION DOCKING PADS (under apparatus positions)
    const padPositions = [
      { x: -0.82, z: -0.06, r: 0.30 },
      { x: 0.0, z: -0.06, r: 0.36 },
      { x: 0.78, z: -0.10, r: 0.30 }
    ];
    padPositions.forEach(({ x, z, r }) => {
      const padDisc = new THREE.Mesh(
        new THREE.CylinderGeometry(r, r * 1.03, 0.004, 32),
        darkAnodizedMat
      );
      padDisc.position.set(x, 1.0615, z);
      group.add(padDisc);

      const outerRing = new THREE.Mesh(
        new THREE.TorusGeometry(r, 0.007, 8, 36),
        satinTitaniumMat
      );
      outerRing.rotation.x = Math.PI / 2;
      outerRing.position.set(x, 1.063, z);
      group.add(outerRing);

      const glowRing = new THREE.Mesh(
        new THREE.TorusGeometry(r * 0.82, 0.005, 8, 36),
        accentGlowMat
      );
      glowRing.rotation.x = Math.PI / 2;
      glowRing.position.set(x, 1.0635, z);
      group.add(glowRing);
    });

    // 3. SCULPTED CANTILEVERED Y/V-PROFILE MONOCOQUE TITANIUM PEDESTALS (x = ±1.02)
    [-1.02, 1.02].forEach((px) => {
      const ped = new THREE.Group();
      ped.position.set(px, 0, 0);

      // Heavy chamfered dark-anodized base sled (spans y=0..0.18 so it grounds cleanly in both school & dais modes)
      const baseSled = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.165, 1.14), darkAnodizedMat);
      baseSled.position.set(0, 0.0825, 0);
      baseSled.castShadow = true;
      baseSled.receiveShadow = true;
      ped.add(baseSled);

      const sledCap = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.024, 1.02), satinTitaniumMat);
      sledCap.position.set(0, 0.175, 0);
      ped.add(sledCap);

      // Glowing under-chassis ambient accent strips along base sled flanks
      [-0.132, 0.132].forEach((sx) => {
        const sledGlow = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.014, 0.96), accentGlowMat);
        sledGlow.position.set(sx, 0.158, 0);
        ped.add(sledGlow);
      });

      // Lower central monocoque V-stem rising from sled to junction node (y = 0.18 -> 0.44)
      const lowerStem = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.30, 0.34), obsidianMat);
      lowerStem.position.set(0, 0.32, -0.02);
      lowerStem.castShadow = true;
      ped.add(lowerStem);

      // Sculpted brushed-titanium junction hub at y = 0.42
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.18, 20), satinTitaniumMat);
      hub.rotation.z = Math.PI / 2;
      hub.position.set(0, 0.42, -0.02);
      ped.add(hub);

      // Forward & rear angled cantilevered Y-arms sweeping outward to support the deck
      const armGeo = new THREE.BoxGeometry(0.125, 0.62, 0.14);
      const frontArm = new THREE.Mesh(armGeo, obsidianMat);
      frontArm.position.set(0, 0.69, 0.21);
      frontArm.rotation.x = 0.46;
      frontArm.castShadow = true;
      ped.add(frontArm);

      const rearArm = new THREE.Mesh(armGeo, obsidianMat);
      rearArm.position.set(0, 0.69, -0.25);
      rearArm.rotation.x = -0.46;
      rearArm.castShadow = true;
      ped.add(rearArm);

      // Satin titanium outer bevel fins on the Y-arms + recessed status LED slit
      const finX = px < 0 ? -0.068 : 0.068;
      const finGeo = new THREE.BoxGeometry(0.016, 0.56, 0.045);
      const frontFin = new THREE.Mesh(finGeo, satinTitaniumMat);
      frontFin.position.set(finX, 0.69, 0.21);
      frontFin.rotation.x = 0.46;
      ped.add(frontFin);

      const rearFin = new THREE.Mesh(finGeo, satinTitaniumMat);
      rearFin.position.set(finX, 0.69, -0.25);
      rearFin.rotation.x = -0.46;
      ped.add(rearFin);

      const ledSlit = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.18, 0.018), accentGlowMat);
      ledSlit.position.set(finX * 1.06, 0.34, -0.02);
      ped.add(ledSlit);

      // Upper deck mounting saddle bridging the Y-arm tips
      const saddle = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.04, 0.92), darkAnodizedMat);
      saddle.position.set(0, 0.945, -0.02);
      ped.add(saddle);

      group.add(ped);
    });

    // 4. CENTRAL FLOATING POWER-CORE SPINE & SMOKED-GLASS EQUIPMENT BRIDGE (y = 0.42)
    const coreSpine = new THREE.Mesh(
      new THREE.CylinderGeometry(0.042, 0.042, 1.98, 16),
      darkAnodizedMat
    );
    coreSpine.rotation.z = Math.PI / 2;
    coreSpine.position.set(0, 0.42, -0.02);
    group.add(coreSpine);

    // Luminous energy conduit rod running along the power-core spine
    const energyRod = new THREE.Mesh(
      new THREE.CylinderGeometry(0.014, 0.014, 1.88, 12),
      accentGlowMat
    );
    energyRod.rotation.z = Math.PI / 2;
    energyRod.position.set(0, 0.42, 0.028);
    group.add(energyRod);

    // Precision machined titanium collar clamps along the spine
    [-0.66, 0, 0.66].forEach((cx) => {
      const collar = new THREE.Mesh(new THREE.TorusGeometry(0.056, 0.012, 10, 24), satinTitaniumMat);
      collar.rotation.y = Math.PI / 2;
      collar.position.set(cx, 0.42, -0.02);
      group.add(collar);
    });

    // Floating transparent smoked-glass equipment bridge above the spine
    const glassBridge = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.02, 0.62), bridgeGlassMat);
    glassBridge.position.set(0, 0.47, -0.02);
    glassBridge.receiveShadow = true;
    group.add(glassBridge);

    [-0.31, 0.31].forEach((bz) => {
      const edgeTrim = new THREE.Mesh(new THREE.BoxGeometry(1.80, 0.016, 0.016), satinTitaniumMat);
      edgeTrim.position.set(0, 0.47, -0.02 + bz);
      group.add(edgeTrim);
    });

    // 5. REAR ANODIZED TITANIUM SENSOR GANTRY RAIL WITH DUAL GLOWING STATUS NODES
    const gantryBar = new THREE.Mesh(new THREE.BoxGeometry(2.54, 0.028, 0.036), darkAnodizedMat);
    gantryBar.position.set(0, 1.215, -0.62);
    group.add(gantryBar);

    const gantryTrim = new THREE.Mesh(new THREE.BoxGeometry(2.46, 0.008, 0.042), satinTitaniumMat);
    gantryTrim.position.set(0, 1.232, -0.62);
    group.add(gantryTrim);

    [-1.16, 0, 1.16].forEach((rx) => {
      const pylon = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.16, 0.048), satinTitaniumMat);
      pylon.position.set(rx, 1.138, -0.62);
      pylon.rotation.x = -0.14;
      group.add(pylon);
    });

    [-0.58, 0.58].forEach((nx) => {
      const sensorPod = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.042, 0.052), obsidianMat);
      sensorPod.position.set(nx, 1.218, -0.615);
      group.add(sensorPod);

      const statusNode = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.012, 0.012), accentGlowMat);
      statusNode.position.set(nx, 1.218, -0.586);
      group.add(statusNode);
    });

    // 6. FLOATING HOLOGRAPHIC GLASS HUD TERMINAL (front-right corner)
    const consoleGroup = new THREE.Group();
    consoleGroup.position.set(1.12, 1.062, 0.44);
    consoleGroup.rotation.y = -0.32;

    // Machined titanium holographic emitter base
    const emitterBase = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.115, 0.026, 24), obsidianMat);
    emitterBase.position.y = 0.013;
    consoleGroup.add(emitterBase);

    const emitterTrim = new THREE.Mesh(new THREE.TorusGeometry(0.092, 0.007, 8, 28), satinTitaniumMat);
    emitterTrim.rotation.x = Math.PI / 2;
    emitterTrim.position.y = 0.026;
    consoleGroup.add(emitterTrim);

    const emitterRing = new THREE.Mesh(new THREE.TorusGeometry(0.064, 0.005, 8, 28), accentGlowMat);
    emitterRing.rotation.x = Math.PI / 2;
    emitterRing.position.y = 0.028;
    consoleGroup.add(emitterRing);

    // Subtle glowing projection cone rising from the emitter base
    const projBeam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.13, 0.05, 0.10, 16, 1, true),
      new THREE.MeshBasicMaterial({
        color: st.colorInt,
        transparent: true,
        opacity: 0.14,
        side: THREE.DoubleSide,
        depthWrite: false
      })
    );
    projBeam.position.set(0, 0.075, -0.01);
    consoleGroup.add(projBeam);

    // Frameless tilted translucent holographic glass HUD panel
    const hudHolder = new THREE.Group();
    hudHolder.position.set(0, 0.145, 0);
    hudHolder.rotation.x = -0.52;

    const hudBackGlass = new THREE.Mesh(
      new THREE.BoxGeometry(0.36, 0.23, 0.006),
      this._createGlassMaterial(THREE, {
        color: st.colorInt,
        opacity: 0.22,
        roughness: 0.05,
        metalness: 0.1
      })
    );
    hudHolder.add(hudBackGlass);

    const { done: hudDone, total: hudTotal } = this._getGradeMastery(st.grade, visitedSet);
    const screenTex = makeConsoleScreenTexture(THREE, st, hudDone, hudTotal);
    const screenMat = new THREE.MeshBasicMaterial({
      map: screenTex,
      transparent: true,
      opacity: 0.92
    });
    const screen = new THREE.Mesh(
      new THREE.PlaneGeometry(0.34, 0.21),
      screenMat
    );
    screen.position.z = 0.005;
    hudHolder.add(screen);
    this.consoleScreenRefs.push({ st, material: screenMat });

    // Glowing telemetry edge rails (top & bottom of frameless HUD)
    [-0.118, 0.118].forEach((ey) => {
      const edgeBar = new THREE.Mesh(new THREE.BoxGeometry(0.365, 0.007, 0.01), cyanHudMat);
      edgeBar.position.set(0, ey, 0.002);
      hudHolder.add(edgeBar);
    });

    // Minimal machined titanium corner micro-clamps
    [-0.175, 0.175].forEach((cx) => {
      const clamp = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.042, 0.014), aluminumMat);
      clamp.position.set(cx, -0.095, 0);
      hudHolder.add(clamp);
    });

    consoleGroup.add(hudHolder);
    group.add(consoleGroup);

    // Dedicated Konsept A — Nordic Slate & Honey-Oak Monolith Lab Bench ('school' mode only, exact y_top = 1.062)
    const schoolBenchGroup = new THREE.Group();
    const slateMat = schoolSlateMat || new THREE.MeshStandardMaterial({ color: 0x242930, roughness: 0.40, metalness: 0.14 });
    const oakMat = schoolOakMat || new THREE.MeshStandardMaterial({ color: 0xba854f, roughness: 0.54, metalness: 0.04 });
    const cubbyBackMat = schoolCubbyBackMat || new THREE.MeshStandardMaterial({ color: 0x1e2329, roughness: 0.72, metalness: 0.06 });
    const pedestalMat = schoolPedestalMat || new THREE.MeshStandardMaterial({ color: 0x262c34, roughness: 0.48, metalness: 0.16 });
    const tabletMat = schoolTabletMat || new THREE.MeshStandardMaterial({ color: 0x1b2027, roughness: 0.34, metalness: 0.38 });
    const trimMetalMat = aluminumMat || satinTitaniumMat;
    const accentBrassMat = brassMat || satinTitaniumMat;

    // 1. Thick crisp matte charcoal-slate lab countertop slab (2.84 x 0.085 x 1.42m, exact top y = 1.062)
    const slateTop = new THREE.Mesh(new THREE.BoxGeometry(2.84, 0.085, 1.42), slateMat);
    slateTop.position.set(0, 1.0195, 0);
    slateTop.castShadow = true;
    slateTop.receiveShadow = true;
    schoolBenchGroup.add(slateTop);

    // Slim brushed-aluminum perimeter edge trim strip + subtle brass corner accents around the countertop
    const trimFBGeo = new THREE.BoxGeometry(2.852, 0.016, 0.012);
    [-0.712, 0.712].forEach((tz) => {
      const trim = new THREE.Mesh(trimFBGeo, trimMetalMat);
      trim.position.set(0, 1.0195, tz);
      trim.receiveShadow = true;
      schoolBenchGroup.add(trim);
    });
    const trimLRGeo = new THREE.BoxGeometry(0.012, 0.016, 1.432);
    [-1.422, 1.422].forEach((tx) => {
      const trim = new THREE.Mesh(trimLRGeo, trimMetalMat);
      trim.position.set(tx, 1.0195, 0);
      trim.receiveShadow = true;
      schoolBenchGroup.add(trim);
    });
    // Subtle satin-brass corner L-caps on the countertop rim
    const cornerCapGeo = new THREE.BoxGeometry(0.042, 0.020, 0.042);
    [[-1.408, -0.698], [1.408, -0.698], [-1.408, 0.698], [1.408, 0.698]].forEach(([cx, cz]) => {
      const cap = new THREE.Mesh(cornerCapGeo, accentBrassMat);
      cap.position.set(cx, 1.0195, cz);
      schoolBenchGroup.add(cap);
    });

    // 1b. Recessed Laboratory Power & Low-Voltage DC Utility Pod (rear-left edge, clear of all apparatus)
    const podGroup = new THREE.Group();
    podGroup.position.set(-1.04, 1.062, -0.56);
    const podPlate = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.010, 0.145), trimMetalMat);
    podPlate.position.y = 0.005;
    podPlate.receiveShadow = true;
    podGroup.add(podPlate);
    const podInsert = new THREE.Mesh(new THREE.BoxGeometry(0.345, 0.012, 0.112), darkAnodizedMat);
    podInsert.position.y = 0.006;
    podGroup.add(podInsert);
    // Two recessed European AC ground-socket wells
    [-0.105, -0.025].forEach((sx) => {
      const well = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.008, 16), cubbyBackMat);
      well.position.set(sx, 0.011, 0);
      podGroup.add(well);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.024, 0.0025, 6, 18), trimMetalMat);
      ring.rotation.x = Math.PI / 2;
      ring.position.set(sx, 0.013, 0);
      podGroup.add(ring);
    });
    // Low-voltage DC lab banana-jack binding terminals (red + / black -)
    const redJackMat = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.35, metalness: 0.15 });
    const blkJackMat = new THREE.MeshStandardMaterial({ color: 0x171b21, roughness: 0.42, metalness: 0.25 });
    [[0.055, redJackMat], [0.105, blkJackMat]].forEach(([jx, jMat]) => {
      const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.013, 0.016, 12), jMat);
      collar.position.set(jx, 0.016, -0.015);
      const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.022, 10), accentBrassMat);
      pin.position.set(jx, 0.020, -0.015);
      podGroup.add(collar, pin);
    });
    // Small rocker switch & braided instrument power cable entering grommet
    const rocker = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.014, 0.016), redJackMat);
    rocker.position.set(0.145, 0.014, 0.015);
    rocker.rotation.z = 0.16;
    podGroup.add(rocker);
    // Recessed stainless cable grommet on rear-right
    const grommet = new THREE.Mesh(new THREE.TorusGeometry(0.032, 0.005, 8, 20), trimMetalMat);
    grommet.rotation.x = Math.PI / 2;
    grommet.position.set(1.06, 1.063, -0.56);
    const grommetHole = new THREE.Mesh(new THREE.CylinderGeometry(0.029, 0.029, 0.004, 16), cubbyBackMat);
    grommetHole.position.set(1.06, 1.0625, -0.56);
    schoolBenchGroup.add(podGroup, grommet, grommetHole);

    // Subtle braided power cord looping cleanly from rear-right grommet to tablet dock
    if (THREE.CatmullRomCurve3 && THREE.TubeGeometry) {
      const cableCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(1.06, 1.063, -0.56),
        new THREE.Vector3(1.22, 1.068, -0.32),
        new THREE.Vector3(1.26, 1.068, 0.08),
        new THREE.Vector3(1.18, 1.072, 0.36)
      ]);
      const cableMesh = new THREE.Mesh(
        new THREE.TubeGeometry(cableCurve, 18, 0.0055, 8, false),
        blkJackMat
      );
      cableMesh.castShadow = true;
      schoolBenchGroup.add(cableMesh);
    }

    // 2. Warm honey-oak under-deck open cubby storage apron (y = 0.78..0.977)
    const cubbyBottom = new THREE.Mesh(new THREE.BoxGeometry(2.74, 0.028, 1.32), oakMat);
    cubbyBottom.position.set(0, 0.794, 0);
    cubbyBottom.castShadow = true;
    cubbyBottom.receiveShadow = true;
    schoolBenchGroup.add(cubbyBottom);

    // Left & right vertical honey-oak side cheeks
    const cubbySideGeo = new THREE.BoxGeometry(0.032, 0.197, 1.32);
    [-1.354, 1.354].forEach((sx) => {
      const side = new THREE.Mesh(cubbySideGeo, oakMat);
      side.position.set(sx, 0.8785, 0);
      side.castShadow = true;
      side.receiveShadow = true;
      schoolBenchGroup.add(side);
    });

    // Center vertical honey-oak divider creating dual open storage cubbies
    const centerDivider = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.170, 1.30), oakMat);
    centerDivider.position.set(0, 0.893, 0);
    centerDivider.castShadow = true;
    centerDivider.receiveShadow = true;
    schoolBenchGroup.add(centerDivider);

    // Subtle dark interior partition panel for realistic cubby shadow depth
    const cubbyBack = new THREE.Mesh(new THREE.BoxGeometry(2.68, 0.168, 0.024), cubbyBackMat);
    cubbyBack.position.set(0, 0.892, 0);
    cubbyBack.receiveShadow = true;
    schoolBenchGroup.add(cubbyBack);

    // 3. Sculpted matte-charcoal central monolith pedestal with recessed toe-kick & vertical aluminum trim
    const monolithPedestal = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.72, 0.72), pedestalMat);
    monolithPedestal.position.set(0, 0.42, 0);
    monolithPedestal.castShadow = true;
    monolithPedestal.receiveShadow = true;
    schoolBenchGroup.add(monolithPedestal);

    // Recessed shadow toe-kick plinth grounded cleanly on floor (y = 0..0.06)
    const toeKick = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.06, 0.64), darkAnodizedMat);
    toeKick.position.set(0, 0.03, 0);
    toeKick.castShadow = true;
    toeKick.receiveShadow = true;
    schoolBenchGroup.add(toeKick);

    // Subtle brushed-aluminum vertical architectural reveal strips on pedestal flanks
    [-0.482, 0.482].forEach((px) => {
      const vTrim = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.68, 0.026), trimMetalMat);
      vTrim.position.set(px, 0.42, 0.34);
      schoolBenchGroup.add(vTrim);
    });
    // Subtle front cabinet service door seam & recessed brushed handle
    const seamLine = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.64, 0.004), cubbyBackMat);
    seamLine.position.set(0, 0.42, 0.362);
    const doorHandleL = new THREE.Mesh(new THREE.BoxGeometry(0.010, 0.11, 0.014), trimMetalMat);
    doorHandleL.position.set(-0.045, 0.54, 0.365);
    const doorHandleR = doorHandleL.clone();
    doorHandleR.position.x = 0.045;
    schoolBenchGroup.add(seamLine, doorHandleL, doorHandleR);

    // 4. Precision angled corner tablet dock (front-right corner at y = 1.062, brushed aluminum edge trim)
    const schoolTabletGroup = new THREE.Group();
    schoolTabletGroup.position.set(1.12, 1.062, 0.45);
    schoolTabletGroup.rotation.y = -0.32;

    const dockBase = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.026, 0.14), tabletMat);
    dockBase.position.set(0, 0.013, 0);
    dockBase.castShadow = true;
    dockBase.receiveShadow = true;
    schoolTabletGroup.add(dockBase);

    const dockTrim = new THREE.Mesh(new THREE.BoxGeometry(0.326, 0.006, 0.146), trimMetalMat);
    dockTrim.position.set(0, 0.025, 0);
    schoolTabletGroup.add(dockTrim);

    const tabletHolder = new THREE.Group();
    tabletHolder.position.set(0, 0.104, 0.006);
    tabletHolder.rotation.x = -0.58;

    const tabletFrame = new THREE.Mesh(new THREE.BoxGeometry(0.368, 0.238, 0.012), trimMetalMat);
    tabletFrame.position.z = -0.002;
    tabletFrame.castShadow = true;
    tabletHolder.add(tabletFrame);

    const tabletBezel = new THREE.Mesh(new THREE.BoxGeometry(0.358, 0.228, 0.014), tabletMat);
    tabletBezel.castShadow = true;
    tabletHolder.add(tabletBezel);

    const schoolScreenMat = new THREE.MeshBasicMaterial({
      map: screenTex
    });
    const schoolScreen = new THREE.Mesh(new THREE.PlaneGeometry(0.335, 0.205), schoolScreenMat);
    schoolScreen.position.z = 0.008;
    tabletHolder.add(schoolScreen);
    this.consoleScreenRefs.push({ st, material: schoolScreenMat });

    schoolTabletGroup.add(tabletHolder);
    schoolBenchGroup.add(schoolTabletGroup);

    const isSchoolInit = this.lightingMode === 'school';
    sciFiBenchGroup.visible = !isSchoolInit;
    schoolBenchGroup.visible = isSchoolInit;
    parentGroup.add(sciFiBenchGroup);
    parentGroup.add(schoolBenchGroup);

    return { sciFiBenchGroup, schoolBenchGroup };
  }

  _buildStationApparatus(THREE, group, grade, colorInt, {
    brassMat,
    copperMat,
    darkSteelMat,
    clearGlassMat,
    carbonMat,
    titaniumMat,
    cyanEmitMat,
    pickHitMat,
    bloomHaloTex
  }) {
    const surfaceY = 1.062;
    const oakBaseMat = new THREE.MeshStandardMaterial({
      color: 0xb6814e,
      map: this.themeRefs?.materials?.walnutTex?.map || null,
      roughnessMap: this.themeRefs?.materials?.walnutTex?.roughnessMap || null,
      roughness: 0.56,
      metalness: 0.04,
      envMapIntensity: 0.85
    });
    const darkWalnutMat = new THREE.MeshStandardMaterial({
      color: 0x6e4a2e,
      map: this.themeRefs?.materials?.walnutTex?.map || null,
      roughnessMap: this.themeRefs?.materials?.walnutTex?.roughnessMap || null,
      roughness: 0.48,
      metalness: 0.06,
      envMapIntensity: 0.92
    });
    const matteSlateMat = new THREE.MeshStandardMaterial({
      color: 0x23272e,
      roughness: 0.46,
      metalness: 0.36,
      envMapIntensity: 1.1
    });
    const brushedSteelMat = new THREE.MeshStandardMaterial({
      color: 0xd0d6dc,
      roughness: 0.22,
      metalness: 0.88,
      envMapIntensity: 1.55
    });
    const chromeSteelMat = new THREE.MeshStandardMaterial({
      color: 0xe6ebf0,
      roughness: 0.08,
      metalness: 0.96,
      envMapIntensity: 1.95
    });
    const warmBrassMat = new THREE.MeshStandardMaterial({
      color: 0xd0a252,
      roughness: 0.20,
      metalness: 0.90,
      envMapIntensity: 1.72
    });
    const realCopperMat = new THREE.MeshStandardMaterial({
      color: 0xc87042,
      roughness: 0.24,
      metalness: 0.88,
      envMapIntensity: 1.58
    });
    const satinCeramicMat = new THREE.MeshStandardMaterial({
      color: 0xeee9df,
      roughness: 0.36,
      metalness: 0.06,
      envMapIntensity: 0.95
    });
    const labWaterMat = this._createGlassMaterial(THREE, {
      color: 0x76b8c7,
      opacity: 0.34,
      roughness: 0.06,
      ior: 1.33,
      envMapIntensity: 1.55
    });
    const flintGlassMat = this._createGlassMaterial(THREE, {
      color: 0xeaf6fa,
      opacity: 0.34,
      roughness: 0.03,
      ior: 1.62,
      reflectivity: 1.0,
      envMapIntensity: 2.05
    });
    const crimsonLiquidMat = new THREE.MeshStandardMaterial({
      color: 0xb92222,
      roughness: 0.16,
      metalness: 0.08,
      envMapIntensity: 1.1
    });
    const tealAccentMat = new THREE.MeshStandardMaterial({
      color: 0x0f766e,
      roughness: 0.28,
      metalness: 0.42,
      envMapIntensity: 1.35
    });
    const redInsulMat = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.38, metalness: 0.12 });
    const blkInsulMat = new THREE.MeshStandardMaterial({ color: 0x181c22, roughness: 0.46, metalness: 0.18 });

    // Shared micro-detail geometries (pooled per apparatus call)
    const screwGeo = new THREE.CylinderGeometry(0.0065, 0.0065, 0.005, 10);
    const footGeo = new THREE.CylinderGeometry(0.014, 0.016, 0.008, 10);
    const addCornerScrews = (parent, w, d, topY, cx = 0, cz = 0, inset = 0.032) => {
      const hx = w * 0.5 - inset;
      const hz = d * 0.5 - inset;
      [[-hx, -hz], [hx, -hz], [-hx, hz], [hx, hz]].forEach(([sx, sz]) => {
        const sc = new THREE.Mesh(screwGeo, warmBrassMat);
        sc.position.set(cx + sx, topY + 0.0025, cz + sz);
        parent.add(sc);
      });
    };
    const addRubberFeet = (parent, w, d, baseY, cx = 0, cz = 0, inset = 0.045) => {
      const hx = w * 0.5 - inset;
      const hz = d * 0.5 - inset;
      [[-hx, -hz], [hx, -hz], [-hx, hz], [hx, hz]].forEach(([fx, fz]) => {
        const ft = new THREE.Mesh(footGeo, blkInsulMat);
        ft.position.set(cx + fx, baseY + 0.004, cz + fz);
        parent.add(ft);
      });
    };
    const addBindingPost = (parent, x, y, z, collarMat = redInsulMat) => {
      const washer = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.017, 0.006, 12), warmBrassMat);
      washer.position.set(x, y + 0.003, z);
      const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.013, 0.022, 12), collarMat);
      collar.position.set(x, y + 0.017, z);
      const stud = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.022, 10), warmBrassMat);
      stud.position.set(x, y + 0.034, z);
      const nut = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.013, 0.012, 8), warmBrassMat);
      nut.position.set(x, y + 0.044, z);
      parent.add(washer, collar, stud, nut);
    };
    const addWire = (parent, pts, radius = 0.005, mat = realCopperMat) => {
      if (!THREE.CatmullRomCurve3 || !THREE.TubeGeometry) return;
      const curve = new THREE.CatmullRomCurve3(pts.map(([x, y, z]) => new THREE.Vector3(x, y, z)));
      const wire = new THREE.Mesh(new THREE.TubeGeometry(curve, 20, radius, 8, false), mat);
      wire.castShadow = true;
      parent.add(wire);
    };

    // Helper: calibrated analog dial meter face (ammeter / galvanometer / microammeter)
    const makeDialMat = (unitText, needleAng = 0.42) => {
      const c = document.createElement('canvas');
      c.width = 256; c.height = 256;
      const g = c.getContext('2d');
      g.fillStyle = '#f8f4eb'; g.fillRect(0, 0, 256, 256);
      g.strokeStyle = '#d4cbbd'; g.lineWidth = 6;
      g.strokeRect(8, 8, 240, 240);
      // Mirror arc for parallax-free lab reading
      g.strokeStyle = '#cbd5e1'; g.lineWidth = 8;
      g.beginPath(); g.arc(128, 148, 74, Math.PI * 1.15, Math.PI * 1.85); g.stroke();
      g.strokeStyle = '#1e242c'; g.lineWidth = 3.5;
      g.beginPath(); g.arc(128, 148, 96, Math.PI * 1.15, Math.PI * 1.85); g.stroke();
      for (let i = 0; i <= 20; i++) {
        const a = Math.PI * 1.15 + (i / 20) * Math.PI * 0.70;
        const isMajor = i % 4 === 0;
        const r1 = isMajor ? 78 : 87;
        g.lineWidth = isMajor ? 3.5 : 1.6;
        g.beginPath();
        g.moveTo(128 + Math.cos(a) * r1, 148 + Math.sin(a) * r1);
        g.lineTo(128 + Math.cos(a) * 96, 148 + Math.sin(a) * 96);
        g.stroke();
      }
      const na = Math.PI * 1.15 + needleAng * Math.PI * 0.70;
      g.strokeStyle = '#b91c1c'; g.lineWidth = 3.5;
      g.beginPath(); g.moveTo(128, 148); g.lineTo(128 + Math.cos(na) * 88, 148 + Math.sin(na) * 88); g.stroke();
      g.fillStyle = '#1e242c'; g.beginPath(); g.arc(128, 148, 9, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#d0a252'; g.beginPath(); g.arc(128, 148, 4, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#1e242c';
      g.font = '700 34px "JetBrains Mono", monospace'; g.textAlign = 'center';
      g.fillText(unitText, 128, 214);
      const tex = new THREE.CanvasTexture(c);
      if ('colorSpace' in tex && THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
      return new THREE.MeshStandardMaterial({ map: tex, roughness: 0.38, metalness: 0.05 });
    };

    // Helper: graduated milliliter scale overlay for Archimedes glass cylinder
    const makeGraduatedCylMat = () => {
      const c = document.createElement('canvas');
      c.width = 512; c.height = 512;
      const g = c.getContext('2d');
      g.clearRect(0, 0, 512, 512);
      g.strokeStyle = 'rgba(255, 255, 255, 0.88)';
      g.fillStyle = 'rgba(255, 255, 255, 0.92)';
      g.font = '700 20px "JetBrains Mono", monospace';
      g.textAlign = 'left';
      for (let i = 1; i <= 25; i++) {
        const y = 472 - i * 17;
        const isMajor = i % 5 === 0;
        g.lineWidth = isMajor ? 3 : 1.6;
        const tickLen = isMajor ? 58 : 28;
        g.beginPath();
        g.moveTo(210, y);
        g.lineTo(210 + tickLen, y);
        g.stroke();
        if (isMajor) {
          g.fillText(`${i * 20} mL`, 276, y + 6);
        }
      }
      const tex = new THREE.CanvasTexture(c);
      if ('colorSpace' in tex && THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
      return new THREE.MeshBasicMaterial({
        map: tex,
        transparent: true,
        opacity: 0.92,
        depthWrite: false,
        side: THREE.DoubleSide
      });
    };

    // Helper: ceramic thermometer °C scale texture
    const makeThermScaleMat = () => {
      const c = document.createElement('canvas');
      c.width = 128; c.height = 512;
      const g = c.getContext('2d');
      g.fillStyle = '#f2ede3'; g.fillRect(0, 0, 128, 512);
      g.strokeStyle = '#272c33';
      g.fillStyle = '#1e242c';
      g.font = '700 18px "JetBrains Mono", monospace';
      for (let i = 0; i <= 20; i++) {
        const y = 468 - i * 20;
        const major = i % 4 === 0;
        g.lineWidth = major ? 2.8 : 1.4;
        g.beginPath();
        g.moveTo(14, y); g.lineTo(major ? 44 : 30, y);
        g.moveTo(84, y); g.lineTo(major ? 114 : 98, y);
        g.stroke();
        if (major) {
          g.textAlign = 'right';
          g.fillText(`${i * 5}°`, 122, y - 5);
        }
      }
      g.textAlign = 'center';
      g.font = '700 22px "JetBrains Mono", monospace';
      g.fillText('°C', 64, 34);
      const tex = new THREE.CanvasTexture(c);
      if ('colorSpace' in tex && THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
      return new THREE.MeshStandardMaterial({ map: tex, roughness: 0.36, metalness: 0.05 });
    };

    // Helper: N/E/S/W brass compass rose face
    const makeCompassDialMat = () => {
      const c = document.createElement('canvas');
      c.width = 256; c.height = 256;
      const g = c.getContext('2d');
      g.fillStyle = '#f6f1e6'; g.fillRect(0, 0, 256, 256);
      g.strokeStyle = '#262b32'; g.lineWidth = 4;
      g.beginPath(); g.arc(128, 128, 110, 0, Math.PI * 2); g.stroke();
      for (let i = 0; i < 36; i++) {
        const a = (i / 36) * Math.PI * 2;
        const r1 = i % 9 === 0 ? 86 : (i % 3 === 0 ? 96 : 102);
        g.lineWidth = i % 9 === 0 ? 3.5 : 1.5;
        g.beginPath();
        g.moveTo(128 + Math.cos(a) * r1, 128 + Math.sin(a) * r1);
        g.lineTo(128 + Math.cos(a) * 110, 128 + Math.sin(a) * 110);
        g.stroke();
      }
      g.fillStyle = '#b91c1c';
      g.font = '800 28px Outfit, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText('N', 128, 60);
      g.fillStyle = '#1e242c';
      g.fillText('S', 128, 198);
      g.fillText('E', 196, 128);
      g.fillText('W', 60, 128);
      const tex = new THREE.CanvasTexture(c);
      if ('colorSpace' in tex && THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
      return new THREE.MeshStandardMaterial({ map: tex, roughness: 0.38, metalness: 0.06 });
    };

    // Helper: millimeter ruler texture for optical bench rail
    const makeRulerMat = () => {
      const c = document.createElement('canvas');
      c.width = 512; c.height = 64;
      const g = c.getContext('2d');
      g.fillStyle = '#d4dae2'; g.fillRect(0, 0, 512, 64);
      g.strokeStyle = '#1e242c'; g.fillStyle = '#1e242c';
      g.font = '700 14px "JetBrains Mono", monospace';
      g.textAlign = 'center';
      for (let i = 0; i <= 50; i++) {
        const x = 10 + i * 9.8;
        const major = i % 5 === 0;
        g.lineWidth = major ? 2 : 1;
        g.beginPath();
        g.moveTo(x, 0);
        g.lineTo(x, major ? 26 : 14);
        g.stroke();
        if (major && i % 10 === 0) g.fillText(`${i * 2}`, x, 46);
      }
      const tex = new THREE.CanvasTexture(c);
      if ('colorSpace' in tex && THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
      return new THREE.MeshStandardMaterial({ map: tex, roughness: 0.30, metalness: 0.72, envMapIntensity: 1.3 });
    };

    if (grade === 9) {
      // === 9. SINIF: Eğik Düzlem & Dinamometre + Arşimet Dereceli Cam Silindiri + Bakır Kalorimetre & Termometre ===

      // 1. Eğik Düzlem, Pirinç Kütle ve Dinamometre (x = -0.82)
      const rampGroup = new THREE.Group();
      rampGroup.position.set(-0.82, surfaceY, 0.02);
      // Chamfered two-tier oak plinth with brass corner screws & rubber feet
      addRubberFeet(rampGroup, 0.68, 0.34, 0);
      const rampSubBase = new THREE.Mesh(new THREE.BoxGeometry(0.70, 0.016, 0.36), darkWalnutMat);
      rampSubBase.position.y = 0.014; rampSubBase.castShadow = true; rampSubBase.receiveShadow = true;
      const rampBase = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.024, 0.32), oakBaseMat);
      rampBase.position.y = 0.032; rampBase.castShadow = true; rampBase.receiveShadow = true;
      addCornerScrews(rampGroup, 0.66, 0.32, 0.044);

      // Vertical brushed steel support post with brass flange, locking collar & thumbscrew
      const postFlange = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.038, 0.014, 18), warmBrassMat);
      postFlange.position.set(-0.26, 0.051, 0);
      const rampPost = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.017, 0.44, 16), brushedSteelMat);
      rampPost.position.set(-0.26, 0.27, 0); rampPost.castShadow = true;
      const postCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.036, 16), warmBrassMat);
      postCollar.position.set(-0.26, 0.36, 0);
      const thumbScrew = new THREE.Mesh(new THREE.CylinderGeometry(0.010, 0.010, 0.035, 10), warmBrassMat);
      thumbScrew.rotation.z = Math.PI / 2;
      thumbScrew.position.set(-0.295, 0.36, 0);

      // Brass hinge & engraved protractor arc at lower right end of ramp
      const hingePin = new THREE.Mesh(new THREE.CylinderGeometry(0.010, 0.010, 0.25, 12), warmBrassMat);
      hingePin.rotation.x = Math.PI / 2;
      hingePin.position.set(0.29, 0.056, 0);
      const protractorArc = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.005, 8, 24, 0.55), warmBrassMat);
      protractorArc.position.set(0.28, 0.055, 0.125);
      protractorArc.rotation.z = Math.PI - 0.55;

      // Oak inclined board with twin brushed-steel guide rails
      const rampBoard = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.022, 0.24), oakBaseMat);
      rampBoard.position.set(0.02, 0.20, 0);
      rampBoard.rotation.z = -0.44;
      rampBoard.castShadow = true; rampBoard.receiveShadow = true;
      [-0.06, 0.06].forEach((rz) => {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(0.63, 0.008, 0.018), brushedSteelMat);
        rail.position.set(0.02, 0.214, rz);
        rail.rotation.z = -0.44;
        rampGroup.add(rail);
      });

      // Machined brass dynamics cart with 4 miniature steel wheels & front brass hook
      const cartGroup = new THREE.Group();
      cartGroup.position.set(0.04, 0.258, 0);
      cartGroup.rotation.z = -0.44;
      const brassCart = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.076, 0.115), warmBrassMat);
      brassCart.castShadow = true;
      const cartCap = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.012, 0.095), brushedSteelMat);
      cartCap.position.y = 0.042;
      [[-0.044, -0.062], [0.044, -0.062], [-0.044, 0.062], [0.044, 0.062]].forEach(([wx, wz]) => {
        const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.010, 14), chromeSteelMat);
        wheel.rotation.x = Math.PI / 2;
        wheel.position.set(wx, -0.036, wz);
        cartGroup.add(wheel);
      });
      const cartHook = new THREE.Mesh(new THREE.TorusGeometry(0.012, 0.003, 6, 14), warmBrassMat);
      cartHook.position.set(-0.078, 0.006, 0);
      cartGroup.add(brassCart, cartCap, cartHook);

      // Detailed cylindrical spring dynamometer with brass end-caps & tension rod
      const dynGroup = new THREE.Group();
      dynGroup.position.set(-0.14, 0.34, 0);
      dynGroup.rotation.z = Math.PI / 2 - 0.44;
      const springDyn = new THREE.Mesh(new THREE.CylinderGeometry(0.019, 0.019, 0.17, 18), tealAccentMat);
      const dynCapTop = new THREE.Mesh(new THREE.CylinderGeometry(0.021, 0.021, 0.018, 16), warmBrassMat);
      dynCapTop.position.y = 0.088;
      const dynCapBot = dynCapTop.clone(); dynCapBot.position.y = -0.088;
      const dynRod = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.12, 8), chromeSteelMat);
      dynRod.position.y = -0.14;
      dynGroup.add(springDyn, dynCapTop, dynCapBot, dynRod);

      rampGroup.add(rampSubBase, rampBase, postFlange, rampPost, postCollar, thumbScrew, hingePin, protractorArc, rampBoard, cartGroup, dynGroup);
      group.add(rampGroup);

      // 2. Arşimet Dereceli Cam Silindiri (x = 0.04)
      const hydroX = 0.04;
      const hydroZ = -0.02;
      const hydroSubBase = new THREE.Mesh(new THREE.CylinderGeometry(0.255, 0.275, 0.022, 36), darkWalnutMat);
      hydroSubBase.position.set(hydroX, surfaceY + 0.011, hydroZ); hydroSubBase.castShadow = true; hydroSubBase.receiveShadow = true;
      const hydroBase = new THREE.Mesh(new THREE.CylinderGeometry(0.225, 0.245, 0.024, 36), oakBaseMat);
      hydroBase.position.set(hydroX, surfaceY + 0.032, hydroZ); hydroBase.castShadow = true;
      const hydroBrassRim = new THREE.Mesh(new THREE.TorusGeometry(0.208, 0.013, 12, 40), warmBrassMat);
      hydroBrassRim.rotation.x = Math.PI / 2;
      hydroBrassRim.position.set(hydroX, surfaceY + 0.048, hydroZ);
      const glassCyl = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.20, 0.72, 36, 1, true), flintGlassMat);
      glassCyl.position.set(hydroX, surfaceY + 0.405, hydroZ);
      // Etched milliliter graduation scale wrap on glass cylinder
      const gradScaleCyl = new THREE.Mesh(
        new THREE.CylinderGeometry(0.202, 0.202, 0.64, 36, 1, true),
        makeGraduatedCylMat()
      );
      gradScaleCyl.position.set(hydroX, surfaceY + 0.39, hydroZ);
      gradScaleCyl.rotation.y = -Math.PI * 0.5;
      const topRim = new THREE.Mesh(new THREE.TorusGeometry(0.202, 0.010, 12, 40), warmBrassMat);
      topRim.rotation.x = Math.PI / 2;
      topRim.position.set(hydroX, surfaceY + 0.765, hydroZ);
      const waterCol = new THREE.Mesh(new THREE.CylinderGeometry(0.188, 0.188, 0.52, 32), labWaterMat);
      waterCol.position.set(hydroX, surfaceY + 0.305, hydroZ);
      const meniscusRing = new THREE.Mesh(new THREE.TorusGeometry(0.186, 0.005, 8, 36), flintGlassMat);
      meniscusRing.rotation.x = Math.PI / 2;
      meniscusRing.position.set(hydroX, surfaceY + 0.565, hydroZ);
      const floatProbe = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.082, 0.11), oakBaseMat);
      floatProbe.position.set(hydroX - 0.04, surfaceY + 0.56, hydroZ + 0.02);
      const floatEye = new THREE.Mesh(new THREE.TorusGeometry(0.014, 0.0035, 8, 14), warmBrassMat);
      floatEye.position.y = 0.050;
      floatProbe.add(floatEye);
      const denseProbe = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.095, 24), warmBrassMat);
      denseProbe.position.set(hydroX + 0.055, surfaceY + 0.24, hydroZ - 0.03);
      const denseEye = new THREE.Mesh(new THREE.TorusGeometry(0.012, 0.003, 8, 14), warmBrassMat);
      denseEye.position.y = 0.056;
      denseProbe.add(denseEye);
      group.add(hydroSubBase, hydroBase, hydroBrassRim, glassCyl, gradScaleCyl, topRim, waterCol, meniscusRing, floatProbe, denseProbe);
      this.animParts.g9Float = floatProbe;
      this.animParts.g9BrassCube = denseProbe;

      // 3. Bakır Kalorimetre ve Dereceli Cam Termometre (x = 0.78)
      const calX = 0.78;
      const calZ = -0.04;
      const calSubBase = new THREE.Mesh(new THREE.CylinderGeometry(0.215, 0.232, 0.018, 32), darkWalnutMat);
      calSubBase.position.set(calX, surfaceY + 0.009, calZ); calSubBase.castShadow = true;
      const calBase = new THREE.Mesh(new THREE.CylinderGeometry(0.195, 0.205, 0.022, 32), oakBaseMat);
      calBase.position.set(calX, surfaceY + 0.028, calZ); calBase.castShadow = true;
      const calVessel = new THREE.Mesh(new THREE.CylinderGeometry(0.155, 0.155, 0.30, 32), realCopperMat);
      calVessel.position.set(calX, surfaceY + 0.188, calZ); calVessel.castShadow = true;
      // Riveted brass reinforcement bands around copper calorimeter
      [0.10, 0.28].forEach((by) => {
        const band = new THREE.Mesh(new THREE.TorusGeometry(0.157, 0.006, 8, 36), warmBrassMat);
        band.rotation.x = Math.PI / 2;
        band.position.set(calX, surfaceY + by, calZ);
        group.add(band);
      });
      const calLid = new THREE.Mesh(new THREE.CylinderGeometry(0.166, 0.168, 0.028, 32), darkWalnutMat);
      calLid.position.set(calX, surfaceY + 0.350, calZ);
      const calLidRing = new THREE.Mesh(new THREE.TorusGeometry(0.166, 0.005, 8, 36), warmBrassMat);
      calLidRing.rotation.x = Math.PI / 2;
      calLidRing.position.set(calX, surfaceY + 0.362, calZ);
      // Heating coil terminals on lid + short copper jumper leads
      addBindingPost(group, calX - 0.10, surfaceY + 0.364, calZ - 0.05, redInsulMat);
      addBindingPost(group, calX + 0.10, surfaceY + 0.364, calZ - 0.05, blkInsulMat);
      addWire(group, [
        [calX - 0.10, surfaceY + 0.398, calZ - 0.05],
        [calX - 0.15, surfaceY + 0.31, calZ - 0.14],
        [calX - 0.12, surfaceY + 0.06, calZ - 0.19]
      ], 0.0045, redInsulMat);
      addWire(group, [
        [calX + 0.10, surfaceY + 0.398, calZ - 0.05],
        [calX + 0.15, surfaceY + 0.31, calZ - 0.14],
        [calX + 0.12, surfaceY + 0.06, calZ - 0.19]
      ], 0.0045, blkInsulMat);

      // Ceramic thermometer scale plate with °C graduations
      const thermBack = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.62, 0.016), makeThermScaleMat());
      thermBack.position.set(calX + 0.02, surfaceY + 0.525, calZ - 0.02);
      const thermFrame = new THREE.Mesh(new THREE.BoxGeometry(0.103, 0.628, 0.012), warmBrassMat);
      thermFrame.position.set(calX + 0.02, surfaceY + 0.525, calZ - 0.024);
      const thermTube = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.013, 0.58, 16), flintGlassMat);
      thermTube.position.set(calX + 0.02, surfaceY + 0.525, calZ);
      const mercuryCol = new THREE.Mesh(new THREE.CylinderGeometry(0.0065, 0.0065, 0.44, 12), crimsonLiquidMat);
      mercuryCol.position.set(calX + 0.02, surfaceY + 0.44, calZ);
      const stirRod = new THREE.Mesh(new THREE.CylinderGeometry(0.0065, 0.0065, 0.28, 10), warmBrassMat);
      stirRod.position.set(calX - 0.055, surfaceY + 0.46, calZ + 0.04);
      const stirLoop = new THREE.Mesh(new THREE.TorusGeometry(0.022, 0.005, 8, 18), warmBrassMat);
      stirLoop.position.set(calX - 0.055, surfaceY + 0.615, calZ + 0.04);
      group.add(calSubBase, calBase, calVessel, calLid, calLidRing, thermFrame, thermBack, thermTube, mercuryCol, stirRod, stirLoop);
      this.animParts.g9Mercury = mercuryCol;

    } else if (grade === 10) {
      // === 10. SINIF: Newton Beşiği + Analog Ampermetre & Bakır Bobinli Devre + Filaman Ampul ===

      // 1. Newton Beşiği (x = -0.68, z = 0.06)
      const cradleX = -0.68;
      const cradleZ = 0.06;
      addRubberFeet(group, 0.78, 0.38, surfaceY, cradleX, cradleZ);
      const crSubBase = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.024, 0.38), darkWalnutMat);
      crSubBase.position.set(cradleX, surfaceY + 0.018, cradleZ); crSubBase.castShadow = true; crSubBase.receiveShadow = true;
      const crBase = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.032, 0.34), oakBaseMat);
      crBase.position.set(cradleX, surfaceY + 0.044, cradleZ); crBase.castShadow = true; crBase.receiveShadow = true;
      addCornerScrews(group, 0.74, 0.34, surfaceY + 0.060, cradleX, cradleZ);
      group.add(crSubBase, crBase);
      [-0.135, 0.135].forEach((fz) => {
        [-0.32, 0.32].forEach((px) => {
          const sock = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.026, 0.022, 16), warmBrassMat);
          sock.position.set(cradleX + px, surfaceY + 0.070, cradleZ + fz);
          const post = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.52, 16), brushedSteelMat);
          post.position.set(cradleX + px, surfaceY + 0.33, cradleZ + fz);
          post.castShadow = true;
          const elbow = new THREE.Mesh(new THREE.SphereGeometry(0.017, 14, 14), warmBrassMat);
          elbow.position.set(cradleX + px, surfaceY + 0.59, cradleZ + fz);
          group.add(sock, post, elbow);
        });
        const barTop = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.64, 16), brushedSteelMat);
        barTop.rotation.z = Math.PI / 2;
        barTop.position.set(cradleX, surfaceY + 0.59, cradleZ + fz);
        barTop.castShadow = true;
        group.add(barTop);
      });
      const pins = [];
      for (let i = 0; i < 5; i++) {
        const bx = cradleX - 0.20 + i * 0.10;
        const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.0028, 0.0028, 0.34, 8), chromeSteelMat);
        rod.position.set(bx, surfaceY + 0.42, cradleZ);
        const bead = new THREE.Mesh(new THREE.SphereGeometry(0.048, 28, 28), chromeSteelMat);
        bead.position.set(bx, surfaceY + 0.25, cradleZ); bead.castShadow = true;
        const eye = new THREE.Mesh(new THREE.TorusGeometry(0.009, 0.0025, 6, 12), warmBrassMat);
        eye.position.y = 0.049;
        bead.add(eye);
        group.add(rod, bead);
        pins.push({ rod, bead, idx: i });
      }
      this.animParts.g10WavePins = pins;

      // 2. Analog Ampermetre + Bakır Sargılı Bobin & Filaman Ampul Deney Tahtası (x = 0.52)
      const cktX = 0.52;
      const cktZ = -0.02;
      addRubberFeet(group, 1.06, 0.54, surfaceY, cktX, cktZ);
      const boardSub = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.016, 0.54), darkWalnutMat);
      boardSub.position.set(cktX, surfaceY + 0.014, cktZ); boardSub.castShadow = true; boardSub.receiveShadow = true;
      const board = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.024, 0.50), oakBaseMat);
      board.position.set(cktX, surfaceY + 0.032, cktZ); board.castShadow = true; board.receiveShadow = true;
      addCornerScrews(group, 1.02, 0.50, surfaceY + 0.044, cktX, cktZ);
      group.add(boardSub, board);

      // Vintage slanted analog ammeter with brass bezel, glass cover & zero-adjust screw
      const meterBody = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.25, 0.21), matteSlateMat);
      meterBody.position.set(cktX - 0.30, surfaceY + 0.168, cktZ - 0.06); meterBody.castShadow = true;
      const meterRing = new THREE.Mesh(new THREE.BoxGeometry(0.285, 0.222, 0.014), warmBrassMat);
      meterRing.position.set(cktX - 0.30, surfaceY + 0.175, cktZ + 0.046);
      const meterFace = new THREE.Mesh(new THREE.PlaneGeometry(0.258, 0.198), makeDialMat('A', 0.62));
      meterFace.position.set(cktX - 0.30, surfaceY + 0.175, cktZ + 0.054);
      const meterGlass = new THREE.Mesh(new THREE.PlaneGeometry(0.264, 0.204), flintGlassMat);
      meterGlass.position.set(cktX - 0.30, surfaceY + 0.175, cktZ + 0.058);
      const zeroScrew = new THREE.Mesh(new THREE.CylinderGeometry(0.010, 0.010, 0.012, 12), warmBrassMat);
      zeroScrew.rotation.x = Math.PI / 2;
      zeroScrew.position.set(cktX - 0.30, surfaceY + 0.064, cktZ + 0.048);
      group.add(meterBody, meterRing, meterFace, meterGlass, zeroScrew);

      // Multi-turn wound enameled copper inductor coil on phenolic/walnut bobbin
      const coilX = cktX + 0.10;
      const coilY = surfaceY + 0.145;
      const coilZ = cktZ - 0.10;
      const coilIron = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.39, 20), matteSlateMat);
      coilIron.rotation.z = Math.PI / 2;
      coilIron.position.set(coilX, coilY, coilZ);
      group.add(coilIron);
      for (let t = 0; t < 15; t++) {
        const turn = new THREE.Mesh(new THREE.TorusGeometry(0.064, 0.0115, 10, 26), realCopperMat);
        turn.rotation.y = Math.PI / 2;
        turn.position.set(coilX - 0.147 + t * 0.021, coilY, coilZ);
        turn.castShadow = true;
        group.add(turn);
      }
      [-0.168, 0.168].forEach((ex) => {
        const flange = new THREE.Mesh(new THREE.CylinderGeometry(0.096, 0.096, 0.018, 28), darkWalnutMat);
        flange.rotation.z = Math.PI / 2;
        flange.position.set(coilX + ex, coilY, coilZ);
        const bracket = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.095, 0.08), warmBrassMat);
        bracket.position.set(coilX + ex, surfaceY + 0.088, coilZ);
        group.add(flange, bracket);
      });

      // Warm incandescent Edison-style filament bulb in porcelain & brass screw socket
      const bX = cktX + 0.35;
      const bZ = cktZ + 0.09;
      const porcBase = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.080, 0.024, 24), satinCeramicMat);
      porcBase.position.set(bX, surfaceY + 0.054, bZ);
      const bulbSock = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.056, 0.068, 22), warmBrassMat);
      bulbSock.position.set(bX, surfaceY + 0.098, bZ);
      const bulbNeck = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.046, 0.055, 20), flintGlassMat);
      bulbNeck.position.set(bX, surfaceY + 0.148, bZ);
      const bulbGlass = new THREE.Mesh(new THREE.SphereGeometry(0.092, 26, 26), flintGlassMat);
      bulbGlass.position.set(bX, surfaceY + 0.228, bZ);
      const bulbStem = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.012, 0.09, 12), flintGlassMat);
      bulbStem.position.set(bX, surfaceY + 0.175, bZ);
      const bulbFilament = new THREE.Mesh(
        new THREE.TorusGeometry(0.030, 0.0045, 8, 24, Math.PI * 1.4),
        new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xf59e0b, emissiveIntensity: 1.25, roughness: 0.2 })
      );
      bulbFilament.position.set(bX, surfaceY + 0.224, bZ);
      bulbFilament.rotation.z = -0.2;
      group.add(porcBase, bulbSock, bulbNeck, bulbGlass, bulbStem, bulbFilament);

      // Knurled brass binding posts + curved TubeGeometry connecting wires
      const bpY = surfaceY + 0.044;
      addBindingPost(group, cktX - 0.37, bpY, cktZ + 0.16, redInsulMat);
      addBindingPost(group, cktX - 0.23, bpY, cktZ + 0.16, blkInsulMat);
      addBindingPost(group, cktX + 0.10, bpY, cktZ + 0.16, redInsulMat);
      addBindingPost(group, cktX + 0.35, bpY, cktZ - 0.12, blkInsulMat);

      // Realistic curved insulated & bare copper circuit leads
      addWire(group, [
        [cktX - 0.37, bpY + 0.036, cktZ + 0.16],
        [cktX - 0.37, bpY + 0.055, cktZ + 0.09],
        [cktX - 0.35, bpY + 0.065, cktZ + 0.04]
      ], 0.005, redInsulMat);
      addWire(group, [
        [cktX - 0.23, bpY + 0.036, cktZ + 0.16],
        [cktX - 0.06, bpY + 0.062, cktZ + 0.19],
        [cktX + 0.10, bpY + 0.036, cktZ + 0.16]
      ], 0.0055, realCopperMat);
      addWire(group, [
        [cktX + 0.10, bpY + 0.036, cktZ + 0.16],
        [cktX + 0.22, bpY + 0.058, cktZ + 0.16],
        [bX - 0.055, bpY + 0.032, bZ + 0.02]
      ], 0.005, redInsulMat);
      addWire(group, [
        [bX + 0.035, bpY + 0.032, bZ - 0.04],
        [cktX + 0.42, bpY + 0.058, cktZ - 0.03],
        [cktX + 0.35, bpY + 0.036, cktZ - 0.12],
        [coilX + 0.16, coilY - 0.035, coilZ]
      ], 0.005, blkInsulMat);

    } else if (grade === 11) {
      // === 11. SINIF: Alüminyum Optik Ray, İnce Kenarlı Mercek & Cam Üçgen Prizma + Bakır Solenoid & Pusula ===

      // 1. Alüminyum Optik Ray + Işık Kaynağı + Biconvex Mercek + Yüksek-IOR Cam Prizma (x = -0.34)
      const railBase = new THREE.Mesh(new THREE.BoxGeometry(1.40, 0.038, 0.155), brushedSteelMat);
      railBase.position.set(-0.34, surfaceY + 0.026, 0.04); railBase.castShadow = true; railBase.receiveShadow = true;
      const railScaleStrip = new THREE.Mesh(new THREE.PlaneGeometry(1.36, 0.042), makeRulerMat());
      railScaleStrip.rotation.x = -Math.PI / 2;
      railScaleStrip.position.set(-0.34, surfaceY + 0.046, 0.088);
      const railBar = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.018, 0.046), matteSlateMat);
      railBar.position.set(-0.34, surfaceY + 0.052, 0.04);
      // Cast-iron optical bench end feet with brass leveling screws
      [-1.02, 0.34].forEach((fx) => {
        const foot = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.022, 0.24), matteSlateMat);
        foot.position.set(fx, surfaceY + 0.011, 0.04);
        foot.castShadow = true;
        [-0.095, 0.095].forEach((fz) => {
          const lvl = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.026, 12), warmBrassMat);
          lvl.position.set(fx, surfaceY + 0.024, 0.04 + fz);
          group.add(lvl);
        });
        group.add(foot);
      });
      group.add(railBase, railScaleStrip, railBar);

      // Helper: sliding optical rail carriage rider with knurled brass lock screw
      const addRailRider = (rx) => {
        const rider = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.034, 0.082), matteSlateMat);
        rider.position.set(rx, surfaceY + 0.066, 0.04);
        const lockKnob = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.028, 12), warmBrassMat);
        lockKnob.rotation.x = Math.PI / 2;
        lockKnob.position.set(rx, surfaceY + 0.066, 0.092);
        group.add(rider, lockKnob);
      };

      // Matte-black finned optical lamp housing
      addRailRider(-0.92);
      const lampStand = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.018, 0.19, 14), brushedSteelMat);
      lampStand.position.set(-0.92, surfaceY + 0.17, 0.04);
      const lampBody = new THREE.Mesh(new THREE.CylinderGeometry(0.064, 0.070, 0.21, 24), matteSlateMat);
      lampBody.rotation.z = Math.PI / 2;
      lampBody.position.set(-0.92, surfaceY + 0.30, 0.04); lampBody.castShadow = true;
      // Cooling fins on optical lamp barrel
      for (let f = 0; f < 4; f++) {
        const fin = new THREE.Mesh(new THREE.TorusGeometry(0.070, 0.005, 8, 24), brushedSteelMat);
        fin.rotation.y = Math.PI / 2;
        fin.position.set(-0.98 + f * 0.026, surfaceY + 0.30, 0.04);
        group.add(fin);
      }
      const lampAperture = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.050, 0.042, 22), warmBrassMat);
      lampAperture.rotation.z = Math.PI / 2;
      lampAperture.position.set(-0.80, surfaceY + 0.30, 0.04);
      const lampLens = new THREE.Mesh(new THREE.SphereGeometry(0.040, 18, 18), flintGlassMat);
      lampLens.scale.set(0.32, 1, 1);
      lampLens.position.set(-0.78, surfaceY + 0.30, 0.04);
      // Power lead exiting back of optical lamp
      addWire(group, [
        [-1.02, surfaceY + 0.29, 0.04],
        [-1.09, surfaceY + 0.19, -0.04],
        [-1.06, surfaceY + 0.015, -0.18]
      ], 0.0055, blkInsulMat);
      group.add(lampStand, lampBody, lampAperture, lampLens);

      // Brass-mounted biconvex curved optical lens on rail rider
      addRailRider(-0.56);
      const lensStand = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.016, 0.15, 14), brushedSteelMat);
      lensStand.position.set(-0.56, surfaceY + 0.15, 0.04);
      const lensRing = new THREE.Mesh(new THREE.TorusGeometry(0.115, 0.011, 14, 36), warmBrassMat);
      lensRing.rotation.y = Math.PI / 2;
      lensRing.position.set(-0.56, surfaceY + 0.30, 0.04);
      const lensClampKnob = new THREE.Mesh(new THREE.CylinderGeometry(0.010, 0.010, 0.022, 10), warmBrassMat);
      lensClampKnob.position.set(-0.56, surfaceY + 0.428, 0.04);
      // True biconvex lens profile using scaled SphereGeometry for realistic refraction & highlights
      const lensGlass = new THREE.Mesh(new THREE.SphereGeometry(0.112, 28, 24), flintGlassMat);
      lensGlass.scale.set(0.24, 1, 1);
      lensGlass.position.set(-0.56, surfaceY + 0.30, 0.04);
      group.add(lensStand, lensRing, lensClampKnob, lensGlass);

      // Equilateral high-IOR flint-glass prism on brass rotary goniometer stage
      addRailRider(-0.18);
      const prismGroup = new THREE.Group();
      prismGroup.position.set(-0.18, surfaceY + 0.30, 0.04);
      const prismStage = new THREE.Mesh(new THREE.CylinderGeometry(0.142, 0.152, 0.028, 32), warmBrassMat);
      prismStage.position.y = -0.145;
      const prismCollar = new THREE.Mesh(new THREE.TorusGeometry(0.146, 0.006, 8, 32), brushedSteelMat);
      prismCollar.rotation.x = Math.PI / 2;
      prismCollar.position.y = -0.132;
      const prismPost = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.022, 0.13, 16), brushedSteelMat);
      prismPost.position.y = -0.21;
      const prismMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.125, 0.24, 3), flintGlassMat);
      prismMesh.castShadow = true;
      // Subtle top & bottom brass alignment clips holding prism
      const prismCapTop = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.008, 12), warmBrassMat);
      prismCapTop.position.y = 0.124;
      prismGroup.add(prismPost, prismStage, prismCollar, prismMesh, prismCapTop);
      group.add(prismGroup);
      this.animParts.g11Prism = prismGroup;

      // Subtle physical white light beam & clean refracted optical dispersion onto ceramic screen
      const whiteBeam = new THREE.Mesh(
        new THREE.CylinderGeometry(0.0065, 0.0065, 0.60, 10),
        new THREE.MeshBasicMaterial({ color: 0xfff9ec, transparent: true, opacity: 0.68 })
      );
      whiteBeam.rotation.z = Math.PI / 2;
      whiteBeam.position.set(-0.49, surfaceY + 0.30, 0.04);
      group.add(whiteBeam);
      const specColors = [0xdc2626, 0xea580c, 0xca8a04, 0x16a34a, 0x2563eb, 0x6d28d9];
      specColors.forEach((col, i) => {
        const ang = -0.14 + i * 0.056;
        const ray = new THREE.Mesh(
          new THREE.CylinderGeometry(0.004, 0.004, 0.44, 8),
          new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.58 })
        );
        ray.rotation.z = Math.PI / 2 + ang;
        ray.position.set(0.04, surfaceY + 0.30 + Math.sin(ang) * 0.22, 0.04);
        group.add(ray);
      });
      addRailRider(0.28);
      const optScreenFrame = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.435, 0.295), matteSlateMat);
      optScreenFrame.position.set(0.285, surfaceY + 0.275, 0.04); optScreenFrame.castShadow = true;
      const optScreen = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.405, 0.265), satinCeramicMat);
      optScreen.position.set(0.278, surfaceY + 0.275, 0.04);
      group.add(optScreenFrame, optScreen);

      // 2. Bakır Sargılı Solenoid & Pirinç Pusula (x = 0.78)
      const solX = 0.78;
      const solZ = -0.06;
      addRubberFeet(group, 0.58, 0.36, surfaceY, solX, solZ);
      const solSubBase = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.016, 0.36), darkWalnutMat);
      solSubBase.position.set(solX, surfaceY + 0.014, solZ); solSubBase.castShadow = true; solSubBase.receiveShadow = true;
      const solBase = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.024, 0.32), oakBaseMat);
      solBase.position.set(solX, surfaceY + 0.032, solZ); solBase.castShadow = true; solBase.receiveShadow = true;
      addCornerScrews(group, 0.54, 0.32, surfaceY + 0.044, solX, solZ);
      addBindingPost(group, solX - 0.19, surfaceY + 0.044, solZ + 0.11, redInsulMat);
      addBindingPost(group, solX + 0.19, surfaceY + 0.044, solZ + 0.11, blkInsulMat);

      const solGroup = new THREE.Group();
      solGroup.position.set(solX, surfaceY + 0.22, solZ - 0.02);
      const ironCore = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.49, 24), matteSlateMat);
      ironCore.rotation.z = Math.PI / 2;
      solGroup.add(ironCore);
      [-0.21, 0.21].forEach((cx) => {
        const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.118, 0.118, 0.016, 28), darkWalnutMat);
        collar.rotation.z = Math.PI / 2;
        collar.position.x = cx;
        const cradle = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.12, 0.09), warmBrassMat);
        cradle.position.set(cx, -0.12, 0);
        solGroup.add(collar, cradle);
      });
      for (let i = 0; i < 13; i++) {
        const turn = new THREE.Mesh(new THREE.TorusGeometry(0.106, 0.0135, 12, 28), realCopperMat);
        turn.rotation.y = Math.PI / 2;
        turn.position.x = -0.186 + i * 0.031;
        turn.castShadow = true;
        solGroup.add(turn);
      }
      // Curved copper lead wires from binding posts into solenoid coil
      addWire(group, [
        [solX - 0.19, surfaceY + 0.080, solZ + 0.11],
        [solX - 0.21, surfaceY + 0.115, solZ + 0.04],
        [solX - 0.186, surfaceY + 0.145, solZ - 0.02]
      ], 0.005, realCopperMat);
      addWire(group, [
        [solX + 0.19, surfaceY + 0.080, solZ + 0.11],
        [solX + 0.21, surfaceY + 0.115, solZ + 0.04],
        [solX + 0.186, surfaceY + 0.145, solZ - 0.02]
      ], 0.005, realCopperMat);

      // Precision brass magnetic compass with N-E-S-W compass rose & beveled glass cover
      const compCase = new THREE.Mesh(new THREE.CylinderGeometry(0.076, 0.082, 0.028, 28), warmBrassMat);
      compCase.position.set(solX, surfaceY + 0.014, solZ + 0.27); compCase.castShadow = true;
      const compBezel = new THREE.Mesh(new THREE.TorusGeometry(0.074, 0.007, 10, 28), warmBrassMat);
      compBezel.rotation.x = Math.PI / 2;
      compBezel.position.set(solX, surfaceY + 0.030, solZ + 0.27);
      const compFace = new THREE.Mesh(new THREE.CircleGeometry(0.068, 28), makeCompassDialMat());
      compFace.rotation.x = -Math.PI / 2;
      compFace.position.set(solX, surfaceY + 0.030, solZ + 0.27);
      const compNeedleN = new THREE.Mesh(new THREE.BoxGeometry(0.050, 0.004, 0.010), crimsonLiquidMat);
      compNeedleN.position.set(solX + 0.022 * Math.cos(0.4), surfaceY + 0.034, solZ + 0.27 - 0.022 * Math.sin(0.4));
      compNeedleN.rotation.y = 0.4;
      const compNeedleS = new THREE.Mesh(new THREE.BoxGeometry(0.050, 0.004, 0.010), brushedSteelMat);
      compNeedleS.position.set(solX - 0.022 * Math.cos(0.4), surfaceY + 0.034, solZ + 0.27 + 0.022 * Math.sin(0.4));
      compNeedleS.rotation.y = 0.4;
      const compPivot = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.008, 10), warmBrassMat);
      compPivot.position.set(solX, surfaceY + 0.035, solZ + 0.27);
      const compGlass = new THREE.Mesh(new THREE.CircleGeometry(0.071, 28), flintGlassMat);
      compGlass.rotation.x = -Math.PI / 2;
      compGlass.position.set(solX, surfaceY + 0.039, solZ + 0.27);
      group.add(solSubBase, solBase, solGroup, compCase, compBezel, compFace, compNeedleN, compNeedleS, compPivot, compGlass);
      this.animParts.g11Sol = solGroup;

    } else if (grade === 12) {
      // === 12. SINIF: Pirinç Jiroskop + Fiziksel Bohr Metal Atom Modeli + Fotoelektrik Vakum Tüpü ===

      // 1. Precision Brass 3-Axis Gimbal Gyroscope (x = -0.78)
      const gX = -0.78;
      const gZ = -0.02;
      const gyroSubPed = new THREE.Mesh(new THREE.CylinderGeometry(0.175, 0.195, 0.024, 36), darkWalnutMat);
      gyroSubPed.position.set(gX, surfaceY + 0.012, gZ); gyroSubPed.castShadow = true; gyroSubPed.receiveShadow = true;
      const gyroPed = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.165, 0.030, 36), oakBaseMat);
      gyroPed.position.set(gX, surfaceY + 0.038, gZ); gyroPed.castShadow = true;
      const gyroCollar = new THREE.Mesh(new THREE.TorusGeometry(0.148, 0.008, 10, 36), warmBrassMat);
      gyroCollar.rotation.x = Math.PI / 2;
      gyroCollar.position.set(gX, surfaceY + 0.054, gZ);
      const gyroStemFlange = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.056, 0.018, 22), warmBrassMat);
      gyroStemFlange.position.set(gX, surfaceY + 0.062, gZ);
      const gyroStem = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.026, 0.20, 20), warmBrassMat);
      gyroStem.position.set(gX, surfaceY + 0.16, gZ);

      const gimbalOuter = new THREE.Group();
      gimbalOuter.position.set(gX, surfaceY + 0.44, gZ);
      const outerRing = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.014, 16, 48), warmBrassMat);
      outerRing.castShadow = true;
      gimbalOuter.add(outerRing);
      // Knurled brass gimbal pivot screws at cardinal axes
      [[0, 0.252, 0], [0, -0.252, 0], [0.252, 0, 0], [-0.252, 0, 0]].forEach(([px, py, pz]) => {
        const pScrew = new THREE.Mesh(new THREE.CylinderGeometry(0.010, 0.010, 0.024, 12), chromeSteelMat);
        pScrew.position.set(px, py, pz);
        if (px !== 0) pScrew.rotation.z = Math.PI / 2;
        gimbalOuter.add(pScrew);
      });

      const gimbalMid = new THREE.Group();
      const midRing = new THREE.Mesh(new THREE.TorusGeometry(0.185, 0.012, 14, 42), chromeSteelMat);
      midRing.rotation.y = Math.PI / 2;
      gimbalMid.add(midRing);

      // Precision weighted brass flywheel rotor (outer rim + recessed inner web + hub)
      const flywheel = new THREE.Group();
      const fwRim = new THREE.Mesh(new THREE.TorusGeometry(0.125, 0.022, 14, 36), warmBrassMat);
      const fwWeb = new THREE.Mesh(new THREE.CylinderGeometry(0.118, 0.118, 0.014, 32), warmBrassMat);
      fwWeb.rotation.x = Math.PI / 2;
      const fwHub = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.042, 20), chromeSteelMat);
      fwHub.rotation.x = Math.PI / 2;
      flywheel.add(fwRim, fwWeb, fwHub);

      const axle = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.37, 14), chromeSteelMat);
      axle.rotation.x = Math.PI / 2;
      gimbalMid.add(flywheel, axle);
      gimbalOuter.add(gimbalMid);
      group.add(gyroSubPed, gyroPed, gyroCollar, gyroStemFlange, gyroStem, gimbalOuter);
      this.animParts.g12GyroOuter = gimbalOuter;
      this.animParts.g12GyroMid = gimbalMid;
      this.animParts.g12GyroRotor = flywheel;

      // 2. Fiziksel Bohr Metal Atom Modeli (Meşe/Ceviz Kaide + Pirinç Yörünge Telleri — Neon Yok!) (x = 0.02)
      const aX = 0.02;
      const aZ = -0.04;
      const atomSubBase = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.22, 0.022, 36), darkWalnutMat);
      atomSubBase.position.set(aX, surfaceY + 0.011, aZ); atomSubBase.castShadow = true; atomSubBase.receiveShadow = true;
      const atomBase = new THREE.Mesh(new THREE.CylinderGeometry(0.175, 0.19, 0.026, 36), oakBaseMat);
      atomBase.position.set(aX, surfaceY + 0.034, aZ); atomBase.castShadow = true;
      const atomBrassTrim = new THREE.Mesh(new THREE.TorusGeometry(0.176, 0.007, 10, 36), warmBrassMat);
      atomBrassTrim.rotation.x = Math.PI / 2;
      atomBrassTrim.position.set(aX, surfaceY + 0.048, aZ);
      const atomFlange = new THREE.Mesh(new THREE.CylinderGeometry(0.040, 0.048, 0.016, 20), warmBrassMat);
      atomFlange.position.set(aX, surfaceY + 0.055, aZ);
      const atomStand = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.018, 0.34, 18), warmBrassMat);
      atomStand.position.set(aX, surfaceY + 0.22, aZ);
      group.add(atomSubBase, atomBase, atomBrassTrim, atomFlange, atomStand);

      const atom = new THREE.Group();
      atom.position.set(aX, surfaceY + 0.56, aZ);
      // Clustered physical nucleus (polished copper protons + satin ceramic neutrons)
      const nucOffsets = [
        [0, 0, 0], [0.042, 0.03, 0.02], [-0.04, 0.03, -0.02],
        [0.02, -0.04, 0.03], [-0.03, -0.03, -0.03], [0, 0.045, -0.03],
        [0.038, -0.01, -0.032], [-0.038, -0.01, 0.032]
      ];
      nucOffsets.forEach(([nx, ny, nz], idx) => {
        const s = new THREE.Mesh(new THREE.SphereGeometry(0.042, 18, 18), idx % 2 === 0 ? realCopperMat : satinCeramicMat);
        s.position.set(nx, ny, nz);
        s.castShadow = true;
        atom.add(s);
      });
      const orbits = [];
      for (let i = 0; i < 3; i++) {
        const orbGroup = new THREE.Group();
        orbGroup.rotation.set(i * 0.92 + 0.35, i * 1.05, 0.35);
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.0075, 12, 56), warmBrassMat);
        const elec = new THREE.Mesh(new THREE.SphereGeometry(0.028, 20, 20), tealAccentMat);
        elec.position.x = 0.32;
        const elecRing = new THREE.Mesh(new THREE.TorusGeometry(0.031, 0.0035, 8, 20), warmBrassMat);
        elec.add(elecRing);
        orbGroup.add(ring, elec);
        atom.add(orbGroup);
        orbits.push(orbGroup);
      }
      group.add(atom);
      this.animParts.g12Atom = atom;
      this.animParts.g12Orbits = orbits;

      // 3. Fotoelektrik Vakum Tüpü & Mikroampermetre (x = 0.78)
      const peX = 0.78;
      const peZ = -0.02;
      addRubberFeet(group, 0.58, 0.40, surfaceY, peX, peZ);
      const peSubBoard = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.016, 0.40), darkWalnutMat);
      peSubBoard.position.set(peX, surfaceY + 0.014, peZ); peSubBoard.castShadow = true; peSubBoard.receiveShadow = true;
      const peBoard = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.024, 0.36), oakBaseMat);
      peBoard.position.set(peX, surfaceY + 0.032, peZ); peBoard.castShadow = true; peBoard.receiveShadow = true;
      addCornerScrews(group, 0.54, 0.36, surfaceY + 0.044, peX, peZ);

      // Authentic octal-base vacuum phototube with pinched exhaust tip & curved copper photocathode
      const tubeX = peX - 0.13;
      const tubeSocket = new THREE.Mesh(new THREE.CylinderGeometry(0.074, 0.082, 0.068, 26), matteSlateMat);
      tubeSocket.position.set(tubeX, surfaceY + 0.076, peZ);
      const tubeRing = new THREE.Mesh(new THREE.TorusGeometry(0.076, 0.006, 8, 28), warmBrassMat);
      tubeRing.rotation.x = Math.PI / 2;
      tubeRing.position.set(tubeX, surfaceY + 0.110, peZ);
      const tubeBulb = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.082, 0.26, 28), flintGlassMat);
      tubeBulb.position.set(tubeX, surfaceY + 0.24, peZ);
      const tubeDome = new THREE.Mesh(new THREE.SphereGeometry(0.082, 24, 18, 0, Math.PI * 2, 0, Math.PI * 0.5), flintGlassMat);
      tubeDome.position.set(tubeX, surfaceY + 0.37, peZ);
      // Pinched glass vacuum seal tip at apex
      const tubeTip = new THREE.Mesh(new THREE.ConeGeometry(0.014, 0.034, 14), flintGlassMat);
      tubeTip.position.set(tubeX, surfaceY + 0.464, peZ);
      const spacerDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.064, 0.064, 0.008, 22), satinCeramicMat);
      spacerDisc.position.set(tubeX, surfaceY + 0.145, peZ);
      const cathodePlate = new THREE.Mesh(new THREE.CylinderGeometry(0.054, 0.054, 0.14, 18, 1, true, -0.95, 1.9), realCopperMat);
      cathodePlate.position.set(tubeX, surfaceY + 0.245, peZ);
      const anodeRod = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.17, 12), warmBrassMat);
      anodeRod.position.set(tubeX, surfaceY + 0.245, peZ + 0.032);
      const anodeLoop = new THREE.Mesh(new THREE.TorusGeometry(0.018, 0.003, 8, 16), warmBrassMat);
      anodeLoop.position.set(tubeX, surfaceY + 0.265, peZ + 0.032);

      // Slanted analog microammeter with brass bezel & glass cover
      const microMeter = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.20, 0.16), matteSlateMat);
      microMeter.position.set(peX + 0.13, surfaceY + 0.144, peZ - 0.02); microMeter.castShadow = true;
      const microBezel = new THREE.Mesh(new THREE.BoxGeometry(0.194, 0.164, 0.012), warmBrassMat);
      microBezel.position.set(peX + 0.13, surfaceY + 0.148, peZ + 0.056);
      const microFace = new THREE.Mesh(new THREE.PlaneGeometry(0.178, 0.148), makeDialMat('μA', 0.48));
      microFace.position.set(peX + 0.13, surfaceY + 0.148, peZ + 0.063);
      const microGlass = new THREE.Mesh(new THREE.PlaneGeometry(0.182, 0.152), flintGlassMat);
      microGlass.position.set(peX + 0.13, surfaceY + 0.148, peZ + 0.067);

      // Binding posts & curved connecting wires between phototube and microammeter
      addBindingPost(group, peX - 0.18, surfaceY + 0.044, peZ + 0.13, redInsulMat);
      addBindingPost(group, peX + 0.13, surfaceY + 0.044, peZ + 0.13, blkInsulMat);
      addWire(group, [
        [peX - 0.18, surfaceY + 0.080, peZ + 0.13],
        [peX - 0.02, surfaceY + 0.095, peZ + 0.155],
        [peX + 0.13, surfaceY + 0.080, peZ + 0.13]
      ], 0.0045, redInsulMat);
      addWire(group, [
        [tubeX + 0.055, surfaceY + 0.082, peZ - 0.04],
        [peX, surfaceY + 0.092, peZ - 0.12],
        [peX + 0.06, surfaceY + 0.082, peZ - 0.08]
      ], 0.0045, blkInsulMat);

      group.add(peSubBoard, peBoard, tubeSocket, tubeRing, tubeBulb, tubeDome, tubeTip, spacerDisc, cathodePlate, anodeRod, anodeLoop, microMeter, microBezel, microFace, microGlass);
    }

    // 12 Compact Invisible Box Hit-Meshes for Direct Apparatus Experiment Portals
    const portalDefsByGrade = {
      9: [
        { x: -0.82, y: surfaceY + 0.30, z: 0.02, w: 0.72, h: 0.62, d: 0.44, code: 'FİZ.9.2.1', label: 'Eğik Düzlem ve Dinamometre' },
        { x: 0.04, y: surfaceY + 0.42, z: -0.02, w: 0.56, h: 0.84, d: 0.56, code: 'FİZ.9.3.6', label: 'Arşimet Cam Silindiri' },
        { x: 0.78, y: surfaceY + 0.44, z: -0.04, w: 0.48, h: 0.88, d: 0.48, code: 'FİZ.9.4.1', label: 'Kalorimetre ve Termometre' }
      ],
      10: [
        { x: -0.68, y: surfaceY + 0.32, z: 0.06, w: 0.78, h: 0.66, d: 0.44, code: 'FİZ.12.1.4', label: 'Newton Beşiği' },
        { x: 0.22, y: surfaceY + 0.22, z: -0.02, w: 0.42, h: 0.44, d: 0.48, code: 'FİZ.10.3.3', label: 'Analog Ampermetre' },
        { x: 0.76, y: surfaceY + 0.22, z: -0.02, w: 0.52, h: 0.44, d: 0.48, code: 'FİZ.10.3.4-lamba', label: 'Bakır Bobin ve Ampul' }
      ],
      11: [
        { x: -0.78, y: surfaceY + 0.28, z: 0.04, w: 0.56, h: 0.56, d: 0.42, code: 'FİZ.11.3.4', label: 'Optik Ray ve Mercek' },
        { x: -0.18, y: surfaceY + 0.28, z: 0.04, w: 0.56, h: 0.56, d: 0.42, code: 'FİZ.11.3.5', label: 'Cam Prizma Tayfı' },
        { x: 0.78, y: surfaceY + 0.24, z: -0.02, w: 0.62, h: 0.48, d: 0.54, code: 'FİZ.11.2.6', label: 'Bakır Solenoid ve Pusula' }
      ],
      12: [
        { x: -0.78, y: surfaceY + 0.36, z: -0.02, w: 0.56, h: 0.74, d: 0.52, code: 'FİZ.12.1.6', label: 'Pirinç Jiroskop' },
        { x: 0.02, y: surfaceY + 0.46, z: -0.04, w: 0.68, h: 0.92, d: 0.64, code: 'FİZ.12.4.2', label: 'Bohr Metal Atom Modeli' },
        { x: 0.78, y: surfaceY + 0.26, z: -0.02, w: 0.58, h: 0.52, d: 0.44, code: 'FİZ.12.3.3', label: 'Fotoelektrik Vakum Tüpü' }
      ]
    };
    const hitMat = pickHitMat || new THREE.MeshBasicMaterial({ visible: false });
    (portalDefsByGrade[grade] || []).forEach((p) => {
      const hitMesh = new THREE.Mesh(new THREE.BoxGeometry(p.w, p.h, p.d), hitMat);
      hitMesh.position.set(p.x, p.y, p.z);
      hitMesh.userData = {
        apparatusSimCode: p.code,
        apparatusLabel: p.label,
        stationGrade: grade
      };
      group.add(hitMesh);
      this.apparatusPickables.push(hitMesh);
    });
  }

  _buildDustMotes(THREE, scene, dustTex, hallCenterZ) {
    const count = 160;
    const positions = new Float32Array(count * 3);
    const phases = new Float32Array(count);
    const rand = seededRandom(2026);

    for (let i = 0; i < count; i++) {
      const r = Math.sqrt(rand()) * 13.5;
      const a = rand() * Math.PI * 2;
      positions[i * 3] = Math.cos(a) * r;
      positions[i * 3 + 1] = 0.6 + rand() * 5.8;
      positions[i * 3 + 2] = hallCenterZ + Math.sin(a) * r;
      phases[i] = rand() * Math.PI * 2;
    }

    const geom = new THREE.BufferGeometry();
    geom.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.PointsMaterial({
      color: 0xffe8b6,
      map: dustTex,
      size: 0.14,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });

    const points = new THREE.Points(geom, mat);
    scene.add(points);
    this.themeRefs.dustPoints = points;
    this.animParts.dustPhases = phases;
  }

  /**
   * Apply school laboratory lighting
   */
  _applySchoolLighting() {
    const nextMode = 'school';
    if (!this.useWebGL || !this.scene || !this.renderer || !this.THREE) return;

    if (nextMode === this._appliedLightingMode && this.envRenderTarget) {
      return;
    }

    const THREE = this.THREE;
    const cfg = LIGHTING_THEMES[nextMode];

    // Lazy-build the Devlet Okulu Fizik Laboratuvarı interior & floor textures on first activation
    if (nextMode === 'school' && !this.schoolHallGroup && this._schoolBuildDeps) {
      const { brassMat, aluminumMat, maxAniso } = this._schoolBuildDeps;
      if (!this.themeRefs.floorTextures.school) {
        this.themeRefs.floorTextures.school = createSchoolFloorTextures(THREE, maxAniso);
      }
      this.schoolHallGroup = buildSchoolLabInterior(THREE, this.scene, {
        brassMat,
        aluminumMat,
        glassMat: this._createGlassMaterial(THREE, { color: 0xdcf4fc, opacity: 0.36, roughness: 0.08 }),
        schoolFloorTex: this.themeRefs.floorTextures.school,
        maxAniso
      });
      if (this.schoolHallGroup && !this.schoolHallGroup.parent) {
        this.scene.add(this.schoolHallGroup);
      }
    }

    this.scene.background = new THREE.Color(cfg.bg);
    this.scene.fog = new THREE.FogExp2(cfg.bg, cfg.fogDensity);
    this.renderer.toneMappingExposure = cfg.exposure;

    // Cached procedural studio environment map per mode (< 1ms switch, zero PMREM shader recompiles)
    let envRT = this._envCache[nextMode];
    if (!envRT) {
      envRT = createStudioEnvMap(THREE, this.renderer, nextMode);
      if (envRT) {
        this._envCache[nextMode] = envRT;
      }
    }
    if (envRT) {
      this.envRenderTarget = envRT;
      this.scene.environment = envRT.texture;
    }

    // Update studio light rig & 2.6x tightened shadow frustum for 'school'
    const { hemi, keyLight, fillLight, rimLight } = this.themeRefs.lights;
    const isSchoolLights = nextMode === 'school';
    if (hemi) {
      hemi.color.setHex(cfg.hemiSky);
      hemi.groundColor.setHex(cfg.hemiGround);
      hemi.intensity = cfg.hemiIntensity;
    }
    if (keyLight) {
      keyLight.color.setHex(cfg.keyColor);
      keyLight.intensity = cfg.keyIntensity;
      if (isSchoolLights) {
        keyLight.position.set(-11.5, 6.2, 2.2);
        keyLight.target.position.set(0, 1.0, -1.2);
        keyLight.target.updateMatrixWorld();
        keyLight.shadow.camera.left = -9.2;
        keyLight.shadow.camera.right = 9.2;
        keyLight.shadow.camera.top = 5.2;
        keyLight.shadow.camera.bottom = -3.2;
        keyLight.shadow.camera.near = 1.5;
        keyLight.shadow.camera.far = 26;
        keyLight.shadow.normalBias = 0.015;
        keyLight.shadow.bias = -0.00018;
      } else {
        keyLight.position.set(7.5, 16, 9.5);
        keyLight.target.position.set(0, 0, 0);
        keyLight.target.updateMatrixWorld();
        keyLight.shadow.camera.left = -15;
        keyLight.shadow.camera.right = 15;
        keyLight.shadow.camera.top = 15;
        keyLight.shadow.camera.bottom = -15;
        keyLight.shadow.camera.near = 2;
        keyLight.shadow.camera.far = 42;
        keyLight.shadow.normalBias = 0;
        keyLight.shadow.bias = -0.00045;
      }
      keyLight.shadow.camera.updateProjectionMatrix();
      if (this.renderer.shadowMap) {
        this.renderer.shadowMap.needsUpdate = true;
      }
    }
    if (fillLight) {
      fillLight.color.setHex(cfg.fillColor);
      fillLight.intensity = cfg.fillIntensity;
      if (isSchoolLights) {
        fillLight.position.set(9.5, 3.8, 3.5);
      } else {
        fillLight.position.set(-10, 10, -8);
      }
    }
    if (rimLight) {
      rimLight.color.setHex(cfg.rimColor);
      rimLight.intensity = cfg.rimIntensity;
      if (isSchoolLights) {
        rimLight.position.set(0, 4.1, -10.4);
      } else {
        rimLight.position.set(0, 8, -17);
      }
    }

    // Update architectural materials & procedural textures (dome textures skipped when hidden in 'school')
    const mats = this.themeRefs.materials;
    if (nextMode !== 'school') {
      const floorTex = this.themeRefs.floorTextures[nextMode];
      if (mats.floorMat && floorTex) {
        mats.floorMat.map = floorTex.map;
        mats.floorMat.roughnessMap = floorTex.roughnessMap;
        mats.floorMat.needsUpdate = true;
      }
      if (mats.daisMat && floorTex) {
        mats.daisMat.map = floorTex.map;
        mats.daisMat.roughnessMap = floorTex.roughnessMap;
        mats.daisMat.needsUpdate = true;
      }
      const slatTex = this.themeRefs.slatTextures[nextMode];
      if (mats.slatWallMat && slatTex) {
        mats.slatWallMat.map = slatTex;
        mats.slatWallMat.needsUpdate = true;
      }
    }
    if (mats.pillarMat) mats.pillarMat.color.setHex(cfg.pillarColor);
    if (mats.plinthMat) mats.plinthMat.color.setHex(cfg.plinthColor);
    if (mats.ceilingShellMat) mats.ceilingShellMat.color.setHex(cfg.ceilingShell);
    if (mats.daisMat) mats.daisMat.color.setHex(cfg.daisColor);
    if (mats.deskFrameMat) mats.deskFrameMat.color.setHex(cfg.deskFrame);
    if (mats.walnutMat) {
      mats.walnutMat.color.setHex(0xffffff);
    }
    if (mats.showcaseBackMat) {
      mats.showcaseBackMat.color.setHex(cfg.wallShowcaseBack);
      mats.showcaseBackMat.emissive.setHex(cfg.wallShowcaseEmissive);
      mats.showcaseBackMat.emissiveIntensity = cfg.wallShowcaseEmissiveInt;
    }

    this.themeRefs.skylightMaterials.forEach((m) => {
      m.color.setHex(cfg.skylightColor);
      m.emissive.setHex(cfg.skylightEmissive);
      m.emissiveIntensity = cfg.skylightIntensity;
    });

    this.themeRefs.coneMaterials.forEach((m) => {
      m.opacity = cfg.coneOpacity;
    });

    if (this.themeRefs.dustPoints && this.themeRefs.dustPoints.material) {
      this.themeRefs.dustPoints.material.color.setHex(cfg.moteColor);
      this.themeRefs.dustPoints.material.opacity = cfg.moteOpacity;
    }

    if (this.domeHallGroup) {
      this.domeHallGroup.visible = nextMode !== 'school';
    }
    if (this.schoolHallGroup) {
      this.schoolHallGroup.visible = nextMode === 'school';
    }
    if (this.stationInstances) {
      const isSchool = nextMode === 'school';
      this.stationInstances.forEach(({
        st,
        group,
        sign,
        schoolSignFrame,
        schoolRods,
        domeRotY,
        daisGroup,
        domeRigGroup,
        suspGroup,
        schoolSuspGroup,
        sciFiBenchGroup,
        schoolBenchGroup
      }) => {
        if (isSchool) {
          group.position.set(st.schoolPos.x, 0, st.schoolPos.z);
          group.rotation.set(0, st.schoolRotY, 0);
          const signY = st.schoolSignY || 3.28;
          if (sign) {
            sign.position.set(0, signY, -0.18);
            sign.scale.set(0.86, 0.78, 1);
          }
          if (schoolSignFrame) schoolSignFrame.visible = true;
          if (schoolRods) {
            const topEdgeY = signY + 0.39;
            const rodLen = Math.max(0.18, 4.46 - topEdgeY);
            schoolRods.forEach((rod) => {
              rod.scale.set(1, rodLen, 1);
              rod.position.set(rod.userData.baseSx * 0.86, topEdgeY + rodLen * 0.5, -0.190);
            });
          }
        } else {
          group.position.set(st.pos.x, 0, st.pos.z);
          group.rotation.set(0, domeRotY, 0);
          if (sign) {
            sign.position.set(0, 3.28, -0.18);
            sign.scale.set(1, 1, 1);
          }
          if (schoolSignFrame) schoolSignFrame.visible = false;
        }
        daisGroup.visible = !isSchool;
        domeRigGroup.visible = !isSchool;
        suspGroup.visible = !isSchool;
        if (schoolSuspGroup) schoolSuspGroup.visible = isSchool;
        if (sciFiBenchGroup) sciFiBenchGroup.visible = !isSchool;
        if (schoolBenchGroup) schoolBenchGroup.visible = isSchool;
      });
    }

    // Swap cached museum signage plaques (< 1ms, zero canvas redraws on repeated toggles)
    const visitedSet = readVisitedSimCodes();
    this.stationSignRefs.forEach((ref) => {
      ref.material.map = this._getSignTexture(ref.st, ref.countText, nextMode, visitedSet);
      ref.material.opacity = nextMode === 'school' ? 0.96 : 1.0;
      ref.material.needsUpdate = true;
    });

    // Apply station light intensities & any active search-to-3D highlight state
    this._applyStationHighlightState();
    this._hideHoverTooltip();

    // Ensure camera sits cleanly inside the active room architecture & keep drawer banner synced
    if (this.activeGrade !== null) {
      this.focusStation(this.activeGrade);
      if (this.drawerEl && !this.drawerEl.classList.contains('hidden')) {
        this._renderStationDrawer();
      }
    } else if (nextMode === 'school') {
      this.flight = null;
      this.player.x = SCHOOL_SPAWN_CAM.x;
      this.player.z = SCHOOL_SPAWN_CAM.z;
      this.player.y = SCHOOL_SPAWN_CAM.y;
      this.player.yaw = SCHOOL_SPAWN_CAM.yaw;
      this.player.pitch = SCHOOL_SPAWN_CAM.pitch;
    }

    this._appliedLightingMode = nextMode;
  }

  /**
   * Shift camera frustum horizontally so focused 3D station sits centered in open left canvas area
   */
  setDrawerOffset(drawerWidthPx = 0) {
    this._drawerOffsetPx = Math.max(0, Number(drawerWidthPx) || 0);
    this._applyCameraViewOffset();
  }

  _applyCameraViewOffset() {
    if (!this.useWebGL || !this.camera || !this.viewportEl) return;
    const w = Math.max(320, this.viewportEl.clientWidth || window.innerWidth);
    const h = Math.max(240, this.viewportEl.clientHeight || window.innerHeight);
    if (this._drawerOffsetPx > 0) {
      this.camera.setViewOffset(w, h, this._drawerOffsetPx * 0.46, 0, w, h);
    } else {
      this.camera.clearViewOffset();
    }
    this.camera.updateProjectionMatrix();
  }

  /**
   * Search-to-3D Station Highlighting: boost matching grades (* 1.45) and dim non-matching (* 0.30)
   */
  highlightGrades(gradeSetOrNull) {
    if (!gradeSetOrNull) {
      this._highlightedGrades = null;
    } else {
      const arr = Array.isArray(gradeSetOrNull) ? gradeSetOrNull : Array.from(gradeSetOrNull);
      const nums = arr.map((g) => Number(g)).filter((n) => Number.isFinite(n));
      this._highlightedGrades = nums.length > 0 ? new Set(nums) : null;
    }
    this._applyStationHighlightState();
  }

  _getSchoolDockGlowMat(grade) {
    const dockMats = this.schoolHallGroup?.userData?.dockGlowMats;
    if (!dockMats) return null;
    return dockMats instanceof Map ? dockMats.get(grade) : dockMats[grade];
  }

  _applyStationHighlightState() {
    const cfg = LIGHTING_THEMES[this.lightingMode] || LIGHTING_THEMES.studio;
    const baseSignOp = this.lightingMode === 'school' ? 0.96 : 1.0;

    STATIONS.forEach((st, idx) => {
      const isMatch = !this._highlightedGrades || this._highlightedGrades.has(st.grade);
      const mult = this._highlightedGrades ? (isMatch ? 1.45 : 0.30) : 1.0;

      const sLight = this.themeRefs.stationLights[idx];
      if (sLight) sLight.intensity = cfg.stationLightIntensity * mult;

      const aLight = this.themeRefs.stationAccentLights[idx];
      if (aLight) aLight.intensity = cfg.stationAccentIntensity * mult;

      const signRef = this.stationSignRefs[idx];
      if (signRef?.material) {
        signRef.material.opacity = this._highlightedGrades ? (isMatch ? 1.0 : 0.42) : baseSignOp;
      }

      const ring = this.stationRings.get(st.grade);
      if (ring?.material) {
        ring.material.emissiveIntensity = (st.grade === this.activeGrade || st.grade === this.hoveredGrade ? 1.35 : 0.55) * mult;
      }

      const dockMat = this._getSchoolDockGlowMat(st.grade);
      if (dockMat) {
        if (dockMat.userData._baseOpacity === undefined) dockMat.userData._baseOpacity = dockMat.opacity ?? 0.5;
        if (dockMat.userData._baseEmissive === undefined) dockMat.userData._baseEmissive = dockMat.emissiveIntensity ?? 0.6;
        if ('emissiveIntensity' in dockMat) {
          dockMat.emissiveIntensity = dockMat.userData._baseEmissive * mult;
        }
        if (dockMat.transparent) {
          dockMat.opacity = clamp(dockMat.userData._baseOpacity * mult, 0.06, 1.0);
        }
      }
    });
  }

  _bindEvents() {
    this._onKeyDown = (e) => {
      if (!this.running) return;
      const active = document.activeElement;
      const tag = (active?.tagName || '').toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select' || active?.isContentEditable) return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const k = e.key.toLowerCase();
      if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) {
        this.keys.add(k);
        this.flight = null;
        e.preventDefault();
      } else if (k === '1') {
        this.focusStation(9);
      } else if (k === '2') {
        this.focusStation(10);
      } else if (k === '3') {
        this.focusStation(11);
      } else if (k === '4') {
        this.focusStation(12);
      } else if (k === '0') {
        this.returnToCenter();
      } else if (k === 'escape' && this.activeGrade !== null) {
        this.undockStation();
      }
    };
    this._onKeyUp = (e) => {
      this.keys.delete(e.key.toLowerCase());
    };
    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup', this._onKeyUp);

    if (this.viewportEl) {
      this.viewportEl.style.touchAction = 'none';
      if (this.renderer?.domElement) {
        this.renderer.domElement.style.touchAction = 'none';
      }

      this._onPointerDown = (e) => {
        if (!this.running || this._touchPinch.active || e.isPrimary === false) return;
        if (e.pointerType === 'mouse' && e.button !== 0) return;
        this.dragging = true;
        this.dragMoved = false;
        this.lastPointer = { x: e.clientX, y: e.clientY };
        this.viewportEl.setPointerCapture?.(e.pointerId);
      };
      this._onPointerMove = (e) => {
        if (!this.running || this._touchPinch.active || e.isPrimary === false) return;
        if (this.dragging) {
          const dx = e.clientX - this.lastPointer.x;
          const dy = e.clientY - this.lastPointer.y;
          if (Math.hypot(dx, dy) > 3) {
            this.dragMoved = true;
            this.flight = null;
            this._hideHoverTooltip();
          }
          this.player.yaw -= dx * 0.0042;
          this.player.pitch = clamp(this.player.pitch - dy * 0.0032, -0.42, 0.38);
          this.lastPointer = { x: e.clientX, y: e.clientY };
        } else if (this.useWebGL) {
          this._pointerClientX = e.clientX;
          this._pointerClientY = e.clientY;
          this._pointerDirty = true;
        }
      };
      this._onPointerLeave = () => {
        this._pointerDirty = false;
        this.hoveredGrade = null;
        this._hoveredTarget = null;
        this._hideHoverTooltip();
      };
      this._onPointerCancel = () => {
        this.dragging = false;
        this.dragMoved = false;
      };
      this._onPointerUp = (e) => {
        if (e.isPrimary === false) return;
        const wasClick = this.dragging && !this.dragMoved && !this._touchPinch.active;
        this.dragging = false;
        if (!wasClick) return;

        if (this.useWebGL) {
          const hit = this._pickInteractiveAt(e.clientX, e.clientY);
          if (!hit) return;
          if (hit.kind === 'apparatus') {
            this._zoomAndLaunchApparatus(hit);
          } else if (hit.kind === 'schoolTarget') {
            const actionId = hit.target.actionId || hit.target.id;
            if (actionId) this.onSceneAction?.(actionId);
          } else if (hit.kind === 'station' && hit.grade) {
            this.focusStation(hit.grade);
          }
        } else {
          const grade = this._hitTestFallbackStation(e.clientX, e.clientY);
          if (grade) this.focusStation(grade);
        }
      };

      // Smartboard & Tablet Multi-Touch Ergonomics:
      // 2-finger pinch-to-zoom / forward-back dolly + 2-finger drag pan (yields cleanly to 1-finger look/tap)
      this._onTouchStart = (e) => {
        if (!this.running) return;
        if (e.touches.length === 2) {
          e.preventDefault();
          const t0 = e.touches[0];
          const t1 = e.touches[1];
          this.dragging = false;
          this.dragMoved = true;
          this.flight = null;
          this._hideHoverTooltip();
          this._touchPinch.active = true;
          this._touchPinch.lastDist = Math.hypot(t1.clientX - t0.clientX, t1.clientY - t0.clientY);
          this._touchPinch.lastMidX = (t0.clientX + t1.clientX) * 0.5;
          this._touchPinch.lastMidY = (t0.clientY + t1.clientY) * 0.5;
        }
      };
      this._onTouchMove = (e) => {
        if (!this.running) return;
        if (e.touches.length >= 2) {
          e.preventDefault();
          const t0 = e.touches[0];
          const t1 = e.touches[1];
          const dist = Math.hypot(t1.clientX - t0.clientX, t1.clientY - t0.clientY);
          const midX = (t0.clientX + t1.clientX) * 0.5;
          const midY = (t0.clientY + t1.clientY) * 0.5;

          if (!this._touchPinch.active) {
            this.dragging = false;
            this.dragMoved = true;
            this.flight = null;
            this._touchPinch.active = true;
            this._touchPinch.lastDist = dist;
            this._touchPinch.lastMidX = midX;
            this._touchPinch.lastMidY = midY;
            return;
          }

          const dDist = dist - this._touchPinch.lastDist;
          const dMidX = midX - this._touchPinch.lastMidX;
          const dMidY = midY - this._touchPinch.lastMidY;
          this._touchPinch.lastDist = dist;
          this._touchPinch.lastMidX = midX;
          this._touchPinch.lastMidY = midY;

          // Forward/back dolly from pinch spread + vertical 2-finger drag; lateral pan from horizontal 2-finger drag
          const dollyStep = clamp(dDist * 0.024 + dMidY * 0.012, -0.85, 0.85);
          const panStep = clamp(-dMidX * 0.016, -0.85, 0.85);

          const fx = -Math.sin(this.player.yaw);
          const fz = -Math.cos(this.player.yaw);
          const rx = Math.cos(this.player.yaw);
          const rz = -Math.sin(this.player.yaw);

          this.player.x += fx * dollyStep + rx * panStep;
          this.player.z += fz * dollyStep + rz * panStep;
          this._clampPlayerBounds();

          // Smooth residual glide velocity for responsive smartboard/iPad feel
          this._touchVel.forward = lerp(this._touchVel.forward, dollyStep * 18, 0.45);
          this._touchVel.strafe = lerp(this._touchVel.strafe, panStep * 18, 0.45);
        } else if (e.touches.length === 1 && this.dragging) {
          // Prevent accidental page scroll/overscroll while 1-finger dragging to look
          e.preventDefault();
        }
      };
      this._onTouchEnd = (e) => {
        if (e.touches.length < 2 && this._touchPinch.active) {
          this._touchPinch.active = false;
          this.dragging = false;
          this.dragMoved = true;
        }
      };

      this.viewportEl.addEventListener('pointerdown', this._onPointerDown);
      this.viewportEl.addEventListener('pointermove', this._onPointerMove);
      this.viewportEl.addEventListener('pointerleave', this._onPointerLeave);
      this.viewportEl.addEventListener('pointercancel', this._onPointerCancel);
      this.viewportEl.addEventListener('pointerup', this._onPointerUp);
      this.viewportEl.addEventListener('touchstart', this._onTouchStart, { passive: false });
      this.viewportEl.addEventListener('touchmove', this._onTouchMove, { passive: false });
      this.viewportEl.addEventListener('touchend', this._onTouchEnd, { passive: false });
      this.viewportEl.addEventListener('touchcancel', this._onTouchEnd, { passive: false });
    }

    if (this.minimapEl) {
      this._onMinimapClick = (e) => {
        const rect = this.minimapEl.getBoundingClientRect();
        const mx = e.clientX - rect.left;
        const my = e.clientY - rect.top;
        const cx = rect.width / 2;
        const cy = rect.height / 2;
        const { isSchool, scale, zOffset } = this._getMinimapLayout(rect.width);
        for (const st of STATIONS) {
          const pos = isSchool && st.schoolPos ? st.schoolPos : st.pos;
          const sx = cx + pos.x * scale;
          const sy = cy + (pos.z + zOffset) * scale;
          if (Math.hypot(mx - sx, my - sy) < 15) {
            this.focusStation(st.grade);
            return;
          }
        }
        // Top-center Smartboard & Teacher Command Console interactive zones in school mode
        if (isSchool && scale > 0) {
          const wx = (mx - cx) / scale;
          const wz = (my - cy) / scale - zOffset;
          if (Math.abs(wx) <= 4.2 && wz >= -9.2 && wz < -7.4) {
            this.onSceneAction?.('smartboard');
          } else if (Math.abs(wx) <= 3.0 && wz >= -7.4 && wz <= -5.2) {
            this.onSceneAction?.('teacherConsole');
          }
        }
      };
      this.minimapEl.addEventListener('click', this._onMinimapClick);
    }

    this._onResize = () => {
      this.resize();
      this._applyCameraViewOffset();
    };
    window.addEventListener('resize', this._onResize);
  }

  _lookupSimByCode(code) {
    if (!code) return null;
    return this._simByCode.get(code)
      || this._simByCode.get(String(code).replace(/İ/g, 'I').toUpperCase())
      || this.allSims.find((s) => s && s.code === code)
      || null;
  }

  _pickInteractiveAt(clientX, clientY) {
    if (!this.useWebGL || !this.renderer || !this.camera) return null;
    const rect = this.renderer.domElement.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    const ndc = {
      x: ((clientX - rect.left) / rect.width) * 2 - 1,
      y: -((clientY - rect.top) / rect.height) * 2 + 1
    };
    this.raycaster.setFromCamera(ndc, this.camera);

    // 1. Test 12 apparatus portals + (in school mode) interactive room targets first
    const schoolTargets = this.lightingMode === 'school'
      ? (this.schoolHallGroup?.userData?.interactiveTargets || [])
      : [];
    const schoolMeshes = schoolTargets.map((t) => t?.mesh).filter(Boolean);
    const primaryPickables = schoolMeshes.length > 0
      ? this.apparatusPickables.concat(schoolMeshes)
      : this.apparatusPickables;

    if (primaryPickables.length > 0) {
      const pHits = this.raycaster.intersectObjects(primaryPickables, true);
      for (let i = 0; i < pHits.length; i++) {
        let cur = pHits[i].object;
        while (cur) {
          if (cur.userData?.apparatusSimCode) {
            return {
              kind: 'apparatus',
              mesh: cur,
              code: cur.userData.apparatusSimCode,
              label: cur.userData.apparatusLabel,
              grade: cur.userData.stationGrade
            };
          }
          if (schoolTargets.length > 0) {
            const matchedTarget = schoolTargets.find((t) => t && t.mesh === cur);
            if (matchedTarget) {
              return {
                kind: 'schoolTarget',
                mesh: cur,
                target: matchedTarget
              };
            }
          }
          cur = cur.parent;
        }
      }
    }

    // 2. Fallback to station cylindrical hitboxes
    const hits = this.raycaster.intersectObjects(this.stationMeshes, false);
    if (hits.length > 0) {
      const grade = hits[0].object.userData.stationGrade || null;
      if (grade) return { kind: 'station', grade };
    }
    return null;
  }

  _positionHoverTooltip(clientX, clientY) {
    if (!this.hoverTooltipEl || !this.container) return;
    const rect = this.container.getBoundingClientRect();
    const pad = 10;
    const tipW = this.hoverTooltipEl.offsetWidth || 160;
    const tipH = this.hoverTooltipEl.offsetHeight || 26;
    const halfW = tipW * 0.5;
    const tx = clamp(clientX - rect.left, pad + halfW, Math.max(pad + halfW, rect.width - pad - halfW));
    const ty = clamp(clientY - rect.top, pad + tipH + 12, Math.max(pad + tipH + 12, rect.height - pad));
    this.hoverTooltipEl.style.left = `${Math.round(tx)}px`;
    this.hoverTooltipEl.style.top = `${Math.round(ty)}px`;
  }

  _performHoverRaycast(clientX, clientY) {
    const hit = this._pickInteractiveAt(clientX, clientY);
    this._hoveredTarget = hit;

    if (!hit) {
      this.hoveredGrade = null;
      if (this.viewportEl) this.viewportEl.style.cursor = 'grab';
      this._hideHoverTooltip();
      return;
    }

    if (this.viewportEl) this.viewportEl.style.cursor = 'pointer';
    this._ensureHoverTooltipEl();

    if (hit.kind === 'apparatus') {
      this.hoveredGrade = hit.grade || null;
      const sim = this._lookupSimByCode(hit.code) || {
        code: hit.code,
        title: hit.label || hit.code,
        outcome: ''
      };
      const tipKey = `app:${sim.code}`;
      if (this._lastTooltipKey !== tipKey && this.hoverTooltipEl) {
        this._lastTooltipKey = tipKey;
        this.hoverTooltipEl.innerHTML = `<span class="ldt-code">${escapeHtmlLab(sim.code)}</span><span class="ldt-title">${escapeHtmlLab(sim.title)}</span><span class="ldt-arrow">▸</span>`;
      }
      this.hoverTooltipEl?.classList.remove('hidden');
      this._positionHoverTooltip(clientX, clientY);
    } else if (hit.kind === 'schoolTarget') {
      this.hoveredGrade = null;
      const target = hit.target;
      const actionId = target.actionId || target.id || 'action';
      const tipKey = `target:${actionId}`;
      if (this._lastTooltipKey !== tipKey && this.hoverTooltipEl) {
        this._lastTooltipKey = tipKey;
        this.hoverTooltipEl.innerHTML = `<span class="ldt-title">${escapeHtmlLab(target.title || '')}</span><span class="ldt-arrow">▸</span>`;
      }
      this.hoverTooltipEl?.classList.remove('hidden');
      this._positionHoverTooltip(clientX, clientY);
    } else if (hit.kind === 'station') {
      this.hoveredGrade = hit.grade;
      const st = STATIONS.find((s) => s.grade === hit.grade);
      if (st && this.hoverTooltipEl) {
        const tipKey = `station:${st.grade}`;
        if (this._lastTooltipKey !== tipKey) {
          this._lastTooltipKey = tipKey;
          this.hoverTooltipEl.innerHTML = `<span class="ldt-title">${escapeHtmlLab(st.title)}</span><span class="ldt-arrow">▸</span>`;
        }
        this.hoverTooltipEl.classList.remove('hidden');
        this._positionHoverTooltip(clientX, clientY);
      }
    }
  }

  _zoomAndLaunchApparatus(hit) {
    if (!hit || !hit.code) return;
    const sim = this._lookupSimByCode(hit.code);
    const code = sim ? sim.code : hit.code;
    this._hideHoverTooltip();

    if (this._zoomLaunchTimer) {
      clearTimeout(this._zoomLaunchTimer);
      this._zoomLaunchTimer = null;
    }

    let launched = false;
    const fireLaunch = () => {
      if (launched) return;
      launched = true;
      if (this._zoomLaunchTimer) {
        clearTimeout(this._zoomLaunchTimer);
        this._zoomLaunchTimer = null;
      }
      if (typeof this.onLaunchSimByCode === 'function') {
        this.onLaunchSimByCode(code);
      } else if (sim && typeof this.onLaunchSim === 'function') {
        this.onLaunchSim(sim);
      }
    };

    if (this.THREE && hit.mesh) {
      const worldPos = new this.THREE.Vector3();
      hit.mesh.getWorldPosition(worldPos);
      const vx = this.player.x - worldPos.x;
      const vz = this.player.z - worldPos.z;
      const vLen = Math.hypot(vx, vz) || 1;
      const zoomDist = 1.42;
      const toX = worldPos.x + (vx / vLen) * zoomDist;
      const toZ = worldPos.z + (vz / vLen) * zoomDist;
      const toY = clamp(worldPos.y + 0.24, 1.32, 2.45);
      const dx = worldPos.x - toX;
      const dz = worldPos.z - toZ;
      const toYaw = Math.atan2(-dx, -dz);
      const toPitch = clamp(Math.atan2(worldPos.y - toY, Math.hypot(dx, dz) || 1), -0.38, 0.24);

      this.flight = {
        t: 0,
        dur: 0.28,
        from: { ...this.player },
        to: { x: toX, y: toY, z: toZ, yaw: toYaw, pitch: toPitch },
        targetGrade: hit.grade || null,
        onComplete: fireLaunch
      };
      this._zoomLaunchTimer = setTimeout(fireLaunch, 285);
    } else {
      fireLaunch();
    }
  }

  _raycastStation(clientX, clientY) {
    const hit = this._pickInteractiveAt(clientX, clientY);
    if (!hit) return null;
    return hit.grade || null;
  }

  _hitTestFallbackStation(clientX, clientY) {
    if (!this.fallbackCanvas || !this._fallbackStationBoxes) return null;
    const rect = this.fallbackCanvas.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    const boxes = this._fallbackStationBoxes;
    const sign = boxes.find(({label}) =>
      Math.abs(x-label.x)<=label.width/2 && Math.abs(y-label.y)<=label.height/2);
    return sign?.grade ?? boxes.find(box=>Math.hypot(x-box.x,y-box.y)<=box.r)?.grade ?? null;
  }

  startFizIntro() {
    this.activeGrade = null;
    if (this.drawerEl) this.drawerEl.classList.add('hidden');
    this.flight = null;
    this.fizFlight = null;
    this.player.x = SCHOOL_SPAWN_CAM.x;
    this.player.y = SCHOOL_SPAWN_CAM.y;
    this.player.z = SCHOOL_SPAWN_CAM.z;
    this.player.yaw = SCHOOL_SPAWN_CAM.yaw;
    this.player.pitch = SCHOOL_SPAWN_CAM.pitch;
    this.player.vx = 0;
    this.player.vz = 0;
    this.fizIntroMode = true;
    const refs = (this.schoolHallGroup || this.themeRefs?.schoolHall)?.userData?.animRefs;
    const ht = refs?.holoTeacher;
    const em = refs?.ekinMentor;
    if (ht?.group) {
      ht.group.position.set(-0.34, 1.48, 5.70);
      ht.group.rotation.set(0, 0.08, 0);
    }
    if (em?.group) {
      em.group.position.set(0.34, 1.48, 5.70);
      em.group.rotation.set(0, -0.08, 0);
    }
  }

  exitFizIntro(targetGrade = null) {
    this.fizIntroMode = false;
    const refs = (this.schoolHallGroup || this.themeRefs?.schoolHall)?.userData?.animRefs;
    const ht = refs?.holoTeacher;
    const em = refs?.ekinMentor;
    const fromPos = ht?.group
      ? { x: ht.group.position.x, y: ht.group.position.y, z: ht.group.position.z }
      : { x: -0.34, y: 1.48, z: 5.70 };
    const ekinFromPos = em?.group
      ? { x: em.group.position.x, y: em.group.position.y, z: em.group.position.z }
      : { x: 0.34, y: 1.44, z: 5.70 };
    this.fizFlight = {
      t: 0,
      dur: 1.45,
      from: fromPos,
      to: { x: -0.32, y: 0.952, z: -6.22 },
      ekinFrom: ekinFromPos,
      ekinTo: { x: 0.34, y: 0.952, z: -6.22 },
      arcHeight: 0.65
    };
    if (targetGrade) {
      this.focusStation(Number(targetGrade));
      return;
    }
    this.activeGrade = null;
  }

  focusStation(grade) {
    const st = STATIONS.find((s) => s.grade === Number(grade));
    if (!st) return;
    const isSchool = this.lightingMode === 'school';
    const vPos = isSchool ? st.schoolViewPos : st.viewPos;
    const lAt = isSchool ? st.schoolLookAt : st.lookAt;
    const dx = lAt.x - vPos.x;
    const dz = lAt.z - vPos.z;
    const targetYaw = Math.atan2(-dx, -dz);
    const targetPitch = isSchool
      ? clamp(Math.atan2(lAt.y - vPos.y, Math.hypot(dx, dz) || 1), -0.28, 0.12)
      : -0.14;
    this.flight = {
      t: 0,
      dur: 0.78,
      from: { ...this.player },
      to: {
        x: vPos.x,
        y: vPos.y,
        z: vPos.z,
        yaw: targetYaw,
        pitch: targetPitch
      },
      targetGrade: st.grade
    };
    this.dockStation(st.grade);
  }

  returnToCenter() {
    const centerCam = this.lightingMode === 'school'
      ? { ...SCHOOL_SPAWN_CAM }
      : { ...SPAWN_CAM };
    this.flight = {
      t: 0,
      dur: 0.72,
      from: { ...this.player },
      to: centerCam,
      targetGrade: null
    };
    this.undockStation();
  }

  dockStation(grade) {
    if (this.activeGrade === grade && this.drawerEl && !this.drawerEl.classList.contains('hidden')) {
      return;
    }
    this.activeGrade = grade;
    this.activeUnit = 'all';
    this.searchQuery = '';
    this._renderStationDrawer();
    this._syncDockHighlight();
    if (this.drawerEl && !this.drawerEl.classList.contains('hidden')) {
      const dw = this.drawerEl.offsetWidth || 392;
      this.setDrawerOffset(window.innerWidth > 720 ? dw : 0);
    }
    if (typeof this.onStationChange === 'function') this.onStationChange(grade);
  }

  undockStation() {
    this.activeGrade = null;
    if (this.drawerEl) this.drawerEl.classList.add('hidden');
    this.setDrawerOffset(0);
    this._syncDockHighlight();
    if (typeof this.onStationChange === 'function') this.onStationChange(null);
  }

  _renderHudDock() {
    if (!this.hudDockEl) return;
    this.hudDockEl.innerHTML = '';
    STATIONS.forEach((st) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'lab3d-dock-btn';
      btn.dataset.grade = String(st.grade);
      btn.innerHTML = `<span class="lab3d-dock-dot" style="background:${st.colorHex}"></span><span>${st.title}</span>`;
      btn.addEventListener('click', () => this.focusStation(st.grade));
      this.hudDockEl.appendChild(btn);
    });
    const centerBtn = document.createElement('button');
    centerBtn.type = 'button';
    centerBtn.className = 'lab3d-dock-btn lab3d-dock-center';
    centerBtn.textContent = 'Merkez';
    centerBtn.title = 'Laboratuvar merkezine dön (0)';
    centerBtn.addEventListener('click', () => this.returnToCenter());
    this.hudDockEl.appendChild(centerBtn);
  }

  _syncDockHighlight() {
    if (!this.hudDockEl) return;
    this.hudDockEl.querySelectorAll('.lab3d-dock-btn[data-grade]').forEach((b) => {
      b.classList.toggle('active', Number(b.dataset.grade) === this.activeGrade);
    });
  }

  _renderStationDrawer() {
    if (!this.drawerEl || this.activeGrade === null) return;
    const st = STATIONS.find((s) => s.grade === this.activeGrade);
    if (!st) return;

    const gradeSims = this.allSims.filter((s) => Number(s.grade) === st.grade);
    const units = Array.from(new Set(gradeSims.map((s) => s.theme)));
    const q = this.searchQuery.trim().toLowerCase();
    const filtered = gradeSims.filter((s) => {
      const uOk = this.activeUnit === 'all' || s.theme === this.activeUnit;
      const qOk = !q || s.title.toLowerCase().includes(q) || s.code.toLowerCase().includes(q) || s.theme.toLowerCase().includes(q);
      return uOk && qOk;
    });

    const STATION_ART = {
      9: 'assets/home/cat-mechanics.jpg',
      10: 'assets/home/cat-electricity.jpg',
      11: 'assets/home/cat-optics.jpg',
      12: 'assets/home/cat-waves.jpg'
    };
    const STATION_ART_SCHOOL = {
      9: 'assets/home/school-mechanics.webp',
      10: 'assets/home/school-electricity.webp',
      11: 'assets/home/school-optics.webp',
      12: 'assets/home/school-waves.webp'
    };
    const bannerSrc = this.lightingMode === 'school'
      ? (STATION_ART_SCHOOL[st.grade] || 'assets/home/school-mechanics.webp')
      : (STATION_ART[st.grade] || 'assets/home/cat-mechanics.jpg');

    this.drawerEl.classList.remove('hidden');
    this.drawerEl.style.setProperty('--station-accent', st.colorHex);
    this.drawerEl.innerHTML = `
      <div class="lab3d-drawer-banner">
        <img src="${bannerSrc}" alt="${st.title}" loading="lazy" />
      </div>
      <div class="lab3d-drawer-head">
        <div>
          <span class="lab3d-station-badge" style="background:${st.colorHex}18;color:${st.colorHex};border-color:${st.colorHex}44">İstasyon · ${st.title}</span>
          <h2 class="lab3d-drawer-title">${st.subtitle}</h2>
        </div>
        <button type="button" class="tb-icon-btn lab3d-drawer-close" aria-label="İstasyon panelini kapat">&times;</button>
      </div>
      <div class="lab3d-drawer-search">
        <input type="search" class="drawer-input lab3d-sim-search" placeholder="Deney ara" value="${this.searchQuery.replace(/"/g, '&quot;')}" />
      </div>
      <div class="lab3d-unit-pills">
        <button type="button" class="lab3d-unit-pill ${this.activeUnit === 'all' ? 'active' : ''}" data-unit="all">Tümü (${gradeSims.length})</button>
        ${units.map((u) => `<button type="button" class="lab3d-unit-pill ${this.activeUnit === u ? 'active' : ''}" data-unit="${u.replace(/"/g, '&quot;')}">${u}</button>`).join('')}
      </div>
      <div class="lab3d-sim-list">
        ${filtered.map((sim) => `
          <button type="button" class="lab3d-sim-card" data-code="${sim.code}">
            <div class="lab3d-sim-card-top">
              <span class="lab3d-sim-code">${sim.code}</span>
              ${sim.supports3D ? '<span class="lab3d-3d-tag">3B</span>' : ''}
            </div>
            <div class="lab3d-sim-title">${sim.title}</div>
            <div class="lab3d-sim-theme">${sim.theme}</div>
          </button>
        `).join('')}
        ${filtered.length === 0 ? '<div class="lab3d-empty">Aramanıza uygun deney bulunamadı.</div>' : ''}
      </div>
    `;

    this.drawerEl.querySelector('.lab3d-drawer-close')?.addEventListener('click', () => this.undockStation());
    const searchInput = this.drawerEl.querySelector('.lab3d-sim-search');
    if (searchInput) {
      searchInput.addEventListener('input', (e) => {
        this.searchQuery = e.target.value;
        this._renderStationDrawer();
        const nextInput = this.drawerEl.querySelector('.lab3d-sim-search');
        if (nextInput) {
          nextInput.focus();
          nextInput.setSelectionRange(nextInput.value.length, nextInput.value.length);
        }
      });
    }
    this.drawerEl.querySelectorAll('.lab3d-unit-pill').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.activeUnit = btn.dataset.unit || 'all';
        this._renderStationDrawer();
      });
    });
    this.drawerEl.querySelectorAll('.lab3d-sim-card').forEach((card) => {
      card.addEventListener('click', () => {
        const sim = this._lookupSimByCode(card.dataset.code);
        if (sim && typeof this.onLaunchSim === 'function') {
          this.onLaunchSim(sim);
        } else if (card.dataset.code && typeof this.onLaunchSimByCode === 'function') {
          this.onLaunchSimByCode(card.dataset.code);
        }
      });
    });
  }

  resize() {
    if (!this.viewportEl) return;
    const w = Math.max(320, this.viewportEl.clientWidth || window.innerWidth);
    const h = Math.max(240, this.viewportEl.clientHeight || window.innerHeight);
    if (this.useWebGL && this.renderer && this.camera) {
      this.camera.aspect = w / h;
      if (this._drawerOffsetPx > 0) {
        this.camera.setViewOffset(w, h, this._drawerOffsetPx * 0.46, 0, w, h);
      } else {
        this.camera.clearViewOffset();
      }
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(w, h);
    } else if (this.fallbackCanvas) {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.fallbackCanvas.width = Math.round(w * dpr);
      this.fallbackCanvas.height = Math.round(h * dpr);
      this.fallbackCanvas.style.width = `${w}px`;
      this.fallbackCanvas.style.height = `${h}px`;
    }
  }

  _clampPlayerBounds() {
    if (this.lightingMode === 'school') {
      this.player.x = clamp(this.player.x, -8.5, 8.5);
      this.player.z = clamp(this.player.z, -6.8, 7.6);
    } else {
      // Room circular boundary clamp centered at (0, -3.5)
      const relX = this.player.x;
      const relZ = this.player.z + 3.5;
      const r = Math.hypot(relX, relZ);
      const maxR = 13.6;
      if (r > maxR) {
        this.player.x = (relX / r) * maxR;
        this.player.z = (relZ / r) * maxR - 3.5;
      }
    }
  }

  wake() {
    if (this._disposed) return;
    this._hibernated = false;
    if (this.renderer?.shadowMap) {
      this.renderer.shadowMap.autoUpdate = true;
      this.renderer.shadowMap.needsUpdate = true;
    }
    this.lastTime = performance.now();
  }

  hibernate() {
    this._hibernated = true;
    this.keys.clear();
    this.dragging = false;
    this._touchPinch.active = false;
    this._touchVel.forward = 0;
    this._touchVel.strafe = 0;
    this._pointerDirty = false;
    if (this._zoomLaunchTimer) {
      clearTimeout(this._zoomLaunchTimer);
      this._zoomLaunchTimer = null;
    }
    if (this.renderer?.shadowMap) {
      this.renderer.shadowMap.autoUpdate = false;
    }
    this._hideHoverTooltip();
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  start() {
    if (this.running || this._disposed) return;
    this.running = true;
    this.wake();
    this.resize();
    this.lastTime = performance.now();
    const tick = (now) => {
      if (!this.running || this._hibernated) return;
      const dt = Math.min(0.05, (now - this.lastTime) / 1000);
      this.lastTime = now;
      const reduced = Boolean(typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
      if (!reduced) this.elapsed += dt;
      this._update(reduced ? Math.min(dt, 0.05) : dt);
      this._render();
      this._renderMinimap();
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  stop() {
    this.running = false;
    this.hibernate();
  }

  dispose() {
    if (this._disposed) return;
    this._disposed = true;
    this.stop();

    if (typeof window !== 'undefined') {
      if (this._onKeyDown) window.removeEventListener('keydown', this._onKeyDown);
      if (this._onKeyUp) window.removeEventListener('keyup', this._onKeyUp);
      if (this._onResize) window.removeEventListener('resize', this._onResize);
    }
    if (this.viewportEl) {
      if (this._onPointerDown) this.viewportEl.removeEventListener('pointerdown', this._onPointerDown);
      if (this._onPointerMove) this.viewportEl.removeEventListener('pointermove', this._onPointerMove);
      if (this._onPointerLeave) this.viewportEl.removeEventListener('pointerleave', this._onPointerLeave);
      if (this._onPointerCancel) this.viewportEl.removeEventListener('pointercancel', this._onPointerCancel);
      if (this._onPointerUp) this.viewportEl.removeEventListener('pointerup', this._onPointerUp);
      if (this._onTouchStart) this.viewportEl.removeEventListener('touchstart', this._onTouchStart);
      if (this._onTouchMove) this.viewportEl.removeEventListener('touchmove', this._onTouchMove);
      if (this._onTouchEnd) {
        this.viewportEl.removeEventListener('touchend', this._onTouchEnd);
        this.viewportEl.removeEventListener('touchcancel', this._onTouchEnd);
      }
    }
    if (this.minimapEl && this._onMinimapClick) {
      this.minimapEl.removeEventListener('click', this._onMinimapClick);
    }

    // Dispose cached PMREM studio environments
    Object.values(this._envCache || {}).forEach((rt) => {
      try { rt?.dispose?.(); } catch (_) {}
    });
    this._envCache = {};
    this.envRenderTarget = null;

    // Dispose cached signage textures
    if (this._signTexCache) {
      this._signTexCache.forEach((tex) => {
        try { tex?.dispose?.(); } catch (_) {}
      });
      this._signTexCache.clear();
    }

    // Dispose school hall architectural interior via its lifecycle hook
    if (this.schoolHallGroup) {
      try { this.schoolHallGroup.userData?.dispose?.(); } catch (_) {}
      if (this.scene && this.schoolHallGroup.parent === this.scene) {
        this.scene.remove(this.schoolHallGroup);
      }
      this.schoolHallGroup = null;
    }

    // Dispose remaining Three.js scene geometries, materials & textures
    if (this.scene) {
      const geos = new Set();
      const mats = new Set();
      const texs = new Set();
      const texKeys = [
        'map', 'roughnessMap', 'metalnessMap', 'normalMap', 'bumpMap',
        'aoMap', 'emissiveMap', 'alphaMap', 'envMap', 'lightMap'
      ];
      this.scene.traverse((obj) => {
        if (obj.geometry && typeof obj.geometry.dispose === 'function') geos.add(obj.geometry);
        if (obj.material) {
          const list = Array.isArray(obj.material) ? obj.material : [obj.material];
          list.forEach((m) => {
            if (!m) return;
            mats.add(m);
            texKeys.forEach((k) => {
              if (m[k] && typeof m[k].dispose === 'function') texs.add(m[k]);
            });
          });
        }
      });
      Object.values(this.themeRefs?.floorTextures || {}).forEach((pair) => {
        if (pair?.map) texs.add(pair.map);
        if (pair?.roughnessMap) texs.add(pair.roughnessMap);
      });
      Object.values(this.themeRefs?.slatTextures || {}).forEach((t) => {
        if (t && typeof t.dispose === 'function') texs.add(t);
      });
      texs.forEach((t) => { try { t.dispose(); } catch (_) {} });
      mats.forEach((m) => { try { m.dispose(); } catch (_) {} });
      geos.forEach((g) => { try { g.dispose(); } catch (_) {} });
      this.scene.clear?.();
      this.scene = null;
    }

    if (this.renderer) {
      try {
        this.renderer.dispose?.();
        if (this.renderer.domElement?.parentElement) {
          this.renderer.domElement.parentElement.removeChild(this.renderer.domElement);
        }
      } catch (_) {}
      this.renderer = null;
    }
    this.camera = null;

    if (this.hoverTooltipEl?.parentElement) {
      this.hoverTooltipEl.parentElement.removeChild(this.hoverTooltipEl);
    }
    this.hoverTooltipEl = null;

    if (this.fallbackCanvas?.parentElement) {
      this.fallbackCanvas.parentElement.removeChild(this.fallbackCanvas);
    }
    this.fallbackCanvas = null;
    this.fallbackCtx = null;
  }

  _update(dt) {
    // 1. Autopilot flight to station, apparatus portal, or center
    if (this.flight) {
      this.flight.t += dt / this.flight.dur;
      const u = clamp(this.flight.t, 0, 1);
      const ease = u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
      this.player.x = lerp(this.flight.from.x, this.flight.to.x, ease);
      this.player.y = lerp(this.flight.from.y, this.flight.to.y, ease);
      this.player.z = lerp(this.flight.from.z, this.flight.to.z, ease);

      let dyaw = this.flight.to.yaw - this.flight.from.yaw;
      while (dyaw > Math.PI) dyaw -= Math.PI * 2;
      while (dyaw < -Math.PI) dyaw += Math.PI * 2;
      this.player.yaw = this.flight.from.yaw + dyaw * ease;
      this.player.pitch = lerp(this.flight.from.pitch, this.flight.to.pitch, ease);

      if (u >= 1) {
        const doneCb = this.flight.onComplete;
        this.flight = null;
        if (typeof doneCb === 'function') doneCb();
      }
    } else {
      // 2. Manual WASD / Arrow walking
      const forward = (this.keys.has('w') || this.keys.has('arrowup') ? 1 : 0) -
                      (this.keys.has('s') || this.keys.has('arrowdown') ? 1 : 0);
      const strafe = (this.keys.has('d') || this.keys.has('arrowright') ? 1 : 0) -
                     (this.keys.has('a') || this.keys.has('arrowleft') ? 1 : 0);
      const speed = 6.2;
      const fx = -Math.sin(this.player.yaw);
      const fz = -Math.cos(this.player.yaw);
      const rx = Math.cos(this.player.yaw);
      const rz = -Math.sin(this.player.yaw);

      const targetVx = (fx * forward + rx * strafe) * speed;
      const targetVz = (fz * forward + rz * strafe) * speed;
      this.player.vx = lerp(this.player.vx, targetVx, Math.min(1, dt * 10));
      this.player.vz = lerp(this.player.vz, targetVz, Math.min(1, dt * 10));
      this.player.x += this.player.vx * dt;
      this.player.z += this.player.vz * dt;

      // Smooth damped residual glide from 2-finger pinch/pan gestures
      if (!this._touchPinch.active && (Math.abs(this._touchVel.forward) > 0.01 || Math.abs(this._touchVel.strafe) > 0.01)) {
        this.player.x += (fx * this._touchVel.forward + rx * this._touchVel.strafe) * dt;
        this.player.z += (fz * this._touchVel.forward + rz * this._touchVel.strafe) * dt;
        const decay = Math.exp(-dt * 8.5);
        this._touchVel.forward *= decay;
        this._touchVel.strafe *= decay;
      }

      this._clampPlayerBounds();

      // Natural architectural eye height while walking; preserve elevated SCHOOL_SPAWN_CAM overview when stationary
      const moveMag = Math.hypot(this.player.vx, this.player.vz);
      if (this.lightingMode === 'school') {
        if (moveMag > 0.25) {
          this.player.y = lerp(this.player.y, 1.85 + Math.sin(this.elapsed * 9) * 0.045, Math.min(1, dt * 8));
        }
      } else {
        this.player.y = lerp(this.player.y, 2.45 + (moveMag > 0.3 ? Math.sin(this.elapsed * 9) * 0.05 : 0), Math.min(1, dt * 8));
      }

      // Automatic proximity station docking when walking manually
      if (moveMag > 0.25) {
        let nearest = null;
        let minD = 4.4;
        const isSchool = this.lightingMode === 'school';
        for (const st of STATIONS) {
          const sp = isSchool ? st.schoolPos : st.pos;
          const d = Math.hypot(this.player.x - sp.x, this.player.z - sp.z);
          if (d < minD) {
            minD = d;
            nearest = st.grade;
          }
        }
        if (nearest !== null && nearest !== this.activeGrade) {
          this.dockStation(nearest);
        }
      }
    }

    // Throttled once-per-frame hover raycasting (after camera pose update)
    if (this._pointerDirty && this.useWebGL && !this.dragging && this.camera) {
      this._pointerDirty = false;
      this.camera.position.set(this.player.x, this.player.y, this.player.z);
      this.camera.rotation.order = 'YXZ';
      this.camera.rotation.y = this.player.yaw;
      this.camera.rotation.x = this.player.pitch;
      this.camera.updateMatrixWorld();
      this._performHoverRaycast(this._pointerClientX, this._pointerClientY);
    }

    // 3. Animate Museum-Grade 3D Sculptures & Apparatus
    const t = this.elapsed;
    const isSchoolMode = this.lightingMode === 'school';

    if (!isSchoolMode) {
      // Central Atrium Foucault Pendulum & Armillary Sphere (architectural scene only)
      if (this.animParts.coreOrb) {
        this.animParts.coreOrb.rotation.set(t * 0.45, t * 0.72, 0);
        this.animParts.holoR1.rotation.set(0.55 + Math.sin(t * 0.28) * 0.18, t * 0.34, 0.22);
        this.animParts.holoR2.rotation.set(-0.42, -t * 0.48, 0.65 + Math.cos(t * 0.25) * 0.16);
      }
      if (this.animParts.foucaultPivot) {
        const swing = Math.sin(t * 1.15) * 0.095;
        const precess = t * 0.08;
        this.animParts.foucaultPivot.rotation.z = swing * Math.cos(precess);
        this.animParts.foucaultPivot.rotation.x = swing * Math.sin(precess);
      }

      // Gently drifting dome ambient dust motes (throttled ~15Hz GPU upload)
      if (this.themeRefs.dustPoints && this.animParts.dustPhases) {
        this._dustAccum = (this._dustAccum || 0) + dt;
        if (this._dustAccum >= 0.065) {
          const stepDt = this._dustAccum;
          this._dustAccum = 0;
          const posAttr = this.themeRefs.dustPoints.geometry.getAttribute('position');
          const arr = posAttr.array;
          const phases = this.animParts.dustPhases;
          for (let i = 0; i < phases.length; i++) {
            arr[i * 3 + 1] += stepDt * 0.065;
            arr[i * 3] += Math.sin(t * 0.35 + phases[i]) * stepDt * 0.04;
            if (arr[i * 3 + 1] > 6.6) {
              arr[i * 3 + 1] = 0.6;
            }
          }
          posAttr.needsUpdate = true;
        }
      }
    } else if (this.schoolHallGroup?.userData?.animRefs) {
      // Live Teacher Command Hologram, Cabinet Plasma Cores & Sunlit Dust Motes in 'school' mode
      const animRefs = this.schoolHallGroup.userData.animRefs;
      if (animRefs.quantumLattice) {
        animRefs.quantumLattice.rotation.set(t * 0.55, t * 0.82, 0.18);
      }
      if (animRefs.holoRingCyan) {
        animRefs.holoRingCyan.rotation.set(1.18 + Math.sin(t * 0.5) * 0.14, 0.34 - t * 0.48, -t * 0.72);
      }
      if (animRefs.holoRingEmerald) {
        animRefs.holoRingEmerald.rotation.set(-1.05 + Math.cos(t * 0.45) * 0.14, 0.48 + t * 0.52, t * 0.66);
      }
      if (animRefs.holoWaveRing) {
        animRefs.holoWaveRing.rotation.z = t * 0.36;
      }
      if (animRefs.quantumCore) {
        const qcScale = 1.0 + Math.sin(t * 2.8) * 0.12;
        animRefs.quantumCore.scale.setScalar(qcScale);
        animRefs.quantumCore.rotation.y = -t * 1.15;
        const qcMat = animRefs.quantumCore.material;
        if (qcMat) {
          if ('emissiveIntensity' in qcMat) qcMat.emissiveIntensity = 0.95 + Math.sin(t * 2.8) * 0.25;
          else if (qcMat.transparent) qcMat.opacity = clamp(0.76 + Math.sin(t * 2.8) * 0.18, 0.2, 1.0);
        }
      }
      const ht = animRefs.holoTeacher;
      const em = animRefs.ekinMentor;
      if (ht) {
        // 1) Advance custom GLSL hologram shaders (scanlines, energy pulse, Fresnel beam)
        if (Array.isArray(ht.shaderMats)) {
          for (let i = 0; i < ht.shaderMats.length; i++) {
            const sm = ht.shaderMats[i];
            if (sm?.uniforms?.uTime) sm.uniforms.uTime.value = t;
          }
        }
        // 2) Position & animate FİZ + Ekin: intro hover side-by-side, flight to desk, or planted on desk
        if (ht.group) {
          if (typeof ht.baseY !== 'number') {
            ht.baseY = ht.group.position.y;
          }
          if (em?.group && typeof em.baseY !== 'number') {
            em.baseY = em.group.position.y;
          }
          if (this.fizIntroMode) {
            ht.group.position.set(-0.34, 1.48 + Math.sin(t * 2.2) * 0.025, 5.70);
            ht.group.rotation.set(0, 0.08 + Math.sin(t * 0.9) * 0.04, 0);
            if (em?.group) {
              em.group.position.set(0.34, 1.48 + Math.sin(t * 2.2 + 0.6) * 0.014, 5.70);
              em.group.rotation.set(0, Math.atan2(this.player.x - 0.34, this.player.z - 5.70), 0);
            }
          } else if (this.fizFlight) {
            this.fizFlight.t += dt / this.fizFlight.dur;
            const u = clamp(this.fizFlight.t, 0, 1);
            const ease = u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
            const arc = Math.sin(u * Math.PI) * (this.fizFlight.arcHeight || 0.65);
            ht.group.position.set(
              lerp(this.fizFlight.from.x, this.fizFlight.to.x, ease),
              lerp(this.fizFlight.from.y, this.fizFlight.to.y, ease) + arc,
              lerp(this.fizFlight.from.z, this.fizFlight.to.z, ease)
            );
            ht.group.rotation.set(-Math.sin(u * Math.PI) * 0.16, Math.sin(u * Math.PI) * 0.08, 0);
            if (em?.group && this.fizFlight.ekinFrom && this.fizFlight.ekinTo) {
              em.group.position.set(
                lerp(this.fizFlight.ekinFrom.x, this.fizFlight.ekinTo.x, ease),
                lerp(this.fizFlight.ekinFrom.y, this.fizFlight.ekinTo.y, ease) + arc * 0.85,
                lerp(this.fizFlight.ekinFrom.z, this.fizFlight.ekinTo.z, ease)
              );
              em.group.rotation.set(0, Math.atan2(this.player.x - em.group.position.x, this.player.z - em.group.position.z), 0);
            }
            if (u >= 1) {
              ht.baseY = 0.952;
              ht.group.position.set(-0.32, 0.952, -6.22);
              ht.group.rotation.set(0, 0, 0);
              if (em?.group) {
                em.baseY = 0.952;
                em.group.position.set(0.34, 0.952, -6.22);
                em.group.rotation.set(0, 0, 0);
              }
              this.fizFlight = null;
            }
          } else {
            ht.group.position.y = ht.baseY;
            ht.group.rotation.set(0, Math.sin(t * 0.45) * 0.06, 0);
            if (em?.group) {
              em.group.position.y = em.baseY ?? 0.952;
              em.group.rotation.set(0, Math.atan2(this.player.x - em.group.position.x, this.player.z - em.group.position.z), 0);
            }
          }
        }
        if (em?.card) {
          em.card.scale.setScalar(1.0 + Math.sin(t * 1.8) * 0.008);
        }
        if (ht.headGroup) {
          if (this.fizIntroMode) {
            ht.headGroup.rotation.y = Math.sin(t * 1.1) * 0.09;
            ht.headGroup.rotation.x = -0.08 + Math.sin(t * 1.6) * 0.03;
          } else {
            ht.headGroup.rotation.y = Math.sin(t * 0.72 + 0.6) * 0.16;
            ht.headGroup.rotation.x = Math.sin(t * 1.15) * 0.05;
          }
        }
        // 3) Subtle welcoming robot arm motion (or friendly wave during intro)
        if (ht.rightArm) {
          if (this.fizIntroMode) {
            ht.rightArm.rotation.x = -0.62 + Math.sin(t * 3.8) * 0.14;
            ht.rightArm.rotation.z = 0.42 + Math.sin(t * 4.4) * 0.22;
          } else {
            ht.rightArm.rotation.x = Math.sin(t * 1.25) * 0.12;
            ht.rightArm.rotation.z = 0.06 + Math.cos(t * 0.9) * 0.05;
          }
        }
        if (ht.leftArm) {
          if (this.fizIntroMode) {
            ht.leftArm.rotation.x = Math.sin(t * 1.2) * 0.06;
            ht.leftArm.rotation.z = -0.05;
          } else {
            ht.leftArm.rotation.x = Math.sin(t * 0.95) * 0.04;
            ht.leftArm.rotation.z = 0;
          }
        }
        // 4) Floating 3D Holographic Bohr Atom (rotating electron orbits + pulsing nucleus)
        if (ht.atomGroup) {
          ht.atomGroup.position.y = -0.075 + Math.sin(t * 2.2) * 0.014;
          ht.atomGroup.rotation.y = t * 0.42;
        }
        if (ht.atomNucleus) {
          const ns = 1.0 + Math.sin(t * 3.4) * 0.12;
          ht.atomNucleus.scale.setScalar(ns);
          ht.atomNucleus.rotation.set(t * 0.8, t * 1.2, 0);
        }
        if (Array.isArray(ht.atomOrbits)) {
          for (let i = 0; i < ht.atomOrbits.length; i++) {
            const orb = ht.atomOrbits[i];
            if (orb?.spinGroup) {
              orb.spinGroup.rotation.z = orb.phase + t * orb.speed;
            }
          }
        }
        // 5) Rising holographic scan ring
        if (ht.scanRing) {
          const scanOffset = (t * 0.48) % 1.62;
          ht.scanRing.position.y = 0.22 + scanOffset;
          const scanFade = Math.sin((scanOffset / 1.62) * Math.PI);
          const scanMat = ht.scanRing.material;
          if (scanMat && scanMat.transparent) {
            scanMat.opacity = clamp(scanFade * 0.65, 0.02, 0.72);
          }
        }
        // 6) Concentric pulsing emitter lens rings
        if (Array.isArray(ht.emitterRings)) {
          for (let i = 0; i < ht.emitterRings.length; i++) {
            const ring = ht.emitterRings[i];
            if (!ring) continue;
            const dir = i % 2 === 0 ? 1 : -1;
            ring.rotation.z = t * (0.45 + i * 0.25) * dir;
            ring.scale.setScalar(1.0 + Math.sin(t * 2.4 + i * 1.1) * 0.038);
          }
        }
        // 7) Rising holographic energy particles inside the projection column
        if (ht.particles?.geometry && ht.particlePhases) {
          const pAttr = ht.particles.geometry.getAttribute('position');
          if (pAttr?.array) {
            const arr = pAttr.array;
            const phases = ht.particlePhases;
            for (let i = 0; i < phases.length; i++) {
              arr[i * 3 + 1] += dt * (0.28 + (i % 5) * 0.045);
              arr[i * 3] += Math.sin(t * 1.6 + phases[i]) * dt * 0.028;
              arr[i * 3 + 2] += Math.cos(t * 1.4 + phases[i]) * dt * 0.028;
              if (arr[i * 3 + 1] > 1.94) {
                const ang = phases[i] + t * 0.7;
                const rad = 0.08 + ((i * 0.037) % 0.28);
                arr[i * 3] = Math.cos(ang) * rad;
                arr[i * 3 + 1] = 0.16;
                arr[i * 3 + 2] = Math.sin(ang) * rad;
              }
            }
            pAttr.needsUpdate = true;
          }
        }
      }
      if (Array.isArray(animRefs.plasmaCores)) {
        animRefs.plasmaCores.forEach((pc, idx) => {
          if (!pc) return;
          const wave = Math.sin(t * 2.3 + idx * 1.15);
          const mesh = pc.isObject3D ? pc : pc.mesh;
          const mat = pc.isMaterial ? pc : (mesh?.material || pc.material);
          if (mesh?.scale) {
            const s = 1.0 + wave * 0.06;
            mesh.scale.set(s, 1.0 + wave * 0.03, s);
          }
          if (mat) {
            if ('emissiveIntensity' in mat) mat.emissiveIntensity = 1.05 + wave * 0.26;
            else if (mat.transparent) mat.opacity = clamp(0.76 + wave * 0.16, 0.2, 1.0);
          }
        });
      }
      const schoolDust = animRefs.dustPoints;
      if (schoolDust && schoolDust.geometry) {
        this._schoolDustAccum = (this._schoolDustAccum || 0) + dt;
        if (this._schoolDustAccum >= 0.065) {
          const stepDt = this._schoolDustAccum;
          this._schoolDustAccum = 0;
          const posAttr = schoolDust.geometry.getAttribute('position');
          if (posAttr && posAttr.array) {
            const arr = posAttr.array;
            const cnt = posAttr.count;
            let phases = animRefs.dustPhases || schoolDust.userData?.phases || this._schoolDustPhases;
            if (!phases || phases.length !== cnt) {
              phases = new Float32Array(cnt);
              for (let i = 0; i < cnt; i++) phases[i] = (i * 1.6180339) % (Math.PI * 2);
              this._schoolDustPhases = phases;
            }
            for (let i = 0; i < cnt; i++) {
              arr[i * 3 + 1] += stepDt * 0.048;
              arr[i * 3] += Math.sin(t * 0.32 + phases[i]) * stepDt * 0.032;
              if (arr[i * 3 + 1] > 4.15) arr[i * 3 + 1] = 0.55;
            }
            posAttr.needsUpdate = true;
          }
        }
      }
    }

    // 9. Sınıf: Wind Turbine + Buoyancy Cubes + Thermometer
    if (this.animParts.g9Rotor) this.animParts.g9Rotor.rotation.z = -t * 2.2;
    if (this.animParts.g9Float) {
      this.animParts.g9Float.position.y = 1.062 + 0.63 + Math.sin(t * 2.1) * 0.032;
      this.animParts.g9Float.rotation.y = 0.45 + Math.sin(t * 0.8) * 0.18;
    }
    if (this.animParts.g9BrassCube) {
      this.animParts.g9BrassCube.position.y = 1.062 + 0.32 + Math.cos(t * 1.7) * 0.022;
    }
    if (this.animParts.g9Mercury) {
      const pulse = 0.86 + Math.sin(t * 1.3) * 0.14;
      this.animParts.g9Mercury.scale.y = pulse;
      this.animParts.g9Mercury.position.y = 1.062 + 0.14 + 0.28 * pulse;
    }

    // 10. Sınıf: Projectile Launcher + Van de Graaff Halo + 7-Pin Wave Oscillator
    if (this.animParts.g10Proj) {
      const u = (t * 0.52) % 1;
      this.animParts.g10Proj.position.set(
        lerp(-0.78, 0.16, u),
        1.062 + 0.30 + Math.sin(u * Math.PI) * 0.86,
        -0.10
      );
    }
    if (this.animParts.g10Cap) {
      const s = 1.0 + Math.sin(t * 4.2) * 0.06;
      this.animParts.g10Cap.scale.set(s, s, 1);
      this.animParts.g10Cap.rotation.z = t * 1.1;
    }
    if (this.animParts.g10WavePins) {
      const swing = Math.sin(t * 3.0);
      this.animParts.g10WavePins.forEach(({ rod, bead, idx }) => {
        const baseX = -0.68 - 0.20 + idx * 0.10;
        const pivotY = 1.062 + 0.59;
        const len = 0.34;
        let ang = 0;
        if (idx === 0 && swing > 0) ang = -swing * 0.42;
        else if (idx === 4 && swing < 0) ang = -swing * 0.42;
        bead.position.set(baseX + Math.sin(ang) * len, pivotY - Math.cos(ang) * len, 0.06);
        rod.position.set(baseX + Math.sin(ang) * len * 0.5, pivotY - Math.cos(ang) * len * 0.5, 0.06);
        rod.rotation.z = ang;
      });
    }

    // 11. Sınıf: Crystal Prism + Magnetic Solenoid Field Rings
    if (this.animParts.g11Prism) {
      this.animParts.g11Prism.rotation.y = Math.sin(t * 0.7) * 0.18;
    }
    if (this.animParts.g11FieldRings) {
      this.animParts.g11FieldRings.forEach((ring, idx) => {
        const sc = 1.0 + Math.sin(t * 2.4 - idx * 0.9) * 0.065;
        ring.scale.set(sc, sc, 1);
      });
    }

    // 12. Sınıf: 3-Axis Gimbal Gyroscope + Quantum Atom + Accelerator Beam Particle
    if (this.animParts.g12GyroOuter) {
      this.animParts.g12GyroOuter.rotation.y = t * 0.65;
      this.animParts.g12GyroMid.rotation.x = 0.42 + Math.sin(t * 0.9) * 0.35;
      this.animParts.g12GyroRotor.rotation.z = t * 4.8;
    }
    if (this.animParts.g12Orbits) {
      this.animParts.g12Orbits.forEach((orb, idx) => {
        orb.rotation.z += dt * (1.75 + idx * 0.52);
      });
    }
    if (this.animParts.g12BeamParticle) {
      const ang = t * 4.5;
      this.animParts.g12BeamParticle.position.set(Math.cos(ang) * 0.32, 0.045, Math.sin(ang) * 0.32);
    }

    // Selective Fake-Bloom Halo Sprites gentle sci-fi breathing (toned down in 'school' Nordic daylight)
    if (this.animParts.bloomSprites) {
      const isSchoolMode = this.lightingMode === 'school';
      const baseOp = isSchoolMode ? 0.14 : (this.lightingMode === 'studio' ? 0.36 : 0.25);
      const maxOp = isSchoolMode ? 0.18 : 0.78;
      this.animParts.bloomSprites.forEach((sp, idx) => {
        const g = sp.userData.stationGrade;
        const mult = this._highlightedGrades ? (this._highlightedGrades.has(g) ? 1.35 : 0.28) : 1.0;
        const hoverBoost = (g === this.hoveredGrade || g === this.activeGrade) ? 1.22 : 1.0;
        const pulse = 1.0 + Math.sin(t * 2.4 + idx * 1.3) * 0.06;
        const bs = (sp.userData.baseScale || 1.25) * pulse;
        sp.scale.set(bs, bs, 1);
        if (sp.material) {
          sp.material.opacity = clamp(baseOp * mult * hoverBoost + Math.sin(t * 2.4 + idx * 1.3) * (isSchoolMode ? 0.02 : 0.04), 0.04, maxOp);
        }
      });
    }

    // Subtle pulse on active or hovered station floor indicator ring (both dome rings & school dockGlowMats)
    STATIONS.forEach((st) => {
      const grade = st.grade;
      const isActive = grade === this.activeGrade || grade === this.hoveredGrade;
      const searchMult = this._highlightedGrades
        ? (this._highlightedGrades.has(grade) ? 1.45 : 0.30)
        : 1.0;

      const ring = this.stationRings.get(grade);
      if (ring) {
        const sc = isActive ? 1.03 + Math.sin(t * 4.2) * 0.018 : 1.0;
        ring.scale.set(sc, sc, 1);
        if (ring.material) {
          ring.material.emissiveIntensity = (isActive ? 1.35 : 0.55) * searchMult;
        }
      }

      const dockMat = this._getSchoolDockGlowMat(grade);
      if (dockMat) {
        if (dockMat.userData._baseOpacity === undefined) dockMat.userData._baseOpacity = dockMat.opacity ?? 0.5;
        if (dockMat.userData._baseEmissive === undefined) dockMat.userData._baseEmissive = dockMat.emissiveIntensity ?? 0.6;
        const pulse = 0.88 + Math.sin(t * 4.2) * 0.22;
        if ('emissiveIntensity' in dockMat) {
          dockMat.emissiveIntensity = (isActive
            ? dockMat.userData._baseEmissive * 1.85 * pulse
            : dockMat.userData._baseEmissive) * searchMult;
        }
        if (dockMat.transparent) {
          dockMat.opacity = clamp((isActive
            ? Math.max(0.72, dockMat.userData._baseOpacity * 1.65) * pulse
            : dockMat.userData._baseOpacity) * searchMult, 0.06, 1.0);
        }
      }
    });
  }

  _render() {
    if (this.useWebGL && this.renderer && this.scene && this.camera) {
      this.camera.position.set(this.player.x, this.player.y, this.player.z);
      this.camera.rotation.order = 'YXZ';
      this.camera.rotation.y = this.player.yaw;
      this.camera.rotation.x = this.player.pitch;
      this.renderer.render(this.scene, this.camera);
    } else {
      this._renderFallback25D();
    }
  }

  _renderFallback25D() {
    if (!this.fallbackCtx || !this.fallbackCanvas) return;
    const ctx = this.fallbackCtx;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = this.fallbackCanvas.width / dpr;
    const h = this.fallbackCanvas.height / dpr;
    const isSchool = this.lightingMode === 'school';
    ctx.save();
    ctx.scale(dpr, dpr);

    // School lab background
    const bg = ctx.createRadialGradient(w * 0.5, h * 0.38, 40, w * 0.5, h * 0.5, Math.max(w, h) * 0.78);
    if (isSchool) {
      bg.addColorStop(0, '#f4f7fb');
      bg.addColorStop(0.55, '#e6ecf3');
      bg.addColorStop(1, '#d2dce8');
    } else {
      bg.addColorStop(0, '#202b40');
      bg.addColorStop(0.55, '#131926');
      bg.addColorStop(1, '#0b101a');
    }
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    const fov = Math.min(w, h) * 0.82;
    const cosY = Math.cos(-this.player.yaw);
    const sinY = Math.sin(-this.player.yaw);
    const cosP = Math.cos(-this.player.pitch);
    const sinP = Math.sin(-this.player.pitch);

    const project = (wx, wy, wz) => {
      const dx = wx - this.player.x;
      const dy = wy - this.player.y;
      const dz = wz - this.player.z;
      const rx = dx * cosY - dz * sinY;
      const rz1 = dx * sinY + dz * cosY;
      const ry = dy * cosP - rz1 * sinP;
      const rz = dy * sinP + rz1 * cosP;
      if (rz >= -0.4) return null;
      const s = fov / (-rz);
      return { x: w * 0.5 + rx * s, y: h * 0.5 - ry * s, s, depth: -rz };
    };

    // Subtle honed architectural floor grid
    ctx.strokeStyle = isSchool
      ? 'rgba(15, 118, 110, 0.18)'
      : 'rgba(216, 180, 106, 0.14)';
    ctx.lineWidth = 1;
    for (let i = -14; i <= 14; i += 2) {
      const p1 = project(i, 0, -16);
      const p2 = project(i, 0, 10);
      if (p1 && p2) {
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
        ctx.stroke();
      }
      const q1 = project(-14, 0, i - 3);
      const q2 = project(14, 0, i - 3);
      if (q1 && q2) {
        ctx.beginPath();
        ctx.moveTo(q1.x, q1.y);
        ctx.lineTo(q2.x, q2.y);
        ctx.stroke();
      }
    }

    // Central Armillary Sphere & Foucault Pendulum silhouette (Rotunda only)
    if (!isSchool) {
      const cOrb = project(0, 2.15, -4.8);
      if (cOrb) {
        const r = clamp(cOrb.s * 0.62, 12, 54);
        ctx.strokeStyle = '#d8b46a';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(cOrb.x, cOrb.y, r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.ellipse(cOrb.x, cOrb.y, r * 0.85, r * 0.35, this.elapsed * 0.4, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    // Draw 4 stations back-to-front
    this._fallbackStationBoxes = [];
    const projectedStations = STATIONS.map((st) => {
      const pos = isSchool && st.schoolPos ? st.schoolPos : st.pos;
      const signHgt = isSchool && st.schoolSignY ? st.schoolSignY : 2.85;
      const base = project(pos.x, 0.1, pos.z);
      const top = project(pos.x, signHgt, pos.z);
      return { st, base, top };
    }).filter((item) => item.base && item.top)
      .sort((a, b) => b.base.depth - a.base.depth);

    projectedStations.forEach(({ st, base, top }) => {
      const isAct = st.grade === this.activeGrade;
      const rad = clamp(base.s * 2.1, 24, 150);
      const signW = Math.min(w*.42,clamp(top.s*2.9,128,244));
      const signH = Math.max(47,signW*.38);
      const label = {x:top.x,y:top.y,width:signW,height:signH};
      for (const {label:other} of this._fallbackStationBoxes) {
        const overlapX = Math.abs(label.x-other.x)<(label.width+other.width)/2+5;
        const overlapY = Math.abs(label.y-other.y)<(label.height+other.height)/2+5;
        if (overlapX && overlapY) label.y=other.y+(label.height+other.height)/2+5;
      }
      this._fallbackStationBoxes.push({grade:st.grade,x:base.x,y:(base.y+top.y)*.5,r:rad*.95,label});

      ctx.save();
      ctx.strokeStyle = isAct ? st.colorHex : '#d8b46a';
      ctx.lineWidth = isAct ? 3.5 : 1.8;
      ctx.fillStyle = isSchool
        ? 'rgba(20, 46, 42, 0.48)'
        : 'rgba(34, 44, 62, 0.55)';
      ctx.beginPath();
      ctx.ellipse(base.x, base.y, rad, rad * 0.36, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Walnut workbench silhouette
      const bw = rad * 1.15;
      const bh = rad * 0.44;
      ctx.fillStyle = '#5a3a24';
      ctx.strokeStyle = '#d8b46a';
      ctx.lineWidth = 1.4;
      drawRoundedRect(ctx, base.x - bw / 2, base.y - bh, bw, bh * 0.32, 4);
      ctx.fill();
      ctx.stroke();

      // Frosted museum glass signboard
      ctx.fillStyle = isSchool
        ? 'rgba(20, 46, 42, 0.95)'
        : 'rgba(20, 27, 42, 0.90)';
      ctx.strokeStyle = isSchool
        ? 'rgba(203, 213, 225, 0.72)'
        : 'rgba(226, 232, 240, 0.22)';
      ctx.lineWidth = isAct ? 2.4 : 1.4;
      drawRoundedRect(ctx, label.x - signW / 2, label.y - signH / 2, signW, signH, 10);
      ctx.fill();
      ctx.stroke();

      // Thin accent bar
      ctx.fillStyle = st.colorHex;
      drawRoundedRect(ctx, label.x - signW / 2 + 8, label.y - signH / 2 + 8, 4, signH - 16, 2);
      ctx.fill();

      ctx.fillStyle = '#f8fafc';
      ctx.font = `700 ${Math.round(clamp(signH * 0.34, 13, 23))}px Outfit, system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(st.title, label.x + 4, label.y - signH * 0.14);

      ctx.fillStyle = '#cbd5e1';
      ctx.font = `500 ${Math.round(clamp(signH * 0.18, 10, 13))}px Outfit, system-ui, sans-serif`;
      ctx.fillText(st.subtitle, label.x + 4, label.y + signH * 0.22, signW - 22);
      ctx.restore();
    });

    ctx.restore();
  }

  _getMinimapLayout(width) {
    const isSchool = this.lightingMode === 'school';
    return {
      isSchool,
      scale: isSchool ? width / 24 : width / 32,
      zOffset: isSchool ? 0.1 : 3.5
    };
  }

  _renderMinimap() {
    if (!this.minimapEl) return;
    const hlKey = this._highlightedGrades ? Array.from(this._highlightedGrades).join(',') : '';
    const mmKey = `${this.lightingMode}|${this.activeGrade}|${hlKey}|${this.player.x.toFixed(2)}|${this.player.z.toFixed(2)}|${this.player.yaw.toFixed(2)}`;
    if (this._lastMinimapKey === mmKey) return;
    this._lastMinimapKey = mmKey;
    const ctx = this.minimapEl.getContext('2d');
    if (!ctx) return;
    const w = this.minimapEl.width;
    const h = this.minimapEl.height;
    const cx = w / 2;
    const cy = h / 2;
    const { isSchool, scale, zOffset } = this._getMinimapLayout(w);
    const theme = LIGHTING_THEMES[this.lightingMode] || LIGHTING_THEMES.studio;

    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = theme.minimapBg;
    ctx.strokeStyle = theme.minimapBorder;
    ctx.lineWidth = 1.5;

    if (isSchool) {
      // Classroom room bounds: z ∈ [-8.6, +8.4] (depth 17.0)
      const rw = 20.4 * scale;
      const roomTop = cy + (-8.6 + zOffset) * scale;
      const rh = 17.0 * scale;
      drawRoundedRect(ctx, cx - rw / 2, roomTop, rw, rh, 8);
      ctx.fill();
      ctx.stroke();

      // Interactive 4K Smartboard (z = -8.4) & Teacher Demo Island (z = -6.35) markers at front of STEM laboratory
      ctx.fillStyle = 'rgba(56, 189, 248, 0.72)';
      ctx.fillRect(cx - 3.6 * scale, cy + (-8.4 + zOffset) * scale, 7.2 * scale, 3);
      ctx.fillStyle = 'rgba(56, 189, 248, 0.22)';
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.55)';
      ctx.lineWidth = 1;
      const tx = cx - 1.8 * scale;
      const th = 1.4 * scale;
      const ty = cy + (-6.35 + zOffset) * scale - th / 2;
      const tw = 3.6 * scale;
      ctx.fillRect(tx, ty, tw, th);
      ctx.strokeRect(tx, ty, tw, th);
    } else {
      ctx.beginPath();
      ctx.arc(cx, cy, w * 0.46, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Subtle brass center atrium marker
      ctx.strokeStyle = 'rgba(216, 180, 106, 0.55)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(cx, cy + (-4.8 + zOffset) * scale, 4.2, 0, Math.PI * 2);
      ctx.stroke();
    }

    // 4 Station dots
    STATIONS.forEach((st) => {
      const pos = isSchool && st.schoolPos ? st.schoolPos : st.pos;
      const sx = cx + pos.x * scale;
      const sy = cy + (pos.z + zOffset) * scale;
      const dimmed = this._highlightedGrades && !this._highlightedGrades.has(st.grade);
      ctx.save();
      ctx.globalAlpha = dimmed ? 0.32 : 1.0;
      ctx.fillStyle = st.colorHex;
      ctx.beginPath();
      ctx.arc(sx, sy, st.grade === this.activeGrade ? 6.5 : 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });

    // Player position & viewing cone
    const px = cx + this.player.x * scale;
    const py = cy + (this.player.z + zOffset) * scale;
    const lookX = -Math.sin(this.player.yaw);
    const lookY = -Math.cos(this.player.yaw);
    const ang = Math.atan2(lookY, lookX);

    ctx.fillStyle = theme.minimapCone;
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.arc(px, py, 16, ang - 0.48, ang + 0.48);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = theme.minimapPlayer;
    ctx.beginPath();
    ctx.arc(px, py, 3.6, 0, Math.PI * 2);
    ctx.fill();
  }
}
