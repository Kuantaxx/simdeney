/**
 * TYMM Fizik Laboratuvarı v2 — Museum-Grade Architectural 3D WebGL Spatial Engine
 * Procedural Studio PMREM Environment, Honed Terrazzo/Slate Pedestal Stage,
 * 3-Point + Warm Rim Studio Lighting, and Reusable PBR Apparatus Helpers.
 */

import { clamp } from './math.js';

const LIGHT_THEMES = new Set(['phet-light', 'daylight', 'nordic', 'sepia', 'projector', 'okul-lab']);

const THEME_CONFIGS = {
  'phet-light': {
    bg: 0xe6eff8, fog: 0xe6eff8, floorTint: 0xf4f7fb, rimTint: 0x94a3b8,
    gridMajor: 0x64748b, gridMinor: 0x94a3b8, gridOpacity: 0.20,
    hemiSky: 0xffffff, hemiGround: 0xcbd5e1, hemiInt: 0.92,
    keyColor: 0xfffaf0, keyInt: 1.75, fillColor: 0xdbeafe, fillInt: 0.72,
    rimColor: 0xfde68a, rimInt: 0.55, exposure: 1.08
  },
  daylight: {
    bg: 0xf4f6f9, fog: 0xf4f6f9, floorTint: 0xfafaf8, rimTint: 0x94a3b8,
    gridMajor: 0x64748b, gridMinor: 0xa1a1aa, gridOpacity: 0.18,
    hemiSky: 0xffffff, hemiGround: 0xd4d4d8, hemiInt: 0.96,
    keyColor: 0xfffbf2, keyInt: 1.80, fillColor: 0xe0f2fe, fillInt: 0.70,
    rimColor: 0xfef3c7, rimInt: 0.52, exposure: 1.06
  },
  nordic: {
    bg: 0xe9eef4, fog: 0xe9eef4, floorTint: 0xf1f5f9, rimTint: 0x8fa0b5,
    gridMajor: 0x64748b, gridMinor: 0x94a3b8, gridOpacity: 0.19,
    hemiSky: 0xf8fafc, hemiGround: 0xcbd5e1, hemiInt: 0.92,
    keyColor: 0xf8fafc, keyInt: 1.72, fillColor: 0xcfe4ff, fillInt: 0.78,
    rimColor: 0xfde68a, rimInt: 0.50, exposure: 1.08
  },
  sepia: {
    bg: 0xf3ede0, fog: 0xf3ede0, floorTint: 0xf8f3e6, rimTint: 0xa89882,
    gridMajor: 0x8c7b65, gridMinor: 0xb8a992, gridOpacity: 0.20,
    hemiSky: 0xfffbf0, hemiGround: 0xd6c7b2, hemiInt: 0.94,
    keyColor: 0xfff3d6, keyInt: 1.78, fillColor: 0xe7dfd1, fillInt: 0.68,
    rimColor: 0xfbbf24, rimInt: 0.56, exposure: 1.06
  },
  projector: {
    bg: 0xf8fafc, fog: 0xf8fafc, floorTint: 0xffffff, rimTint: 0x94a3b8,
    gridMajor: 0x475569, gridMinor: 0x94a3b8, gridOpacity: 0.22,
    hemiSky: 0xffffff, hemiGround: 0xe2e8f0, hemiInt: 1.02,
    keyColor: 0xffffff, keyInt: 1.85, fillColor: 0xe2e8f0, fillInt: 0.74,
    rimColor: 0xfde68a, rimInt: 0.48, exposure: 1.05
  },
  'okul-lab': {
    bg: 0xe9f1ef, fog: 0xe9f1ef, floorTint: 0xdce9e7, rimTint: 0x4a8785,
    gridMajor: 0x4f8183, gridMinor: 0x9bb7b7, gridOpacity: 0.16,
    hemiSky: 0xf5fdfc, hemiGround: 0xc5d3d3, hemiInt: 1.0,
    keyColor: 0xffffff, keyInt: 1.82, fillColor: 0xe6f4f1, fillInt: 0.78,
    rimColor: 0xfde68a, rimInt: 0.45, exposure: 1.05
  },
  'phet-dark': {
    bg: 0x0d1524, fog: 0x0d1524, floorTint: 0x1b263b, rimTint: 0x475569,
    gridMajor: 0x475569, gridMinor: 0x263449, gridOpacity: 0.26,
    hemiSky: 0xdbeafe, hemiGround: 0x1e293b, hemiInt: 0.78,
    keyColor: 0xfff8ed, keyInt: 1.85, fillColor: 0x93c5fd, fillInt: 0.72,
    rimColor: 0xfbbf24, rimInt: 0.75, exposure: 1.14
  },
  blueprint: {
    bg: 0x0b1c36, fog: 0x0b1c36, floorTint: 0x132b4f, rimTint: 0x3b82f6,
    gridMajor: 0x3b82f6, gridMinor: 0x1e3a5f, gridOpacity: 0.30,
    hemiSky: 0xbfdbfe, hemiGround: 0x172554, hemiInt: 0.80,
    keyColor: 0xf0f9ff, keyInt: 1.82, fillColor: 0x60a5fa, fillInt: 0.78,
    rimColor: 0xfcd34d, rimInt: 0.70, exposure: 1.14
  },
  chalkboard: {
    bg: 0x13261e, fog: 0x13261e, floorTint: 0x1c352a, rimTint: 0x4b7060,
    gridMajor: 0x4b7060, gridMinor: 0x264437, gridOpacity: 0.26,
    hemiSky: 0xecfdf5, hemiGround: 0x1a2e25, hemiInt: 0.82,
    keyColor: 0xfffbeb, keyInt: 1.82, fillColor: 0xa7f3d0, fillInt: 0.66,
    rimColor: 0xfbbf24, rimInt: 0.72, exposure: 1.14
  },
  obsidian: {
    bg: 0x141519, fog: 0x141519, floorTint: 0x23252c, rimTint: 0x52525b,
    gridMajor: 0x52525b, gridMinor: 0x27272a, gridOpacity: 0.25,
    hemiSky: 0xe4e4e7, hemiGround: 0x18181b, hemiInt: 0.76,
    keyColor: 0xfff7ed, keyInt: 1.86, fillColor: 0xbcd4f5, fillInt: 0.68,
    rimColor: 0xf59e0b, rimInt: 0.76, exposure: 1.15
  },
  midnight: {
    bg: 0x0c0d12, fog: 0x0c0d12, floorTint: 0x1a1c24, rimTint: 0x4b5563,
    gridMajor: 0x4b5563, gridMinor: 0x232733, gridOpacity: 0.26,
    hemiSky: 0xdbeafe, hemiGround: 0x111827, hemiInt: 0.76,
    keyColor: 0xfff8eb, keyInt: 1.88, fillColor: 0x93c5fd, fillInt: 0.70,
    rimColor: 0xfbbf24, rimInt: 0.78, exposure: 1.16
  },
  'monochrome-pure': {
    bg: 0x0c0c0e, fog: 0x0c0c0e, floorTint: 0x1c1c21, rimTint: 0x71717a,
    gridMajor: 0x71717a, gridMinor: 0x27272a, gridOpacity: 0.26,
    hemiSky: 0xffffff, hemiGround: 0x18181b, hemiInt: 0.80,
    keyColor: 0xffffff, keyInt: 1.90, fillColor: 0xd4d4d8, fillInt: 0.72,
    rimColor: 0xe4e4e7, rimInt: 0.75, exposure: 1.14
  },
  'cyber-matrix': {
    bg: 0x07130c, fog: 0x07130c, floorTint: 0x102619, rimTint: 0x34d399,
    gridMajor: 0x10b981, gridMinor: 0x0f2f1e, gridOpacity: 0.28,
    hemiSky: 0xd1fae5, hemiGround: 0x062013, hemiInt: 0.78,
    keyColor: 0xf0fdf4, keyInt: 1.84, fillColor: 0x6ee7b7, fillInt: 0.70,
    rimColor: 0xfbbf24, rimInt: 0.72, exposure: 1.15
  },
  'amber-solar': {
    bg: 0x14100b, fog: 0x14100b, floorTint: 0x241d14, rimTint: 0xd97706,
    gridMajor: 0xb45309, gridMinor: 0x382a1a, gridOpacity: 0.26,
    hemiSky: 0xfef3c7, hemiGround: 0x1f170e, hemiInt: 0.80,
    keyColor: 0xfff7ed, keyInt: 1.88, fillColor: 0xfde68a, fillInt: 0.66,
    rimColor: 0xf59e0b, rimInt: 0.82, exposure: 1.15
  },
  'tokyo-night': {
    bg: 0x0d0c1c, fog: 0x0d0c1c, floorTint: 0x1a1833, rimTint: 0x8b5cf6,
    gridMajor: 0x7c3aed, gridMinor: 0x252147, gridOpacity: 0.28,
    hemiSky: 0xede9fe, hemiGround: 0x16132b, hemiInt: 0.80,
    keyColor: 0xf8fafc, keyInt: 1.85, fillColor: 0xa78bfa, fillInt: 0.74,
    rimColor: 0xfbbf24, rimInt: 0.76, exposure: 1.15
  },
  'academic-crimson': {
    bg: 0x16090d, fog: 0x16090d, floorTint: 0x29131a, rimTint: 0xe11d48,
    gridMajor: 0xbe123c, gridMinor: 0x3d1924, gridOpacity: 0.26,
    hemiSky: 0xffe4e6, hemiGround: 0x210d13, hemiInt: 0.78,
    keyColor: 0xfff5f5, keyInt: 1.86, fillColor: 0xfda4af, fillInt: 0.68,
    rimColor: 0xfbbf24, rimInt: 0.78, exposure: 1.15
  }
};

