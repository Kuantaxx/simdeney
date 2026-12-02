/**
 * T.C. Modern Fen Lisesi — Kuzey Avrupa (Nordic) Mimari Fizik Laboratuvarı
 * Konsept A — Photorealistic Nordic Architectural 3D Interior Builder:
 * - Warm honed Nordic limestone terrazzo floor (#cfc7bc) with fine stone/taupe/charcoal aggregate,
 *   clean large-format tile seams (#b3aaa0), satin roughness & diagonal sunlit window light patches
 * - Warm-greige matte architectural plaster walls (#a29c94) framed by vertical warm honey-oak
 *   acoustic slats (#b8834d) and clean warm-greige concrete columns (#a49e96)
 * - Warm oatmeal/travertine acoustic fiberboard ceiling (#cdc6ba) with stepped central honey-oak
 *   acoustic slat canopy (#ba854f) and recessed 3500K warm-white linear LED slits
 * - Floor-to-ceiling matte-black mullion curtain-wall windows looking onto a calm Nordic campus
 *   courtyard with light architectural concrete facade & layered pine-green trees
 * - Front teaching wall: flush matte-black 4K Smartboard, frameless frosted-white glass dry-erase
 *   boards, centered Türk Bayrağı, Atatürk Portresi & İstiklal Marşı, and minimalist honey-oak
 *   vertical-slat teacher demonstration island with matte charcoal-slate countertop (#262a31)
 * - Right wall: upper honey-oak vertical slat cladding, warm oak hanging cabinets with 3000K
 *   under-cabinet LED strip, tall warm-LED illuminated dark-steel & oak apparatus showcase cabinets,
 *   and sleek matte off-white lower wet-lab counter (#e2dfd9) with recessed stainless sinks &
 *   brushed-chrome gooseneck faucets.
 *
 * Zero external CDN dependencies — 100% procedural CanvasTextures & inline portrait data.
 */
import { ATATURK_PORTRAIT_DATA_URI } from './ataturk_portrait_data.js';
import { EKIN_CUTOUT_DATA_URI } from './ekin_portrait_data.js';

function seededRandom(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function configureTexture(THREE, tex, { repeatX = 1, repeatY = 1, srgb = true, anisotropy = 8 } = {}) {
  const isSingleTile = repeatX === 1 && repeatY === 1;
  tex.wrapS = isSingleTile ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
  tex.wrapT = isSingleTile ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  if (srgb && THREE.SRGBColorSpace) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.anisotropy = anisotropy;
  tex.needsUpdate = true;
  return tex;
}

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')];
}

