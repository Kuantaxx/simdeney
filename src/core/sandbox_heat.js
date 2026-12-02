import { drawApparatusBench } from './sandbox_apparatus.js';

// Constant-property classroom values. Temperatures are in °C, masses in kg, and conductances in W/K.
// Matches CONST.c_water in src/core/math.js (4184 J/(kg·K)).
const WATER_C = 4184;
const ICE_FUSION = 334000;
const WATER_VAPORIZATION = 2256000;
const BOILING_POINT = 100;
const MIN_WATER_FRACTION = 0.1;

const MATERIALS = {
  aluminum: { name: 'Alüminyum', c: 900, color: '#acbdc7' },
  iron: { name: 'Demir', c: 450, color: '#78848c' },
  copper: { name: 'Bakır', c: 387, color: '#cf8960' },
};

const SETUPS = {
  heating: {
    title: 'Isıtma ve kaynama',
    detail: '1 atm, kayıpsız ısıtma. Su %10 kalınca ısıtıcı kapanır.',
    massA: 0.25, massB: 0.12, tempA: 85, tempB: 20, power: 1800, conductance: 16,
  },
  exchange: {
    title: 'Metal–su kalorimetresi',
    detail: 'Su ve metal ısı alışverişi yapar. Kap yalıtılmıştır.',
    massA: 0.25, massB: 0.45, tempA: 20, tempB: 85, power: 1800, conductance: 45,
  },
  ice: {
    title: 'Buzun erimesi',
    detail: 'Buz 0 °C’de başlar. Eriyen buz suya karışır, kap yalıtılmıştır.',
    massA: 0.35, massB: 0.15, tempA: 40, tempB: 0, power: 1800, conductance: 70,
  },
  cooling: {
    title: 'Newton’un soğuma yasası',
    detail: 'Ortam sıcaklığı sabittir. Buharlaşma ve ışınım ihmal edilir.',
    massA: 0.25, massB: 0.12, tempA: 78, tempB: 22, power: 1800, conductance: 18,
  },
};

export const HEAT_EXPERIMENTS = Object.entries(SETUPS).map(([key, value]) => [key, value.title]);
export const HEAT_STATE_KEYS = ['mode', 'massA', 'massB', 'tempA', 'tempB', 'power', 'conductance', 'material'];

export function configureHeat(state, preset) {
  const mode = Object.hasOwn(SETUPS, preset) ? preset : 'heating';
  const { massA, massB, tempA, tempB, power, conductance } = SETUPS[mode];
  Object.assign(state, { mode, massA, massB, tempA, tempB, power, conductance, material: 'aluminum', t: 0 });
  return state;
}

export function createHeatState() {
  return configureHeat({}, 'heating');
}

export function heatModelNote(state) {
  return SETUPS[state.mode].detail;
}

export function heatOptions(state) {
  if (state.mode !== 'exchange') return null;
  return {
    key: 'material',
    label: 'Metal',
    values: Object.entries(MATERIALS).map(([key, material]) => [key, material.name]),
  };
}

export function heatControls(state) {
  const ranges = [
    ['massA', 'Su kütlesi', 0.10, 1, 0.01, 'kg'],
    ['tempA', 'Suyun ilk sıcaklığı', state.mode === 'cooling' ? 45 : 5, 95, 1, '°C'],
  ];
  const extras = {
    heating: [['power', 'Isıtıcı gücü', 200, 2400, 100, 'W']],
    exchange: [
      ['massB', 'Metal kütlesi', 0.05, 1, 0.01, 'kg'],
      ['tempB', 'Metalin ilk sıcaklığı', 5, 95, 1, '°C'],
      ['conductance', 'Isı aktarımı (G)', 5, 90, 1, 'W/K'],
    ],
    ice: [
      ['massB', 'İlk buz kütlesi', 0.02, 0.50, 0.01, 'kg'],
      ['conductance', 'Isı aktarımı (G)', 5, 90, 1, 'W/K'],
    ],
    cooling: [
      ['tempB', 'Ortam sıcaklığı', 5, 45, 1, '°C'],
      ['conductance', 'Isı aktarımı (G)', 1, 35, 1, 'W/K'],
    ],
  };
  return [...ranges, ...extras[state.mode]].map(([key, label, min, max, step, unit]) => ({
    key, label, min, max, step, unit,
  }));
}

function meltedMass(state, energy, t) {
  const limit = energy / ICE_FUSION;
  // d(melt)/dt = G*T/L. Energy conservation includes the changing heat capacity of the bath.
  const timeAt = mass => (-(state.massA + limit) * Math.log1p(-mass / limit) - mass)
    * WATER_C / state.conductance;
  if (state.massB < limit && timeAt(state.massB) <= t) return state.massB;
  let lo = 0;
  let hi = Math.min(state.massB, limit);
  for (let i = 0; i < 34; i++) {
    const mid = (lo + hi) / 2;
    if (timeAt(mid) < t) lo = mid;
    else hi = mid;
  }
  return lo;
}

