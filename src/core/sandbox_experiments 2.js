import { CONST, clamp, fmt, wavelengthToColor } from './math.js';
import { drawApparatusBench } from './sandbox_apparatus.js';

export const experimentLibrary = {
  circuit: [
    ['series', 'Seri devre'],
    ['parallel', 'Paralel kollar'],
    ['divider', 'Gerilim bölücü'],
    ['switch', 'Anahtarlı lamba'],
    ['current', 'Sabit akım kaynağı'],
    ['ohm', 'Ohm yasası'],
    ['bridge', 'Wheatstone köprüsü'],
    ['empty', 'Boş devre tahtası']
  ],
  optics: [
    ['bench', 'Optik tezgâhı'],
    ['focus', 'Odak ve görüntü ekranı'],
    ['mirror', 'Yansıma yasası'],
    ['prism', 'Renklerine ayrılan ışık'],
    ['slab', 'Paralel cam levha'],
    ['diverging', 'Iraksak mercek'],
    ['concaveMirror', 'Çukur aynada odak']
  ],
  mechanics: [
    ['ramp', 'Eğik düzlem'],
    ['spring', 'Yay salınımı'],
    ['collision', 'İki cismin çarpışması'],
    ['projectile', 'Yatay atış'],
    ['freefall', 'Serbest düşme']
  ],
  waves: [
    ['double', 'Çift yarık'],
    ['interference', 'Çift kaynak'],
    ['single', 'Tek yarık'],
    ['pulse', 'Tek kaynak'],
    ['antiphase', 'Zıt fazlı iki kaynak']
  ],
  fields: [
    ['dipole', 'Elektrik dipolü'],
    ['like', 'Eş işaretli yükler'],
    ['wire', 'Akım telinin alanı'],
    ['magnets', 'İki mıknatıs']
  ],
  fluids: [
    ['buoyancy', 'Yüzen ve batan cisimler'],
    ['pressure', 'Derinlik ve sıvı basıncı'],
    ['oil', 'Yağda yüzme'],
    ['mercury', 'Yoğun sıvılar']
  ],
  gas: [
    ['boyle', 'Boyle yasası'],
    ['pressure', 'Sabit hacimde ısıtma'],
    ['amount', 'Mol sayısı ve basınç']
  ],
  quantum: [
    ['sodium', 'Fotoelektrik eşik'],
    ['stopping', 'Durdurma gerilimi'],
    ['metals', 'İki metal karşılaştırması'],
    ['flux', 'Foton akısı ve fotoakım'],
    ['wien', 'Siyah cisim tayfı']
  ]
};

export const GAS_R = 8.314462618;
export const WIEN_NM_K = 2.897771955e6;
const STEFAN_BOLTZMANN = 5.670374419e-8;
const WIEN_EXPONENT = 4.965114232;

export function blackbodyReading(temperature) {
  return { peakNm: WIEN_NM_K / temperature, exitanceKw: STEFAN_BOLTZMANN * temperature ** 4 / 1000 };
}

export function relativeBlackbodySpectrum(wavelength, peakNm) {
  const ratio = peakNm / wavelength;
  return ratio ** 5 * Math.expm1(WIEN_EXPONENT) / Math.expm1(WIEN_EXPONENT * ratio);
}
export const CATHODES = { sodium: ['Sodyum', 2.28], cesium: ['Sezyum', 2.14], zinc: ['Çinko', 4.30], platinum: ['Platin', 5.65] };

export function createGasState() {
  return { t: 0, running: false, volume: 12, temperature: 300, amount: 0.45, mode: 'volume', sensor: true, thermometer: true, molecules: true };
}

export function gasPressure(volume, temperature, amount) {
  return amount * GAS_R * temperature / volume; // L · kPa = J
}

export function createQuantumState() {
  return { nextId: 1, selectedId: null, t: 0, running: true, elements: [] };
}

export function makeQuantumElement(type, id, x, y, values = {}) {
  return { id, type, x, y, wavelength: 365, intensity: 80, metal: 'sodium', voltage: 0, temperature: 4200, ...values };
}

export function photoelectricSignal(tube, sources) {
  const work = CATHODES[tube.metal][1];
  let current = 0;
  let maxEnergy = 0;
  for (const source of sources) {
    const energy = Math.max(0, CONST.hc_eVnm / source.wavelength - work);
    if (energy === 0 || source.intensity === 0) continue;
    maxEnergy = Math.max(maxEnergy, energy);
    // Full flux corresponds to a 12 mA saturation current in this ideal detector.
    // The retarding branch assumes a uniform distribution of axial kinetic energy.
    current += 12 * source.intensity / 100 * clamp(1 + tube.voltage / energy, 0, 1);
  }
  return { current, maxEnergy, stoppingVoltage: maxEnergy > 0 ? -maxEnergy : null, work };
}