export class LabViewport3D {
  constructor(container) {
    this.container = container;
    this.THREE = window.THREE;
    this.scene = null;
    this.camera = null;
    this.renderer = null;
    this.controls = null;
    this.simRoot = null;
    this.theme = 'daylight';
    this.reducedMotion = Boolean(typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
    this._disposables = [];

    // Internal studio resources (persisted across sim clear(), cleaned on theme swap/dispose)
    this._pmremGenerator = null;
    this._envRT = null;
    this._envMode = null;
    this._floorTextures = { light: null, dark: null };
    this._sharedTextures = {};
    this.stageGroup = null;
    this.stageFloor = null;
    this.stageRim = null;
    this._dragHandles = [];
    this._benchControls = [];
    this._benchMeta = null;
    this._activeDrag = null;
    this._hoverDrag = null;
    this.onHandleDrag = null;
    this.onHandleHover = null;

    if (this.THREE && container) {
      try {
        this._init();
      } catch (err) {
        console.warn('3D WebGL context unavailable; falling back to 2D-only mode:', err);
        this.renderer = null;
        this.scene = null;
        this.simRoot = null;
      }
    }
  }

  _init() {
    const THREE = this.THREE;
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(42, 16 / 10, 0.1, 120);
    this.camera.position.set(5.6, 4.0, 6.8);

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false,
      preserveDrawingBuffer: false,
      powerPreference: 'high-performance'
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    if ('outputColorSpace' in this.renderer && THREE.SRGBColorSpace) {
      this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    } else if ('outputEncoding' in this.renderer && THREE.sRGBEncoding) {
      this.renderer.outputEncoding = THREE.sRGBEncoding;
    }
    this.container.appendChild(this.renderer.domElement);
    this._bindDragEvents();

    if (THREE.OrbitControls) {
      this.controls = new THREE.OrbitControls(this.camera, this.renderer.domElement);
      this.controls.enableDamping = true;
      this.controls.dampingFactor = 0.06;
      this.controls.minDistance = 2.5;
      this.controls.maxDistance = 24;
      this.controls.target.set(0, 0.6, 0);
      this.controls.update();
      this.controls.addEventListener('change', () => {
        if (typeof this.onControlsChange === 'function') this.onControlsChange();
      });
    }

    // 3-Point + Warm Rim Architectural Studio Lighting
    this.hemi = new THREE.HemisphereLight(0xffffff, 0xcbd5e1, 0.94);

    this.key = new THREE.DirectionalLight(0xfffbf2, 1.80);
    this.key.position.set(6.5, 11.5, 7.5);
    this.key.castShadow = true;
    this.key.shadow.mapSize.set(1024, 1024);
    this.key.shadow.camera.near = 1.0;
    this.key.shadow.camera.far = 30.0;
    this.key.shadow.camera.left = -9.5;
    this.key.shadow.camera.right = 9.5;
    this.key.shadow.camera.top = 9.5;
    this.key.shadow.camera.bottom = -9.5;
    this.key.shadow.bias = -0.00045;
    if ('normalBias' in this.key.shadow) {
      this.key.shadow.normalBias = 0.022;
    }
    this.key.shadow.radius = 2.5;

    this.fill = new THREE.DirectionalLight(0xdbeafe, 0.72);
    this.fill.position.set(-7.5, 5.5, -4.5);

    this.rim = new THREE.DirectionalLight(0xfde68a, 0.58);
    this.rim.position.set(-4.2, 6.8, -8.8);

    this.scene.add(this.hemi, this.key, this.fill, this.rim);

    // Architectural Studio Pedestal Stage + Calibration Grid
    this._buildStudioStage();

    this.simRoot = new THREE.Group();
    this.scene.add(this.simRoot);
    this.setTheme(this.theme);
  }

  _applyColorSpace(tex) {
    const THREE = this.THREE;
    if (!tex || !THREE) return tex;
    if ('colorSpace' in tex && THREE.SRGBColorSpace) {
      tex.colorSpace = THREE.SRGBColorSpace;
    } else if ('encoding' in tex && THREE.sRGBEncoding) {
      tex.encoding = THREE.sRGBEncoding;
    }
    return tex;
  }

  /**
   * Procedural Equirectangular Studio Softbox + Sky Dome Environment (100% offline).
   * Safely guarded for THREE.PMREMGenerator.
   */
  _updateEnvironment(isLight) {
    const THREE = this.THREE;
    if (!this.scene || !this.renderer || !THREE) return;
    const mode = isLight ? 'light' : 'dark';
    if (this._envMode === mode && this.scene.environment) return;

    if (typeof document === 'undefined') return;
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // 1. Architectural studio sky-to-horizon-to-ground gradient
    const grad = ctx.createLinearGradient(0, 0, 0, canvas.height);
    if (isLight) {
      grad.addColorStop(0.00, '#e8eff7');
      grad.addColorStop(0.32, '#f8fafc');
      grad.addColorStop(0.50, '#ffffff');
      grad.addColorStop(0.56, '#d9e0ea');
      grad.addColorStop(0.80, '#aeb9c7');
      grad.addColorStop(1.00, '#8d99a8');
    } else {
      grad.addColorStop(0.00, '#141d2e');
      grad.addColorStop(0.30, '#222f46');
      grad.addColorStop(0.49, '#334155');
      grad.addColorStop(0.54, '#1b2434');
      grad.addColorStop(0.80, '#0f1623');
      grad.addColorStop(1.00, '#090d16');
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // 2. Soft horizon studio bounce band
    const band = ctx.createLinearGradient(0, 108, 0, 152);
    if (isLight) {
      band.addColorStop(0.0, 'rgba(255, 252, 245, 0.0)');
      band.addColorStop(0.5, 'rgba(255, 252, 245, 0.65)');
      band.addColorStop(1.0, 'rgba(255, 252, 245, 0.0)');
    } else {
      band.addColorStop(0.0, 'rgba(148, 163, 184, 0.0)');
      band.addColorStop(0.5, 'rgba(186, 206, 232, 0.30)');
      band.addColorStop(1.0, 'rgba(148, 163, 184, 0.0)');
    }
    ctx.fillStyle = band;
    ctx.fillRect(0, 108, canvas.width, 44);

    // Helper for soft feathered architectural softbox panels
    const drawSoftbox = (x, y, w, h, color, blurPx) => {
      ctx.save();
      ctx.filter = `blur(${blurPx}px)`;
      ctx.fillStyle = color;
      ctx.fillRect(x, y, w, h);
      ctx.restore();
    };

    if (isLight) {
      // Overhead skylight ceiling coffers
      drawSoftbox(48, 14, 165, 42, 'rgba(255, 253, 246, 0.95)', 10);
      drawSoftbox(290, 18, 150, 38, 'rgba(232, 244, 255, 0.90)', 10);
      // Warm key architectural softbox
      drawSoftbox(110, 68, 108, 44, 'rgba(255, 246, 224, 0.96)', 8);
      // Cool fill strip
      drawSoftbox(345, 72, 92, 36, 'rgba(214, 235, 255, 0.85)', 9);
      // Subtle warm rim accent
      drawSoftbox(20, 86, 48, 22, 'rgba(255, 230, 178, 0.72)', 7);
    } else {
      // Evening studio overhead skylights (warm 3800K + cool steel fill)
      drawSoftbox(46, 16, 160, 38, 'rgba(255, 238, 205, 0.88)', 11);
      drawSoftbox(295, 20, 140, 34, 'rgba(186, 218, 255, 0.72)', 11);
      // Crisp key studio softbox for metallic specular highlights
      drawSoftbox(108, 66, 102, 42, 'rgba(255, 244, 222, 0.95)', 7);
      // Cool blue-steel side softbox
      drawSoftbox(348, 74, 88, 34, 'rgba(147, 197, 253, 0.76)', 8);
      // Warm brass-accent rim strip
      drawSoftbox(16, 86, 54, 20, 'rgba(253, 186, 116, 0.68)', 7);
    }

    const srcTex = new THREE.CanvasTexture(canvas);
    srcTex.mapping = THREE.EquirectangularReflectionMapping;
    this._applyColorSpace(srcTex);

    if (typeof THREE.PMREMGenerator === 'function') {
      try {
        if (!this._pmremGenerator) {
          this._pmremGenerator = new THREE.PMREMGenerator(this.renderer);
          if (typeof this._pmremGenerator.compileEquirectangularShader === 'function') {
            this._pmremGenerator.compileEquirectangularShader();
          }
        }
        const nextRT = this._pmremGenerator.fromEquirectangular(srcTex);
        srcTex.dispose();

        if (this._envRT && typeof this._envRT.dispose === 'function') {
          this._envRT.dispose();
        }
        this._envRT = nextRT;
        this.scene.environment = nextRT.texture;
        this._envMode = mode;
        return;
      } catch (err) {
        console.warn('PMREM environment generation fell back cleanly:', err);
      }
    }

    // Graceful fallback if PMREMGenerator is absent or fails
    if (this._envRT && typeof this._envRT.dispose === 'function') {
      this._envRT.dispose();
    }
    this._envRT = srcTex;
    this.scene.environment = srcTex;
    this._envMode = mode;
  }

  /**
   * Procedural Honed Terrazzo / Slate Studio Pedestal Floor Texture (100% offline).
   */
  _getStageFloorTexture(isLight) {
    const key = isLight ? 'light' : 'dark';
    if (this._floorTextures[key]) return this._floorTextures[key];
    if (typeof document === 'undefined') return null;

    const THREE = this.THREE;
    const size = 512;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    const cx = size * 0.5;
    const cy = size * 0.5;

    // 1. Base radial stone wash (subtle spotlight pool in center)
    const baseGrad = ctx.createRadialGradient(cx, cy, 18, cx, cy, size * 0.52);
    if (isLight) {
      baseGrad.addColorStop(0.0, '#fcfcfb');
      baseGrad.addColorStop(0.62, '#f2f1ed');
      baseGrad.addColorStop(1.0, '#e3e5e8');
    } else {
      baseGrad.addColorStop(0.0, '#c8d0dc');
      baseGrad.addColorStop(0.62, '#aeb8c7');
      baseGrad.addColorStop(1.0, '#8894a6');
    }
    ctx.fillStyle = baseGrad;
    ctx.fillRect(0, 0, size, size);

    // 2. Deterministic seeded terrazzo / honed mineral aggregate flecks
    let seed = isLight ? 1337 : 7331;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };

    for (let i = 0; i < 1600; i++) {
      const x = rand() * size;
      const y = rand() * size;
      const r = 0.6 + rand() * 1.9;
      const tone = rand();
      if (isLight) {
        ctx.fillStyle = tone > 0.65
          ? `rgba(148, 163, 184, ${(0.05 + rand() * 0.08).toFixed(3)})`
          : tone > 0.3
            ? `rgba(203, 213, 225, ${(0.08 + rand() * 0.09).toFixed(3)})`
            : `rgba(255, 255, 255, ${(0.12 + rand() * 0.12).toFixed(3)})`;
      } else {
        ctx.fillStyle = tone > 0.65
          ? `rgba(255, 255, 255, ${(0.05 + rand() * 0.07).toFixed(3)})`
          : tone > 0.3
            ? `rgba(15, 23, 42, ${(0.08 + rand() * 0.09).toFixed(3)})`
            : `rgba(148, 163, 184, ${(0.06 + rand() * 0.07).toFixed(3)})`;
      }
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }

    // 3. Concentric hairline architectural calibration rings
    const ringColor = isLight ? 'rgba(71, 85, 105, 0.14)' : 'rgba(226, 232, 240, 0.16)';
    const ringAccent = isLight ? 'rgba(71, 85, 105, 0.22)' : 'rgba(226, 232, 240, 0.26)';
    const radii = [56, 112, 168, 224, 246];
    radii.forEach((rad, idx) => {
      ctx.beginPath();
      ctx.arc(cx, cy, rad, 0, Math.PI * 2);
      ctx.strokeStyle = idx === radii.length - 1 ? ringAccent : ringColor;
      ctx.lineWidth = idx === radii.length - 1 ? 1.4 : 0.9;
      ctx.stroke();
    });

    // 4. Subtle radial degree tick marks around outer calibration track
    ctx.strokeStyle = ringColor;
    for (let deg = 0; deg < 360; deg += 15) {
      const a = (deg * Math.PI) / 180;
      const major = deg % 45 === 0;
      const r0 = major ? 214 : 220;
      const r1 = 224;
      ctx.lineWidth = major ? 1.2 : 0.75;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
      ctx.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
      ctx.stroke();
    }

    // 5. Fine center crosshair reticle
    ctx.strokeStyle = ringAccent;
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(cx - 14, cy);
    ctx.lineTo(cx + 14, cy);
    ctx.moveTo(cx, cy - 14);
    ctx.lineTo(cx, cy + 14);
    ctx.stroke();

    const tex = new THREE.CanvasTexture(canvas);
    this._applyColorSpace(tex);
    if (this.renderer && this.renderer.capabilities && typeof this.renderer.capabilities.getMaxAnisotropy === 'function') {
      tex.anisotropy = Math.min(8, this.renderer.capabilities.getMaxAnisotropy());
    }
    this._floorTextures[key] = tex;
    return tex;
  }

  /**
   * Procedural Oiled Walnut Wood Texture for Studio Benches & PBR Presets.
   */
  _getWalnutTexture() {
    if (this._sharedTextures.walnut) return this._sharedTextures.walnut;
    if (typeof document === 'undefined') return null;

    const THREE = this.THREE;
    const w = 512;
    const h = 256;
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#785035');
    bg.addColorStop(0.5, '#68432b');
    bg.addColorStop(1, '#5a3924');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Subtle organic wood grain fibers
    for (let i = 0; i < 95; i++) {
      const y = (i / 95) * h;
      const dark = i % 3 === 0;
      ctx.strokeStyle = dark
        ? `rgba(38, 22, 12, ${(0.12 + (i % 5) * 0.03).toFixed(2)})`
        : `rgba(155, 108, 72, ${(0.08 + (i % 4) * 0.025).toFixed(2)})`;
      ctx.lineWidth = 1.0 + (i % 3) * 0.6;
      ctx.beginPath();
      for (let x = 0; x <= w; x += 16) {
        const wave = Math.sin(x * 0.015 + i * 0.42) * 2.4 + Math.cos(x * 0.007 - i * 0.2) * 1.4;
        if (x === 0) ctx.moveTo(x, y + wave);
        else ctx.lineTo(x, y + wave);
      }
      ctx.stroke();
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(2, 1);
    this._applyColorSpace(tex);
    if (this.renderer && this.renderer.capabilities && typeof this.renderer.capabilities.getMaxAnisotropy === 'function') {
      tex.anisotropy = Math.min(8, this.renderer.capabilities.getMaxAnisotropy());
    }
    this._sharedTextures.walnut = tex;
    return tex;
  }

  _makeCachedCanvasTex(key, w, h, drawFn, repeatX = 1, repeatY = 1) {
    if (this._sharedTextures[key]) return this._sharedTextures[key];
    if (typeof document === 'undefined') return null;
    const THREE = this.THREE;
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    drawFn(ctx, w, h);
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
    this._applyColorSpace(tex);
    if (this.renderer?.capabilities?.getMaxAnisotropy) {
      tex.anisotropy = Math.min(8, this.renderer.capabilities.getMaxAnisotropy());
    }
    this._sharedTextures[key] = tex;
    return tex;
  }

  _getRulerTexture() {
    return this._makeCachedCanvasTex('ruler', 1024, 96, (ctx, w, h) => {
      const grad = ctx.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, '#e2e8f0');
      grad.addColorStop(0.5, '#cbd5e1');
      grad.addColorStop(1, '#94a3b8');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(0, 0, w, 4);
      ctx.fillRect(0, h - 4, w, 4);
      const totalMm = 100;
      ctx.font = 'bold 20px ui-monospace, Menlo, monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      for (let i = 0; i <= totalMm; i++) {
        const x = (i / totalMm) * w;
        const isMajor = i % 10 === 0;
        const isMid = i % 5 === 0 && !isMajor;
        const tickH = isMajor ? 34 : isMid ? 22 : 12;
        ctx.fillStyle = isMajor ? '#0f172a' : '#334155';
        ctx.fillRect(x - (isMajor ? 1.8 : 0.9), 4, isMajor ? 3.6 : 1.8, tickH);
        if (isMajor && i > 0 && i < totalMm) {
          ctx.fillText(`${i}`, x, h - 10);
        }
      }
    });
  }