export function readHeat(state, t = state.t) {
  const waterCapacity = state.massA * WATER_C;
  if (state.mode === 'heating') {
    const toBoil = waterCapacity * (BOILING_POINT - state.tempA);
    const stopAt = toBoil + state.massA * (1 - MIN_WATER_FRACTION) * WATER_VAPORIZATION;
    const energy = Math.min(t * state.power, stopAt);
    const vapor = Math.max(0, energy - toBoil) / WATER_VAPORIZATION;
    return {
      waterTemp: Math.min(BOILING_POINT, state.tempA + energy / waterCapacity),
      equilibrium: BOILING_POINT,
      energy,
      vapor,
      waterMass: state.massA - vapor,
      transfer: energy < stopAt ? state.power : 0,
      boiling: energy >= toBoil && energy < stopAt,
    };
  }
  if (state.mode === 'exchange') {
    const metalCapacity = state.massB * MATERIALS[state.material].c;
    const equilibrium = (waterCapacity * state.tempA + metalCapacity * state.tempB) / (waterCapacity + metalCapacity);
    const decay = Math.exp(-state.conductance * (1 / waterCapacity + 1 / metalCapacity) * t);
    const waterTemp = equilibrium + (state.tempA - equilibrium) * decay;
    const metalTemp = equilibrium + (state.tempB - equilibrium) * decay;
    return {
      waterTemp, metalTemp, equilibrium,
      energy: waterCapacity * (waterTemp - state.tempA),
      waterMass: state.massA,
      transfer: state.conductance * (metalTemp - waterTemp),
    };
  }
  if (state.mode === 'ice') {
    const initialEnergy = waterCapacity * state.tempA;
    const melt = meltedMass(state, initialEnergy, t);
    const waterMass = state.massA + melt;
    const waterTemp = Math.max(0, (initialEnergy - melt * ICE_FUSION) / (waterMass * WATER_C));
    const equilibrium = Math.max(0, (initialEnergy - state.massB * ICE_FUSION) / ((state.massA + state.massB) * WATER_C));
    return {
      waterTemp, waterMass, equilibrium,
      ice: state.massB - melt,
      energy: melt * ICE_FUSION,
      transfer: melt < state.massB ? state.conductance * waterTemp : 0,
    };
  }
  const waterTemp = state.tempB + (state.tempA - state.tempB) * Math.exp(-state.conductance * t / waterCapacity);
  return {
    waterTemp, waterMass: state.massA,
    equilibrium: state.tempB,
    energy: waterCapacity * (state.tempA - waterTemp),
    transfer: state.conductance * (waterTemp - state.tempB),
  };
}

export function heatReadouts(state) {
  const data = readHeat(state);
  const readings = [
    { label: 'Su sıcaklığı', value: data.waterTemp, unit: '°C', digits: 1 },
  ];
  if (state.mode === 'heating') {
    readings.push(
      { label: 'Verilen enerji', value: data.energy / 1000, unit: 'kJ', digits: 2 },
      { label: 'Kalan su', value: data.waterMass * 1000, unit: 'g', digits: 1 },
      { label: 'Oluşan buhar', value: data.vapor * 1000, unit: 'g', digits: 1 },
    );
  } else {
    if (state.mode === 'exchange') readings.push({ label: 'Metal sıcaklığı', value: data.metalTemp, unit: '°C', digits: 1 });
    if (state.mode === 'ice') readings.push({ label: 'Kalan buz', value: data.ice * 1000, unit: 'g', digits: 1 });
    readings.push(
      { label: 'Denge sıcaklığı', value: data.equilibrium, unit: '°C', digits: 1 },
      { label: state.mode === 'exchange' ? 'Suya geçen net ısı' : state.mode === 'cooling' ? 'Ortama geçen net ısı' : 'Erimeye harcanan ısı',
        value: data.energy / 1000, unit: 'kJ', digits: 2 },
    );
  }
  return readings;
}

const liquidBlue = '#5bc7ec';
const hotOrange = '#ffc27b';

function paint(ctx, x, y, w, h, radius, fill, stroke, thickness = 1) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, radius);
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = thickness;
    ctx.stroke();
  }
}

function vertical(ctx, y, h, stops) {
  const gradient = ctx.createLinearGradient(0, y, 0, y + h);
  for (const [at, color] of stops) gradient.addColorStop(at, color);
  return gradient;
}

function cable(ctx, color, width, points) {
  ctx.beginPath();
  ctx.moveTo(...points[0]);
  for (const spot of points.slice(1)) ctx.lineTo(...spot);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.stroke();
}