export function linkedTubes(state) {
  const tubes = state.elements.filter(e => e.type === 'tube');
  const links = state.elements.filter(e => e.type === 'source').map(source => ({
    source,
    tube: tubes.filter(e => e.x - 62 > source.x + 39 && Math.abs(e.y - source.y) <= 25)
      .sort((a,b) => a.x - b.x)[0]
  }));
  return { tubes, links };
}

export function configureQuantum(state, preset) {
  const make = (type, x, y, values) => makeQuantumElement(type, state.nextId++, x, y, values);
  if (preset === 'wien') state.elements = [make('furnace', 450, 270, { temperature: 5800 })];
  else if (preset === 'metals') state.elements = [
    make('source', 185, 180, { wavelength: 300 }), make('tube', 665, 180),
    make('source', 185, 360, { wavelength: 300 }), make('tube', 665, 360, { metal: 'zinc' })
  ];
  else state.elements = [
    make('source', 175, 258, { wavelength: ['stopping', 'flux'].includes(preset) ? 315 : 550, intensity: preset === 'flux' ? 50 : 80 }),
    make('tube', 655, 258, { voltage: preset === 'stopping' ? -1.2 : 0 })
  ];
  state.selectedId = state.elements[0].id;
}

function panel(ctx, x, y, w, h, fill, line = '#3c586c', radius = 12) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, radius);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = line;
  ctx.lineWidth = 1.5;
  ctx.stroke();
}

function instrumentText(ctx, text, x, y, color, size = 15, align = 'left') {
  ctx.fillStyle = color;
  ctx.font = `600 ${size}px system-ui, sans-serif`;
  ctx.textAlign = align;
  ctx.fillText(text, x, y);
}

const GAS_CHAMBER_LEFT = 215;
const GAS_PIXELS_PER_LITER = 15;

export function gasGeometry(volume) {
  return { left: GAS_CHAMBER_LEFT, right: 695, top: 122, bottom: 402, pistonX: GAS_CHAMBER_LEFT + volume * GAS_PIXELS_PER_LITER };
}

export function volumeAtPiston(x) {
  return clamp(Math.round((x - GAS_CHAMBER_LEFT) / GAS_PIXELS_PER_LITER * 10) / 10, 3, 30);
}

