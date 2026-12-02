#!/usr/bin/env python3
"""
A1–A6 Bağımsız Python 3.12 Referans Fizik ve Sayısal Doğrulama Betiği
- NIST CODATA 2022 sabit karşılaştırması
- Analitik kapalı-form ve yüksek mertebeli RK4 (dt = 1e-5 s) referans çözümler
- Bağıl hata eşiği: %1.0 (0.01)
- Salt-okunur mod: Kaynak koda dokunmaz, Node alt süreciyle simülasyon çıktılarını okur.
"""
import json
import math
import subprocess
from decimal import Decimal, getcontext
from pathlib import Path

getcontext().prec = 50

ROOT = Path('/Users/hasanbozkurt/Desktop/sim')
OUT_DIR = ROOT / 'denetim_raporu' / '08_DOGRULAMA_KAYITLARI'
OUT_DIR.mkdir(parents=True, exist_ok=True)
NODE_BIN = '/usr/local/bin/node'

# NIST CODATA 2022 Exact / Recommended Constants
CODATA_2022 = {
    'c': 299792458.0,                  # exact, m/s
    'h': 6.62607015e-34,               # exact, J·s
    'e': 1.602176634e-19,              # exact, C
    'k_B': 1.380649e-23,               # exact, J/K
    'N_A': 6.02214076e23,              # exact, 1/mol
    'R_gas': 8.31446261815324,         # exact k_B * N_A, J/(mol·K)
    'G': 6.67430e-11,                  # m³/(kg·s²)
    'g_std': 9.80665,                  # standard conventional gravity, m/s² (textbooks: 9.81)
    'eps0': 8.8541878188e-12,          # F/m
    'mu0': 1.25663706127e-6,           # N/A² (4π×10⁻⁷ ≈ 1.2566370614e-6)
    'k_e': 8.9875517862e9,             # 1/(4π eps0), N·m²/C²
    'm_e': 9.1093837139e-31,           # kg
    'm_p': 1.67262192595e-27,          # kg
    'm_e_MeV': 0.51099895069,          # MeV/c²
    'm_p_MeV': 938.27208943,           # MeV/c²
    'm_n_MeV': 939.56542194,           # MeV/c²
    'h_eV': 4.135667696923859e-15,     # eV·s
    'hc_eVnm': 1239.8419843320028,     # eV·nm
    'sigma_SB': 5.6703744191844294e-8, # W/(m²·K⁴)
    'b_Wien_nmK': 2.897771955e6,       # nm·K
}