function drawRoundedRect(ctx, x, y, w, h, r) {
  if (typeof ctx.roundRect === 'function') {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
    return;
  }
  const rad = Math.min(r, w * 0.5, h * 0.5);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

/**
 * 1. Warm Honed Nordic Limestone Terrazzo Lab Floor
 * Warm honed limestone terrazzo base (#cfc7bc) with per-slab mineral tonal depth,
 * fine warm stone/taupe/charcoal aggregate flecks, clean large-format tile seams (#b3aaa0),
 * calibrated satin roughnessMap (0.30 - 0.56 slabs, 0.72 matte grout), and micro-relief bumpMap.
 */
export function createSchoolFloorTextures(THREE, maxAniso = 8) {
  const size = 1024;
  const [cMap, ctx] = makeCanvas(size, size);
  const [cRough, rctx] = makeCanvas(size, size);
  const [cBump, bctx] = makeCanvas(size, size);

  ctx.fillStyle = '#cfc7bc';
  ctx.fillRect(0, 0, size, size);

  // Calibrated honed satin base roughness (~0.42 -> 107/255, slabs 0.30..0.54, grout ~0.72)
  rctx.fillStyle = 'rgb(107,107,107)';
  rctx.fillRect(0, 0, size, size);

  // Neutral mid-height bump base
  bctx.fillStyle = 'rgb(132,132,132)';
  bctx.fillRect(0, 0, size, size);

  const rand = seededRandom(7419);
  const slabs = 2;
  const step = size / slabs;

  // Subtle per-slab honed limestone tonal & sheen variation (real cut architectural terrazzo)
  const slabTones = [
    ['rgba(222, 215, 204, 0.14)', 102],
    ['rgba(186, 178, 166, 0.11)', 112],
    ['rgba(192, 184, 173, 0.10)', 110],
    ['rgba(226, 220, 210, 0.13)', 104]
  ];
  for (let sy = 0; sy < slabs; sy++) {
    for (let sx = 0; sx < slabs; sx++) {
      const [tint, baseR] = slabTones[sy * slabs + sx];
      ctx.fillStyle = tint;
      ctx.fillRect(sx * step, sy * step, step, step);
      rctx.fillStyle = `rgb(${baseR},${baseR},${baseR})`;
      rctx.fillRect(sx * step, sy * step, step, step);
    }
  }

  // Subtle architectural limestone mineral tonal depth across large-format slabs
  for (let i = 0; i < 56; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const rad = 75 + rand() * 165;
    const g = ctx.createRadialGradient(x, y, 8, x, y, rad);
    const light = rand() > 0.5;
    g.addColorStop(0, light ? 'rgba(232, 226, 216, 0.15)' : 'rgba(166, 156, 144, 0.13)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - rad, y - rad, rad * 2, rad * 2);

    // Satin roughness pools calibrated between 0.30 (76) and 0.52 (133)
    const rg = rctx.createRadialGradient(x, y, 10, x, y, rad);
    const rShade = Math.round(78 + rand() * 54);
    rg.addColorStop(0, `rgba(${rShade},${rShade},${rShade},0.46)`);
    rg.addColorStop(1, 'rgba(0,0,0,0)');
    rctx.fillStyle = rg;
    rctx.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }

  // Fine delicate warm stone, taupe, pale quartz & charcoal mineral aggregate flecks
  const chips = [
    '#b8afa2', // warm limestone stone
    '#a69c8f', // muted taupe aggregate
    '#8f857a', // deep warm taupe
    '#66615a', // fine dark charcoal fleck
    '#7a746b', // weathered slate-taupe
    '#dbd4c9', // pale cream limestone
    '#e4ded4', // light mineral quartz
    '#9c8b76'  // warm ochre-sandstone fleck
  ];

  for (let i = 0; i < 5200; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const w = 1.0 + rand() * 3.8;
    const h = 0.9 + rand() * 3.0;
    const ang = rand() * Math.PI;
    const colIdx = Math.floor(rand() * chips.length);
    const col = chips[colIdx];

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(ang);
    ctx.fillStyle = col;
    ctx.globalAlpha = 0.38 + rand() * 0.44;
    ctx.beginPath();
    ctx.moveTo(-w * 0.5, -h * 0.28);
    ctx.lineTo(w * 0.44, -h * 0.5);
    ctx.lineTo(w * 0.5, h * 0.34);
    ctx.lineTo(-w * 0.34, h * 0.5);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Polished quartz/stone chips are slightly smoother (76..136) than matrix
    const rVal = colIdx >= 5 ? Math.round(76 + rand() * 28) : Math.round(92 + rand() * 48);
    rctx.fillStyle = `rgb(${rVal},${rVal},${rVal})`;
    rctx.fillRect(x - w * 0.35, y - h * 0.35, w * 0.7, h * 0.7);

    // Subtle honed stone micro-relief
    const bVal = Math.round(126 + rand() * 14);
    bctx.fillStyle = `rgb(${bVal},${bVal},${bVal})`;
    bctx.fillRect(x - w * 0.3, y - h * 0.3, w * 0.6, h * 0.6);
  }

  // Clean large-format 2x2 architectural terrazzo slab grid with warm limestone grout seams (#b0a79d)
  ctx.strokeStyle = '#afa69b';
  ctx.lineWidth = 2.2;
  rctx.strokeStyle = 'rgb(184,184,184)'; // Matte recessed stone grout seam (~0.72)
  rctx.lineWidth = 3.2;
  bctx.strokeStyle = 'rgb(74,74,74)'; // Recessed grout line in bumpMap
  bctx.lineWidth = 3.0;

  for (let i = 0; i <= slabs; i++) {
    const p = i * step;
    ctx.beginPath();
    ctx.moveTo(p, 0); ctx.lineTo(p, size);
    ctx.moveTo(0, p); ctx.lineTo(size, p);
    ctx.stroke();

    rctx.beginPath();
    rctx.moveTo(p, 0); rctx.lineTo(p, size);
    rctx.moveTo(0, p); rctx.lineTo(size, p);
    rctx.stroke();

    bctx.beginPath();
    bctx.moveTo(p, 0); bctx.lineTo(p, size);
    bctx.moveTo(0, p); bctx.lineTo(size, p);
    bctx.stroke();
  }

  // Subtle honed bevel highlight along tile seams
  ctx.strokeStyle = 'rgba(246, 242, 236, 0.32)';
  ctx.lineWidth = 1.0;
  bctx.strokeStyle = 'rgb(154,154,154)';
  bctx.lineWidth = 1.2;
  for (let i = 0; i < slabs; i++) {
    const p = i * step + 2.2;
    ctx.beginPath();
    ctx.moveTo(p, 0); ctx.lineTo(p, size);
    ctx.moveTo(0, p); ctx.lineTo(size, p);
    ctx.stroke();

    bctx.beginPath();
    bctx.moveTo(p, 0); bctx.lineTo(p, size);
    bctx.moveTo(0, p); bctx.lineTo(size, p);
    bctx.stroke();
  }

  const map = configureTexture(THREE, new THREE.CanvasTexture(cMap), {
    repeatX: 6.5,
    repeatY: 6.8,
    srgb: true,
    anisotropy: maxAniso
  });
  const roughnessMap = configureTexture(THREE, new THREE.CanvasTexture(cRough), {
    repeatX: 6.5,
    repeatY: 6.8,
    srgb: false,
    anisotropy: maxAniso
  });
  const bumpMap = configureTexture(THREE, new THREE.CanvasTexture(cBump), {
    repeatX: 6.5,
    repeatY: 6.8,
    srgb: false,
    anisotropy: maxAniso
  });
  return { map, roughnessMap, bumpMap };
}

/**
 * Baked Contact Ambient Occlusion (AO) Shadow Texture (256x256)
 * Two-stage warm-charcoal architectural shadow: soft outer ambient penumbra + rich crevice core.
 */
function createContactShadowTexture(THREE) {
  const size = 256;
  const [c, ctx] = makeCanvas(size, size);
  ctx.clearRect(0, 0, size, size);

  // Stage 1: Wide soft ambient occlusion penumbra (warm-neutral architectural charcoal)
  for (let layer = 0; layer < 16; layer++) {
    const t = layer / 15;
    const inset = 10 + t * 54;
    const radius = 48 * (1 - t * 0.42);
    const alpha = 0.026 * (0.35 + 0.65 * t);
    ctx.fillStyle = `rgba(22, 19, 16, ${alpha.toFixed(4)})`;
    drawRoundedRect(ctx, inset, inset, size - inset * 2, size - inset * 2, radius);
    ctx.fill();
  }

  // Stage 2: Tight dark furniture-to-floor contact crevice core
  for (let layer = 0; layer < 10; layer++) {
    const t = layer / 9;
    const inset = 46 + t * 30;
    const radius = 26 * (1 - t * 0.45);
    const alpha = 0.038 * (0.45 + 0.55 * t);
    ctx.fillStyle = `rgba(16, 14, 12, ${alpha.toFixed(4)})`;
    drawRoundedRect(ctx, inset, inset, size - inset * 2, size - inset * 2, radius);
    ctx.fill();
  }

  const rg = ctx.createRadialGradient(size * 0.5, size * 0.5, 10, size * 0.5, size * 0.5, size * 0.48);
  rg.addColorStop(0, 'rgba(18, 16, 13, 0.22)');
  rg.addColorStop(0.55, 'rgba(22, 19, 16, 0.09)');
  rg.addColorStop(1, 'rgba(22, 19, 16, 0)');
  ctx.fillStyle = rg;
  ctx.fillRect(0, 0, size, size);

  return configureTexture(THREE, new THREE.CanvasTexture(c), {
    repeatX: 1,
    repeatY: 1,
    srgb: true,
    anisotropy: 4
  });
}

/**
 * Circular Baked Contact AO Shadow Texture (128x128)
 * Grounds cylindrical pedestals, lab stools, teacher chair, and the FİZ robot dock cleanly.
 */
function createCircularContactShadowTexture(THREE) {
  const size = 128;
  const [c, ctx] = makeCanvas(size, size);
  const half = size * 0.5;
  ctx.clearRect(0, 0, size, size);

  const g = ctx.createRadialGradient(half, half, 4, half, half, half);
  g.addColorStop(0.0, 'rgba(14, 12, 10, 0.62)');
  g.addColorStop(0.38, 'rgba(18, 16, 13, 0.42)');
  g.addColorStop(0.68, 'rgba(22, 19, 16, 0.14)');
  g.addColorStop(1.0, 'rgba(22, 19, 16, 0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);

  return configureTexture(THREE, new THREE.CanvasTexture(c), {
    repeatX: 1,
    repeatY: 1,
    srgb: true,
    anisotropy: 4
  });
}

/**
 * Linear Perimeter Floor-to-Wall Contact AO Strip Texture (64x64)
 * Grounds baseboards and wall corners gently onto the honed terrazzo floor.
 */
function createEdgeAoTexture(THREE) {
  const [c, ctx] = makeCanvas(64, 64);
  const g = ctx.createLinearGradient(0, 0, 0, 64);
  g.addColorStop(0.0, 'rgba(18, 16, 13, 0.34)');
  g.addColorStop(0.30, 'rgba(20, 18, 15, 0.14)');
  g.addColorStop(0.70, 'rgba(22, 19, 16, 0.03)');
  g.addColorStop(1.0, 'rgba(22, 19, 16, 0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  return configureTexture(THREE, new THREE.CanvasTexture(c), {
    repeatX: 1,
    repeatY: 1,
    srgb: true,
    anisotropy: 2
  });
}

/**
 * Calm Nordic Warm-Greige Matte Architectural Mineral Plaster (#a29c94)
 * Refined matte lime-mineral plaster with trowel tonal depth, roughnessMap (0.84..0.95) & fine bumpMap.
 */
function createPlasterTextures(THREE, maxAniso) {
  const size = 512;
  const [cMap, ctx] = makeCanvas(size, size);
  const [cRough, rctx] = makeCanvas(size, size);
  const [cBump, bctx] = makeCanvas(size, size);
  const rand = seededRandom(3105);

  ctx.fillStyle = '#a29c94';
  ctx.fillRect(0, 0, size, size);

  rctx.fillStyle = 'rgb(228,228,228)'; // ~0.89 matte lime plaster
  rctx.fillRect(0, 0, size, size);

  bctx.fillStyle = 'rgb(128,128,128)';
  bctx.fillRect(0, 0, size, size);

  // Subtle architectural plaster tonal depth (calm and smooth, never blotchy)
  const panelGrad = ctx.createLinearGradient(0, 0, 0, size);
  panelGrad.addColorStop(0, 'rgba(84, 78, 70, 0.08)');
  panelGrad.addColorStop(0.45, 'rgba(222, 216, 208, 0.06)');
  panelGrad.addColorStop(1, 'rgba(78, 72, 64, 0.10)');
  ctx.fillStyle = panelGrad;
  ctx.fillRect(0, 0, size, size);

  // Soft broad mineral lime-wash trowel clouds
  for (let i = 0; i < 24; i++) {
    const cx = rand() * size;
    const cy = rand() * size;
    const rad = 55 + rand() * 110;
    const g = ctx.createRadialGradient(cx, cy, 4, cx, cy, rad);
    g.addColorStop(0, rand() > 0.5 ? 'rgba(224, 218, 210, 0.06)' : 'rgba(90, 84, 76, 0.05)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(cx - rad, cy - rad, rad * 2, rad * 2);

    const rv = Math.round(214 + rand() * 28); // 0.84..0.95
    const rg = rctx.createRadialGradient(cx, cy, 4, cx, cy, rad);
    rg.addColorStop(0, `rgba(${rv},${rv},${rv},0.35)`);
    rg.addColorStop(1, 'rgba(0,0,0,0)');
    rctx.fillStyle = rg;
    rctx.fillRect(cx - rad, cy - rad, rad * 2, rad * 2);
  }

  // Ultra-fine matte mineral micro-grain & subtle plaster relief
  for (let i = 0; i < 5200; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const hi = rand() > 0.5;
    ctx.fillStyle = hi ? 'rgba(224, 218, 210, 0.11)' : 'rgba(94, 88, 80, 0.10)';
    ctx.fillRect(x, y, 1.5, 1.5);
    const bv = hi ? 136 : 120;
    bctx.fillStyle = `rgb(${bv},${bv},${bv})`;
    bctx.fillRect(x, y, 1.5, 1.5);
  }

  // Subtle architectural top-cove & bottom-reveal AO
  const aoTop = ctx.createLinearGradient(0, 0, 0, 40);
  aoTop.addColorStop(0, 'rgba(42, 38, 32, 0.18)');
  aoTop.addColorStop(1, 'rgba(42, 38, 32, 0)');
  ctx.fillStyle = aoTop;
  ctx.fillRect(0, 0, size, 40);

  const aoBot = ctx.createLinearGradient(0, size - 32, 0, size);
  aoBot.addColorStop(0, 'rgba(42, 38, 32, 0)');
  aoBot.addColorStop(1, 'rgba(42, 38, 32, 0.16)');
  ctx.fillStyle = aoBot;
  ctx.fillRect(0, size - 32, size, 32);

  const map = configureTexture(THREE, new THREE.CanvasTexture(cMap), {
    repeatX: 4,
    repeatY: 1,
    srgb: true,
    anisotropy: maxAniso
  });
  const roughnessMap = configureTexture(THREE, new THREE.CanvasTexture(cRough), {
    repeatX: 4,
    repeatY: 1,
    srgb: false,
    anisotropy: maxAniso
  });
  const bumpMap = configureTexture(THREE, new THREE.CanvasTexture(cBump), {
    repeatX: 4,
    repeatY: 1,
    srgb: false,
    anisotropy: maxAniso
  });
  return { map, roughnessMap, bumpMap };
}

/**
 * Fair-Faced Architectural Warm-Greige Structural Concrete Texture (512x512)
 * Used on structural window piers & right-wall columns for genuine Nordic concrete materiality.
 */
function createConcreteTextures(THREE, maxAniso) {
  const size = 512;
  const [cMap, ctx] = makeCanvas(size, size);
  const [cBump, bctx] = makeCanvas(size, size);
  const rand = seededRandom(6128);

  ctx.fillStyle = '#a49e96';
  ctx.fillRect(0, 0, size, size);
  bctx.fillStyle = 'rgb(128,128,128)';
  bctx.fillRect(0, 0, size, size);

  // Subtle horizontal formwork lift bands
  for (let y = 0; y < size; y += 128) {
    ctx.fillStyle = 'rgba(72, 68, 62, 0.11)';
    ctx.fillRect(0, y, size, 2.5);
    bctx.fillStyle = 'rgb(104,104,104)';
    bctx.fillRect(0, y, size, 2.5);
  }

  // Soft poured mineral tonal variation
  for (let i = 0; i < 36; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const rad = 36 + rand() * 88;
    const g = ctx.createRadialGradient(x, y, 4, x, y, rad);
    g.addColorStop(0, rand() > 0.5 ? 'rgba(218, 212, 204, 0.09)' : 'rgba(84, 78, 72, 0.09)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }

  // Fine mineral aggregate & tiny architectural air-void pinholes
  for (let i = 0; i < 3200; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const hi = rand() > 0.52;
    ctx.fillStyle = hi ? 'rgba(220, 214, 206, 0.12)' : 'rgba(76, 70, 64, 0.12)';
    ctx.fillRect(x, y, 1.6, 1.6);
    bctx.fillStyle = hi ? 'rgb(138,138,138)' : 'rgb(114,114,114)';
    bctx.fillRect(x, y, 1.6, 1.6);
  }

  // Recessed architectural formwork tie-cone dimples
  [[128, 192], [384, 192], [128, 448], [384, 448]].forEach(([tx, ty]) => {
    ctx.fillStyle = 'rgba(66, 62, 56, 0.24)';
    ctx.beginPath(); ctx.arc(tx, ty, 5.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(214, 208, 200, 0.20)';
    ctx.beginPath(); ctx.arc(tx + 1, ty + 1, 3.2, 0, Math.PI * 2); ctx.fill();
    bctx.fillStyle = 'rgb(88,88,88)';
    bctx.beginPath(); bctx.arc(tx, ty, 5.0, 0, Math.PI * 2); bctx.fill();
  });

  const map = configureTexture(THREE, new THREE.CanvasTexture(cMap), {
    repeatX: 1, repeatY: 2.2, srgb: true, anisotropy: maxAniso
  });
  const bumpMap = configureTexture(THREE, new THREE.CanvasTexture(cBump), {
    repeatX: 1, repeatY: 2.2, srgb: false, anisotropy: maxAniso
  });
  return { map, bumpMap };
}

/**
 * Honed Dark Charcoal-Slate Laboratory Countertop Texture (512x512)
 * Authentic chemical-resistant matte phenolic/slate benchtop (#252930) with fine mineral grain,
 * calibrated satin-matte roughnessMap (0.32..0.48) & delicate honed micro-relief bumpMap.
 */
function createSlateCounterTextures(THREE, maxAniso) {
  const size = 512;
  const [cMap, ctx] = makeCanvas(size, size);
  const [cRough, rctx] = makeCanvas(size, size);
  const [cBump, bctx] = makeCanvas(size, size);
  const rand = seededRandom(4409);

  ctx.fillStyle = '#252930';
  ctx.fillRect(0, 0, size, size);
  rctx.fillStyle = 'rgb(102,102,102)'; // ~0.40 honed lab slate
  rctx.fillRect(0, 0, size, size);
  bctx.fillStyle = 'rgb(128,128,128)';
  bctx.fillRect(0, 0, size, size);

  // Subtle organic slate mineral cleft clouds
  for (let i = 0; i < 42; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const rad = 34 + rand() * 96;
    const g = ctx.createRadialGradient(x, y, 4, x, y, rad);
    g.addColorStop(0, rand() > 0.5 ? 'rgba(62, 68, 78, 0.14)' : 'rgba(18, 21, 26, 0.16)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - rad, y - rad, rad * 2, rad * 2);

    const rv = Math.round(84 + rand() * 38); // 0.33..0.48
    const rg = rctx.createRadialGradient(x, y, 6, x, y, rad);
    rg.addColorStop(0, `rgba(${rv},${rv},${rv},0.36)`);
    rg.addColorStop(1, 'rgba(0,0,0,0)');
    rctx.fillStyle = rg;
    rctx.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }

  // Ultra-fine slate mineral micro-speckle
  for (let i = 0; i < 4400; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const hi = rand() > 0.48;
    ctx.fillStyle = hi ? 'rgba(92, 99, 112, 0.14)' : 'rgba(14, 16, 20, 0.16)';
    ctx.fillRect(x, y, 1.4, 1.4);
    bctx.fillStyle = hi ? 'rgb(136,136,136)' : 'rgb(120,120,120)';
    bctx.fillRect(x, y, 1.4, 1.4);
  }

  const map = configureTexture(THREE, new THREE.CanvasTexture(cMap), {
    repeatX: 2.4, repeatY: 1.0, srgb: true, anisotropy: maxAniso
  });
  const roughnessMap = configureTexture(THREE, new THREE.CanvasTexture(cRough), {
    repeatX: 2.4, repeatY: 1.0, srgb: false, anisotropy: maxAniso
  });
  const bumpMap = configureTexture(THREE, new THREE.CanvasTexture(cBump), {
    repeatX: 2.4, repeatY: 1.0, srgb: false, anisotropy: maxAniso
  });
  return { map, roughnessMap, bumpMap };
}

/**
 * Warm Nordic Honey-Oak Vertical Acoustic Wall Slats (#b8834d)
 * Crisp vertical honey-oak battens over deep warm-charcoal acoustic felt backing (#221e1a)
 * with calibrated roughnessMap (oiled oak 0.44..0.56 vs matte felt 0.94) & relief bumpMap.
 */
function createDadoSlatTextures(THREE, maxAniso, repeatX = 16, repeatY = 1) {
  const size = 512;
  const [cMap, ctx] = makeCanvas(size, size);
  const [cRough, rctx] = makeCanvas(size, size);
  const [cBump, bctx] = makeCanvas(size, size);
  const rand = seededRandom(5521);

  // Deep warm-charcoal acoustic felt backing behind vertical honey-oak slats
  ctx.fillStyle = '#1e1a16';
  ctx.fillRect(0, 0, size, size);
  rctx.fillStyle = 'rgb(240,240,240)'; // Dead-matte acoustic felt (~0.94) in grooves
  rctx.fillRect(0, 0, size, size);
  bctx.fillStyle = 'rgb(28,28,28)'; // Deep recessed felt grooves
  bctx.fillRect(0, 0, size, size);

  const slats = 10;
  const sw = size / slats;
  const gap = 11;
  const slatW = sw - gap;

  for (let i = 0; i < slats; i++) {
    const x0 = i * sw + gap * 0.5;
    const toneShift = (rand() - 0.5) * 22;
    const r = Math.round(186 + toneShift);
    const g = Math.round(133 + toneShift * 0.78);
    const b = Math.round(78 + toneShift * 0.55);

    // Warm Nordic honey-oak slat face (#ba854e)
    const slatGrad = ctx.createLinearGradient(x0, 0, x0 + slatW, 0);
    slatGrad.addColorStop(0, `rgb(${Math.min(255, r + 16)}, ${Math.min(255, g + 12)}, ${Math.min(255, b + 9)})`);
    slatGrad.addColorStop(0.5, `rgb(${r}, ${g}, ${b})`);
    slatGrad.addColorStop(1, `rgb(${Math.max(0, r - 22)}, ${Math.max(0, g - 17)}, ${Math.max(0, b - 13)})`);
    ctx.fillStyle = slatGrad;
    ctx.fillRect(x0, 0, slatW, size);

    // Raised batten in bumpMap with subtle chamfered shoulders
    bctx.fillStyle = 'rgb(212,212,212)';
    bctx.fillRect(x0 + 2, 0, slatW - 4, size);
    bctx.fillStyle = 'rgb(148,148,148)';
    bctx.fillRect(x0, 0, 2, size);
    bctx.fillRect(x0 + slatW - 2, 0, 2, size);

    // Fine vertical honey-oak wood grain & medullary rays
    for (let k = 0; k < 24; k++) {
      const gx = x0 + 2.5 + rand() * (slatW - 5);
      const gw = 0.8 + rand() * 1.8;
      ctx.fillStyle = rand() > 0.45 ? 'rgba(94, 58, 24, 0.22)' : 'rgba(232, 190, 138, 0.17)';
      ctx.fillRect(gx, 0, gw, size);
    }

    // Crisp side edge chamfer highlight & shadow
    ctx.fillStyle = 'rgba(242, 208, 160, 0.24)';
    ctx.fillRect(x0, 0, 1.8, size);
    ctx.fillStyle = 'rgba(48, 30, 14, 0.38)';
    ctx.fillRect(x0 + slatW - 1.8, 0, 1.8, size);

    // Natural satin-oiled honey-oak roughness (~0.45..0.54 -> 115..138)
    const oakRough = Math.round(115 + rand() * 23);
    rctx.fillStyle = `rgb(${oakRough},${oakRough},${oakRough})`;
    rctx.fillRect(x0, 0, slatW, size);
  }

  // Subtle top AO under ceiling reveal
  const gTop = ctx.createLinearGradient(0, 0, 0, 28);
  gTop.addColorStop(0, 'rgba(22, 16, 10, 0.28)');
  gTop.addColorStop(1, 'rgba(22, 16, 10, 0)');
  ctx.fillStyle = gTop;
  ctx.fillRect(0, 0, size, 28);

  const map = configureTexture(THREE, new THREE.CanvasTexture(cMap), {
    repeatX,
    repeatY,
    srgb: true,
    anisotropy: maxAniso
  });
  const roughnessMap = configureTexture(THREE, new THREE.CanvasTexture(cRough), {
    repeatX,
    repeatY,
    srgb: false,
    anisotropy: maxAniso
  });
  const bumpMap = configureTexture(THREE, new THREE.CanvasTexture(cBump), {
    repeatX,
    repeatY,
    srgb: false,
    anisotropy: maxAniso
  });
  return { map, roughnessMap, bumpMap };
}

/**
 * Procedural Warm Nordic Honey-Oak Wood-Grain Texture (Albedo + Roughness + Bump)
 */
function createWoodTextures(THREE, {
  baseHex = '#ba854f',
  darkHex = '#946537',
  lightHex = '#d19e66',
  seed = 1802,
  repeatX = 2,
  repeatY = 1,
  maxAniso = 8
}) {
  const size = 512;
  const [cMap, ctx] = makeCanvas(size, size);
  const [cRough, rctx] = makeCanvas(size, size);
  const [cBump, bctx] = makeCanvas(size, size);
  const rand = seededRandom(seed);

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, size, size);
  rctx.fillStyle = 'rgb(122,122,122)'; // ~0.48 natural oiled Scandinavian oak
  rctx.fillRect(0, 0, size, size);
  bctx.fillStyle = 'rgb(132,132,132)';
  bctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 165; i++) {
    const y = (i / 165) * size;
    const amp = 1.6 + rand() * 5.8;
    const freq = 0.011 + rand() * 0.015;
    const phase = rand() * Math.PI * 2;
    const isDark = rand() > 0.44;
    ctx.strokeStyle = isDark ? darkHex : lightHex;
    ctx.globalAlpha = 0.14 + rand() * 0.20;
    ctx.lineWidth = 0.8 + rand() * 1.9;
    ctx.beginPath();
    for (let x = 0; x <= size; x += 16) {
      const yy = y + Math.sin(x * freq + phase) * amp;
      if (x === 0) ctx.moveTo(x, yy); else ctx.lineTo(x, yy);
    }
    ctx.stroke();

    const rv = Math.round(104 + rand() * 38); // 0.41..0.56 oiled oak variation
    rctx.strokeStyle = `rgb(${rv},${rv},${rv})`;
    rctx.globalAlpha = 0.26;
    rctx.lineWidth = 1.6;
    rctx.beginPath();
    rctx.moveTo(0, y);
    rctx.lineTo(size, y + (rand() - 0.5) * 4);
    rctx.stroke();

    bctx.strokeStyle = isDark ? 'rgb(112,112,112)' : 'rgb(144,144,144)';
    bctx.globalAlpha = 0.28;
    bctx.lineWidth = 1.1;
    bctx.beginPath();
    bctx.moveTo(0, y);
    bctx.lineTo(size, y + (rand() - 0.5) * 3);
    bctx.stroke();
  }
  ctx.globalAlpha = 1;
  rctx.globalAlpha = 1;
  bctx.globalAlpha = 1;

  // Fine oak open-grain wood pores
  for (let i = 0; i < 560; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const len = 4 + rand() * 15;
    ctx.fillStyle = darkHex;
    ctx.globalAlpha = 0.17;
    ctx.fillRect(x, y, len, 1);
    bctx.fillStyle = 'rgb(100,100,100)';
    bctx.globalAlpha = 0.35;
    bctx.fillRect(x, y, len, 1);
  }
  ctx.globalAlpha = 1;
  bctx.globalAlpha = 1;

  const map = configureTexture(THREE, new THREE.CanvasTexture(cMap), {
    repeatX, repeatY, srgb: true, anisotropy: maxAniso
  });
  const roughnessMap = configureTexture(THREE, new THREE.CanvasTexture(cRough), {
    repeatX, repeatY, srgb: false, anisotropy: maxAniso
  });
  const bumpMap = configureTexture(THREE, new THREE.CanvasTexture(cBump), {
    repeatX, repeatY, srgb: false, anisotropy: maxAniso
  });
  return { map, roughnessMap, bumpMap };
}

/**
 * Warm Light Oatmeal / Travertine Acoustic Fiberboard Ceiling Tiles (#cdc6ba)
 * Tactile Nordic wood-wool / travertine acoustic ceiling panels with crisp panel seams (#9d9588).
 */
function createCeilingGridTexture(THREE, maxAniso) {
  const size = 512;
  const [cMap, ctx] = makeCanvas(size, size);
  const rand = seededRandom(9921);

  ctx.fillStyle = '#cdc6ba';
  ctx.fillRect(0, 0, size, size);

  // Subtle tactile oatmeal / travertine acoustic wood-wool fiberboard micro-texture
  for (let i = 0; i < 5200; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const len = 2 + rand() * 5;
    const ang = rand() * Math.PI;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(ang);
    ctx.fillStyle = rand() > 0.45 ? 'rgba(136, 126, 110, 0.22)' : 'rgba(242, 236, 226, 0.24)';
    ctx.fillRect(-len * 0.5, -0.7, len, 1.3);
    ctx.restore();
  }

  // Clean architectural flush panel grid seams
  const step = size / 2;
  ctx.strokeStyle = '#9d9588';
  ctx.lineWidth = 3.0;
  for (let i = 0; i <= 2; i++) {
    const p = i * step;
    ctx.beginPath();
    ctx.moveTo(p, 0); ctx.lineTo(p, size);
    ctx.moveTo(0, p); ctx.lineTo(size, p);
    ctx.stroke();
  }

  // Subtle warm chamfer bevel on each acoustic panel
  ctx.strokeStyle = 'rgba(246, 242, 234, 0.36)';
  ctx.lineWidth = 1.2;
  for (let ix = 0; ix < 2; ix++) {
    for (let iy = 0; iy < 2; iy++) {
      ctx.strokeRect(ix * step + 3, iy * step + 3, step - 6, step - 6);
    }
  }

  return configureTexture(THREE, new THREE.CanvasTexture(cMap), {
    repeatX: 10,
    repeatY: 11,
    srgb: true,
    anisotropy: maxAniso
  });
}

/**
 * 3D Exterior Panoramic Nordic Campus Courtyard & Daylight Sky Backdrop Texture (2048x768)
 * Placed 4.8m outside the left floor-to-ceiling windows (x = -15.0) for genuine 3D parallax:
 * - Soft natural Nordic daylight sky (#dce7f0 -> #eef3f7) with gentle overcast-daylight radiance
 * - Light architectural concrete Nordic campus building facade with slim dark-mullion windows
 * - Crisp layered Scandinavian pine/spruce trees & manicured courtyard greenery + limestone terrace.
 */
function makePanoramicCampusBackdropTexture(THREE, maxAniso) {
  const W = 2048;
  const H = 768;
  const [c, ctx] = makeCanvas(W, H);
  const rand = seededRandom(8427);

  // 1) Soft natural Nordic daylight sky gradient (#dce7f0 -> #eef3f7)
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0.0, '#dce7f0');
  sky.addColorStop(0.32, '#e5edf4');
  sky.addColorStop(0.58, '#eef3f7');
  sky.addColorStop(0.76, '#e6ecee');
  sky.addColorStop(1.0, '#c8cfc9');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);

  // 2) Soft natural diffused Nordic daylight glow
  const sunGlow = ctx.createRadialGradient(540, 140, 40, 540, 140, 920);
  sunGlow.addColorStop(0, 'rgba(255, 254, 250, 0.55)');
  sunGlow.addColorStop(0.5, 'rgba(242, 247, 252, 0.22)');
  sunGlow.addColorStop(1, 'rgba(230, 239, 247, 0)');
  ctx.fillStyle = sunGlow;
  ctx.fillRect(0, 0, W, H);

  // 3) Subtle soft high-altitude daylight clouds
  const cloudBanks = [
    [310, 130, 340, 32, 0.36],
    [820, 110, 400, 28, 0.30],
    [1360, 148, 420, 34, 0.32],
    [1820, 124, 300, 26, 0.28]
  ];
  cloudBanks.forEach(([cx, cy, rx, ry, alpha]) => {
    const wg = ctx.createRadialGradient(cx, cy, 10, cx, cy, rx);
    wg.addColorStop(0, `rgba(255, 255, 255, ${alpha})`);
    wg.addColorStop(0.6, `rgba(244, 248, 252, ${alpha * 0.45})`);
    wg.addColorStop(1, 'rgba(232, 240, 248, 0)');
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(1, ry / rx);
    ctx.fillStyle = wg;
    ctx.beginPath();
    ctx.arc(0, 0, rx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  });

  // 4) Light Architectural Concrete Nordic Campus Building Facade across the courtyard
  // Main 3-story Nordic concrete wing spanning smoothly across the vista
  const drawNordicWing = (bx, by, bw, bh, floors, bays) => {
    // Pale warm architectural concrete body
    const wallG = ctx.createLinearGradient(bx, by, bx, by + bh);
    wallG.addColorStop(0, '#e2dfd9');
    wallG.addColorStop(1, '#d3cfc8');
    ctx.fillStyle = wallG;
    ctx.fillRect(bx, by, bw, bh);

    // Crisp parapet coping & recessed shadow line
    ctx.fillStyle = '#c4bfb7';
    ctx.fillRect(bx, by, bw, 8);
    ctx.fillStyle = 'rgba(60, 64, 68, 0.14)';
    ctx.fillRect(bx, by + 8, bw, 4);

    // Tall recessed dark-mullion architectural windows
    const padX = 24;
    const bayW = (bw - padX * 2) / bays;
    const floorH = (bh - 34) / floors;
    for (let f = 0; f < floors; f++) {
      const wy = by + 22 + f * floorH;
      const wh = floorH - 22;
      for (let b = 0; b < bays; b++) {
        const wx = bx + padX + b * bayW + 10;
        const ww = bayW - 20;
        // Recessed architectural reveal shadow
        ctx.fillStyle = '#bab5ad';
        ctx.fillRect(wx - 3, wy - 3, ww + 6, wh + 6);
        // Calm reflective Nordic glazing with subtle warm interior depth
        const glassG = ctx.createLinearGradient(wx, wy, wx, wy + wh);
        glassG.addColorStop(0, f === floors - 1 ? '#8fa1ae' : '#9eb0bc');
        glassG.addColorStop(0.55, '#c4d2dc');
        glassG.addColorStop(1, '#7c8892');
        ctx.fillStyle = glassG;
        ctx.fillRect(wx, wy, ww, wh);
        // Slim matte-black window frame & center mullion
        ctx.strokeStyle = '#333940';
        ctx.lineWidth = 2.4;
        ctx.strokeRect(wx, wy, ww, wh);
        ctx.beginPath();
        ctx.moveTo(wx + ww * 0.5, wy);
        ctx.lineTo(wx + ww * 0.5, wy + wh);
        ctx.stroke();
      }
    }
  };

  drawNordicWing(80, 310, 560, 290, 2, 5);
  drawNordicWing(680, 270, 640, 330, 3, 6);
  drawNordicWing(1380, 315, 590, 285, 2, 5);

  // Subtle courtyard concrete connecting gallery colonnade
  ctx.fillStyle = '#d8d4cd';
  ctx.fillRect(630, 468, 60, 132);
  ctx.fillRect(1312, 468, 76, 132);

  // 5) Manicured Nordic Courtyard Ground, Lawn & Pale Limestone Planter Wall
  const groundGrad = ctx.createLinearGradient(0, 586, 0, H);
  groundGrad.addColorStop(0, '#8ba084');
  groundGrad.addColorStop(0.42, '#788e72');
  groundGrad.addColorStop(1, '#63765f');
  ctx.fillStyle = groundGrad;
  ctx.fillRect(0, 586, W, H - 586);

  // Clean pale limestone courtyard walkway & low concrete seating wall
  ctx.fillStyle = '#dad6ce';
  ctx.fillRect(0, 622, W, 38);
  ctx.fillStyle = '#c5c0b7';
  ctx.fillRect(0, 616, W, 6);
  ctx.fillStyle = '#e4e0d9';
  ctx.fillRect(180, 654, 1680, 18);

  // 6) Crisp Layered Scandinavian Pine & Spruce Trees along Courtyard
  const drawPineTree = (tx, baseY, height, spread, shadeIdx) => {
    const greens = [
      ['#36533e', '#46684f', '#597d60'],
      ['#2f4936', '#3e5e46', '#507358'],
      ['#3c5a44', '#4d7056', '#628669']
    ][shadeIdx % 3];

    // Trunk
    ctx.fillStyle = '#5a4a3c';
    ctx.fillRect(tx - 4, baseY - height * 0.16, 8, height * 0.18);

    // Layered pine tiers from bottom to tip
    const tiers = 7;
    for (let t = 0; t < tiers; t++) {
      const f = t / (tiers - 1);
      const tierY = baseY - height * (0.14 + f * 0.78);
      const tierW = spread * (1.0 - f * 0.72);
      const tierH = height * (0.24 - f * 0.08);

      ctx.fillStyle = greens[0];
      ctx.beginPath();
      ctx.moveTo(tx, tierY - tierH);
      ctx.lineTo(tx - tierW, tierY + tierH * 0.25);
      ctx.lineTo(tx + tierW, tierY + tierH * 0.25);
      ctx.closePath();
      ctx.fill();

      // Sunlit left foliage highlight
      ctx.fillStyle = greens[t > 3 ? 2 : 1];
      ctx.beginPath();
      ctx.moveTo(tx, tierY - tierH);
      ctx.lineTo(tx - tierW * 0.85, tierY + tierH * 0.2);
      ctx.lineTo(tx + tierW * 0.15, tierY + tierH * 0.15);
      ctx.closePath();
      ctx.fill();
    }
  };

  // Back-row softer pines
  for (let i = 0; i < 18; i++) {
    const tx = 60 + i * 116 + (rand() - 0.5) * 34;
    drawPineTree(tx, 608, 165 + rand() * 95, 42 + rand() * 18, i);
  }
  // Foreground crisp courtyard pines
  [210, 490, 910, 1220, 1590, 1880].forEach((tx, idx) => {
    drawPineTree(tx, 628, 235 + (idx % 3) * 42, 62 + (idx % 2) * 14, idx + 1);
  });

  // Soft Nordic daylight aerial veil
  const mist = ctx.createLinearGradient(0, 320, 0, 620);
  mist.addColorStop(0, 'rgba(234, 241, 247, 0.04)');
  mist.addColorStop(0.65, 'rgba(234, 241, 247, 0.14)');
  mist.addColorStop(1, 'rgba(224, 232, 236, 0.06)');
  ctx.fillStyle = mist;
  ctx.fillRect(0, 320, W, 300);

  return configureTexture(THREE, new THREE.CanvasTexture(c), {
    repeatX: 1, repeatY: 1, srgb: true, anisotropy: maxAniso
  });
}

/**
 * Shared 64x64 Radial Gaussian Fake-Bloom Halo Texture
 * Used with AdditiveBlending, depthWrite: false, toneMapped: false for crisp optical bloom.
 */
function createGaussianBloomHaloTexture(THREE) {
  const size = 64;
  const [c, ctx] = makeCanvas(size, size);
  const half = size * 0.5;
  const g = ctx.createRadialGradient(half, half, 0, half, half, half);
  g.addColorStop(0.0, 'rgba(255, 255, 255, 1.0)');
  g.addColorStop(0.18, 'rgba(255, 255, 255, 0.72)');
  g.addColorStop(0.42, 'rgba(255, 255, 255, 0.28)');
  g.addColorStop(0.72, 'rgba(255, 255, 255, 0.06)');
  g.addColorStop(1.0, 'rgba(255, 255, 255, 0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  return configureTexture(THREE, new THREE.CanvasTexture(c), {
    repeatX: 1, repeatY: 1, srgb: true, anisotropy: 2
  });
}

/**
 * Soft Radial Specular Floor Reflection Pool Texture (128x128)
 * Tinted per STEM station grade color on the honed terrazzo floor.
 */
function createRadialFloorPoolTexture(THREE) {
  const size = 128;
  const [c, ctx] = makeCanvas(size, size);
  const half = size * 0.5;
  const g = ctx.createRadialGradient(half, half, 4, half, half, half);
  g.addColorStop(0.0, 'rgba(255, 255, 255, 0.95)');
  g.addColorStop(0.36, 'rgba(255, 255, 255, 0.52)');
  g.addColorStop(0.70, 'rgba(255, 255, 255, 0.14)');
  g.addColorStop(1.0, 'rgba(255, 255, 255, 0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  return configureTexture(THREE, new THREE.CanvasTexture(c), {
    repeatX: 1, repeatY: 1, srgb: true, anisotropy: 4
  });
}

/**
 * Soft Volumetric Sunlight Shaft (God-Ray) Curtain Alpha Texture (256x256)
 * Smooth lateral Gaussian falloff + top-to-bottom solar attenuation with zero hard edges.
 */
function createGodRayTexture(THREE) {
  const size = 256;
  const [c, ctx] = makeCanvas(size, size);
  const img = ctx.createImageData(size, size);
  const data = img.data;
  for (let y = 0; y < size; y++) {
    const v = y / (size - 1); // 0 = upper window entry, 1 = floor sun-patch
    const vertFade = Math.sin(Math.min(1, v * 5.0) * Math.PI * 0.5) * Math.pow(1 - v, 1.25);
    for (let x = 0; x < size; x++) {
      const u = (x / (size - 1)) * 2 - 1; // -1..+1 across window width
      const horizBell = Math.exp(-u * u * 3.4) * (1 - u * u);
      // Subtle sunbeam louver striations near window entry
      const rayMod = 0.86 + 0.14 * Math.cos(u * Math.PI * 3.0);
      const a = Math.max(0, Math.min(1, vertFade * horizBell * rayMod));
      const idx = (y * size + x) * 4;
      data[idx] = 255;
      data[idx + 1] = 244;
      data[idx + 2] = 218;
      data[idx + 3] = Math.round(a * 255);
    }
  }
  ctx.putImageData(img, 0, 0);
  return configureTexture(THREE, new THREE.CanvasTexture(c), {
    repeatX: 1, repeatY: 1, srgb: true, anisotropy: 4
  });
}

/**
 * Soft Photometric Linear Grazing Wall-Washer Cove Gradient Texture (64x128)
 * Exponential architectural cove decay: bright warm 3200K grazing highlight fading gently down the wall.
 */
function createWallWashTexture(THREE) {
  const [c, ctx] = makeCanvas(64, 128);
  const g = ctx.createLinearGradient(0, 0, 0, 128);
  g.addColorStop(0.0, 'rgba(255, 240, 214, 0.96)');
  g.addColorStop(0.14, 'rgba(255, 238, 210, 0.68)');
  g.addColorStop(0.36, 'rgba(255, 236, 206, 0.30)');
  g.addColorStop(0.68, 'rgba(255, 234, 202, 0.08)');
  g.addColorStop(1.0, 'rgba(255, 234, 202, 0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 128);
  return configureTexture(THREE, new THREE.CanvasTexture(c), {
    repeatX: 1, repeatY: 1, srgb: true, anisotropy: 2
  });
}

/**
 * Modern 4K Interactive Smartboard (Akıllı Tahta) Display Texture (1536x864)
 * Crisp dark-glass STEM Physics Lab UI: vector mechanics, wave interference oscilloscope,
 * RLC circuit schematic, Snell's law optics, and subtle anti-glare glass sheen.
 */
function makeSmartboardTexture(THREE, maxAniso) {
  const W = 1536;
  const H = 864;
  const [c, ctx] = makeCanvas(W, H);

  // Deep matte-glass 4K display background
  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, '#0c1320');
  bg.addColorStop(0.5, '#101a2c');
  bg.addColorStop(1, '#0b121e');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Subtle precision engineering coordinate grid
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.06)';
  ctx.lineWidth = 1;
  for (let x = 0; x <= W; x += 48) {
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke();
  }
  for (let y = 0; y <= H; y += 48) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
  }

  // Top Modern OS / Lab Header Bar
  ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
  ctx.fillRect(0, 0, W, 76);
  ctx.fillStyle = 'rgba(56, 189, 248, 0.35)';
  ctx.fillRect(0, 75, W, 2);

  // Header Title
  ctx.fillStyle = '#38bdf8';
  ctx.beginPath(); ctx.arc(44, 38, 10, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#f8fafc';
  ctx.font = '700 24px Outfit, Inter, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('T.C. MEB  •  FEN LİSESİ FİZİK LABORATUVARI', 70, 46);

  // Status Pills on Right
  const pills = [
    ['MEKANİK', '#38bdf8'],
    ['DALGALAR', '#facc15'],
    ['ELEKTRİK', '#4ade80'],
    ['OPTİK', '#c084fc']
  ];
  pills.forEach(([label, col], idx) => {
    const px = 980 + idx * 130;
    ctx.fillStyle = 'rgba(30, 41, 59, 0.9)';
    drawRoundedRect(ctx, px, 20, 118, 36, 18);
    ctx.fill();
    ctx.strokeStyle = col;
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '600 13px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText(label, px + 59, 43);
  });

  // Helper: Glassmorphic UI Card
  const drawCard = (x, y, w, h, title, accent) => {
    ctx.fillStyle = 'rgba(17, 27, 46, 0.82)';
    drawRoundedRect(ctx, x, y, w, h, 16);
    ctx.fill();
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.18)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = accent;
    drawRoundedRect(ctx, x + 18, y + 18, 6, 26, 3);
    ctx.fill();

    ctx.fillStyle = '#f1f5f9';
    ctx.font = '700 20px Outfit, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(title, x + 36, y + 38);
  };

  // --- LEFT CARD: Vector Mechanics (Inclined Plane) ---
  drawCard(36, 106, 430, 668, 'VEKTÖR MEKANİĞİ • EĞİK DÜZLEM', '#38bdf8');
  // Inclined plane triangle
  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(76, 420); ctx.lineTo(416, 420); ctx.lineTo(416, 224); ctx.closePath();
  ctx.stroke();
  ctx.fillStyle = 'rgba(56, 189, 248, 0.08)';
  ctx.fill();

  // Mass block on slope
  ctx.save();
  ctx.translate(256, 312);
  ctx.rotate(-0.52);
  ctx.fillStyle = 'rgba(56, 189, 248, 0.25)';
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 2.8;
  drawRoundedRect(ctx, -34, -40, 68, 40, 6);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#f8fafc';
  ctx.font = '700 20px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillText('m', 0, -14);
  ctx.restore();

  // Force vectors
  const drawArrow = (x1, y1, x2, y2, col, lbl, lx, ly) => {
    ctx.strokeStyle = col;
    ctx.fillStyle = col;
    ctx.lineWidth = 3.2;
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
    const ang = Math.atan2(y2 - y1, x2 - x1);
    ctx.beginPath();
    ctx.moveTo(x2, y2);
    ctx.lineTo(x2 - Math.cos(ang - 0.45) * 14, y2 - Math.sin(ang - 0.45) * 14);
    ctx.lineTo(x2 - Math.cos(ang + 0.45) * 14, y2 - Math.sin(ang + 0.45) * 14);
    ctx.closePath();
    ctx.fill();
    ctx.font = '700 18px "JetBrains Mono", monospace';
    ctx.textAlign = 'left';
    ctx.fillText(lbl, lx, ly);
  };
  drawArrow(256, 312, 256, 434, '#facc15', 'G = m·g', 268, 428);
  drawArrow(256, 312, 198, 212, '#38bdf8', 'N', 176, 214);
  drawArrow(256, 312, 174, 358, '#fb7185', 'Fₓ', 144, 368);

  // Equations block
  ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
  drawRoundedRect(ctx, 64, 488, 374, 248, 12);
  ctx.fill();
  ctx.textAlign = 'left';
  const mechEqs = [
    ['F_net = m · a', '#facc15'],
    ['F_x   = m · g · sin(θ)', '#fb7185'],
    ['F_n   = m · g · cos(θ)', '#38bdf8'],
    ['f_s   = μ · F_n', '#4ade80'],
    ['E_k   = ½ · m · v²', '#e2e8f0']
  ];
  mechEqs.forEach(([eq, col], idx) => {
    ctx.fillStyle = col;
    ctx.font = '600 22px "JetBrains Mono", monospace';
    ctx.fillText(eq, 88, 536 + idx * 44);
  });

  // --- CENTER CARD: Wave Interference Oscilloscope ---
  drawCard(492, 106, 560, 668, 'DALGA GİRİŞİMİ & OSİLOSKOP ANALİZİ', '#facc15');
  // Scope viewport
  ctx.fillStyle = '#070d17';
  drawRoundedRect(ctx, 518, 168, 508, 336, 12);
  ctx.fill();
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.28)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Scope grid
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.12)';
  ctx.lineWidth = 1;
  for (let gx = 518; gx <= 1026; gx += 42.33) {
    ctx.beginPath(); ctx.moveTo(gx, 168); ctx.lineTo(gx, 504); ctx.stroke();
  }
  for (let gy = 168; gy <= 504; gy += 42) {
    ctx.beginPath(); ctx.moveTo(518, gy); ctx.lineTo(1026, gy); ctx.stroke();
  }
  // Center axis
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
  ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(518, 336); ctx.lineTo(1026, 336); ctx.stroke();

  // Wave 1 (cyan) & Wave 2 (gold interference envelope)
  const plotWave = (fn, col, lw) => {
    ctx.strokeStyle = col;
    ctx.lineWidth = lw;
    ctx.beginPath();
    for (let x = 0; x <= 488; x += 3) {
      const px = 528 + x;
      const py = 336 + fn(x);
      if (x === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.stroke();
  };
  plotWave((x) => Math.sin(x * 0.048) * 56, 'rgba(56, 189, 248, 0.82)', 2.4);
  plotWave((x) => Math.sin(x * 0.056 + 1.1) * 44, 'rgba(192, 132, 252, 0.72)', 2.0);
  plotWave((x) => Math.sin(x * 0.052) * 108 * Math.cos(x * 0.0085), '#facc15', 3.4);

  // Telemetry metrics under scope
  const metrics = [
    ['FREKANS (f)', '440.0 Hz', '#38bdf8'],
    ['DALGA BOYU (λ)', '0.78 m', '#facc15'],
    ['FAZ FARKI (Δφ)', 'π / 3 rad', '#c084fc']
  ];
  metrics.forEach(([k, v, col], idx) => {
    const mx = 518 + idx * 174;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.8)';
    drawRoundedRect(ctx, mx, 526, 160, 86, 10);
    ctx.fill();
    ctx.fillStyle = '#94a3b8';
    ctx.font = '600 13px Outfit, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(k, mx + 14, 554);
    ctx.fillStyle = col;
    ctx.font = '700 22px "JetBrains Mono", monospace';
    ctx.fillText(v, mx + 14, 592);
  });

  ctx.fillStyle = 'rgba(15, 23, 42, 0.75)';
  drawRoundedRect(ctx, 518, 632, 508, 104, 12);
  ctx.fill();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#facc15';
  ctx.font = '700 26px "JetBrains Mono", monospace';
  ctx.fillText('v = λ · f      |      E = h · f', 772, 676);
  ctx.fillStyle = '#cbd5e1';
  ctx.font = '600 20px "JetBrains Mono", monospace';
  ctx.fillText('Δs = (n - ½) · λ   (Yıkıcı Girişim)', 772, 714);

  // --- RIGHT CARD: Circuit Schematic & Optics ---
  drawCard(1078, 106, 422, 668, 'DEVRE ANALİZİ & OPTİK', '#4ade80');

  // Clean RLC / Ohm Circuit Diagram
  ctx.strokeStyle = '#4ade80';
  ctx.lineWidth = 3;
  ctx.strokeRect(1134, 194, 310, 180);

  // Clear gaps for battery (left) & resistor (top)
  ctx.fillStyle = '#111b2e';
  ctx.fillRect(1118, 260, 32, 48);
  ctx.fillRect(1238, 178, 104, 32);

  // Battery symbol
  ctx.strokeStyle = '#facc15';
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(1114, 272); ctx.lineTo(1154, 272); ctx.stroke();
  ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.moveTo(1124, 294); ctx.lineTo(1144, 294); ctx.stroke();

  // Zigzag Resistor
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(1238, 194);
  for (let k = 0; k < 6; k++) {
    ctx.lineTo(1248 + k * 15, k % 2 === 0 ? 178 : 210);
  }
  ctx.lineTo(1342, 194);
  ctx.stroke();

  // Ammeter circle on bottom branch
  ctx.fillStyle = '#0c1320';
  ctx.strokeStyle = '#4ade80';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(1288, 374, 24, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#4ade80';
  ctx.font = '700 22px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillText('A', 1288, 382);

  // Circuit formulas
  ctx.fillStyle = '#e2e8f0';
  ctx.font = '700 22px "JetBrains Mono", monospace';
  ctx.fillText('V = I · R   |   P = V · I', 1289, 444);

  // Optics prism & dispersion graphic
  ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
  drawRoundedRect(ctx, 1106, 480, 366, 256, 12);
  ctx.fill();

  // Prism triangle
  ctx.strokeStyle = '#e2e8f0';
  ctx.fillStyle = 'rgba(148, 163, 184, 0.14)';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(1288, 514); ctx.lineTo(1224, 628); ctx.lineTo(1352, 628); ctx.closePath();
  ctx.fill(); ctx.stroke();

  // Incident white ray
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 3.5;
  ctx.beginPath(); ctx.moveTo(1124, 594); ctx.lineTo(1254, 574); ctx.stroke();

  // Dispersed spectrum rays
  const rayCols = ['#ef4444', '#f59e0b', '#22c55e', '#38bdf8', '#a855f7'];
  rayCols.forEach((col, i) => {
    ctx.strokeStyle = col;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(1254, 574);
    ctx.lineTo(1324, 576 + i * 5);
    ctx.lineTo(1450, 564 + i * 16);
    ctx.stroke();
  });

  ctx.fillStyle = '#c084fc';
  ctx.font = '700 22px "JetBrains Mono", monospace';
  ctx.fillText('n₁ · sin(θ₁) = n₂ · sin(θ₂)', 1289, 704);

  // Bottom dock bar
  ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
  drawRoundedRect(ctx, W * 0.5 - 240, H - 64, 480, 44, 22);
  ctx.fill();
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.2)';
  ctx.stroke();
  ['#38bdf8', '#facc15', '#4ade80', '#fb7185', '#c084fc', '#e2e8f0'].forEach((dotCol, idx) => {
    ctx.fillStyle = dotCol;
    ctx.beginPath();
    ctx.arc(W * 0.5 - 175 + idx * 70, H - 42, 8, 0, Math.PI * 2);
    ctx.fill();
  });

  // Subtle realistic anti-glare glass screen sheen
  const sheen = ctx.createLinearGradient(0, 0, W, H);
  sheen.addColorStop(0.0, 'rgba(255,255,255,0.09)');
  sheen.addColorStop(0.24, 'rgba(255,255,255,0.02)');
  sheen.addColorStop(0.50, 'rgba(255,255,255,0.0)');
  sheen.addColorStop(0.75, 'rgba(255,255,255,0.05)');
  sheen.addColorStop(1.0, 'rgba(255,255,255,0.0)');
  ctx.fillStyle = sheen;
  ctx.fillRect(0, 0, W, H);

  return configureTexture(THREE, new THREE.CanvasTexture(c), {
    repeatX: 1, repeatY: 1, srgb: true, anisotropy: maxAniso
  });
}

/**
 * Frameless Frosted-White Architectural Glass Dry-Erase Whiteboard (768x512)
 * Clean Nordic frosted-white tempered glass (#eceae5) with subtle edge bevel & crisp notes.
 */