export function renderGas(ctx, w, h, state, pal) {
  drawApparatusBench(ctx, w, h, pal, 'gas');
  const g = gasGeometry(state.volume);
  const { left, right, top, bottom, pistonX } = g;
  const pressure = gasPressure(state.volume, state.temperature, state.amount);
  const metal = ctx.createLinearGradient(0, top, 0, bottom);
  metal.addColorStop(0, '#7592a8');
  metal.addColorStop(0.08, '#223a4b');
  metal.addColorStop(0.9, '#1e3545');
  metal.addColorStop(1, '#849fb0');
  panel(ctx, left - 30, top - 26, right - left + 54, bottom - top + 52, metal, '#91aebe', 24);
  panel(ctx, left, top, right - left, bottom - top, '#081823', '#51788b', 9);
  for(const x of [left-12,right+9]) for(const y of [top-10,bottom+10]) {
    ctx.fillStyle='#9eb5c2';ctx.strokeStyle='#304654';ctx.lineWidth=1.4;
    ctx.beginPath();ctx.arc(x,y,5.2,0,Math.PI*2);ctx.fill();ctx.stroke();
    ctx.beginPath();ctx.moveTo(x-2.8,y+1.8);ctx.lineTo(x+2.8,y-1.8);ctx.stroke();
  }
  const glow = ctx.createLinearGradient(left, top, pistonX, bottom);
  glow.addColorStop(0, '#11435a');
  glow.addColorStop(1, '#0b2637');
  ctx.fillStyle = glow;
  ctx.fillRect(left + 1, top + 2, pistonX - left, bottom - top - 4);
  ctx.fillStyle = '#9eb1bc';
  ctx.fillRect(pistonX + 18, (top + bottom) * 0.5 - 7, right - pistonX - 18, 14);
  panel(ctx, pistonX, top + 5, 20, bottom - top - 10, metal, '#a8cbd8', 5);
  const bar = ctx.createLinearGradient(left, 0, right, 0);
  bar.addColorStop(0, '#14b8a6'); bar.addColorStop(1, '#f59e0b');
  ctx.strokeStyle = '#5d7a88';ctx.lineWidth=1;
  ctx.beginPath();
  for(let v=3;v<=30;v+=1) {
    const x=gasGeometry(v).pistonX;
    ctx.moveTo(x,bottom+43);ctx.lineTo(x,bottom+(v%5===0?31:37));
  }
  ctx.stroke();
  ctx.strokeStyle = bar; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(left, bottom + 44); ctx.lineTo(right, bottom + 44); ctx.stroke();
  instrumentText(ctx, `${fmt(state.volume, 1)} L`, pistonX, bottom + 70, pal.text, 18, 'center');
  instrumentText(ctx, 'Pistonu sürükle', right, bottom + 91, pal.textMuted, 14, 'right');

  if (state.molecules) {
    const travel = state.t * Math.sqrt(state.temperature / 300);
    const ping = (phase, distance, span) => {
      const u = phase + distance / (2 * span);
      return (1 - Math.abs(2 * (u - Math.floor(u)) - 1)) * span;
    };
    const spanX = pistonX - left - 27;
    const spanY = bottom - top - 16;
    ctx.fillStyle = '#7ee6f2';
    for (let i = 0; i < Math.max(2, Math.round(state.amount * 55)); i++) {
      const x = left + 8 + ping(i * 0.618, travel * (44 + (i % 9) * 9.6), spanX);
      const y = top + 8 + ping(i * 0.377, -travel * (37 + (i % 4) * 14), spanY);
      ctx.beginPath(); ctx.arc(x, y, 2.7, 0, Math.PI * 2); ctx.fill();
    }
  }
  if (state.sensor) {
    panel(ctx, 41, 160, 135, 73, '#102633', '#527689');
    instrumentText(ctx, 'Basınç', 56, 184, '#acc7d7', 13);
    instrumentText(ctx, `${fmt(pressure, 2)} kPa`, 56, 214, '#7ee6f2', 19);
  }
  if (state.thermometer) {
    panel(ctx, 41, 249, 135, 73, '#102633', '#527689');
    instrumentText(ctx, 'Sıcaklık', 56, 273, '#acc7d7', 13);
    instrumentText(ctx, `${state.temperature} K`, 56, 303, '#ffd995', 19);
  }
  instrumentText(ctx, 'PV = nRT', left, 70, pal.text, 24);
  instrumentText(ctx, 'İdeal gaz · Tanecik hareketi temsili', right, 69, pal.textMuted, 15, 'right');
}