# Query simulation scenarios via Node (read-only)
NODE_PROBE = r"""
import { ALL_SIMS } from './src/sims/index.js';
import { CONST, stringPulse, solveWaterPhase, bankedTurnBalance } from './src/core/math.js';
import { GAS_R, WIEN_NM_K, blackbodyReading, photoelectricSignal } from './src/core/sandbox_experiments.js';
import { stepFluids, createFluidsState } from './src/core/sandbox_lab.js';

function evalSim(code, overrides = {}, duration = 0.5, fps = 60) {
  const sim = ALL_SIMS.find(s => s.code === code);
  if (!sim) return null;
  const defaults = Object.fromEntries((sim.controls || []).map(c => [c.id, c.default]));
  const st = { t: 0, syncUI(){}, ...defaults, ...overrides };
  sim.init?.(st);
  const dt = 1 / fps;
  const steps = Math.round(duration * fps);
  for (let i = 0; i < steps; i++) {
    if (st.finished || st.done || st.landed || st.collided || st.stopped) break;
    st.t = (st.t || 0) + dt;
    sim.update?.(st, dt);
  }
  return { state: st, measure: sim.measure?.(st) };
}

// Test specific physics scenarios
const out = {
  CONST,
  sandboxConst: { GAS_R, WIEN_NM_K },
  vec2d: evalSim('FİZ.9.2.4', { magA: 6, angA: 25, magB: 5, angB: 115 }, 0),
  solidP: evalSim('FİZ.9.3.1', { mass: 8, area: 0.2, inclineDeg: 30 }, 0),
  pascal: evalSim('FİZ.9.3.3', { f1: 400, a1: 0.02, a2: 0.4, h1: 0.25 }, 0),
  baro0: evalSim('FİZ.9.3.4', { altitude: 0, tiltDeg: 0, fluidRho: 13600 }, 0),
  baroTilt: evalSim('FİZ.9.3.4', { altitude: 1500, tiltDeg: 35, fluidRho: 13600 }, 0),
  archimedesFloat: evalSim('FİZ.9.3.5', { volL: 2, rhoObj: 600, rhoFluid: 1000, immersion: 100, suspendMode: 'free' }, 0),
  venturi: evalSim('FİZ.9.3.7', { d2: 0.11, v1: 1.5, p1kPa: 165 }, 0),
  conduction: evalSim('FİZ.9.4.6', { kMat: 0.72, thickCm: 10, area: 2, tHot: 60, tCold: 0 }, 0),
  waterPhase1kg: solveWaterPhase(1.0, 3500),
  freefall: evalSim('FİZ.10.1.4', { H: 45, h1: 30, h2: 10, g: 9.81 }, 1.2, 120),
  projOblique: evalSim('FİZ.10.1.6-eğik', { v0: 20, theta: 37, h0: 5 }, 0.5, 120),
  workEnergy: evalSim('FİZ.10.2.1', { F: 60, theta: 30, m: 12, mu: 0.25 }, 1.0, 120),
  consEnergyFric: evalSim('FİZ.10.2.4', { h0: 3.2, m: 4, mu: 0.2 }, 1.5, 120),
  mixedCircuit: evalSim('FİZ.10.3.4', { conn: 'mixed', V: 24, R1: 4, R2: 6, R3: 12 }, 0),
  pendulumSmall: evalSim('FİZ.10.4.1', { L: 1.5, m: 1.5, k: 15, A: 0.7, theta0: 5 }, 0),
  pendulumLarge: evalSim('FİZ.10.4.1', { L: 1.5, m: 1.5, k: 15, A: 0.7, theta0: 60 }, 0),
  stringPulseTest: (() => {
    const p0 = stringPulse({ F: 36, mu1: 0.25, scenario: 'fixed', simT: 0 });
    const p1 = stringPulse({ F: 36, mu1: 0.25, scenario: 'fixed', simT: 1.0 });
    return { v1: p0.v1, rCoef: p0.rCoef };
  })(),
  atwood: evalSim('FİZ.11.1.1', { m1: 4, m2: 2.5, muS: 0.35, muK: 0.25 }, 0.5),
  incline: evalSim('FİZ.11.1.2', { alpha: 30, m: 4, muS: 0.45, muK: 0.3 }, 0.5),
  termVel: evalSim('FİZ.11.1.5', { m: 75, A: 0.8, Cd: 1.0 }, 2.0, 60),
  banked: evalSim('FİZ.11.1.7', { theta: 25, r: 40, v: 13.5, muS: 0.25 }, 0),
  coulomb: evalSim('FİZ.11.2.1', { q1: 4, q2: -6, d: 2.4 }, 0),
  solenoid: evalSim('FİZ.11.2.6', { I: 4, N: 400, L: 0.25 }, 0),
  motor30: evalSim('FİZ.11.2.9', { I: 4, B: 0.8, N: 60, komutator: 'acik' }, 1.5, 30),
  motor240: evalSim('FİZ.11.2.9', { I: 4, B: 0.8, N: 60, komutator: 'acik' }, 1.5, 240),
  flux30: evalSim('FİZ.11.2.10', { B: 1, A: 0.1, thetaDeg: 30 }, 0),
  transformer: evalSim('FİZ.11.2.13', { Vp: 120, Np: 200, Ns: 400, RL: 60 }, 0),
  illuminance: evalSim('FİZ.11.3.1', { I: 160, d: 1.6, alpha: 30 }, 0),
  snell: evalSim('FİZ.11.3.5', { thetaI: 35, n1: 1.5, n2: 1.0 }, 0),
  thinLens: evalSim('FİZ.11.3.9', { lensType: 'convex', f: 2, dObj: 4.4, hObj: 1.3 }, 0),
  collision1D: evalSim('FİZ.12.1.3', { m1: 2, v1i: 4, m2: 3, v2i: -1, e: 0.6 }, 4.0, 120),
  collision2D: evalSim('FİZ.12.1.4', { mode: 'elastic', m1: 2, m2: 3, v0: 5, impactB: 0.35 }, 4.0, 120),
  young: evalSim('FİZ.12.3.3', { lambda: 530, d: 0.24, L: 1.6 }, 0),
  singleSlit: evalSim('FİZ.12.3.4', { lambda: 530, w: 0.14, L: 1.6 }, 0),
  blackbody: evalSim('FİZ.12.4.1', { T: 3200, modelModu: 'karsilastir' }, 0),
  photoelectric: evalSim('FİZ.12.4.2', { metal: 'Na', lambda: 360, intensity: 60, voltage: 0 }, 0),
  particlesProton: evalSim('FİZ.12.4.6', { particle: 'proton' }, 0),
  particlesNeutron: evalSim('FİZ.12.4.6', { particle: 'neutron' }, 0),
  particlesElectron: evalSim('FİZ.12.4.6', { particle: 'electron' }, 0),
  orbital1s: evalSim('FİZ.12.4.7', { orbital: '1s' }, 0),
  orbital2s: evalSim('FİZ.12.4.7', { orbital: '2s' }, 0),
  orbital2pz: evalSim('FİZ.12.4.7', { orbital: '2pz' }, 0),
  orbital3d: evalSim('FİZ.12.4.7', { orbital: '3dz2' }, 0),
  hubbleNear: evalSim('FİZ.12.4.9', { dMpc: 180, H0: 70, lambda0: 500 }, 0),
  hubbleFar: evalSim('FİZ.12.4.9', { dMpc: 3500, H0: 70, lambda0: 500 }, 0),
  sandboxIceFluid: (() => {
    const fl = createFluidsState();
    fl.thermal = true;
    fl.fluidTemp = 40.0;
    fl.blocks = [{ id: 1, matKey: 'ice', x: 300, y: 350, vy: 0, mass: 1.0, temp: -5, size: 50, fSub: 1, fk: 0, weight: 0 }];
    for (let k = 0; k < 120; k++) stepFluids(fl, 900, 520, 1/60, null);
    return { fluidTempAfter2s: fl.fluidTemp, iceTempAfter2s: fl.blocks[0].temp };
  })()
};
console.log(JSON.stringify(out));
"""

