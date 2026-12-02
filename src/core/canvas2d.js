/**
 * TYMM Fizik Laboratuvarı v2 — Ultra-Crisp HiDPI/Retina 2D Physics Canvas Engine
 *
 * Built from scratch for PhET / Brilliant.org-grade scientific clarity:
 * - Zero-overlap pixel-accurate label collision solver (label-vs-label & label-vs-arrow!)
 * - Razor-sharp proportional vector arrows with subtle halos and clean leader lines
 * - Rich laboratory apparatus primitives (springs, pulleys, lenses, mirrors, rays, circuits, tanks, magnets)
 * - Direct pointer drag-and-drop handle system
 */
import { clamp } from './math.js';

const UNICODE_SUB_MAP = {
  '₀': '0', '₁': '1', '₂': '2', '₃': '3', '₄': '4',
  '₅': '5', '₆': '6', '₇': '7', '₈': '8', '₉': '9',
  '₊': '+', '₋': '−', 'ₓ': 'x', 'ₙ': 'n', 'ᵢ': 'i', 'ₖ': 'k'
};
const UNICODE_SUP_MAP = {
  '⁰': '0', '¹': '1', '²': '2', '³': '3', '⁴': '4',
  '⁵': '5', '⁶': '6', '⁷': '7', '⁸': '8', '⁹': '9',
  '⁺': '+', '⁻': '−'
};

const _richMathCache = new Map();

/**
 * Cleanly parses physics strings like "F_net", "v_x = 12 m/s", "G_∥", "F₁", "10^n", "m/s^2"
 * into typed typographic runs: { text, kind: 'normal' | 'sub' | 'sup' }
 */
export function parseRichMath(raw) {
  const key = String(raw ?? '');
  const cached = _richMathCache.get(key);
  if (cached) return cached;

  let s = key
    .replace(/\\vec\{([^}]+)\}/g, '$1')
    .replace(/\\text\{([^}]+)\}/g, '$1')
    .replace(/\\Delta/g, 'Δ')
    .replace(/\\theta/g, 'θ')
    .replace(/\\alpha/g, 'α')
    .replace(/\\lambda/g, 'λ')
    .replace(/\\omega/g, 'ω')
    .replace(/\\tau/g, 'τ')
    .replace(/\\Phi/g, 'Φ')
    .replace(/\\varepsilon/g, 'ε')
    .replace(/\\mu/g, 'μ')
    .replace(/\\perp/g, '⊥')
    .replace(/\\parallel/g, '∥')
    .replace(/\\,/g, ' ');

  const runs = [];
  let buf = '';
  const flush = (kind = 'normal') => {
    if (buf) {
      runs.push({ text: buf, kind });
      buf = '';
    }
  };

  let i = 0;
  while (i < s.length) {
    const ch = s[i];
    if ((ch === '_' || ch === '^') && i + 1 < s.length) {
      flush('normal');
      const kind = ch === '_' ? 'sub' : 'sup';
      i++;
      let token = '';
      if (s[i] === '{') {
        i++;
        while (i < s.length && s[i] !== '}') {
          token += s[i++];
        }
        if (s[i] === '}') i++;
      } else {
        // Consume contiguous subscript/superscript token (letters incl. Turkish, digits, ∥, ⊥, +, -, ′, ,)
        while (i < s.length && /[A-Za-z0-9çğıöşüÇĞİÖŞÜ∥⊥′+\-,]/.test(s[i])) {
          // Stop if comma is followed by space
          if (s[i] === ',' && (i + 1 >= s.length || s[i + 1] === ' ')) break;
          token += s[i++];
        }
      }
      if (token) runs.push({ text: token, kind });
      continue;
    }

    if (UNICODE_SUB_MAP[ch]) {
      flush('normal');
      let sub = '';
      while (i < s.length && UNICODE_SUB_MAP[s[i]]) {
        sub += UNICODE_SUB_MAP[s[i++]];
      }
      runs.push({ text: sub, kind: 'sub' });
      continue;
    }

    if (UNICODE_SUP_MAP[ch]) {
      flush('normal');
      let sup = '';
      while (i < s.length && UNICODE_SUP_MAP[s[i]]) {
        sup += UNICODE_SUP_MAP[s[i++]];
      }
      runs.push({ text: sup, kind: 'sup' });
      continue;
    }

    buf += ch;
    i++;
  }
  flush('normal');
  if (_richMathCache.size >= 512) _richMathCache.clear();
  _richMathCache.set(key, runs);
  return runs;
}

export function measureRichText(ctx, raw, baseSize = 12, weight = '600') {
  const runs = parseRichMath(raw);
  const family = '"Outfit", -apple-system, BlinkMacSystemFont, system-ui, sans-serif';
  let totalW = 0;
  for (const r of runs) {
    const sz = r.kind === 'normal' ? baseSize : Math.round(baseSize * 0.74);
    ctx.font = `${weight} ${sz}px ${family}`;
    totalW += ctx.measureText(r.text).width;
  }
  return { width: totalW, runs };
}

export function drawRichText(ctx, raw, cx, cy, baseSize = 12, weight = '600', align = 'center') {
  const { width, runs } = measureRichText(ctx, raw, baseSize, weight);
  const family = '"Outfit", -apple-system, BlinkMacSystemFont, system-ui, sans-serif';
  let x = align === 'center' ? cx - width * 0.5 : (align === 'right' ? cx - width : cx);

  ctx.save();
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  for (const r of runs) {
    const sz = r.kind === 'normal' ? baseSize : Math.round(baseSize * 0.74);
    const dy = r.kind === 'sub' ? baseSize * 0.28 : (r.kind === 'sup' ? -baseSize * 0.30 : 0);
    ctx.font = `${weight} ${sz}px ${family}`;
    ctx.fillText(r.text, x, cy + dy);
    x += ctx.measureText(r.text).width;
  }
  ctx.restore();
  return width;
}

export const PALETTE = {
  red: '#ef4444',      // Applied Force, Velocity X, Positive Charge, Incident Ray
  orange: '#f97316',   // Gravity / Weight, Acceleration, Friction
  amber: '#f59e0b',    // Energy, Heat Flux, Current
  emerald: '#10b981',  // Resultant Vector, Velocity, Normal, Refracted Ray
  cyan: '#06b6d4',     // Water, Field Lines, Wave
  blue: '#3b82f6',     // Magnetic Field B, Negative Charge, Secondary Force
  indigo: '#6366f1',   // Torque, Angular Momentum
  violet: '#8b5cf6',   // Quantum, UV, Virtual Image
  slate: '#64748b'     // Axes, Structural Metal
};

export class LabCanvas2D {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.dpr = 1;
    this.width = 960;
    this.height = 600;

    // World-to-screen mapping defaults (centered origin, Y-up!)
    this.originX = 480;
    this.originY = 360;
    this.scale = 64; // pixels per world unit
    this.insets = { top: 102, right: 344, bottom: 78, left: 20 };

    this.showVectors = true;
    this.showFBD = false;
    this.showLabels = true;
    this.showGrid = true;
    this.showRuler = false;
    this.showProtractor = false;
    this.theme = 'midnight';
    this.reducedMotion = Boolean(typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);

    // Interactive Zoom & Pan state
    this.zoom = 1.0;
    this.panX = 0;
    this.panY = 0;
    this.onZoomChange = null;

    // Virtual Overlay Instruments (in screen pixels relative to viewport center)
    this.ruler = { x: 220, y: 260, angleRad: 0, lengthWorld: 5 };
    this.protractor = { x: 420, y: 340, radius: 112 };

    // Per-frame deferred layout queues
    this._labels = [];
    this._arrowSegs = [];
    this._handles = [];
    this._activeHandle = null;
    this._hoverHandle = null;
    this._toolDrag = null;
    this._panDrag = null;

    // Lazy photorealistic PBR material textures (oak workbench + brushed silicon-steel)
    this._oakPat = null;
    this._steelPat = null;
    if (typeof Image !== 'undefined') {
      const oakImg = new Image();
      oakImg.onload = () => {
        this._oakPat = this.ctx.createPattern(oakImg, 'repeat');
        this.onMaterialReady?.();
      };
      oakImg.src = 'assets/bench_oak.jpg';
      const steelImg = new Image();
      steelImg.onload = () => {
        this._steelPat = this.ctx.createPattern(steelImg, 'repeat');
        this.onMaterialReady?.();
      };
      steelImg.src = 'assets/brushed_steel.jpg';
    }