  _getBeakerScaleTexture() {
    return this._makeCachedCanvasTex('beakerTicks', 256, 256, (ctx, w, h) => {
      ctx.clearRect(0, 0, w, h);
      ctx.strokeStyle = 'rgba(248, 250, 252, 0.9)';
      ctx.fillStyle = 'rgba(248, 250, 252, 0.92)';
      ctx.font = 'bold 16px ui-monospace, monospace';
      ctx.textBaseline = 'middle';
      for (let i = 1; i <= 9; i++) {
        const y = h - (i / 10) * (h - 24) - 12;
        const major = i % 2 === 0;
        ctx.lineWidth = major ? 3 : 1.8;
        ctx.beginPath();
        ctx.moveTo(w * 0.36, y);
        ctx.lineTo(w * (major ? 0.56 : 0.48), y);
        ctx.stroke();
        if (major) ctx.fillText(`${i * 25}`, w * 0.59, y);
      }
    });
  }

  _getBuildingFacadeTexture() {
    return this._makeCachedCanvasTex('facade', 256, 512, (ctx, w, h) => {
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(0, 0, w, h);
      const floors = 8;
      const cols = 4;
      const fh = h / floors;
      const cw = w / cols;
      for (let r = 0; r < floors; r++) {
        ctx.fillStyle = '#94a3b8';
        ctx.fillRect(0, r * fh, w, 9);
        for (let c = 0; c < cols; c++) {
          const wx = c * cw + 9;
          const wy = r * fh + 14;
          const ww = cw - 18;
          const wh = fh - 22;
          const g = ctx.createLinearGradient(wx, wy, wx, wy + wh);
          g.addColorStop(0, '#38bdf8');
          g.addColorStop(0.6, '#1e3a5f');
          g.addColorStop(1, '#0f172a');
          ctx.fillStyle = g;
          ctx.fillRect(wx, wy, ww, wh);
          ctx.strokeStyle = '#64748b';
          ctx.lineWidth = 2;
          ctx.strokeRect(wx, wy, ww, wh);
        }
      }
    });
  }