proc = subprocess.run([NODE_BIN, '--input-type=module', '-e', NODE_PROBE], cwd=ROOT, capture_output=True, text=True, check=True)
sim_data = json.loads(proc.stdout)

def get_metric(entry, label_substr):
    for m in entry['measure']['metrics']:
        if label_substr.lower() in m['label'].lower():
            s = str(m['value']).replace(',', '.')
            import re
            mt = re.search(r'[-+]?\d+(?:\.\d+)?(?:e[-+]?\d+)?', s, re.I)
            return float(mt.group(0)) if mt else s
    return None

def rk4_integrate(deriv, y0, t0, t1, dt=1e-5):
    t = t0
    y = list(y0)
    n = len(y)
    steps = int(round((t1 - t0) / dt))
    h = (t1 - t0) / steps
    for _ in range(steps):
        k1 = deriv(t, y)
        k2 = deriv(t + 0.5 * h, [y[i] + 0.5 * h * k1[i] for i in range(n)])
        k3 = deriv(t + 0.5 * h, [y[i] + 0.5 * h * k2[i] for i in range(n)])
        k4 = deriv(t + h, [y[i] + h * k3[i] for i in range(n)])
        y = [y[i] + (h / 6.0) * (k1[i] + 2*k2[i] + 2*k3[i] + k4[i]) for i in range(n)]
        t += h
    return y

