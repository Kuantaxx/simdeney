/**
 * Bespoke, 100% Content-Matched 3D Apparatus Rigs — 10. Sınıf (23 non-native codes)
 */
import {
  clamp, lerp, deg2rad, pbrMat, customMat, addBench, makeHelixSpring,
  makeWheel3D, addBeakerWithFluid, addContactAO, addRetortStand,
  addResonanceBuilding, addDialGauge, addLabPowerSupply, addJumperCable,
  addBindingPostPair
} from './rigs3d_helpers.js';
import { waterWaveRefraction, craneLift, seismicTravel, seismicSignalAt, stringPulse, constantAcceleration } from './math.js';

/** Machined anodized dynamics track with steel rails, ruler scale & end bumpers */
function makeTrackRail(vp, root, len = 7.2, width = 1.6, lanes = 2) {
  const THREE = vp.THREE;
  const grp = new THREE.Group();
  const base = new THREE.Mesh(vp.track(new THREE.BoxGeometry(len, 0.08, width)), pbrMat(vp, 'castIron'));
  base.position.y = 0.04;
  base.castShadow = true;
  base.receiveShadow = true;
  grp.add(base);

  const railGeo = vp.track(new THREE.BoxGeometry(len - 0.1, 0.032, 0.06));
  const railMat = pbrMat(vp, 'steel');
  const offsets = lanes === 2 ? [-0.58, -0.14, 0.14, 0.58] : [-width * 0.32, width * 0.32];
  offsets.forEach((rz) => {
    const r = new THREE.Mesh(railGeo, railMat);
    r.position.set(0, 0.092, rz);
    grp.add(r);
  });

  const ruler = new THREE.Mesh(vp.track(new THREE.PlaneGeometry(len - 0.24, 0.15)), pbrMat(vp, 'ruler'));
  ruler.rotation.x = -Math.PI / 2;
  ruler.position.set(0, 0.083, width * 0.43);
  grp.add(ruler);

  const stopGeo = vp.track(new THREE.BoxGeometry(0.10, 0.18, width * 0.94));
  const bumpGeo = vp.track(new THREE.CylinderGeometry(0.04, 0.04, 0.08, 12));
  bumpGeo.rotateZ(Math.PI / 2);
  [-1, 1].forEach((dir) => {
    const stop = new THREE.Mesh(stopGeo, pbrMat(vp, 'darkSteel'));
    stop.position.set(dir * (len * 0.5 - 0.05), 0.13, 0);
    const bump = new THREE.Mesh(bumpGeo, pbrMat(vp, 'brass'));
    bump.position.set(dir * (len * 0.5 - 0.12), 0.15, 0);
    grp.add(stop, bump);
  });

  addContactAO(vp, grp, 0, 0.004, 0, len * 1.04, width * 1.2);
  root.add(grp);
  return grp;
}

/** Precision wheeled lab cart with 4 spoked wheels, machined steel deck & brass bumpers */
function makeLabCart(vp, bodyHex = 0x3b82f6, len = 0.84, h = 0.24, d = 0.46, wheelR = 0.11) {
  const THREE = vp.THREE;
  const grp = new THREE.Group();
  const bodyMat = customMat(vp, { color: bodyHex, roughness: 0.26, metalness: 0.38 });

  const chassis = new THREE.Mesh(vp.track(new THREE.BoxGeometry(len, h * 0.42, d)), pbrMat(vp, 'darkSteel'));
  chassis.position.y = wheelR + h * 0.18;
  chassis.castShadow = true;

  const upperBody = new THREE.Mesh(vp.track(new THREE.BoxGeometry(len * 0.88, h * 0.65, d * 0.86)), bodyMat);
  upperBody.position.y = wheelR + h * 0.56;
  upperBody.castShadow = true;

  const deck = new THREE.Mesh(vp.track(new THREE.BoxGeometry(len * 0.72, 0.032, d * 0.72)), pbrMat(vp, 'steel'));
  deck.position.y = wheelR + h * 0.90;

  const bumpGeo = vp.track(new THREE.CylinderGeometry(0.036, 0.036, 0.06, 14));
  bumpGeo.rotateZ(Math.PI / 2);
  [-1, 1].forEach((dir) => {
    const b = new THREE.Mesh(bumpGeo, pbrMat(vp, 'brass'));
    b.position.set(dir * (len * 0.5 + 0.025), wheelR + h * 0.20, 0);
    grp.add(b);
  });

  const wheels = [];
  const wx = len * 0.32;
  const wz = d * 0.5 + 0.022;
  [-wx, wx].forEach((x) => {
    [-wz, wz].forEach((z) => {
      const w = makeWheel3D(vp, wheelR, 0.06, 0xd4a44c);
      w.position.set(x, wheelR, z);
      grp.add(w);
      wheels.push(w);
    });
  });

  addContactAO(vp, grp, 0, 0.005, 0, len * 1.25, d * 1.35);
  grp.add(chassis, upperBody, deck);
  return { group: grp, wheels, wheelR };
}