  _getDialGaugeTexture() {
    return this._makeCachedCanvasTex('dialFace', 256, 256, (ctx, w, h) => {
      const cx = w * 0.5;
      const cy = h * 0.5;
      const r = w * 0.45;
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 6;
      ctx.stroke();
      for (let i = 0; i <= 20; i++) {
        const a = Math.PI * 0.75 + (i / 20) * Math.PI * 1.5;
        const maj = i % 5 === 0;
        const r0 = r * (maj ? 0.68 : 0.78);
        const r1 = r * 0.88;
        ctx.strokeStyle = i >= 16 ? '#dc2626' : '#0f172a';
        ctx.lineWidth = maj ? 3.5 : 1.8;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
        ctx.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
        ctx.stroke();
      }
    });
  }

  _getBrushedMetalTexture() {
    return this._makeCachedCanvasTex('brushedMetal', 256, 256, (ctx, w, h) => {
      ctx.fillStyle = '#d1d5db';
      ctx.fillRect(0, 0, w, h);
      for (let y = 0; y < h; y += 2) {
        const v = 195 + ((y * 37) % 36);
        ctx.fillStyle = `rgb(${v},${v + 2},${v + 5})`;
        ctx.fillRect(0, y, w, 1);
      }
    }, 2, 2);
  }