checks = []
def record_check(code, name, observed, expected, tol_pct=1.0, note=''):
    if isinstance(observed, (int, float)) and isinstance(expected, (int, float)):
        denom = max(abs(expected), 1e-12)
        rel_err_pct = abs(observed - expected) / denom * 100.0
        passed = rel_err_pct <= tol_pct
    else:
        rel_err_pct = None
        passed = (observed == expected)
    checks.append({
        'code': code,
        'check': name,
        'observed': observed,
        'expected': expected,
        'relErrPct': round(rel_err_pct, 5) if rel_err_pct is not None else None,
        'passed': passed,
        'note': note
    })

# 1. CODATA 2022 Constants check
sc = sim_data['CONST']
for k in ['c', 'h', 'e', 'k_B', 'G', 'eps0', 'mu0', 'k_e', 'm_e', 'm_p', 'h_eV', 'hc_eVnm', 'R_gas']:
    record_check('CORE-CONST', f'CODATA 2022 {k}', sc[k], CODATA_2022[k], tol_pct=0.01)

# 2. Grade 9 Physics Reference Checks
# FİZ.9.2.4 2D Vector sum: A=6 @ 25°, B=5 @ 115° (perpendicular! 115-25=90° => sqrt(36+25)=sqrt(61)=7.81025)
rx = 6 * math.cos(math.radians(25)) + 5 * math.cos(math.radians(115))
ry = 6 * math.sin(math.radians(25)) + 5 * math.sin(math.radians(115))
record_check('FİZ.9.2.4', '2B Vektör Bileşke |R|', get_metric(sim_data['vec2d'], 'Bileşke |R|'), math.hypot(rx, ry))
record_check('FİZ.9.2.4', '2B Vektör Açısı', get_metric(sim_data['vec2d'], 'Bileşke Açısı'), math.degrees(math.atan2(ry, rx)))

# FİZ.9.3.1 Solid pressure on incline 30°: m=8, A=0.2 => P = m*g*cos(30°)/A
p_solid_ref = 8 * 9.81 * math.cos(math.radians(30)) / 0.2
record_check('FİZ.9.3.1', 'Eğik Zeminde Katı Basıncı', get_metric(sim_data['solidP'], 'Katı Basıncı'), p_solid_ref)

# FİZ.9.3.3 Pascal Hydraulic: F1=400, A1=0.02, A2=0.4, h1=0.25 => F2=8000 N, h2=0.0125 m = 1.25 cm, W=100 J
record_check('FİZ.9.3.3', 'Pascal Çıkış Kuvveti F2', get_metric(sim_data['pascal'], 'Çıkış Kuvveti'), 400 * (0.4 / 0.02))
record_check('FİZ.9.3.3', 'Pascal Enerji Korunumu W1=W2', get_metric(sim_data['pascal'], 'Yapılan İş'), 400 * 0.25)

# FİZ.9.3.4 Barometer at 0m & 1500m tilted 35°
h_hg_0 = (101325 / (13600 * 9.81)) * 100 # cm -> 75.946 cm (Note: standard 76.0 cm uses rho_Hg=13595.1 & g=9.80665!)
record_check('FİZ.9.3.4', 'Torricelli 0m Cıva Yüksekliği (cm)', get_metric(sim_data['baro0'], 'Dikey Yükseklik'), h_hg_0, note='Standart 76,0 cm yerine rho=13600 ve g=9.81 nedeniyle 75,9 cm çıkıyor!')

# FİZ.9.3.5 Archimedes Floating (rhoObj=600 < rhoFluid=1000, V=2L => m=1.2kg, G=11.772 N, floating Fk = G = 11.772 N!)
record_check('FİZ.9.3.5', 'Yüzen Cisim Kaldırma Kuvveti (Serbest)', get_metric(sim_data['archimedesFloat'], 'Kaldırma Kuvveti'), 1.2 * 9.81)