function label(ctx, value, x, y, size, color, weight = 600) {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px system-ui, sans-serif`;
  ctx.fillText(value, x, y);
}

function device(ctx, x, y, width, title, value, color, subtitle) {
  ctx.save();
  ctx.shadowColor = '#0009';
  ctx.shadowBlur = 18;
  ctx.shadowOffsetY = 8;
  paint(ctx, x, y, width, 141, 12, '#10202a');
  ctx.restore();
  paint(ctx, x, y, width, 136, 12, vertical(ctx, y, 136, [[0, '#758a91'], [.05, '#405663'], [1, '#223744']]), '#728990');
  paint(ctx, x + 11, y + 36, width - 22, 62, 6, '#081921', '#78909b');
  label(ctx, title, x + 16, y + 26, 20, '#edf6f9');
  label(ctx, value, x + 19, y + 77, 32, color, 700);
  label(ctx, subtitle, x + 16, y + 120, 16, '#d7e7eb');
}

function probe(ctx, x, y1, y2, color) {
  cable(ctx, '#273841', 13, [[x, y1], [x, y2]]);
  cable(ctx, '#cee2e8', 4, [[x - 1, y1 + 3], [x - 1, y2]]);
  paint(ctx, x - 9, y1 - 9, 18, 22, 5, color, '#113240', 1.5);
  paint(ctx, x - 5, y2 - 5, 10, 11, 4, color, '#113240');
}

function drawVessel(ctx, state, data, x, y, width, height) {
  const base = y + height;
  const jacket = state.mode === 'ice' || state.mode === 'exchange';
  const load = state.mode === 'ice' ? data.waterMass + data.ice : data.waterMass;
  const initialLoad = state.massA + (state.mode === 'ice' ? state.massB : 0);
  const initialFill = 0.48 + 0.24 * Math.min(1, initialLoad);
  const liquidTop = base - height * initialFill * load / initialLoad;
  const endOfHeating = state.mode === 'heating' && data.transfer === 0;
  if (jacket) paint(ctx, x - 23, y + 29, width + 46, height - 16, 18,
    vertical(ctx, y, height, [[0, '#203f52'], [1, '#0c2738']]), '#88a7ad', 2);
  else paint(ctx, x - 17, base - 2, width + 34, 21, 7, state.mode === 'heating' ? '#24343d' : '#53727f', '#79929b', 1.5);
  paint(ctx, x, y, width, height, [5, 5, 21, 21], '#15394da6', '#bfdce1', 2);
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x + 2, y + 1, width - 4, height - 3, [4, 4, 20, 20]);
  ctx.clip();
  ctx.fillStyle = vertical(ctx, liquidTop, base - liquidTop, [[0, '#3aa4c7a9'], [1, '#0e779bdf']]);
  ctx.fillRect(x, liquidTop, width, base - liquidTop);
  cable(ctx, '#a5e3ec', 2, [[x + 1, liquidTop], [x + width - 1, liquidTop]]);
  if (state.mode === 'exchange') {
    const color = MATERIALS[state.material].color;
    const side = Math.min(90, 36 + 41 * Math.cbrt(state.massB));
    paint(ctx, x + 53, liquidTop + 13, side, 45, 7,
      vertical(ctx, liquidTop + 13, 45, [[0, color], [1, '#4c6069']]), '#eff5f8', 1.5);
    probe(ctx, x + 70, y - 15, liquidTop + 34, hotOrange);
  }
  if (state.mode === 'ice' && data.ice > 0) {
    const side = 47 * Math.cbrt(data.ice / .15);
    for (let i = 0; i < 3; i++) {
      ctx.save();
      ctx.translate(x + 62 + i * 54, liquidTop - side * .17 + (i % 2) * 8);
      ctx.rotate((1 - i) * .23);
      paint(ctx, -side / 2, -side / 2, side, side, 7,
        vertical(ctx, -side / 2, side, [[0, '#e4f9fa'], [1, '#739fba']]), '#effaff', 1.8);
      paint(ctx, -side * .37, -side * .39, side * .68, side * .2, 4, '#f0ffff8a');
      ctx.restore();
    }
  }
  if (state.mode === 'heating') {
    const coilX = x + 45;
    cable(ctx, '#21333c', 12, [[coilX, y + 1], [coilX, base - 8], [coilX + 100, base - 8]]);
    cable(ctx, endOfHeating ? '#a8bdc5' : '#f7b472', 4,
      [[coilX - 1, y + 1], [coilX - 1, base - 9], [coilX + 100, base - 9]]);
    if (data.boiling) {
      for (let i = 0; i < 13; i++) {
        const phase = (state.t * (0.9 + .09 * (i % 3)) + i / 13) % 1;
        const r = 2 + i % 4;
        ctx.beginPath();
        ctx.arc(coilX + 8 + (i * 31) % 122, base - 8 - phase * (base - liquidTop - 8), r, 0, Math.PI * 2);
        ctx.strokeStyle = '#bde9f3';
        ctx.lineWidth = 1;
        ctx.stroke();
      }
    }
  }
  probe(ctx, x + width - 52, y - 20, (liquidTop + base) / 2, liquidBlue);
  ctx.restore();
  paint(ctx, x - 8, y - 4, width + 16, 13, 6, '#90aeb899', '#d9f3f6', 2);
  paint(ctx, x + width - 61, y - 18, 18, 24, 5, liquidBlue, '#173e4b', 2);
  if (state.mode === 'exchange') paint(ctx, x + 61, y - 15, 18, 23, 5, hotOrange, '#583720', 2);
  if (state.mode === 'heating') paint(ctx, x + 37, y - 9, 16, 16, 4, '#d68e57', '#583720', 2);
  cable(ctx, '#d6eff37d', 3, [[x + 13, y + 24], [x + 13, base - 23]]);
  for (let i = 0; i < 9; i++) {
    const h = y + 29 + i * (height - 62) / 8;
    cable(ctx, '#cef0f5a0', 1.5, [[x + width - 15, h], [x + width - (i % 2 ? 29 : 41), h]]);
  }
}

function routeSignal(ctx, color, points) {
  cable(ctx, '#162a36', 9, points);
  cable(ctx, color, 3, points);
}

function drawModelNote(ctx, state, w, h, color) {
  const lines = [];
  let line = '';
  const limit = w - 90;
  ctx.font = '600 20px system-ui, sans-serif';
  for (const word of heatModelNote(state).split(' ')) {
    const together = line ? line + ' ' + word : word;
    if (ctx.measureText(together).width > limit) {
      lines.push(line);
      line = word;
    } else line = together;
  }
  lines.push(line);
  lines.forEach((value, i) => label(ctx, value, 45, h - 51 - (lines.length - 1 - i) * 26, 20, color));
}

export function renderHeatCanvas(ctx, w, h, state, pal, dt = 0) {
  const data = readHeat(state);
  drawApparatusBench(ctx, w, h, pal, 'heat');
  const portrait = w < h;
  const y = portrait ? 109 : 137;
  const x = portrait ? 128 : 117;
  const width = portrait ? 264 : 291;
  const height = portrait ? 248 : 245;
  const instrumentW = portrait ? 207 : 280;
  const water = portrait ? [45, 413] : [500, 130];
  const auxiliary = portrait ? [268, 413] : [500, 280];
  const waterX = x + width - 53;
  const detachedProbe = portrait
    ? [[waterX, y - 12], [waterX, y - 29], [97, y - 29], [67, y + 8], [67, water[1] + 16]]
    : [[waterX, y - 12], [waterX, y - 34], [452, y - 34], [513, water[1] + 55]];
  ctx.save();
  paint(ctx, portrait ? 107 : 87, y + height + 16, portrait ? 306 : 724, 19, 9, '#0006');
  routeSignal(ctx, '#6dabbc', detachedProbe);
  if (state.mode === 'heating' || state.mode === 'exchange') {
    const auxX = x + (state.mode === 'heating' ? 45 : 70);
    const route = portrait
      ? [[auxX, y - 3], [auxX, y - 51], [419, y - 51], [454, y - 8], [454, auxiliary[1] + 16]]
      : [[auxX, y - 3], [auxX, y - 55], [430, y - 55], [510, auxiliary[1] + 73]];
    routeSignal(ctx, '#cd8b5c', route);
  }
  drawVessel(ctx, state, data, x, y, width, height);
  device(ctx, ...water, instrumentW, 'Su sıcaklığı', `${data.waterTemp.toFixed(1)} °C`, liquidBlue,
    `${(data.waterMass * 1000).toFixed(0)} g sıvı su`);
  const secondary = {
    heating: ['Isıtıcı', `${data.transfer.toFixed(0)} W`, data.transfer === 0 ? 'Isıtıcı kapandı' : dt === 0 ? 'Güç ayarı' : data.boiling ? 'Kaynama' : 'Su ısınıyor'],
    exchange: [MATERIALS[state.material].name, `${(data.metalTemp ?? 0).toFixed(1)} °C`, 'Metal sıcaklığı'],
    ice: ['Kalan buz', `${((data.ice ?? 0) * 1000).toFixed(1)} g`, 'Katı faz · 0 °C'],
    cooling: ['Ortam', `${state.tempB.toFixed(1)} °C`, 'Sabit ortam sıcaklığı'],
  }[state.mode];
  device(ctx, ...auxiliary, instrumentW, secondary[0], secondary[1], state.mode === 'ice' ? liquidBlue : hotOrange, secondary[2]);
  drawModelNote(ctx, state, w, h, pal.text);
  ctx.restore();
}