export function createGrade10Rig3D(sim) {
  const code = sim?.code || '';

  // ── FİZ.10.1.1 / 10.1.2 / 10.1.3: Doğrusal Hareket Pistleri ──
  if (code === 'FİZ.10.1.1' || code === 'FİZ.10.1.2' || code === 'FİZ.10.1.3') {
    const isDual = code === 'FİZ.10.1.1';
    return {
      setup3D(vp) {
        const THREE = vp.THREE;
        if (!THREE) return {};
        vp.setCamera([0, 3.2, 6.8], [0, 0.4, 0]);
        addBench(vp, 7.8, 2.4, 0);
        const root = new THREE.Group();
        vp.simRoot.add(root);

        makeTrackRail(vp, root, 7.2, 1.6, isDual ? 2 : 1);
        const cA = makeLabCart(vp, 0x3b82f6, 0.84, 0.24, 0.46, 0.11);
        const cB = makeLabCart(vp, 0xef4444, 0.84, 0.24, 0.46, 0.11);
        cB.group.visible = isDual;
        root.add(cA.group, cB.group);
        const arrV = vp.makeArrow3D(0x10b981, 0.032);
        const arrA = vp.makeArrow3D(0xf59e0b, 0.028);
        return { root, carA: cA.group, carB: cB.group, wheelsA: cA.wheels, wheelsB: cB.wheels, wheelR: cA.wheelR, arrV, arrA };
      },
      update3D(vp, ctx, st) {
        if (!ctx?.carA) return;
        const t = st.simT || 0;
        const wR = ctx.wheelR || 0.11;
        if (isDual) {
          const endA = st.vA * st.tMax;
          const endB = st.xB0 + st.vB * st.tMax;
          const min = Math.min(0, endB);
          const max = Math.max(120, endA, st.xB0, endB);
          const project = x => -3.2 + 6.4 * (x - min) / (max - min);
          const xA = project(st.vA * t);
          const xB = project(st.xB0 + st.vB * t);
          ctx.carA.position.set(xA, 0.09, -0.35);
          ctx.carB.position.set(xB, 0.09, 0.35);
          if (ctx.wheelsA) ctx.wheelsA.forEach((w) => { w.rotation.z = -(xA - project(0)) / wR; });
          if (ctx.wheelsB) ctx.wheelsB.forEach((w) => { w.rotation.z = -(xB - project(st.xB0)) / wR; });
          ctx.arrV.set([xA, 0.55, -0.35], [clamp(st.vA * 0.07, -1.6, 1.6), 0, 0]);
          ctx.arrA.set([xB, 0.55, 0.35], [clamp(st.vB * 0.07, -1.6, 1.6), 0, 0]);
        } else {
          const { x, v, min, max } = constantAcceleration(st);
          const range = Math.max(12, max - min);
          const scale = 6.4 / range;
          const px = (x - (min + max) / 2) * scale;
          ctx.carA.position.set(px, 0.09, 0);
          if (ctx.wheelsA) ctx.wheelsA.forEach(w => { w.rotation.z = -x * scale / wR; });
          ctx.arrV.set([px, 0.55, 0], [clamp(v * 0.05, -1.8, 1.8), 0, 0]);
          ctx.arrA.set([px, 0.85, 0], [clamp((st.a || 0) * 0.18, -1.5, 1.5), 0, 0]);
        }
      },
      render3D(vp, ctx, st) { return this.update3D(vp, ctx, st); }
    };
  }

  // ── FİZ.10.1.4 / 10.1.5 / 10.1.7 / 10.1.8: Dikey Düşme Kuleleri, Fotokapı & Vakum Tüpü ──
  if (code === 'FİZ.10.1.4' || code === 'FİZ.10.1.5' || code === 'FİZ.10.1.5-düşey' || code === 'FİZ.10.1.4-vakum') {
    const hasGates = code === 'FİZ.10.1.4';
    const isVac = code === 'FİZ.10.1.4-vakum';
    return {
      setup3D(vp) {
        const THREE = vp.THREE;
        if (!THREE) return {};
        vp.setCamera([3.8, 2.8, 5.6], [0, 1.4, 0]);
        addBench(vp, 4.8, 2.4, 0);
        const root = new THREE.Group();
        vp.simRoot.add(root);

        // Cast-iron drop tower stand & graduated steel column + top brass release arm
        const towerFoot = new THREE.Mesh(vp.track(new THREE.BoxGeometry(1.65, 0.12, 1.45)), pbrMat(vp, 'castIron'));
        towerFoot.position.set(-0.35, 0.06, 0);
        addContactAO(vp, root, -0.35, 0.004, 0, 2.1, 1.8);
        const col = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.16, 3.25, 0.16)), pbrMat(vp, 'steel'));
        col.position.set(-0.95, 1.65, 0);
        col.castShadow = true;
        const colRuler = new THREE.Mesh(vp.track(new THREE.PlaneGeometry(0.12, 3.0)), pbrMat(vp, 'ruler'));
        colRuler.position.set(-0.95, 1.65, 0.082);
        const topArm = new THREE.Mesh(vp.track(new THREE.BoxGeometry(1.15, 0.09, 0.14)), pbrMat(vp, 'darkSteel'));
        topArm.position.set(-0.42, 3.24, 0);
        const magnetCoil = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.12, 0.12, 0.16, 18)), pbrMat(vp, 'brass'));
        magnetCoil.position.set(0, 3.16, 0);

        const ball = new THREE.Mesh(vp.track(new THREE.SphereGeometry(0.17, 22, 18)), pbrMat(vp, 'brass'));
        ball.castShadow = true;

        // Sculpted feather (central quill + layered vanes)
        const feather = new THREE.Group();
        const quill = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.014, 0.008, 0.34, 8)), customMat(vp, { color: 0xfef9c3, roughness: 0.45 }));
        quill.rotation.z = Math.PI / 2;
        const vaneL = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.24, 0.02, 0.10)), customMat(vp, { color: 0xfef08a, roughness: 0.55 }));
        vaneL.position.set(0.02, 0.01, 0.045);
        vaneL.rotation.y = 0.15;
        const vaneR = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.24, 0.02, 0.10)), customMat(vp, { color: 0xfde047, roughness: 0.55 }));
        vaneR.position.set(0.02, 0.01, -0.045);
        vaneR.rotation.y = -0.15;
        feather.add(quill, vaneL, vaneR);
        feather.visible = isVac;

        // Vacuum tube: brass-capped flanged glass cylinder on cast-iron pedestal + vacuum gauge
        const tubeGrp = new THREE.Group();
        const vacBase = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.86, 0.92, 0.12, 28)), pbrMat(vp, 'castIron'));
        vacBase.position.y = 0.06;
        const botFlange = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.82, 0.84, 0.09, 28)), pbrMat(vp, 'brass'));
        botFlange.position.y = 0.16;
        const tube = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.75, 0.75, 2.92, 28, 1, true)), pbrMat(vp, 'glass'));
        tube.position.y = 1.66;
        const topFlange = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.82, 0.82, 0.10, 28)), pbrMat(vp, 'brass'));
        topFlange.position.y = 3.16;
        const vacValve = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.06, 0.06, 0.22, 14)), pbrMat(vp, 'brass'));
        vacValve.rotation.z = Math.PI / 2;
        vacValve.position.set(0.88, 0.16, 0);
        addDialGauge(vp, tubeGrp, 1.05, 0.42, 0.15, 0.22, -0.35);
        addContactAO(vp, tubeGrp, 0, 0.004, 0, 2.0, 2.0);
        tubeGrp.add(vacBase, botFlange, tube, topFlange, vacValve);
        tubeGrp.visible = isVac;

        const mkGate = (colHex) => {
          const g = new THREE.Group();
          const ring = new THREE.Mesh(vp.track(new THREE.TorusGeometry(0.42, 0.028, 10, 28)), pbrMat(vp, 'glow', colHex));
          ring.rotation.x = Math.PI / 2;
          const bracket = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.62, 0.08, 0.14)), pbrMat(vp, 'darkSteel'));
          bracket.position.x = -0.62;
          g.add(ring, bracket);
          g.visible = hasGates;
          return g;
        };
        const gate1 = mkGate(0xef4444);
        const gate2 = mkGate(0x3b82f6);

        root.add(towerFoot, col, colRuler, topArm, magnetCoil, ball, feather, tubeGrp, gate1, gate2);
        const arrV = vp.makeArrow3D(0x10b981, 0.03);
        return { root, ball, feather, gate1, gate2, arrV };
      },
      update3D(vp, ctx, st) {
        if (!ctx?.ball) return;
        const H = st.H ?? st.h0 ?? 45;
        const scY = 2.8 / Math.max(H, 40);
        if (code === 'FİZ.10.1.5-düşey') {
          const g = st.g || 9.81;
          const t = st.tLocal || 0;
          const y = Math.max(0, st.h0 + st.v0 * t - 0.5 * g * t * t);
          const v = st.v0 - g * t;
          const peak = st.h0 + Math.max(0, st.v0) ** 2 / (2 * g);
          ctx.ball.position.set(0, 0.18 + y * 2.8 / Math.max(1, peak), 0);
          ctx.arrV.set([0.35, ctx.ball.position.y, 0], [0, clamp(v * 0.04, -1.2, 1.2), 0]);
          return;
        }
        const g = st.g || (st.planet === 'moon' ? 1.62 : st.planet === 'mars' ? 3.71 : st.planet === 'jupiter' ? 24.79 : 9.81);
        const t = isVac ? (st.tLocal || 0) : (st.simT || 0);
        const yBall = Math.max(0, H - 0.5 * g * t * t);
        if (code === 'FİZ.10.1.5' && st.mass != null) {
          ctx.ball.scale.setScalar(clamp(0.78 + Number(st.mass) * 0.055, 0.78, 1.35));
        }
        ctx.ball.position.set(isVac ? -0.28 : 0, clamp(0.22 + yBall * scY, 0.22, 3.0), 0);
        ctx.arrV.set([0.35, ctx.ball.position.y, 0], [0, -clamp(g * t * 0.04, 0, 1.2), 0]);
        if (hasGates) {
          ctx.gate1.position.set(0, 0.18 + clamp(st.h1 || 30, 5, H) * scY, 0);
          ctx.gate2.position.set(0, 0.18 + clamp(st.h2 || 10, 2, H) * scY, 0);
        }
        if (isVac) {
          const isVacOn = Number(st.vacuum) === 1;
          const terminal = Math.sqrt(g / 2.2);
          const dragDrop = terminal ** 2 / g * Math.log(Math.cosh(g * t / terminal));
          const yF = isVacOn ? yBall : Math.max(0, H - dragDrop);
          ctx.feather.position.set(0.28, clamp(0.22 + yF * scY, 0.22, 3.0), 0);
        }
      },
      render3D(vp, ctx, st) { return this.update3D(vp, ctx, st); }
    };
  }

  // ── FİZ.11.1.5: Düşey Rüzgar Tüneli ve Limit Hız ──
  if (code === 'FİZ.11.1.5') {
    return {
      setup3D(vp) {
        const THREE = vp.THREE;
        if (!THREE) return {};
        vp.setCamera([3.8, 2.8, 5.4], [0, 1.35, 0]);
        addBench(vp, 5.4, 2.6, 0);
        const root = new THREE.Group();
        vp.simRoot.add(root);

        const plenum = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(1.24, 1.32, 0.22, 32)), pbrMat(vp, 'castIron'));
        plenum.position.y = 0.11;
        addContactAO(vp, root, 0, 0.004, 0, 2.8, 2.8);
        const fan = makeWheel3D(vp, 0.92, 0.08, 0xd4a44c);
        fan.rotation.x = Math.PI / 2;
        fan.position.y = 0.24;
        const botFlange = new THREE.Mesh(vp.track(new THREE.TorusGeometry(1.16, 0.045, 10, 36)), pbrMat(vp, 'brass'));
        botFlange.rotation.x = Math.PI / 2;
        botFlange.position.y = 0.24;
        const tunnel = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(1.15, 1.15, 2.7, 28, 1, true)), pbrMat(vp, 'glass'));
        tunnel.position.y = 1.59;
        const topFlange = botFlange.clone();
        topFlange.position.y = 2.94;

        addLabPowerSupply(vp, root, -1.95, 0, 0.35, 0.35);
        addJumperCable(vp, root, [-1.7, 0.15, 0.65], [-1.15, 0.14, 0.25], 0.12, 0xef4444);

        const canopy = new THREE.Mesh(vp.track(new THREE.SphereGeometry(0.65, 22, 14, 0, Math.PI * 2, 0, Math.PI * 0.5)), customMat(vp, { color: 0x2563eb, side: THREE.DoubleSide, roughness: 0.42 }));
        const payload = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.18, 0.20, 0.28, 18)), pbrMat(vp, 'brass'));
        const rig = new THREE.Group();
        payload.position.y = -0.45;
        const cordGeo = vp.track(new THREE.CylinderGeometry(0.008, 0.008, 0.48, 6));
        [[-0.36, -0.36], [0.36, -0.36], [-0.36, 0.36], [0.36, 0.36]].forEach(([cx, cz]) => {
          const c = new THREE.Mesh(cordGeo, pbrMat(vp, 'steel'));
          c.position.set(cx * 0.5, -0.22, cz * 0.5);
          c.rotation.z = cx * 0.65;
          c.rotation.x = -cz * 0.65;
          rig.add(c);
        });
        rig.add(canopy, payload);
        rig.position.y = 1.55;

        const streamPts = Array.from({ length: 12 }, () => {
          const p = new THREE.Mesh(vp.track(new THREE.SphereGeometry(0.045, 8, 8)), pbrMat(vp, 'glow', 0x38bdf8));
          root.add(p);
          return p;
        });
        root.add(plenum, fan, botFlange, tunnel, topFlange, rig);
        const arrG = vp.makeArrow3D(0xf97316, 0.032);
        const arrFd = vp.makeArrow3D(0x06b6d4, 0.032);
        return { root, rig, canopy, fan, streamPts, arrG, arrFd };
      },
      update3D(vp, ctx, st) {
        if (!ctx?.rig) return;
        const G = (st.m || 60) * 9.81;
        const k = 0.5 * 1.225 * (st.A || 1.2) * (st.Cd || 1.1);
        const vLim = Math.sqrt(G / Math.max(0.01, k));
        const Fd = k * (st.v || 0) * (st.v || 0);
        ctx.canopy.scale.setScalar(clamp(0.65 + (st.A || 1.2) * 0.22, 0.65, 1.35));
        ctx.rig.position.y = 1.55 + Math.sin(Number(st.t || 0) * 2.5) * 0.05;
        if (ctx.fan) ctx.fan.rotation.z = Number(st.t || 0) * 6;
        ctx.arrG.set([0, 1.05, 0], [0, -clamp(G * 0.0012, 0.35, 1.1), 0]);
        ctx.arrFd.set([0, 1.9, 0], [0, clamp(Fd / Math.max(1, G) * clamp(G * 0.0012, 0.35, 1.1), 0, 1.1), 0]);
        const flowSpd = 0.6 + ((st.v || 0) / Math.max(1, vLim)) * 1.4;
        ctx.streamPts.forEach((p, idx) => {
          const u = ((Number(st.t || 0) * flowSpd + idx / 12) % 1);
          p.position.set(Math.cos(idx * 2.3) * 0.8, 0.26 + u * 2.5, Math.sin(idx * 2.3) * 0.8);
        });
      },
      render3D(vp, ctx, st) { return this.update3D(vp, ctx, st); }
    };
  }

  // ── FİZ.10.2.1: Mekanik İş ve Net Kuvvet ──
  if (code === 'FİZ.10.2.1') {
    return {
      setup3D(vp) {
        const THREE = vp.THREE;
        if (!THREE) return {};
        vp.setCamera([0, 3.2, 6.4], [0, 0.7, 0]);
        addBench(vp, 7.6, 2.4, 0);
        const root = new THREE.Group();
        vp.simRoot.add(root);

        makeTrackRail(vp, root, 6.8, 1.15, 1);
        const crate = new THREE.Group();
        const box = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.86, 0.56, 0.68)), pbrMat(vp, 'walnut', 0xd97706));
        box.castShadow = true;
        const strap = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.90, 0.10, 0.72)), pbrMat(vp, 'darkSteel'));
        const towRing = new THREE.Mesh(vp.track(new THREE.TorusGeometry(0.08, 0.018, 8, 18)), pbrMat(vp, 'brass'));
        towRing.position.set(0.45, 0.04, 0);
        addContactAO(vp, crate, 0, -0.275, 0, 1.15, 0.95);
        crate.add(box, strap, towRing);
        root.add(crate);

        if (typeof vp.registerDragHandle3D === 'function') {
          vp.registerDragHandle3D(crate, {
            id: 'workPullForce',
            controlId: 'F',
            label: 'Çekme Kuvveti (F)',
            unit: 'N',
            axis: 'x',
            min: 0,
            max: 120,
            step: 2,
            onDrag: (pt) => clamp(Math.round(((pt.x + 2.6) * 20) / 2) * 2, 0, 120)
          });
        }

        const arrF = vp.makeArrow3D(0xef4444, 0.036);
        const arrN = vp.makeArrow3D(0x10b981, 0.03);
        const arrG = vp.makeArrow3D(0xf97316, 0.03);
        const arrFric = vp.makeArrow3D(0xf59e0b, 0.03);
        return { root, crate, arrF, arrN, arrG, arrFric };
      },
      update3D(vp, ctx, st) {
        if (!ctx?.crate) return;
        const bx = clamp(-2.6 + ((st.x || 0) / 12) * 5.2, -2.8, 2.8);
        ctx.crate.position.set(bx, 0.37, 0);
        const rad = deg2rad(st.theta);
        const fL = st.F * 0.015;
        ctx.arrF.set([bx + 0.45, 0.41, 0], [Math.cos(rad) * fL, Math.sin(rad) * fL, 0]);
        ctx.arrG.set([bx, 0.37, 0.38], [0, -0.35, 0]);
        ctx.arrN.set([bx, 0.65, 0], [0, clamp(0.75 - Math.sin(rad) * fL * 0.55, 0.22, 0.85), 0]);
        ctx.arrFric.set([bx - 0.45, 0.14, 0], [st.v > 0.01 ? -clamp((st.mu || 0) * 1.4, 0, 0.9) : 0, 0, 0]);
      },
      render3D(vp, ctx, st) { return this.update3D(vp, ctx, st); }
    };
  }

  // ── FİZ.10.2.2: Kule Vinçte İş ve Güç ──
  if (code === 'FİZ.10.2.2') {
    return {
      setup3D(vp) {
        const THREE = vp.THREE;
        if (!THREE) return {};
        vp.setCamera([4.4, 3.4, 6.2], [0, 1.5, 0]);
        addBench(vp, 6.0, 2.8, 0);
        const root = new THREE.Group();
        vp.simRoot.add(root);

        const ballast = new THREE.Mesh(vp.track(new THREE.BoxGeometry(1.15, 0.16, 1.15)), pbrMat(vp, 'castIron'));
        ballast.position.set(-1.3, 0.08, 0);
        addContactAO(vp, root, -1.3, 0.004, 0, 1.5, 1.5);
        const craneMat = customMat(vp, { color: 0xfacc15, roughness: 0.32, metalness: 0.42 });
        const mast = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.28, 3.1, 0.28)), craneMat);
        mast.position.set(-1.3, 1.62, 0);
        mast.castShadow = true;
        const cab = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.38, 0.34, 0.36)), pbrMat(vp, 'glass'));
        cab.position.set(-1.02, 2.88, 0.16);
        const jib = new THREE.Mesh(vp.track(new THREE.BoxGeometry(3.9, 0.18, 0.24)), craneMat);
        jib.position.set(0.08, 3.12, 0);
        const counterWeight = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.55, 0.38, 0.42)), pbrMat(vp, 'castIron'));
        counterWeight.position.set(-1.72, 2.98, 0);
        const trolley = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.28, 0.12, 0.30)), pbrMat(vp, 'brass'));
        trolley.position.set(1.25, 3.00, 0);
        const cable = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.02, 0.02, 1, 8)), pbrMat(vp, 'steel'));
        const load = new THREE.Group();
        const block = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.72, 0.50, 0.65)), pbrMat(vp, 'castIron', 0x475569));
        block.castShadow = true;
        const strap = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.75, 0.08, 0.68)), pbrMat(vp, 'brass'));
        const hook = new THREE.Mesh(vp.track(new THREE.TorusGeometry(0.08, 0.02, 8, 18)), pbrMat(vp, 'brass'));
        hook.position.y = 0.30;
        load.add(block, strap, hook);
        root.add(ballast, mast, cab, jib, counterWeight, trolley, cable, load);
        const targetMark = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.45, 0.05, 0.45)), pbrMat(vp, 'glow', 0x10b981));
        targetMark.position.set(1.25, 1.2, 0);
        root.add(targetMark);
        return { root, cable, load, targetMark };
      },
      update3D(vp, ctx, st) {
        if (!ctx?.load) return;
        const { yNow } = craneLift(st);
        const loadScale = clamp(0.75 + st.m / 2500, 0.75, 1.35);
        const yLoad = 0.25 * loadScale + yNow * (2.1 / 40);
        ctx.load.position.set(1.25, yLoad, 0);
        ctx.load.scale.setScalar(loadScale);
        if (ctx.targetMark) {
          ctx.targetMark.position.set(1.25, 0.25 * loadScale + (st.h || 20) * (2.1 / 40), 0);
        }
        const len = 2.94 - yLoad - 0.30 * loadScale;
        ctx.cable.scale.y = len;
        ctx.cable.position.set(1.25, 2.94 - len * 0.5, 0);
      },
      render3D(vp, ctx, st) { return this.update3D(vp, ctx, st); }
    };
  }

  // ── FİZ.10.2.3 / 10.2.5: Enerji Dönüşüm Zinciri ve Santraller ──
  if (code === 'FİZ.10.2.3' || code === 'FİZ.10.2.5') {
    return {
      setup3D(vp) {
        const THREE = vp.THREE;
        if (!THREE) return {};
        vp.setCamera([4.2, 3.4, 5.8], [0, 1.0, 0]);
        addBench(vp, 6.4, 2.8, 0);
        const root = new THREE.Group();
        vp.simRoot.add(root);

        const ped = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.28, 0.34, 0.12, 22)), pbrMat(vp, 'castIron'));
        ped.position.set(-1.6, 0.06, 0);
        addContactAO(vp, root, -1.6, 0.004, 0, 0.9, 0.9);
        const mast = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.065, 0.10, 1.65, 16)), pbrMat(vp, 'steel'));
        mast.position.set(-1.6, 0.88, 0);
        mast.castShadow = true;

        const hub = new THREE.Group();
        hub.position.set(-1.6, 1.72, 0);
        const nose = new THREE.Mesh(vp.track(new THREE.ConeGeometry(0.11, 0.22, 16)), pbrMat(vp, 'brass'));
        nose.rotation.x = Math.PI / 2;
        nose.position.z = 0.12;
        hub.add(nose);
        const bGeo = vp.track(new THREE.BoxGeometry(0.12, 0.85, 0.03));
        for (let i = 0; i < 3; i++) {
          const bl = new THREE.Mesh(bGeo, pbrMat(vp, 'steel'));
          bl.rotation.z = (i * Math.PI * 2) / 3;
          bl.position.set(-Math.sin(bl.rotation.z) * 0.42, Math.cos(bl.rotation.z) * 0.42, 0.08);
          hub.add(bl);
        }

        const solar = new THREE.Group();
        solar.position.set(-1.6, 0.65, 0);
        solar.rotation.z = 0.42;
        const sFrame = new THREE.Mesh(vp.track(new THREE.BoxGeometry(1.74, 0.08, 1.24)), pbrMat(vp, 'darkSteel'));
        const sCell = new THREE.Mesh(vp.track(new THREE.BoxGeometry(1.64, 0.04, 1.14)), customMat(vp, { color: 0x1d4ed8, emissive: 0x1e40af, emissiveIntensity: 0.4 }));
        sCell.position.y = 0.025;
        solar.add(sFrame, sCell);

        addLabPowerSupply(vp, root, 0, 0, 0, 0);

        const loadBase = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.46, 0.52, 0.14, 24)), pbrMat(vp, 'castIron'));
        loadBase.position.set(1.65, 0.07, 0);
        const loadIns = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.32, 0.36, 0.24, 20)), pbrMat(vp, 'ceramic'));
        loadIns.position.set(1.65, 0.26, 0);
        addContactAO(vp, root, 1.65, 0.004, 0, 1.25, 1.25);

        const outMat = customMat(vp, { color: 0xfef08a, emissive: 0xf59e0b, emissiveIntensity: 0.7 });
        const outObj = new THREE.Mesh(vp.track(new THREE.SphereGeometry(0.40, 22, 18)), outMat);
        outObj.position.set(1.65, 0.80, 0);
        const glassDome = new THREE.Mesh(vp.track(new THREE.SphereGeometry(0.56, 22, 16, 0, Math.PI * 2, 0, Math.PI * 0.68)), pbrMat(vp, 'glass'));
        glassDome.position.set(1.65, 0.74, 0);

        addJumperCable(vp, root, [-1.45, 0.14, 0.15], [-0.45, 0.14, 0.38], 0.14, 0xef4444);
        addJumperCable(vp, root, [0.45, 0.14, 0.38], [1.35, 0.18, 0.15], 0.14, 0xf59e0b);

        root.add(ped, mast, hub, solar, loadBase, loadIns, outObj, glassDome);
        return { root, mast, hub, solar, outObj, outMat };
      },
      update3D(vp, ctx, st) {
        if (!ctx?.hub) return;
        const src = st.source || st.plant || 'wind';
        const isSolar = src === 'solar';
        ctx.solar.visible = isSolar;
        ctx.hub.visible = !isSolar;
        ctx.mast.visible = !isSolar;
        const baseRate = st.P_in !== undefined
          ? Number(st.P_in) / 1000
          : (Number(st.resource || 10) / 15) * (0.6 + Number(st.units || 2) * 0.2);
        const rate = clamp(baseRate, 0.15, 1.6);
        ctx.hub.rotation.z = -Number(st.t || 0) * (1.0 + rate * 3.8);
        const srcScale = src === 'hydro' ? 1.15 : src === 'thermal' ? 0.92 : 1.0;
        ctx.hub.scale.setScalar(srcScale * clamp(0.85 + Number(st.units || 2) * 0.08, 0.85, 1.25));
        const loadHex = st.loadType === 'led' ? 0x10b981 : st.loadType === 'heater' ? 0xef4444 : src === 'thermal' ? 0xef4444 : src === 'hydro' ? 0x06b6d4 : 0xfbbf24;
        ctx.outMat.color.setHex(loadHex);
        ctx.outMat.emissive.setHex(loadHex);
        ctx.outMat.emissiveIntensity = 0.28 + rate * 0.95;
      },
      render3D(vp, ctx, st) { return this.update3D(vp, ctx, st); }
    };
  }

  // ── FİZ.10.3-joule: Joule Isınması ──
  if (code === 'FİZ.10.3-joule') {
    return {
      setup3D(vp) {
        const THREE = vp.THREE;
        if (!THREE) return {};
        vp.setCamera([3.8, 3.0, 5.4], [0, 0.9, 0]);
        addBench(vp, 5.8, 2.8, 0);
        const root = new THREE.Group();
        vp.simRoot.add(root);

        addLabPowerSupply(vp, root, -1.75, 0, 0.25, 0.28);
        addRetortStand(vp, root, -0.35, 0, -0.45, 2.25, 1);
        const b = addBeakerWithFluid(vp, root, 0.75, 0.04, 0, 0.9, 1.65, 0x0ea5e9);

        // Helical immersion heater suspended inside beaker
        const heaterCap = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.44, 0.48, 0.12, 22)), pbrMat(vp, 'ceramic'));
        heaterCap.position.set(0.75, 1.72, 0);
        addBindingPostPair(vp, root, 0.58, 0.92, 1.78, 0);
        const coil = makeHelixSpring(vp, 9, 0.24, 0.032, 0xf97316);
        const coilMat = coil.material;
        coilMat.color.setHex(0xf97316);
        coilMat.emissive.setHex(0xef4444);
        coilMat.emissiveIntensity = 0.6;
        coil.scale.set(1, 1.15, 1);
        coil.position.set(0.75, 0.85, 0);

        // Dial thermometer dipped into beaker
        const thermStem = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.02, 0.02, 1.55, 10)), pbrMat(vp, 'steel'));
        thermStem.position.set(1.22, 1.25, 0.22);
        const thermDial = addDialGauge(vp, root, 1.22, 2.08, 0.22, 0.24, -0.2);

        addJumperCable(vp, root, [-2.0, 0.14, 0.60], [0.58, 1.88, 0], 0.35, 0xef4444);
        addJumperCable(vp, root, [-1.82, 0.14, 0.60], [0.92, 1.88, 0], 0.42, 0x1e293b);

        root.add(heaterCap, coil, thermStem);
        return { root, b, coilMat, thermNeedle: thermDial.needle };
      },
      update3D(vp, ctx, st) {
        if (!ctx?.coilMat) return;
        const V = Number(st.V || 220);
        const R = Math.max(1, Number(st.R || 40));
        const mW = Math.max(0.2, Number(st.mWater || 1.0));
        const P = (V * V) / R;
        const heat = clamp(Math.log10(1 + P) / 3.6, 0.08, 1.0);
        const tempNorm = clamp(heat / Math.sqrt(mW), 0.06, 1.0);
        ctx.coilMat.emissiveIntensity = 0.2 + heat * 1.8;
        ctx.b.fluidMat.color.setHSL(lerp(0.56, 0.03, tempNorm), 0.85, 0.52);
        if (ctx.b.fluid) {
          const fillScale = clamp(0.45 + mW * 0.28, 0.45, 1.05);
          ctx.b.fluid.scale.y = fillScale;
        }
        if (ctx.thermNeedle) ctx.thermNeedle.rotation.z = clamp(1.1 - tempNorm * 2.2, -1.2, 1.2);
      },
      render3D(vp, ctx, st) { return this.update3D(vp, ctx, st); }
    };
  }

  // ── FİZ.10.3.6 / 10.3.7: Sigorta / Kaçak Akım Rölesi (Elektrik Dağıtım Panosu) ──
  if (code === 'FİZ.10.3.6' || code === 'FİZ.10.3.7') {
    const isRCD = code === 'FİZ.10.3.7';
    return {
      setup3D(vp) {
        const THREE = vp.THREE;
        if (!THREE) return {};
        vp.setCamera([0, 3.2, 5.8], [0, 0.9, 0]);
        addBench(vp, 6.2, 2.8, 0);
        const root = new THREE.Group();
        vp.simRoot.add(root);

        // Full electrical distribution enclosure
        const box = new THREE.Mesh(vp.track(new THREE.BoxGeometry(1.65, 1.52, 0.58)), pbrMat(vp, 'castIron'));
        box.position.set(-1.5, 0.78, 0);
        box.castShadow = true;
        addContactAO(vp, root, -1.5, 0.004, 0, 1.95, 0.88);
        const backPlate = new THREE.Mesh(vp.track(new THREE.BoxGeometry(1.42, 1.28, 0.04)), pbrMat(vp, 'steel'));
        backPlate.position.set(-1.5, 0.78, 0.28);
        const busbar = new THREE.Mesh(vp.track(new THREE.BoxGeometry(1.24, 0.07, 0.04)), pbrMat(vp, 'copper'));
        busbar.position.set(-1.5, 1.24, 0.32);
        const dinRail = new THREE.Mesh(vp.track(new THREE.BoxGeometry(1.24, 0.14, 0.04)), pbrMat(vp, 'steel'));
        dinRail.position.set(-1.5, 0.85, 0.31);
        const breakerBody = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.46, 0.62, 0.22)), pbrMat(vp, 'ceramic'));
        breakerBody.position.set(-1.5, 0.85, 0.38);
        const fuseCartridge = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.085, 0.085, 0.42, 16)), pbrMat(vp, 'glass'));
        fuseCartridge.position.set(-1.05, 0.85, 0.36);
        const fuseWire = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.014, 0.014, 0.36, 8)), pbrMat(vp, 'copper'));
        fuseWire.position.set(-1.05, 0.85, 0.36);
        const coverDoor = new THREE.Mesh(vp.track(new THREE.BoxGeometry(1.46, 1.32, 0.03)), pbrMat(vp, 'glass'));
        coverDoor.position.set(-1.5, 0.78, 0.50);

        const lever = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.18, 0.42, 0.16)), pbrMat(vp, 'brass'));
        lever.position.set(-1.5, 0.88, 0.56);
        const statusLight = new THREE.Mesh(vp.track(new THREE.SphereGeometry(0.15, 16, 14)), pbrMat(vp, 'glow', 0x10b981));
        statusLight.position.set(-1.5, 1.72, 0);
        const ammeter = addDialGauge(vp, root, -2.02, 0.85, 0.32, 0.20, 0);
        addBindingPostPair(vp, root, -1.72, -1.28, 0.04, 0.34);

        // Grounded steel appliance chassis + earthing rod
        const chassis = new THREE.Mesh(vp.track(new THREE.BoxGeometry(1.45, 1.3, 1.15)), pbrMat(vp, 'steel'));
        chassis.position.set(1.1, 0.68, 0);
        chassis.castShadow = true;
        addContactAO(vp, root, 1.1, 0.004, 0, 1.8, 1.5);
        const chassisScreen = new THREE.Mesh(vp.track(new THREE.PlaneGeometry(0.75, 0.42)), pbrMat(vp, 'labScreen'));
        chassisScreen.position.set(1.1, 0.92, 0.58);
        const gStake = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.05, 0.04, 0.26, 12)), pbrMat(vp, 'copper'));
        gStake.position.set(2.55, 0.13, 0);
        const gWire = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.035, 0.035, 1.2, 10)), customMat(vp, { color: 0x22c55e, roughness: 0.4 }));
        gWire.rotation.z = Math.PI / 2.6;
        gWire.position.set(2.15, 0.26, 0);

        addJumperCable(vp, root, [-1.72, 0.14, 0.34], [0.45, 0.32, 0.35], 0.20, 0xef4444);
        addJumperCable(vp, root, [-1.28, 0.14, 0.34], [0.45, 0.32, -0.35], 0.24, 0x1e293b);

        root.add(box, backPlate, busbar, dinRail, breakerBody, fuseCartridge, fuseWire, coverDoor, lever, chassis, chassisScreen, gStake, gWire, statusLight);
        return { root, lever, gWire, statusLight, chassis, ammeterNeedle: ammeter.needle };
      },
      update3D(vp, ctx, st) {
        if (!ctx?.lever) return;
        if (isRCD) {
          const fault = Number(st.fault) === 1;
          const ground = Number(st.ground) === 1;
          const rcd = Number(st.rcd) === 1;
          const groundConductance = ground ? 1 / 4 : 0;
          const conductance = groundConductance + 1 / Math.max(200, Number(st.R_body || 1000));
          const leak = fault ? 220 * conductance / (1 + 10 * conductance) : 0;
          const tripped = rcd && leak >= 0.03;
          ctx.gWire.visible = ground;
          ctx.lever.rotation.x = tripped ? 0.65 : -0.35;
          ctx.statusLight.material.color.setHex(tripped ? 0x10b981 : fault ? 0xef4444 : 0x10b981);
          ctx.statusLight.material.emissive.setHex(tripped ? 0x10b981 : fault ? 0xef4444 : 0x10b981);
          if (ctx.ammeterNeedle) {
            const actualLeak = tripped ? 0 : leak;
            ctx.ammeterNeedle.rotation.z = clamp(1.1 - actualLeak * 12, -1.2, 1.1);
          }
        } else {
          const Itot = (Number(st.oven || 0) + Number(st.iron || 0) + Number(st.kettle || 0)) / 220 + (Number(st.shortCircuit) === 1 ? 120 : 0);
          const fuseLimit = Math.max(6, Number(st.I_fuse || 16));
          const tripped = Itot > fuseLimit;
          ctx.lever.rotation.x = tripped ? 0.7 : -0.35;
          ctx.statusLight.material.color.setHex(tripped ? 0xef4444 : 0x10b981);
          ctx.statusLight.material.emissive.setHex(tripped ? 0xef4444 : 0x10b981);
          if (ctx.ammeterNeedle) {
            const actualCurrent = tripped ? 0 : Itot;
            ctx.ammeterNeedle.rotation.z = clamp(1.1 - (actualCurrent / fuseLimit) * 1.4, -1.25, 1.1);
          }
        }
      },
      render3D(vp, ctx, st) { return this.update3D(vp, ctx, st); }
    };
  }

  // ── FİZ.10.3.3 / 10.3.2 / 10.3.4: Elektrik Devresi, Dirençler & Elektrolit ──
  if (code === 'FİZ.10.3.3' || code === 'FİZ.10.3.2' || code === 'FİZ.10.3.4') {
    return {
      setup3D(vp) {
        const THREE = vp.THREE;
        if (!THREE) return {};
        vp.setCamera([0.1, 3.9, 5.2], [0.0, 0.28, 0.1]);
        addBench(vp, 6.6, 3.4, 0);
        const root = new THREE.Group();
        vp.simRoot.add(root);

        const yW = 0.30;
        // Güç kaynağı (sol tarafta, ön yüzünde + kırmızı ve - siyah klemensler)
        addLabPowerSupply(vp, root, -2.32, 0, 0.0, 0.38);

        const wireMat = pbrMat(vp, 'copper');
        const jointMat = pbrMat(vp, 'brass');
        const redPostMat = customMat(vp, { color: 0xdc2626, roughness: 0.35, metalness: 0.25 });
        const blkPostMat = customMat(vp, { color: 0x1e293b, roughness: 0.4, metalness: 0.25 });

        const addPost = (x, z, mat = jointMat, h = yW) => {
          const post = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.055, 0.068, h, 14)), mat);
          post.position.set(x, h * 0.5, z);
          const cap = new THREE.Mesh(vp.track(new THREE.SphereGeometry(0.062, 12, 10)), jointMat);
          cap.position.set(x, h, z);
          root.add(post, cap);
        };
        // Kaynak çıkış terminalleri (+ üst/arka, - alt/ön)
        addPost(-1.85, -0.55, redPostMat, yW);
        addPost(-1.85, 0.55, blkPostMat, yW);
        // Kaynak gövdesinden terminallere bağlantı kabloları
        const addWireSeg = (parent, a, b, radius = 0.028, mat = wireMat) => {
          const vA = new THREE.Vector3(a[0], a[1], a[2]);
          const vB = new THREE.Vector3(b[0], b[1], b[2]);
          const dir = new THREE.Vector3().subVectors(vB, vA);
          const len = dir.length();
          if (len < 1e-4) return;
          const cyl = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(radius, radius, len, 10)), mat);
          cyl.position.copy(vA).add(vB).multiplyScalar(0.5);
          cyl.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
          parent.add(cyl);
        };
        const addNode = (parent, x, z, r = 0.048) => {
          const s = new THREE.Mesh(vp.track(new THREE.SphereGeometry(r, 12, 10)), jointMat);
          s.position.set(x, yW, z);
          parent.add(s);
        };
        const buildWirePath = (parent, pts, mat = wireMat) => {
          for (let i = 0; i < pts.length - 1; i++) {
            addWireSeg(parent, [pts[i][0], yW, pts[i][1]], [pts[i + 1][0], yW, pts[i + 1][1]], 0.028, mat);
            if (i > 0) addNode(parent, pts[i][0], pts[i][1], 0.042);
          }
        };

        // Güç kaynağı kutusundan + ve - klemenslere sabit köprü
        addWireSeg(root, [-2.02, yW, -0.32], [-1.85, yW, -0.55], 0.03, redPostMat);
        addWireSeg(root, [-2.02, yW, 0.32], [-1.85, yW, 0.55], 0.03, blkPostMat);

        // 3 Direnç gövdesi (her biri tel ekseni y = yW üzerinde hizalı)
        const rColors = [0xef4444, 0x10b981, 0x06b6d4];
        const rMats = rColors.map((col) => {
          const g = new THREE.Group();
          // Yalıtkan destek ayakları (masa üstüne basan)
          const footL = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.032, 0.045, yW - 0.04, 10)), pbrMat(vp, 'rubber'));
          footL.position.set(-0.34, -(yW * 0.5) + 0.02, 0);
          const footR = footL.clone();
          footR.position.x = 0.34;
          const body = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.13, 0.13, 0.64, 18)), pbrMat(vp, 'ceramic'));
          body.rotation.z = Math.PI / 2;
          const capL = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.148, 0.148, 0.09, 18)), jointMat);
          capL.rotation.z = Math.PI / 2;
          capL.position.x = -0.32;
          const capR = capL.clone();
          capR.position.x = 0.32;
          const band = new THREE.Mesh(
            vp.track(new THREE.CylinderGeometry(0.136, 0.136, 0.15, 18)),
            customMat(vp, { color: col, emissive: col, emissiveIntensity: 0.28, roughness: 0.3 })
          );
          band.rotation.z = Math.PI / 2;
          g.add(footL, footR, body, capL, capR, band);
          g.position.set(0, yW, 0);
          root.add(g);
          return g;
        });

        // Elektrolit cam haznesi (yalnızca FİZ.10.3.2 elektrolit modunda görünür)
        const elecCell = new THREE.Mesh(
          vp.track(new THREE.BoxGeometry(1.55, 0.42, 0.56)),
          pbrMat(vp, 'glass')
        );
        elecCell.position.set(0.15, yW, -0.55);
        elecCell.visible = false;
        root.add(elecCell);

        // Topoloji kablo grupları — her bağlantı türünde tam kapalı ve dirençlere doğrudan bağlı yollar
        const paths = {
          series: [
            [[-1.85, -0.55], [2.05, -0.55], [2.05, 0.55], [-1.85, 0.55]]
          ],
          parallel: [
            [[-1.85, -0.55], [-0.95, -0.55], [-0.95, -0.82], [1.45, -0.82], [1.45, 0.82], [1.45, 1.12], [-1.85, 1.12], [-1.85, 0.55]],
            [[-1.85, -0.55], [-0.95, -0.55], [-0.95, 0.0], [1.45, 0.0], [1.45, 0.82], [1.45, 1.12], [-1.85, 1.12], [-1.85, 0.55]],
            [[-1.85, -0.55], [-0.95, -0.55], [-0.95, 0.82], [1.45, 0.82], [1.45, 1.12], [-1.85, 1.12], [-1.85, 0.55]]
          ],
          mixed: [
            [[-1.85, -0.55], [-1.52, -0.55], [-1.52, 0.0], [-0.05, 0.0], [-0.05, -0.62], [1.85, -0.62], [1.85, 0.62], [1.85, 1.02], [-1.85, 1.02], [-1.85, 0.55]],
            [[-1.85, -0.55], [-1.52, -0.55], [-1.52, 0.0], [-0.05, 0.0], [-0.05, 0.62], [1.85, 0.62], [1.85, 1.02], [-1.85, 1.02], [-1.85, 0.55]]
          ]
        };

        const wireGroups = {
          series: new THREE.Group(),
          parallel: new THREE.Group(),
          mixed: new THREE.Group()
        };

        // Seri kablo ağı (tek temiz dikdörtgen döngü)
        buildWirePath(wireGroups.series, paths.series[0]);

        // Paralel kablo ağı (sol dağıtım barası + 3 paralel kol + sağ toplayıcı bara + alt dönüş)
        buildWirePath(wireGroups.parallel, [[-1.85, -0.55], [-0.95, -0.55]]);
        buildWirePath(wireGroups.parallel, [[-0.95, -0.82], [-0.95, 0.82]]);
        buildWirePath(wireGroups.parallel, [[-0.95, -0.82], [1.45, -0.82]]);
        buildWirePath(wireGroups.parallel, [[-0.95, 0.0], [1.45, 0.0]]);
        buildWirePath(wireGroups.parallel, [[-0.95, 0.82], [1.45, 0.82]]);
        buildWirePath(wireGroups.parallel, [[1.45, -0.82], [1.45, 1.12], [-1.85, 1.12], [-1.85, 0.55]]);
        [[-0.95, -0.55], [-0.95, -0.82], [-0.95, 0.0], [-0.95, 0.82], [1.45, -0.82], [1.45, 0.0], [1.45, 0.82]].forEach(([nx, nz]) => addNode(wireGroups.parallel, nx, nz, 0.052));

        // Karışık kablo ağı (R1 seri + R2 || R3 paralel + alt dönüş)
        buildWirePath(wireGroups.mixed, [[-1.85, -0.55], [-1.52, -0.55], [-1.52, 0.0], [-0.05, 0.0]]);
        buildWirePath(wireGroups.mixed, [[-0.05, -0.62], [-0.05, 0.62]]);
        buildWirePath(wireGroups.mixed, [[-0.05, -0.62], [1.85, -0.62]]);
        buildWirePath(wireGroups.mixed, [[-0.05, 0.62], [1.85, 0.62]]);
        buildWirePath(wireGroups.mixed, [[1.85, -0.62], [1.85, 1.02], [-1.85, 1.02], [-1.85, 0.55]]);
        [[-0.05, 0.0], [-0.05, -0.62], [-0.05, 0.62], [1.85, -0.62], [1.85, 0.62]].forEach(([nx, nz]) => addNode(wireGroups.mixed, nx, nz, 0.052));

        root.add(wireGroups.series, wireGroups.parallel, wireGroups.mixed);

        // Yük taşıyıcı küreleri (18 adet — paralel ve karışık kollara dengeli dağılır, daima tel ekseni üstünde)
        const carriers = Array.from({ length: 18 }, (_, idx) => {
          const sp = new THREE.Mesh(
            vp.track(new THREE.SphereGeometry(0.052, 10, 8)),
            pbrMat(vp, 'glow', idx % 2 === 0 ? 0x38bdf8 : 0xfef08a)
          );
          root.add(sp);
          return sp;
        });

        // Çoklu doğru boyunca [0,1] parametresinden kesin tel noktası örnekleme
        const samplePath = (pts, u) => {
          let total = 0;
          const segs = [];
          for (let i = 0; i < pts.length - 1; i++) {
            const dx = pts[i + 1][0] - pts[i][0];
            const dz = pts[i + 1][1] - pts[i][1];
            const len = Math.hypot(dx, dz);
            segs.push(len);
            total += len;
          }
          let d = (((u % 1) + 1) % 1) * total;
          for (let i = 0; i < segs.length; i++) {
            if (d <= segs[i] || i === segs.length - 1) {
              const frac = segs[i] > 1e-6 ? clamp(d / segs[i], 0, 1) : 0;
              return [
                lerp(pts[i][0], pts[i + 1][0], frac),
                lerp(pts[i][1], pts[i + 1][1], frac)
              ];
            }
            d -= segs[i];
          }
          return pts[0];
        };

        return { root, rMats, carriers, wireGroups, paths, samplePath, elecCell, yW };
      },
      update3D(vp, ctx, st) {
        if (!ctx?.rMats) return;
        const t = Number(st.t || 0);
        const conn = code === 'FİZ.10.3.4' ? (st.conn || 'mixed') : 'series';
        const showsChargeCarriers = code === 'FİZ.10.3.2';
        const isElec = showsChargeCarriers && st.medium === 'electrolyte';
        const yW = ctx.yW || 0.30;

        ctx.wireGroups.series.visible = conn === 'series';
        ctx.wireGroups.parallel.visible = conn === 'parallel';
        ctx.wireGroups.mixed.visible = conn === 'mixed';
        if (ctx.elecCell) ctx.elecCell.visible = isElec;

        // Dirençleri aktif topolojideki kendi kablo eksenine birebir oturt
        ctx.rMats.forEach((m, i) => {
          if (code !== 'FİZ.10.3.4') {
            m.visible = i === 0 && !isElec;
            m.position.set(0.10, yW, -0.55);
          } else {
            m.visible = true;
            if (conn === 'parallel') {
              const zPos = [-0.82, 0.0, 0.82][i];
              m.position.set(0.25, yW, zPos);
            } else if (conn === 'mixed') {
              if (i === 0) m.position.set(-0.78, yW, 0.0);
              else if (i === 1) m.position.set(0.90, yW, -0.62);
              else m.position.set(0.90, yW, 0.62);
            } else {
              m.position.set(-0.85 + i * 0.98, yW, -0.55);
            }
          }
        });

        // Eşdeğer dirence göre gerçekçi sürüklenme hızı
        const V = Number(st.V || 12);
        const R1 = Math.max(1, Number(st.R1 || st.R || 6));
        const R2 = Math.max(1, Number(st.R2 || 6));
        const R3 = Math.max(1, Number(st.R3 || 12));
        let Req = R1;
        if (code === 'FİZ.10.3.4') {
          if (conn === 'series') Req = R1 + R2 + R3;
          else if (conn === 'parallel') Req = 1 / (1 / R1 + 1 / R2 + 1 / R3);
          else Req = R1 + (R2 * R3) / (R2 + R3);
        }
        const I = V / Math.max(0.5, Req);
        const activePaths = ctx.paths[conn] || ctx.paths.series;

        ctx.carriers.forEach((c, idx) => {
          const branchIdx = idx % activePaths.length;
          const slotInBranch = Math.floor(idx / activePaths.length);
          const countInBranch = Math.ceil(ctx.carriers.length / activePaths.length);
          let branchI = I;
          if (code === 'FİZ.10.3.4' && conn === 'parallel') {
            branchI = V / [R1, R2, R3][branchIdx];
          } else if (code === 'FİZ.10.3.4' && conn === 'mixed') {
            branchI = I * (branchIdx === 0 ? R3 / (R2 + R3) : R2 / (R2 + R3));
          }
          const spd = clamp(branchI * 0.09, 0.08, 0.85);
          const isElectronOrAnion = showsChargeCarriers && (!isElec || idx % 2 === 1);
          const dir = isElectronOrAnion ? -1 : 1;
          const u = ((t * spd * dir + slotInBranch / countInBranch) % 1 + 1) % 1;
          const [x, z] = ctx.samplePath(activePaths[branchIdx], u);
          c.position.set(x, yW, z);
          const hex = isElec ? (dir > 0 ? 0xf59e0b : 0x3b82f6) : 0x38bdf8;
          c.material.color.setHex(hex);
          if (c.material.emissive) c.material.emissive.setHex(hex);
        });
      },
      render3D(vp, ctx, st) { return this.update3D(vp, ctx, st); }
    };
  }

  // ── FİZ.10.4.3 / 10.4.4 / 10.4.5: Dalgalar, Yay Atması & Su Kırılması ──
  if (code === 'FİZ.10.4.3' || code === 'FİZ.10.4.4' || code === 'FİZ.10.4.5') {
    return {
      setup3D(vp) {
        const THREE = vp.THREE;
        if (!THREE) return {};
        vp.setCamera([0, 3.8, 5.6], [0, 0.6, 0]);
        addBench(vp, 6.8, 2.8, 0);
        const root = new THREE.Group();
        vp.simRoot.add(root);

        if (code === 'FİZ.10.4.5') {
          const tankBase = new THREE.Mesh(vp.track(new THREE.BoxGeometry(5.36, 0.08, 2.56)), pbrMat(vp, 'castIron'));
          tankBase.position.y = 0.04;
          addContactAO(vp, root, 0, 0.004, 0, 5.6, 2.8);
          const tank = new THREE.Mesh(vp.track(new THREE.BoxGeometry(5.2, 0.6, 2.4)), pbrMat(vp, 'glass'));
          tank.position.y = 0.36;
          const shallowStep = new THREE.Mesh(vp.track(new THREE.BoxGeometry(2.5, 1, 2.3)), pbrMat(vp, 'steel', 0x64748b));
          shallowStep.position.set(1.3, 0.20, 0);
          const paddleBar = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.12, 0.16, 2.2)), pbrMat(vp, 'brass'));
          paddleBar.position.set(-2.45, 0.56, 0);
          const geo = vp.track(new THREE.PlaneGeometry(5.0, 2.2, 112, 42));
          geo.rotateX(-Math.PI / 2);
          geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(geo.attributes.position.count * 3), 3));
          const wave = new THREE.Mesh(geo, vp.track(new THREE.MeshBasicMaterial({
            vertexColors: true, toneMapped: false, transparent: true, opacity: 0.94, side: THREE.DoubleSide
          })));
          const colors = [0x1e6290, 0x18777e, 0xbfecf2].map(hex => new THREE.Color(hex));
          wave.position.y = 0.49;
          root.add(tankBase, tank, shallowStep, paddleBar, wave);
          return { root, geo, shallowStep, colors };
        }

        const beadGeo = vp.track(new THREE.SphereGeometry(0.058, 12, 10));
        const makeBeads = (count, color, trackCenter = false) => {
          const material = pbrMat(vp, 'glow', color);
          const tracked = trackCenter ? pbrMat(vp, 'glow', 0xef4444) : material;
          return Array.from({ length: count }, (_, i) => {
            const bead = new THREE.Mesh(beadGeo, i === Math.floor(count / 2) ? tracked : material);
            root.add(bead);
            return bead;
          });
        };
        addRetortStand(vp, root, -3.25, 0, 0, 1.45, 1);
        const end = addRetortStand(vp, root, 3.05, 0, 0, 1.45, -1);
        if (code === 'FİZ.10.4.4') {
          return { root, end, leftBeads: makeBeads(31, 0x22d3ee), rightBeads: makeBeads(30, 0xfb923c) };
        }
        return {
          root,
          transverse: makeBeads(31, 0x22d3ee, true),
          longitudinal: makeBeads(37, 0x34d399, true)
        };
      },
      update3D(vp, ctx, st) {
        if (code === 'FİZ.10.4.5' && ctx?.geo) {
          const { position: pos, color } = ctx.geo.attributes;
          const [deep, shallow, crest] = ctx.colors;
          const key = [st.f, st.h1, st.h2, st.theta1].join('|');
          if (ctx.waterKey !== key) {
            ctx.waterKey = key;
            const { lam1, lam2, th1: theta, isTIR, radR } = waterWaveRefraction(st);
            const physicalK1 = 2 * Math.PI / lam1;
            const physicalK2 = 2 * Math.PI / lam2;
            const visualScale = Math.min(0.75, 7.0 / Math.max(physicalK1, physicalK2));
            const k1 = physicalK1 * visualScale;
            const k2 = physicalK2 * visualScale;
            const lateral = k1 * Math.sin(theta);
            ctx.surface = {
              incidentX: k1 * Math.cos(theta), lateral,
              transmittedX: isTIR ? 0 : k2 * Math.cos(radR),
              decay: isTIR ? Math.sqrt(Math.max(0, lateral ** 2 - k2 ** 2)) : 0,
              reflected: isTIR
            };
            const height = 0.39 * Math.abs(st.h1 - st.h2) / Math.max(st.h1, st.h2);
            ctx.shallowStep.visible = height > 0.001;
            ctx.shallowStep.scale.y = Math.max(0.001, height);
            ctx.shallowStep.position.set(st.h1 > st.h2 ? 1.25 : -1.25, 0.08 + height / 2, 0);
          }
          const { incidentX, lateral, transmittedX, decay, reflected } = ctx.surface;
          // Match the crest lines in the top-down pane at the interface.
          const phase = 2 * Math.PI * (st.phase % 1);
          for (let i = 0; i < pos.count; i++) {
            const x = pos.getX(i);
            const alongEdge = lateral * pos.getZ(i) - phase;
            let y;
            if (x < 0) {
              y = 0.055 * Math.cos(incidentX * x + alongEdge);
              if (reflected) y += 0.055 * Math.cos(-incidentX * x + alongEdge);
            } else {
              y = reflected
                ? 0.11 * Math.exp(-decay * x) * Math.cos(alongEdge)
                : 0.055 * Math.cos(transmittedX * x + alongEdge);
            }
            pos.setY(i, y);
            const base = x < 0 ? deep : shallow;
            const light = clamp(0.12 + 0.68 * (0.5 + y / 0.22) ** 2, 0, 0.95);
            color.setXYZ(i, lerp(base.r, crest.r, light), lerp(base.g, crest.g, light), lerp(base.b, crest.b, light));
          }
          pos.needsUpdate = true;
          color.needsUpdate = true;
          return;
        }
        if (code === 'FİZ.10.4.4' && ctx?.leftBeads) {
          const { xBnd, isJunction, evalY } = stringPulse(st);
          const scale = 3 / 9.4;
          ctx.end.position.x = isJunction ? 3.05 : xBnd * scale;
          const bedHeight = 0.80;
          const arrange = (beads, from, to, visible) => {
            beads.forEach((bead, index) => {
              const x = lerp(from, to, index / (beads.length - 1));
              bead.position.set(x * scale, bedHeight + 0.30 * evalY(x), 0);
              bead.visible = visible;
            });
          };
          arrange(ctx.leftBeads, -9.4, xBnd, true);
          arrange(ctx.rightBeads, xBnd + 9.4 / ctx.rightBeads.length, 9.4, isJunction);
          return;
        }
        if (!ctx?.transverse) return;
        const k = 2 * Math.PI / st.lambda;
        const phase = 2 * Math.PI * st.f * st.simT;
        const scale = 3 / 9.4;
        const displacement = (x) => st.A * Math.sin(k * x - phase);
        ctx.transverse.forEach((bead, i, beads) => {
          const x = lerp(-9, 9.4, i / (beads.length - 1));
          bead.position.set(x * scale, 0.84 + 1.35 * displacement(x) * scale, -0.55);
        });
        ctx.longitudinal.forEach((bead, i, beads) => {
          const x = lerp(-9, 9.4, i / (beads.length - 1));
          bead.position.set((x + 0.44 * displacement(x)) * scale, 0.67, 0.62);
        });
      },
      render3D(vp, ctx, st) { return this.update3D(vp, ctx, st); }
    };
  }

  // ── FİZ.10.4.6: Bina Rezonansı ve Taban İzolatörü (3 Farklı Yükseklikte Bina + Sarsma Tablası) ──
  if (code === 'FİZ.10.4.6') {
    return {
      setup3D(vp) {
        const THREE = vp.THREE;
        if (!THREE) return {};
        vp.setCamera([3.2, 3.4, 6.2], [0, 1.3, 0]);
        addBench(vp, 6.4, 2.8, 0);
        const root = new THREE.Group();
        vp.simRoot.add(root);

        const shakeTable = new THREE.Group();
        const motorBase = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.95, 0.42, 0.95)), pbrMat(vp, 'castIron'));
        motorBase.position.set(-3.15, 0.21, 0);
        addContactAO(vp, root, -3.15, 0.004, 0, 1.25, 1.25);
        const camWheel = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.32, 0.32, 0.14, 24)), pbrMat(vp, 'brass'));
        camWheel.rotation.x = Math.PI / 2;
        camWheel.position.set(-3.15, 0.26, 0.52);
        const pushRod = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.035, 0.035, 0.85, 12)), pbrMat(vp, 'steel'));
        pushRod.rotation.z = Math.PI / 2;
        pushRod.position.set(-2.65, 0.16, 0);
        const plate = new THREE.Mesh(vp.track(new THREE.BoxGeometry(5.2, 0.16, 1.9)), pbrMat(vp, 'darkSteel'));
        plate.position.y = 0.12;
        plate.castShadow = true;
        plate.receiveShadow = true;
        const plateRail = new THREE.Mesh(vp.track(new THREE.BoxGeometry(5.0, 0.02, 0.12)), pbrMat(vp, 'ruler'));
        plateRail.position.set(0, 0.21, 0.82);
        addContactAO(vp, shakeTable, 0, 0.004, 0, 5.5, 2.1);
        shakeTable.add(plate, plateRail);

        const buildings = [
          { x: -1.65, h: 0.95, col: 0x38bdf8, f0: 3.4 },
          { x: 0, h: 1.75, col: 0x10b981, f0: 2.0 },
          { x: 1.65, h: 2.55, col: 0xf59e0b, f0: 1.1 }
        ].map((b) => {
          const bGrp = addResonanceBuilding(vp, shakeTable, b.x, 0.22, 0, b.h, 0.78, 0.78, b.col);
          const springBase = makeHelixSpring(vp, 4, 0.24, 0.026, 0x22c55e);
          springBase.scale.set(1, 0.26, 1);
          springBase.position.set(b.x, 0.22, 0);
          shakeTable.add(springBase);
          return { bGrp, f0: b.f0, springBase };
        });

        root.add(motorBase, camWheel, pushRod, shakeTable);
        return { root, shakeTable, camWheel, buildings };
      },
      update3D(vp, ctx, st) {
        if (!ctx?.shakeTable) return;
        const t = Number(st.t || 0);
        const fg = st.fGround || 2.0;
        const amp = clamp((Number(st.A0 || 0.08)) * 2.2, 0.03, 0.34);
        const hasIso = Number(st.isolator) === 1;
        const gx = Math.sin(2 * Math.PI * fg * t) * amp;
        ctx.shakeTable.position.x = gx;
        if (ctx.camWheel) ctx.camWheel.rotation.y = 2 * Math.PI * fg * t;
        ctx.buildings.forEach((b) => {
          b.springBase.visible = hasIso;
          const resGain = 1 / Math.max(0.18, Math.abs(fg - b.f0) + 0.18);
          const sway = gx * (hasIso ? 0.22 : clamp(resGain * 0.45, 0.4, 2.2));
          b.bGrp.rotation.z = -sway * 0.28;
        });
      },
      render3D(vp, ctx, st) { return this.update3D(vp, ctx, st); }
    };
  }

  // ── FİZ.10.4.7: Deprem Dalgaları ve Sismograf ──
  const sourceX = -2.22;
  const surfaceY = 1.10;
  const kmScale = 0.024;
  const sectionZ = 1.32;
  const waveSegments = 96;

  function drawWavefront(wave, radius, sourceY) {
    const { geometry } = wave;
    const pos = geometry.attributes.position;
    let count = 0;
    const insideSection = (x, y) => x >= -2.8 && x <= 2.8 && y >= 0.11 && y <= surfaceY;
    for (let i = 0; radius > 0 && i < waveSegments; i++) {
      const a = i * 2 * Math.PI / waveSegments;
      const b = (i + 1) * 2 * Math.PI / waveSegments;
      const x1 = sourceX + radius * Math.cos(a);
      const y1 = sourceY + radius * Math.sin(a);
      const x2 = sourceX + radius * Math.cos(b);
      const y2 = sourceY + radius * Math.sin(b);
      if (!insideSection(x1, y1) || !insideSection(x2, y2)) continue;
      pos.setXYZ(count++, x1, y1, sectionZ + 0.02);
      pos.setXYZ(count++, x2, y2, sectionZ + 0.02);
    }
    geometry.setDrawRange(0, count);
    pos.needsUpdate = true;
  }

  return {
    setup3D(vp) {
      const THREE = vp.THREE;
      if (!THREE) return {};
      vp.setCamera([3.6, 3.6, 5.8], [0, 0.6, 0]);
      addBench(vp, 6.4, 3.2, 0);
      const root = new THREE.Group();
      vp.simRoot.add(root);

      const bedrock = new THREE.Mesh(vp.track(new THREE.BoxGeometry(5.72, 0.12, 2.72)), pbrMat(vp, 'castIron'));
      bedrock.position.y = 0.06;
      const crust = new THREE.Mesh(vp.track(new THREE.BoxGeometry(5.6, 0.98, 2.6)), customMat(vp, { color: 0x334155, roughness: 0.72 }));
      crust.position.y = surfaceY - 0.49;
      addContactAO(vp, root, 0, 0.004, 0, 6.0, 2.9);

      const hypo = new THREE.Mesh(vp.track(new THREE.SphereGeometry(0.064, 16, 12)), pbrMat(vp, 'glow', 0xf59e0b));
      const makeWavefront = (color) => {
        const geo = vp.track(new THREE.BufferGeometry());
        geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(waveSegments * 6), 3));
        const wave = new THREE.LineSegments(geo, vp.track(new THREE.LineBasicMaterial({ color })));
        wave.frustumCulled = false;
        return wave;
      };
      const waveP = makeWavefront(0x22d3ee);
      const waveS = makeWavefront(0xf87171);

      // Mechanical drum seismograph station
      const station = new THREE.Group();
      const sBase = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.76, 0.08, 0.64)), pbrMat(vp, 'castIron'));
      const drum = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.18, 0.18, 0.42, 22)), pbrMat(vp, 'ceramic'));
      drum.rotation.z = Math.PI / 2;
      drum.position.set(0.08, 0.22, 0.10);
      const pillar = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.04, 0.05, 0.52, 14)), pbrMat(vp, 'brass'));
      pillar.position.set(-0.24, 0.30, -0.14);
      const pendMass = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.10, 0.10, 0.14, 16)), pbrMat(vp, 'brass'));
      pendMass.position.set(0.02, 0.36, -0.12);
      const stylus = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.02, 0.02, 0.28)), pbrMat(vp, 'steel'));
      stylus.position.set(0.02, 0.36, 0);
      addDialGauge(vp, station, -0.24, 0.48, 0.14, 0.15, 0);
      station.add(sBase, drum, pillar, pendMass, stylus);
      root.add(bedrock, crust, hypo, waveP, waveS, station);
      return { root, hypo, waveP, waveS, station };
    },
    update3D(vp, ctx, st) {
      if (!ctx?.waveP) return;
      const { tP, tS } = seismicTravel(st);
      const shaking = seismicSignalAt(st.simT, tP, tS);
      const sourceY = surfaceY - st.depth * kmScale;
      ctx.hypo.position.set(sourceX, sourceY, sectionZ);
      drawWavefront(ctx.waveP, st.vP * st.simT * kmScale, sourceY);
      drawWavefront(ctx.waveS, st.vS * st.simT * kmScale, sourceY);
      ctx.station.position.set(sourceX + st.dist * kmScale + 0.035 * shaking, surfaceY, 1.03);
    },
    render3D(vp, ctx, st) { return this.update3D(vp, ctx, st); }
  };
}