# FİZ.9.3.7 Bernoulli Venturi (Check pipe d1 from Q = A1*v1 => let's infer d1 from Q=47.1 L/s at v1=1.5 m/s -> A1 = 0.031416 => d1 = 0.20 m!)
a1_v = math.pi * (0.20 ** 2) / 4
a2_v = math.pi * (0.11 ** 2) / 4
v2_ref = 1.5 * (a1_v / a2_v)
p2_ref = 165.0 - 0.5 * 1000 * (v2_ref**2 - 1.5**2) / 1000.0
record_check('FİZ.9.3.7', 'Venturi Darboğaz Hızı v2', get_metric(sim_data['venturi'], 'Darboğaz Hızı'), v2_ref)
record_check('FİZ.9.3.7', 'Venturi Darboğaz Basıncı P2', get_metric(sim_data['venturi'], 'Darboğaz Basıncı'), p2_ref)

# FİZ.9.4.3 Water Phase Change for 1.0 kg heated with 3500 kJ (should reach >100°C steam, NOT stuck at boiling!)
wp1 = sim_data['waterPhase1kg']
q_total_boil_1kg = (1.0 * 2100 * 20 + 1.0 * 334000 + 1.0 * 4184 * 100 + 1.0 * 2260000) / 1000.0 # 3054.4 kJ
t_expected_3500 = 100.0 + (3500.0 - q_total_boil_1kg) * 1000.0 / (1.0 * 2010.0)
record_check('FİZ.9.4.3', '1 kg Su 3500 kJ Isıtma Sonu Sıcaklık (math.js solveWaterPhase)', wp1['T'], t_expected_3500,
             note='solveWaterPhase içinde Math.min(1800, ...) sınırı 1 kg suyun kaynamasını 1800 kJ de kilitliyor!')

# FİZ.9.4.6 Thermal conduction: k=0.72, A=2, d=0.10m, dT=60 => P = 0.72 * 2 * 60 / 0.10 = 864 W
record_check('FİZ.9.4.6', 'Fourier Isı İletim Hızı', get_metric(sim_data['conduction'], 'Isı İletim Hızı'), 0.72 * 2 * 60 / 0.10)

# 3. Grade 10 Physics Reference Checks
# FİZ.10.1.6-eğik Oblique Projectile: v0=20, theta=37°, h0=5, g=9.81
vy0 = 20 * math.sin(math.radians(37))
vx0 = 20 * math.cos(math.radians(37))
t_flight = (vy0 + math.sqrt(vy0**2 + 2 * 9.81 * 5)) / 9.81
range_ref = vx0 * t_flight
hmax_ref = 5 + vy0**2 / (2 * 9.81)
record_check('FİZ.10.1.6-eğik', 'Eğik Atış Menzil (h0=5m)', get_metric(sim_data['projOblique'], 'Menzil'), range_ref)
record_check('FİZ.10.1.6-eğik', 'Eğik Atış Maks Yükseklik (h0=5m)', get_metric(sim_data['projOblique'], 'En Yüksek Nokta'), hmax_ref)

# FİZ.10.3.4 Mixed circuit: R1=4 in series with (R2=6 || R3=12 = 4) => Req = 8 Ω, I = 24/8 = 3 A, P = 72 W
record_check('FİZ.10.3.4', 'Karışık Devre Eşdeğer Direnç', get_metric(sim_data['mixedCircuit'], 'Eşdeğer Direnç'), 4 + (6*12)/(6+12))
record_check('FİZ.10.3.4', 'Karışık Devre Toplam Güç', get_metric(sim_data['mixedCircuit'], 'Toplam Güç'), 24**2 / 8)

# FİZ.10.4.1 Large-angle pendulum check (theta0 = 60°): Exact elliptic period vs small-angle 2π√(L/g)
T_small = 2 * math.pi * math.sqrt(1.5 / 9.81)
# Exact period via Arithmetic-Geometric Mean: T = T_small / agm(1, cos(theta0/2))
a_agm, b_agm = 1.0, math.cos(math.radians(60) / 2.0)
for _ in range(10):
    a_agm, b_agm = 0.5 * (a_agm + b_agm), math.sqrt(a_agm * b_agm)