export function renderQuantum(ctx, w, h, state, pal) {
  drawApparatusBench(ctx, w, h, pal, 'quantum');
  const { links } = linkedTubes(state);
  for (const { source, tube } of links) {
    if (!source.intensity) continue;
    ctx.save();
    ctx.strokeStyle = source.wavelength < 380 ? '#c18cff' : source.wavelength > 750 ? '#b44742' : wavelengthToColor(source.wavelength);
    ctx.globalAlpha = source.intensity / 100;
    ctx.shadowColor = ctx.strokeStyle;
    ctx.shadowBlur = 14;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(source.x + 38, source.y);
    ctx.lineTo(tube ? tube.x - 62 : w, source.y);
    ctx.stroke();
    ctx.restore();
  }
  for (const item of state.elements) {
    const { x, y } = item;
    const line = item.id === state.selectedId ? '#80e3ef' : '#597a8d';
    if (item.type === 'source') {
      panel(ctx, x-45, y+18, 88, 18, '#26343d', line, 4);
      panel(ctx, x-39, y-28, 78, 56, '#213b4b', line);
      ctx.strokeStyle='#557d91';
      for(let i=0;i<5;i++){ctx.beginPath();ctx.moveTo(x-32+i*9,y-20);ctx.lineTo(x-32+i*9,y+16);ctx.stroke();}
      ctx.fillStyle=item.intensity?'#95e5af':'#698185';ctx.beginPath();ctx.arc(x+13,y-16,2.6,0,Math.PI*2);ctx.fill();
      panel(ctx, x+21, y-16, 19, 32, item.intensity ? '#bc9bf9' : '#395263', line, 4);
      instrumentText(ctx, `${item.wavelength} nm`, x, y+52, pal.text, 15, 'center');
    } else if (item.type === 'tube') {
      const sources = links.filter(l => l.tube === item).map(l => l.source);
      const { current, maxEnergy } = photoelectricSignal(item, sources);
      const glass = ctx.createLinearGradient(x, y-40, x, y+40);
      glass.addColorStop(0, '#4d758c'); glass.addColorStop(0.3, '#102d40'); glass.addColorStop(1, '#294a5f');
      const metal=ctx.createLinearGradient(x,y-40,x,y+40);
      metal.addColorStop(0,'#b8cad3');metal.addColorStop(.25,'#3e5968');metal.addColorStop(.7,'#203845');metal.addColorStop(1,'#7399aa');
      panel(ctx,x-70,y+30,140,22,'#253944','#6a818e',6);
      panel(ctx, x-65, y-38, 130, 76, glass, line, 18);
      panel(ctx,x-72,y-28,14,56,metal,line,6);
      panel(ctx,x+58,y-28,14,56,metal,line,6);
      ctx.strokeStyle='#b0d8ee57';ctx.lineWidth=2;
      ctx.beginPath();ctx.moveTo(x-48,y-24);ctx.lineTo(x+49,y-24);ctx.stroke();
      ctx.fillStyle='#afbec6';
      for(const px of [x-59,x+59]) for(const py of [y-35,y+35]) {
        ctx.beginPath();ctx.arc(px,py,2.3,0,Math.PI*2);ctx.fill();
      }
      panel(ctx, x-62, y-25, 8, 50, '#d69352', '#ffd995', 3);
      panel(ctx, x+54, y-25, 8, 50, '#519fbd', '#94d5e6', 3);
      if (maxEnergy > 0) {
        ctx.fillStyle = '#77eaff';
        for(const source of sources) {
          const available=CONST.hc_eVnm/source.wavelength-CATHODES[item.metal][1];
          if(available<=0 || source.intensity===0)continue;
          const count=Math.max(1,Math.round(source.intensity/16));
          for(let i=0;i<count;i++) {
            const u=(state.t*0.8+i/count)%1;
            const e=available*(i+0.5)/count;
            const finalEnergy=e+item.voltage;
            let fraction;
            if(finalEnergy<=0) fraction=4*u*(1-u)*e/-item.voltage;
            else {
              const start=Math.sqrt(e), end=Math.sqrt(finalEnergy);
              fraction=(2*start*u+(end-start)*u*u)/(start+end);
            }
            ctx.beginPath();ctx.arc(x-52+fraction*104,y+((i%5)-2)*6,2.6,0,Math.PI*2);ctx.fill();
          }
        }
      }
      instrumentText(ctx, `${CATHODES[item.metal][0]} · ${fmt(current, 2)} mA`, x, y + 72, pal.text, 16, 'center');
    } else {
      const { peakNm: peak } = blackbodyReading(item.temperature);
      const aura = ctx.createRadialGradient(x-98,y,4,x-98,y,84);
      aura.addColorStop(0, '#fffdf0'); aura.addColorStop(0.37, '#fbbf67'); aura.addColorStop(1, '#361e23');
      panel(ctx,x-162,y-86,324,172,'#102633',line,14);
      ctx.fillStyle=aura; ctx.beginPath(); ctx.arc(x-98,y,39,0,2*Math.PI); ctx.fill();
      ctx.strokeStyle='#6b8ca5'; ctx.beginPath(); ctx.moveTo(x-45,y-53); ctx.lineTo(x-45,y+51); ctx.lineTo(x+143,y+51); ctx.stroke();
      const maxNm = 4000;
      const xFor = n => x-45+(n-200)/(maxNm-200)*188;
      const yFor = n => y+51-82*relativeBlackbodySpectrum(n,peak);
      instrumentText(ctx,'Bağıl tayf',x-40,y-42,'#acc7d7',12);
      instrumentText(ctx,'200',x-45,y+65,'#acc7d7',10);
      instrumentText(ctx,`${maxNm} nm`,x+143,y+65,'#acc7d7',10,'right');
      ctx.strokeStyle='#5eead4'; ctx.lineWidth=2.3; ctx.beginPath();
      for(let i=0;i<=130;i++) {
        const n=200+i/130*(maxNm-200);
        ctx[i?'lineTo':'moveTo'](xFor(n),yFor(n));
      }
      ctx.stroke();
      ctx.fillStyle='#ffca72'; ctx.beginPath(); ctx.arc(xFor(peak),yFor(peak),4,0,Math.PI*2); ctx.fill();
      instrumentText(ctx,`${item.temperature} K · Tepe ${fmt(peak,0)} nm`,x-81,y+85,'#d4e6f1',15);
    }
  }
  if (links.some(link => !link.tube && link.source.intensity > 0)) {
    instrumentText(ctx, 'Kaynağı katotla aynı hizaya getir.', 36, 55, pal.textMuted);
  }
}