function makeGlassWhiteboardTexture(THREE, side, maxAniso) {
  const W = 768;
  const H = 512;
  const [c, ctx] = makeCanvas(W, H);

  // Clean frameless frosted-white architectural glass (#eceae5)
  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, '#f1efea');
  bg.addColorStop(0.5, '#eceae4');
  bg.addColorStop(1, '#e4e1da');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Delicate tempered glass frosted border edge
  ctx.strokeStyle = 'rgba(176, 172, 164, 0.55)';
  ctx.lineWidth = 4;
  ctx.strokeRect(2, 2, W - 4, H - 4);

  // Subtle dot-matrix grid for neat writing
  ctx.fillStyle = 'rgba(110, 106, 98, 0.16)';
  for (let x = 48; x < W; x += 48) {
    for (let y = 48; y < H; y += 48) {
      ctx.fillRect(x, y, 2, 2);
    }
  }

  ctx.textAlign = 'left';
  if (side === 'left') {
    ctx.fillStyle = '#0f172a';
    ctx.font = '700 26px Outfit, sans-serif';
    ctx.fillText('DENEY NOTLARI — HAREKET & ENERJİ', 44, 66);
    ctx.strokeStyle = '#0369a1';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(44, 80); ctx.lineTo(520, 80); ctx.stroke();

    ctx.fillStyle = '#1e293b';
    ctx.font = '600 22px "JetBrains Mono", monospace';
    ctx.fillText('1)  x(t) = x₀ + v₀·t + ½·a·t²', 52, 148);
    ctx.fillText('2)  v²   = v₀² + 2·a·Δx', 52, 202);
    ctx.fillText('3)  p    = m · v   (Δp = F·Δt)', 52, 256);

    ctx.fillStyle = '#b91c1c';
    ctx.fillText('Enerji Korunumu:', 52, 332);
    ctx.fillStyle = '#0369a1';
    ctx.fillText('E_top = ½·m·v² + m·g·h + ½·k·x²', 52, 378);
  } else {
    ctx.fillStyle = '#0f172a';
    ctx.font = '700 26px Outfit, sans-serif';
    ctx.fillText('GÜNÜN LABORATUVAR GÖREVLERİ', 44, 66);
    ctx.strokeStyle = '#0f766e';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(44, 80); ctx.lineTo(510, 80); ctx.stroke();

    const items = [
      ['•  İstasyon 1: Optik Kırılma & Mercek Odaklama', '#0f172a'],
      ['•  İstasyon 2: Seri / Paralel Direnç Ölçümü', '#0f172a'],
      ['•  İstasyon 3: Sarkaç Periyodu & Yerçekimi (g)', '#0f172a'],
      ['•  İstasyon 4: Harmonik Dalga Rezonans Analizi', '#0f172a']
    ];
    ctx.font = '600 20px Outfit, sans-serif';
    items.forEach(([txt, col], idx) => {
      ctx.fillStyle = col;
      ctx.fillText(txt, 52, 148 + idx * 54);
    });

    ctx.fillStyle = '#0f766e';
    ctx.font = '700 19px "JetBrains Mono", monospace';
    ctx.fillText('Ölçüm Belirsizliği:  δx / x < %2.0', 52, 412);
  }

  // Soft controlled diagonal glass sheen (non-glaring)
  const sheen = ctx.createLinearGradient(0, 0, W, H);
  sheen.addColorStop(0.0, 'rgba(235, 244, 250, 0.22)');
  sheen.addColorStop(0.28, 'rgba(235, 244, 250, 0.0)');
  sheen.addColorStop(0.72, 'rgba(235, 244, 250, 0.12)');
  sheen.addColorStop(1.0, 'rgba(235, 244, 250, 0.0)');
  ctx.fillStyle = sheen;
  ctx.fillRect(0, 0, W, H);

  return configureTexture(THREE, new THREE.CanvasTexture(c), {
    repeatX: 1, repeatY: 1, srgb: true, anisotropy: maxAniso
  });
}

/**
 * Digital Benchtop Oscilloscope Front Screen Texture (512x256)
 */