T_exact_60 = T_small / a_agm # ~1.0732 * T_small
record_check('FİZ.10.4.1', 'Sarkaç θ₀=60° Gerçek Periyot vs Küçük Açı Yaklaşımı',
             get_metric(sim_data['pendulumLarge'], 'Sarkaç Periyodu'), T_exact_60,
             note=f'Küçük açı formülü {T_small:.3f}s verirken θ₀=60° gerçek eliptik periyodu {T_exact_60:.3f}s (%7.3 fark)!')

# 4. Grade 11 Physics Reference Checks
# FİZ.11.1.1 Modified Atwood: m1=4 on table (muK=0.25), m2=2.5 hanging => a = (m2*g - muK*m1*g)/(m1+m2)
a_atw = (2.5 * 9.81 - 0.25 * 4 * 9.81) / (4 + 2.5)
T_atw = 4 * a_atw + 0.25 * 4 * 9.81
record_check('FİZ.11.1.1', 'Atwood İvmesi', get_metric(sim_data['atwood'], 'İvme'), a_atw)
record_check('FİZ.11.1.1', 'Atwood İp Gerilmesi', get_metric(sim_data['atwood'], 'İp Gerilmesi'), T_atw)

# FİZ.11.1.5 Terminal Velocity RK4 verification at t = 2.0 s (m=75, A=0.8, Cd=1.0, rho_air=1.225)
rho_air = 1.225
k_drag = 0.5 * rho_air * 1.0 * 0.8
v_term_ref = math.sqrt(75 * 9.81 / k_drag)
y_rk4 = rk4_integrate(lambda t, y: [y[1], 9.81 - (k_drag / 75.0) * y[1] * abs(y[1])], [0.0, 0.0], 0.0, 2.0, dt=1e-4)
record_check('FİZ.11.1.5', 'Limit Hız Değeri', get_metric(sim_data['termVel'], 'Limit Hız'), v_term_ref)
record_check('FİZ.11.1.5', 'Hava Dirençli Düşme t=2.0s Hız (RK4 vs Sim)', get_metric(sim_data['termVel'], 'Anlık Hız'), y_rk4[1])

# FİZ.11.2.1 Coulomb: q1=4 uC, q2=-6 uC, d=2.4 m => F = k_e * 24e-12 / 2.4^2 * 1000 mN
f_coulomb_mN = CODATA_2022['k_e'] * 24e-12 / (2.4**2) * 1000
record_check('FİZ.11.2.1', 'Coulomb Kuvveti (mN)', get_metric(sim_data['coulomb'], 'Kuvvet'), f_coulomb_mN)

# FİZ.11.2.6 Solenoid: B = mu0 * N * I / L = 4πe-7 * 400 * 4 / 0.25 = 8.0425 mT
b_sol_mT = CODATA_2022['mu0'] * 400 * 4 / 0.25 * 1000
record_check('FİZ.11.2.6', 'Selenoid Manyetik Alanı (mT)', get_metric(sim_data['solenoid'], 'Manyetik Alan'), b_sol_mT)

# FİZ.11.2.9 DC Motor Torque FPS independence (30 FPS vs 240 FPS)
tau30 = get_metric(sim_data['motor30'], 'Anlık Tork')
tau240 = get_metric(sim_data['motor240'], 'Anlık Tork')
record_check('FİZ.11.2.9', 'Motor Torku 30 FPS vs 240 FPS Tutarlılığı', tau30, tau240,
             note='Euler integrasyonu veya sönümlü açısal hız güncellemesi FPS bağımlılığı üretiyor!')

# FİZ.11.3.1 Illuminance at angle 30°: E = I * cos(30°) / d² = 160 * cos(30°) / 1.6² = 54.1266 lx
e_lux_ref = 160 * math.cos(math.radians(30)) / (1.6**2)
record_check('FİZ.11.3.1', 'Eğimli Yüzey Aydınlanma Şiddeti (lx)', get_metric(sim_data['illuminance'], 'Aydınlanma'), e_lux_ref)