  _getRoughnessNoiseTex() {
    return this._makeCachedCanvasTex('roughNoise', 256, 256, (ctx, w, h) => {
      ctx.fillStyle = '#808080';
      ctx.fillRect(0, 0, w, h);
      let s = 424242;
      const rnd = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
      for (let i = 0; i < 2200; i++) {
        const v = Math.round(92 + rnd() * 72);
        ctx.fillStyle = `rgb(${v},${v},${v})`;
        ctx.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 4, 1 + rnd() * 2);
      }
    }, 2, 2);
  }

  _getFoamTexture() {
    return this._makeCachedCanvasTex('foamCell', 256, 256, (ctx, w, h) => {
      ctx.fillStyle = '#0ea5e9';
      ctx.fillRect(0, 0, w, h);
      let s = 8817;
      const rnd = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
      for (let i = 0; i < 950; i++) {
        const x = rnd() * w;
        const y = rnd() * h;
        const r = 1.4 + rnd() * 3.4;
        ctx.fillStyle = rnd() > 0.45 ? 'rgba(3, 105, 161, 0.48)' : 'rgba(186, 230, 253, 0.30)';
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
      }
    }, 3, 2);
  }

  _getAcousticSlatTexture(isLight = false) {
    const key = isLight ? 'wallLight' : 'wallDark';
    return this._makeCachedCanvasTex(key, 512, 256, (ctx, w, h) => {
      ctx.fillStyle = isLight ? '#d8d2c5' : '#111827';
      ctx.fillRect(0, 0, w, h);
      const slats = 16;
      const sw = w / slats;
      for (let i = 0; i < slats; i++) {
        const x = i * sw;
        const g = ctx.createLinearGradient(x, 0, x + sw, 0);
        if (isLight) {
          g.addColorStop(0, '#cfc8b8');
          g.addColorStop(0.5, '#dcd6c8');
          g.addColorStop(1, '#b8b1a1');
        } else {
          g.addColorStop(0, '#1e293b');
          g.addColorStop(0.65, '#334155');
          g.addColorStop(1, '#090d16');
        }
        ctx.fillStyle = g;
        ctx.fillRect(x + 2, 0, sw - 4, h);
      }
      // Dado institutional lower wainscoting trim
      ctx.fillStyle = isLight ? '#15423c' : '#0f172a';
      ctx.fillRect(0, h * 0.68, w, h * 0.32);
      ctx.fillStyle = isLight ? '#8b5e3c' : '#b4823e';
      ctx.fillRect(0, h * 0.67, w, 6);
    }, 5, 1);
  }

  _getLabConsoleTexture() {
    return this._makeCachedCanvasTex('labConsole', 512, 256, (ctx, w, h) => {
      ctx.fillStyle = '#1e2530';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#475569';
      ctx.lineWidth = 4;
      ctx.strokeRect(6, 6, w - 12, h - 12);
      // Recessed OLED screen display
      const gx = 28, gy = 28, gw = w - 170, gh = h - 56;
      ctx.fillStyle = '#06151c';
      ctx.fillRect(gx, gy, gw, gh);
      ctx.strokeStyle = '#0ea5e9';
      ctx.lineWidth = 2;
      ctx.strokeRect(gx, gy, gw, gh);
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.16)';
      ctx.lineWidth = 1;
      for (let x = gx + 32; x < gx + gw; x += 32) {
        ctx.beginPath(); ctx.moveTo(x, gy); ctx.lineTo(x, gy + gh); ctx.stroke();
      }
      for (let y = gy + 28; y < gy + gh; y += 28) {
        ctx.beginPath(); ctx.moveTo(gx, y); ctx.lineTo(gx + gw, y); ctx.stroke();
      }
      // Subtle cyan waveform curve on console OLED
      ctx.strokeStyle = '#34d399';
      ctx.lineWidth = 3;
      ctx.beginPath();
      for (let px = 0; px <= gw - 20; px += 6) {
        const vx = gx + 10 + px;
        const vy = gy + gh * 0.62 - Math.sin(px * 0.045) * 34;
        if (px === 0) ctx.moveTo(vx, vy);
        else ctx.lineTo(vx, vy);
      }
      ctx.stroke();
      ctx.fillStyle = '#6ee7b7';
      ctx.font = 'bold 28px ui-monospace, monospace';
      ctx.fillText('FİZİK LAB • ÖLÇÜM', gx + 14, gy + 40);
      // Right-hand control dial & LED dots
      ctx.fillStyle = '#10b981';
      ctx.beginPath(); ctx.arc(w - 75, 58, 9, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#f59e0b';
      ctx.beginPath(); ctx.arc(w - 42, 58, 9, 0, Math.PI * 2); ctx.fill();
    });
  }

  _getContactShadowTex() {
    return this._makeCachedCanvasTex('contactAO', 128, 128, (ctx, w, h) => {
      const cx = w * 0.5, cy = h * 0.5;
      const g = ctx.createRadialGradient(cx, cy, 4, cx, cy, w * 0.48);
      g.addColorStop(0.0, 'rgba(0, 0, 0, 0.55)');
      g.addColorStop(0.45, 'rgba(0, 0, 0, 0.24)');
      g.addColorStop(1.0, 'rgba(0, 0, 0, 0.0)');
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
    });
  }

  _buildStudioStage() {
    const THREE = this.THREE;
    this.stageGroup = new THREE.Group();

    // 1. Wide Surrounding Studio Floor (grounding the room far beyond pedestal edge)
    const roomFloorGeo = new THREE.CircleGeometry(28, 64);
    roomFloorGeo.rotateX(-Math.PI / 2);
    const roomFloorMat = new THREE.MeshStandardMaterial({
      color: 0x0f1623,
      roughness: 0.78,
      metalness: 0.08
    });
    this._roomFloor = new THREE.Mesh(roomFloorGeo, roomFloorMat);
    this._roomFloor.position.y = -0.22;
    this._roomFloor.receiveShadow = true;
    this.stageGroup.add(this._roomFloor);

    // 2. Circular Honed Terrazzo / Slate Pedestal Top Disk (top surface at y = -0.02)
    const stageRadius = 9.4;
    const stageThickness = 0.20;
    const topGeo = new THREE.CircleGeometry(stageRadius, 72);
    topGeo.rotateX(-Math.PI / 2);

    const topMat = new THREE.MeshStandardMaterial({
      color: 0xfafaf8,
      roughness: 0.85,
      metalness: 0.12,
      envMapIntensity: 0.95
    });
    this.stageFloor = new THREE.Mesh(topGeo, topMat);
    this.stageFloor.position.y = -0.02;
    this.stageFloor.receiveShadow = true;
    this.stageGroup.add(this.stageFloor);

    // 3. Architectural Curved Acoustic Backdrop Wall + Dado Rail + Warm LED Cove Wash
    const bayRadius = 11.4;
    const bayHeight = 6.8;
    const bayGeo = new THREE.CylinderGeometry(bayRadius, bayRadius, bayHeight, 48, 1, true, Math.PI * 0.62, Math.PI * 0.76);
    const bayMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: this._getAcousticSlatTexture(false),
      roughness: 0.68,
      metalness: 0.18,
      side: THREE.BackSide
    });
    this._studioBayWall = new THREE.Mesh(bayGeo, bayMat);
    this._studioBayWall.position.y = bayHeight * 0.5 - 0.22;
    this.stageGroup.add(this._studioBayWall);

    // Architectural Fluted Framing Columns flanking rear bay
    const colGeo = new THREE.CylinderGeometry(0.18, 0.20, 6.6, 20);
    const colMat = new THREE.MeshStandardMaterial({ color: 0x263145, roughness: 0.42, metalness: 0.65 });
    [-6.6, 6.6].forEach((cx) => {
      const col = new THREE.Mesh(colGeo, colMat);
      col.position.set(cx, 3.08, -7.2);
      col.castShadow = true;
      this.stageGroup.add(col);
    });

    // Architectural Pedestal Plinth Side Wall
    const plinthGeo = new THREE.CylinderGeometry(stageRadius, stageRadius + 0.16, stageThickness, 72, 1, true);
    const plinthMat = new THREE.MeshStandardMaterial({
      color: 0x334155,
      roughness: 0.52,
      metalness: 0.35,
      envMapIntensity: 0.9
    });
    this._stagePlinth = new THREE.Mesh(plinthGeo, plinthMat);
    this._stagePlinth.position.y = -0.02 - stageThickness * 0.5;
    this.stageGroup.add(this._stagePlinth);

    // Precision Machined Outer Bevel Ring around Pedestal Edge
    const rimGeo = new THREE.RingGeometry(stageRadius - 0.06, stageRadius + 0.03, 72);
    rimGeo.rotateX(-Math.PI / 2);
    const rimMat = new THREE.MeshStandardMaterial({
      color: 0x94a3b8,
      roughness: 0.32,
      metalness: 0.78,
      envMapIntensity: 1.1
    });
    this.stageRim = new THREE.Mesh(rimGeo, rimMat);
    this.stageRim.position.y = -0.017;
    this.stageGroup.add(this.stageRim);

    // Subtle Spatial Reference Grid Overlay (blends cleanly with pedestal)
    this.grid = new THREE.GridHelper(12, 24, 0x64748b, 0x94a3b8);
    this.grid.position.y = -0.013;
    this.grid.material.transparent = true;
    this.grid.material.opacity = 0.18;
    this.grid.material.depthWrite = false;
    this.stageGroup.add(this.grid);

    this.scene.add(this.stageGroup);
  }

  _updateGridColors(majorHex, minorHex, opacity) {
    if (!this.grid || !this.THREE) return;
    const THREE = this.THREE;
    const colorAttr = this.grid.geometry && this.grid.geometry.getAttribute
      ? this.grid.geometry.getAttribute('color')
      : null;

    if (colorAttr) {
      const cMajor = new THREE.Color(majorHex);
      const cMinor = new THREE.Color(minorHex);
      // GridHelper(12, 24) places center lines at vertex indices around the midpoint (i === 12)
      const divisions = 24;
      const half = divisions / 2;
      let vIdx = 0;
      for (let i = 0; i <= divisions; i++) {
        const col = i === half ? cMajor : cMinor;
        for (let k = 0; k < 4; k++) {
          if (vIdx < colorAttr.count) {
            colorAttr.setXYZ(vIdx++, col.r, col.g, col.b);
          }
        }
      }
      colorAttr.needsUpdate = true;
    }

    if (this.grid.material) {
      this.grid.material.transparent = true;
      this.grid.material.opacity = opacity;
      this.grid.material.depthWrite = false;
      this.grid.material.needsUpdate = true;
    }
  }

  setTheme(theme) {
    this.theme = theme;
    if (!this.scene || !this.THREE) return;
    const THREE = this.THREE;
    const isLight = LIGHT_THEMES.has(theme);
    const cfg = THEME_CONFIGS[theme] || (isLight ? THEME_CONFIGS.daylight : THEME_CONFIGS.midnight);

    if (this.scene.background && typeof this.scene.background.setHex === 'function') {
      this.scene.background.setHex(cfg.bg);
    } else {
      this.scene.background = new THREE.Color(cfg.bg);
    }
    if (THREE.Fog) {
      if (this.scene.fog && this.scene.fog.color && typeof this.scene.fog.color.setHex === 'function') {
        this.scene.fog.color.setHex(cfg.fog);
      } else {
        this.scene.fog = new THREE.Fog(cfg.fog, 19, 48);
      }
    }

    if (this.renderer) {
      this.renderer.toneMappingExposure = cfg.exposure;
    }

    // Update studio 3-point + warm rim lights
    if (this.hemi) {
      this.hemi.color.setHex(cfg.hemiSky);
      this.hemi.groundColor.setHex(cfg.hemiGround);
      this.hemi.intensity = cfg.hemiInt;
    }
    if (this.key) {
      this.key.color.setHex(cfg.keyColor);
      this.key.intensity = cfg.keyInt;
    }
    if (this.fill) {
      this.fill.color.setHex(cfg.fillColor);
      this.fill.intensity = cfg.fillInt;
    }
    if (this.rim) {
      this.rim.color.setHex(cfg.rimColor);
      this.rim.intensity = cfg.rimInt;
    }

    // Update procedural PMREM environment map
    this._updateEnvironment(isLight);

    // Update architectural pedestal floor & rim
    if (this.stageFloor && this.stageFloor.material) {
      const floorTex = this._getStageFloorTexture(isLight);
      this.stageFloor.material.map = floorTex;
      this.stageFloor.material.color.setHex(cfg.floorTint);
      this.stageFloor.material.roughness = 0.85;
      this.stageFloor.material.metalness = 0.03;
      this.stageFloor.material.envMapIntensity = 0.38;
      this.stageFloor.material.needsUpdate = true;
    }
    if (this._stagePlinth && this._stagePlinth.material) {
      this._stagePlinth.material.color.setHex(isLight ? 0xcbd5e1 : cfg.floorTint);
    }
    if (this.stageRim && this.stageRim.material) {
      this.stageRim.material.color.setHex(cfg.rimTint);
    }

    // Update subtle grid overlay
    this._updateGridColors(cfg.gridMajor, cfg.gridMinor, cfg.gridOpacity);

    // Update architectural bay enclosure & outer room floor to match active theme
    if (this._roomFloor && this._roomFloor.material) {
      this._roomFloor.material.color.setHex(cfg.bg);
    }
    if (this._studioBayWall && this._studioBayWall.material) {
      this._studioBayWall.material.map = this._getAcousticSlatTexture(isLight);
      this._studioBayWall.material.needsUpdate = true;
    }
  }

  /**
   * Reusable Museum-Grade PBR & Physical Material Presets (auto-tracked for clean disposal).
   */
  pbr(kind = 'steel', colorOverride) {
    const THREE = this.THREE;
    if (!THREE) return null;

    const roughTex = this._getRoughnessNoiseTex();
    const PhysicalMat = THREE.MeshPhysicalMaterial || THREE.MeshStandardMaterial;
    let usePhysical = false;
    let opts;
    switch (kind) {
      case 'brass':
        opts = { color: 0xd4a44c, roughnessMap: roughTex, bumpMap: roughTex, bumpScale: 0.004, metalness: 0.88, roughness: 0.25, envMapIntensity: 1.32 };
        break;
      case 'copper':
        opts = { color: 0xc86e44, roughnessMap: roughTex, bumpMap: roughTex, bumpScale: 0.004, metalness: 0.90, roughness: 0.22, envMapIntensity: 1.32 };
        break;
      case 'steel':
        opts = { color: 0xd8dfe8, map: this._getBrushedMetalTexture(), bumpMap: this._getBrushedMetalTexture(), bumpScale: 0.004, metalness: 0.86, roughness: 0.24, envMapIntensity: 1.24 };
        break;
      case 'castIron':
        opts = { color: 0x202733, bumpMap: roughTex, bumpScale: 0.012, roughnessMap: roughTex, metalness: 0.58, roughness: 0.62, envMapIntensity: 0.85 };
        break;
      case 'foam':
        opts = { color: 0xffffff, map: this._getFoamTexture(), bumpMap: this._getFoamTexture(), bumpScale: 0.018, metalness: 0.02, roughness: 0.94, envMapIntensity: 0.45 };
        break;
      case 'ceramic':
        usePhysical = true;
        opts = { color: 0xf1f5f9, metalness: 0.04, roughness: 0.22, clearcoat: 0.82, clearcoatRoughness: 0.08, envMapIntensity: 1.15 };
        break;
      case 'labScreen':
        opts = { color: 0xffffff, map: this._getLabConsoleTexture(), emissive: 0x064e3b, emissiveMap: this._getLabConsoleTexture(), emissiveIntensity: 0.42, roughness: 0.28, metalness: 0.2 };
        break;
      case 'contactAO':
        opts = { color: 0xffffff, map: this._getContactShadowTex(), transparent: true, opacity: 0.72, depthWrite: false, roughness: 1.0 };
        break;
      case 'ruler':
        opts = { color: 0xffffff, map: this._getRulerTexture(), metalness: 0.45, roughness: 0.34, envMapIntensity: 0.92 };
        break;
      case 'facade':
        opts = { color: 0xffffff, map: this._getBuildingFacadeTexture(), metalness: 0.22, roughness: 0.42, envMapIntensity: 1.05 };
        break;
      case 'dialFace':
        opts = { color: 0xffffff, map: this._getDialGaugeTexture(), metalness: 0.08, roughness: 0.35, envMapIntensity: 0.7 };
        break;
      case 'beakerTicks':
        opts = { color: 0xffffff, map: this._getBeakerScaleTexture(), transparent: true, opacity: 0.90, depthWrite: false, roughness: 0.15 };
        break;
      case 'darkSteel':
        opts = { color: 0x242c38, bumpMap: roughTex, bumpScale: 0.005, metalness: 0.74, roughness: 0.34, envMapIntensity: 1.08 };
        break;
      case 'walnut':
        opts = {
          color: 0xffffff,
          map: this._getWalnutTexture(),
          bumpMap: this._getWalnutTexture(),
          bumpScale: 0.006,
          metalness: 0.05,
          roughness: 0.48,
          envMapIntensity: 0.78
        };
        break;
      case 'glass':
        usePhysical = true;
        opts = {
          color: 0xe0f2fe,
          metalness: 0.04,
          roughness: 0.05,
          clearcoat: 1.0,
          clearcoatRoughness: 0.04,
          reflectivity: 0.95,
          transparent: true,
          opacity: 0.32,
          depthWrite: false,
          envMapIntensity: 1.75
        };
        break;
      case 'water':
        usePhysical = true;
        opts = {
          color: 0x38bdf8,
          bumpMap: roughTex,
          bumpScale: 0.006,
          metalness: 0.04,
          roughness: 0.08,
          clearcoat: 0.92,
          clearcoatRoughness: 0.05,
          transparent: true,
          opacity: 0.48,
          depthWrite: false,
          envMapIntensity: 1.55
        };
        break;
      case 'glow':
        opts = {
          color: 0x38bdf8,
          emissive: 0x38bdf8,
          emissiveIntensity: 0.85,
          metalness: 0.10,
          roughness: 0.22,
          envMapIntensity: 0.8
        };
        break;
      default:
        opts = { color: 0xd8dfe8, metalness: 0.5, roughness: 0.35, envMapIntensity: 1.0 };
        break;
    }

    if (colorOverride !== undefined && colorOverride !== null) {
      opts.color = colorOverride;
      if (kind === 'glow') {
        opts.emissive = colorOverride;
      }
    }

    return this.track(usePhysical ? new PhysicalMat(opts) : new THREE.MeshStandardMaterial(opts));
  }

  /**
   * Adds a chamfered Walnut & Anodized Dark-Steel Architectural Lab Bench to simRoot.
   * Top surface sits accurately at y = yTop; legs adapt gracefully to stage elevation.
   */
  makeStudioBench(width = 6.2, depth = 2.6, yTop = 0) {
    const THREE = this.THREE;
    if (!THREE || !this.simRoot) return null;

    const grp = new THREE.Group();
    const walnutMat = this.pbr('walnut');
    const steelMat = this.pbr('darkSteel');
    const brassMat = this.pbr('brass');
    const rulerMat = this.pbr('ruler');

    const topThick = 0.095;
    const bevelThick = 0.035;
    const isFloorAnchored = yTop < 0.35;
    const floorY = isFloorAnchored ? yTop - 0.72 : -0.02;
    if (this.stageGroup) {
      this.stageGroup.position.y = isFloorAnchored ? (floorY + 0.02) : 0;
    }

    // 1. Upper Walnut Slab (top surface at yTop)
    const topGeo = this.track(new THREE.BoxGeometry(width, topThick, depth));
    const topMesh = new THREE.Mesh(topGeo, walnutMat);
    topMesh.position.y = yTop - topThick * 0.5;
    topMesh.castShadow = true;
    topMesh.receiveShadow = true;
    grp.add(topMesh);

    // 1b. Precision Inset Millimeter Ruler Strip along front bench top lip
    const rulerGeo = this.track(new THREE.PlaneGeometry(width - 0.36, 0.11));
    rulerGeo.rotateX(-Math.PI / 2);
    const rulerStrip = new THREE.Mesh(rulerGeo, rulerMat);
    rulerStrip.position.set(0, yTop + 0.002, depth * 0.5 - 0.09);
    rulerStrip.receiveShadow = true;
    grp.add(rulerStrip);

    // 1c. Low-profile Rear Anodized Laboratory Power & Terminal Curb
    const curbGeo = this.track(new THREE.BoxGeometry(width - 0.32, 0.08, 0.14));
    const curb = new THREE.Mesh(curbGeo, steelMat);
    curb.position.set(0, yTop + 0.04, -depth * 0.5 + 0.08);
    curb.castShadow = true;
    const curbBrass = new THREE.Mesh(this.track(new THREE.BoxGeometry(width - 0.30, 0.014, 0.016)), brassMat);
    curbBrass.position.set(0, yTop + 0.082, -depth * 0.5 + 0.145);
    const ledMat = this.pbr('glow', 0x10b981);
    const led = new THREE.Mesh(this.track(new THREE.SphereGeometry(0.018, 12, 10)), ledMat);
    led.position.set(-width * 0.5 + 0.35, yTop + 0.048, -depth * 0.5 + 0.155);
    const jackGeo = this.track(new THREE.CylinderGeometry(0.022, 0.022, 0.02, 12));
    jackGeo.rotateX(Math.PI / 2);
    const jRed = new THREE.Mesh(jackGeo, this.pbr('glow', 0xef4444));
    jRed.position.set(width * 0.5 - 0.45, yTop + 0.045, -depth * 0.5 + 0.155);
    const jBlk = new THREE.Mesh(jackGeo, steelMat);
    jBlk.position.set(width * 0.5 - 0.35, yTop + 0.045, -depth * 0.5 + 0.155);
    grp.add(curb, curbBrass, led, jRed, jBlk);

    // Soft baked Contact AO under entire bench footprint on terrazzo stage
    const benchAO = new THREE.Mesh(this.track(new THREE.PlaneGeometry(width * 1.15, depth * 1.18)), this.pbr('contactAO'));
    benchAO.rotation.x = -Math.PI / 2;
    benchAO.position.set(0, floorY + 0.004, 0);
    grp.add(benchAO);

    // 2. Chamfered Underside Shadow Reveal Plinth
    const bevelGeo = this.track(new THREE.BoxGeometry(width - 0.14, bevelThick, depth - 0.14));
    const bevelMesh = new THREE.Mesh(bevelGeo, steelMat);
    bevelMesh.position.y = yTop - topThick - bevelThick * 0.5;
    bevelMesh.castShadow = true;
    bevelMesh.receiveShadow = true;
    grp.add(bevelMesh);

    // 3. Subtle Front & Rear Brushed-Brass Accent Trim Strips
    const trimGeo = this.track(new THREE.BoxGeometry(width - 0.06, 0.018, 0.016));
    const frontTrim = new THREE.Mesh(trimGeo, brassMat);
    frontTrim.position.set(0, yTop - topThick * 0.5, depth * 0.5 + 0.004);
    const backTrim = new THREE.Mesh(trimGeo, brassMat);
    backTrim.position.set(0, yTop - topThick * 0.5, -depth * 0.5 - 0.004);
    grp.add(frontTrim, backTrim);

    // 4. Architectural Steel Legs + Brass Leveling Feet (when elevated above stage)
    const underY = yTop - topThick - bevelThick;
    const legClearance = underY - floorY;
    if (legClearance > 0.08) {
      const legW = 0.085;
      const footH = 0.03;
      const legH = Math.max(0.05, legClearance - footH);
      const legGeo = this.track(new THREE.BoxGeometry(legW, legH, legW));
      const footGeo = this.track(new THREE.CylinderGeometry(0.052, 0.06, footH, 16));

      const lx = width * 0.5 - 0.28;
      const lz = depth * 0.5 - 0.24;
      const corners = [
        [-lx, -lz], [lx, -lz], [-lx, lz], [lx, lz]
      ];
      for (const [cx, cz] of corners) {
        const leg = new THREE.Mesh(legGeo, steelMat);
        leg.position.set(cx, floorY + footH + legH * 0.5, cz);
        leg.castShadow = true;
        leg.receiveShadow = true;
        grp.add(leg);

        const foot = new THREE.Mesh(footGeo, brassMat);
        foot.position.set(cx, floorY + footH * 0.5, cz);
        const footAO = new THREE.Mesh(this.track(new THREE.PlaneGeometry(0.32, 0.32)), this.pbr('contactAO'));
        footAO.rotation.x = -Math.PI / 2;
        footAO.position.set(cx, floorY + 0.005, cz);
        grp.add(foot, footAO);
      }

      // Cross-braces & longitudinal stretcher bar
      if (legH > 0.25) {
        const braceY = floorY + footH + legH * 0.28;
        const sideBraceGeo = this.track(new THREE.BoxGeometry(0.045, 0.045, lz * 2));
        const leftBrace = new THREE.Mesh(sideBraceGeo, steelMat);
        leftBrace.position.set(-lx, braceY, 0);
        const rightBrace = new THREE.Mesh(sideBraceGeo, steelMat);
        rightBrace.position.set(lx, braceY, 0);

        const longBraceGeo = this.track(new THREE.BoxGeometry(lx * 2, 0.045, 0.045));
        const longBrace = new THREE.Mesh(longBraceGeo, steelMat);
        longBrace.position.set(0, braceY, 0);
        grp.add(leftBrace, rightBrace, longBrace);
      }
    }

    this.simRoot.add(grp);
    this._benchMeta = { width, depth, yTop };
    grp.traverse((child) => {
      if (child && child.isMesh) {
        child.userData.isBench = true;
        child.userData.partLabel = 'Deney Masası';
      }
    });
    return grp;
  }

  resize(w, h, insets = {}) {
    if (!this.renderer || !this.camera) return false;
    const cw = Math.max(1, Math.floor(w));
    const ch = Math.max(1, Math.floor(h));
    const left = clamp(insets.left ?? 0, 0, Math.max(0, cw - 100));
    const right = clamp(insets.right ?? 0, 0, Math.max(0, cw - left - 100));
    const top = clamp(insets.top ?? 0, 0, Math.max(0, ch - 100));
    const bottom = clamp(insets.bottom ?? 0, 0, Math.max(0, ch - top - 100));
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const portraitZoom = this._cameraHome?.[2] ?? 1;
    const key = [cw, ch, left, right, top, bottom, dpr, portraitZoom].join('|');
    if (this._resizeKey === key) return false;
    this._resizeKey = key;

    const viewportW = cw - left - right;
    const viewportH = ch - top - bottom;
    this.camera.zoom = Math.min(1, viewportW / viewportH / 1.52 * portraitZoom);
    this.camera.setViewOffset(viewportW, viewportH, -left, -top, cw, ch);
    if (this.renderer.getPixelRatio() !== dpr) this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(cw, ch);
    return true;
  }

  clear() {
    if (!this.simRoot) return;
    const sharedTex = new Set(Object.values(this._sharedTextures || {}).filter(Boolean));
    const TEX_SLOTS = ['map', 'roughnessMap', 'metalnessMap', 'normalMap', 'bumpMap', 'emissiveMap', 'alphaMap', 'aoMap'];
    const resources = new Set(this._disposables);
    const disposeMat = (mat) => {
      if (!mat) return;
      for (const slot of TEX_SLOTS) {
        const tex = mat[slot];
        if (tex && !sharedTex.has(tex) && typeof tex.dispose === 'function') {
          tex.dispose();
        }
      }
      resources.add(mat);
    };
    this.simRoot.traverse((obj) => {
      if (obj.geometry) resources.add(obj.geometry);
      if (Array.isArray(obj.material)) obj.material.forEach(disposeMat);
      else if (obj.material) disposeMat(obj.material);
    });
    while (this.simRoot.children.length > 0) {
      this.simRoot.remove(this.simRoot.children[0]);
    }
    for (const d of resources) {
      if (d && typeof d.dispose === 'function') d.dispose();
    }
    this._disposables = [];
    this._ctx = null;
    this._dragHandles = [];
    this._benchControls = [];
    this._benchMeta = null;
    this._activeDrag = null;
    this._hoverDrag = null;
    if (this.stageGroup) {
      this.stageGroup.position.y = 0;
      this.stageGroup.visible = true;
    }
    if (this.controls) this.controls.enabled = true;
    if (this.renderer?.domElement) this.renderer.domElement.style.cursor = '';
    this.onHandleHover?.(null);
  }

  registerDragHandle3D(mesh, opts = {}) {
    if (!mesh || !this.THREE) return null;
    const entry = {
      mesh,
      id: opts.id || `h_${this._dragHandles.length}`,
      controlId: opts.controlId || null,
      label: opts.label || 'Değişken',
      axis: opts.axis || 'x',
      minWorld: opts.minWorld ?? -3,
      maxWorld: opts.maxWorld ?? 3,
      min: opts.min,
      max: opts.max,
      step: opts.step,
      unit: opts.unit || '',
      getValue: opts.getValue || null,
      onDrag: opts.onDrag || null,
      baseScale: mesh.scale.x || 1
    };
    mesh.userData.isDragHandle3D = true;
    mesh.userData.partLabel = `${entry.label} (3B Sürükle)`;
    this._dragHandles.push(entry);
    return entry;
  }

  /**
   * Mounts sleek physical 3D brass vernier sliders along the bench front apron for slider controls,
   * guaranteeing direct 3D grab-and-drag control across all 110 simulations.
   */
  mountBenchControls3D(sim, state) {
    const THREE = this.THREE;
    if (!THREE || !this.simRoot || !sim) return;
    this._benchControls = [];
    const sliders = (sim.controls || [])
      .filter((c) => c && c.type !== 'select' && typeof c.min === 'number' && typeof c.max === 'number' && c.max > c.min)
      .slice(0, 3);
    if (!sliders.length) return;

    const bm = this._benchMeta;
    if (!bm) return;
    const slotW = Math.min(1.45, Math.max(0.95, (bm.width - 1.1) / Math.max(1, sliders.length) - 0.25));
    const totalSpan = sliders.length * slotW + (sliders.length - 1) * 0.24;
    const zPos = bm.depth * 0.5 + 0.045;
    const yPos = bm.yTop - 0.042;
    const colors = [0x10b981, 0xf59e0b, 0x38bdf8];

    const grp = new THREE.Group();
    const housingMat = this.pbr('darkSteel');
    const railMat = this.pbr('steel');
    const bezelMat = this.pbr('brass');

    sliders.forEach((ctrl, idx) => {
      const cx = -totalSpan * 0.5 + slotW * 0.5 + idx * (slotW + 0.24);
      const trackLen = slotW - 0.22;

      const plate = new THREE.Mesh(this.track(new THREE.BoxGeometry(slotW, 0.072, 0.075)), housingMat);
      plate.position.set(cx, yPos, zPos);
      const rail = new THREE.Mesh(this.track(new THREE.BoxGeometry(trackLen, 0.016, 0.024)), railMat);
      rail.position.set(cx, yPos, zPos + 0.036);

      const knobMat = this.track(new THREE.MeshStandardMaterial({
        color: colors[idx % colors.length],
        emissive: colors[idx % colors.length],
        emissiveIntensity: 0.28,
        roughness: 0.25,
        metalness: 0.65
      }));
      const knob = new THREE.Group();
      const cap = new THREE.Mesh(this.track(new THREE.CylinderGeometry(0.042, 0.046, 0.078, 18)), bezelMat);
      cap.rotation.x = Math.PI / 2;
      const tip = new THREE.Mesh(this.track(new THREE.CylinderGeometry(0.026, 0.026, 0.024, 16)), knobMat);
      tip.rotation.x = Math.PI / 2;
      tip.position.z = 0.04;
      knob.add(cap, tip);
      knob.position.set(cx, yPos, zPos + 0.056);
      grp.add(plate, rail, knob);

      const val = Number(state?.[ctrl.id] ?? ctrl.default ?? ctrl.min);
      const frac = Math.max(0, Math.min(1, (val - ctrl.min) / (ctrl.max - ctrl.min)));
      knob.position.x = cx + (frac - 0.5) * trackLen;

      this._benchControls.push({ ctrl, knob, plate, rail, cx, trackLen });
      this.registerDragHandle3D(knob, {
        id: `vernier_${ctrl.id}`,
        controlId: ctrl.id,
        label: ctrl.label,
        unit: ctrl.unit || '',
        axis: 'bench-x',
        min: ctrl.min,
        max: ctrl.max,
        step: ctrl.step,
        getValue: () => Number(state?.[ctrl.id] ?? ctrl.default ?? ctrl.min),
        onDrag: (hitPt, _vp, deltaProj, startVal) => {
          const span = ctrl.max - ctrl.min;
          const raw = startVal + (deltaProj / Math.max(0.4, trackLen)) * span;
          const stp = ctrl.step || (span / 50);
          const snapped = Math.round((raw - ctrl.min) / stp) * stp + ctrl.min;
          return Math.max(ctrl.min, Math.min(ctrl.max, Number(snapped.toFixed(6))));
        }
      });
    });

    this.simRoot.add(grp);
  }

  syncBenchControls3D(state) {
    if (!this._benchControls.length || !state) return;
    for (const item of this._benchControls) {
      const c = item.ctrl;
      const visible = !c.screen || !state.activeScreen || state.activeScreen === 'combined' || c.screen === state.activeScreen;
      item.plate.visible = item.rail.visible = item.knob.visible = visible;
      const val = Number(state[c.id] ?? c.default ?? c.min);
      const frac = Math.max(0, Math.min(1, (val - c.min) / Math.max(1e-6, c.max - c.min)));
      item.knob.position.x = item.cx + (frac - 0.5) * item.trackLen;
    }
  }

  _bindDragEvents() {
    const domEl = this.renderer?.domElement;
    const THREE = this.THREE;
    if (!domEl || !THREE || typeof window === 'undefined') return;
    const ray = new THREE.Raycaster();
    const ndc = new THREE.Vector2();
    const dragPlane = new THREE.Plane();
    const hitPt = new THREE.Vector3();
    const camDir = new THREE.Vector3();
    const camRight = new THREE.Vector3();
    const upVec = new THREE.Vector3(0, 1, 0);

    const toNDC = (ev) => {
      const rect = domEl.getBoundingClientRect();
      ndc.x = ((ev.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
      ndc.y = -((ev.clientY - rect.top) / Math.max(1, rect.height)) * 2 + 1;
      ray.setFromCamera(ndc, this.camera);
    };

    const pickHandle = () => {
      if (!this._dragHandles.length) return null;
      const meshes = this._dragHandles.map((h) => h.mesh).filter((mesh) => {
        if (!mesh) return false;
        for (let object = mesh; object; object = object.parent) {
          if (!object.visible) return false;
        }
        return true;
      });
      if (!meshes.length) return null;
      const hits = ray.intersectObjects(meshes, true);
      if (!hits.length) return null;
      let obj = hits[0].object;
      while (obj) {
        const found = this._dragHandles.find((h) => h.mesh === obj);
        if (found) return { entry: found, point: hits[0].point.clone() };
        obj = obj.parent;
      }
      return null;
    };

    domEl.addEventListener('pointerdown', (ev) => {
      if (ev.button !== 0 || !this._dragHandles.length) return;
      toNDC(ev);
      const picked = pickHandle();
      if (!picked) return;
      ev.stopImmediatePropagation();
      ev.preventDefault();
      if (this.controls) this.controls.enabled = false;
      const { entry, point } = picked;
      if (entry.axis === 'xz') {
        dragPlane.setFromNormalAndCoplanarPoint(new THREE.Vector3(0, 1, 0), point);
      } else if (entry.axis === 'bench-x') {
        dragPlane.setFromNormalAndCoplanarPoint(new THREE.Vector3(0, 0, 1), point);
      } else {
        this.camera.getWorldDirection(camDir);
        dragPlane.setFromNormalAndCoplanarPoint(camDir.clone().negate(), point);
      }
      const startVal = typeof entry.getValue === 'function'
        ? entry.getValue()
        : (typeof this.getControlValue === 'function' && entry.controlId
          ? this.getControlValue(entry.controlId)
          : (entry.min ?? 0));
      this._activeDrag = { entry, startPt: point, startVal };
      domEl.style.cursor = 'grabbing';
      try { domEl.setPointerCapture(ev.pointerId); } catch (_) {}
    }, true);

    domEl.addEventListener('pointermove', (ev) => {
      if (this._activeDrag) {
        toNDC(ev);
        if (ray.ray.intersectPlane(dragPlane, hitPt)) {
          const { entry: e, startPt, startVal } = this._activeDrag;
          const delta = hitPt.clone().sub(startPt);
          this.camera.getWorldDirection(camDir);
          camRight.crossVectors(camDir, upVec).normalize();
          let proj = delta.dot(camRight);
          if (e.axis === 'y') proj = delta.y;
          if (e.axis === 'bench-x') proj = delta.x;

          let nextVal;
          if (typeof e.onDrag === 'function') {
            nextVal = e.onDrag(hitPt, this, proj, startVal, delta);
          } else if (typeof e.min === 'number' && typeof e.max === 'number') {
            const span = e.max - e.min;
            const raw = startVal + (proj / 1.8) * span;
            const stp = e.step || (span / 50);
            const snapped = Math.round((raw - e.min) / stp) * stp + e.min;
            nextVal = Math.max(e.min, Math.min(e.max, Number(snapped.toFixed(6))));
          }
          if (nextVal !== undefined && typeof this.onHandleDrag === 'function') {
            this.onHandleDrag(e.controlId, nextVal, e.label);
            if (typeof this.onHandleHover === 'function') {
              this.onHandleHover(`${e.label}: ${nextVal}${e.unit ? ' ' + e.unit : ''}`, ev.clientX, ev.clientY);
            }
          }
          if (typeof this.onControlsChange === 'function') this.onControlsChange();
        }
        return;
      }
      if (!this._dragHandles.length) return;
      toNDC(ev);
      const picked = pickHandle();
      const prev = this._hoverDrag;
      const next = picked ? picked.entry : null;
      if (prev !== next) {
        if (prev?.mesh) prev.mesh.scale.setScalar(prev.baseScale);
        if (next?.mesh) next.mesh.scale.setScalar(next.baseScale * 1.18);
        this._hoverDrag = next;
        domEl.style.cursor = next ? 'grab' : '';
      }
      if (typeof this.onHandleHover === 'function') {
        if (next) {
          const curVal = typeof next.getValue === 'function'
            ? next.getValue()
            : (typeof this.getControlValue === 'function' && next.controlId ? this.getControlValue(next.controlId) : null);
          const valStr = curVal !== null && Number.isFinite(curVal) ? `: ${curVal}${next.unit ? ' ' + next.unit : ''}` : '';
          this.onHandleHover(`${next.label}${valStr} • Sürükle`, ev.clientX, ev.clientY);
        } else if (prev) {
          this.onHandleHover(null, ev.clientX, ev.clientY);
        }
      }
      if (prev !== next && typeof this.onControlsChange === 'function') this.onControlsChange();
    });

    const endDrag = (ev) => {
      if (!this._activeDrag) return;
      this._activeDrag = null;
      if (this.controls) this.controls.enabled = true;
      domEl.style.cursor = this._hoverDrag ? 'grab' : '';
      if (ev && typeof this.onHandleHover === 'function' && !this._hoverDrag) {
        this.onHandleHover(null, ev.clientX, ev.clientY);
      }
      if (typeof this.onControlsChange === 'function') this.onControlsChange();
    };
    domEl.addEventListener('pointerup', endDrag);
    domEl.addEventListener('pointercancel', endDrag);
    domEl.addEventListener('lostpointercapture', endDrag);
  }

  track(obj) {
    this._disposables.push(obj);
    return obj;
  }

  /** Sleek technical CAD force vector (radius > 0.025) or luminous optical ray needle (radius <= 0.025) */
  makeArrow3D(colorHex = 0xef4444, radius = 0.032) {
    const THREE = this.THREE;
    const grp = new THREE.Group();
    const isRay = radius <= 0.025;
    const effR = isRay
      ? Math.max(0.0055, Math.min(0.010, radius * 0.36))
      : Math.max(0.0095, Math.min(0.0155, radius * 0.36));

    const mat = this.track(new THREE.MeshStandardMaterial({
      color: colorHex,
      roughness: isRay ? 0.14 : 0.24,
      metalness: isRay ? 0.05 : 0.28,
      emissive: colorHex,
      emissiveIntensity: isRay ? 1.05 : 0.36
    }));
    const shaftGeo = this.track(new THREE.CylinderGeometry(1, 1, 1, 16));
    shaftGeo.translate(0, 0.5, 0);
    const shaft = new THREE.Mesh(shaftGeo, mat);

    const headGeo = this.track(new THREE.ConeGeometry(1, 1, 20));
    headGeo.translate(0, 0.5, 0);
    const head = new THREE.Mesh(headGeo, mat);

    grp.add(shaft, head);
    this.simRoot.add(grp);

    const up = new THREE.Vector3(0, 1, 0);
    const dir = new THREE.Vector3();
    const q = new THREE.Quaternion();

    return {
      group: grp,
      set(origin, delta) {
        const dx = delta[0], dy = delta[1], dz = delta[2];
        const len = Math.hypot(dx, dy, dz);
        if (!Number.isFinite(len) || len < 0.01) {
          grp.visible = false;
          return;
        }
        grp.visible = true;
        grp.position.set(origin[0], origin[1], origin[2]);
        dir.set(dx / len, dy / len, dz / len);
        q.setFromUnitVectors(up, dir);
        grp.quaternion.copy(q);

        const headH = isRay ? Math.min(len * 0.14, 0.068) : Math.min(len * 0.22, effR * 6.2);
        const headR = effR * 2.15;
        const shaftL = len - headH;
        shaft.scale.set(effR, shaftL, effR);
        head.position.set(0, shaftL, 0);
        head.scale.set(headR, headH, headR);
      }
    };
  }

  addSceneLabel(text, position, color) {
    const THREE = this.THREE;
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 128;
    const ctx = canvas.getContext('2d');
    ctx.font = '700 59px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 9;
    ctx.strokeStyle = '#111827';
    ctx.strokeText(text, 64, 66);
    ctx.fillStyle = color;
    ctx.fillText(text, 64, 66);
    const texture = this._applyColorSpace(this.track(new THREE.CanvasTexture(canvas)));
    const material = this.track(new THREE.SpriteMaterial({ map: texture, toneMapped: false }));
    const label = new THREE.Sprite(material);
    label.position.fromArray(position);
    label.scale.set(0.68, 0.68, 1);
    this.simRoot.add(label);
    return label;
  }

  resetCamera() {
    if (this._cameraHome) this.setCamera(...this._cameraHome);
  }

  zoomBy(factor) {
    if (!this.camera || !this.THREE) return;
    const target = this.controls?.target || new this.THREE.Vector3(0, 0.6, 0);
    const offset = new this.THREE.Vector3().subVectors(this.camera.position, target);
    const minD = this.controls?.minDistance ?? 2.2;
    const maxD = this.controls?.maxDistance ?? 22;
    const nextLen = Math.max(minD, Math.min(maxD, offset.length() / factor));
    if (offset.lengthSq() > 1e-6) {
      offset.setLength(nextLen);
      this.camera.position.copy(target).add(offset);
      if (this.controls) this.controls.update();
      else this.camera.lookAt(target);
    }
  }

  setCamera(pos, target = [0, 0.6, 0], portraitZoom = 1) {
    if (!this.camera) return;
    this._cameraHome = [[...pos], [...target], portraitZoom];
    this.camera.position.set(pos[0], pos[1], pos[2]);
    if (this.controls) {
      this.controls.target.set(target[0], target[1], target[2]);
      this.controls.update();
    } else {
      this.camera.lookAt(target[0], target[1], target[2]);
    }
  }

  render() {
    if (this.controls) {
      if (this.reducedMotion) this.controls.enableDamping = false;
      this.controls.update();
    }
    if (this.renderer && this.scene && this.camera) {
      this.renderer.render(this.scene, this.camera);
    }
  }
}