function createOscilloscopeFaceTexture(THREE, maxAniso) {
  const [c, ctx] = makeCanvas(512, 256);
  ctx.fillStyle = '#1b222c';
  ctx.fillRect(0, 0, 512, 256);
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 4;
  ctx.strokeRect(4, 4, 504, 248);

  // Oscilloscope LCD screen
  ctx.fillStyle = '#07111c';
  drawRoundedRect(ctx, 20, 20, 320, 216, 8);
  ctx.fill();
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Graticule
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.16)';
  ctx.lineWidth = 1;
  for (let gx = 20; gx <= 340; gx += 32) {
    ctx.beginPath(); ctx.moveTo(gx, 20); ctx.lineTo(gx, 236); ctx.stroke();
  }
  for (let gy = 20; gy <= 236; gy += 27) {
    ctx.beginPath(); ctx.moveTo(20, gy); ctx.lineTo(340, gy); ctx.stroke();
  }

  // CH1 Yellow + CH2 Cyan waveforms
  ctx.strokeStyle = '#facc15';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  for (let x = 0; x <= 300; x += 3) {
    const py = 110 + Math.sin(x * 0.065) * 42;
    if (x === 0) ctx.moveTo(30 + x, py); else ctx.lineTo(30 + x, py);
  }
  ctx.stroke();

  ctx.strokeStyle = '#22d3ee';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  for (let x = 0; x <= 300; x += 3) {
    const py = 152 + Math.cos(x * 0.065) * 28;
    if (x === 0) ctx.moveTo(30 + x, py); else ctx.lineTo(30 + x, py);
  }
  ctx.stroke();

  // Right control knobs & BNC jacks
  ctx.fillStyle = '#cbd5e1';
  ctx.font = '700 13px Outfit, sans-serif';
  ctx.fillText('DSO-200MHz', 368, 38);
  [[396, 86], [462, 86], [396, 152], [462, 152]].forEach(([kx, ky]) => {
    ctx.fillStyle = '#334155';
    ctx.beginPath(); ctx.arc(kx, ky, 18, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 2;
    ctx.stroke();
  });
  [390, 456].forEach((bx, idx) => {
    ctx.fillStyle = idx === 0 ? '#facc15' : '#22d3ee';
    ctx.beginPath(); ctx.arc(bx, 212, 10, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#0f172a';
    ctx.beginPath(); ctx.arc(bx, 212, 4, 0, Math.PI * 2); ctx.fill();
  });

  return configureTexture(THREE, new THREE.CanvasTexture(c), {
    repeatX: 1, repeatY: 1, srgb: true, anisotropy: maxAniso
  });
}

/**
 * Official-Proportion Turkish Flag Texture (768x512 — Exact 3:2 ratio per Türk Bayrağı Kanunu No. 2893)
 * Vivid official crimson (#e30a17) with subtle woven ceremonial cloth texture,
 * exact geometric white crescent (outerR = 0.25H, innerR = 0.20H shifted +0.0625H),
 * and properly proportioned 5-pointed star pointing cleanly toward the crescent.
 */
function createTurkishFlagTexture(THREE, maxAniso) {
  const W = 768;
  const H = 512;
  const [c, ctx] = makeCanvas(W, H);
  const rand = seededRandom(2893);

  // Official Turkish Flag crimson (#e30a17)
  ctx.fillStyle = '#e30a17';
  ctx.fillRect(0, 0, W, H);

  // Subtle woven fabric crosshatch micro-texture (real ceremonial cloth, not flat plastic)
  ctx.fillStyle = 'rgba(255, 255, 255, 0.032)';
  for (let y = 0; y < H; y += 3) {
    ctx.fillRect(0, y, W, 1);
  }
  ctx.fillStyle = 'rgba(70, 0, 6, 0.036)';
  for (let x = 0; x < W; x += 3) {
    ctx.fillRect(x, 0, 1, H);
  }
  for (let i = 0; i < 1600; i++) {
    const fx = rand() * W;
    const fy = rand() * H;
    ctx.fillStyle = rand() > 0.5 ? 'rgba(255, 230, 230, 0.03)' : 'rgba(95, 4, 12, 0.035)';
    ctx.fillRect(fx, fy, 4 + rand() * 8, 1);
  }

  // Gentle soft fabric sheen & edge shading inside the frame
  const weave = ctx.createLinearGradient(0, 0, W, H);
  weave.addColorStop(0.0, 'rgba(255, 255, 255, 0.08)');
  weave.addColorStop(0.35, 'rgba(0, 0, 0, 0.02)');
  weave.addColorStop(0.68, 'rgba(255, 255, 255, 0.05)');
  weave.addColorStop(1.0, 'rgba(60, 0, 8, 0.08)');
  ctx.fillStyle = weave;
  ctx.fillRect(0, 0, W, H);

  // Exact Law No. 2893 Crescent Geometry:
  // outerCenter = (0.50*H, 0.50*H), outerR = 0.25*H
  // innerCenter = (outerCenter + 0.0625*H, 0.50*H), innerR = 0.20*H
  const cy = H * 0.5;
  const outerCx = H * 0.50;
  const outerR = H * 0.25;
  const innerCx = outerCx + H * 0.0625;
  const innerR = H * 0.20;

  ctx.save();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(outerCx, cy, outerR, 0, Math.PI * 2);
  ctx.fill();

  // Cut out inner circle using matching crimson + subtle weave continuity
  ctx.fillStyle = '#e30a17';
  ctx.beginPath();
  ctx.arc(innerCx, cy, innerR, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = weave;
  ctx.beginPath();
  ctx.arc(innerCx, cy, innerR, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Exact Law No. 2893 5-Pointed Star (diameter = 0.25*H -> starR = 0.125*H)
  // Left vertex points directly toward the crescent center
  const starR = H * 0.125;
  const starInnerR = starR * 0.381966; // exact regular pentagram ratio
  const starCx = innerCx + H * 0.3333;
  const starCy = cy;

  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  for (let k = 0; k < 5; k++) {
    const aOuter = Math.PI + (k * 2 * Math.PI) / 5;
    const aInner = aOuter + Math.PI / 5;
    const ox = starCx + Math.cos(aOuter) * starR;
    const oy = starCy + Math.sin(aOuter) * starR;
    const ix = starCx + Math.cos(aInner) * starInnerR;
    const iy = starCy + Math.sin(aInner) * starInnerR;
    if (k === 0) ctx.moveTo(ox, oy); else ctx.lineTo(ox, oy);
    ctx.lineTo(ix, iy);
  }
  ctx.closePath();
  ctx.fill();

  return configureTexture(THREE, new THREE.CanvasTexture(c), {
    repeatX: 1, repeatY: 1, srgb: true, anisotropy: maxAniso
  });
}

/**
 * Official MEB Atatürk Portresi (512x660 Vertical Studio Portrait)
 * Dignified high-contrast monochrome / warm-sepia formal studio portrait of
 * Mustafa Kemal Atatürk with museum mat, subtle gold inner bevel & brass nameplate.
 */
function createAtaturkPortraitTexture(THREE, maxAniso) {
  const W = 512;
  const H = 660;
  const [c, ctx] = makeCanvas(W, H);
  const rand = seededRandom(1923);

  // Warm museum archival cream mat background
  ctx.fillStyle = '#efe9dc';
  ctx.fillRect(0, 0, W, H);

  // Subtle archival mat texture
  for (let i = 0; i < 1200; i++) {
    ctx.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.18)' : 'rgba(130,115,92,0.08)';
    ctx.fillRect(rand() * W, rand() * H, 2, 2);
  }

  // Outer museum gold hairline inside mat
  ctx.strokeStyle = '#b48c3e';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(16, 16, W - 32, H - 32);

  // Portrait aperture
  const px = 38;
  const py = 36;
  const pw = W - 76;   // 436
  const ph = 532;

  // Recessed mat bevel shadow
  ctx.fillStyle = '#c8bca6';
  ctx.fillRect(px - 4, py - 4, pw + 8, ph + 8);
  ctx.strokeStyle = '#9e7a34';
  ctx.lineWidth = 2;
  ctx.strokeRect(px - 2, py - 2, pw + 4, ph + 4);

  ctx.save();
  ctx.beginPath();
  ctx.rect(px, py, pw, ph);
  ctx.clip();

  // 1) Classic Warm-Sepia Formal Studio Vignette Backdrop
  const bgVig = ctx.createRadialGradient(256, 250, 32, 256, 290, 320);
  bgVig.addColorStop(0.0, '#d9d0c0');
  bgVig.addColorStop(0.45, '#9d9382');
  bgVig.addColorStop(0.78, '#4e473e');
  bgVig.addColorStop(1.0, '#211d18');
  ctx.fillStyle = bgVig;
  ctx.fillRect(px, py, pw, ph);

  // Soft studio backdrop halo behind head & shoulders
  const halo = ctx.createRadialGradient(246, 232, 18, 256, 250, 185);
  halo.addColorStop(0, 'rgba(245, 238, 224, 0.42)');
  halo.addColorStop(0.65, 'rgba(210, 198, 178, 0.12)');
  halo.addColorStop(1, 'rgba(30, 26, 22, 0)');
  ctx.fillStyle = halo;
  ctx.fillRect(px, py, pw, ph);

  // 2) Formal Dark Tailored Suit Jacket & Shoulders
  ctx.fillStyle = '#191715';
  ctx.beginPath();
  ctx.moveTo(46, 574);
  ctx.quadraticCurveTo(64, 434, 152, 404);
  ctx.lineTo(208, 386);
  ctx.lineTo(304, 386);
  ctx.lineTo(360, 404);
  ctx.quadraticCurveTo(448, 434, 466, 574);
  ctx.closePath();
  ctx.fill();

  // Left shoulder key-light wool sheen
  const leftShoulderLight = ctx.createLinearGradient(74, 406, 212, 520);
  leftShoulderLight.addColorStop(0, 'rgba(135, 126, 114, 0.44)');
  leftShoulderLight.addColorStop(0.55, 'rgba(65, 60, 54, 0.18)');
  leftShoulderLight.addColorStop(1, 'rgba(20, 18, 16, 0)');
  ctx.fillStyle = leftShoulderLight;
  ctx.beginPath();
  ctx.moveTo(64, 572);
  ctx.quadraticCurveTo(76, 438, 156, 408);
  ctx.lineTo(212, 392);
  ctx.lineTo(218, 572);
  ctx.closePath();
  ctx.fill();

  // Sharp tailored peak lapels
  ctx.fillStyle = '#292623';
  ctx.beginPath();
  ctx.moveTo(204, 388);
  ctx.lineTo(160, 444);
  ctx.lineTo(188, 456);
  ctx.lineTo(176, 476);
  ctx.lineTo(240, 566);
  ctx.lineTo(222, 392);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#23201d';
  ctx.beginPath();
  ctx.moveTo(308, 388);
  ctx.lineTo(352, 444);
  ctx.lineTo(324, 456);
  ctx.lineTo(336, 476);
  ctx.lineTo(272, 566);
  ctx.lineTo(290, 392);
  ctx.closePath();
  ctx.fill();

  // Lapel edge rim highlights
  ctx.strokeStyle = 'rgba(182, 170, 152, 0.28)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(204, 388); ctx.lineTo(162, 444); ctx.lineTo(238, 562);
  ctx.stroke();

  // Crisp White Collared Shirt V-front
  const shirtG = ctx.createLinearGradient(212, 386, 300, 520);
  shirtG.addColorStop(0, '#f4efe4');
  shirtG.addColorStop(0.65, '#dcd4c4');
  shirtG.addColorStop(1, '#b5aa96');
  ctx.fillStyle = shirtG;
  ctx.beginPath();
  ctx.moveTo(212, 386);
  ctx.lineTo(300, 386);
  ctx.lineTo(256, 536);
  ctx.closePath();
  ctx.fill();

  // Crisp wing / spread shirt collar wings
  ctx.fillStyle = '#f8f4ea';
  ctx.beginPath();
  ctx.moveTo(214, 372); ctx.lineTo(246, 406); ctx.lineTo(216, 422); ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#e2dacb';
  ctx.beginPath();
  ctx.moveTo(298, 372); ctx.lineTo(266, 406); ctx.lineTo(296, 422); ctx.closePath();
  ctx.fill();

  // Dark Silk Tie & Sculpted Knot
  const tieG = ctx.createLinearGradient(242, 402, 272, 540);
  tieG.addColorStop(0, '#3a3530');
  tieG.addColorStop(0.45, '#1f1c1a');
  tieG.addColorStop(1, '#12100f');
  ctx.fillStyle = tieG;
  ctx.beginPath();
  ctx.moveTo(246, 418);
  ctx.lineTo(266, 418);
  ctx.lineTo(273, 540);
  ctx.lineTo(239, 540);
  ctx.closePath();
  ctx.fill();
  // Tie knot
  ctx.fillStyle = '#47413b';
  ctx.beginPath();
  ctx.moveTo(243, 402);
  ctx.lineTo(269, 402);
  ctx.lineTo(264, 423);
  ctx.lineTo(248, 423);
  ctx.closePath();
  ctx.fill();

  // 3) Neck with chiaroscuro chin shadow
  const neckG = ctx.createLinearGradient(218, 336, 294, 398);
  neckG.addColorStop(0, '#cfc2ac');
  neckG.addColorStop(0.55, '#9d8f79');
  neckG.addColorStop(1, '#4c4338');
  ctx.fillStyle = neckG;
  ctx.beginPath();
  ctx.moveTo(222, 336);
  ctx.lineTo(290, 336);
  ctx.lineTo(294, 392);
  ctx.lineTo(218, 392);
  ctx.closePath();
  ctx.fill();
  // Soft shadow cast by jaw onto neck
  ctx.fillStyle = 'rgba(34, 28, 22, 0.42)';
  ctx.beginPath();
  ctx.ellipse(256, 352, 36, 15, 0, 0, Math.PI * 2);
  ctx.fill();

  // 4) Ears (subtle shaded contours)
  ctx.fillStyle = '#b9ab94';
  ctx.beginPath(); ctx.ellipse(180, 260, 11, 24, -0.08, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#685d4e';
  ctx.beginPath(); ctx.ellipse(332, 260, 11, 24, 0.08, 0, Math.PI * 2); ctx.fill();

  // 5) Head & Facial Structure (Three-Quarter Studio Key Light from Upper-Left)
  const faceG = ctx.createRadialGradient(232, 232, 16, 262, 258, 118);
  faceG.addColorStop(0.0, '#efe5d2');
  faceG.addColorStop(0.46, '#cbbca3');
  faceG.addColorStop(0.80, '#847663');
  faceG.addColorStop(1.0, '#463d33');
  ctx.fillStyle = faceG;
  ctx.beginPath();
  ctx.moveTo(184, 226);
  ctx.quadraticCurveTo(180, 298, 206, 334);
  ctx.quadraticCurveTo(232, 362, 256, 364);
  ctx.quadraticCurveTo(280, 362, 306, 334);
  ctx.quadraticCurveTo(332, 298, 328, 226);
  ctx.quadraticCurveTo(324, 152, 256, 146);
  ctx.quadraticCurveTo(188, 152, 184, 226);
  ctx.closePath();
  ctx.fill();

  // Forehead, cheekbone & chin studio key-light planes
  ctx.fillStyle = 'rgba(250, 244, 232, 0.42)';
  ctx.beginPath(); ctx.ellipse(234, 204, 34, 18, -0.08, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(246, 238, 224, 0.34)';
  ctx.beginPath(); ctx.ellipse(216, 272, 22, 26, 0.22, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(246, 342, 16, 10, 0, 0, Math.PI * 2); ctx.fill();

  // Right-side sculpted cheek & jaw core shadow
  ctx.fillStyle = 'rgba(42, 36, 30, 0.38)';
  ctx.beginPath();
  ctx.moveTo(286, 198);
  ctx.quadraticCurveTo(326, 238, 316, 316);
  ctx.quadraticCurveTo(294, 352, 268, 358);
  ctx.quadraticCurveTo(290, 300, 286, 198);
  ctx.closePath();
  ctx.fill();

  // 6) Distinguished Swept-Back Hair (iconic side part & sculpted volume)
  const hairG = ctx.createLinearGradient(184, 128, 328, 234);
  hairG.addColorStop(0.0, '#968772');
  hairG.addColorStop(0.45, '#5b5042');
  hairG.addColorStop(1.0, '#27221c');
  ctx.fillStyle = hairG;
  ctx.beginPath();
  ctx.moveTo(180, 244);
  ctx.quadraticCurveTo(170, 166, 204, 142);
  ctx.quadraticCurveTo(256, 122, 312, 144);
  ctx.quadraticCurveTo(340, 174, 332, 244);
  ctx.quadraticCurveTo(318, 204, 300, 188);
  ctx.quadraticCurveTo(266, 172, 224, 176);
  ctx.quadraticCurveTo(194, 186, 180, 244);
  ctx.closePath();
  ctx.fill();

  // Swept hair wave highlights
  ctx.strokeStyle = 'rgba(216, 202, 180, 0.34)';
  ctx.lineWidth = 3.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(202, 164); ctx.quadraticCurveTo(246, 142, 294, 156);
  ctx.moveTo(212, 174); ctx.quadraticCurveTo(254, 156, 298, 168);
  ctx.stroke();

  // 7) Iconic Angled Distinguished Eyebrows & Deep-Set Gaze
  ctx.strokeStyle = '#3c3228';
  ctx.lineWidth = 6.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  // Left eyebrow (characteristic upward sweep)
  ctx.moveTo(202, 238); ctx.quadraticCurveTo(222, 226, 244, 236);
  // Right eyebrow
  ctx.moveTo(268, 236); ctx.quadraticCurveTo(290, 226, 308, 238);
  ctx.stroke();

  // Soft orbital shadows beneath brow ridge
  ctx.fillStyle = 'rgba(54, 45, 36, 0.30)';
  ctx.beginPath(); ctx.ellipse(225, 250, 20, 10, -0.05, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(287, 250, 20, 10, 0.05, 0, Math.PI * 2); ctx.fill();

  // Eyes (sharp, composed gaze with subtle studio catchlights)
  const drawEye = (ex, ey) => {
    ctx.fillStyle = '#ddd3c2';
    ctx.beginPath(); ctx.ellipse(ex, ey, 12.5, 5.2, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#2d261f';
    ctx.beginPath(); ctx.arc(ex, ey, 4.8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f5efe2';
    ctx.beginPath(); ctx.arc(ex - 1.6, ey - 1.4, 1.4, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#2c241d';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(ex - 13, ey + 1);
    ctx.quadraticCurveTo(ex, ey - 7, ex + 13, ey + 1);
    ctx.stroke();
  };
  drawEye(225, 251);
  drawEye(287, 251);

  // 8) Straight Defined Nose Bridge & Sculpted Side Shadow
  ctx.fillStyle = 'rgba(248, 241, 228, 0.46)';
  ctx.beginPath();
  ctx.moveTo(251, 244);
  ctx.lineTo(258, 244);
  ctx.lineTo(256, 294);
  ctx.lineTo(248, 292);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = 'rgba(52, 43, 35, 0.42)';
  ctx.beginPath();
  ctx.moveTo(258, 244);
  ctx.lineTo(271, 293);
  ctx.lineTo(256, 298);
  ctx.lineTo(244, 294);
  ctx.lineTo(256, 289);
  ctx.closePath();
  ctx.fill();

  // Subtle nasolabial facial structure lines
  ctx.strokeStyle = 'rgba(66, 56, 46, 0.24)';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(234, 294); ctx.quadraticCurveTo(226, 310, 224, 326);
  ctx.moveTo(278, 294); ctx.quadraticCurveTo(286, 310, 288, 326);
  ctx.stroke();

  // 9) Composed Firm Mouth & Chin Shadow
  ctx.fillStyle = 'rgba(72, 58, 48, 0.45)';
  ctx.beginPath();
  ctx.moveTo(232, 319);
  ctx.quadraticCurveTo(256, 312, 280, 319);
  ctx.quadraticCurveTo(256, 324, 232, 319);
  ctx.fill();
  ctx.strokeStyle = '#3c3127';
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.moveTo(231, 320);
  ctx.quadraticCurveTo(256, 323, 281, 320);
  ctx.stroke();
  // Lower lip highlight & chin cleft shadow
  ctx.fillStyle = 'rgba(232, 221, 202, 0.34)';
  ctx.beginPath(); ctx.ellipse(256, 327, 13, 3.5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(46, 38, 30, 0.36)';
  ctx.beginPath(); ctx.ellipse(256, 336, 12, 4.5, 0, 0, Math.PI * 2); ctx.fill();

  // 10) Archival Silver-Gelatin Vignette & Fine Photographic Film Grain
  const outerVig = ctx.createRadialGradient(256, 284, 132, 256, 300, 310);
  outerVig.addColorStop(0.0, 'rgba(24, 20, 16, 0)');
  outerVig.addColorStop(0.72, 'rgba(24, 20, 16, 0.16)');
  outerVig.addColorStop(1.0, 'rgba(16, 13, 10, 0.56)');
  ctx.fillStyle = outerVig;
  ctx.fillRect(px, py, pw, ph);

  for (let i = 0; i < 2400; i++) {
    const gx = px + rand() * pw;
    const gy = py + rand() * ph;
    ctx.fillStyle = rand() > 0.5 ? 'rgba(245,238,225,0.045)' : 'rgba(20,16,12,0.05)';
    ctx.fillRect(gx, gy, 1.5, 1.5);
  }
  ctx.restore();

  // 11) Classic Brass Nameplate below Portrait ("MUSTAFA KEMAL ATATÜRK")
  const plateW = 304;
  const plateH = 44;
  const plateX = (W - plateW) * 0.5;
  const plateY = 586;
  const brassG = ctx.createLinearGradient(plateX, plateY, plateX + plateW, plateY + plateH);
  brassG.addColorStop(0, '#c8a454');
  brassG.addColorStop(0.5, '#e2c275');
  brassG.addColorStop(1, '#a98236');
  ctx.fillStyle = brassG;
  drawRoundedRect(ctx, plateX, plateY, plateW, plateH, 4);
  ctx.fill();
  ctx.strokeStyle = '#6f531d';
  ctx.lineWidth = 1.6;
  ctx.stroke();

  ctx.fillStyle = '#1f1810';
  ctx.font = '700 18px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('MUSTAFA KEMAL ATATÜRK', W * 0.5, plateY + 28);

  return configureTexture(THREE, new THREE.CanvasTexture(c), {
    repeatX: 1, repeatY: 1, srgb: true, anisotropy: maxAniso
  });
}

/**
 * Crisp Subtle Brushed-Brass Nameplate Texture ("MUSTAFA KEMAL ATATÜRK")
 * Mounted along the bottom edge of the official Atatürk portrait frame.
 */
function createAtaturkNameplateTexture(THREE, maxAniso) {
  const W = 512;
  const H = 64;
  const [c, ctx] = makeCanvas(W, H);

  const brassG = ctx.createLinearGradient(0, 0, W, H);
  brassG.addColorStop(0.0, '#b58d3d');
  brassG.addColorStop(0.35, '#e4c577');
  brassG.addColorStop(0.65, '#cfa954');
  brassG.addColorStop(1.0, '#9c762b');
  ctx.fillStyle = brassG;
  ctx.fillRect(0, 0, W, H);

  ctx.strokeStyle = '#5c4214';
  ctx.lineWidth = 4;
  ctx.strokeRect(3, 3, W - 6, H - 6);

  ctx.fillStyle = '#1d160d';
  ctx.font = '700 28px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('MUSTAFA KEMAL ATATÜRK', W * 0.5, H * 0.52);

  return configureTexture(THREE, new THREE.CanvasTexture(c), {
    repeatX: 1, repeatY: 1, srgb: true, anisotropy: maxAniso
  });
}
function drawMebCeremonialFrame(ctx, W, H, seed) {
  const rand = seededRandom(seed);
  // Warm archival cream parchment gradient
  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, '#f6f0e2');
  bg.addColorStop(0.5, '#f0e8d6');
  bg.addColorStop(1, '#e7dcc4');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Subtle parchment grain
  for (let i = 0; i < 2400; i++) {
    ctx.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.16)' : 'rgba(138,118,86,0.07)';
    ctx.fillRect(rand() * W, rand() * H, 2, 2);
  }

  // Double Crimson & Gold Official MEB Border
  ctx.strokeStyle = '#a31621';
  ctx.lineWidth = 7;
  ctx.strokeRect(26, 26, W - 52, H - 52);

  ctx.strokeStyle = '#b9903c';
  ctx.lineWidth = 2.6;
  ctx.strokeRect(40, 40, W - 80, H - 80);

  ctx.strokeStyle = 'rgba(163, 22, 33, 0.35)';
  ctx.lineWidth = 1.4;
  ctx.strokeRect(48, 48, W - 96, H - 96);

  // Corner gold medallions
  [[40, 40], [W - 40, 40], [40, H - 40], [W - 40, H - 40]].forEach(([cx, cy]) => {
    ctx.fillStyle = '#b9903c';
    ctx.beginPath();
    ctx.arc(cx, cy, 6, 0, Math.PI * 2);
    ctx.fill();
  });

  // Top Center Official Miniature Crescent & Star Crest
  const crestY = 92;
  ctx.fillStyle = '#c8102e';
  ctx.beginPath();
  ctx.arc(W * 0.5 - 10, crestY, 22, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f2ead9';
  ctx.beginPath();
  ctx.arc(W * 0.5 - 3, crestY, 17.5, 0, Math.PI * 2);
  ctx.fill();
  // Tiny 5-pointed star
  ctx.fillStyle = '#c8102e';
  const sx = W * 0.5 + 22;
  const sy = crestY;
  ctx.beginPath();
  for (let k = 0; k < 5; k++) {
    const a1 = Math.PI + (k * 2 * Math.PI) / 5;
    const a2 = a1 + Math.PI / 5;
    const ox = sx + Math.cos(a1) * 11;
    const oy = sy + Math.sin(a1) * 11;
    const ix = sx + Math.cos(a2) * 4.2;
    const iy = sy + Math.sin(a2) * 4.2;
    if (k === 0) ctx.moveTo(ox, oy); else ctx.lineTo(ox, oy);
    ctx.lineTo(ix, iy);
  }
  ctx.closePath();
  ctx.fill();
}

/**
 * Official MEB İstiklal Marşı Classroom Poster Texture (768x980 Vertical Frame)
 * High-legibility cream parchment with double crimson-and-gold MEB border,
 * crescent-star crest, bold crimson header, and crisp first two stanzas.
 */
function createIstiklalMarsiTexture(THREE, maxAniso) {
  const W = 768;
  const H = 980;
  const [c, ctx] = makeCanvas(W, H);

  drawMebCeremonialFrame(ctx, W, H, 1921);

  // Header
  ctx.fillStyle = '#9b111e';
  ctx.font = '700 48px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('İSTİKLÂL MARŞI', W * 0.5, 174);

  // Decorative gold divider rule
  ctx.strokeStyle = '#b9903c';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(148, 198);
  ctx.lineTo(W - 148, 198);
  ctx.stroke();

  // First two stanzas — generous, crisp classical Turkish serif typography
  const stanza1 = [
    'Korkma, sönmez bu şafaklarda yüzen al sancak;',
    'Sönmeden yurdumun üstünde tüten en son ocak.',
    'O benim milletimin yıldızıdır, parlayacak;',
    'O benimdir, o benim milletimindir ancak.'
  ];
  const stanza2 = [
    'Çatma, kurban olayım, çehreni ey nazlı hilâl!',
    'Kahraman ırkıma bir gül! Ne bu şiddet, bu celâl?',
    'Sana olmaz dökülen kanlarımız sonra helâl...',
    "Hakkıdır, Hakk'a tapan milletimin istiklâl!"
  ];

  ctx.fillStyle = '#1b1d22';
  ctx.font = '600 26.5px Georgia, serif';
  ctx.textAlign = 'center';

  stanza1.forEach((ln, idx) => {
    ctx.fillText(ln, W * 0.5, 294 + idx * 58);
  });

  // Subtle gold ornament between stanzas
  ctx.fillStyle = '#b9903c';
  ctx.beginPath();
  ctx.arc(W * 0.5, 536, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(185, 144, 60, 0.55)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(W * 0.5 - 90, 536); ctx.lineTo(W * 0.5 - 16, 536);
  ctx.moveTo(W * 0.5 + 16, 536); ctx.lineTo(W * 0.5 + 90, 536);
  ctx.stroke();

  ctx.fillStyle = '#1b1d22';
  stanza2.forEach((ln, idx) => {
    ctx.fillText(ln, W * 0.5, 608 + idx * 58);
  });

  // Bottom-right italic signature
  ctx.fillStyle = '#7c2d12';
  ctx.font = 'italic 700 28px Georgia, serif';
  ctx.textAlign = 'right';
  ctx.fillText('Mehmet Âkif Ersoy', W - 88, 886);

  return configureTexture(THREE, new THREE.CanvasTexture(c), {
    repeatX: 1, repeatY: 1, srgb: true, anisotropy: maxAniso
  });
}

/**
 * Official MEB Atatürk'ün Gençliğe Hitabesi Classroom Poster Texture (768x980 Vertical Frame)
 * Symmetrical partner to İstiklal Marşı in authentic Turkish Fen Lisesi classrooms.
 */
function createGencligeHitabeTexture(THREE, maxAniso) {
  const W = 768;
  const H = 980;
  const [c, ctx] = makeCanvas(W, H);

  drawMebCeremonialFrame(ctx, W, H, 1927);

  // Header
  ctx.fillStyle = '#9b111e';
  ctx.font = '700 32px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText("ATATÜRK'ÜN GENÇLİĞE HİTABESİ", W * 0.5, 168);

  // Decorative gold divider rule
  ctx.strokeStyle = '#b9903c';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(132, 192);
  ctx.lineTo(W - 132, 192);
  ctx.stroke();

  // Opening call
  ctx.fillStyle = '#9b111e';
  ctx.font = '700 26px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('Ey Türk gençliği!', W * 0.5, 246);

  // Crisp legible body lines
  const lines = [
    'Birinci vazifen; Türk istiklâlini, Türk Cumhuriyetini,',
    'ilelebet muhafaza ve müdafaa etmektir.',
    '',
    'Mevcudiyetinin ve istikbalinin yegâne temeli budur.',
    'Bu temel, senin en kıymetli hazinendir.',
    'İstikbalde dahi seni bu hazineden mahrum etmek',
    'isteyecek dâhilî ve hâricî bedhahların olacaktır.',
    '',
    'Ey Türk istikbalinin evlâdı! İşte, bu ahval ve şerait',
    'içinde dahi vazifen, Türk istiklâl ve cumhuriyetini',
    'kurtarmaktır.'
  ];

  ctx.fillStyle = '#1b1d22';
  ctx.font = '600 22.5px Georgia, serif';
  ctx.textAlign = 'center';
  lines.forEach((ln, idx) => {
    if (ln) ctx.fillText(ln, W * 0.5, 296 + idx * 42);
  });

  // Iconic closing statement highlighted
  ctx.fillStyle = '#7f1d1d';
  ctx.font = '700 24.5px Georgia, serif';
  ctx.fillText('Muhtaç olduğun kudret, damarlarındaki', W * 0.5, 782);
  ctx.fillText('asil kanda mevcuttur!', W * 0.5, 818);

  // Signature
  ctx.fillStyle = '#7c2d12';
  ctx.font = 'italic 700 25px Georgia, serif';
  ctx.textAlign = 'right';
  ctx.fillText('Mustafa Kemal ATATÜRK', W - 88, 888);

  return configureTexture(THREE, new THREE.CanvasTexture(c), {
    repeatX: 1, repeatY: 1, srgb: true, anisotropy: maxAniso
  });
}

/**
 * Minimalist Modern Architectural Wall Clock Texture (10:10)
 */
function createClockTexture(THREE, maxAniso) {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#d8dfe7';
  ctx.beginPath(); ctx.arc(128, 128, 122, 0, Math.PI * 2); ctx.fill();

  for (let m = 0; m < 60; m++) {
    const a = (m / 60) * Math.PI * 2;
    const isHour = m % 5 === 0;
    ctx.strokeStyle = isHour ? '#1e293b' : '#cbd5e1';
    ctx.lineWidth = isHour ? 4.2 : 1.5;
    const r0 = isHour ? 92 : 104;
    ctx.beginPath();
    ctx.moveTo(128 + Math.sin(a) * r0, 128 - Math.cos(a) * r0);
    ctx.lineTo(128 + Math.sin(a) * 112, 128 - Math.cos(a) * 112);
    ctx.stroke();
  }

  ctx.strokeStyle = '#0f172a';
  ctx.lineCap = 'round';
  ctx.lineWidth = 6.5;
  ctx.beginPath(); ctx.moveTo(128, 128); ctx.lineTo(78, 96); ctx.stroke();
  ctx.lineWidth = 4.2;
  ctx.beginPath(); ctx.moveTo(128, 128); ctx.lineTo(182, 92); ctx.stroke();

  ctx.strokeStyle = '#dc2626';
  ctx.lineWidth = 2.2;
  ctx.beginPath(); ctx.moveTo(128, 146); ctx.lineTo(128, 42); ctx.stroke();
  ctx.fillStyle = '#dc2626';
  ctx.beginPath(); ctx.arc(128, 128, 6, 0, Math.PI * 2); ctx.fill();

  return configureTexture(THREE, new THREE.CanvasTexture(c), {
    repeatX: 1, repeatY: 1, srgb: true, anisotropy: maxAniso
  });
}

/**
 * Modern Glass-Mounted Educational Physics Posters:
 * Fizik Sabitleri & SI Birimleri / Elektromanyetik Spektrum
 */
function createPhysicsPosterTexture(THREE, kind, maxAniso) {
  const [c, ctx] = makeCanvas(512, 720);
  ctx.fillStyle = '#d7dfe8';
  ctx.fillRect(0, 0, 512, 720);

  ctx.fillStyle = kind === 'constants' ? '#1e293b' : '#0f172a';
  ctx.fillRect(0, 0, 512, 98);
  ctx.fillStyle = '#f8fafc';
  ctx.font = '700 26px Outfit, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(
    kind === 'constants' ? 'FİZİK SABİTLERİ & SI' : 'ELEKTROMANYETİK SPEKTRUM',
    256,
    46
  );
  ctx.fillStyle = '#38bdf8';
  ctx.font = '600 15px "JetBrains Mono", monospace';
  ctx.fillText(
    kind === 'constants' ? 'Temel Büyüklükler ve Evrensel Sabitler' : 'Dalga Boyu (λ) • Frekans (f) • Enerji (E=hf)',
    256,
    76
  );

  if (kind === 'constants') {
    const rows = [
      ['Işık Hızı (c)', '3.00 × 10⁸ m/s', '#0f766e'],
      ['Yerçekimi (g)', '9.81 m/s²', '#0369a1'],
      ['Planck Sabiti (h)', '6.63 × 10⁻³⁴ J·s', '#7c2d12'],
      ['Kütle Çekim (G)', '6.67 × 10⁻¹¹ N·m²/kg²', '#4338ca'],
      ['Temel Yük (e)', '1.60 × 10⁻¹⁹ C', '#b91c1c'],
      ['Boltzmann (k_B)', '1.38 × 10⁻²³ J/K', '#15803d'],
      ['Avogadro (N_A)', '6.02 × 10²³ mol⁻¹', '#0f766e']
    ];
    rows.forEach(([label, val, col], idx) => {
      const y = 128 + idx * 54;
      ctx.fillStyle = idx % 2 === 0 ? '#e3e9f0' : '#cfd8e2';
      drawRoundedRect(ctx, 26, y, 460, 44, 8);
      ctx.fill();
      ctx.fillStyle = col;
      ctx.fillRect(26, y, 7, 44);
      ctx.fillStyle = '#0f172a';
      ctx.textAlign = 'left';
      ctx.font = '700 18px Outfit, sans-serif';
      ctx.fillText(label, 48, y + 28);
      ctx.fillStyle = col;
      ctx.textAlign = 'right';
      ctx.font = '700 17px "JetBrains Mono", monospace';
      ctx.fillText(val, 470, y + 28);
    });

    ctx.fillStyle = '#1e293b';
    ctx.textAlign = 'center';
    ctx.font = '700 19px Outfit, sans-serif';
    ctx.fillText('7 TEMEL SI BİRİMİ', 256, 536);
    const si = [
      ['m', 'Uzunluk'], ['kg', 'Kütle'], ['s', 'Zaman'],
      ['A', 'Akım'], ['K', 'Sıcaklık'], ['mol', 'Madde'], ['cd', 'Işık']
    ];
    si.forEach(([u, n], idx) => {
      const col = idx % 4;
      const row = Math.floor(idx / 4);
      const bx = 30 + col * 116;
      const by = 556 + row * 72;
      ctx.fillStyle = '#1e293b';
      drawRoundedRect(ctx, bx, by, 104, 60, 8);
      ctx.fill();
      ctx.fillStyle = '#38bdf8';
      ctx.font = '700 22px "JetBrains Mono", monospace';
      ctx.fillText(u, bx + 52, by + 27);
      ctx.fillStyle = '#e2e8f0';
      ctx.font = '600 13px Outfit, sans-serif';
      ctx.fillText(n, bx + 52, by + 48);
    });
  } else {
    const bands = [
      ['RADYO DALGALARI', 'λ > 1 m', '#475569'],
      ['MİKRODALGA', '1 m – 1 mm', '#0369a1'],
      ['KIZILÖTESİ (IR)', '1 mm – 700 nm', '#b91c1c'],
      ['GÖRÜNÜR IŞIK', '700 – 400 nm', 'rainbow'],
      ['MORÖTESİ (UV)', '400 – 10 nm', '#6d28d9'],
      ['X-IŞINLARI', '10 – 0.01 nm', '#1d4ed8'],
      ['GAMA IŞINLARI', 'λ < 0.01 nm', '#0f172a']
    ];
    bands.forEach(([name, wl, fill], idx) => {
      const y = 128 + idx * 78;
      if (fill === 'rainbow') {
        const rg = ctx.createLinearGradient(28, 0, 484, 0);
        rg.addColorStop(0, '#dc2626');
        rg.addColorStop(0.2, '#f97316');
        rg.addColorStop(0.4, '#eab308');
        rg.addColorStop(0.6, '#22c55e');
        rg.addColorStop(0.8, '#3b82f6');
        rg.addColorStop(1, '#7c3aed');
        ctx.fillStyle = rg;
      } else {
        ctx.fillStyle = fill;
      }
      drawRoundedRect(ctx, 28, y, 456, 62, 10);
      ctx.fill();

      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'left';
      ctx.font = '700 20px Outfit, sans-serif';
      ctx.fillText(name, 46, y + 38);
      ctx.textAlign = 'right';
      ctx.font = '700 17px "JetBrains Mono", monospace';
      ctx.fillText(wl, 466, y + 38);
    });
  }

  return configureTexture(THREE, new THREE.CanvasTexture(c), {
    repeatX: 1, repeatY: 1, srgb: true, anisotropy: maxAniso
  });
}

/**
 * Crisp Corner Glass Sheen Overlay Texture for Glass-Mounted Posters
 */
function createPosterGlassSheenTexture(THREE) {
  const [c, ctx] = makeCanvas(256, 360);
  ctx.clearRect(0, 0, 256, 360);

  const g = ctx.createLinearGradient(0, 0, 256, 360);
  g.addColorStop(0.0, 'rgba(255, 255, 255, 0.28)');
  g.addColorStop(0.18, 'rgba(255, 255, 255, 0.10)');
  g.addColorStop(0.32, 'rgba(255, 255, 255, 0.0)');
  g.addColorStop(0.60, 'rgba(255, 255, 255, 0.12)');
  g.addColorStop(0.74, 'rgba(255, 255, 255, 0.0)');
  g.addColorStop(1.0, 'rgba(255, 255, 255, 0.05)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 360);

  ctx.fillStyle = 'rgba(255, 255, 255, 0.18)';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(130, 0);
  ctx.lineTo(0, 180);
  ctx.closePath();
  ctx.fill();

  return configureTexture(THREE, new THREE.CanvasTexture(c), {
    repeatX: 1, repeatY: 1, srgb: true, anisotropy: 4
  });
}

/**
 * Benchtop Dual 0-24V DC Power Supply Front Panel Texture
 */
function createPowerSupplyFaceTexture(THREE, maxAniso) {
  const [c, ctx] = makeCanvas(512, 256);
  ctx.fillStyle = '#1e2530';
  ctx.fillRect(0, 0, 512, 256);
  ctx.strokeStyle = '#475569';
  ctx.lineWidth = 4;
  ctx.strokeRect(6, 6, 500, 244);

  ctx.fillStyle = '#cbd5e1';
  ctx.font = '700 17px Outfit, sans-serif';
  ctx.fillText('DC GÜÇ KAYNAĞI  0–24V / 5A', 24, 34);

  ctx.fillStyle = '#090e14';
  drawRoundedRect(ctx, 24, 52, 206, 86, 8);
  ctx.fill();
  drawRoundedRect(ctx, 280, 52, 206, 86, 8);
  ctx.fill();

  ctx.fillStyle = '#22d3ee';
  ctx.font = '700 44px "JetBrains Mono", monospace';
  ctx.fillText('12.0 V', 42, 110);
  ctx.fillStyle = '#4ade80';
  ctx.fillText('1.45 A', 298, 110);

  [120, 320].forEach((kx) => {
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(kx, 188, 28, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#334155';
    ctx.beginPath(); ctx.arc(kx, 188, 22, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#f8fafc';
    ctx.beginPath(); ctx.moveTo(kx, 188); ctx.lineTo(kx + 12, 174); ctx.stroke();
  });

  ctx.fillStyle = '#dc2626';
  ctx.beginPath(); ctx.arc(410, 196, 13, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#0f172a';
  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(458, 196, 13, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

  return configureTexture(THREE, new THREE.CanvasTexture(c), {
    repeatX: 1, repeatY: 1, srgb: true, anisotropy: maxAniso
  });
}

/**
 * Soft Warm Sunlit Window Daylight Floor Patch Mask Texture (512x256)
 * Casts natural Nordic 3-pane curtain-wall sunlight patches with warm solar falloff
 * and soft feathered mullion/transom shadow lines across the honed terrazzo floor.
 */
function createSunPatchTexture(THREE) {
  const W = 512;
  const H = 256;
  const [c, ctx] = makeCanvas(W, H);
  ctx.clearRect(0, 0, W, H);

  // Soft feathered rectangular window daylight glow (stronger near window left, softer toward room center)
  for (let i = 0; i < 14; i++) {
    const t = i / 13;
    const insetX = 18 + t * 44;
    const insetY = 14 + t * 28;
    const alpha = 0.072 * (0.35 + 0.65 * t);
    const g = ctx.createLinearGradient(insetX, 0, W - insetX, 0);
    g.addColorStop(0.0, `rgba(255, 245, 216, ${(alpha * 1.15).toFixed(4)})`);
    g.addColorStop(0.55, `rgba(255, 242, 212, ${(alpha * 0.92).toFixed(4)})`);
    g.addColorStop(1.0, `rgba(255, 238, 206, ${(alpha * 0.42).toFixed(4)})`);
    ctx.fillStyle = g;
    drawRoundedRect(ctx, insetX, insetY, W - insetX * 2, H - insetY * 2, 26);
    ctx.fill();
  }

  // Soft architectural mullion & upper transom shadow attenuation matching the 3-pane windows
  ctx.globalCompositeOperation = 'destination-out';
  [84, 172].forEach((my) => {
    const mg = ctx.createLinearGradient(0, my - 9, 0, my + 9);
    mg.addColorStop(0, 'rgba(0,0,0,0)');
    mg.addColorStop(0.5, 'rgba(0,0,0,0.44)');
    mg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = mg;
    ctx.fillRect(0, my - 9, W, 18);
  });
  const transomG = ctx.createLinearGradient(310, 0, 336, 0);
  transomG.addColorStop(0, 'rgba(0,0,0,0)');
  transomG.addColorStop(0.5, 'rgba(0,0,0,0.34)');
  transomG.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = transomG;
  ctx.fillRect(310, 0, 26, H);
  ctx.globalCompositeOperation = 'source-over';

  return configureTexture(THREE, new THREE.CanvasTexture(c), {
    repeatX: 1, repeatY: 1, srgb: true, anisotropy: 4
  });
}

/**
 * Industrial Brushed-Dark Calibration Plate Texture for FİZ Robot Chest (256x144)
 */
function createFizChestPlateTexture(THREE, maxAniso) {
  const W = 256;
  const H = 144;
  const [c, ctx] = makeCanvas(W, H);

  // Dark anodized brushed aluminum plate
  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, '#22262b');
  bg.addColorStop(0.5, '#191d22');
  bg.addColorStop(1, '#14171b');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Fine horizontal brushed-metal micro-lines
  ctx.fillStyle = 'rgba(255, 255, 255, 0.025)';
  for (let y = 0; y < H; y += 2) {
    ctx.fillRect(0, y, W, 1);
  }

  // Machined hairline bevel border
  ctx.strokeStyle = 'rgba(196, 168, 114, 0.55)';
  ctx.lineWidth = 3;
  drawRoundedRect(ctx, 8, 8, W - 16, H - 16, 10);
  ctx.stroke();

  // 4 machined brass corner micro-screws
  [[20, 20], [W - 20, 20], [20, H - 20], [W - 20, H - 20]].forEach(([sx, sy]) => {
    ctx.fillStyle = '#c5a055';
    ctx.beginPath(); ctx.arc(sx, sy, 4.5, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#3b2e14';
    ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(sx - 3, sy - 1); ctx.lineTo(sx + 3, sy + 1); ctx.stroke();
  });

  // Engraved laboratory model & calibration readout
  ctx.fillStyle = '#d6cfc2';
  ctx.font = '700 22px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillText('FİZ · MK-IV', W * 0.5, 48);

  ctx.fillStyle = '#9aa3ad';
  ctx.font = '600 13px "JetBrains Mono", monospace';
  ctx.fillText('CAL  9.81 m/s²  •  SI', W * 0.5, 74);

  // Precision calibration scale ticks
  const barX = 46;
  const barY = 92;
  const barW = W - 92;
  ctx.strokeStyle = 'rgba(214, 207, 194, 0.32)';
  ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(barX, barY + 12); ctx.lineTo(barX + barW, barY + 12); ctx.stroke();
  for (let i = 0; i <= 12; i++) {
    const tx = barX + (i / 12) * barW;
    const tall = i % 3 === 0;
    ctx.strokeStyle = tall ? '#c5a055' : 'rgba(214, 207, 194, 0.35)';
    ctx.beginPath();
    ctx.moveTo(tx, barY + (tall ? 2 : 6));
    ctx.lineTo(tx, barY + 12);
    ctx.stroke();
  }
  // Tiny teal calibration indicator tick
  ctx.fillStyle = '#2dd4bf';
  ctx.fillRect(W * 0.5 - 2, barY, 4, 14);

  return configureTexture(THREE, new THREE.CanvasTexture(c), {
    repeatX: 1, repeatY: 1, srgb: true, anisotropy: maxAniso
  });
}

/**
 * ISO-Green Emergency Eyewash & Lab Safety Wall Plaque Texture (384x512)
 */
function createSafetyPlaqueTexture(THREE, maxAniso) {
  const [c, ctx] = makeCanvas(384, 512);
  ctx.fillStyle = '#146c38';
  ctx.fillRect(0, 0, 384, 512);

  // Crisp white inner safety frame
  ctx.strokeStyle = '#e5ece8';
  ctx.lineWidth = 8;
  drawRoundedRect(ctx, 16, 16, 352, 480, 14);
  ctx.stroke();

  // Top ISO First-Aid Cross badge
  ctx.fillStyle = '#e5ece8';
  ctx.fillRect(172, 44, 40, 108);
  ctx.fillRect(138, 78, 108, 40);

  // Eyewash eye + upward water spray pictogram
  ctx.strokeStyle = '#e5ece8';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(94, 224);
  ctx.quadraticCurveTo(192, 164, 290, 224);
  ctx.quadraticCurveTo(192, 284, 94, 224);
  ctx.stroke();
  ctx.fillStyle = '#e5ece8';
  ctx.beginPath();
  ctx.arc(192, 224, 24, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#146c38';
  ctx.beginPath();
  ctx.arc(192, 224, 10, 0, Math.PI * 2);
  ctx.fill();

  // Spray droplets underneath eye
  ctx.fillStyle = '#e5ece8';
  [[-42, 288], [-18, 298], [18, 298], [42, 288], [-28, 320], [0, 314], [28, 320]].forEach(([dx, py]) => {
    ctx.beginPath();
    ctx.arc(192 + dx, py, 6, 0, Math.PI * 2);
    ctx.fill();
  });

  // Clean Turkish Lab Safety Typography
  ctx.fillStyle = '#e5ece8';
  ctx.textAlign = 'center';
  ctx.font = '800 30px Outfit, sans-serif';
  ctx.fillText('ACİL GÖZ DUŞU', 192, 396);
  ctx.font = '700 20px Outfit, sans-serif';
  ctx.fillStyle = '#bbf7d0';
  ctx.fillText('LABORATUVAR GÜVENLİK', 192, 434);
  ctx.font = '600 15px "JetBrains Mono", monospace';
  ctx.fillStyle = '#dcfce7';
  ctx.fillText('ISO 7010 • E011', 192, 466);

  return configureTexture(THREE, new THREE.CanvasTexture(c), {
    repeatX: 1, repeatY: 1, srgb: true, anisotropy: maxAniso
  });
}

/**
 * Recessed Illuminated Holographic Control Strip Texture for Teacher Command Console Fascia (1024x160)
 */
function createConsoleFasciaTexture(THREE, maxAniso) {
  const W = 1024;
  const H = 160;
  const [c, ctx] = makeCanvas(W, H);

  ctx.fillStyle = '#09111d';
  ctx.fillRect(0, 0, W, H);

  // Subtle horizontal scanlines & precision micro-grid
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.14)';
  ctx.lineWidth = 1;
  for (let x = 0; x <= W; x += 32) {
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke();
  }
  for (let y = 0; y <= H; y += 32) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
  }

  // Outer glowing cyan/teal border rail
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.72)';
  ctx.lineWidth = 3;
  drawRoundedRect(ctx, 8, 8, W - 16, H - 16, 10);
  ctx.stroke();

  // Left Quantum Core Telemetry Bars
  ctx.fillStyle = '#38bdf8';
  ctx.font = '700 18px "JetBrains Mono", monospace';
  ctx.textAlign = 'left';
  ctx.fillText('KUANTUM TELEMETRİ • LAB-01', 34, 46);

  const barHeights = [26, 42, 34, 52, 46, 30, 56, 40, 28, 48, 36, 44];
  barHeights.forEach((bh, idx) => {
    const bx = 34 + idx * 18;
    ctx.fillStyle = idx % 3 === 0 ? '#2dd4bf' : '#38bdf8';
    ctx.fillRect(bx, 128 - bh, 11, bh);
  });

  // Center Live Phase-Wave Telemetry Strip
  ctx.strokeStyle = 'rgba(45, 212, 191, 0.45)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(310, 80); ctx.lineTo(714, 80);
  ctx.stroke();

  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 3;
  ctx.beginPath();
  for (let x = 0; x <= 404; x += 4) {
    const px = 310 + x;
    const py = 80 + Math.sin(x * 0.055) * 32 * Math.cos(x * 0.012);
    if (x === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.stroke();

  ctx.strokeStyle = '#2dd4bf';
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let x = 0; x <= 404; x += 4) {
    const px = 310 + x;
    const py = 80 + Math.cos(x * 0.042 + 0.8) * 20;
    if (x === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.stroke();

  // Right Status Nodes & System Readout
  ctx.fillStyle = '#2dd4bf';
  ctx.font = '700 17px "JetBrains Mono", monospace';
  ctx.textAlign = 'right';
  ctx.fillText('HOLO-ALAN: AKTİF   |   9.81 m/s²', W - 34, 46);

  const nodeCols = ['#38bdf8', '#2dd4bf', '#38bdf8', '#2dd4bf', '#38bdf8'];
  nodeCols.forEach((col, idx) => {
    const nx = 758 + idx * 54;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
    drawRoundedRect(ctx, nx, 68, 40, 56, 8);
    ctx.fill();
    ctx.strokeStyle = col;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.arc(nx + 20, 96, 7, 0, Math.PI * 2);
    ctx.fill();
  });

  return configureTexture(THREE, new THREE.CanvasTexture(c), {
    repeatX: 1, repeatY: 1, srgb: true, anisotropy: maxAniso
  });
}

/**
 * Soft Rectangular Ambient Backlight Halo Texture for Panoramic Quantum Smartboard (256x256)
 */
function createSoftGlowHaloTexture(THREE) {
  const size = 256;
  const [c, ctx] = makeCanvas(size, size);
  ctx.clearRect(0, 0, size, size);

  for (let i = 0; i < 16; i++) {
    const t = i / 15;
    const inset = 6 + t * 38;
    const radius = 28 * (1 - t * 0.5);
    const alpha = 0.042 * (0.35 + 0.65 * t);
    ctx.fillStyle = `rgba(56, 189, 248, ${alpha.toFixed(4)})`;
    drawRoundedRect(ctx, inset, inset, size - inset * 2, size - inset * 2, radius);
    ctx.fill();
  }

  return configureTexture(THREE, new THREE.CanvasTexture(c), {
    repeatX: 1, repeatY: 1, srgb: true, anisotropy: 4
  });
}

/**
 * Helper: Build a sleek modern brushed-steel + matte charcoal lab stool
 * Tucked neatly beside the right-wall wet-lab counter.
 */
function buildModernLabStool(THREE, stoolGeos, { seatMat, steelMat, rubberMat }) {
  const stool = new THREE.Group();

  // Contoured matte-charcoal round seat cushion + aluminum under-pan
  const seat = new THREE.Mesh(stoolGeos.seatGeo, seatMat);
  seat.position.y = 0.64;
  seat.castShadow = true;
  seat.receiveShadow = true;
  const underPan = new THREE.Mesh(stoolGeos.underPanGeo, steelMat);
  underPan.position.y = 0.605;
  stool.add(seat, underPan);

  // 4 sleek splayed brushed-steel tapered legs with rubber floor glides
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI * 0.25;
    const leg = new THREE.Mesh(stoolGeos.legGeo, steelMat);
    leg.position.set(Math.cos(a) * 0.145, 0.305, Math.sin(a) * 0.145);
    leg.rotation.z = Math.cos(a) * 0.11;
    leg.rotation.x = -Math.sin(a) * 0.11;
    leg.castShadow = true;

    const cap = new THREE.Mesh(stoolGeos.capGeo, rubberMat);
    cap.position.set(Math.cos(a) * 0.18, 0.012, Math.sin(a) * 0.18);
    stool.add(leg, cap);
  }

  // Brushed-steel circular footrest ring
  const footRing = new THREE.Mesh(stoolGeos.footRingGeo, steelMat);
  footRing.rotation.x = Math.PI / 2;
  footRing.position.y = 0.22;
  stool.add(footRing);

  return stool;
}

/**
 * Helper: Build a Tall Warm-LED Illuminated Glass-Door Dark-Steel & Oak Apparatus Showcase Cabinet
 * Matte-black dark-steel frame, warm honey-oak interior back, 3000K warm-white interior LED strips,
 * tempered glass shelves, and realistic brass balances, glassware & physics instruments inside.
 */
function buildApparatusCabinet(THREE, sharedCabGeos, {
  oakMat, frameMat, lightBackMat, brassMat, copperMat, aluminumMat,
  glassMat, simpleGlassMat, blueLiqMat, amberLiqMat, steelMat, galvDialMat, warmLedMat
}) {
  const cab = new THREE.Group();
  const W = 1.84;
  const H = 2.46;
  const D = 0.56;
  const smallGlass = simpleGlassMat || glassMat;

  // Warm honey-oak interior back panel so brass & glass instruments glow richly under 3000K LEDs
  const backPanel = new THREE.Mesh(sharedCabGeos.backPanelGeo, lightBackMat || oakMat);
  backPanel.position.set(0, H * 0.5, -D * 0.5 + 0.02);
  backPanel.receiveShadow = true;
  cab.add(backPanel);

  // Sleek matte-black dark-steel exterior sides, plinth & top cornice
  [-W * 0.5 + 0.025, W * 0.5 - 0.025].forEach((sx) => {
    const side = new THREE.Mesh(sharedCabGeos.sideStileGeo, frameMat);
    side.position.set(sx, H * 0.5, 0);
    side.castShadow = true;
    side.receiveShadow = true;
    cab.add(side);
  });

  const plinth = new THREE.Mesh(sharedCabGeos.plinthGeo, frameMat);
  plinth.position.set(0, 0.07, 0);
  plinth.castShadow = true;
  const cornice = new THREE.Mesh(sharedCabGeos.corniceGeo, frameMat);
  cornice.position.set(0, H - 0.045, 0.005);
  cornice.castShadow = true;
  cab.add(plinth, cornice);

  // Top interior warm 3000K showcase LED strip
  const topLed = new THREE.Mesh(sharedCabGeos.ledStripGeo, warmLedMat);
  topLed.position.set(0, H - 0.105, 0.02);
  cab.add(topLed);

  // Dual Vertical Interior Warm 3000K LED Light Bars framing the glass showcase
  [-W * 0.5 + 0.068, W * 0.5 - 0.068].forEach((vx) => {
    const vWarmFront = new THREE.Mesh(sharedCabGeos.vertLedBarGeo, warmLedMat);
    vWarmFront.position.set(vx, H * 0.5, D * 0.5 - 0.075);
    const vWarmBack = new THREE.Mesh(sharedCabGeos.vertLedBarGeo, warmLedMat);
    vWarmBack.position.set(vx, H * 0.5, -D * 0.5 + 0.068);
    cab.add(vWarmFront, vWarmBack);
  });

  // 3 Crisp Tempered Glass Shelves with under-shelf warm 3000K LED glow strip
  [0.64, 1.22, 1.80].forEach((sy) => {
    const shelf = new THREE.Mesh(sharedCabGeos.shelfGeo, smallGlass);
    shelf.position.set(0, sy, -0.01);
    cab.add(shelf);

    const shelfTrim = new THREE.Mesh(sharedCabGeos.shelfTrimGeo, aluminumMat);
    shelfTrim.position.set(0, sy, -D * 0.5 + 0.045);
    cab.add(shelfTrim);

    const shelfLed = new THREE.Mesh(sharedCabGeos.ledStripGeo, warmLedMat);
    shelfLed.position.set(0, sy - 0.018, -D * 0.5 + 0.065);
    cab.add(shelfLed);
  });

  // Shelf 1 (y = 0.66): Brass Equal-Arm Beam Balance + Slotted Weight Block
  const balY = 0.66;
  const balBase = new THREE.Mesh(sharedCabGeos.balBaseGeo, oakMat);
  balBase.position.set(-0.40, balY + 0.015, 0.02);
  const balPost = new THREE.Mesh(sharedCabGeos.balPostGeo, brassMat);
  balPost.position.set(-0.40, balY + 0.17, 0.02);
  const balBeam = new THREE.Mesh(sharedCabGeos.balBeamGeo, brassMat);
  balBeam.position.set(-0.40, balY + 0.32, 0.02);
  cab.add(balBase, balPost, balBeam);
  [-0.55, -0.25].forEach((px) => {
    const pan = new THREE.Mesh(sharedCabGeos.balPanGeo, brassMat);
    pan.position.set(px, balY + 0.12, 0.02);
    const stem = new THREE.Mesh(sharedCabGeos.balStemGeo, brassMat);
    stem.position.set(px, balY + 0.22, 0.02);
    cab.add(pan, stem);
  });
  const weightBox = new THREE.Mesh(sharedCabGeos.weightBoxGeo, oakMat);
  weightBox.position.set(0.36, balY + 0.03, 0.02);
  cab.add(weightBox);
  [0.29, 0.36, 0.43].forEach((wx, idx) => {
    const w = new THREE.Mesh(sharedCabGeos.weightCylGeos[idx], brassMat);
    w.position.set(wx, balY + 0.085, 0.02);
    cab.add(w);
  });

  // Shelf 2 (y = 1.24): Copper Solenoid Coil, Precision Brass Gyroscope/Astrolabe,
  // Optical Crystal Prism & Analog Galvanometer
  const s2Y = 1.24;
  const coilBase = new THREE.Mesh(sharedCabGeos.coilBaseGeo, oakMat);
  coilBase.position.set(-0.54, s2Y + 0.015, 0.02);
  const coil = new THREE.Mesh(sharedCabGeos.coilGeo, copperMat);
  coil.rotation.z = Math.PI / 2;
  coil.position.set(-0.54, s2Y + 0.11, 0.02);
  cab.add(coilBase, coil);

  // Authentic Brass Precision Gyroscope / Armillary Ring Instrument (center of middle shelf)
  const gyroX = 0.04;
  const gyroZ = 0.02;
  const gyroBase = new THREE.Mesh(sharedCabGeos.coreCapGeo, brassMat);
  gyroBase.position.set(gyroX, s2Y + 0.022, gyroZ);
  const gyroStem = new THREE.Mesh(sharedCabGeos.balPostGeo, brassMat);
  gyroStem.scale.set(0.75, 0.55, 0.75);
  gyroStem.position.set(gyroX, s2Y + 0.11, gyroZ);
  const gyroRingOuter = new THREE.Mesh(sharedCabGeos.coreRingGeo, brassMat);
  gyroRingOuter.scale.setScalar(1.45);
  gyroRingOuter.position.set(gyroX, s2Y + 0.24, gyroZ);
  const gyroRingInner = new THREE.Mesh(sharedCabGeos.coreRingGeo, copperMat);
  gyroRingInner.scale.setScalar(1.12);
  gyroRingInner.rotation.set(0.65, 0.85, 0);
  gyroRingInner.position.set(gyroX, s2Y + 0.24, gyroZ);
  cab.add(gyroBase, gyroStem, gyroRingOuter, gyroRingInner);

  // Optical prism flanking left of gyroscope
  const prism = new THREE.Mesh(sharedCabGeos.prismGeos[0], smallGlass);
  prism.position.set(-0.22, s2Y + 0.09, 0.05);
  cab.add(prism);

  const galv = new THREE.Mesh(sharedCabGeos.galvBoxGeo, steelMat);
  galv.position.set(0.50, s2Y + 0.11, 0.02);
  const galvDial = new THREE.Mesh(sharedCabGeos.galvDialGeo, galvDialMat);
  galvDial.position.set(0.50, s2Y + 0.13, 0.092);
  cab.add(galv, galvDial);

  // Shelf 3 (y = 1.82): Glass Erlenmeyer Flasks, Graduated Cylinders & Cathode Tube
  const s3Y = 1.82;
  [-0.52, -0.30].forEach((fx, idx) => {
    const liq = idx === 0 ? blueLiqMat : amberLiqMat;
    const cone = new THREE.Mesh(sharedCabGeos.flaskConeGeo, smallGlass);
    cone.position.set(fx, s3Y + 0.12, 0.02);
    const fill = new THREE.Mesh(sharedCabGeos.flaskFillGeo, liq);
    fill.position.set(fx, s3Y + 0.055, 0.02);
    cab.add(cone, fill);
  });
  const gradCyl = new THREE.Mesh(sharedCabGeos.gradCylGeo, smallGlass);
  gradCyl.position.set(-0.04, s3Y + 0.17, 0.03);
  const gradBase = new THREE.Mesh(sharedCabGeos.gradBaseGeo, aluminumMat);
  gradBase.position.set(-0.04, s3Y + 0.008, 0.03);
  cab.add(gradCyl, gradBase);

  const tube = new THREE.Mesh(sharedCabGeos.cathodeTubeGeo, smallGlass);
  tube.rotation.z = Math.PI / 2;
  tube.position.set(0.42, s3Y + 0.14, 0.02);
  cab.add(tube);
  [0.24, 0.60].forEach((cx) => {
    const cradle = new THREE.Mesh(sharedCabGeos.cradleGeo, oakMat);
    cradle.position.set(cx, s3Y + 0.055, 0.02);
    cab.add(cradle);
  });

  // Slim Matte-Black Dark-Steel Glass Double Doors
  const doorH = H - 0.24;
  const doorW = (W - 0.10) * 0.5;
  [-1, 1].forEach((side) => {
    const dx = side * (doorW * 0.5 + 0.004);
    const doorY = 0.14 + doorH * 0.5;
    const doorZ = D * 0.5 - 0.014;

    const glassPane = new THREE.Mesh(sharedCabGeos.doorGlassGeo, smallGlass);
    glassPane.position.set(dx, doorY, doorZ);
    cab.add(glassPane);

    [doorY - doorH * 0.5 + 0.018, doorY + doorH * 0.5 - 0.018].forEach((ry) => {
      const rail = new THREE.Mesh(sharedCabGeos.doorRailGeo, frameMat);
      rail.position.set(dx, ry, doorZ);
      cab.add(rail);
    });
    [dx - doorW * 0.5 + 0.018, dx + doorW * 0.5 - 0.018].forEach((sx) => {
      const stile = new THREE.Mesh(sharedCabGeos.doorStileGeo, frameMat);
      stile.position.set(sx, doorY, doorZ);
      cab.add(stile);
    });
    const handle = new THREE.Mesh(sharedCabGeos.doorHandleGeo, frameMat);
    handle.position.set(dx - side * (doorW * 0.5 - 0.055), 1.20, doorZ + 0.025);
    cab.add(handle);
  });

  return cab;
}

/**
 * Helper: Build Floor-to-Ceiling Black-Mullion Nordic Curtain-Wall Windows (z = -5.2, -0.8, +3.6; y = 0.08..4.18),
 * Separated by Clean Warm-Greige Concrete Structural Columns (#a49e96), Calm Nordic Campus Courtyard
 * (Panoramic Backdrop @ x = -15.0 + Layered 3D Courtyard Pine Trees & Concrete Planters @ x = -12.8),
 * Diagonal Sunlit Floor Patches, Subtle Sunlight Shafts (opacity 0.032), & 90 Sunlit Dust Motes.
 */
function buildLeftWallAndWindows(THREE, grp, {
  plasterPierMat,
  columnConcreteMat,
  anthraciteMat,
  mullionMat,
  windowGlassMat,
  campusBackdropMat,
  sunPatchMat,
  godRayMat,
  bloomHaloTex
}) {
  const wallX = -10.2;
  const wallCenterZ = -0.1;
  const wallLen = 17.2; // z ∈ [-8.70, +8.50] — flush with front wall (-8.6) & rear wall (+8.4)
  const wallH = 4.45;
  const winZs = [-5.2, -0.8, 3.6];
  const winW = 3.52; // each floor-to-ceiling cutout spans [wz - 1.76, wz + 1.76]
  const winBotY = 0.08;
  const winTopY = 4.18;
  const winH = winTopY - winBotY; // 4.10m floor-to-ceiling glazing
  const winCenterY = (winBotY + winTopY) * 0.5; // 2.13m

  // 1) Minimalist Floor-to-Ceiling Window Wall Architecture
  const floorTrack = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.08, wallLen), mullionMat);
  floorTrack.position.set(wallX, 0.04, wallCenterZ);
  floorTrack.receiveShadow = true;

  const shadowGap = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.04, wallLen), anthraciteMat);
  shadowGap.position.set(wallX, wallH - 0.02, wallCenterZ);
  grp.add(floorTrack, shadowGap);

  // 4 Clean Full-Height Warm-Greige Concrete Structural Columns (#a49e96) around the 3 window openings
  const pierRanges = [
    [-8.70, -6.96],
    [-3.44, -2.56],
    [0.96, 1.84],
    [5.36, 8.50]
  ];
  pierRanges.forEach(([z0, z1]) => {
    const pLen = z1 - z0;
    const pz = (z0 + z1) * 0.5;
    const colMesh = new THREE.Mesh(new THREE.BoxGeometry(0.34, wallH - 0.08, pLen), columnConcreteMat || plasterPierMat);
    colMesh.position.set(wallX + 0.05, 0.08 + (wallH - 0.08) * 0.5, pz);
    colMesh.castShadow = true;
    colMesh.receiveShadow = true;
    grp.add(colMesh);
  });

  // Slim concrete header above windows (y = 4.18..4.42)
  const headerH = wallH - winTopY - 0.03;
  const headerGeo = new THREE.BoxGeometry(0.24, headerH, winW);

  // Floor-to-Ceiling Slim Matte-Black Architectural Curtain-Wall Framing (#1c2026)
  const frameHeadBotGeo = new THREE.BoxGeometry(0.20, 0.048, winW + 0.04);
  const frameJambGeo = new THREE.BoxGeometry(0.20, winH + 0.04, 0.048);
  const paneGeo = new THREE.PlaneGeometry(winW - 0.06, winH - 0.06);
  const slimMullionGeo = new THREE.BoxGeometry(0.095, winH - 0.04, 0.042);
  const slimTransomGeo = new THREE.BoxGeometry(0.095, 0.042, winW - 0.04);

  const sunPatchGeo = new THREE.PlaneGeometry(7.2, 3.45);
  const sunBounceGeo = new THREE.PlaneGeometry(5.6, 4.1);
  const sunBounceMat = new THREE.MeshBasicMaterial({
    map: sunPatchMat.map,
    color: 0xfff3dc,
    transparent: true,
    opacity: 0.085,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  });
  const godRayPrimaryGeo = new THREE.PlaneGeometry(3.45, 4.75);
  const godRayCrossGeo = new THREE.PlaneGeometry(2.90, 4.75);

  winZs.forEach((wz) => {
    const header = new THREE.Mesh(headerGeo, columnConcreteMat || plasterPierMat);
    header.position.set(wallX, winTopY + headerH * 0.5, wz);
    header.receiveShadow = true;
    grp.add(header);

    // Floor-to-ceiling black-mullion window assembly in the real opening
    const win = new THREE.Group();
    win.position.set(-10.08, winCenterY, wz);

    // Slim matte-black outer perimeter frame
    const topRail = new THREE.Mesh(frameHeadBotGeo, mullionMat);
    topRail.position.set(-0.06, winH * 0.5 - 0.02, 0);
    const botRail = new THREE.Mesh(frameHeadBotGeo, mullionMat);
    botRail.position.set(-0.06, -winH * 0.5 + 0.02, 0);
    const jambL = new THREE.Mesh(frameJambGeo, mullionMat);
    jambL.position.set(-0.06, 0, -winW * 0.5 + 0.02);
    const jambR = new THREE.Mesh(frameJambGeo, mullionMat);
    jambR.position.set(-0.06, 0, winW * 0.5 - 0.02);
    win.add(topRail, botRail, jambL, jambR);

    // Real semi-transparent reflective architectural glass pane
    const pane = new THREE.Mesh(paneGeo, windowGlassMat);
    pane.rotation.y = Math.PI / 2;
    pane.position.set(0.02, 0, 0);
    win.add(pane);

    // 3-pane slim vertical matte-black mullions + sleek horizontal architectural transom bar
    [-0.58, 0.58].forEach((mz) => {
      const mullion = new THREE.Mesh(slimMullionGeo, mullionMat);
      mullion.position.set(0.015, 0, mz);
      win.add(mullion);
    });
    const upperTransom = new THREE.Mesh(slimTransomGeo, mullionMat);
    upperTransom.position.set(0.015, 0.72, 0);
    win.add(upperTransom);

    grp.add(win);

    // Primary diagonal sunlit window daylight patch cast across the warm Nordic terrazzo floor
    const sunPatch = new THREE.Mesh(sunPatchGeo, sunPatchMat);
    sunPatch.rotation.x = -Math.PI / 2;
    sunPatch.rotation.z = 0.09;
    sunPatch.position.set(-5.65, 0.006, wz + 0.48);
    grp.add(sunPatch);

    // Secondary softer bounced skylight penumbra cascading further toward central lab islands
    const sunBounce = new THREE.Mesh(sunBounceGeo, sunBounceMat);
    sunBounce.rotation.x = -Math.PI / 2;
    sunBounce.rotation.z = 0.09;
    sunBounce.position.set(-2.35, 0.0055, wz + 0.78);
    grp.add(sunBounce);

    // Subtle Diagonal Volumetric Sunlight Shafts from tall windows down toward floor
    const rayGroup = new THREE.Group();
    rayGroup.position.set(-8.05, 1.88, wz + 0.24);
    rayGroup.rotation.y = Math.PI / 2 - 0.10;
    rayGroup.rotation.x = 0.86;

    const raySheetA = new THREE.Mesh(godRayPrimaryGeo, godRayMat);
    const raySheetB = new THREE.Mesh(godRayCrossGeo, godRayMat);
    raySheetB.rotation.y = 0.40;
    rayGroup.add(raySheetA, raySheetB);
    grp.add(rayGroup);
  });

  // 2) Wide Curved 3D Exterior Panoramic Nordic Campus Courtyard & Sky Backdrop (x = -15.0)
  const backdropGeo = new THREE.PlaneGeometry(24, 9.6, 24, 1);
  const bdPos = backdropGeo.attributes.position;
  for (let i = 0; i < bdPos.count; i++) {
    const px = bdPos.getX(i);
    const u = px / 12.0;
    bdPos.setZ(i, u * u * 2.2);
  }
  backdropGeo.computeVertexNormals();
  const campusBackdrop = new THREE.Mesh(backdropGeo, campusBackdropMat);
  campusBackdrop.rotation.y = Math.PI / 2;
  campusBackdrop.position.set(-15.0, 2.7, -0.1);
  grp.add(campusBackdrop);

  // Calm Nordic Courtyard Ground Plane: light limestone walkway & manicured green lawn
  const extGroundMat = new THREE.MeshBasicMaterial({ color: 0x7e9678, fog: false });
  const extTerraceMat = new THREE.MeshBasicMaterial({ color: 0xd6d2ca, fog: false });
  const extLawn = new THREE.Mesh(new THREE.PlaneGeometry(5.8, 24), extGroundMat);
  extLawn.rotation.x = -Math.PI / 2;
  extLawn.position.set(-12.8, -0.05, -0.1);
  const extWalkway = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 22), extTerraceMat);
  extWalkway.rotation.x = -Math.PI / 2;
  extWalkway.position.set(-11.15, -0.03, -0.1);
  grp.add(extLawn, extWalkway);

  // 3) Intermediate 3D Parallax Courtyard Layer (x = -12.6..-13.5):
  //    Low Light-Concrete Nordic Planter Wall & Crisp Layered 3D Pine-Green Courtyard Trees
  const extConcreteMat = new THREE.MeshStandardMaterial({
    color: 0xd2cdc5,
    emissive: 0x4b4843,
    emissiveIntensity: 0.34,
    roughness: 0.84
  });
  const extTrunkMat = new THREE.MeshStandardMaterial({
    color: 0x5c4a3b,
    emissive: 0x261e18,
    emissiveIntensity: 0.26,
    roughness: 0.90
  });
  const pineMats = [
    new THREE.MeshStandardMaterial({ color: 0x3b5943, emissive: 0x1d2e22, emissiveIntensity: 0.34, roughness: 0.80 }),
    new THREE.MeshStandardMaterial({ color: 0x4b6d53, emissive: 0x253829, emissiveIntensity: 0.36, roughness: 0.78 }),
    new THREE.MeshStandardMaterial({ color: 0x304a37, emissive: 0x17261b, emissiveIntensity: 0.32, roughness: 0.82 })
  ];

  // Low minimalist architectural concrete courtyard bench/planter curb
  const planterCurb = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.42, 14.8), extConcreteMat);
  planterCurb.position.set(-12.55, 0.20, -0.4);
  grp.add(planterCurb);

  // Layered 3D Scandinavian Pine / Spruce Courtyard Trees framed cleanly through the tall windows
  const trunkGeo = new THREE.CylinderGeometry(0.08, 0.13, 1.35, 10);
  const pineTierGeos = [
    new THREE.ConeGeometry(1.12, 1.35, 10),
    new THREE.ConeGeometry(0.92, 1.25, 10),
    new THREE.ConeGeometry(0.72, 1.15, 10),
    new THREE.ConeGeometry(0.50, 1.00, 10),
    new THREE.ConeGeometry(0.28, 0.78, 10)
  ];
  const pineCoords = [
    { x: -13.15, z: -6.2, scale: 1.04 },
    { x: -13.45, z: -3.6, scale: 0.92 },
    { x: -13.10, z: -1.0, scale: 1.10 },
    { x: -13.55, z: 1.6, scale: 0.88 },
    { x: -13.05, z: 4.2, scale: 1.06 }
  ];
  pineCoords.forEach(({ x, z, scale }, idx) => {
    const pine = new THREE.Group();
    pine.position.set(x, -0.04, z);
    pine.scale.setScalar(scale);

    const trunk = new THREE.Mesh(trunkGeo, extTrunkMat);
    trunk.position.y = 0.65;
    pine.add(trunk);

    const tierYs = [1.45, 2.15, 2.82, 3.42, 3.92];
    pineTierGeos.forEach((geo, tIdx) => {
      const cone = new THREE.Mesh(geo, pineMats[(idx + tIdx) % pineMats.length]);
      cone.position.y = tierYs[tIdx];
      cone.rotation.y = (idx * 0.7) + tIdx * 0.45;
      pine.add(cone);
    });
    grp.add(pine);
  });

  // 4) 90 Gentle Sunlit Micro-Dust Motes drifting in the left/center sunlit zone
  const dustCount = 90;
  const dustPositions = new Float32Array(dustCount * 3);
  const schoolDustPhases = new Float32Array(dustCount);
  const dustRand = seededRandom(4913);
  for (let i = 0; i < dustCount; i++) {
    const beamCenterZ = winZs[i % 3] + (dustRand() - 0.45) * 3.8;
    dustPositions[i * 3] = -9.4 + dustRand() * 8.2;     // x ∈ [-9.4, -1.2]
    dustPositions[i * 3 + 1] = 0.55 + dustRand() * 3.35; // y ∈ [0.55, 3.90]
    dustPositions[i * 3 + 2] = beamCenterZ;
    schoolDustPhases[i] = dustRand() * Math.PI * 2;
  }
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPositions, 3));
  const dustMat = new THREE.PointsMaterial({
    color: 0xfff5dc,
    map: bloomHaloTex,
    size: 0.062,
    transparent: true,
    opacity: 0.28,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    sizeAttenuation: true
  });
  const schoolDustPoints = new THREE.Points(dustGeo, dustMat);
  grp.add(schoolDustPoints);

  return { schoolDustPoints, schoolDustPhases };
}

/**
 * 2. Build Complete Modern Turkish Fen Lisesi / STEM Physics Laboratory Interior
 */
export function buildSchoolLabInterior(THREE, scene, {
  brassMat,
  aluminumMat,
  glassMat,
  schoolFloorTex,
  maxAniso = 8
} = {}) {
  const grp = new THREE.Group();
  grp.name = 'SchoolLabInterior';

  const fallbackBrass = brassMat || new THREE.MeshStandardMaterial({ color: 0xc8a24e, metalness: 0.85, roughness: 0.24 });
  const fallbackAlum = aluminumMat || new THREE.MeshStandardMaterial({ color: 0xb8c2ce, metalness: 0.82, roughness: 0.26 });
  const fallbackGlass = glassMat || new THREE.MeshPhysicalMaterial({
    color: 0xe6f5fc, transparent: true, opacity: 0.32, roughness: 0.08, metalness: 0.05
  });
  // Lightweight shared glass material (clearcoat: 0) for small cabinet glassware, reagent bottles & safety goggles
  const simpleGlassMat = new THREE.MeshStandardMaterial({
    color: 0xdcf4fc,
    transparent: true,
    opacity: 0.34,
    roughness: 0.10,
    metalness: 0.08,
    depthWrite: false
  });
  simpleGlassMat.clearcoat = 0;

  // Helper to clone a PBR texture set (map + roughnessMap + optional bumpMap) with new repeat scales
  const cloneSlatTextures = (basePair, repeatX, repeatY = 1) => {
    const map = basePair.map.clone();
    map.wrapS = THREE.RepeatWrapping;
    map.wrapT = THREE.RepeatWrapping;
    map.repeat.set(repeatX, repeatY);
    if (THREE.SRGBColorSpace) map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = maxAniso;
    map.needsUpdate = true;

    const roughnessMap = basePair.roughnessMap.clone();
    roughnessMap.wrapS = THREE.RepeatWrapping;
    roughnessMap.wrapT = THREE.RepeatWrapping;
    roughnessMap.repeat.set(repeatX, repeatY);
    roughnessMap.anisotropy = maxAniso;
    roughnessMap.needsUpdate = true;

    let bumpMap = null;
    if (basePair.bumpMap) {
      bumpMap = basePair.bumpMap.clone();
      bumpMap.wrapS = THREE.RepeatWrapping;
      bumpMap.wrapT = THREE.RepeatWrapping;
      bumpMap.repeat.set(repeatX, repeatY);
      bumpMap.anisotropy = maxAniso;
      bumpMap.needsUpdate = true;
    }

    return { map, roughnessMap, bumpMap };
  };

  // Procedural Nordic ArchViz PBR Texture Set
  const floorTex = schoolFloorTex?.map ? schoolFloorTex : createSchoolFloorTextures(THREE, maxAniso);
  const contactShadowTex = createContactShadowTexture(THREE);
  const circularShadowTex = createCircularContactShadowTexture(THREE);
  const edgeAoTex = createEdgeAoTexture(THREE);
  const plasterTex = createPlasterTextures(THREE, maxAniso);
  const plasterPierTex = cloneSlatTextures(plasterTex, 1.2, 1);
  const concreteTex = createConcreteTextures(THREE, maxAniso);
  const slateCounterTex = createSlateCounterTextures(THREE, maxAniso);

  const oakSlatBaseTex = createDadoSlatTextures(THREE, maxAniso, 16, 1);
  const oakSlatFrontEdgeTex = cloneSlatTextures(oakSlatBaseTex, 3.2, 1);
  const oakSlatRightUpperTex = cloneSlatTextures(oakSlatBaseTex, 17, 1);
  const oakSlatDeskTex = cloneSlatTextures(oakSlatBaseTex, 2.8, 1);

  const honeyOakTex = createWoodTextures(THREE, {
    baseHex: '#ba854f', darkHex: '#946537', lightHex: '#d19e66', seed: 2291, repeatX: 2, repeatY: 1, maxAniso
  });
  const ceilingTex = createCeilingGridTexture(THREE, maxAniso);
  const campusBackdropTex = makePanoramicCampusBackdropTexture(THREE, maxAniso);
  const smartboardTex = makeSmartboardTexture(THREE, maxAniso);
  const glassBoardLeftTex = makeGlassWhiteboardTexture(THREE, 'left', maxAniso);
  const glassBoardRightTex = makeGlassWhiteboardTexture(THREE, 'right', maxAniso);
  const flagTex = createTurkishFlagTexture(THREE, maxAniso);
  // Load Atatürk portrait via inline data URI on CanvasTexture so file:// & http:// never taint/black out.
  const ataturkCanvas = document.createElement('canvas');
  ataturkCanvas.width = 512;
  ataturkCanvas.height = 690;
  const actx = ataturkCanvas.getContext('2d');
  actx.fillStyle = '#ddd7cb';
  actx.fillRect(0, 0, 512, 690);
  const ataturkPortraitTex = configureTexture(THREE, new THREE.CanvasTexture(ataturkCanvas), {
    repeatX: 1, repeatY: 1, srgb: true, anisotropy: maxAniso
  });
  const ataturkImg = new Image();
  ataturkImg.onload = () => {
    actx.drawImage(ataturkImg, 0, 0, 512, 690);
    ataturkPortraitTex.needsUpdate = true;
  };
  ataturkImg.src = ATATURK_PORTRAIT_DATA_URI;
  const ataturkNameplateTex = createAtaturkNameplateTexture(THREE, maxAniso);
  const istiklalTex = createIstiklalMarsiTexture(THREE, maxAniso);
  const gencligeHitabeTex = createGencligeHitabeTexture(THREE, maxAniso);
  const clockTex = createClockTexture(THREE, maxAniso);
  const posterConstTex = createPhysicsPosterTexture(THREE, 'constants', maxAniso);
  const posterSpecTex = createPhysicsPosterTexture(THREE, 'spectrum', maxAniso);
  const posterSheenTex = createPosterGlassSheenTexture(THREE);
  const psuTex = createPowerSupplyFaceTexture(THREE, maxAniso);
  const scopeTex = createOscilloscopeFaceTexture(THREE, maxAniso);
  const sunPatchTex = createSunPatchTexture(THREE);
  const safetyPlaqueTex = createSafetyPlaqueTexture(THREE, maxAniso);
  const bloomHaloTex = createGaussianBloomHaloTexture(THREE);
  const godRayTex = createGodRayTexture(THREE);
  const wallWashTex = createWallWashTexture(THREE);

  // Warm Nordic Architectural PBR Material Palette (Konsept A — Calibrated Roughness/Metalness/EnvMap)
  const floorMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    map: floorTex.map,
    roughnessMap: floorTex.roughnessMap,
    bumpMap: floorTex.bumpMap || null,
    bumpScale: 0.004,
    roughness: 1.0,
    metalness: 0.02,
    clearcoat: 0.14,
    clearcoatRoughness: 0.42,
    envMapIntensity: 0.88
  });
  const plasterMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: plasterTex.map,
    roughnessMap: plasterTex.roughnessMap,
    bumpMap: plasterTex.bumpMap,
    bumpScale: 0.0045,
    roughness: 1.0,
    metalness: 0.01,
    envMapIntensity: 0.30
  });
  const plasterPierMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: plasterPierTex.map,
    roughnessMap: plasterPierTex.roughnessMap,
    bumpMap: plasterPierTex.bumpMap,
    bumpScale: 0.0045,
    roughness: 1.0,
    metalness: 0.01,
    envMapIntensity: 0.32
  });
  const columnConcreteMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: concreteTex.map,
    bumpMap: concreteTex.bumpMap,
    bumpScale: 0.006,
    roughness: 0.86,
    metalness: 0.02,
    envMapIntensity: 0.35
  });
  const oakSlatFrontEdgeMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: oakSlatFrontEdgeTex.map,
    roughnessMap: oakSlatFrontEdgeTex.roughnessMap,
    bumpMap: oakSlatFrontEdgeTex.bumpMap,
    bumpScale: 0.014,
    roughness: 1.0,
    metalness: 0.02,
    envMapIntensity: 0.56
  });
  const oakSlatRightUpperMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: oakSlatRightUpperTex.map,
    roughnessMap: oakSlatRightUpperTex.roughnessMap,
    bumpMap: oakSlatRightUpperTex.bumpMap,
    bumpScale: 0.014,
    roughness: 1.0,
    metalness: 0.02,
    envMapIntensity: 0.56
  });
  const oakSlatDeskMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: oakSlatDeskTex.map,
    roughnessMap: oakSlatDeskTex.roughnessMap,
    bumpMap: oakSlatDeskTex.bumpMap,
    bumpScale: 0.012,
    roughness: 1.0,
    metalness: 0.02,
    envMapIntensity: 0.60
  });
  const oakMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: honeyOakTex.map,
    roughnessMap: honeyOakTex.roughnessMap,
    bumpMap: honeyOakTex.bumpMap,
    bumpScale: 0.004,
    roughness: 1.0,
    metalness: 0.02,
    envMapIntensity: 0.62
  });
  // Warm light oatmeal/travertine acoustic fiberboard ceiling tiles (#cdc6ba) with calibrated bounce
  const ceilingMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: ceilingTex,
    emissiveMap: ceilingTex,
    emissive: new THREE.Color(0x3a342c),
    emissiveIntensity: 0.16,
    roughness: 0.90,
    metalness: 0.01,
    envMapIntensity: 0.28,
    side: THREE.DoubleSide
  });

  const anthraciteMat = new THREE.MeshStandardMaterial({ color: 0x22262d, roughness: 0.46, metalness: 0.30, envMapIntensity: 0.72 });
  const mullionBlackMat = new THREE.MeshStandardMaterial({ color: 0x1a1e24, roughness: 0.36, metalness: 0.58, envMapIntensity: 0.95 });
  const slimFrameMat = new THREE.MeshStandardMaterial({ color: 0x1c2026, roughness: 0.36, metalness: 0.48, envMapIntensity: 0.88 });
  // Honed dark charcoal-slate architectural laboratory countertop (#252930)
  const charcoalSlateTopMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    map: slateCounterTex.map,
    roughnessMap: slateCounterTex.roughnessMap,
    bumpMap: slateCounterTex.bumpMap,
    bumpScale: 0.003,
    roughness: 1.0,
    metalness: 0.06,
    clearcoat: 0.08,
    clearcoatRoughness: 0.50,
    envMapIntensity: 0.78
  });
  const offWhiteCabMat = new THREE.MeshStandardMaterial({ color: 0xe2dfd9, roughness: 0.42, metalness: 0.02, envMapIntensity: 0.45 });
  const wetCounterTopMat = new THREE.MeshStandardMaterial({ color: 0xd9d5ce, roughness: 0.32, metalness: 0.04, envMapIntensity: 0.65 });
  const brushedBronzeMat = new THREE.MeshStandardMaterial({ color: 0x947e62, roughness: 0.34, metalness: 0.76, envMapIntensity: 1.05 });
  const firstAidCabMat = new THREE.MeshStandardMaterial({ color: 0xe2dfd9, roughness: 0.44, metalness: 0.02, envMapIntensity: 0.45 });
  const chromeFaucetMat = new THREE.MeshStandardMaterial({ color: 0xd6dce2, roughness: 0.16, metalness: 0.92, envMapIntensity: 1.25 });
  const stoolSeatMat = new THREE.MeshStandardMaterial({ color: 0x2b3038, roughness: 0.58, metalness: 0.08, envMapIntensity: 0.45 });
  const copperMat = new THREE.MeshStandardMaterial({ color: 0xb87333, roughness: 0.26, metalness: 0.88, envMapIntensity: 1.15 });
  const rubberMat = new THREE.MeshStandardMaterial({ color: 0x181b20, roughness: 0.92, metalness: 0.02, envMapIntensity: 0.25 });
  const safetyGreenMat = new THREE.MeshStandardMaterial({ color: 0x16803c, roughness: 0.38, metalness: 0.06, envMapIntensity: 0.50 });

  const uvStatusLedMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.95,
    roughness: 0.24
  });

  // Architectural 3500K Warm-White Linear Ceiling LED & 3000K Warm Accent Cabinet/Showcase LED
  const linearLed3500KMat = new THREE.MeshStandardMaterial({
    color: 0xfff5e4,
    emissive: 0xffe6c2,
    emissiveIntensity: 1.15,
    roughness: 0.20
  });
  const warmAccentLedMat = new THREE.MeshStandardMaterial({
    color: 0xffe8c6,
    emissive: 0xffd59c,
    emissiveIntensity: 1.08,
    roughness: 0.22
  });
  const wallWashGlowMat = new THREE.MeshBasicMaterial({
    map: wallWashTex,
    color: 0xffebd0,
    transparent: true,
    opacity: 0.16,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide
  });

  const sinkSteelMat = new THREE.MeshStandardMaterial({ color: 0xcbd2da, metalness: 0.88, roughness: 0.20, envMapIntensity: 1.15 });
  const sinkInteriorMat = new THREE.MeshStandardMaterial({ color: 0x3a404a, metalness: 0.64, roughness: 0.34, envMapIntensity: 0.85 });
  const blueLiqMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, transparent: true, opacity: 0.76, roughness: 0.12 });
  const amberLiqMat = new THREE.MeshStandardMaterial({ color: 0xd97706, transparent: true, opacity: 0.78, roughness: 0.14 });
  const tealLiqMat = new THREE.MeshStandardMaterial({ color: 0x0d9488, transparent: true, opacity: 0.75, roughness: 0.14 });
  const redValvMat = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.42, metalness: 0.15 });
  const yellowToolMat = new THREE.MeshStandardMaterial({ color: 0xd99b26, roughness: 0.48, metalness: 0.06 });
  const windowGlassMat = new THREE.MeshPhysicalMaterial({
    color: 0xeaf2f8,
    transparent: true,
    opacity: 0.16,
    roughness: 0.05,
    metalness: 0.12,
    reflectivity: 0.92,
    envMapIntensity: 1.35,
    clearcoat: 0,
    depthWrite: false
  });
  const campusBackdropMat = new THREE.MeshBasicMaterial({ map: campusBackdropTex, fog: false });
  const godRayMat = new THREE.MeshBasicMaterial({
    map: godRayTex,
    color: 0xfff1d4,
    transparent: true,
    opacity: 0.044,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide
  });
  const galvDialMat = new THREE.MeshStandardMaterial({ color: 0xe6e2da, roughness: 0.42 });
  const posterSheenMat = new THREE.MeshBasicMaterial({
    map: posterSheenTex,
    transparent: true,
    opacity: 0.55,
    depthWrite: false
  });
  const sunPatchMat = new THREE.MeshBasicMaterial({
    map: sunPatchTex,
    color: 0xffefd0,
    transparent: true,
    opacity: 0.22,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  });

  // Shared Baked Contact Shadow PlaneGeometry + Materials (Rectangular, Circular, Perimeter Edge)
  const contactShadowGeo = new THREE.PlaneGeometry(1, 1);
  const contactShadowMat = new THREE.MeshBasicMaterial({
    map: contactShadowTex,
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1
  });
  const circularShadowMat = new THREE.MeshBasicMaterial({
    map: circularShadowTex,
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1
  });
  const edgeAoMat = new THREE.MeshBasicMaterial({
    map: edgeAoTex,
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1
  });
  const addContactShadow = (parent, x, z, w, d, rotY = 0, y = 0.005) => {
    const ao = new THREE.Mesh(contactShadowGeo, contactShadowMat);
    ao.rotation.x = -Math.PI / 2;
    ao.rotation.z = rotY;
    ao.position.set(x, y, z);
    ao.scale.set(w, d, 1);
    parent.add(ao);
  };
  const addCircularContactShadow = (parent, x, z, diameter, y = 0.005) => {
    const ao = new THREE.Mesh(contactShadowGeo, circularShadowMat);
    ao.rotation.x = -Math.PI / 2;
    ao.position.set(x, y, z);
    ao.scale.set(diameter, diameter, 1);
    parent.add(ao);
  };

  // ============================================================================
  // A. PURE WARM NORDIC LIMESTONE TERRAZZO FLOOR (21m x 17.2m, z ∈ [-8.7, +8.5])
  //    Clean open terrazzo with Baked Contact AO, perimeter wall-floor AO &
  //    subtle flush brushed-bronze / matte-slate island floor trim outlines
  // ============================================================================
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(21, 17.2), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, 0.002, -0.1);
  floor.receiveShadow = true;
  grp.add(floor);

  // Subtle Architectural Perimeter Floor-to-Wall Contact AO along Front, Rear & Right Baseboards
  const frontEdgeAo = new THREE.Mesh(new THREE.PlaneGeometry(20.6, 0.65), edgeAoMat);
  frontEdgeAo.rotation.x = -Math.PI / 2;
  frontEdgeAo.position.set(0, 0.004, -8.16);
  const rearEdgeAo = new THREE.Mesh(new THREE.PlaneGeometry(20.6, 0.65), edgeAoMat);
  rearEdgeAo.rotation.x = -Math.PI / 2;
  rearEdgeAo.rotation.z = Math.PI;
  rearEdgeAo.position.set(0, 0.004, 7.96);
  const rightEdgeAo = new THREE.Mesh(new THREE.PlaneGeometry(16.8, 0.65), edgeAoMat);
  rightEdgeAo.rotation.x = -Math.PI / 2;
  rightEdgeAo.rotation.z = -Math.PI / 2;
  rightEdgeAo.position.set(9.76, 0.004, -0.1);
  grp.add(frontEdgeAo, rearEdgeAo, rightEdgeAo);

  // Balanced Parallel 2x2 STEM Station Footprints (rotY = 0): Baked Contact AO + Subtle Flush Brushed-Bronze/Slate Trim
  const dockW = 2.74;
  const dockD = 1.84;
  const dockFrameXGeo = new THREE.BoxGeometry(dockW, 0.003, 0.026);
  const dockFrameZGeo = new THREE.BoxGeometry(0.026, 0.003, dockD);
  const dockTrimXGeo = new THREE.BoxGeometry(dockW - 0.08, 0.0038, 0.012);
  const dockTrimZGeo = new THREE.BoxGeometry(0.012, 0.0038, dockD - 0.08);

  const dockGlowMats = {};
  const stationFootprints = [
    { grade: 9, x: -4.50, z: -0.15, color: 0x10b981 },
    { grade: 10, x: -2.15, z: -3.15, color: 0x38bdf8 },
    { grade: 11, x: 2.15, z: -3.15, color: 0xf59e0b },
    { grade: 12, x: 4.50, z: -0.15, color: 0xa78bfa }
  ];

  stationFootprints.forEach(({ grade, x, z, color }) => {
    // 1) Two-layer Baked Contact AO shadow decal grounding each STEM island (penumbra + tight base core)
    addContactShadow(grp, x, z, 3.15, 1.72, 0, 0.0045);
    addContactShadow(grp, x, z, 2.35, 1.18, 0, 0.0052);

    // 2) Subtle flush brushed-bronze/matte-slate floor trim wired to dockGlowMats[grade]
    //    Calm architectural bronze-slate at rest; gently illuminates in grade tint on hover/active
    const dockTrimMat = new THREE.MeshStandardMaterial({
      color: 0x8f7c64,
      emissive: color,
      emissiveIntensity: 0.16,
      roughness: 0.36,
      metalness: 0.52,
      transparent: true,
      opacity: 0.36
    });
    dockGlowMats[grade] = dockTrimMat;

    const dock = new THREE.Group();
    dock.position.set(x, 0, z);

    [-dockD * 0.5, dockD * 0.5].forEach((dz) => {
      const frameX = new THREE.Mesh(dockFrameXGeo, brushedBronzeMat);
      frameX.position.set(0, 0.0032, dz);
      const trimX = new THREE.Mesh(dockTrimXGeo, dockTrimMat);
      trimX.position.set(0, 0.0040, dz);
      dock.add(frameX, trimX);
    });
    [-dockW * 0.5, dockW * 0.5].forEach((dx) => {
      const frameZ = new THREE.Mesh(dockFrameZGeo, brushedBronzeMat);
      frameZ.position.set(dx, 0.0032, 0);
      const trimZ = new THREE.Mesh(dockTrimZGeo, dockTrimMat);
      trimZ.position.set(dx, 0.0040, 0);
      dock.add(frameZ, trimZ);
    });

    grp.add(dock);
  });

  // ============================================================================
  // B. WARM OATMEAL/TRAVERTINE ACOUSTIC CEILING (y = 4.45m), STEPPED CENTRAL
  //    HONEY-OAK SLAT CANOPY (55 InstancedMesh) & RECESSED 3500K LINEAR LED SLITS
  // ============================================================================
  const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(21, 17.2), ceilingMat);
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.set(0, 4.45, -0.1);
  grp.add(ceiling);

  // 55 Warm Honey-Oak Acoustic Ceiling Slats (#ba854f) forming Konsept A's stepped central canopy
  const baffleGeo = new THREE.BoxGeometry(1.0, 0.115, 0.068);
  const baffleInstanced = new THREE.InstancedMesh(baffleGeo, oakMat, 55);
  baffleInstanced.receiveShadow = true;
  const baffleDummy = new THREE.Object3D();
  const baffleTint = new THREE.Color();
  const baffleRand = seededRandom(8842);
  let baffleIdx = 0;

  // 3 sculpted architectural canopy bays along Z (15 + 25 + 15 = 55 slats), stepped gracefully inward at edges
  const canopyBays = [
    { count: 15, zStart: -7.50, stepZ: 0.24, maxW: 8.6, edgeStep: 0.7 },
    { count: 25, zStart: -2.90, stepZ: 0.24, maxW: 9.8, edgeStep: 0.9 },
    { count: 15, zStart: 4.00, stepZ: 0.24, maxW: 8.6, edgeStep: 0.7 }
  ];
  canopyBays.forEach(({ count, zStart, stepZ, maxW, edgeStep }) => {
    const mid = (count - 1) * 0.5;
    for (let i = 0; i < count; i++) {
      const distNorm = Math.abs(i - mid) / Math.max(1, mid);
      const stepTier = distNorm > 0.86 ? 2 : (distNorm > 0.72 ? 1 : 0);
      const slatW = maxW - stepTier * edgeStep;
      const slatY = 4.355 + stepTier * 0.018;
      const z = zStart + i * stepZ;

      baffleDummy.position.set(0, slatY, z);
      baffleDummy.rotation.set(0, 0, 0);
      baffleDummy.scale.set(slatW, 1, 1);
      baffleDummy.updateMatrix();
      baffleInstanced.setMatrixAt(baffleIdx, baffleDummy.matrix);
      // Subtle natural timber grain lightness shift per oak ceiling batten
      const v = 0.93 + baffleRand() * 0.13;
      baffleTint.setRGB(v, v * 0.985, v * 0.96);
      baffleInstanced.setColorAt(baffleIdx, baffleTint);
      baffleIdx++;
    }
  });
  baffleInstanced.instanceMatrix.needsUpdate = true;
  if (baffleInstanced.instanceColor) baffleInstanced.instanceColor.needsUpdate = true;
  grp.add(baffleInstanced);

  // Recessed 3500K Warm-White Linear LED Light Slits running cleanly across the travertine ceiling
  const transSlitHousingGeo = new THREE.BoxGeometry(14.8, 0.028, 0.075);
  const transSlitLedGeo = new THREE.BoxGeometry(14.7, 0.014, 0.042);
  [-7.90, -3.52, 3.42, 7.90].forEach((lz) => {
    const housing = new THREE.Mesh(transSlitHousingGeo, anthraciteMat);
    housing.position.set(0, 4.436, lz);
    const diffuser = new THREE.Mesh(transSlitLedGeo, linearLed3500KMat);
    diffuser.position.set(0, 4.426, lz);
    grp.add(housing, diffuser);
  });

  // Warm 3500K recessed linear LED slits nestled subtly inside the stepped honey-oak canopy
  const canopyLedGeo = new THREE.BoxGeometry(8.2, 0.014, 0.036);
  [-5.82, -1.22, 1.18, 5.68].forEach((cz) => {
    const cLed = new THREE.Mesh(canopyLedGeo, linearLed3500KMat);
    cLed.position.set(0, 4.412, cz);
    grp.add(cLed);
  });

  // Perimeter Warm Grazing Wall-Washer Cove along Front & Right Walls (deep architectural falloff)
  const frontLedStrip = new THREE.Mesh(new THREE.BoxGeometry(19.2, 0.014, 0.045), linearLed3500KMat);
  frontLedStrip.position.set(0, 4.42, -8.32);
  const frontWallWash = new THREE.Mesh(new THREE.PlaneGeometry(19.2, 1.18), wallWashGlowMat);
  frontWallWash.position.set(0, 3.83, -8.36);
  const rightLedStrip = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.014, 16.6), linearLed3500KMat);
  rightLedStrip.position.set(9.96, 4.42, -0.1);
  const rightWallWash = new THREE.Mesh(new THREE.PlaneGeometry(16.6, 1.28), wallWashGlowMat);
  rightWallWash.rotation.y = -Math.PI / 2;
  rightWallWash.position.set(9.98, 3.78, -0.1);
  grp.add(frontLedStrip, frontWallWash, rightLedStrip, rightWallWash);

  // ============================================================================
  // C. ARCHITECTURAL WALLS (Front z=-8.6, Rear z=+8.4, Right x=+10.2 solid walls;
  //    Left wall segmented around 3 real window cutouts in Section D)
  // ============================================================================
  const buildWall = (w, h, x, z, rotY) => {
    const wg = new THREE.Group();
    wg.position.set(x, 0, z);
    wg.rotation.y = rotY;

    const fullWall = new THREE.Mesh(new THREE.BoxGeometry(w, h - 0.12, 0.22), plasterMat);
    fullWall.position.set(0, 0.08 + (h - 0.12) * 0.5, 0);
    fullWall.receiveShadow = true;

    const baseboard = new THREE.Mesh(new THREE.BoxGeometry(w, 0.08, 0.24), anthraciteMat);
    baseboard.position.set(0, 0.04, 0);
    baseboard.receiveShadow = true;

    const shadowGap = new THREE.Mesh(new THREE.BoxGeometry(w, 0.04, 0.24), anthraciteMat);
    shadowGap.position.set(0, h - 0.02, 0);

    wg.add(fullWall, baseboard, shadowGap);
    grp.add(wg);
  };

  buildWall(21.0, 4.45, 0, -8.6, 0);
  buildWall(21.0, 4.45, 0, 8.4, Math.PI);
  buildWall(17.2, 4.45, 10.2, -0.1, -Math.PI / 2);

  // Clean Warm-Greige Concrete Structural Columns on Right Wall (#a49e96)
  const rightColGeo = new THREE.BoxGeometry(0.28, 4.42, 0.34);
  [-6.15, 4.80].forEach((pz) => {
    const pR = new THREE.Mesh(rightColGeo, columnConcreteMat);
    pR.position.set(10.02, 2.21, pz);
    pR.castShadow = true;
    pR.receiveShadow = true;
    grp.add(pR);
  });

  // ============================================================================
  // D. LEFT WALL (x = -10.2): Floor-to-Ceiling Black-Mullion Nordic Windows,
  //    Warm-Greige Concrete Columns, Nordic Campus Courtyard, Sun Shafts & Motes
  // ============================================================================
  const { schoolDustPoints, schoolDustPhases } = buildLeftWallAndWindows(THREE, grp, {
    plasterPierMat,
    columnConcreteMat,
    anthraciteMat,
    mullionMat: mullionBlackMat,
    windowGlassMat,
    campusBackdropMat,
    sunPatchMat,
    godRayMat,
    bloomHaloTex
  });

  // ============================================================================
  // E. FRONT TEACHING WALL (z = -8.6): Calm Warm-Greige Matte Plaster Center,
  //    Floor-to-Ceiling Vertical Honey-Oak Slat Framing Panels (Left & Right),
  //    Flush Matte-Black 4K Smartboard (y = 1.88, y_top = 2.57m), Frameless
  //    Frosted-White Glass Boards, & 100% Official MEB Atatürk Köşesi (z = -8.46)
  // ============================================================================

  // Floor-to-ceiling vertical warm honey-oak acoustic slats (#b8834d) framing left & right edges
  const frontSlatEdgeGeo = new THREE.BoxGeometry(3.40, 4.33, 0.045);
  [-7.95, 7.95].forEach((fx) => {
    const edgeSlats = new THREE.Mesh(frontSlatEdgeGeo, oakSlatFrontEdgeMat);
    edgeSlats.position.set(fx, 2.245, -8.465);
    edgeSlats.receiveShadow = true;
    grp.add(edgeSlats);
  });

  // Flush Matte-Black 4K Interactive Smartboard (y ∈ [1.19, 2.57], centered at y = 1.88, height = 1.38m)
  const sbBezel = new THREE.Mesh(new THREE.BoxGeometry(3.44, 1.38, 0.055), mullionBlackMat);
  sbBezel.position.set(0, 1.88, -8.445);
  sbBezel.castShadow = true;

  const sbChin = new THREE.Mesh(new THREE.BoxGeometry(3.44, 0.044, 0.062), mullionBlackMat);
  sbChin.position.set(0, 1.21, -8.442);

  const sbDisplay = new THREE.Mesh(
    new THREE.PlaneGeometry(3.30, 1.26),
    new THREE.MeshStandardMaterial({
      map: smartboardTex,
      emissiveMap: smartboardTex,
      emissive: 0xffffff,
      emissiveIntensity: 0.34,
      roughness: 0.16,
      metalness: 0.06
    })
  );
  sbDisplay.position.set(0, 1.89, -8.412);

  // Minimalist matte-black stylus tray
  const sbPenTray = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.022, 0.078), mullionBlackMat);
  sbPenTray.position.set(0, 1.18, -8.405);
  grp.add(sbBezel, sbChin, sbDisplay, sbPenTray);

  // Flanking Clean Frameless Frosted-White Glass Dry-Erase Boards on the warm-greige wall
  const gbGlassGeo = new THREE.BoxGeometry(2.04, 1.38, 0.016);
  const gbFaceGeo = new THREE.PlaneGeometry(2.02, 1.36);
  const standoffGeo = new THREE.CylinderGeometry(0.015, 0.015, 0.045, 12);
  const markerTrayGeo = new THREE.BoxGeometry(0.96, 0.022, 0.065);
  const markerGeo = new THREE.CylinderGeometry(0.008, 0.008, 0.12, 8);

  const markerMats = [
    new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.35 }),
    new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.35 }),
    new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.35 }),
    new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.35 })
  ];

  [
    { x: -3.28, tex: glassBoardLeftTex },
    { x: 3.28, tex: glassBoardRightTex }
  ].forEach(({ x, tex }) => {
    const gbEdge = new THREE.Mesh(gbGlassGeo, fallbackGlass);
    gbEdge.position.set(x, 1.88, -8.445);
    gbEdge.castShadow = true;

    const gbFace = new THREE.Mesh(
      gbFaceGeo,
      new THREE.MeshStandardMaterial({ map: tex, roughness: 0.18, metalness: 0.04 })
    );
    gbFace.position.set(x, 1.88, -8.434);
    grp.add(gbEdge, gbFace);

    // 4 Minimalist brushed-steel standoffs
    [[-0.92, 0.59], [0.92, 0.59], [-0.92, -0.59], [0.92, -0.59]].forEach(([ox, oy]) => {
      const bolt = new THREE.Mesh(standoffGeo, fallbackAlum);
      bolt.rotation.x = Math.PI / 2;
      bolt.position.set(x + ox, 1.88 + oy, -8.446);
      grp.add(bolt);
    });

    // Slim marker tray + dry-erase markers & eraser
    const tray = new THREE.Mesh(markerTrayGeo, fallbackAlum);
    tray.position.set(x, 1.15, -8.418);
    grp.add(tray);

    markerMats.forEach((mMat, mIdx) => {
      const mk = new THREE.Mesh(markerGeo, mMat);
      mk.rotation.z = Math.PI / 2;
      mk.position.set(x - 0.28 + mIdx * 0.14, 1.168, -8.405);
      grp.add(mk);
    });
    const wbEraser = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.028, 0.044), slimFrameMat);
    wbEraser.position.set(x + 0.32, 1.174, -8.405);
    grp.add(wbEraser);
  });

  // 100% OFFICIAL REPUBLIC OF TURKEY / MEB ATATÜRK KÖŞESİ (Strictly Legal Layout, z = -8.46, y ∈ [2.86, 4.32]):
  // 1) Top Center (0, 4.02): Türk Bayrağı (0.78 x 0.52m, exact 3:2 ratio per Law No. 2893, Ay-yıldız facing right +x)
  // 2) Center Below Flag (0, 3.26): Atatürk Portresi (0.56 x 0.74m, real local official photo + brass nameplate)
  // 3) Left of Portrait (-1.04, 3.30): İstiklâl Marşı (0.72 x 0.88m)
  // 4) Right of Portrait (+1.04, 3.30): Atatürk'ün Gençliğe Hitabesi (0.72 x 0.88m)
  const walnutFrameMat = new THREE.MeshStandardMaterial({ color: 0x362316, roughness: 0.44, metalness: 0.06 });
  const goldFilletMat = new THREE.MeshStandardMaterial({ color: 0xc9a24b, roughness: 0.28, metalness: 0.74 });

  const addMebFramedPiece = (x, y, canvasW, canvasH, tex, roughness = 0.48, emissiveInt = 0.08) => {
    const outerFrame = new THREE.Mesh(
      new THREE.BoxGeometry(canvasW + 0.056, canvasH + 0.056, 0.030),
      walnutFrameMat
    );
    outerFrame.position.set(x, y, -8.46);
    outerFrame.castShadow = true;

    const goldFillet = new THREE.Mesh(
      new THREE.BoxGeometry(canvasW + 0.016, canvasH + 0.016, 0.033),
      goldFilletMat
    );
    goldFillet.position.set(x, y, -8.458);

    const artPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(canvasW, canvasH),
      new THREE.MeshStandardMaterial({
        map: tex,
        emissiveMap: tex,
        emissive: new THREE.Color(0xffffff),
        emissiveIntensity: emissiveInt,
        roughness,
        metalness: 0.02
      })
    );
    artPlane.position.set(x, y, -8.436);

    grp.add(outerFrame, goldFillet, artPlane);
  };

  // 1) TOP CENTER: Türk Bayrağı — Exact Official 3:2 Ratio (0.78m x 0.52m), directly above Atatürk's portrait
  addMebFramedPiece(0.00, 4.02, 0.78, 0.52, flagTex, 0.62, 0.08);
  // 2) CENTER BELOW FLAG: Atatürk Portresi — Real Official Photograph (0.56m x 0.74m) + Brass Nameplate
  addMebFramedPiece(0.00, 3.26, 0.56, 0.74, ataturkPortraitTex, 0.42, 0.14);
  const ataturkNameplate = new THREE.Mesh(
    new THREE.BoxGeometry(0.36, 0.044, 0.012),
    new THREE.MeshStandardMaterial({ map: ataturkNameplateTex, roughness: 0.30, metalness: 0.55 })
  );
  ataturkNameplate.position.set(0.00, 2.866, -8.438);
  grp.add(ataturkNameplate);
  // 3) LEFT OF PORTRAIT: İstiklâl Marşı (0.72m x 0.88m)
  addMebFramedPiece(-1.04, 3.30, 0.72, 0.88, istiklalTex, 0.50);
  // 4) RIGHT OF PORTRAIT: Atatürk'ün Gençliğe Hitabesi (0.72m x 0.88m)
  addMebFramedPiece(1.04, 3.30, 0.72, 0.88, gencligeHitabeTex, 0.50);

  // Minimalist Slim-Bezel Wall Clock positioned cleanly to the far right so it never crowds Atatürk Köşesi
  const clockRim = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.040, 32), slimFrameMat);
  clockRim.rotation.x = Math.PI / 2;
  clockRim.position.set(2.65, 3.55, -8.46);
  const clockFace = new THREE.Mesh(
    new THREE.CircleGeometry(0.218, 32),
    new THREE.MeshStandardMaterial({ map: clockTex, roughness: 0.42 })
  );
  clockFace.position.set(2.65, 3.55, -8.436);
  grp.add(clockRim, clockFace);

  // Clean Modern Glass-Mounted Physics Posters on Standoffs (cleanly centered inside the plaster bays)
  const posterBackGeo = new THREE.BoxGeometry(1.16, 1.56, 0.018);
  const posterCanvasGeo = new THREE.PlaneGeometry(1.10, 1.50);
  [
    { x: -5.32, tex: posterConstTex },
    { x: 5.32, tex: posterSpecTex }
  ].forEach(({ x, tex }) => {
    const pGlass = new THREE.Mesh(posterBackGeo, fallbackGlass);
    pGlass.position.set(x, 1.88, -8.455);
    pGlass.castShadow = true;
    const pCanvas = new THREE.Mesh(
      posterCanvasGeo,
      new THREE.MeshStandardMaterial({ map: tex, roughness: 0.42 })
    );
    pCanvas.position.set(x, 1.88, -8.442);
    const pSheen = new THREE.Mesh(posterCanvasGeo, posterSheenMat);
    pSheen.position.set(x, 1.88, -8.438);
    grp.add(pGlass, pCanvas, pSheen);

    [[-0.50, 0.70], [0.50, 0.70], [-0.50, -0.70], [0.50, -0.70]].forEach(([ox, oy]) => {
      const bolt = new THREE.Mesh(standoffGeo, fallbackAlum);
      bolt.rotation.x = Math.PI / 2;
      bolt.position.set(x + ox, 1.88 + oy, -8.456);
      grp.add(bolt);
    });
  });

  // Flush Matte-Charcoal Electrical Control Panel tucked cleanly at far front-left corner
  const breakerBox = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.62, 0.06), anthraciteMat);
  breakerBox.position.set(-9.65, 1.85, -8.45);
  const breakerWarn = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.014, 3), yellowToolMat);
  breakerWarn.rotation.x = Math.PI / 2;
  breakerWarn.position.set(-9.65, 1.92, -8.412);
  grp.add(breakerBox, breakerWarn);

  // ============================================================================
  // F. REAR WALL (z = +8.4): Modern Double Oak + Vision-Glass Entrance Doors,
  //    Glowing Acil Çıkış Sign, Fire Extinguisher & First Aid Cabinet
  // ============================================================================
  const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(2.16, 2.40, 0.14), anthraciteMat);
  doorFrame.position.set(0, 1.20, 8.26);
  grp.add(doorFrame);

  const doorLeafGeo = new THREE.BoxGeometry(0.96, 2.28, 0.065);
  const doorGlassGeo = new THREE.BoxGeometry(0.28, 1.12, 0.075);
  const doorPushBarGeo = new THREE.CylinderGeometry(0.014, 0.014, 0.54, 10);
  const doorKickGeo = new THREE.BoxGeometry(0.92, 0.20, 0.075);
  [-0.495, 0.495].forEach((dx) => {
    const leaf = new THREE.Mesh(doorLeafGeo, oakMat);
    leaf.position.set(dx, 1.14, 8.24);
    leaf.castShadow = true;
    const visionGlass = new THREE.Mesh(doorGlassGeo, fallbackGlass);
    visionGlass.position.set(dx - Math.sign(dx) * 0.14, 1.46, 8.24);
    const pushBar = new THREE.Mesh(doorPushBarGeo, fallbackAlum);
    pushBar.position.set(dx - Math.sign(dx) * 0.34, 1.08, 8.17);
    const kickPlate = new THREE.Mesh(doorKickGeo, fallbackAlum);
    kickPlate.position.set(dx, 0.11, 8.24);
    grp.add(leaf, visionGlass, pushBar, kickPlate);
  });

  // Glowing Green Acil Çıkış Sign above Rear Doors
  const exitBox = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.20, 0.07), slimFrameMat);
  exitBox.position.set(0, 2.58, 8.24);
  const exitGlow = new THREE.Mesh(
    new THREE.PlaneGeometry(0.58, 0.14),
    new THREE.MeshBasicMaterial({ color: 0x22c55e })
  );
  exitGlow.rotation.y = Math.PI;
  exitGlow.position.set(0, 2.58, 8.20);
  grp.add(exitBox, exitGlow);

  // Red Fire Extinguisher on Rear Wall Bracket
  const ext = new THREE.Group();
  ext.position.set(2.15, 0.75, 8.12);
  const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.10, 0.56, 16), redValvMat);
  const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.10, 14, 10), redValvMat);
  shoulder.position.y = 0.28;
  const nozzleHead = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.03, 0.10, 10), fallbackBrass);
  nozzleHead.position.y = 0.40;
  const horn = new THREE.Mesh(new THREE.ConeGeometry(0.038, 0.16, 10), rubberMat);
  horn.rotation.x = 0.4;
  horn.position.set(0.11, 0.22, -0.04);
  ext.add(tank, shoulder, nozzleHead, horn);
  grp.add(ext);

  // First Aid Cabinet on Rear Wall Left
  const firstAid = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.54, 0.15), firstAidCabMat);
  firstAid.position.set(-2.15, 1.72, 8.18);
  const crossV = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.20, 0.02), redValvMat);
  crossV.position.set(-2.15, 1.72, 8.10);
  const crossH = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.06, 0.02), redValvMat);
  crossH.position.set(-2.15, 1.72, 8.10);
  grp.add(firstAid, crossV, crossH);

  // ============================================================================
  // G. RIGHT WALL (x = +10.2): Upper Warm Honey-Oak Vertical Slat Cladding,
  //    Warm Oak Hanging Upper Cabinets with 3000K Under-Cabinet LED Strip,
  //    Sleek Matte Off-White Lower Wet-Lab Counter (#e2dfd9) with Dark Charcoal
  //    Toe-Kick, Recessed Stainless Sinks & Brushed-Chrome Gooseneck Faucets,
  //    Safety Station, 4 Tucked Lab Stools + 2 Warm-LED Dark-Steel & Oak Showcases
  // ============================================================================

  // Upper warm honey-oak vertical slat wall cladding spanning right wall above cabinets & showcases (y = 2.46..4.42)
  const rightUpperSlats = new THREE.Mesh(
    new THREE.BoxGeometry(0.045, 1.96, 16.8),
    oakSlatRightUpperMat
  );
  rightUpperSlats.position.set(10.06, 3.44, -0.1);
  rightUpperSlats.receiveShadow = true;
  grp.add(rightUpperSlats);

  const wetCounter = new THREE.Group();
  wetCounter.position.set(9.62, 0, -0.60);
  wetCounter.rotation.y = -Math.PI / 2;

  const cLen = 10.4;
  // Sleek matte off-white lower wet-lab counter (#e2dfd9) with recessed dark charcoal toe-kick
  const cabBody = new THREE.Mesh(new THREE.BoxGeometry(cLen, 0.80, 0.86), offWhiteCabMat);
  cabBody.position.set(0, 0.50, -0.02);
  cabBody.castShadow = true;
  cabBody.receiveShadow = true;

  const toeKick = new THREE.Mesh(new THREE.BoxGeometry(cLen - 0.04, 0.10, 0.76), charcoalSlateTopMat);
  toeKick.position.set(0, 0.05, -0.05);

  const cabTop = new THREE.Mesh(new THREE.BoxGeometry(cLen + 0.04, 0.044, 0.94), wetCounterTopMat);
  cabTop.position.set(0, 0.922, 0.01);
  cabTop.castShadow = true;
  cabTop.receiveShadow = true;

  const backSplash = new THREE.Mesh(new THREE.BoxGeometry(cLen + 0.04, 0.14, 0.024), wetCounterTopMat);
  backSplash.position.set(0, 1.01, -0.45);

  wetCounter.add(cabBody, toeKick, cabTop, backSplash);

  // Warm Honey-Oak Hanging Upper Cabinets along the wet-lab counter (flanking the central safety station)
  // with continuous warm 3000K under-cabinet LED strip & soft backsplash light wash
  const upperCabSections = [
    { cx: -3.45, w: 3.30 },
    { cx: 3.45, w: 3.30 }
  ];
  const underCabWashMat = new THREE.MeshBasicMaterial({
    map: wallWashTex,
    color: 0xffe4bc,
    transparent: true,
    opacity: 0.14,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide
  });
  upperCabSections.forEach(({ cx, w }) => {
    const uCab = new THREE.Mesh(new THREE.BoxGeometry(w, 0.62, 0.40), oakMat);
    uCab.position.set(cx, 2.22, -0.26);
    uCab.castShadow = true;
    uCab.receiveShadow = true;

    const uLed = new THREE.Mesh(new THREE.BoxGeometry(w - 0.10, 0.014, 0.024), warmAccentLedMat);
    uLed.position.set(cx, 1.904, -0.34);

    // Soft warm 3000K under-cabinet grazing light wash down onto backsplash
    const uWash = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.08, 0.82), underCabWashMat);
    uWash.position.set(cx, 1.49, -0.44);

    // Subtle vertical cabinet door seams on hanging oak upper cabinets
    const numDoors = 4;
    const doorStep = w / numDoors;
    for (let d = 1; d < numDoors; d++) {
      const seam = new THREE.Mesh(new THREE.BoxGeometry(0.010, 0.60, 0.012), anthraciteMat);
      seam.position.set(cx - w * 0.5 + d * doorStep, 2.22, -0.058);
      wetCounter.add(seam);
    }
    wetCounter.add(uCab, uLed, uWash);
  });

  // Grounding two-stage contact AO shadow under right counter
  addContactShadow(grp, 9.52, -0.60, 10.6, 1.28, -Math.PI / 2, 0.0046);
  addContactShadow(grp, 9.56, -0.60, 10.2, 0.92, -Math.PI / 2, 0.0052);

  // Minimalist Handleless Vertical Door Seams & Subtle Shadow-Gap Finger Pulls on Off-White Lower Counter
  const counterSeamGeo = new THREE.BoxGeometry(0.010, 0.78, 0.016);
  const counterFingerGapGeo = new THREE.BoxGeometry(cLen - 0.04, 0.018, 0.016);
  const fingerGap = new THREE.Mesh(counterFingerGapGeo, anthraciteMat);
  fingerGap.position.set(0, 0.89, 0.412);
  wetCounter.add(fingerGap);

  const seamPositions = [];
  for (let i = 1; i < 10; i++) {
    const cx = -cLen * 0.5 + i * (cLen / 10);
    seamPositions.push([cx, 0.50, 0.414]);
  }
  const counterDummy = new THREE.Object3D();
  const seamInstanced = new THREE.InstancedMesh(counterSeamGeo, columnConcreteMat, seamPositions.length);
  seamPositions.forEach(([x, y, z], idx) => {
    counterDummy.position.set(x, y, z);
    counterDummy.rotation.set(0, 0, 0);
    counterDummy.scale.set(1, 1, 1);
    counterDummy.updateMatrix();
    seamInstanced.setMatrixAt(idx, counterDummy.matrix);
  });
  seamInstanced.instanceMatrix.needsUpdate = true;
  wetCounter.add(seamInstanced);

  // 2 Recessed Stainless Sinks with Brushed-Chrome Architectural Gooseneck Faucets
  const sinkRimGeo = new THREE.BoxGeometry(0.74, 0.018, 0.52);
  const sinkBowlGeo = new THREE.BoxGeometry(0.62, 0.016, 0.40);
  const sinkStemGeo = new THREE.CylinderGeometry(0.015, 0.020, 0.34, 14);
  const sinkNeckGeo = new THREE.TorusGeometry(0.10, 0.013, 10, 20, Math.PI);
  const faucetSpoutGeo = new THREE.CylinderGeometry(0.011, 0.013, 0.05, 10);
  const towelBoxGeo = new THREE.BoxGeometry(0.28, 0.34, 0.12);

  [-2.8, 2.7].forEach((sx) => {
    const rim = new THREE.Mesh(sinkRimGeo, sinkSteelMat);
    rim.position.set(sx, 0.946, 0.02);
    const bowl = new THREE.Mesh(sinkBowlGeo, sinkInteriorMat);
    bowl.position.set(sx, 0.953, 0.02);

    const stem = new THREE.Mesh(sinkStemGeo, chromeFaucetMat);
    stem.position.set(sx, 1.11, -0.28);
    const neck = new THREE.Mesh(sinkNeckGeo, chromeFaucetMat);
    neck.rotation.y = Math.PI * 0.5;
    neck.position.set(sx, 1.28, -0.18);
    const spout = new THREE.Mesh(faucetSpoutGeo, chromeFaucetMat);
    spout.position.set(sx, 1.255, -0.08);

    const towelBox = new THREE.Mesh(towelBoxGeo, fallbackAlum);
    towelBox.position.set(sx + 0.62, 1.50, -0.40);
    wetCounter.add(rim, bowl, stem, neck, spout, towelBox);
  });

  // Wall-Mounted UV Lab Safety Goggles Cabinet (centered between right-wall sinks, y = 1.92)
  const gogglesCab = new THREE.Group();
  gogglesCab.position.set(-0.42, 1.92, -0.35);
  const gCabBody = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.80, 0.24), offWhiteCabMat);
  gCabBody.castShadow = true;
  const gCabDoorFrame = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.72, 0.025), slimFrameMat);
  gCabDoorFrame.position.set(0, -0.01, 0.125);
  const gCabGlass = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.64, 0.014), simpleGlassMat);
  gCabGlass.position.set(0, -0.01, 0.132);
  const gCabUvStrip = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.014, 0.014), uvStatusLedMat);
  gCabUvStrip.position.set(0, 0.34, 0.128);
  const gCabHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.14, 8), fallbackAlum);
  gCabHandle.position.set(0.27, -0.01, 0.148);
  gogglesCab.add(gCabBody, gCabDoorFrame, gCabGlass, gCabUvStrip, gCabHandle);

  // 3 interior storage shelves with neatly arrayed protective safety goggles silhouettes
  const gShelfGeo = new THREE.BoxGeometry(0.58, 0.012, 0.18);
  const goggleVisorGeo = new THREE.BoxGeometry(0.11, 0.042, 0.045);
  [-0.20, 0.0, 0.20].forEach((sy) => {
    const gShelf = new THREE.Mesh(gShelfGeo, fallbackAlum);
    gShelf.position.set(0, sy, 0.01);
    gogglesCab.add(gShelf);
    [-0.18, 0.0, 0.18].forEach((gx) => {
      const goggle = new THREE.Mesh(goggleVisorGeo, simpleGlassMat);
      goggle.position.set(gx, sy + 0.03, 0.03);
      gogglesCab.add(goggle);
    });
  });
  wetCounter.add(gogglesCab);

  // Green Emergency Eyewash / Lab Safety Plaque + Wall-Mounted Eyewash Bottle Cradle
  const safetyPlaqueFrame = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.60, 0.024), slimFrameMat);
  safetyPlaqueFrame.position.set(0.44, 1.98, -0.452);
  const safetyPlaqueFace = new THREE.Mesh(
    new THREE.PlaneGeometry(0.42, 0.56),
    new THREE.MeshStandardMaterial({ map: safetyPlaqueTex, roughness: 0.38, metalness: 0.05 })
  );
  safetyPlaqueFace.position.set(0.44, 1.98, -0.438);
  const eyewashCradle = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.09, 0.11), safetyGreenMat);
  eyewashCradle.position.set(0.44, 1.54, -0.40);
  const eyewashBottleGeo = new THREE.CylinderGeometry(0.036, 0.038, 0.21, 12);
  const eyewashCupGeo = new THREE.ConeGeometry(0.032, 0.045, 12);
  [-0.075, 0.075].forEach((ex) => {
    const eBottle = new THREE.Mesh(eyewashBottleGeo, firstAidCabMat);
    eBottle.position.set(0.44 + ex, 1.62, -0.39);
    const eCup = new THREE.Mesh(eyewashCupGeo, safetyGreenMat);
    eCup.rotation.x = Math.PI;
    eCup.position.set(0.44 + ex, 1.745, -0.39);
    wetCounter.add(eBottle, eCup);
  });
  wetCounter.add(safetyPlaqueFrame, safetyPlaqueFace, eyewashCradle);

  // Borosilicate Reagent Bottles & Glassware on Right Counter
  const reagentShortGeo = new THREE.CylinderGeometry(0.062, 0.072, 0.22, 14);
  const reagentTallGeo = new THREE.CylinderGeometry(0.062, 0.072, 0.29, 14);
  const reagentFluidGeo = new THREE.CylinderGeometry(0.054, 0.064, 0.13, 14);
  const reagentCapGeo = new THREE.CylinderGeometry(0.026, 0.026, 0.032, 10);

  [-4.6, -4.25, -1.25, -0.92, 0.90, 4.35, 4.70].forEach((bx, idx) => {
    const liq = idx % 3 === 0 ? amberLiqMat : (idx % 3 === 1 ? blueLiqMat : tealLiqMat);
    const isTall = idx % 2 === 1;
    const bottle = new THREE.Mesh(isTall ? reagentTallGeo : reagentShortGeo, simpleGlassMat);
    bottle.position.set(bx, 1.06 + (isTall ? 0.035 : 0), -0.12);
    const fluid = new THREE.Mesh(reagentFluidGeo, liq);
    fluid.position.set(bx, 1.015, -0.12);
    const cap = new THREE.Mesh(reagentCapGeo, anthraciteMat);
    cap.position.set(bx, 1.19 + (isTall ? 0.07 : 0), -0.12);
    wetCounter.add(bottle, fluid, cap);
  });
  grp.add(wetCounter);

  // 4 Sleek Modern Matte-Black Steel + Charcoal Lab Stools tucked neatly beside right-wall wet counter
  const stoolGeos = {
    seatGeo: new THREE.CylinderGeometry(0.185, 0.175, 0.055, 24),
    underPanGeo: new THREE.CylinderGeometry(0.14, 0.12, 0.025, 18),
    legGeo: new THREE.CylinderGeometry(0.011, 0.009, 0.61, 10),
    capGeo: new THREE.CylinderGeometry(0.013, 0.015, 0.024, 10),
    footRingGeo: new THREE.TorusGeometry(0.165, 0.009, 10, 28)
  };
  [-4.4, -1.9, 0.6, 3.0].forEach((sz) => {
    const stool = buildModernLabStool(THREE, stoolGeos, {
      seatMat: stoolSeatMat,
      steelMat: mullionBlackMat,
      rubberMat
    });
    stool.position.set(8.55, 0, sz);
    grp.add(stool);
    addCircularContactShadow(grp, 8.55, sz, 0.56, 0.005);
  });

  // 2 Tall Warm-LED Illuminated Glass-Door Dark-Steel & Oak Apparatus Showcase Cabinets (z = -7.65, +6.35)
  const cabW = 1.84;
  const cabH = 2.46;
  const cabD = 0.56;
  const cabDoorH = cabH - 0.24;
  const cabDoorW = (cabW - 0.10) * 0.5;
  const sharedCabGeos = {
    backPanelGeo: new THREE.BoxGeometry(cabW - 0.06, cabH - 0.06, 0.03),
    sideStileGeo: new THREE.BoxGeometry(0.05, cabH, cabD),
    plinthGeo: new THREE.BoxGeometry(cabW, 0.14, cabD),
    corniceGeo: new THREE.BoxGeometry(cabW + 0.04, 0.09, cabD + 0.03),
    shelfGeo: new THREE.BoxGeometry(cabW - 0.10, 0.016, cabD - 0.08),
    shelfTrimGeo: new THREE.BoxGeometry(cabW - 0.10, 0.024, 0.02),
    ledStripGeo: new THREE.BoxGeometry(cabW - 0.18, 0.014, 0.022),
    vertLedBarGeo: new THREE.BoxGeometry(0.014, cabH - 0.28, 0.014),
    coreCapGeo: new THREE.CylinderGeometry(0.084, 0.088, 0.044, 20),
    coreRingGeo: new THREE.TorusGeometry(0.079, 0.0065, 8, 24),
    balBaseGeo: new THREE.BoxGeometry(0.36, 0.03, 0.16),
    balPostGeo: new THREE.CylinderGeometry(0.014, 0.02, 0.30, 12),
    balBeamGeo: new THREE.BoxGeometry(0.34, 0.018, 0.022),
    balPanGeo: new THREE.CylinderGeometry(0.065, 0.055, 0.014, 14),
    balStemGeo: new THREE.CylinderGeometry(0.004, 0.004, 0.20, 6),
    weightBoxGeo: new THREE.BoxGeometry(0.24, 0.06, 0.14),
    weightCylGeos: [
      new THREE.CylinderGeometry(0.022, 0.022, 0.05, 12),
      new THREE.CylinderGeometry(0.022, 0.022, 0.065, 12),
      new THREE.CylinderGeometry(0.022, 0.022, 0.08, 12)
    ],
    coilBaseGeo: new THREE.BoxGeometry(0.30, 0.03, 0.18),
    coilGeo: new THREE.CylinderGeometry(0.075, 0.075, 0.20, 18),
    prismGeos: [
      new THREE.CylinderGeometry(0.065, 0.065, 0.16, 3),
      new THREE.CylinderGeometry(0.065, 0.065, 0.20, 3)
    ],
    galvBoxGeo: new THREE.BoxGeometry(0.22, 0.22, 0.14),
    galvDialGeo: new THREE.CircleGeometry(0.072, 16),
    flaskConeGeo: new THREE.CylinderGeometry(0.032, 0.09, 0.24, 16),
    flaskFillGeo: new THREE.CylinderGeometry(0.062, 0.084, 0.10, 16),
    gradCylGeo: new THREE.CylinderGeometry(0.032, 0.032, 0.34, 14),
    gradBaseGeo: new THREE.CylinderGeometry(0.06, 0.06, 0.015, 6),
    cathodeTubeGeo: new THREE.CylinderGeometry(0.045, 0.045, 0.48, 16),
    cradleGeo: new THREE.BoxGeometry(0.03, 0.11, 0.12),
    doorGlassGeo: new THREE.BoxGeometry(cabDoorW - 0.06, cabDoorH - 0.06, 0.012),
    doorRailGeo: new THREE.BoxGeometry(cabDoorW, 0.036, 0.026),
    doorStileGeo: new THREE.BoxGeometry(0.036, cabDoorH, 0.026),
    doorHandleGeo: new THREE.CylinderGeometry(0.008, 0.008, 0.24, 8)
  };

  const plasmaCores = [];
  [-7.35, 6.35].forEach((cz) => {
    const cab = buildApparatusCabinet(THREE, sharedCabGeos, {
      oakMat,
      frameMat: mullionBlackMat,
      lightBackMat: oakMat,
      brassMat: fallbackBrass,
      copperMat,
      aluminumMat: fallbackAlum,
      glassMat: fallbackGlass,
      simpleGlassMat,
      blueLiqMat,
      amberLiqMat,
      steelMat: slimFrameMat,
      galvDialMat,
      warmLedMat: warmAccentLedMat
    });
    cab.position.set(9.74, 0, cz);
    cab.rotation.y = -Math.PI / 2;
    grp.add(cab);
    addContactShadow(grp, 9.70, cz, 2.0, 0.85, -Math.PI / 2);
  });

  // ============================================================================
  // H. MINIMALIST NORDIC TEACHER DEMONSTRATION ISLAND (z = -6.35)
  //    Warm honey-oak vertical-slat cabinet island topped with a crisp honed
  //    charcoal-slate countertop (#252930), brushed-bronze shadow-gap reveal,
  //    dark recessed toe-kick, benchtop physics apparatus & FİZ lab robot
  // ============================================================================
  const podium = new THREE.Group();
  podium.position.set(0, 0, -6.35);

  // Two-stage Baked Contact AO shadow grounding the teacher demonstration island
  addContactShadow(grp, 0, -6.35, 3.82, 1.68, 0, 0.0045);
  addContactShadow(grp, 0, -6.35, 3.08, 1.06, 0, 0.0052);

  const tDesk = new THREE.Group();

  // Dark recessed matte-charcoal toe-kick plinth
  const tBasePlinth = new THREE.Mesh(new THREE.BoxGeometry(2.96, 0.10, 0.92), charcoalSlateTopMat);
  tBasePlinth.position.set(0, 0.05, 0);
  tBasePlinth.receiveShadow = true;

  // Minimalist warm honey-oak vertical-slat cabinet island body
  const tBodyCore = new THREE.Mesh(new THREE.BoxGeometry(3.08, 0.79, 1.02), oakSlatDeskMat);
  tBodyCore.position.set(0, 0.495, 0);
  tBodyCore.castShadow = true;
  tBodyCore.receiveShadow = true;

  // Clean warm honey-oak end-cap trim panels on left & right sides
  [-1.545, 1.545].forEach((sx) => {
    const endCap = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.79, 1.03), oakMat);
    endCap.position.set(sx, 0.495, 0);
    endCap.castShadow = true;
    tDesk.add(endCap);
  });

  // Recessed dark-bronze architectural shadow-gap collar beneath the slate countertop
  const tShadowReveal = new THREE.Mesh(new THREE.BoxGeometry(3.04, 0.014, 0.99), brushedBronzeMat);
  tShadowReveal.position.set(0, 0.896, 0);

  // Crisp honed charcoal-slate architectural countertop (#252930, top surface at y = 0.952)
  const tTop = new THREE.Mesh(new THREE.BoxGeometry(3.22, 0.052, 1.14), charcoalSlateTopMat);
  tTop.position.set(0, 0.926, 0);
  tTop.castShadow = true;
  tTop.receiveShadow = true;

  tDesk.add(tBasePlinth, tBodyCore, tShadowReveal, tTop);

  // Recessed Power / Data Dock flush-mounted in matte charcoal-slate countertop
  const dockBezel = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.010, 0.12), mullionBlackMat);
  dockBezel.position.set(-0.18, 0.954, -0.34);
  tDesk.add(dockBezel);

  // Authentic Benchtop Demo Apparatus on Teacher Demonstration Island:
  // 1) Digital Benchtop Oscilloscope + Dual DC PSU (left side)
  const scope = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.22, 0.22), slimFrameMat);
  scope.position.set(-1.10, 1.06, 0.04);
  scope.rotation.y = 0.14;
  scope.castShadow = true;
  const scopeFace = new THREE.Mesh(
    new THREE.PlaneGeometry(0.35, 0.19),
    new THREE.MeshStandardMaterial({
      map: scopeTex,
      emissiveMap: scopeTex,
      emissive: 0xffffff,
      emissiveIntensity: 0.42,
      roughness: 0.25
    })
  );
  scopeFace.position.set(-1.10 + Math.sin(0.14) * 0.112, 1.06, 0.04 + Math.cos(0.14) * 0.112);
  scopeFace.rotation.y = 0.14;
  tDesk.add(scope, scopeFace);

  const psu = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.20, 0.26), slimFrameMat);
  psu.position.set(-0.62, 1.05, 0.08);
  psu.castShadow = true;
  const psuFace = new THREE.Mesh(
    new THREE.PlaneGeometry(0.36, 0.18),
    new THREE.MeshStandardMaterial({
      map: psuTex,
      emissiveMap: psuTex,
      emissive: 0xffffff,
      emissiveIntensity: 0.34,
      roughness: 0.35
    })
  );
  psuFace.position.set(-0.62, 1.05, 0.212);
  tDesk.add(psu, psuFace);

  // 2) Precision Optical Rail + Laser Emitter + Crystal Prism (right side)
  const optTrack = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.026, 0.10), fallbackAlum);
  optTrack.position.set(0.92, 0.964, 0.08);
  const optPrism = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.062, 0.14, 3), simpleGlassMat);
  optPrism.position.set(0.94, 1.05, 0.08);
  const laserBlock = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.072, 0.072), mullionBlackMat);
  laserBlock.position.set(0.62, 1.014, 0.08);
  const lensRing = new THREE.Mesh(new THREE.TorusGeometry(0.052, 0.008, 10, 20), mullionBlackMat);
  lensRing.rotation.y = Math.PI / 2;
  lensRing.position.set(1.20, 1.052, 0.08);
  tDesk.add(optTrack, optPrism, laserBlock, lensRing);

  podium.add(tDesk);

  // Sleek Modern Ergonomic Teacher Lab Chair neatly tucked to the side behind island
  const tChair = new THREE.Group();
  tChair.position.set(1.12, 0, -0.78);
  tChair.rotation.y = -0.45;
  addCircularContactShadow(grp, 1.12, -6.35 - 0.78, 0.82, 0.005);
  const chairHub = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.34, 12), mullionBlackMat);
  chairHub.position.y = 0.24;
  tChair.add(chairHub);
  const tChairArmGeo = new THREE.BoxGeometry(0.036, 0.028, 0.30);
  const tChairCasterGeo = new THREE.CylinderGeometry(0.024, 0.024, 0.024, 10);
  for (let k = 0; k < 5; k++) {
    const a = (k / 5) * Math.PI * 2;
    const arm = new THREE.Mesh(tChairArmGeo, mullionBlackMat);
    arm.position.set(Math.sin(a) * 0.15, 0.06, Math.cos(a) * 0.15);
    arm.rotation.y = a;
    const caster = new THREE.Mesh(tChairCasterGeo, rubberMat);
    caster.rotation.z = Math.PI / 2;
    caster.position.set(Math.sin(a) * 0.28, 0.024, Math.cos(a) * 0.28);
    tChair.add(arm, caster);
  }
  const tSeat = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.055, 0.46), stoolSeatMat);
  tSeat.position.y = 0.44;
  tSeat.castShadow = true;
  const tBack = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.52, 0.042), stoolSeatMat);
  tBack.position.set(0, 0.75, -0.22);
  tBack.rotation.x = -0.10;
  tBack.castShadow = true;
  tChair.add(tSeat, tBack);
  const tArmrestGeo = new THREE.BoxGeometry(0.045, 0.028, 0.28);
  const tArmPostGeo = new THREE.BoxGeometry(0.028, 0.18, 0.036);
  [-0.26, 0.26].forEach((ax) => {
    const armrest = new THREE.Mesh(tArmrestGeo, anthraciteMat);
    armrest.position.set(ax, 0.62, 0.02);
    const armPost = new THREE.Mesh(tArmPostGeo, mullionBlackMat);
    armPost.position.set(ax, 0.53, 0);
    tChair.add(armrest, armPost);
  });
  podium.add(tChair);
  grp.add(podium);

  // ============================================================================
  // H2. INDUSTRIAL DESKTOP LAB ASSISTANT ROBOT "FİZ" (x = 0, y = 0.952, z = -6.22)
  //     Precision-crafted satin pearl-ceramic aluminum + warm oiled honey-oak +
  //     machined brass + pine-teal laboratory robot seated flush on the slate
  //     teacher desk with clean contact AO, beveled housing, glossy optical glass
  //     visor, chest calibration plate, micro status LEDs & articulated arms.
  // ============================================================================
  const holoShaderMats = [];
  const holoEmitterRings = [];
  const holoParticles = null;
  const holoParticlePhases = null;
  const holoAtomGroup = null;
  const atomNucleus = null;
  const holoAtomOrbits = [];
  const holoTeacherScanRing = null;

  // High-craft OLED Oscilloscope Visor Face Canvas (512x256)
  const fizFaceCanvas = document.createElement('canvas');
  fizFaceCanvas.width = 512;
  fizFaceCanvas.height = 256;
  const fctx = fizFaceCanvas.getContext('2d');
  const faceBg = fctx.createRadialGradient(256, 128, 24, 256, 128, 290);
  faceBg.addColorStop(0, '#131b1a');
  faceBg.addColorStop(1, '#090e0e');
  fctx.fillStyle = faceBg;
  fctx.fillRect(0, 0, 512, 256);

  // Precision oscilloscope graticule
  fctx.strokeStyle = 'rgba(45, 212, 191, 0.12)';
  fctx.lineWidth = 1;
  for (let gx = 32; gx < 512; gx += 32) { fctx.beginPath(); fctx.moveTo(gx, 0); fctx.lineTo(gx, 256); fctx.stroke(); }
  for (let gy = 32; gy < 256; gy += 32) { fctx.beginPath(); fctx.moveTo(0, gy); fctx.lineTo(512, gy); fctx.stroke(); }

  // Soft eye glow aura + crisp rounded OLED eyes
  [158, 354].forEach((ex) => {
    const eg = fctx.createRadialGradient(ex, 100, 12, ex, 100, 56);
    eg.addColorStop(0, 'rgba(45, 212, 191, 0.28)');
    eg.addColorStop(1, 'rgba(45, 212, 191, 0)');
    fctx.fillStyle = eg;
    fctx.fillRect(ex - 56, 44, 112, 112);
  });
  fctx.fillStyle = '#2dd4bf';
  drawRoundedRect(fctx, 120, 68, 76, 62, 22); fctx.fill();
  drawRoundedRect(fctx, 316, 68, 76, 62, 22); fctx.fill();
  // Specular catchlight dots inside eyes
  fctx.fillStyle = '#ebfffc';
  fctx.beginPath(); fctx.arc(144, 86, 9, 0, Math.PI * 2); fctx.fill();
  fctx.beginPath(); fctx.arc(340, 86, 9, 0, Math.PI * 2); fctx.fill();
  fctx.fillStyle = 'rgba(235, 255, 252, 0.55)';
  fctx.beginPath(); fctx.arc(166, 106, 4, 0, Math.PI * 2); fctx.fill();
  fctx.beginPath(); fctx.arc(362, 106, 4, 0, Math.PI * 2); fctx.fill();

  // Subtle harmonic voice-wave smile
  fctx.strokeStyle = '#2dd4bf';
  fctx.lineWidth = 5.5;
  fctx.lineCap = 'round';
  fctx.beginPath();
  for (let px = 190; px <= 322; px += 3) {
    const u = (px - 256) / 66;
    const py = 174 + (1 - u * u) * 16 + Math.sin(u * Math.PI * 2) * 2.5;
    if (px === 190) fctx.moveTo(px, py); else fctx.lineTo(px, py);
  }
  fctx.stroke();

  // Micro HUD status header & footer
  fctx.fillStyle = 'rgba(191, 183, 170, 0.72)';
  fctx.font = '600 14px "JetBrains Mono", monospace';
  fctx.textAlign = 'left';
  fctx.fillText('LAB · READY', 24, 28);
  fctx.textAlign = 'right';
  fctx.fillText('22.4 °C', 488, 28);
  fctx.font = '600 17px "JetBrains Mono", monospace';
  fctx.textAlign = 'center';
  fctx.fillText('FİZ · LAB ASİSTANI', 256, 232);

  // Subtle horizontal OLED micro-scanlines
  fctx.fillStyle = 'rgba(0, 0, 0, 0.14)';
  for (let y = 0; y < 256; y += 4) {
    fctx.fillRect(0, y, 512, 1);
  }

  const fizFaceTex = configureTexture(THREE, new THREE.CanvasTexture(fizFaceCanvas), {
    repeatX: 1, repeatY: 1, srgb: true, anisotropy: maxAniso
  });
  const fizChestPlateTex = createFizChestPlateTexture(THREE, maxAniso);

  // Industrial Multi-Material PBR Set for FİZ
  const fizBodyMat = new THREE.MeshPhysicalMaterial({
    color: 0xe8e3d9,
    roughness: 0.28,
    metalness: 0.34,
    clearcoat: 0.26,
    clearcoatRoughness: 0.26,
    envMapIntensity: 0.95
  });
  const fizTealMat = new THREE.MeshPhysicalMaterial({
    color: 0x0f766e,
    roughness: 0.34,
    metalness: 0.22,
    clearcoat: 0.18,
    clearcoatRoughness: 0.34,
    envMapIntensity: 0.80
  });
  const fizDarkMat = new THREE.MeshStandardMaterial({
    color: 0x1d2025,
    roughness: 0.42,
    metalness: 0.52,
    envMapIntensity: 0.92
  });
  const fizVisorMat = new THREE.MeshStandardMaterial({
    map: fizFaceTex,
    emissiveMap: fizFaceTex,
    emissive: 0xffffff,
    emissiveIntensity: 0.68,
    roughness: 0.14,
    metalness: 0.08
  });
  const fizVisorGlassMat = new THREE.MeshPhysicalMaterial({
    color: 0xe6f6f8,
    transparent: true,
    opacity: 0.22,
    roughness: 0.05,
    metalness: 0.08,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    reflectivity: 0.96,
    envMapIntensity: 1.55,
    depthWrite: false
  });
  const fizChestPlateMat = new THREE.MeshStandardMaterial({
    map: fizChestPlateTex,
    roughness: 0.36,
    metalness: 0.62,
    envMapIntensity: 0.95
  });
  const fizLedGreenMat = new THREE.MeshStandardMaterial({
    color: 0x22c55e, emissive: 0x22c55e, emissiveIntensity: 1.35, roughness: 0.2
  });
  const fizLedAmberMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b, emissive: 0xf59e0b, emissiveIntensity: 1.15, roughness: 0.2
  });
  const fizLedTealMat = new THREE.MeshStandardMaterial({
    color: 0x2dd4bf, emissive: 0x2dd4bf, emissiveIntensity: 1.25, roughness: 0.2
  });

  // Helper: Rounded Rectangle THREE.Shape centered at (0, 0) for CNC-beveled industrial housings
  const makeRoundedRectShape = (w, h, r) => {
    const s = new THREE.Shape();
    const hw = w * 0.5;
    const hh = h * 0.5;
    const rad = Math.min(r, hw, hh);
    s.moveTo(-hw + rad, -hh);
    s.lineTo(hw - rad, -hh);
    s.quadraticCurveTo(hw, -hh, hw, -hh + rad);
    s.lineTo(hw, hh - rad);
    s.quadraticCurveTo(hw, hh, hw - rad, hh);
    s.lineTo(-hw + rad, hh);
    s.quadraticCurveTo(-hw, hh, -hw, hh - rad);
    s.lineTo(-hw, -hh + rad);
    s.quadraticCurveTo(-hw, -hh, -hw + rad, -hh);
    return s;
  };

  // Seated cleanly flush on top of teacher slate countertop (y = 0.952)
  const holoTeacherGroup = new THREE.Group();
  holoTeacherGroup.position.set(-0.32, 0.952, -6.22);

  // 1) Clean circular contact shadow directly on the charcoal-slate countertop
  addCircularContactShadow(holoTeacherGroup, 0, 0, 0.68, 0.002);

  // 2) Precision Machined Honey-Oak & Brass Calibration Dock
  const fizRubberPad = new THREE.Mesh(new THREE.CylinderGeometry(0.246, 0.256, 0.008, 36), rubberMat);
  fizRubberPad.position.y = 0.004;

  const dockProfile = [
    new THREE.Vector2(0.0, 0.008),
    new THREE.Vector2(0.252, 0.008),
    new THREE.Vector2(0.252, 0.032),
    new THREE.Vector2(0.242, 0.040),
    new THREE.Vector2(0.0, 0.040)
  ];
  const fizDockOak = new THREE.Mesh(new THREE.LatheGeometry(dockProfile, 40), oakMat);
  fizDockOak.castShadow = true;
  fizDockOak.receiveShadow = true;

  const fizDockBrass = new THREE.Mesh(new THREE.TorusGeometry(0.228, 0.007, 14, 42), fallbackBrass);
  fizDockBrass.rotation.x = Math.PI / 2;
  fizDockBrass.position.y = 0.041;

  const dockPinGeo = new THREE.CylinderGeometry(0.007, 0.007, 0.006, 12);
  [Math.PI * 0.25, Math.PI * 0.75, Math.PI * 1.25, Math.PI * 1.75].forEach((ang) => {
    const pin = new THREE.Mesh(dockPinGeo, fallbackBrass);
    pin.position.set(Math.cos(ang) * 0.195, 0.042, Math.sin(ang) * 0.195);
    holoTeacherGroup.add(pin);
  });

  // Subtle front dock power status micro-LED
  const dockLedBezel = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.008, 12), fizDarkMat);
  dockLedBezel.rotation.x = Math.PI / 2;
  dockLedBezel.position.set(0, 0.024, 0.250);
  const dockLedDot = new THREE.Mesh(new THREE.SphereGeometry(0.0048, 10, 10), fizLedGreenMat);
  dockLedDot.position.set(0, 0.024, 0.254);

  holoTeacherGroup.add(fizRubberPad, fizDockOak, fizDockBrass, dockLedBezel, dockLedDot);

  // 3) Ribbed Waist Actuator Pedestal & Machined Brass Bearing Collar
  const fizPedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.100, 0.140, 0.115, 32), fizDarkMat);
  fizPedestal.position.y = 0.098;
  fizPedestal.castShadow = true;
  const waistFlangeA = new THREE.Mesh(new THREE.TorusGeometry(0.126, 0.007, 10, 32), fizDarkMat);
  waistFlangeA.rotation.x = Math.PI / 2;
  waistFlangeA.position.y = 0.072;
  const waistFlangeB = new THREE.Mesh(new THREE.TorusGeometry(0.112, 0.007, 10, 32), fizDarkMat);
  waistFlangeB.rotation.x = Math.PI / 2;
  waistFlangeB.position.y = 0.112;
  const waistBearing = new THREE.Mesh(new THREE.TorusGeometry(0.106, 0.008, 12, 36), fallbackBrass);
  waistBearing.rotation.x = Math.PI / 2;
  waistBearing.position.y = 0.156;
  holoTeacherGroup.add(fizPedestal, waistFlangeA, waistFlangeB, waistBearing);

  // 4) Sculpted Smooth Chamfered Lathe Torso + Pine-Teal Band + Front Calibration Plate
  const torsoProfile = [
    new THREE.Vector2(0.000, 0.155),
    new THREE.Vector2(0.098, 0.155),
    new THREE.Vector2(0.132, 0.168),
    new THREE.Vector2(0.156, 0.210),
    new THREE.Vector2(0.184, 0.305),
    new THREE.Vector2(0.193, 0.392),
    new THREE.Vector2(0.185, 0.458),
    new THREE.Vector2(0.156, 0.492),
    new THREE.Vector2(0.094, 0.504),
    new THREE.Vector2(0.000, 0.504)
  ];
  const fizTorso = new THREE.Mesh(new THREE.LatheGeometry(torsoProfile, 40), fizBodyMat);
  fizTorso.castShadow = true;
  fizTorso.receiveShadow = true;

  const fizChestBand = new THREE.Mesh(new THREE.CylinderGeometry(0.204, 0.194, 0.082, 36), fizTealMat);
  fizChestBand.position.y = 0.365;
  const chestFilletTop = new THREE.Mesh(new THREE.TorusGeometry(0.204, 0.004, 10, 36), fallbackAlum);
  chestFilletTop.rotation.x = Math.PI / 2;
  chestFilletTop.position.y = 0.406;
  const chestFilletBot = new THREE.Mesh(new THREE.TorusGeometry(0.194, 0.004, 10, 36), fallbackAlum);
  chestFilletBot.rotation.x = Math.PI / 2;
  chestFilletBot.position.y = 0.324;

  // Front Chest Calibration Plate + Machined Bezel + 3 Physical Micro Status LEDs
  const chestPlateBezel = new THREE.Mesh(new THREE.BoxGeometry(0.148, 0.086, 0.016), fizDarkMat);
  chestPlateBezel.position.set(0, 0.365, 0.190);
  const chestPlateFace = new THREE.Mesh(new THREE.PlaneGeometry(0.134, 0.074), fizChestPlateMat);
  chestPlateFace.position.set(0, 0.365, 0.199);

  const ledGeo = new THREE.SphereGeometry(0.0052, 10, 10);
  const ledCollarGeo = new THREE.CylinderGeometry(0.0075, 0.0075, 0.006, 12);
  [
    { x: -0.032, mat: fizLedGreenMat },
    { x: 0.000, mat: fizLedAmberMat },
    { x: 0.032, mat: fizLedTealMat }
  ].forEach(({ x, mat }) => {
    const collar = new THREE.Mesh(ledCollarGeo, fizDarkMat);
    collar.rotation.x = Math.PI / 2;
    collar.position.set(x, 0.296, 0.181);
    const led = new THREE.Mesh(ledGeo, mat);
    led.position.set(x, 0.296, 0.185);
    holoTeacherGroup.add(collar, led);
  });

  // Subtle industrial cooling louver vents on lower side torso
  const ventGeo = new THREE.BoxGeometry(0.010, 0.008, 0.072);
  [-1, 1].forEach((side) => {
    [0.235, 0.256, 0.277].forEach((vy) => {
      const vent = new THREE.Mesh(ventGeo, fizDarkMat);
      vent.position.set(side * 0.166, vy, -0.01);
      holoTeacherGroup.add(vent);
    });
  });

  // Multi-Axis Neck Gimbal & Dual Hydraulic Struts
  const fizNeck = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.066, 0.068, 24), fizDarkMat);
  fizNeck.position.y = 0.534;
  const neckBrassRing = new THREE.Mesh(new THREE.TorusGeometry(0.066, 0.007, 10, 28), fallbackBrass);
  neckBrassRing.rotation.x = Math.PI / 2;
  neckBrassRing.position.y = 0.512;
  const neckStrutGeo = new THREE.CylinderGeometry(0.007, 0.007, 0.058, 10);
  [-0.062, 0.062].forEach((nx) => {
    const strut = new THREE.Mesh(neckStrutGeo, fallbackAlum);
    strut.position.set(nx, 0.532, 0.006);
    strut.rotation.z = nx > 0 ? 0.14 : -0.14;
    holoTeacherGroup.add(strut);
  });

  holoTeacherGroup.add(fizTorso, fizChestBand, chestFilletTop, chestFilletBot, chestPlateBezel, chestPlateFace, fizNeck, neckBrassRing);

  // 5) CNC-Beveled Rounded Industrial Head + Optical Glass Visor + Acoustic Ear Pods + Calibration Antenna
  const holoHeadGroup = new THREE.Group();
  holoHeadGroup.position.set(0, 0.672, 0);

  const headShape = makeRoundedRectShape(0.345, 0.212, 0.050);
  const headShellGeo = new THREE.ExtrudeGeometry(headShape, {
    depth: 0.206,
    bevelEnabled: true,
    bevelThickness: 0.022,
    bevelSize: 0.020,
    bevelSegments: 6,
    curveSegments: 16
  });
  headShellGeo.center();
  const fizHeadShell = new THREE.Mesh(headShellGeo, fizBodyMat);
  fizHeadShell.castShadow = true;
  fizHeadShell.receiveShadow = true;

  // Recessed pine-teal top crest band & subtle forehead optical sensor lens
  const topBandShape = makeRoundedRectShape(0.275, 0.155, 0.032);
  const topBandGeo = new THREE.ExtrudeGeometry(topBandShape, {
    depth: 0.016,
    bevelEnabled: true,
    bevelThickness: 0.004,
    bevelSize: 0.004,
    bevelSegments: 3,
    curveSegments: 12
  });
  topBandGeo.center();
  const fizHeadTopBand = new THREE.Mesh(topBandGeo, fizTealMat);
  fizHeadTopBand.rotation.x = Math.PI / 2;
  fizHeadTopBand.position.y = 0.125;

  const camRing = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.013, 0.008, 16), fizDarkMat);
  camRing.rotation.x = Math.PI / 2;
  camRing.position.set(0, 0.098, 0.124);
  const camLens = new THREE.Mesh(new THREE.SphereGeometry(0.0085, 12, 12), fizVisorGlassMat);
  camLens.position.set(0, 0.098, 0.127);

  // Recessed dark-anodized visor bezel + OLED oscilloscope display + glossy clearcoat glass cover
  const bezelShape = makeRoundedRectShape(0.325, 0.168, 0.028);
  const bezelGeo = new THREE.ExtrudeGeometry(bezelShape, {
    depth: 0.014,
    bevelEnabled: true,
    bevelThickness: 0.005,
    bevelSize: 0.005,
    bevelSegments: 3,
    curveSegments: 12
  });
  bezelGeo.center();
  const fizVisorBezel = new THREE.Mesh(bezelGeo, fizDarkMat);
  fizVisorBezel.position.set(0, -0.006, 0.120);

  const fizVisorScreen = new THREE.Mesh(new THREE.PlaneGeometry(0.304, 0.148), fizVisorMat);
  fizVisorScreen.position.set(0, -0.006, 0.135);

  const fizVisorGlass = new THREE.Mesh(new THREE.PlaneGeometry(0.312, 0.154), fizVisorGlassMat);
  fizVisorGlass.position.set(0, -0.006, 0.138);

  // Detailed Acoustic Ear Pods (stepped aluminum drum + brass ring + dark grille)
  const buildEarPod = (side) => {
    const pod = new THREE.Group();
    pod.position.set(side * 0.198, -0.004, 0);
    const outerDrum = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.056, 0.024, 24), fizDarkMat);
    outerDrum.rotation.z = Math.PI / 2;
    const brassRing = new THREE.Mesh(new THREE.TorusGeometry(0.044, 0.0065, 10, 28), fallbackBrass);
    brassRing.rotation.y = Math.PI / 2;
    brassRing.position.x = side * 0.012;
    const innerCap = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.038, 0.014, 20), fallbackAlum);
    innerCap.rotation.z = Math.PI / 2;
    innerCap.position.x = side * 0.014;
    const earLed = new THREE.Mesh(new THREE.SphereGeometry(0.0045, 8, 8), fizLedTealMat);
    earLed.position.set(side * 0.021, 0.022, 0.014);
    pod.add(outerDrum, brassRing, innerCap, earLed);
    return pod;
  };
  const fizEarL = buildEarPod(-1);
  const fizEarR = buildEarPod(1);

  // Precision Brass Calibration Antenna (stepped base nut, coil spring rings, dual-tone tip)
  const antGroup = new THREE.Group();
  antGroup.position.set(0.095, 0.128, -0.02);
  const antBaseNut = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.022, 0.016, 6), fallbackBrass);
  antBaseNut.position.y = 0.008;
  const fizAntStem = new THREE.Mesh(new THREE.CylinderGeometry(0.0055, 0.0095, 0.122, 14), fallbackBrass);
  fizAntStem.position.y = 0.072;
  const antCoilGeo = new THREE.TorusGeometry(0.0115, 0.0024, 8, 18);
  [0.026, 0.034, 0.042].forEach((cy) => {
    const coilRing = new THREE.Mesh(antCoilGeo, fallbackBrass);
    coilRing.rotation.x = Math.PI / 2;
    coilRing.position.y = cy;
    antGroup.add(coilRing);
  });
  const fizAntTip = new THREE.Mesh(new THREE.SphereGeometry(0.021, 16, 16), fizTealMat);
  fizAntTip.position.y = 0.138;
  const antTipRing = new THREE.Mesh(new THREE.TorusGeometry(0.019, 0.003, 8, 20), fallbackBrass);
  antTipRing.rotation.x = Math.PI / 2;
  antTipRing.position.y = 0.134;
  antGroup.add(antBaseNut, fizAntStem, fizAntTip, antTipRing);

  holoHeadGroup.add(
    fizHeadShell, fizHeadTopBand, camRing, camLens,
    fizVisorBezel, fizVisorScreen, fizVisorGlass,
    fizEarL, fizEarR, antGroup
  );
  holoTeacherGroup.add(holoHeadGroup);

  // 6) Articulated Multi-Joint Industrial Arms (Shoulder Socket, Upper Arm, Elbow Hinge, Forearm, 2-Finger Gripper)
  const buildFizArm = (side, forearmTiltX) => {
    const armGrp = new THREE.Group();
    armGrp.position.set(side * 0.228, 0.405, 0);

    // Shoulder socket collar + pine-teal spherical shoulder housing + brass lateral bolt cap
    const socket = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.046, 0.030, 20), fizDarkMat);
    socket.rotation.z = Math.PI / 2;
    socket.position.x = -side * 0.028;

    const shoulderBall = new THREE.Mesh(new THREE.SphereGeometry(0.045, 18, 16), fizTealMat);
    shoulderBall.castShadow = true;

    const shoulderBolt = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.012, 16), fallbackBrass);
    shoulderBolt.rotation.z = Math.PI / 2;
    shoulderBolt.position.x = side * 0.042;

    // Upper arm segment
    const upperArm = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.022, 0.112, 16), fizBodyMat);
    upperArm.position.set(side * 0.012, -0.068, 0.014);
    upperArm.rotation.x = -0.22;
    upperArm.rotation.z = side * 0.10;
    upperArm.castShadow = true;

    // Detailed elbow hinge drum + brass side pivot caps
    const elbowGroup = new THREE.Group();
    elbowGroup.position.set(side * 0.018, -0.122, 0.028);
    elbowGroup.rotation.x = forearmTiltX;

    const elbowDrum = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.048, 18), fizDarkMat);
    elbowDrum.rotation.z = Math.PI / 2;
    const elbowCapOut = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.054, 16), fallbackBrass);
    elbowCapOut.rotation.z = Math.PI / 2;

    // Tapered forearm cuff + pine-teal accent band + dark wrist collar
    const forearm = new THREE.Mesh(new THREE.CylinderGeometry(0.023, 0.019, 0.098, 16), fizBodyMat);
    forearm.position.set(0, -0.058, 0);
    forearm.castShadow = true;

    const cuffRing = new THREE.Mesh(new THREE.CylinderGeometry(0.0235, 0.0225, 0.018, 16), fizTealMat);
    cuffRing.position.set(0, -0.036, 0);

    const wristCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.019, 0.017, 0.022, 14), fizDarkMat);
    wristCollar.position.set(0, -0.112, 0);

    // Precision 2-fingered industrial gripper hand
    const palm = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.020, 0.018, 16), fallbackBrass);
    palm.position.set(0, -0.128, 0);

    const fingerGeo = new THREE.BoxGeometry(0.008, 0.032, 0.014);
    [-0.013, 0.013].forEach((fx) => {
      const finger = new THREE.Mesh(fingerGeo, fizDarkMat);
      finger.position.set(fx, -0.148, 0.004);
      finger.rotation.z = fx < 0 ? 0.16 : -0.16;
      elbowGroup.add(finger);
    });

    elbowGroup.add(elbowDrum, elbowCapOut, forearm, cuffRing, wristCollar, palm);
    armGrp.add(socket, shoulderBall, shoulderBolt, upperArm, elbowGroup);
    return armGrp;
  };

  const holoTeacherLeftArm = buildFizArm(-1, -0.28);
  const holoTeacherRightArm = buildFizArm(1, -0.78);
  holoTeacherGroup.add(holoTeacherLeftArm, holoTeacherRightArm);

  grp.add(holoTeacherGroup);

  // ============================================================================
  // H3. LAB MENTOR "EKİN" — Real Human Photographic Studio Cutout on Oak/Brass Base
  // ============================================================================
  const ekinGroup = new THREE.Group();
  ekinGroup.position.set(0.34, 0.952, -6.22);
  addCircularContactShadow(ekinGroup, 0, 0, 0.58, 0.002);

  // Oak & brass pedestal matching FİZ's base
  const ekinBasePad = new THREE.Mesh(new THREE.CylinderGeometry(0.195, 0.205, 0.010, 32), rubberMat);
  ekinBasePad.position.y = 0.005;
  const ekinDockOak = new THREE.Mesh(new THREE.CylinderGeometry(0.188, 0.195, 0.032, 32), oakMat);
  ekinDockOak.position.y = 0.024;
  ekinDockOak.castShadow = true;
  const ekinBrassRing = new THREE.Mesh(new THREE.TorusGeometry(0.184, 0.006, 10, 32), fallbackBrass);
  ekinBrassRing.rotation.x = Math.PI / 2;
  ekinBrassRing.position.y = 0.042;
  ekinGroup.add(ekinBasePad, ekinDockOak, ekinBrassRing);

  const ekinCanvas = document.createElement('canvas');
  ekinCanvas.width = 512;
  ekinCanvas.height = 685;
  const ect = ekinCanvas.getContext('2d');
  const ekinTex = configureTexture(THREE, new THREE.CanvasTexture(ekinCanvas), {
    repeatX: 1, repeatY: 1, srgb: true, anisotropy: maxAniso
  });
  const ekinImg = new Image();
  ekinImg.onload = () => {
    ect.clearRect(0, 0, 512, 685);
    ect.drawImage(ekinImg, 0, 0, 512, 685);
    ekinTex.needsUpdate = true;
  };
  ekinImg.src = EKIN_CUTOUT_DATA_URI;

  const ekinCardMat = new THREE.MeshStandardMaterial({
    map: ekinTex,
    emissiveMap: ekinTex,
    emissive: new THREE.Color(0xffffff),
    emissiveIntensity: 0.28,
    transparent: true,
    alphaTest: 0.25,
    roughness: 0.58,
    metalness: 0.02,
    side: THREE.DoubleSide
  });
  const ekinCard = new THREE.Mesh(new THREE.PlaneGeometry(0.68, 0.91), ekinCardMat);
  ekinCard.position.set(0, 0.042 + 0.455, 0);
  ekinGroup.add(ekinCard);
  grp.add(ekinGroup);

  // ============================================================================
  // I. INVISIBLE INTERACTIVE RAYCAST BOUNDING-BOX TARGETS & LIVE ANIMATION REFS
  // ============================================================================
  const hitBoxMat = new THREE.MeshBasicMaterial({ visible: false });

  const smartboardHitMesh = new THREE.Mesh(new THREE.BoxGeometry(3.56, 1.50, 0.26), hitBoxMat);
  smartboardHitMesh.position.set(0, 1.88, -8.45);

  const teacherConsoleHitMesh = new THREE.Mesh(new THREE.BoxGeometry(3.32, 2.10, 1.65), hitBoxMat);
  teacherConsoleHitMesh.position.set(0, 1.05, -6.35);

  // Dual-cabinet hit geometry so clicking EITHER tall showcase (z = -7.35 or z = +6.35) triggers 'cabinetRight'
  const cabBoxA = new THREE.BoxGeometry(0.68, 2.52, 1.92);
  const cabBoxB = new THREE.BoxGeometry(0.68, 2.52, 1.92);
  cabBoxB.translate(0, 0, 13.70);
  const cabHitGeo = new THREE.BufferGeometry();
  const posA = cabBoxA.attributes.position.array;
  const posB = cabBoxB.attributes.position.array;
  const mergedPos = new Float32Array(posA.length + posB.length);
  mergedPos.set(posA, 0);
  mergedPos.set(posB, posA.length);
  const normA = cabBoxA.attributes.normal.array;
  const normB = cabBoxB.attributes.normal.array;
  const mergedNorm = new Float32Array(normA.length + normB.length);
  mergedNorm.set(normA, 0);
  mergedNorm.set(normB, normA.length);
  const idxA = cabBoxA.index.array;
  const idxB = cabBoxB.index.array;
  const vCountA = cabBoxA.attributes.position.count;
  const mergedIdx = new Uint16Array(idxA.length + idxB.length);
  mergedIdx.set(idxA, 0);
  for (let i = 0; i < idxB.length; i++) {
    mergedIdx[idxA.length + i] = idxB[i] + vCountA;
  }
  cabHitGeo.setAttribute('position', new THREE.BufferAttribute(mergedPos, 3));
  cabHitGeo.setAttribute('normal', new THREE.BufferAttribute(mergedNorm, 3));
  cabHitGeo.setIndex(new THREE.BufferAttribute(mergedIdx, 1));
  cabHitGeo.computeBoundingBox();
  cabHitGeo.computeBoundingSphere();
  cabBoxA.dispose();
  cabBoxB.dispose();

  const cabinetHitMesh = new THREE.Mesh(cabHitGeo, hitBoxMat);
  cabinetHitMesh.position.set(9.74, 1.25, -7.35);

  const safetyHitMesh = new THREE.Mesh(new THREE.BoxGeometry(0.48, 1.04, 1.74), hitBoxMat);
  safetyHitMesh.position.set(9.90, 1.88, -0.58);

  const fizHitMesh = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.95, 0.65), hitBoxMat);
  fizHitMesh.position.set(0, 1.38, -6.22);

  const interactiveTargets = [
    { mesh: fizHitMesh, actionId: 'fizCompanion', title: 'Ekin & FİZ · Deney Rehberi', subtitle: 'Laboratuvar rehberini aç ve bugünkü deneyini seç' },
    { mesh: smartboardHitMesh, actionId: 'smartboard', title: '4K Akıllı Tahta • Günün Deneyi', subtitle: 'Günün öne çıkan TYMM simülasyonunu başlat' },
    { mesh: teacherConsoleHitMesh, actionId: 'teacherConsole', title: 'Öğretmen Deney Masası', subtitle: 'Ders Planım ve Sınıf Paylaşım merkezini aç' },
    { mesh: cabinetHitMesh, actionId: 'cabinetRight', title: 'Fizik & Ölçüm Cihaz Vitrini', subtitle: 'SI Birim Dönüştürücü ve Boyut Analizi aracını aç' },
    { mesh: safetyHitMesh, actionId: 'safetyStation', title: 'Laboratuvar Güvenliği & Göz Duşu', subtitle: 'TYMM Laboratuvar Güvenliği ilkelerini görüntüle' }
  ];
  interactiveTargets.forEach((item) => {
    item.mesh.userData = { actionId: item.actionId, title: item.title, subtitle: item.subtitle };
    grp.add(item.mesh);
  });

  const externalMaterials = new Set([brassMat, aluminumMat, glassMat].filter(Boolean));
  const externalTextures = new Set([schoolFloorTex?.map, schoolFloorTex?.roughnessMap, schoolFloorTex?.bumpMap].filter(Boolean));

  const disposeSchoolHall = () => {
    const geometries = new Set();
    const materials = new Set();
    const textures = new Set();
    const texKeys = [
      'map', 'roughnessMap', 'metalnessMap', 'normalMap', 'bumpMap',
      'aoMap', 'emissiveMap', 'alphaMap', 'envMap', 'lightMap'
    ];

    grp.traverse((obj) => {
      if (obj.geometry && typeof obj.geometry.dispose === 'function') {
        geometries.add(obj.geometry);
      }
      if (obj.material) {
        const matList = Array.isArray(obj.material) ? obj.material : [obj.material];
        matList.forEach((m) => {
          if (!m || externalMaterials.has(m)) return;
          materials.add(m);
          texKeys.forEach((k) => {
            const t = m[k];
            if (t && typeof t.dispose === 'function' && !externalTextures.has(t)) {
              textures.add(t);
            }
          });
        });
      }
    });

    textures.forEach((t) => { try { t.dispose(); } catch (_) {} });
    materials.forEach((m) => { try { m.dispose(); } catch (_) {} });
    geometries.forEach((g) => { try { g.dispose(); } catch (_) {} });
  };

  grp.userData = {
    animRefs: {
      quantumLattice: null,
      quantumCore: null,
      holoRingCyan: null,
      holoRingEmerald: null,
      holoWaveRing: null,
      holoTeacher: {
        group: holoTeacherGroup,
        headGroup: holoHeadGroup,
        leftArm: holoTeacherLeftArm,
        rightArm: holoTeacherRightArm,
        atomGroup: holoAtomGroup,
        atomNucleus,
        atomOrbits: holoAtomOrbits,
        scanRing: holoTeacherScanRing,
        emitterRings: holoEmitterRings,
        particles: holoParticles,
        particlePhases: holoParticlePhases,
        shaderMats: holoShaderMats
      },
      ekinMentor: {
        group: ekinGroup,
        card: ekinCard
      },
      plasmaCores,
      dustPoints: schoolDustPoints,
      dustPhases: schoolDustPhases
    },
    dockGlowMats,
    interactiveTargets,
    dispose: disposeSchoolHall
  };

  scene.add(grp);
  return grp;
}