# FİZ.11.3.9 Thin Lens: f=2, dObj=4.4, hObj=1.3 => di = 2*4.4/(4.4-2) = 3.6667 m, M = -3.6667/4.4 = -0.8333
di_ref = (2.0 * 4.4) / (4.4 - 2.0)
record_check('FİZ.11.3.9', 'İnce Kenarlı Mercek Görüntü Uzaklığı', get_metric(sim_data['thinLens'], 'Görüntü Uzaklığı'), di_ref)

# 5. Grade 12 Physics Reference Checks
# FİZ.12.1.3 Partially inelastic 1D collision: m1=2, v1i=4, m2=3, v2i=-1, e=0.6
# p_total = 2*4 + 3*(-1) = 5.0 kg·m/s; v1f = (2*4 + 3*(-1) - 3*0.6*(4 - (-1)))/5 = (5 - 9)/5 = -0.8; v2f = -0.8 + 3.0 = 2.2
# KE_final = 0.5*2*0.64 + 0.5*3*4.84 = 0.64 + 7.26 = 7.90 J
record_check('FİZ.12.1.3', '1B Kısmen Esnek Çarpışma Momentum Korunumu', get_metric(sim_data['collision1D'], 'Toplam Momentum'), 5.0)
record_check('FİZ.12.1.3', '1B Kısmen Esnek Çarpışma Son Kinetik Enerji', get_metric(sim_data['collision1D'], 'Kinetik Enerji'), 7.90)

# FİZ.12.1.4 2D Elastic Collision Momentum & KE conservation (m1=2, m2=3, v0=5 => p_x=10, p_y=0, KE=25 J)
record_check('FİZ.12.1.4', '2B Esnek Çarpışma p_x Korunumu', get_metric(sim_data['collision2D'], 'Toplam p_x'), 10.0)
record_check('FİZ.12.1.4', '2B Esnek Çarpışma p_y Korunumu', abs(get_metric(sim_data['collision2D'], 'Toplam p_y')), 0.0)
record_check('FİZ.12.1.4', '2B Esnek Çarpışma Kinetik Enerji Korunumu', get_metric(sim_data['collision2D'], 'Kinetik Enerji'), 25.0)

# FİZ.12.3.3 Young Double Slit: lambda=530e-9, d=0.24e-3, L=1.6 => dx = lambda*L/d = 3.5333 mm
dx_young = 530e-9 * 1.6 / 0.24e-3 * 1000
record_check('FİZ.12.3.3', 'Young Saçak Aralığı (mm)', get_metric(sim_data['young'], 'Saçak Aralığı'), dx_young)

# FİZ.12.4.1 Blackbody Wien & Stefan-Boltzmann at T=3200 K
lam_peak_ref = CODATA_2022['b_Wien_nmK'] / 3200.0 # 905.55 nm
flux_kw_ref = CODATA_2022['sigma_SB'] * (3200.0**4) / 1000.0 # 5945.8 kW/m²
record_check('FİZ.12.4.1', 'Wien Tepe Dalga Boyu (nm)', get_metric(sim_data['blackbody'], 'Tepe Dalga Boyu'), lam_peak_ref)
record_check('FİZ.12.4.1', 'Stefan-Boltzmann Işıma Akısı (kW/m²)', get_metric(sim_data['blackbody'], 'Işıma Akısı'), flux_kw_ref)

# FİZ.12.4.2 Photoelectric Na (W=2.28 eV, lambda=360 nm)
ef_ref = CODATA_2022['hc_eVnm'] / 360.0 # 3.4440 eV
record_check('FİZ.12.4.2', 'Foton Enerjisi (eV)', get_metric(sim_data['photoelectric'], 'Foton Enerjisi'), ef_ref)
record_check('FİZ.12.4.2', 'Maksimum Kinetik Enerji (eV)', get_metric(sim_data['photoelectric'], 'E_k,max'), ef_ref - 2.28)