    this._bindPointerEvents();
  }

  resetView() {
    this.zoom = 1.0;
    this.panX = 0;
    this.panY = 0;
    if (typeof this.onZoomChange === 'function') this.onZoomChange(this.zoom);
  }

  zoomBy(factor) {
    this.zoom = clamp(this.zoom * factor, 0.6, 2.5);
    if (typeof this.onZoomChange === 'function') this.onZoomChange(this.zoom);
  }

  get isDark() {
    return !['phet-light', 'daylight', 'nordic', 'sepia', 'projector', 'okul-lab'].includes(this.theme);
  }

  get colors() {
    if (this._colorsCache && this._colorsTheme === this.theme) return this._colorsCache;
    this._colorsTheme = this.theme;
    this._colorsCache = this._computeColors();
    return this._colorsCache;
  }

  _computeColors() {
    if (this.theme === 'phet-light') {
      return {
        bg: '#f4f8fc',
        bgGrad: '#d7e2ef',
        gridMinor: 'rgba(15, 23, 42, 0.055)',
        gridMajor: 'rgba(15, 23, 42, 0.12)',
        axis: 'rgba(15, 23, 42, 0.48)',
        text: '#0f172a',
        textMuted: '#475569',
        metal: '#475569',
        metalLight: '#94a3b8',
        metalDark: '#1e293b',
        groundFill: '#d5b58a',
        groundLine: '#785a32',
        pillBg: 'rgba(255, 255, 255, 0.94)',
        pillBorder: 'rgba(2, 132, 199, 0.30)',
        pillText: '#0f172a',
        glassFill: 'rgba(56, 189, 248, 0.24)',
        glassStroke: 'rgba(2, 132, 199, 0.85)'
      };
    }
    if (this.theme === 'phet-dark') {
      return {
        bg: '#162033',
        bgGrad: '#0a101c',
        gridMinor: 'rgba(148, 163, 184, 0.06)',
        gridMajor: 'rgba(148, 163, 184, 0.14)',
        axis: 'rgba(226, 232, 240, 0.48)',
        text: '#f8fafc',
        textMuted: '#94a3b8',
        metal: '#94a3b8',
        metalLight: '#cbd5e1',
        metalDark: '#1e293b',
        groundFill: '#2b2018',
        groundLine: '#64748b',
        pillBg: 'rgba(15, 23, 42, 0.92)',
        pillBorder: 'rgba(56, 189, 248, 0.34)',
        pillText: '#f8fafc',
        glassFill: 'rgba(56, 189, 248, 0.20)',
        glassStroke: 'rgba(125, 211, 252, 0.80)'
      };
    }
    if (this.theme === 'projector') {
      return {
        bg: '#ffffff',
        bgGrad: '#f8fafc',
        gridMinor: 'rgba(15, 23, 42, 0.09)',
        gridMajor: 'rgba(15, 23, 42, 0.22)',
        axis: 'rgba(15, 23, 42, 0.65)',
        text: '#09090b',
        textMuted: '#334155',
        metal: '#334155',
        metalLight: '#64748b',
        metalDark: '#0f172a',
        groundFill: '#e2e8f0',
        groundLine: '#0f172a',
        pillBg: 'rgba(255, 255, 255, 0.98)',
        pillBorder: 'rgba(15, 23, 42, 0.34)',
        pillText: '#09090b',
        glassFill: 'rgba(56, 189, 248, 0.28)',
        glassStroke: 'rgba(2, 132, 199, 0.92)'
      };
    }
    if (this.theme === 'sepia') {
      return {
        bg: '#f7f3e8',
        bgGrad: '#efe8d5',
        gridMinor: 'rgba(92, 75, 55, 0.08)',
        gridMajor: 'rgba(92, 75, 55, 0.18)',
        axis: 'rgba(68, 54, 39, 0.52)',
        text: '#292118',
        textMuted: '#5c4b37',
        metal: '#5c4b37',
        metalLight: '#a68f72',
        metalDark: '#292118',
        groundFill: '#e5dac0',
        groundLine: '#5c4b37',
        pillBg: 'rgba(253, 251, 245, 0.96)',
        pillBorder: 'rgba(68, 54, 39, 0.24)',
        pillText: '#292118',
        glassFill: 'rgba(180, 83, 9, 0.16)',
        glassStroke: 'rgba(180, 83, 9, 0.78)'
      };
    }
    if (this.theme === 'nordic') {
      return {
        bg: '#eef2f6',
        bgGrad: '#e2e8f0',
        gridMinor: 'rgba(15, 23, 42, 0.065)',
        gridMajor: 'rgba(15, 23, 42, 0.15)',
        axis: 'rgba(15, 23, 42, 0.48)',
        text: '#0f172a',
        textMuted: '#334155',
        metal: '#475569',
        metalLight: '#94a3b8',
        metalDark: '#1e293b',
        groundFill: '#cbd5e1',
        groundLine: '#334155',
        pillBg: 'rgba(248, 250, 252, 0.95)',
        pillBorder: 'rgba(15, 23, 42, 0.20)',
        pillText: '#0f172a',
        glassFill: 'rgba(56, 189, 248, 0.26)',
        glassStroke: 'rgba(2, 132, 199, 0.82)'
      };
    }
    if (this.theme === 'daylight') {
      return {
        bg: '#f8fafc',
        bgGrad: '#eef2f6',
        gridMinor: 'rgba(15, 23, 42, 0.065)',
        gridMajor: 'rgba(15, 23, 42, 0.15)',
        axis: 'rgba(15, 23, 42, 0.46)',
        text: '#0f172a',
        textMuted: '#475569',
        metal: '#475569',
        metalLight: '#94a3b8',
        metalDark: '#1e293b',
        groundFill: '#e2e8f0',
        groundLine: '#334155',
        pillBg: 'rgba(255, 255, 255, 0.96)',
        pillBorder: 'rgba(15, 23, 42, 0.20)',
        pillText: '#0f172a',
        glassFill: 'rgba(186, 230, 253, 0.38)',
        glassStroke: 'rgba(2, 132, 199, 0.82)'
      };
    }
    if (this.theme === 'blueprint') {
      return {
        bg: '#0b1b33',
        bgGrad: '#081529',
        gridMinor: 'rgba(125, 211, 252, 0.09)',
        gridMajor: 'rgba(125, 211, 252, 0.22)',
        axis: 'rgba(186, 230, 253, 0.55)',
        text: '#f0f9ff',
        textMuted: '#bae6fd',
        metal: '#93c5fd',
        metalLight: '#dbeafe',
        metalDark: '#1e3a5f',
        groundFill: '#12294a',
        groundLine: '#38bdf8',
        pillBg: 'rgba(11, 27, 51, 0.94)',
        pillBorder: 'rgba(125, 211, 252, 0.34)',
        pillText: '#f0f9ff',
        glassFill: 'rgba(56, 189, 248, 0.22)',
        glassStroke: 'rgba(125, 211, 252, 0.85)'
      };
    }
    if (this.theme === 'chalkboard') {
      return {
        bg: '#14261e',
        bgGrad: '#0f1e18',
        gridMinor: 'rgba(248, 250, 252, 0.06)',
        gridMajor: 'rgba(248, 250, 252, 0.14)',
        axis: 'rgba(248, 250, 252, 0.48)',
        text: '#f8fafc',
        textMuted: '#cbd5e1',
        metal: '#cbd5e1',
        metalLight: '#f1f5f9',
        metalDark: '#1e3a2f',
        groundFill: '#1c352a',
        groundLine: '#94a3b8',
        pillBg: 'rgba(20, 38, 30, 0.94)',
        pillBorder: 'rgba(248, 250, 252, 0.24)',
        pillText: '#f8fafc',
        glassFill: 'rgba(250, 204, 21, 0.16)',
        glassStroke: 'rgba(250, 204, 21, 0.78)'
      };
    }
    if (this.theme === 'cyber-matrix') {
      return {
        bg: '#06110a',
        bgGrad: '#0a1b10',
        gridMinor: 'rgba(52, 211, 153, 0.08)',
        gridMajor: 'rgba(52, 211, 153, 0.20)',
        axis: 'rgba(110, 231, 183, 0.52)',
        text: '#ecfdf5',
        textMuted: '#a7f3d0',
        metal: '#6ee7b7',
        metalLight: '#a7f3d0',
        metalDark: '#0f2717',
        groundFill: '#102919',
        groundLine: '#34d399',
        pillBg: 'rgba(10, 27, 16, 0.95)',
        pillBorder: 'rgba(52, 211, 153, 0.35)',
        pillText: '#ecfdf5',
        glassFill: 'rgba(16, 185, 129, 0.22)',
        glassStroke: 'rgba(52, 211, 153, 0.85)'
      };
    }
    if (this.theme === 'amber-solar') {
      return {
        bg: '#120f0b',
        bgGrad: '#1a1610',
        gridMinor: 'rgba(245, 158, 11, 0.08)',
        gridMajor: 'rgba(245, 158, 11, 0.18)',
        axis: 'rgba(251, 191, 36, 0.50)',
        text: '#fffbeb',
        textMuted: '#fde68a',
        metal: '#d97706',
        metalLight: '#fde68a',
        metalDark: '#241e16',
        groundFill: '#241e16',
        groundLine: '#f59e0b',
        pillBg: 'rgba(26, 22, 16, 0.95)',
        pillBorder: 'rgba(245, 158, 11, 0.32)',
        pillText: '#fffbeb',
        glassFill: 'rgba(245, 158, 11, 0.20)',
        glassStroke: 'rgba(251, 191, 36, 0.82)'
      };
    }
    if (this.theme === 'tokyo-night') {
      return {
        bg: '#0b0a17',
        bgGrad: '#121024',
        gridMinor: 'rgba(167, 139, 250, 0.08)',
        gridMajor: 'rgba(167, 139, 250, 0.18)',
        axis: 'rgba(196, 181, 253, 0.50)',
        text: '#f5f3ff',
        textMuted: '#ddd6fe',
        metal: '#a78bfa',
        metalLight: '#ede9fe',
        metalDark: '#1a1733',
        groundFill: '#1a1733',
        groundLine: '#8b5cf6',
        pillBg: 'rgba(18, 16, 36, 0.95)',
        pillBorder: 'rgba(167, 139, 250, 0.32)',
        pillText: '#f5f3ff',
        glassFill: 'rgba(139, 92, 246, 0.20)',
        glassStroke: 'rgba(167, 139, 250, 0.85)'
      };
    }
    if (this.theme === 'academic-crimson') {
      return {
        bg: '#14080b',
        bgGrad: '#1d0d12',
        gridMinor: 'rgba(244, 63, 94, 0.08)',
        gridMajor: 'rgba(244, 63, 94, 0.18)',
        axis: 'rgba(251, 113, 133, 0.50)',
        text: '#fff1f2',
        textMuted: '#fecdd3',
        metal: '#fb7185',
        metalLight: '#ffe4e6',
        metalDark: '#29131a',
        groundFill: '#29131a',
        groundLine: '#f43f5e',
        pillBg: 'rgba(29, 13, 18, 0.95)',
        pillBorder: 'rgba(244, 63, 94, 0.32)',
        pillText: '#fff1f2',
        glassFill: 'rgba(244, 63, 94, 0.20)',
        glassStroke: 'rgba(251, 113, 133, 0.82)'
      };
    }
    if (this.theme === 'okul-lab') {
      return {
        bg: '#f5f9f8',
        bgGrad: '#e4efee',
        gridMinor: 'rgba(37, 90, 93, 0.055)',
        gridMajor: 'rgba(37, 90, 93, 0.13)',
        axis: 'rgba(19, 78, 74, 0.55)',
        text: '#0f172a',
        textMuted: '#334155',
        metal: '#475569',
        metalLight: '#cbd5e1',
        metalDark: '#0f172a',
        groundFill: '#cbdcda',
        groundLine: '#0f766e',
        pillBg: 'rgba(252, 255, 254, 0.96)',
        pillBorder: 'rgba(42, 94, 96, 0.30)',
        pillText: '#0f172a',
        glassFill: 'rgba(15, 118, 110, 0.14)',
        glassStroke: 'rgba(15, 118, 110, 0.72)'
      };
    }
    if (this.theme === 'monochrome-pure') {
      return {
        bg: '#09090b',
        bgGrad: '#121215',
        gridMinor: 'rgba(255, 255, 255, 0.07)',
        gridMajor: 'rgba(255, 255, 255, 0.18)',
        axis: 'rgba(255, 255, 255, 0.55)',
        text: '#ffffff',
        textMuted: '#d4d4d8',
        metal: '#d4d4d8',
        metalLight: '#ffffff',
        metalDark: '#1a1a20',
        groundFill: '#1a1a20',
        groundLine: '#e4e4e7',
        pillBg: 'rgba(18, 18, 21, 0.96)',
        pillBorder: 'rgba(255, 255, 255, 0.28)',
        pillText: '#ffffff',
        glassFill: 'rgba(255, 255, 255, 0.16)',
        glassStroke: 'rgba(255, 255, 255, 0.85)'
      };
    }
    return {
      bg: this.theme === 'obsidian' ? '#121214' : '#131c25',
      bgGrad: this.theme === 'obsidian' ? '#18181b' : '#0c1219',
      gridMinor: 'rgba(255, 255, 255, 0.055)',
      gridMajor: 'rgba(255, 255, 255, 0.13)',
      axis: 'rgba(255, 255, 255, 0.44)',
      text: '#f4f4f5',
      textMuted: '#a1a1aa',
      metal: '#a1a1aa',
      metalLight: '#e4e4e7',
      metalDark: '#27272a',
      groundFill: '#18181b',
      groundLine: '#71717a',
      pillBg: 'rgba(17, 17, 20, 0.94)',
      pillBorder: 'rgba(255, 255, 255, 0.18)',
      pillText: '#f4f4f5',
      glassFill: 'rgba(16, 185, 129, 0.18)',
      glassStroke: 'rgba(52, 211, 153, 0.78)'
    };
  }

  resize(w, h) {
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = Math.max(1, Math.floor(w));
    this.height = Math.max(1, Math.floor(h));
    const pixelWidth = Math.round(this.width * this.dpr);
    const pixelHeight = Math.round(this.height * this.dpr);
    if (this.canvas.width === pixelWidth && this.canvas.height === pixelHeight &&
        this.canvas.style.width === `${this.width}px` && this.canvas.style.height === `${this.height}px`) return false;
    this.canvas.width = pixelWidth;
    this.canvas.height = pixelHeight;
    this.canvas.style.width = `${this.width}px`;
    this.canvas.style.height = `${this.height}px`;
    this._bgCacheKey = null;
    return true;
  }

  _drawBackdropAndGrid() {
    const paintInto = (tctx) => {
      const c = this.colors;
      const grad = tctx.createRadialGradient(
        this.width * 0.45, this.height * 0.36, 30,
        this.width * 0.48, this.height * 0.5, Math.max(this.width, this.height) * 0.78
      );
      grad.addColorStop(0, c.bg);
      grad.addColorStop(1, c.bgGrad);
      tctx.fillStyle = grad;
      tctx.fillRect(0, 0, this.width, this.height);

      const keyWash = tctx.createRadialGradient(
        this.width * 0.42, 0, 10,
        this.width * 0.42, 0, this.height * 0.65
      );
      keyWash.addColorStop(0, this.isDark ? 'rgba(148, 163, 184, 0.045)' : 'rgba(255, 255, 255, 0.55)');
      keyWash.addColorStop(1, 'rgba(0, 0, 0, 0)');
      tctx.fillStyle = keyWash;
      tctx.fillRect(0, 0, this.width, this.height);

      if (this.showGrid) {
        this.drawGrid(1, tctx);
      }
    };

    if (typeof document === 'undefined') {
      paintInto(this.ctx);
      return;
    }

    const cacheKey = `${this.width}|${this.height}|${this.dpr}|${this.theme}|${this.showGrid ? 1 : 0}|${this.scale.toFixed(3)}|${this.originX.toFixed(1)}|${this.originY.toFixed(1)}`;
    if (!this._bgCacheCanvas) {
      this._bgCacheCanvas = document.createElement('canvas');
      this._bgCacheCtx = this._bgCacheCanvas.getContext('2d');
    }
    const bw = Math.round(this.width * this.dpr);
    const bh = Math.round(this.height * this.dpr);
    if (this._bgCacheKey !== cacheKey || this._bgCacheCanvas.width !== bw || this._bgCacheCanvas.height !== bh) {
      this._bgCacheCanvas.width = bw;
      this._bgCacheCanvas.height = bh;
      const bctx = this._bgCacheCtx;
      bctx.save();
      bctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      paintInto(bctx);
      bctx.restore();
      this._bgCacheKey = cacheKey;
    }

    this.ctx.save();
    this.ctx.setTransform(1, 0, 0, 1, 0, 0);
    this.ctx.drawImage(this._bgCacheCanvas, 0, 0);
    this.ctx.restore();
  }

  /** Configure world coordinate frame centered strictly inside the visible open stage (respecting floating HUD insets, zoom & pan) */
  setView(centerWorldX = 0, centerWorldY = 0, worldWidth = 14, rulerUnit = '', worldHeight = worldWidth * 0.56) {
    this.rulerUnit = rulerUnit;
    const ins = this.insets || { top: 102, right: 344, bottom: 78, left: 20 };
    const pad = this.width < 700 || this.height < 520 ? 8 : 12;
    const usableW = Math.max(24, this.width - ins.left - ins.right - pad * 2);
    const usableH = Math.max(24, this.height - ins.top - ins.bottom - pad * 2);
    const scaleX = usableW / worldWidth;
    const scaleY = usableH / worldHeight;
    const prevScale = this.scale;
    const prevOX = this.originX;
    const prevOY = this.originY;
    this.scale = Math.min(scaleX, scaleY) * this.zoom;
    this.originX = ins.left + pad + usableW * 0.5 - centerWorldX * this.scale + this.panX;
    this.originY = ins.top + pad + usableH * 0.5 + centerWorldY * this.scale + this.panY;

    // Immediately align backdrop + adaptive grid to this simulation's exact world frame on frame 1
    if (
      this._inFrame &&
      !this._viewAlignedThisFrame &&
      (Math.abs(this.scale - prevScale) > 0.01 || Math.abs(this.originX - prevOX) > 0.5 || Math.abs(this.originY - prevOY) > 0.5)
    ) {
      this._drawBackdropAndGrid();
    }
    this._viewAlignedThisFrame = true;
  }

  /** World (m) -> Screen (px) */
  toScreen(wx, wy) {
    return {
      x: this.originX + wx * this.scale,
      y: this.originY - wy * this.scale
    };
  }

  /** Screen (px) -> World (m) */
  toWorld(sx, sy) {
    return {
      x: (sx - this.originX) / this.scale,
      y: (this.originY - sy) / this.scale
    };
  }

  beginFrame() {
    this._labels = [];
    this._arrowSegs = [];
    this._handles = [];
    this._inFrame = true;
    this._viewAlignedThisFrame = false;
    this.rulerUnit = '';
    const ctx = this.ctx;
    ctx.save();
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    this._drawBackdropAndGrid();
  }

  endFrame() {
    this._inFrame = false;
    this._renderHandles();
    if (this.showLabels && this._labels.length > 0) {
      this._resolveAndDrawLabels();
    }
    if (this.showProtractor) this._drawVirtualProtractor();
    if (this.showRuler) this._drawVirtualRuler();
    this.ctx.restore();
  }

  /** Built-in Draggable & Rotatable Virtual Metric Ruler calibrated to lab.scale */
  _drawVirtualRuler() {
    const ctx = this.ctx;
    const r = this.ruler;
    const lenPx = r.lengthWorld * this.scale;
    const h = 42;

    ctx.save();
    ctx.translate(r.x, r.y);
    ctx.rotate(r.angleRad);

    // Translucent precision acrylic body
    ctx.shadowColor = 'rgba(0, 0, 0, 0.32)';
    ctx.shadowBlur = 14;
    ctx.shadowOffsetY = 4;
    ctx.fillStyle = this.isDark ? 'rgba(15, 23, 42, 0.82)' : 'rgba(255, 255, 255, 0.88)';
    this._roundRect(ctx, 0, 0, lenPx, h, 7);
    ctx.fill();
    ctx.shadowColor = 'transparent';

    ctx.strokeStyle = this.isDark ? 'rgba(56, 189, 248, 0.65)' : 'rgba(37, 99, 235, 0.65)';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // Metric tick marks (major = 1.0 unit, half = 0.5, minor = 0.2)
    ctx.strokeStyle = this.isDark ? '#e2e8f0' : '#0f172a';
    ctx.fillStyle = this.isDark ? '#cbd5e1' : '#334155';
    ctx.font = '600 9.5px ui-monospace, Menlo, monospace';
    ctx.textAlign = 'center';

    const steps = r.lengthWorld * 5;
    for (let i = 0; i <= steps; i++) {
      const u = i / 5;
      const tx = u * this.scale;
      const isMajor = i % 5 === 0;
      const tickH = isMajor ? 14 : 7;
      ctx.lineWidth = isMajor ? 1.5 : 1;
      ctx.beginPath();
      ctx.moveTo(tx, 0);
      ctx.lineTo(tx, tickH);
      ctx.stroke();
      if (isMajor) {
        ctx.fillText(`${u}`, clamp(tx, 7, Math.max(7, lenPx - 7)), 25);
      }
    }

    if (lenPx >= 70) {
      ctx.textAlign = 'left';
      ctx.fillText(this.rulerUnit || 'Sahne birimi', 8, 37);
    }

    // Right-end rotation grip handle
    ctx.fillStyle = PALETTE.cyan;
    ctx.beginPath();
    ctx.arc(Math.max(8, lenPx - 14), h * 0.5, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.restore();
  }

  /** Built-in Draggable 360° Virtual Protractor */
  _drawVirtualProtractor() {
    const ctx = this.ctx;
    const p = this.protractor;
    const R = p.radius;

    ctx.save();
    ctx.translate(p.x, p.y);

    // Outer acrylic ring
    ctx.fillStyle = this.isDark ? 'rgba(15, 23, 42, 0.62)' : 'rgba(255, 255, 255, 0.72)';
    ctx.beginPath();
    ctx.arc(0, 0, R, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = this.isDark ? 'rgba(56, 189, 248, 0.7)' : 'rgba(37, 99, 235, 0.7)';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Inner crosshair
    ctx.strokeStyle = this.isDark ? 'rgba(148, 163, 184, 0.4)' : 'rgba(15, 23, 42, 0.25)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(-R, 0); ctx.lineTo(R, 0);
    ctx.moveTo(0, -R); ctx.lineTo(0, R);
    ctx.stroke();

    // 5° and 15° radial ticks + 30° angle labels
    ctx.font = '600 9px ui-monospace, Menlo, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (let deg = 0; deg < 360; deg += 5) {
      const rad = (-deg * Math.PI) / 180;
      const is30 = deg % 30 === 0;
      const is15 = deg % 15 === 0;
      const len = is30 ? 12 : (is15 ? 8 : 4);
      ctx.strokeStyle = is30 ? PALETTE.cyan : (this.isDark ? 'rgba(226,232,240,0.45)' : 'rgba(15,23,42,0.4)');
      ctx.lineWidth = is30 ? 1.4 : 0.9;
      ctx.beginPath();
      ctx.moveTo(Math.cos(rad) * (R - len), Math.sin(rad) * (R - len));
      ctx.lineTo(Math.cos(rad) * R, Math.sin(rad) * R);
      ctx.stroke();

      if (is30) {
        ctx.fillStyle = this.isDark ? '#e2e8f0' : '#0f172a';
        ctx.fillText(`${deg}°`, Math.cos(rad) * (R - 23), Math.sin(rad) * (R - 23));
      }
    }

    // Center drag dot
    ctx.fillStyle = PALETTE.amber;
    ctx.beginPath();
    ctx.arc(0, 0, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  drawGrid(stepWorld = 1, targetCtx = null) {
    const ctx = targetCtx || this.ctx;
    const c = this.colors;
    const scale = Math.max(1e-4, this.scale || 64);

    // Adaptive 1-2-5 world step so the crisp grid is ALWAYS visible at any zoom & any worldWidth (target ~38px)
    const rawStep = 38 / scale;
    const pow10 = Math.pow(10, Math.floor(Math.log10(rawStep)));
    const norm = rawStep / pow10;
    let niceStep = pow10;
    if (norm > 5) niceStep = 10 * pow10;
    else if (norm > 2) niceStep = 5 * pow10;
    else if (norm > 1) niceStep = 2 * pow10;

    const effStep = stepWorld > 0 && stepWorld * scale >= 24 && stepWorld * scale <= 96 ? stepWorld : niceStep;
    const pxStep = effStep * scale;
    if (!Number.isFinite(pxStep) || pxStep < 10) return;

    const minWX = Math.floor((0 - this.originX) / pxStep) - 1;
    const maxWX = Math.ceil((this.width - this.originX) / pxStep) + 1;
    const minWY = Math.floor((this.originY - this.height) / pxStep) - 1;
    const maxWY = Math.ceil(this.originY / pxStep) + 1;

    ctx.save();
    ctx.lineWidth = 1;
    ctx.strokeStyle = c.gridMinor;
    ctx.beginPath();
    for (let ix = minWX; ix <= maxWX; ix++) {
      if (ix % 2 === 0) continue;
      const sx = Math.round(this.originX + ix * pxStep) + 0.5;
      ctx.moveTo(sx, 0);
      ctx.lineTo(sx, this.height);
    }
    for (let iy = minWY; iy <= maxWY; iy++) {
      if (iy % 2 === 0) continue;
      const sy = Math.round(this.originY - iy * pxStep) + 0.5;
      ctx.moveTo(0, sy);
      ctx.lineTo(this.width, sy);
    }
    ctx.stroke();

    ctx.strokeStyle = c.gridMajor;
    ctx.beginPath();
    for (let ix = minWX; ix <= maxWX; ix++) {
      if (ix % 2 !== 0) continue;
      const sx = Math.round(this.originX + ix * pxStep) + 0.5;
      ctx.moveTo(sx, 0);
      ctx.lineTo(sx, this.height);
    }
    for (let iy = minWY; iy <= maxWY; iy++) {
      if (iy % 2 !== 0) continue;
      const sy = Math.round(this.originY - iy * pxStep) + 0.5;
      ctx.moveTo(0, sy);
      ctx.lineTo(this.width, sy);
    }
    ctx.stroke();
    ctx.restore();
  }

  drawAxes(xLabel = 'x (m)', yLabel = 'y (m)') {
    const ctx = this.ctx;
    const c = this.colors;
    const ins = this.insets || { top: 102, right: 344, bottom: 78, left: 20 };
    const leftX = ins.left + 12;
    const rightX = Math.max(leftX, this.width - ins.right - 12);
    const topY = ins.top + 6;
    const botY = Math.max(topY, this.height - ins.bottom - 6);

    ctx.save();
    ctx.strokeStyle = c.axis;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(leftX, this.originY);
    ctx.lineTo(rightX, this.originY);
    ctx.moveTo(this.originX, botY);
    ctx.lineTo(this.originX, topY);
    ctx.stroke();

    ctx.fillStyle = c.textMuted;
    drawRichText(ctx, xLabel, rightX - 4, this.originY - 12, 11, '600', 'right');
    drawRichText(ctx, yLabel, this.originX + 8, topY + 12, 11, '600', 'left');
    ctx.restore();
  }

  /** Ground floor with studio workbench bevel & architectural hatching */
  drawGround(yWorld = 0, xMin = -12, xMax = 12) {
    const ctx = this.ctx;
    const c = this.colors;
    const p1 = this.toScreen(xMin, yWorld);
    const p2 = this.toScreen(xMax, yWorld);
    const h = 26;
    const w = p2.x - p1.x;

    ctx.save();
    const benchGrad = ctx.createLinearGradient(0, p1.y, 0, p1.y + h);
    benchGrad.addColorStop(0, c.groundFill);
    benchGrad.addColorStop(0.22, this._shadeColor(c.groundFill, this.isDark ? 10 : -4));
    benchGrad.addColorStop(1, this._shadeColor(c.groundFill, -22));
    ctx.fillStyle = benchGrad;
    ctx.fillRect(p1.x, p1.y, w, h);

    // Top specular chamfer strip
    ctx.fillStyle = this.isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(255, 255, 255, 0.45)';
    ctx.fillRect(p1.x, p1.y + 1, w, 3);

    // Hatching strokes
    ctx.strokeStyle = c.gridMajor;
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = p1.x; x < p2.x; x += 12) {
      ctx.moveTo(x, p1.y + 2);
      ctx.lineTo(x - 10, p1.y + h);
    }
    ctx.stroke();

    // Top datum line
    ctx.strokeStyle = c.groundLine;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(p1.x, p1.y);
    ctx.lineTo(p2.x, p2.y);
    ctx.stroke();
    ctx.restore();
  }

  /**
   * PhET / 3Blue1Brown-grade Anti-Aliased Vector Arrow
   * Exact tip-to-tail proportional geometry + deferred collision-free pill badge!
   */
  drawVector(wx, wy, dx, dy, opts = {}) {
    if (!this.showVectors && !opts.alwaysVisible) return;
    const mag = Math.hypot(dx, dy);
    if (mag < 1e-4) return;

    const p1 = this.toScreen(wx, wy);
    const p2 = this.toScreen(wx + dx, wy + dy);
    const lenPx = Math.hypot(p2.x - p1.x, p2.y - p1.y);
    if (lenPx < 6) return;

    const color = opts.color || PALETTE.red;
    const lineW = opts.width || clamp(lenPx * 0.045, 2.4, 3.8);
    const headLen = clamp(lenPx * 0.26, 9, 17);
    const headW = headLen * 0.56;
    const angle = Math.atan2(p2.y - p1.y, p2.x - p1.x);

    const shaftEndX = p2.x - Math.cos(angle) * (headLen * 0.82);
    const shaftEndY = p2.y - Math.sin(angle) * (headLen * 0.82);

    const ctx = this.ctx;
    ctx.save();

    // FBD Mode: Orthogonal X/Y vector component projections & live angle arc
    if (this.showFBD && Math.abs(p2.x - p1.x) > 16 && Math.abs(p2.y - p1.y) > 16) {
      ctx.save();
      ctx.setLineDash([4, 4]);
      ctx.lineWidth = 1.6;
      ctx.strokeStyle = color;
      ctx.globalAlpha = 0.72;
      ctx.beginPath();
      // Horizontal component (p1 -> (p2.x, p1.y))
      ctx.moveTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p1.y);
      // Vertical component ((p2.x, p1.y) -> p2)
      ctx.lineTo(p2.x, p2.y);
      ctx.stroke();

      // Right-angle corner tick at (p2.x, p1.y)
      ctx.setLineDash([]);
      const sq = 7;
      const sx = p2.x > p1.x ? -sq : sq;
      const sy = p2.y > p1.y ? sq : -sq;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(p2.x + sx, p1.y);
      ctx.lineTo(p2.x + sx, p1.y + sy);
      ctx.lineTo(p2.x, p1.y + sy);
      ctx.stroke();

      // Angle arc at origin p1 relative to horizontal
      const horizAngle = p2.x >= p1.x ? 0 : Math.PI;
      let diff = angle - horizAngle;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      const arcR = clamp(lenPx * 0.28, 16, 30);
      ctx.beginPath();
      ctx.arc(p1.x, p1.y, arcR, horizAngle, horizAngle + diff, diff < 0);
      ctx.stroke();

      // Live acute angle readout + component labels
      const deg = Math.round(Math.abs(Math.atan2(dy, dx) * 180 / Math.PI));
      const acuteDeg = deg > 90 ? 180 - deg : deg;
      const midArc = horizAngle + diff * 0.5;
      const tx = p1.x + Math.cos(midArc) * (arcR + 13);
      const ty = p1.y + Math.sin(midArc) * (arcR + 13);
      ctx.globalAlpha = 0.95;
      ctx.font = '600 10.5px "JetBrains Mono", monospace';
      ctx.fillStyle = color;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`${acuteDeg}°`, tx, ty);

      const baseSym = (opts.label || '').split(/[\s=]/)[0].replace(/[^A-Za-zα-ωΑ-Ω]/g, '') || 'V';
      ctx.font = '600 10px "Outfit", sans-serif';
      ctx.fillText(`${baseSym}x`, (p1.x + p2.x) * 0.5, p1.y + (p2.y > p1.y ? -9 : 10));
      ctx.fillText(`${baseSym}y`, p2.x + (p2.x > p1.x ? 13 : -13), (p1.y + p2.y) * 0.5);
      ctx.restore();
    }

    // Subtle crisp contrast halo so vectors pop over any apparatus
    ctx.strokeStyle = this.isDark ? 'rgba(11, 17, 32, 0.72)' : 'rgba(255, 255, 255, 0.85)';
    ctx.lineWidth = lineW + 3.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(p1.x, p1.y);
    ctx.lineTo(shaftEndX, shaftEndY);
    ctx.stroke();

    // Main vector shaft
    ctx.strokeStyle = color;
    ctx.lineWidth = lineW;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(p1.x, p1.y);
    ctx.lineTo(shaftEndX, shaftEndY);
    ctx.stroke();

    // Sleek tail origin dot
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(p1.x, p1.y, lineW * 0.85, 0, Math.PI * 2);
    ctx.fill();

    // Machined aerodynamic arrowhead triangle
    ctx.translate(p2.x, p2.y);
    ctx.rotate(angle);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(-headLen, -headW);
    ctx.lineTo(-headLen * 0.78, 0);
    ctx.lineTo(-headLen, headW);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
    ctx.strokeStyle = this.isDark ? 'rgba(11, 17, 32, 0.65)' : 'rgba(255, 255, 255, 0.8)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.restore();

    // Register arrow segment for label-vs-arrow anti-collision
    this._arrowSegs.push({ x1: p1.x, y1: p1.y, x2: p2.x, y2: p2.y });

    if (opts.label) {
      const offsetDist = 18;
      const lx = p2.x + Math.cos(angle) * offsetDist;
      const ly = p2.y + Math.sin(angle) * offsetDist;
      this.queueLabel(opts.label, lx, ly, {
        color,
        anchorX: p2.x,
        anchorY: p2.y,
        isVector: true,
        screenCoords: true
      });
    }
  }

  /**
   * Optical Light Ray with glowing beam + mid-ray directional chevron (NOT a force arrow!)
   */
  drawLightRay(wx1, wy1, wx2, wy2, opts = {}) {
    const p1 = this.toScreen(wx1, wy1);
    const p2 = this.toScreen(wx2, wy2);
    const color = opts.color || '#ef4444';
    const dashed = Boolean(opts.dashed);
    const ctx = this.ctx;

    ctx.save();
    if (dashed) {
      ctx.setLineDash([6, 5]);
      ctx.strokeStyle = color;
      ctx.globalAlpha = 0.65;
      ctx.lineWidth = 1.8;
    } else {
      // Soft laser glow
      ctx.strokeStyle = color;
      ctx.globalAlpha = 0.22;
      ctx.lineWidth = 7;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.stroke();

      ctx.globalAlpha = 0.96;
      ctx.lineWidth = 2.4;
    }

    ctx.beginPath();
    ctx.moveTo(p1.x, p1.y);
    ctx.lineTo(p2.x, p2.y);
    ctx.stroke();

    // Delicate mid-ray directional chevron '>'
    if (!dashed && opts.chevron !== false) {
      const mx = (p1.x + p2.x) * 0.5;
      const my = (p1.y + p2.y) * 0.5;
      const ang = Math.atan2(p2.y - p1.y, p2.x - p1.x);
      ctx.setLineDash([]);
      ctx.translate(mx, my);
      ctx.rotate(ang);
      ctx.strokeStyle = color;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(-6, -5);
      ctx.lineTo(3, 0);
      ctx.lineTo(-6, 5);
      ctx.stroke();
    }
    ctx.restore();
  }

  /** Machined metallic mass block with beveled highlight, rivets & centered etched label */
  drawBlock(wx, wy, wWorld, hWorld, opts = {}) {
    const p = this.toScreen(wx, wy);
    const pw = wWorld * this.scale;
    const ph = hWorld * this.scale;
    const angle = -(opts.angleRad || 0);
    const fill = opts.color || '#3b82f6';
    const ctx = this.ctx;

    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(angle);

    // Fast drop shadow (zero multi-pass shadowBlur overhead at 60fps)
    ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
    this._roundRect(ctx, -pw / 2 + 2, -ph / 2 + 4, pw, ph, 6);
    ctx.fill();

    const grad = ctx.createLinearGradient(-pw / 2, -ph / 2, pw / 2, ph / 2);
    grad.addColorStop(0, this._shadeColor(fill, 18));
    grad.addColorStop(0.35, fill);
    grad.addColorStop(1, this._shadeColor(fill, -30));
    ctx.fillStyle = grad;

    this._roundRect(ctx, -pw / 2, -ph / 2, pw, ph, 6);
    ctx.fill();

    ctx.save();
    ctx.shadowColor = 'transparent';
    ctx.clip();
    if (this._steelPat) {
      ctx.globalAlpha = 0.20;
      ctx.fillStyle = this._steelPat;
      ctx.fillRect(-pw / 2, -ph / 2, pw, ph);
    }
    // Top machined specular rim
    const topGlow = ctx.createLinearGradient(0, -ph / 2, 0, -ph / 2 + Math.max(4, ph * 0.25));
    topGlow.addColorStop(0, 'rgba(255, 255, 255, 0.42)');
    topGlow.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.globalAlpha = 1;
    ctx.fillStyle = topGlow;
    ctx.fillRect(-pw / 2, -ph / 2, pw, Math.max(4, ph * 0.25));
    ctx.restore();

    ctx.shadowColor = 'transparent';
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.44)';
    ctx.lineWidth = 1.5;
    this._roundRect(ctx, -pw / 2, -ph / 2, pw, ph, 6);
    ctx.stroke();

    // Subtle machined corner rivets for blocks large enough
    if (pw >= 32 && ph >= 24) {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.32)';
      const rx = pw / 2 - 5.5;
      const ry = ph / 2 - 5.5;
      [[-rx, -ry], [rx, -ry], [-rx, ry], [rx, ry]].forEach(([cx, cy]) => {
        ctx.beginPath();
        ctx.arc(cx, cy, 1.5, 0, Math.PI * 2);
        ctx.fill();
      });
    }

    if (opts.label) {
      ctx.fillStyle = '#ffffff';
      drawRichText(ctx, opts.label, 0, 0, 12, '700', 'center');
    }
    ctx.restore();
  }

  /** Insulated panel with four captive brass mounting screws. */
  drawCircuitPanel(left, top, right, bottom) {
    const a = this.toScreen(left, top);
    const b = this.toScreen(right, bottom);
    const { ctx } = this;
    const w = b.x - a.x;
    const h = b.y - a.y;
    const gradient = ctx.createLinearGradient(a.x, a.y, a.x, b.y);
    gradient.addColorStop(0, this.isDark ? '#243945' : '#f8fcfb');
    gradient.addColorStop(1, this.isDark ? '#142631' : '#e2edee');
    ctx.save();
    ctx.fillStyle = gradient;
    ctx.strokeStyle = this.isDark ? '#55747e' : '#90aaae';
    ctx.lineWidth = 1.15;
    ctx.beginPath();
    ctx.roundRect(a.x, a.y, w, h, Math.min(12, w / 12, h / 12));
    ctx.shadowColor = this.isDark ? '#0005' : '#214c5026';
    ctx.shadowBlur = 12;
    ctx.shadowOffsetY = 4;
    ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.stroke();
    const inset = Math.min(12, w / 8, h / 8);
    const fastenerRadius = Math.min(2.5, inset / 3);
    for (const x of [a.x + inset, b.x - inset]) {
      for (const y of [a.y + inset, b.y - inset]) {
        ctx.fillStyle = this.isDark ? '#6c848d' : '#b1c5c9';
        ctx.strokeStyle = this.isDark ? '#99b2b7' : '#7d989e';
        ctx.beginPath();
        ctx.arc(x, y, fastenerRadius, 0, 2 * Math.PI);
        ctx.fill();
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  drawCircuitTerminal(wx, wy, color) {
    const { x, y } = this.toScreen(wx, wy);
    const radius = clamp(this.scale * 0.24, 3.5, 8);
    const { ctx } = this;
    ctx.save();
    ctx.fillStyle = '#182432';
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, 2 * Math.PI);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#e2bd76';
    ctx.beginPath();
    ctx.arc(x, y, radius * 0.42, 0, 2 * Math.PI);
    ctx.fill();
    ctx.restore();
  }

  /** Show the same intensity profile on a detector strip and its adjacent trace. */
  drawFringeScreen(wx, halfHeight, { extentMm, intensityAt, color, markerMm }) {
    const top = this.toScreen(wx, halfHeight);
    const bottom = this.toScreen(wx, -halfHeight);
    const h = bottom.y - top.y;
    const strip = clamp(this.scale * 0.43, 17, 30);
    const traceX = top.x + strip + 9;
    const traceW = Math.max(8, Math.min(this.scale * 1.42, this.width - traceX - 9));
    const { ctx } = this;
    const samples = Math.max(360, Math.ceil(h * 1.5));
    const dy = h / samples;
    const intensity = Array.from({ length: samples + 1 }, (_, i) =>
      intensityAt((1 - 2 * i / samples) * extentMm));

    ctx.save();
    ctx.fillStyle = this.isDark ? '#09121e' : '#e1e9f1';
    ctx.strokeStyle = this.colors.metal;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(top.x - 5, top.y - 6, traceX + traceW - top.x + 10, h + 12, 6);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#060a14';
    ctx.fillRect(top.x, top.y, strip, h);
    ctx.fillStyle = color;
    for (let i = 0; i < samples; i++) {
      ctx.globalAlpha = Math.sqrt((intensity[i] + intensity[i + 1]) * 0.5);
      ctx.fillRect(top.x + 1, top.y + i * dy, strip - 2, dy + 0.28);
    }
    ctx.globalAlpha = 1;

    ctx.strokeStyle = this.colors.axis;
    ctx.setLineDash([3, 4]);
    for (const fraction of [0.25, 0.5, 0.75]) {
      const y = top.y + fraction * h;
      ctx.beginPath();
      ctx.moveTo(traceX, y);
      ctx.lineTo(traceX + traceW, y);
      ctx.stroke();
    }
    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.moveTo(traceX, top.y);
    intensity.forEach((sample, index) => ctx.lineTo(traceX + sample * traceW, top.y + index * dy));
    ctx.lineTo(traceX, bottom.y);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.globalAlpha = 0.22;
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.strokeStyle = this.isDark ? '#9beed9' : '#086858';
    ctx.lineWidth = 1.65;
    ctx.beginPath();
    intensity.forEach((sample, index) => {
      const x = traceX + sample * traceW;
      const y = top.y + index * dy;
      if (index === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.stroke();

    if (markerMm <= extentMm) {
      ctx.strokeStyle = this.isDark ? '#fcd58b' : '#8a5200';
      ctx.lineWidth = 1.1;
      for (const sign of [-1, 1]) {
        const y = top.y + h * (0.5 + sign * markerMm / (2 * extentMm));
        ctx.beginPath();
        ctx.moveTo(top.x - 4, y);
        ctx.lineTo(top.x + 4, y);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  /** Render a metal sphere or a top-view machined disk at its world-space center. */
  drawMechanicsBody(wx, wy, radius, { color = PALETTE.blue, disk = false, label, minPx = 0 } = {}) {
    const { x, y } = this.toScreen(wx, wy);
    const r = Math.max(minPx, radius * this.scale);
    if (r <= 0) return;
    const { ctx } = this;
    const edge = this.isDark ? '#9aafc7' : '#34475b';
    ctx.save();
    ctx.translate(x, y);
    const metal = ctx.createRadialGradient(-r * 0.41, -r * 0.49, 0, 0, 0, r);
    metal.addColorStop(0, this._shadeColor(color, 75));
    metal.addColorStop(0.38, color);
    metal.addColorStop(0.78, this._shadeColor(color, -24));
    metal.addColorStop(1, this._shadeColor(color, -55));

    ctx.fillStyle = disk ? '#152332' : metal;
    ctx.strokeStyle = edge;
    ctx.lineWidth = Math.max(0.65, r * 0.06);
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    if (disk) {
      ctx.fillStyle = metal;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.83, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(230,241,252,.55)';
      ctx.stroke();
    }
    if (r >= 7) {
      ctx.strokeStyle = 'rgba(248,252,255,.68)';
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(0, 0, r * (disk ? 0.70 : 0.80), -2.58, -1.50);
      ctx.stroke();
    }
    if (label && r >= 9) {
      ctx.fillStyle = '#0f1a28';
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.51, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff';
      drawRichText(ctx, label, 0, 0.5, clamp(r * 0.67, 8, 13), '800', 'center');
    }
    ctx.restore();
  }

  /** Side elevation. The world anchor lies on the track below the chassis center. */
  drawCart(wx, wy, wWorld = 1.4, hWorld = 0.55, opts = {}) {
    const { x, y } = this.toScreen(wx, wy);
    const pw = wWorld * this.scale;
    const ph = hWorld * this.scale;
    const road = opts.style === 'road';
    const radius = hWorld * (road ? 0.27 : 0.30);
    const wheelR = radius * this.scale;
    const fill = opts.color || '#2563eb';
    const facing = road && opts.facing < 0 ? -1 : 1;
    const wheelSpin = Number.isFinite(opts.travel) ? opts.travel / radius : (opts.wheelAngle ?? 0);
    const ctx = this.ctx;

    ctx.save();
    ctx.translate(x, y);
    if (opts.angleRad) ctx.rotate(-opts.angleRad);

    ctx.fillStyle = this.isDark ? 'rgba(0,0,0,.36)' : 'rgba(15,23,42,.19)';
    ctx.beginPath();
    ctx.ellipse(0, -wheelR * 0.10, pw * 0.50, wheelR * 0.18, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.scale(pw * facing, ph);
    const body = ctx.createLinearGradient(0, -1.12, 0, -0.24);
    body.addColorStop(0, this._shadeColor(fill, 46));
    body.addColorStop(0.48, fill);
    body.addColorStop(1, this._shadeColor(fill, -34));
    ctx.fillStyle = body;
    ctx.beginPath();
    if (road) {
      ctx.moveTo(-0.5, -0.34);
      ctx.quadraticCurveTo(-0.51, -0.58, -0.46, -0.70);
      ctx.lineTo(-0.33, -0.77);
      ctx.quadraticCurveTo(-0.25, -1.10, -0.12, -1.14);
      ctx.lineTo(0.10, -1.14);
      ctx.quadraticCurveTo(0.20, -1.13, 0.29, -0.78);
      ctx.lineTo(0.43, -0.69);
      ctx.quadraticCurveTo(0.49, -0.65, 0.50, -0.48);
      ctx.lineTo(0.49, -0.28);
      ctx.lineTo(-0.46, -0.27);
    } else {
      ctx.roundRect(-0.50, -0.89, 1, 0.61, 0.10);
    }
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = this.isDark ? 'rgba(230,242,255,.65)' : 'rgba(20,39,61,.64)';
    ctx.lineWidth = 0.015;
    ctx.stroke();

    if (road) {
      const glass = ctx.createLinearGradient(0, -1.10, 0, -0.77);
      glass.addColorStop(0, '#94bccf');
      glass.addColorStop(1, '#233c58');
      ctx.fillStyle = glass;
      ctx.beginPath();
      ctx.moveTo(-0.26, -0.80);
      ctx.quadraticCurveTo(-0.21, -1.05, -0.12, -1.07);
      ctx.lineTo(0.09, -1.07);
      ctx.quadraticCurveTo(0.15, -1.07, 0.23, -0.80);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#233246';
      ctx.fillRect(-0.017, -1.075, 0.024, 0.29);
      ctx.strokeStyle = this._shadeColor(fill, -38);
      ctx.beginPath();
      ctx.moveTo(0.12, -0.78);
      ctx.quadraticCurveTo(0.15, -0.56, 0.09, -0.33);
      ctx.moveTo(0.03, -0.71);
      ctx.lineTo(0.09, -0.71);
      ctx.stroke();
      ctx.fillStyle = '#fff1ce';
      ctx.fillRect(0.424, -0.65, 0.055, 0.078);
      ctx.fillStyle = '#fb7185';
      ctx.fillRect(-0.487, -0.64, 0.052, 0.087);
    } else {
      ctx.fillStyle = this._shadeColor(fill, 40);
      ctx.fillRect(-0.42, -0.92, 0.84, 0.09);
      ctx.fillStyle = '#314354';
      for (const end of [-0.48, 0.36]) ctx.fillRect(end, -0.72, 0.12, 0.16);
      ctx.fillStyle = 'rgba(225,240,249,.52)';
      for (const mount of [-0.28, 0.28]) {
        ctx.beginPath();
        ctx.ellipse(mount, -0.63, 0.029, 0.056, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.fillStyle = 'rgba(13,24,39,.50)';
    ctx.fillRect(-0.47, -0.40, 0.94, 0.10);
    ctx.restore();

    const wheelFill = ctx.createLinearGradient(0, -2 * wheelR, 0, 0);
    wheelFill.addColorStop(0, '#354353');
    wheelFill.addColorStop(1, '#111a23');
    for (const offset of [-0.30, 0.30]) {
      const hubX = pw * offset;
      ctx.fillStyle = wheelFill;
      ctx.beginPath();
      ctx.arc(hubX, -wheelR, wheelR, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = this.isDark ? '#728496' : '#415467';
      ctx.lineWidth = Math.max(0.45, wheelR * 0.10);
      ctx.stroke();

      ctx.save();
      ctx.translate(hubX, -wheelR);
      ctx.rotate(wheelSpin);
      ctx.fillStyle = '#6e859a';
      ctx.beginPath();
      ctx.arc(0, 0, wheelR * 0.72, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#d9e9f4';
      ctx.lineWidth = Math.max(0.4, wheelR * 0.15);
      ctx.beginPath();
      for (let spoke = 0; spoke < 5; spoke++) {
        const angle = spoke * Math.PI * 2 / 5;
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(angle) * wheelR * 0.58, Math.sin(angle) * wheelR * 0.58);
      }
      ctx.stroke();
      ctx.fillStyle = '#f3ca81';
      ctx.beginPath();
      ctx.arc(wheelR * 0.43, 0, wheelR * 0.13, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    if (opts.label && pw >= 22) {
      const size = clamp(ph * 0.35, 8, 13);
      ctx.fillStyle = '#fff';
      drawRichText(ctx, opts.label, 0, -ph * (road ? 0.58 : 0.61), size, '800', 'center');
    }
    ctx.restore();
  }

  /** Realistic 3D-Shaded Helical Coil Spring between two world points */
  drawSpring(wx1, wy1, wx2, wy2, coils = 10, widthWorld = 0.28, color = null) {
    const p1 = this.toScreen(wx1, wy1);
    const p2 = this.toScreen(wx2, wy2);
    const dx = p2.x - p1.x;
    const dy = p2.y - p1.y;
    const len = Math.hypot(dx, dy);
    if (len < 8) return;

    const ang = Math.atan2(dy, dx);
    const amp = widthWorld * this.scale * 0.5;
    const lead = Math.min(14, len * 0.12);
    const span = len - 2 * lead;

    const ctx = this.ctx;
    ctx.save();
    ctx.translate(p1.x, p1.y);
    ctx.rotate(ang);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    const buildPath = (yOff = 0) => {
      ctx.beginPath();
      ctx.moveTo(0, yOff);
      ctx.lineTo(lead, yOff);
      const steps = coils * 10;
      for (let i = 1; i <= steps; i++) {
        const u = i / steps;
        const x = lead + u * span;
        const y = Math.sin(u * coils * Math.PI * 2) * amp + yOff;
        ctx.lineTo(x, y);
      }
      ctx.lineTo(len, yOff);
    };

    // Subtle drop shadow
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.36)';
    ctx.lineWidth = 4.6;
    buildPath(2.2);
    ctx.stroke();

    // Main metallic steel coil
    const steelGrad = ctx.createLinearGradient(0, -amp, 0, amp);
    const base = color || (this.isDark ? '#cbd5e1' : '#64748b');
    steelGrad.addColorStop(0, this.isDark ? '#f8fafc' : '#94a3b8');
    steelGrad.addColorStop(0.5, base);
    steelGrad.addColorStop(1, this.isDark ? '#334155' : '#1e293b');
    ctx.strokeStyle = steelGrad;
    ctx.lineWidth = 3.2;
    buildPath(0);
    ctx.stroke();

    // Specular steel highlight
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.42)';
    ctx.lineWidth = 1.0;
    buildPath(-0.9);
    ctx.stroke();

    ctx.restore();
  }

  /** Grooved Laboratory Pulley Wheel */
  drawPulley(wx, wy, rWorld = 0.35, spinRad = 0) {
    const p = this.toScreen(wx, wy);
    const r = rWorld * this.scale;
    const ctx = this.ctx;
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(spinRad);

    ctx.fillStyle = this.colors.metalDark;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = this.colors.metalLight;
    ctx.lineWidth = 3;
    ctx.stroke();

    // Spokes
    ctx.strokeStyle = this.colors.metal;
    ctx.lineWidth = 2;
    for (let k = 0; k < 4; k++) {
      const a = (k * Math.PI) / 4;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * -r * 0.78, Math.sin(a) * -r * 0.78);
      ctx.lineTo(Math.cos(a) * r * 0.78, Math.sin(a) * r * 0.78);
      ctx.stroke();
    }
    // Center brass hub
    ctx.fillStyle = '#f59e0b';
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.24, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  /** Taut cord / rope line */
  drawCord(wx1, wy1, wx2, wy2, color = null) {
    const p1 = this.toScreen(wx1, wy1);
    const p2 = this.toScreen(wx2, wy2);
    const ctx = this.ctx;
    ctx.save();
    ctx.strokeStyle = color || this.colors.metalLight;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(p1.x, p1.y);
    ctx.lineTo(p2.x, p2.y);
    ctx.stroke();
    ctx.restore();
  }

  /** Graduated Angle Arc / Protractor */
  drawAngleArc(wx, wy, rWorld, startRad, endRad, label = '', color = PALETTE.amber) {
    const p = this.toScreen(wx, wy);
    const r = rWorld * this.scale;
    const ctx = this.ctx;
    ctx.save();
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.globalAlpha = 0.16;
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    ctx.arc(p.x, p.y, r, -startRad, -endRad, endRad > startRad);
    ctx.closePath();
    ctx.fill();

    ctx.globalAlpha = 0.9;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(p.x, p.y, r, -startRad, -endRad, endRad > startRad);
    ctx.stroke();
    ctx.restore();

    if (label) {
      const mid = (startRad + endRad) * 0.5;
      const lr = rWorld + 0.36;
      this.queueLabel(label, wx + Math.cos(mid) * lr, wy + Math.sin(mid) * lr, { color });
    }
  }

  /**
   * Photorealistic Laminated Silicon-Steel Transformer Core
   * Renders brushed metallic sheets, lamination lines, corner bolts, inner window, and animated magnetic flux Φ(t)
   */
  drawLaminatedCore(cx, cy, outerW, outerH, legW, opts = {}) {
    const ctx = this.ctx;
    const pLT = this.toScreen(cx - outerW / 2, cy + outerH / 2);
    const pRB = this.toScreen(cx + outerW / 2, cy - outerH / 2);
    const pw = pRB.x - pLT.x;
    const ph = pRB.y - pLT.y;
    const legPx = legW * this.scale;

    ctx.save();
    // Subtle drop shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.34)';
    ctx.beginPath();
    ctx.roundRect(pLT.x + 5, pLT.y + 7, pw, ph, 8);
    ctx.fill();

    // Brushed silicon-steel metallic body
    const metalGrad = ctx.createLinearGradient(pLT.x, pLT.y, pRB.x, pRB.y);
    if (this.isDark) {
      metalGrad.addColorStop(0, '#475569');
      metalGrad.addColorStop(0.28, '#64748b');
      metalGrad.addColorStop(0.55, '#334155');
      metalGrad.addColorStop(0.82, '#475569');
      metalGrad.addColorStop(1, '#1e293b');
    } else {
      metalGrad.addColorStop(0, '#cbd5e1');
      metalGrad.addColorStop(0.32, '#e2e8f0');
      metalGrad.addColorStop(0.6, '#94a3b8');
      metalGrad.addColorStop(1, '#64748b');
    }

    ctx.fillStyle = metalGrad;
    ctx.beginPath();
    ctx.roundRect(pLT.x, pLT.y, pw, ph, 7);
    ctx.fill();

    // Laminated sheet striations (fine horizontal grain)
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(pLT.x, pLT.y, pw, ph, 7);
    ctx.clip();
    ctx.strokeStyle = this.isDark ? 'rgba(255,255,255,0.06)' : 'rgba(15,23,42,0.08)';
    ctx.lineWidth = 1;
    for (let y = pLT.y + 4; y < pRB.y; y += 4.5) {
      ctx.beginPath();
      ctx.moveTo(pLT.x, y);
      ctx.lineTo(pRB.x, y);
      ctx.stroke();
    }
    ctx.restore();

    // Outer bevel stroke
    ctx.strokeStyle = this.isDark ? '#94a3b8' : '#475569';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.roundRect(pLT.x, pLT.y, pw, ph, 7);
    ctx.stroke();

    // Inner hollow window cutout
    const inX = pLT.x + legPx;
    const inY = pLT.y + legPx;
    const inW = pw - 2 * legPx;
    const inH = ph - 2 * legPx;
    ctx.fillStyle = this.colors.bg;
    ctx.beginPath();
    ctx.roundRect(inX, inY, inW, inH, 4);
    ctx.fill();
    ctx.strokeStyle = this.isDark ? '#1e293b' : '#475569';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Corner assembly bolts/rivets
    const bOff = legPx * 0.42;
    const corners = [
      [pLT.x + bOff, pLT.y + bOff],
      [pRB.x - bOff, pLT.y + bOff],
      [pLT.x + bOff, pRB.y - bOff],
      [pRB.x - bOff, pRB.y - bOff]
    ];
    for (const [bx, by] of corners) {
      ctx.fillStyle = this.isDark ? '#1e293b' : '#64748b';
      ctx.beginPath();
      ctx.arc(bx, by, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = this.isDark ? '#94a3b8' : '#e2e8f0';
      ctx.beginPath();
      ctx.arc(bx - 1, by - 1, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }

    // Glowing pulsating magnetic flux loop Φ(t) inside the steel core
    const flux = opts.flux ?? 0;
    const phase = opts.phase ?? 0;
    const fluxMag = Math.abs(flux);
    if (fluxMag > 0.02 || opts.showFluxAlways) {
      const fx = pLT.x + legPx * 0.5;
      const fy = pLT.y + legPx * 0.5;
      const fw = pw - legPx;
      const fh = ph - legPx;
      const dir = flux >= 0 ? 1 : -1;

      ctx.save();
      ctx.strokeStyle = '#22d3ee';
      ctx.globalAlpha = 0.22 + 0.68 * fluxMag;
      ctx.lineWidth = 2.6;
      ctx.setLineDash([10, 8]);
      ctx.lineDashOffset = -phase * 22 * dir;
      ctx.beginPath();
      ctx.roundRect(fx, fy, fw, fh, 5);
      ctx.stroke();

      // Secondary soft glow pass
      ctx.globalAlpha = 0.14 * fluxMag;
      ctx.lineWidth = 7;
      ctx.setLineDash([]);
      ctx.beginPath();
      ctx.roundRect(fx, fy, fw, fh, 5);
      ctx.stroke();

      // Flux directional chevrons on top and bottom yokes
      ctx.globalAlpha = 0.45 + 0.55 * fluxMag;
      ctx.fillStyle = '#38bdf8';
      const drawChevron = (ax, ay, angle) => {
        ctx.save();
        ctx.translate(ax, ay);
        ctx.rotate(angle);
        ctx.beginPath();
        ctx.moveTo(6, 0);
        ctx.lineTo(-4, -4.5);
        ctx.lineTo(-2, 0);
        ctx.lineTo(-4, 4.5);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      };
      drawChevron(fx + fw * 0.5, fy, dir > 0 ? 0 : Math.PI);
      drawChevron(fx + fw * 0.5, fy + fh, dir > 0 ? Math.PI : 0);
      ctx.restore();
    }
    ctx.restore();
  }

  /**
   * Wire-by-Wire 3D-Shaded Helical Copper Coil Winding
   * Wraps realistically around a core leg with bakelite bobbin flanges, specular copper enamel strands,
   * and animated current pulses flowing turn-by-turn.
   */
  drawCopperCoil(cx, cy, coreW, coilH, turns, opts = {}) {
    const ctx = this.ctx;
    const nVis = Math.max(4, Math.min(26, Math.round(turns)));
    const pTop = this.toScreen(cx, cy + coilH / 2);
    const pBot = this.toScreen(cx, cy - coilH / 2);
    const hPx = pBot.y - pTop.y;
    const halfW = (coreW * 0.5 + 0.14) * this.scale;
    const pitch = hPx / nVis;
    const wireThick = Math.max(2.6, Math.min(6.2, pitch * 0.68));
    const phase = opts.phase ?? 0;
    const current = opts.current ?? 0;
    const tint = opts.tint || 'copper'; // 'copper' | 'emerald' | 'blue'

    const cDark = tint === 'emerald' ? '#065f46' : tint === 'blue' ? '#1e3a8a' : '#78350f';
    const cMid = tint === 'emerald' ? '#10b981' : tint === 'blue' ? '#3b82f6' : '#d97706';
    const cLight = tint === 'emerald' ? '#a7f3d0' : tint === 'blue' ? '#bfdbfe' : '#fde68a';

    ctx.save();
    // 1. Bakelite Insulator Bobbin Flanges (top & bottom collars)
    const flangeW = halfW * 2 + 12;
    const flangeH = 6;
    ctx.fillStyle = this.isDark ? '#27272a' : '#3f3f46';
    ctx.strokeStyle = this.isDark ? '#52525b' : '#18181b';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.roundRect(pTop.x - flangeW / 2, pTop.y - flangeH - 1, flangeW, flangeH, 2.5);
    ctx.roundRect(pBot.x - flangeW / 2, pBot.y + 1, flangeW, flangeH, 2.5);
    ctx.fill();
    ctx.stroke();

    // 2. Back half-turns (wrapping behind core leg)
    ctx.strokeStyle = cDark;
    ctx.lineWidth = wireThick * 0.88;
    ctx.lineCap = 'round';
    for (let i = 0; i < nVis; i++) {
      const y1 = pTop.y + (i + 0.18) * pitch;
      const y2 = pTop.y + (i + 0.82) * pitch;
      ctx.beginPath();
      ctx.moveTo(pTop.x - halfW - 3, y1);
      ctx.quadraticCurveTo(pTop.x - halfW - 9, (y1 + y2) * 0.5, pTop.x - halfW - 1, y2);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(pTop.x + halfW + 1, y1);
      ctx.quadraticCurveTo(pTop.x + halfW + 9, (y1 + y2) * 0.5, pTop.x + halfW + 3, y2);
      ctx.stroke();
    }

    // 3. Front helical copper enamel wires (each wire individually shaded in 3D!)
    const wireGrad = ctx.createLinearGradient(pTop.x - halfW, 0, pTop.x + halfW, 0);
    wireGrad.addColorStop(0, cDark);
    wireGrad.addColorStop(0.24, cMid);
    wireGrad.addColorStop(0.46, cLight);
    wireGrad.addColorStop(0.72, cMid);
    wireGrad.addColorStop(1, cDark);

    for (let i = 0; i < nVis; i++) {
      const yL = pTop.y + (i + 0.32) * pitch;
      const yR = pTop.y + (i + 0.68) * pitch;
      const ctrlY = (yL + yR) * 0.5 + pitch * 0.16;

      // Cast shadow beneath each copper strand
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.42)';
      ctx.lineWidth = wireThick + 1.2;
      ctx.beginPath();
      ctx.moveTo(pTop.x - halfW - 2, yL + 1.8);
      ctx.quadraticCurveTo(pTop.x, ctrlY + 1.8, pTop.x + halfW + 2, yR + 1.8);
      ctx.stroke();

      // Shaded metallic copper strand
      ctx.strokeStyle = wireGrad;
      ctx.lineWidth = wireThick;
      ctx.beginPath();
      ctx.moveTo(pTop.x - halfW - 2, yL);
      ctx.quadraticCurveTo(pTop.x, ctrlY, pTop.x + halfW + 2, yR);
      ctx.stroke();

      // Thin specular enamel highlight along wire crest
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
      ctx.lineWidth = Math.max(0.8, wireThick * 0.22);
      ctx.beginPath();
      ctx.moveTo(pTop.x - halfW * 0.65, yL - wireThick * 0.18);
      ctx.quadraticCurveTo(pTop.x, ctrlY - wireThick * 0.22, pTop.x + halfW * 0.55, yR - wireThick * 0.18);
      ctx.stroke();

      // Animated current pulse sliding across coil turns
      if (Math.abs(current) > 0.05) {
        const u = ((phase * 0.55 * Math.sign(current) + i * 0.27) % 1 + 1) % 1;
        const px = (1 - u) * (1 - u) * (pTop.x - halfW) + 2 * (1 - u) * u * pTop.x + u * u * (pTop.x + halfW);
        const py = (1 - u) * (1 - u) * yL + 2 * (1 - u) * u * ctrlY + u * u * yR;
        ctx.fillStyle = '#ffffff';
        ctx.globalAlpha = 0.72 * Math.min(1, Math.abs(current));
        ctx.beginPath();
        ctx.arc(px, py, Math.max(1.8, wireThick * 0.38), 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      }
    }
    ctx.restore();
  }

  /**
   * Photorealistic Incandescent Laboratory Bulb with Glowing Tungsten Filament & Volumetric Halo
   */
  drawIncandescentBulb(wx, wy, rWorld = 0.52, brightness = 0.6, opts = {}) {
    const p = this.toScreen(wx, wy);
    const r = rWorld * this.scale;
    const b = Math.max(0, Math.min(1.2, brightness));
    const ctx = this.ctx;

    ctx.save();
    // Volumetric warm light bloom
    if (b > 0.02) {
      const haloR = r * (2.2 + b * 2.1);
      const halo = ctx.createRadialGradient(p.x, p.y, r * 0.15, p.x, p.y, haloR);
      halo.addColorStop(0, `rgba(254, 240, 138, ${Math.min(0.85, b * 0.72)})`);
      halo.addColorStop(0.35, `rgba(251, 191, 36, ${Math.min(0.42, b * 0.34)})`);
      halo.addColorStop(1, 'rgba(251, 191, 36, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(p.x, p.y, haloR, 0, Math.PI * 2);
      ctx.fill();
    }

    // Threaded brass Edison screw base + realistic porcelain/bakelite lamp holder socket with 2 brass binding posts
    const baseW = r * 0.76;
    const baseH = r * 0.56;
    const baseY = p.y + r * 0.80;
    const brassGrad = ctx.createLinearGradient(p.x - baseW / 2, baseY, p.x + baseW / 2, baseY);
    brassGrad.addColorStop(0, '#713f12');
    brassGrad.addColorStop(0.4, '#d97706');
    brassGrad.addColorStop(0.7, '#fde68a');
    brassGrad.addColorStop(1, '#713f12');
    ctx.fillStyle = brassGrad;
    ctx.beginPath();
    ctx.roundRect(p.x - baseW / 2, baseY, baseW, baseH, [2, 2, 4, 4]);
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.45)';
    ctx.lineWidth = 1;
    for (let k = 1; k <= 3; k++) {
      const ty = baseY + (baseH * k) / 4;
      ctx.beginPath();
      ctx.moveTo(p.x - baseW / 2, ty);
      ctx.lineTo(p.x + baseW / 2, ty + 1.2);
      ctx.stroke();
    }

    // Insulated black bottom contact tip (scientifically accurate 2nd bulb terminal)
    const tipY = baseY + baseH;
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.roundRect(p.x - baseW * 0.24, tipY, baseW * 0.48, r * 0.14, [0, 0, 4, 4]);
    ctx.fill();

    // Realistic E27 Lamp Holder Socket Base with Left (side-collar) & Right (bottom-tip) Brass Binding Posts
    const sockW = r * 1.95;
    const sockH = r * 0.44;
    const sockY = baseY + baseH * 0.72;
    const sockGrad = ctx.createLinearGradient(p.x - sockW / 2, sockY, p.x - sockW / 2, sockY + sockH);
    sockGrad.addColorStop(0, this.isDark ? '#334155' : '#475569');
    sockGrad.addColorStop(1, '#0f172a');
    ctx.fillStyle = sockGrad;
    ctx.strokeStyle = this.isDark ? 'rgba(226, 232, 240, 0.35)' : 'rgba(15, 23, 42, 0.7)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.roundRect(p.x - sockW / 2, sockY, sockW, sockH, 4);
    ctx.fill();
    ctx.stroke();

    // Two brass binding-post screw terminals on left & right of the socket
    const termY = sockY + sockH * 0.5;
    const termOffX = sockW * 0.42;
    [p.x - termOffX, p.x + termOffX].forEach((tx, idx) => {
      ctx.fillStyle = idx === 0 ? '#f59e0b' : '#cbd5e1';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.arc(tx, termY, Math.max(3.6, r * 0.16), 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    });

    // Glass bulb envelope
    const glassGrad = ctx.createRadialGradient(p.x - r * 0.28, p.y - r * 0.28, r * 0.1, p.x, p.y, r);
    glassGrad.addColorStop(0, `rgba(255, 251, 235, ${0.28 + b * 0.58})`);
    glassGrad.addColorStop(0.65, `rgba(253, 224, 71, ${0.1 + b * 0.35})`);
    glassGrad.addColorStop(1, this.isDark ? 'rgba(148, 163, 184, 0.24)' : 'rgba(100, 116, 139, 0.2)');
    ctx.fillStyle = glassGrad;
    ctx.beginPath();
    ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = this.isDark ? 'rgba(226, 232, 240, 0.55)' : 'rgba(71, 85, 105, 0.55)';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Lead-in support wires & glowing coiled tungsten filament
    ctx.strokeStyle = this.isDark ? '#94a3b8' : '#475569';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(p.x - r * 0.22, baseY);
    ctx.lineTo(p.x - r * 0.26, p.y - r * 0.05);
    ctx.moveTo(p.x + r * 0.22, baseY);
    ctx.lineTo(p.x + r * 0.26, p.y - r * 0.05);
    ctx.stroke();

    ctx.strokeStyle = b > 0.08 ? `rgba(255, 250, 210, ${0.45 + Math.min(0.55, b * 0.55)})` : '#64748b';
    ctx.lineWidth = 1.8 + b * 1.4;
    ctx.beginPath();
    const coils = 5;
    for (let i = 0; i <= coils * 2; i++) {
      const fx = p.x - r * 0.26 + (r * 0.52 * i) / (coils * 2);
      const fy = p.y - r * 0.05 + (i % 2 === 0 ? 0 : -r * 0.24);
      if (i === 0) ctx.moveTo(fx, fy);
      else ctx.lineTo(fx, fy);
    }
    ctx.stroke();

    // Glass specular crescent highlight
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(p.x, p.y, r * 0.78, -Math.PI * 0.82, -Math.PI * 0.45);
    ctx.stroke();

    if (opts.label) {
      this.queueLabel(opts.label, wx, wy + rWorld + 0.36, { color: b > 0.15 ? PALETTE.amber : this.colors.textMuted });
    }
    ctx.restore();
  }

  /**
   * Realistic Analog Laboratory Dial Gauge (Voltmeter / Ammeter / Galvanometer)
   */
  drawAnalogGauge(wx, wy, rWorld, value, maxVal, label, unit, color = PALETTE.emerald, bipolar = false) {
    const p = this.toScreen(wx, wy);
    const r = rWorld * this.scale;
    const ctx = this.ctx;
    ctx.save();

    // Metallic bezel
    const bezel = ctx.createLinearGradient(p.x - r, p.y - r, p.x + r, p.y + r);
    bezel.addColorStop(0, this.isDark ? '#52525b' : '#cbd5e1');
    bezel.addColorStop(1, this.isDark ? '#18181b' : '#64748b');
    ctx.fillStyle = bezel;
    ctx.beginPath();
    ctx.arc(p.x, p.y, r + 3, 0, Math.PI * 2);
    ctx.fill();

    // Dial face
    ctx.fillStyle = this.isDark ? '#0f172a' : '#ffffff';
    ctx.beginPath();
    ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
    ctx.fill();

    // Graduated arc ticks (-140° to -40°)
    const aStart = -Math.PI * 0.82;
    const aEnd = -Math.PI * 0.18;
    const nTicks = 10;
    for (let i = 0; i <= nTicks; i++) {
      const a = aStart + ((aEnd - aStart) * i) / nTicks;
      const major = i % 2 === 0;
      const r1 = r * (major ? 0.68 : 0.76);
      const r2 = r * 0.88;
      ctx.strokeStyle = major ? this.colors.text : this.colors.textMuted;
      ctx.lineWidth = major ? 1.6 : 1;
      ctx.beginPath();
      ctx.moveTo(p.x + Math.cos(a) * r1, p.y + Math.sin(a) * r1);
      ctx.lineTo(p.x + Math.cos(a) * r2, p.y + Math.sin(a) * r2);
      ctx.stroke();
    }

    // Needle angle
    const safeMax = Math.max(1e-6, maxVal);
    const frac = bipolar
      ? Math.max(0, Math.min(1, 0.5 + (value / safeMax) * 0.5))
      : Math.max(0, Math.min(1, Math.abs(value) / safeMax));
    const nAng = aStart + (aEnd - aStart) * frac;

    ctx.strokeStyle = color;
    ctx.lineWidth = 2.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(p.x, p.y + r * 0.18);
    ctx.lineTo(p.x + Math.cos(nAng) * r * 0.76, p.y + Math.sin(nAng) * r * 0.76);
    ctx.stroke();

    // Center pivot cap
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(p.x, p.y + r * 0.18, 3.5, 0, Math.PI * 2);
    ctx.fill();

    // Fit both numeric readout and gauge title cleanly in the lower dial (never colliding with needle sweep).
    ctx.fillStyle = this.colors.text;
    const valueSize = clamp(r * 0.34, 8, 11);
    ctx.font = `700 ${valueSize}px "JetBrains Mono", monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${Number(value).toFixed(1)} ${unit}`, p.x, p.y + r * 0.44, r * 1.55);

    ctx.fillStyle = this.colors.textMuted;
    drawRichText(ctx, label, p.x, p.y + r * 0.72, clamp(r * 0.28, 7.5, 9.5), '700', 'center');
    ctx.restore();
  }

  /**
   * Realistic Laboratory AC Power Supply Unit with Live Sine Wave Scope
   */
  drawACSource(wx, wy, wWorld, hWorld, phase, voltage, color = PALETTE.amber) {
    const p = this.toScreen(wx, wy);
    const pw = wWorld * this.scale;
    const ph = hWorld * this.scale;
    const x0 = p.x - pw / 2;
    const y0 = p.y - ph / 2;
    const ctx = this.ctx;

    ctx.save();
    // Chassis
    ctx.fillStyle = this.isDark ? '#18181b' : '#f1f5f9';
    ctx.strokeStyle = this.isDark ? '#3f3f46' : '#94a3b8';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(x0, y0, pw, ph, 10);
    ctx.fill();
    ctx.stroke();

    // Mini oscilloscope screen
    const pad = clamp(pw * 0.12, 3, 10);
    const sx = x0 + pad, sy = y0 + 0.23 * ph, sw = pw - 2 * pad, sh = ph * 0.42;
    ctx.fillStyle = '#09090b';
    ctx.beginPath();
    ctx.roundRect(sx, sy, sw, sh, 5);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.14)';
    ctx.lineWidth = 1;
    ctx.stroke();

    // Live animated AC sine wave
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.beginPath();
    const midY = sy + sh * 0.5;
    const amp = sh * 0.34;
    for (let i = 0; i <= 40; i++) {
      const u = i / 40;
      const vx = sx + 2 + u * (sw - 4);
      const vy = midY - Math.sin(u * Math.PI * 4 - phase) * amp;
      if (i === 0) ctx.moveTo(vx, vy);
      else ctx.lineTo(vx, vy);
    }
    ctx.stroke();

    // Header & digital voltage readout
    ctx.fillStyle = this.colors.textMuted;
    ctx.font = '700 9.5px "Outfit", sans-serif';
    ctx.textAlign = 'center';
    if (ph > 50) ctx.fillText('AC kaynak', p.x, y0 + ph * 0.14);

    ctx.fillStyle = color;
    ctx.font = `700 ${clamp(pw / 4, 8, 13)}px "JetBrains Mono", monospace`;
    ctx.fillText(`${Number(voltage).toFixed(0)} V~`, p.x, y0 + ph * 0.88);

    // Red & Black banana plug terminals on right edge
    const tY1 = p.y - ph * 0.25;
    const tY2 = p.y + ph * 0.25;
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.arc(x0 + pw, tY1, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#3f3f46';
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(x0 + pw, tY2, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  /**
   * Photorealistic Laboratory Benchtop / Optical Rail Surface
   */
  drawLabBench(yWorld, xMin = -8, xMax = 8, opts = {}) {
    const pL = this.toScreen(xMin, yWorld);
    const pR = this.toScreen(xMax, yWorld);
    const steel = opts.material === 'steel';
    const thick = Math.max(steel ? 4 : 14, (opts.thickness || 0.36) * this.scale);
    const ctx = this.ctx;
    ctx.save();
    // Soft underside ambient shadow
    ctx.fillStyle = 'rgba(15, 23, 42, 0.24)';
    ctx.fillRect(pL.x + 2, pL.y + thick, pR.x - pL.x - 4, 5);

    if (steel) {
      const finish = ctx.createLinearGradient(0, pL.y, 0, pL.y + thick);
      finish.addColorStop(0, '#a8c0c8');
      finish.addColorStop(0.32, '#68838f');
      finish.addColorStop(1, '#344d5a');
      ctx.fillStyle = finish;
      ctx.fillRect(pL.x, pL.y, pR.x - pL.x, thick);
    } else if (this._oakPat) {
      ctx.save();
      ctx.translate(pL.x, pL.y);
      ctx.fillStyle = this._oakPat;
      ctx.fillRect(0, 0, pR.x - pL.x, thick);
      ctx.fillStyle = this.isDark ? 'rgba(12, 14, 22, 0.56)' : 'rgba(255, 248, 235, 0.14)';
      ctx.fillRect(0, 0, pR.x - pL.x, thick);
      // Subtle lower bevel shading
      const bevGrad = ctx.createLinearGradient(0, 0, 0, thick);
      bevGrad.addColorStop(0, 'rgba(255, 255, 255, 0.14)');
      bevGrad.addColorStop(0.65, 'rgba(0, 0, 0, 0)');
      bevGrad.addColorStop(1, 'rgba(0, 0, 0, 0.32)');
      ctx.fillStyle = bevGrad;
      ctx.fillRect(0, 0, pR.x - pL.x, thick);
      ctx.restore();
    } else {
      const grad = ctx.createLinearGradient(0, pL.y, 0, pL.y + thick);
      if (this.isDark) {
        grad.addColorStop(0, '#3f3f46');
        grad.addColorStop(0.25, '#27272a');
        grad.addColorStop(1, '#18181b');
      } else {
        grad.addColorStop(0, '#e3cba8');
        grad.addColorStop(0.5, '#d5b58a');
        grad.addColorStop(1, '#b89262');
      }
      ctx.fillStyle = grad;
      ctx.fillRect(pL.x, pL.y, pR.x - pL.x, thick);
    }

    // Crisp top specular highlight bevel
    ctx.strokeStyle = this.isDark ? 'rgba(255,255,255,0.24)' : 'rgba(255,255,255,0.82)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(pL.x, pL.y + 0.75);
    ctx.lineTo(pR.x, pL.y + 0.75);
    ctx.stroke();

    // Subtle ruler ticks if optical rail
    if (opts.ticks) {
      ctx.strokeStyle = this.isDark ? 'rgba(255,255,255,0.22)' : 'rgba(15,23,42,0.28)';
      ctx.lineWidth = 1;
      for (let x = Math.ceil(xMin); x <= Math.floor(xMax); x++) {
        const pt = this.toScreen(x, yWorld);
        ctx.beginPath();
        ctx.moveTo(Math.round(pt.x) + 0.5, pt.y + 2);
        ctx.lineTo(Math.round(pt.x) + 0.5, pt.y + 9);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  /**
   * Photorealistic Borosilicate Graduated Glass Beaker with Volumetric Fluid & Meniscus
   */
  drawGlassBeaker(cx, yBot, wWorld, hWorld, fillFrac = 0.65, fluidColor = '#0ea5e9', opts = {}) {
    const pLT = this.toScreen(cx - wWorld / 2, yBot + hWorld);
    const pRB = this.toScreen(cx + wWorld / 2, yBot);
    const pw = pRB.x - pLT.x;
    const ph = pRB.y - pLT.y;
    const f = Math.max(0, Math.min(0.96, fillFrac));
    const ctx = this.ctx;

    ctx.save();
    // Fluid volume
    if (f > 0.01) {
      const fh = ph * f;
      const fy = pRB.y - fh;
      const fGrad = ctx.createLinearGradient(pLT.x, fy, pRB.x, pRB.y);
      fGrad.addColorStop(0, `${fluidColor}aa`);
      fGrad.addColorStop(0.5, `${fluidColor}77`);
      fGrad.addColorStop(1, `${fluidColor}bb`);
      ctx.fillStyle = fGrad;
      ctx.beginPath();
      ctx.roundRect(pLT.x + 3, fy, pw - 6, fh - 2, [0, 0, 8, 8]);
      ctx.fill();

      // Bright liquid surface meniscus ellipse
      ctx.fillStyle = `${fluidColor}dd`;
      ctx.beginPath();
      ctx.ellipse(pLT.x + pw * 0.5, fy, (pw - 6) * 0.5, 4.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.45)';
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }

    // Borosilicate glass walls (U-shaped with flared top lip)
    ctx.strokeStyle = this.isDark ? 'rgba(226,232,240,0.68)' : 'rgba(51,65,85,0.62)';
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(pLT.x - 4, pLT.y);
    ctx.lineTo(pLT.x, pLT.y + 4);
    ctx.lineTo(pLT.x, pRB.y - 10);
    ctx.quadraticCurveTo(pLT.x, pRB.y, pLT.x + 10, pRB.y);
    ctx.lineTo(pRB.x - 10, pRB.y);
    ctx.quadraticCurveTo(pRB.x, pRB.y, pRB.x, pRB.y - 10);
    ctx.lineTo(pRB.x, pLT.y + 4);
    ctx.lineTo(pRB.x + 4, pLT.y);
    ctx.stroke();

    // Vertical glass specular highlight bar
    const glare = ctx.createLinearGradient(pLT.x + 7, 0, pLT.x + 18, 0);
    glare.addColorStop(0, 'rgba(255,255,255,0.28)');
    glare.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = glare;
    ctx.fillRect(pLT.x + 7, pLT.y + 8, 11, ph - 18);

    // Volumetric mL graduation marks on right wall
    ctx.strokeStyle = this.isDark ? 'rgba(226,232,240,0.42)' : 'rgba(51,65,85,0.42)';
    ctx.lineWidth = 1.1;
    for (let k = 1; k <= 5; k++) {
      const gy = pRB.y - (ph * k) / 6;
      const len = k % 2 === 0 ? 12 : 7;
      ctx.beginPath();
      ctx.moveTo(pRB.x - 4, gy);
      ctx.lineTo(pRB.x - 4 - len, gy);
      ctx.stroke();
    }

    if (opts.label) {
      this.queueLabel(opts.label, cx, yBot - 0.34, { color: this.colors.textMuted });
    }
    ctx.restore();
  }

  /**
   * Photorealistic Alnico N/S Bar Magnet with 3D Brushed Enamel Shading
   */
  drawBarMagnet(cx, cy, wWorld, hWorld, angleRad = 0) {
    const p = this.toScreen(cx, cy);
    const pw = wWorld * this.scale;
    const ph = hWorld * this.scale;
    const ctx = this.ctx;
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(-angleRad);

    // Cast shadow
    ctx.fillStyle = 'rgba(0,0,0,0.34)';
    ctx.beginPath();
    ctx.roundRect(-pw / 2 + 3, -ph / 2 + 4, pw, ph, 5);
    ctx.fill();

    // South Pole (Cobalt Blue - Left half)
    const sGrad = ctx.createLinearGradient(0, -ph / 2, 0, ph / 2);
    sGrad.addColorStop(0, '#60a5fa');
    sGrad.addColorStop(0.45, '#2563eb');
    sGrad.addColorStop(1, '#1e3a8a');
    ctx.fillStyle = sGrad;
    ctx.beginPath();
    ctx.roundRect(-pw / 2, -ph / 2, pw / 2, ph, [5, 0, 0, 5]);
    ctx.fill();

    // North Pole (Crimson Red - Right half)
    const nGrad = ctx.createLinearGradient(0, -ph / 2, 0, ph / 2);
    nGrad.addColorStop(0, '#f87171');
    nGrad.addColorStop(0.45, '#dc2626');
    nGrad.addColorStop(1, '#7f1d1d');
    ctx.fillStyle = nGrad;
    ctx.beginPath();
    ctx.roundRect(0, -ph / 2, pw / 2, ph, [0, 5, 5, 0]);
    ctx.fill();

    // Metallic bevel & center seam
    ctx.strokeStyle = 'rgba(255,255,255,0.32)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.roundRect(-pw / 2, -ph / 2, pw, ph, 5);
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.font = `700 ${Math.max(11, Math.min(16, ph * 0.52))}px "Outfit", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('S', -pw * 0.25, 0.5);
    ctx.fillText('N', pw * 0.25, 0.5);
    ctx.restore();
  }

  /**
   * Realistic Anodized Laboratory Laser Diode Emitter Housing
   */
  drawLaserHousing(wx, wy, angleRad = 0, beamColor = '#ef4444', size = 1) {
    const p = this.toScreen(wx, wy);
    const ctx = this.ctx;
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(-angleRad);
    ctx.scale(size, size);

    // Anodized dark chassis
    const bodyGrad = ctx.createLinearGradient(0, -11, 0, 11);
    bodyGrad.addColorStop(0, '#52525b');
    bodyGrad.addColorStop(0.45, '#27272a');
    bodyGrad.addColorStop(1, '#09090b');
    ctx.fillStyle = bodyGrad;
    ctx.beginPath();
    ctx.roundRect(-34, -10, 36, 20, 4);
    ctx.fill();
    ctx.strokeStyle = '#71717a';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // Brass aperture nozzle
    ctx.fillStyle = '#d97706';
    ctx.fillRect(2, -5.5, 6, 11);

    // Cooling fins
    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.lineWidth = 1.2;
    for (let x = -26; x <= -12; x += 4.5) {
      ctx.beginPath();
      ctx.moveTo(x, -9);
      ctx.lineTo(x, 9);
      ctx.stroke();
    }

    // Glowing active laser LED
    ctx.fillStyle = beamColor;
    ctx.beginPath();
    ctx.arc(-6, 0, 2.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  /**
   * Photorealistic Laboratory Optical Mirror (Concave, Convex, Plane)
   * With heavy stainless steel optical post, knurled brass locking thumbscrew,
   * slider carrier rider on bench, volumetric crown glass substrate, high-specular
   * silver reflective coating, protective dark enamel backing and authentic physical hatching.
   */
  drawPhotorealisticMirror(wx, wy, hWorld, type = 'concave', opts = {}) {
    const p = this.toScreen(wx, wy);
    const halfH = (hWorld * 0.5) * this.scale;
    const ctx = this.ctx;
    const isConcave = type === 'concave' || type === 'mirror-concave';
    const isPlane = type === 'plane' || type === 'mirror-plane';
    const benchY = opts.benchY !== undefined ? opts.benchY : -2.6;

    ctx.save();

    // 1. Heavy Stainless Steel Optical Bench Post & Carrier Rider
    if (opts.showMount !== false) {
      const pBench = this.toScreen(wx, benchY);
      const postW = 8;
      const postX = p.x - postW * 0.5;
      const postTop = p.y + halfH + 4;
      const postH = Math.max(8, pBench.y - postTop);

      // Stainless steel support stem with metallic cylinder gradient
      const postGrad = ctx.createLinearGradient(postX, 0, postX + postW, 0);
      postGrad.addColorStop(0, '#475569');
      postGrad.addColorStop(0.32, '#cbd5e1');
      postGrad.addColorStop(0.65, '#ffffff');
      postGrad.addColorStop(1, '#334155');
      ctx.fillStyle = postGrad;
      ctx.fillRect(postX, postTop, postW, postH);
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 1;
      ctx.strokeRect(postX, postTop, postW, postH);

      // Knurled thumbscrew collar (locking thumbscrew on optical rider)
      const knobY = postTop + postH * 0.42;
      const knobW = 18;
      const knobH = 10;
      const knobGrad = ctx.createLinearGradient(p.x - knobW * 0.5, 0, p.x + knobW * 0.5, 0);
      knobGrad.addColorStop(0, '#78350f');
      knobGrad.addColorStop(0.38, '#f59e0b');
      knobGrad.addColorStop(0.7, '#fef08a');
      knobGrad.addColorStop(1, '#92400e');
      ctx.fillStyle = knobGrad;
      ctx.beginPath();
      ctx.roundRect(p.x - knobW * 0.5, knobY, knobW, knobH, 2);
      ctx.fill();
      ctx.strokeStyle = '#451a03';
      ctx.lineWidth = 1;
      ctx.stroke();

      // Knurl grip ridges on thumbscrew
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.42)';
      ctx.lineWidth = 1;
      for (let kx = -knobW * 0.35; kx <= knobW * 0.35; kx += 3.5) {
        ctx.beginPath();
        ctx.moveTo(p.x + kx, knobY + 1.5);
        ctx.lineTo(p.x + kx, knobY + knobH - 1.5);
        ctx.stroke();
      }

      // Optical bench carrier rider base seated on rail
      const riderW = 34;
      const riderH = 14;
      const rGrad = ctx.createLinearGradient(0, pBench.y - riderH, 0, pBench.y);
      rGrad.addColorStop(0, '#334155');
      rGrad.addColorStop(1, '#0f172a');
      ctx.fillStyle = rGrad;
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.roundRect(p.x - riderW * 0.5, pBench.y - riderH, riderW, riderH, [3, 3, 0, 0]);
      ctx.fill();
      ctx.stroke();

      // Vernier index marker
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.moveTo(p.x, pBench.y - riderH + 1);
      ctx.lineTo(p.x - 3.5, pBench.y - riderH + 6.5);
      ctx.lineTo(p.x + 3.5, pBench.y - riderH + 6.5);
      ctx.closePath();
      ctx.fill();
    }

    ctx.translate(p.x, p.y);

    if (isPlane) {
      // ==========================================
      // PLANE MIRROR (Düzlem Ayna)
      // ==========================================
      const glassThick = 12; // px
      const backX = glassThick;

      // Dark protective lacquer backing (Arka Sır Koruması)
      const backGrad = ctx.createLinearGradient(backX, -halfH, backX + 8, halfH);
      backGrad.addColorStop(0, '#1e293b');
      backGrad.addColorStop(0.5, '#334155');
      backGrad.addColorStop(1, '#0f172a');
      ctx.fillStyle = backGrad;
      ctx.fillRect(backX, -halfH, 8, halfH * 2);
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1;
      ctx.strokeRect(backX, -halfH, 8, halfH * 2);

      // 45° Physical hatch tick marks on non-reflective rear (+x side)
      ctx.strokeStyle = this.isDark ? '#94a3b8' : '#64748b';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      for (let y = -halfH + 6; y <= halfH - 6; y += 11) {
        ctx.moveTo(backX + 8, y);
        ctx.lineTo(backX + 18, y - 9);
      }
      ctx.stroke();

      // Pure Silver Reflective Surface (Sır Aynalama Çizgisi)
      const silvGrad = ctx.createLinearGradient(0, -halfH, 0, halfH);
      silvGrad.addColorStop(0, '#94a3b8');
      silvGrad.addColorStop(0.2, '#e2e8f0');
      silvGrad.addColorStop(0.4, '#ffffff');
      silvGrad.addColorStop(0.65, '#cbd5e1');
      silvGrad.addColorStop(0.85, '#f8fafc');
      silvGrad.addColorStop(1, '#64748b');
      ctx.fillStyle = silvGrad;
      ctx.fillRect(backX - 3, -halfH, 3, halfH * 2);

      // Crown Optical Glass Substrate (Cam Gövde)
      const glassGrad = ctx.createLinearGradient(0, -halfH, backX, halfH);
      glassGrad.addColorStop(0, 'rgba(224, 242, 254, 0.45)');
      glassGrad.addColorStop(0.3, 'rgba(186, 230, 253, 0.22)');
      glassGrad.addColorStop(0.7, 'rgba(56, 189, 248, 0.16)');
      glassGrad.addColorStop(1, 'rgba(224, 242, 254, 0.42)');
      ctx.fillStyle = glassGrad;
      ctx.fillRect(0, -halfH, backX - 3, halfH * 2);

      // Glass front reflective face (x = 0) with crisp beveled edge
      ctx.strokeStyle = '#e0f2fe';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(0, -halfH);
      ctx.lineTo(0, halfH);
      ctx.stroke();

      // Diagonal specular reflection glare strips across glass
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, -halfH, backX, halfH * 2);
      ctx.clip();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.65)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(-10, -halfH * 0.65);
      ctx.lineTo(25, -halfH * 0.35);
      ctx.moveTo(-10, halfH * 0.18);
      ctx.lineTo(25, halfH * 0.48);
      ctx.stroke();
      ctx.restore();

      // Precision Machined Retaining Clamps at top & bottom
      ctx.fillStyle = '#1e293b';
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.roundRect(-4, -halfH - 6, backX + 16, 7, 2);
      ctx.roundRect(-4, halfH - 1, backX + 16, 7, 2);
      ctx.fill();
      ctx.stroke();
    } else {
      // ==========================================
      // SPHERICAL MIRROR (Çukur / Tümsek Ayna)
      // ==========================================
      const bend = isConcave ? -22 : 22;
      const glassT = 11;
      const backOff = 8;

      // Dark protective enamel backing shell
      ctx.save();
      ctx.strokeStyle = this.isDark ? '#334155' : '#475569';
      ctx.lineWidth = 8;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(bend + backOff, -halfH);
      ctx.quadraticCurveTo(backOff, 0, bend + backOff, halfH);
      ctx.stroke();

      // Authentic diagonal hatch marks (/ / / /) along the unreflective rear side (+x)
      ctx.strokeStyle = this.isDark ? '#94a3b8' : '#64748b';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      for (let t = -0.88; t <= 0.88; t += 0.16) {
        const y = t * halfH;
        const s = (t + 1) * 0.5;
        const curveX = (1 - s) * (1 - s) * bend + s * s * bend;
        const startX = curveX + backOff + 3;
        ctx.moveTo(startX, y);
        ctx.lineTo(startX + 10, y - 8);
      }
      ctx.stroke();
      ctx.restore();

      // Glass substrate body (volumetric curved glass)
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(bend, -halfH);
      ctx.quadraticCurveTo(0, 0, bend, halfH);
      ctx.lineTo(bend + glassT, halfH);
      ctx.quadraticCurveTo(glassT, 0, bend + glassT, -halfH);
      ctx.closePath();
      const gGrad = ctx.createLinearGradient(bend, -halfH, bend + 16, halfH);
      gGrad.addColorStop(0, 'rgba(224, 242, 254, 0.48)');
      gGrad.addColorStop(0.3, 'rgba(56, 189, 248, 0.22)');
      gGrad.addColorStop(0.7, 'rgba(14, 165, 233, 0.16)');
      gGrad.addColorStop(1, 'rgba(224, 242, 254, 0.45)');
      ctx.fillStyle = gGrad;
      ctx.fill();

      // Silver reflective coating along the functional curved face
      const silvGrad = ctx.createLinearGradient(0, -halfH, 0, halfH);
      silvGrad.addColorStop(0, '#94a3b8');
      silvGrad.addColorStop(0.2, '#e2e8f0');
      silvGrad.addColorStop(0.4, '#ffffff');
      silvGrad.addColorStop(0.65, '#cbd5e1');
      silvGrad.addColorStop(0.85, '#f8fafc');
      silvGrad.addColorStop(1, '#64748b');
      ctx.strokeStyle = silvGrad;
      ctx.lineWidth = 3.6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(bend, -halfH);
      ctx.quadraticCurveTo(0, 0, bend, halfH);
      ctx.stroke();

      // Crisp specular glare arc along the reflective curved face
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(bend * 0.72, -halfH * 0.65);
      ctx.quadraticCurveTo(0, -halfH * 0.22, bend * 0.28, -halfH * 0.05);
      ctx.stroke();
      ctx.restore();

      // Heavy machined retaining clips at top & bottom
      ctx.fillStyle = '#1e293b';
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 1.3;
      const clipW = 24;
      const clipX = isConcave ? bend - 4 : -4;
      ctx.beginPath();
      ctx.roundRect(clipX, -halfH - 5, clipW, 7, 2);
      ctx.roundRect(clipX, halfH - 2, clipW, 7, 2);
      ctx.fill();
      ctx.stroke();
    }

    ctx.restore();
  }

  /**
   * Photorealistic Glass Optical Lens or Silvered Mirror
   * type: 'convex' | 'concave' | 'mirror-concave' | 'mirror-convex' | 'plane'
   */
  drawGlassOptic(wx, wy, hWorld, type = 'convex', opts = {}) {
    if (type.startsWith('mirror') || type === 'plane') {
      this.drawPhotorealisticMirror(wx, wy, hWorld, type, opts);
      return;
    }

    const p = this.toScreen(wx, wy);
    const halfH = (hWorld * 0.5) * this.scale;
    const ctx = this.ctx;
    const isConvex = type === 'convex';
    const benchY = opts.benchY !== undefined ? opts.benchY : -2.6;

    ctx.save();

    // 1. Heavy Stainless Steel Optical Bench Post & Carrier Rider
    if (opts.showMount !== false) {
      const pBench = this.toScreen(wx, benchY);
      const postW = 8;
      const postX = p.x - postW * 0.5;
      const postTop = p.y + halfH + 4;
      const postH = Math.max(8, pBench.y - postTop);

      const postGrad = ctx.createLinearGradient(postX, 0, postX + postW, 0);
      postGrad.addColorStop(0, '#475569');
      postGrad.addColorStop(0.32, '#cbd5e1');
      postGrad.addColorStop(0.65, '#ffffff');
      postGrad.addColorStop(1, '#334155');
      ctx.fillStyle = postGrad;
      ctx.fillRect(postX, postTop, postW, postH);
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 1;
      ctx.strokeRect(postX, postTop, postW, postH);

      const knobY = postTop + postH * 0.42;
      const knobW = 18;
      const knobH = 10;
      const knobGrad = ctx.createLinearGradient(p.x - knobW * 0.5, 0, p.x + knobW * 0.5, 0);
      knobGrad.addColorStop(0, '#78350f');
      knobGrad.addColorStop(0.38, '#f59e0b');
      knobGrad.addColorStop(0.7, '#fef08a');
      knobGrad.addColorStop(1, '#92400e');
      ctx.fillStyle = knobGrad;
      ctx.beginPath();
      ctx.roundRect(p.x - knobW * 0.5, knobY, knobW, knobH, 2);
      ctx.fill();
      ctx.strokeStyle = '#451a03';
      ctx.lineWidth = 1;
      ctx.stroke();

      const riderW = 34;
      const riderH = 14;
      const rGrad = ctx.createLinearGradient(0, pBench.y - riderH, 0, pBench.y);
      rGrad.addColorStop(0, '#334155');
      rGrad.addColorStop(1, '#0f172a');
      ctx.fillStyle = rGrad;
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.roundRect(p.x - riderW * 0.5, pBench.y - riderH, riderW, riderH, [3, 3, 0, 0]);
      ctx.fill();
      ctx.stroke();
    }

    ctx.translate(p.x, p.y);

    const grad = ctx.createLinearGradient(-20, -halfH, 20, halfH);
    grad.addColorStop(0, 'rgba(224, 242, 254, 0.62)');
    grad.addColorStop(0.28, 'rgba(56, 189, 248, 0.24)');
    grad.addColorStop(0.55, 'rgba(186, 230, 253, 0.34)');
    grad.addColorStop(0.82, 'rgba(14, 165, 233, 0.26)');
    grad.addColorStop(1, 'rgba(224, 242, 254, 0.55)');
    ctx.fillStyle = grad;

    const traceLens = () => {
      ctx.beginPath();
      if (isConvex) {
        ctx.moveTo(0, -halfH);
        ctx.quadraticCurveTo(22, 0, 0, halfH);
        ctx.quadraticCurveTo(-22, 0, 0, -halfH);
      } else {
        ctx.moveTo(-14, -halfH);
        ctx.lineTo(14, -halfH);
        ctx.quadraticCurveTo(3, 0, 14, halfH);
        ctx.lineTo(-14, halfH);
        ctx.quadraticCurveTo(-3, 0, -14, -halfH);
      }
      ctx.closePath();
    };

    traceLens();
    ctx.fill();

    // Internal diagonal refractive caustic highlights
    ctx.save();
    traceLens();
    ctx.clip();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-14, -halfH * 0.72);
    ctx.lineTo(12, -halfH * 0.44);
    ctx.moveTo(-12, halfH * 0.25);
    ctx.lineTo(12, halfH * 0.52);
    ctx.stroke();
    ctx.restore();

    // Crisp cyan border + bright Fresnel specular edge rim
    traceLens();
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2.2;
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.78)';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    if (isConvex) {
      ctx.moveTo(-1, -halfH + 4);
      ctx.quadraticCurveTo(-20, 0, -1, halfH - 4);
    } else {
      ctx.moveTo(-12.5, -halfH + 4);
      ctx.quadraticCurveTo(-2.5, 0, -12.5, halfH - 4);
    }
    ctx.stroke();

    // Retaining collars at top & bottom
    ctx.fillStyle = '#334155';
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 1.2;
    const collarW = isConvex ? 16 : 34;
    ctx.beginPath();
    ctx.roundRect(-collarW * 0.5, -halfH - 5, collarW, 7, 2);
    ctx.roundRect(-collarW * 0.5, halfH - 2, collarW, 7, 2);
    ctx.fill();
    ctx.stroke();

    ctx.restore();
  }

  /**
   * Photorealistic Capillary Glass Thermometer
   */
  drawThermometer(wx, yBot, hWorld, tempC, minC = -20, maxC = 120) {
    const pBot = this.toScreen(wx, yBot);
    const pTop = this.toScreen(wx, yBot + hWorld);
    const hPx = pBot.y - pTop.y;
    const frac = Math.max(0, Math.min(1, (tempC - minC) / Math.max(1e-6, maxC - minC)));
    const ctx = this.ctx;

    ctx.save();
    // Glass tube
    ctx.fillStyle = this.isDark ? 'rgba(30,41,59,0.85)' : 'rgba(241,245,249,0.92)';
    ctx.strokeStyle = this.isDark ? 'rgba(226,232,240,0.65)' : 'rgba(71,85,105,0.65)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.roundRect(pBot.x - 5.5, pTop.y, 11, hPx - 8, 5.5);
    ctx.fill();
    ctx.stroke();

    // Red liquid column
    const colH = (hPx - 18) * frac;
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.roundRect(pBot.x - 2.6, pBot.y - 10 - colH, 5.2, colH + 6, 2.5);
    ctx.fill();

    // Thermometer bulb
    const bulbGrad = ctx.createRadialGradient(pBot.x - 2, pBot.y - 6, 1, pBot.x, pBot.y - 4, 9);
    bulbGrad.addColorStop(0, '#fca5a5');
    bulbGrad.addColorStop(0.5, '#ef4444');
    bulbGrad.addColorStop(1, '#991b1b');
    ctx.fillStyle = bulbGrad;
    ctx.beginPath();
    ctx.arc(pBot.x, pBot.y - 4, 8.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = this.isDark ? 'rgba(226,232,240,0.65)' : 'rgba(71,85,105,0.65)';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Scale ticks
    ctx.strokeStyle = this.colors.textMuted;
    ctx.lineWidth = 1;
    for (let i = 0; i <= 6; i++) {
      const ty = pBot.y - 12 - ((hPx - 20) * i) / 6;
      ctx.beginPath();
      ctx.moveTo(pBot.x + 6, ty);
      ctx.lineTo(pBot.x + (i % 2 === 0 ? 12 : 9), ty);
      ctx.stroke();
    }
    ctx.restore();
  }

  /** Queue a collision-free pill label (accepts world coords by default, or screen coords if opts.screenCoords) */
  queueLabel(text, x, y, opts = {}) {
    if (!text) return;
    const pos = opts.screenCoords ? { x, y } : this.toScreen(x, y);
    this._labels.push({
      text: String(text),
      x: pos.x,
      y: pos.y,
      anchorX: opts.anchorX ?? pos.x,
      anchorY: opts.anchorY ?? pos.y,
      color: opts.color || this.colors.text,
      customColor: Boolean(opts.color),
      plain: Boolean(opts.plain),
      isVector: Boolean(opts.isVector),
      size: opts.size,
      bold: opts.bold
    });
  }

  /** Register an interactive drag handle in world coordinates */
  registerHandle(id, wx, wy, onDrag, opts = {}) {
    const p = this.toScreen(wx, wy);
    this._handles.push({
      id,
      x: p.x,
      y: p.y,
      radius: opts.radius || 14,
      color: opts.color || PALETTE.emerald,
      mode: 'pos',
      hint: opts.hint || '',
      onDrag
    });
  }

  /** Register an interactive direct touch-scrub handle on an apparatus component */
  registerScrubHandle(id, wx, wy, onScrub, opts = {}) {
    const p = this.toScreen(wx, wy);
    this._handles.push({
      id,
      x: p.x,
      y: p.y,
      radius: opts.radius || 22,
      color: opts.color || PALETTE.amber,
      mode: 'scrub',
      axis: opts.axis || 'x',
      hint: opts.hint || '⇄',
      getValue: opts.getValue,
      onScrub
    });
  }

  _renderHandles() {
    const ctx = this.ctx;
    for (const h of this._handles) {
      const active = this._activeHandle === h.id || this._hoverHandle === h.id;
      ctx.save();
      // Subtle outer pulsing touch halo
      ctx.beginPath();
      ctx.arc(h.x, h.y, active ? h.radius + 7 : h.radius + 3, 0, Math.PI * 2);
      ctx.fillStyle = h.color;
      ctx.globalAlpha = active ? 0.24 : 0.11;
      ctx.fill();

      // Tactile dashed/solid grab ring
      ctx.globalAlpha = active ? 0.95 : 0.62;
      ctx.strokeStyle = h.color;
      ctx.lineWidth = active ? 2.4 : 1.5;
      if (h.mode === 'scrub' && !active) ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.arc(h.x, h.y, active ? h.radius + 2 : h.radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      if (h.hint && (active || h.mode === 'scrub')) {
        ctx.globalAlpha = active ? 1 : 0.78;
        ctx.fillStyle = h.color;
        drawRichText(ctx, h.hint, h.x, h.y - h.radius - 10, 11, '700', 'center');
      }
      ctx.restore();
    }
  }

  /**
   * Pixel-Accurate 2D Label Anti-Collision Engine:
   * 1) Measures exact pixel width/height of every label pill
   * 2) Repels labels from all vector arrow segments
   * 3) Moves overlapping labels apart within the visible stage
   * 4) Fits long labels to the available width
   * 5) Draws subtle leader line if displaced > 20px from anchor
   */
  _resolveAndDrawLabels() {
    const ctx = this.ctx;
    const c = this.colors;
    ctx.save();
    ctx.font = '700 12px "Inter", system-ui, sans-serif';

    const ins = this.insets;
    const minX = ins.left + 6;
    const maxX = Math.max(minX + 24, this.width - ins.right - 6);
    const minY = ins.top + 3;
    const maxY = Math.max(minY + 24, this.height - ins.bottom - 5);
    const boxes = this._labels.map((label) => {
      const size = label.size || (label.isVector ? 12.5 : 11.5);
      const weight = label.bold || label.isVector ? '700' : '600';
      const textWidth = measureRichText(ctx, label.text, size, weight).width;
      const padX = label.plain ? 3 : label.isVector ? 7 : 8;
      const w = Math.min(Math.ceil(textWidth) + padX * 2, maxX - minX);
      const h = size + (label.plain ? 4 : 8);
      const fit = Math.min(1, (w - padX * 2) / Math.max(1, textWidth));
      return { ...label, w, h, size, weight, fit };
    });
    const keepInStage = (box) => {
      box.x = clamp(box.x, minX + box.w / 2, maxX - box.w / 2);
      box.y = clamp(box.y, minY + box.h / 2, Math.max(minY + box.h / 2, maxY - box.h / 2));
    };

    // 1. Repel from arrow segments
    for (const box of boxes) {
      for (const seg of this._arrowSegs) {
        const vx = seg.x2 - seg.x1;
        const vy = seg.y2 - seg.y1;
        const lenSq = vx * vx + vy * vy;
        if (lenSq < 1) continue;
        const t = clamp(((box.x - seg.x1) * vx + (box.y - seg.y1) * vy) / lenSq, 0, 1);
        const cx = seg.x1 + t * vx;
        const cy = seg.y1 + t * vy;
        const dx = box.x - cx;
        const dy = box.y - cy;
        const dist = Math.hypot(dx, dy);
        const minClear = 18;
        if (dist < minClear) {
          const push = (minClear - dist) * 0.9;
          if (dist < 0.5) {
            box.y -= minClear;
          } else {
            box.x += (dx / dist) * push;
            box.y += (dy / dist) * push;
          }
        }
      }
    }

    // 2. Iterative AABB label-vs-label collision resolution (up to 12 passes)
    const pad = 5;
    boxes.forEach(keepInStage);
    for (let iter = 0; iter < 10; iter++) {
      let moved = false;
      for (let i = 0; i < boxes.length; i++) {
        for (let j = i + 1; j < boxes.length; j++) {
          const a = boxes[i];
          const b = boxes[j];
          const overlapX = (a.w + b.w) * 0.5 + pad - Math.abs(a.x - b.x);
          const overlapY = (a.h + b.h) * 0.5 + pad - Math.abs(a.y - b.y);
          if (overlapX > 0 && overlapY > 0) {
            moved = true;
            if (overlapY <= overlapX) {
              const sy = a.y <= b.y ? -1 : 1;
              a.y += sy * overlapY * 0.52;
              b.y -= sy * overlapY * 0.52;
            } else {
              const sx = a.x <= b.x ? -1 : 1;
              a.x += sx * overlapX * 0.52;
              b.x -= sx * overlapX * 0.52;
            }
            keepInStage(a);
            keepInStage(b);
          }
        }
      }
      if (!moved) break;
    }

    for (const box of boxes) {
      const distFromAnchor = Math.hypot(box.x - box.anchorX, box.y - box.anchorY);
      if (distFromAnchor > 26 && distFromAnchor < 140) {
        ctx.save();
        ctx.strokeStyle = box.color;
        ctx.globalAlpha = 0.45;
        ctx.lineWidth = 1.2;
        ctx.setLineDash([3, 3]);
        ctx.beginPath();
        ctx.moveTo(box.anchorX, box.anchorY);
        ctx.lineTo(box.x, box.y);
        ctx.stroke();
        ctx.restore();
      }

      const isVector = box.isVector;
      const colored = isVector || box.customColor;
      let textColor = colored ? box.color : c.pillText;
      const backgroundLuminance = this._getColorLuminance(c.pillBg);
      if (colored && !box.plain) {
        const direction = this.isDark ? 1 : -1;
        const readability = (ink) => {
          const luminance = this._getColorLuminance(ink);
          return (Math.max(luminance, backgroundLuminance) + 0.05) /
            (Math.min(luminance, backgroundLuminance) + 0.05);
        };
        for (let step = 1; step <= 8 && readability(textColor) < 5; step++) {
          textColor = this._shadeColor(box.color, direction * step * 7);
        }
        if (readability(textColor) < 5) textColor = c.pillText;
      }
      const strokeColor = colored ? box.color : c.pillBorder;

      const rx = box.x - box.w * 0.5;
      const ry = box.y - box.h * 0.5;
      if (!box.plain) {
        ctx.fillStyle = c.pillBg;
        this._roundRect(ctx, rx, ry, box.w, box.h, 5);
        ctx.fill();
        ctx.strokeStyle = strokeColor;
        ctx.globalAlpha = isVector ? 0.64 : 0.36;
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.globalAlpha = 1;
      }

      ctx.save();
      ctx.translate(box.x, box.y + 0.5);
      ctx.scale(box.fit, 1);
      ctx.fillStyle = textColor;
      drawRichText(ctx, box.text, 0, 0, box.size, box.weight, 'center');
      ctx.restore();
    }
    ctx.restore();
  }

  _roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  _shadeColor(hex, percent) {
    if (!hex || !hex.startsWith('#') || hex.length !== 7) return hex;
    const num = parseInt(hex.slice(1), 16);
    const amt = Math.round(2.55 * percent);
    const R = clamp((num >> 16) + amt, 0, 255);
    const G = clamp(((num >> 8) & 0x00ff) + amt, 0, 255);
    const B = clamp((num & 0x0000ff) + amt, 0, 255);
    return `#${((1 << 24) + (R << 16) + (G << 8) + B).toString(16).slice(1)}`;
  }

  _getColorLuminance(color) {
    if (!color || typeof color !== 'string') return 0.5;
    let r = 255, g = 255, b = 255;
    if (color.startsWith('#')) {
      let hex = color.slice(1);
      if (hex.length === 3) hex = hex.split('').map(c => c + c).join('');
      if (hex.length >= 6) {
        r = parseInt(hex.slice(0, 2), 16) || 0;
        g = parseInt(hex.slice(2, 4), 16) || 0;
        b = parseInt(hex.slice(4, 6), 16) || 0;
      }
    } else if (color.startsWith('rgb')) {
      const match = color.match(/\d+/g);
      if (match && match.length >= 3) {
        r = parseInt(match[0], 10);
        g = parseInt(match[1], 10);
        b = parseInt(match[2], 10);
      }
    }
    const linear = (channel) => {
      const srgb = channel / 255;
      return srgb <= 0.04045 ? srgb / 12.92 : ((srgb + 0.055) / 1.055) ** 2.4;
    };
    return 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b);
  }

  _bindPointerEvents() {
    const getPos = (e) => {
      if (typeof e.offsetX === 'number' && typeof e.offsetY === 'number' && e.target === this.canvas) {
        return { x: e.offsetX, y: e.offsetY };
      }
      const rect = this.canvas.getBoundingClientRect();
      return { x: e.clientX - rect.left, y: e.clientY - rect.top };
    };

    this.canvas.addEventListener('wheel', (e) => {
      e.preventDefault();
      const factor = e.deltaY < 0 ? 1.08 : 0.92;
      this.zoom = clamp(this.zoom * factor, 0.6, 2.5);
      if (typeof this.onZoomChange === 'function') this.onZoomChange(this.zoom);
    }, { passive: false });

    this.canvas.addEventListener('pointerdown', (e) => {
      const p = getPos(e);

      // 1. Check virtual ruler rotate/move
      if (this.showRuler) {
        const r = this.ruler;
        const lenPx = r.lengthWorld * this.scale;
        const dx = p.x - r.x;
        const dy = p.y - r.y;
        const lx = dx * Math.cos(-r.angleRad) - dy * Math.sin(-r.angleRad);
        const ly = dx * Math.sin(-r.angleRad) + dy * Math.cos(-r.angleRad);
        if (Math.hypot(lx - Math.max(8, lenPx - 14), ly - 21) <= 14) {
          this._toolDrag = { type: 'ruler-rotate' };
          this.canvas.setPointerCapture(e.pointerId);
          return;
        }
        if (lx >= -6 && lx <= lenPx + 6 && ly >= -6 && ly <= 48) {
          this._toolDrag = { type: 'ruler-move', offX: p.x - r.x, offY: p.y - r.y };
          this.canvas.setPointerCapture(e.pointerId);
          return;
        }
      }

      // 2. Check virtual protractor drag
      if (this.showProtractor) {
        const pr = this.protractor;
        if (Math.hypot(p.x - pr.x, p.y - pr.y) <= pr.radius) {
          this._toolDrag = { type: 'protractor-move', offX: p.x - pr.x, offY: p.y - pr.y };
          this.canvas.setPointerCapture(e.pointerId);
          return;
        }
      }

      // 3. Check simulation interactive drag & scrub handles (generous touch radius)
      for (const h of this._handles) {
        if (Math.hypot(p.x - h.x, p.y - h.y) <= h.radius + 14) {
          this._activeHandle = h.id;
          this._handleDragLast = { x: p.x, y: p.y };
          this._scrubOrigin = h.getValue ? { ...p, value: h.getValue() } : null;
          this.canvas.setPointerCapture(e.pointerId);
          this.canvas.style.cursor = h.mode === 'scrub' ? 'ew-resize' : 'grabbing';
          return;
        }
      }

      // 4. Empty canvas drag -> smooth pan
      this._panDrag = { startX: p.x, startY: p.y, origPanX: this.panX, origPanY: this.panY };
      this.canvas.setPointerCapture(e.pointerId);
      this.canvas.style.cursor = 'grabbing';
    });

    this.canvas.addEventListener('pointermove', (e) => {
      const p = getPos(e);
      if (this._toolDrag) {
        if (this._toolDrag.type === 'ruler-move') {
          this.ruler.x = p.x - this._toolDrag.offX;
          this.ruler.y = p.y - this._toolDrag.offY;
        } else if (this._toolDrag.type === 'ruler-rotate') {
          this.ruler.angleRad = Math.atan2(p.y - this.ruler.y, p.x - this.ruler.x);
        } else if (this._toolDrag.type === 'protractor-move') {
          this.protractor.x = p.x - this._toolDrag.offX;
          this.protractor.y = p.y - this._toolDrag.offY;
        }
        return;
      }

      if (this._activeHandle) {
        const h = this._handles.find((item) => item.id === this._activeHandle);
        if (h) {
          if (h.mode === 'scrub' && typeof h.onScrub === 'function') {
            const origin = this._scrubOrigin || this._handleDragLast || p;
            const dx = p.x - origin.x;
            const dy = p.y - origin.y;
            this._handleDragLast = { x: p.x, y: p.y };
            const scrub = () => h.onScrub(dx, dy, this._scrubOrigin?.value);
            if (this.onHandleInput) this.onHandleInput(scrub);
            else scrub();
          } else if (typeof h.onDrag === 'function') {
            const w = this.toWorld(p.x, p.y);
            if (this.onHandleInput) this.onHandleInput(() => h.onDrag(w.x, w.y));
            else h.onDrag(w.x, w.y);
          }
        }
        return;
      }

      if (this._panDrag) {
        this.panX = this._panDrag.origPanX + (p.x - this._panDrag.startX);
        this.panY = this._panDrag.origPanY + (p.y - this._panDrag.startY);
        return;
      }

      let hit = null;
      for (const h of this._handles) {
        if (Math.hypot(p.x - h.x, p.y - h.y) <= h.radius + 8) {
          hit = h.id;
          break;
        }
      }
      this._hoverHandle = hit;
      this.canvas.style.cursor = hit ? 'grab' : 'default';
    });

    const release = () => {
      this._activeHandle = null;
      this._scrubOrigin = null;
      this._toolDrag = null;
      this._panDrag = null;
      this.canvas.style.cursor = this._hoverHandle ? 'grab' : 'default';
    };
    this.canvas.addEventListener('pointerup', release);
    this.canvas.addEventListener('pointercancel', release);
    this.canvas.addEventListener('lostpointercapture', release);
  }
}