# FİZ.12.4.6 Standard Model Particle Rest Masses vs CODATA 2022
record_check('FİZ.12.4.6', 'Proton Durgun Kütlesi (MeV/c²)', get_metric(sim_data['particlesProton'], 'Durgun Kütle'), CODATA_2022['m_p_MeV'], tol_pct=0.005,
             note='938.300 MeV/c² olarak 3 ondalık gösteriliyor; gerçek CODATA değeri 938.272 MeV/c² (yanıltıcı anlamlı rakam)!')

# FİZ.12.4.7 Quantum H-atom most probable radius for 1s, 2s, 2pz, 3dz2!
# Exact maxima of r^2 |R_{nl}(r)|^2:
# 1s (n=1,l=0): 1.0 a0
# 2s (n=2,l=0): (3 + sqrt(5)) a0 = 5.236068 a0  (NOT n^2 = 4.0 a0!)
# 2p (n=2,l=1): 4.0 a0
# 3d (n=3,l=2): 9.0 a0
record_check('FİZ.12.4.7', '1s En Olası Yarıçap (a0)', get_metric(sim_data['orbital1s'], 'En Olası Yarıçap'), 1.0)
record_check('FİZ.12.4.7', '2s En Olası Yarıçap (a0)', get_metric(sim_data['orbital2s'], 'En Olası Yarıçap'), 3.0 + math.sqrt(5.0),
             note='2s için r^2|R_20|^2 maksimumu (3+√5)a₀ ≈ 5.236 a₀ iken simülasyon kontrolü!')
record_check('FİZ.12.4.7', '2pz En Olası Yarıçap (a0)', get_metric(sim_data['orbital2pz'], 'En Olası Yarıçap'), 4.0)
record_check('FİZ.12.4.7', '3dz² En Olası Yarıçap (a0)', get_metric(sim_data['orbital3d'], 'En Olası Yarıçap'), 9.0)

# FİZ.12.4.9 Hubble Law at large distance dMpc=3500, H0=70 => v_H = 245,000 km/s (~0.817 c!)
# Check if sim uses classical v = H0*d & z = v/c even near/above speed of light c!
v_far = get_metric(sim_data['hubbleFar'], 'Uzaklaşma Hızı')
z_far = get_metric(sim_data['hubbleFar'], 'Kırmızıya Kayma')
record_check('FİZ.12.4.9', 'Kozmolojik Yüksek Mesafe (d=3500 Mpc, v≈0.82c) Göreli/Klasik Kontrolü',
             z_far, math.sqrt((1 + 245000/299792.458)/(1 - 245000/299792.458)) - 1,
             note=f'd=3500 Mpc için v={v_far} km/s (0.82c); klasik z=v/c={245000/299792.458:.4f} vs özel göreli Doppler z={math.sqrt((1 + 245000/299792.458)/(1 - 245000/299792.458)) - 1:.4f}')

# Sandbox Fluids Thermal Ice bug check
ice_res = sim_data['sandboxIceFluid']
record_check('SANDBOX-LAB', 'Sıvılar+Isıl Modda Buz-Su Isı Alışverişi (T_su=40°C, T_buz=-5°C)',
             ice_res['fluidTempAfter2s'] < 39.9, True,
             note=f"2s sonunda su={ice_res['fluidTempAfter2s']}°C, buz={ice_res['iceTempAfter2s']}°C (b.matKey !== 'ice' nedeniyle buz tamamen yalıtılmış kalıyor!)")

out_file = OUT_DIR / 'ref_physics_verify_results.json'
out_file.write_text(json.dumps(checks, ensure_ascii=False, indent=2), encoding='utf-8')

failed = [c for c in checks if not c['passed']]
print(f'Toplam Bağımsız Referans Kontrolü: {len(checks)} | Geçen: {len(checks)-len(failed)} | Sapma/Bulgu Yakalanan: {len(failed)}')
for f in failed:
    print(f"  [SAPMA] {f['code']} | {f['check']}: Gözlenen={f['observed']} vs Beklenen={f['expected']} (Bağıl Hata=%{f['relErrPct']}) -> {f['note']}")
