/**
 * Bespoke, 100% Content-Matched 3D Apparatus Rigs — 9. Sınıf (19 non-native codes)
 */
import { CONST, liquidHeating, solveWaterPhase, calorimeter, barometerColumn, fmt } from './math.js';
import {
  clamp, lerp, deg2rad, pbrMat, customMat, addBench,
  makeHelixSpring, makeWheel3D, addBeakerWithFluid, addContactAO,
  addRetortStand, addOpticalPost, addInsulatedPedestal, addNucleonCluster,
  addDialGauge, addCalibratedMass, addLabPowerSupply, addJumperCable,
  addOpticalLantern, addBindingPostPair, makeDragKnob, addInstrumentDisplay
} from './rigs3d_helpers.js';

/** Machined anodized aluminum & steel optical/dynamics track rail with ruler scale and end-stops */
function makeTrackRail(vp, root, len = 6.8, width = 0.96, yBot = 0) {
  const THREE = vp.THREE;
  const grp = new THREE.Group();
  const base = new THREE.Mesh(vp.track(new THREE.BoxGeometry(len, 0.08, width)), pbrMat(vp, 'castIron'));
  base.position.y = 0.04;
  base.castShadow = true;
  base.receiveShadow = true;
  grp.add(base);

  const railGeo = vp.track(new THREE.BoxGeometry(len - 0.08, 0.035, 0.07));
  const railMat = pbrMat(vp, 'steel');
  [-width * 0.32, width * 0.32].forEach((rz) => {
    const r = new THREE.Mesh(railGeo, railMat);
    r.position.set(0, 0.095, rz);
    r.castShadow = true;
    grp.add(r);
  });

  const ruler = new THREE.Mesh(vp.track(new THREE.PlaneGeometry(len - 0.24, 0.14)), pbrMat(vp, 'ruler'));
  ruler.rotation.x = -Math.PI / 2;
  ruler.position.set(0, 0.083, width * 0.41);
  grp.add(ruler);

  const stopGeo = vp.track(new THREE.BoxGeometry(0.10, 0.18, width * 0.94));
  const bumpGeo = vp.track(new THREE.CylinderGeometry(0.04, 0.04, 0.08, 12));
  bumpGeo.rotateZ(Math.PI / 2);
  [-1, 1].forEach((dir) => {
    const stop = new THREE.Mesh(stopGeo, pbrMat(vp, 'darkSteel'));
    stop.position.set(dir * (len * 0.5 - 0.05), 0.13, 0);
    stop.castShadow = true;
    const bump = new THREE.Mesh(bumpGeo, pbrMat(vp, 'brass'));
    bump.position.set(dir * (len * 0.5 - 0.12), 0.15, 0);
    grp.add(stop, bump);
  });

  addContactAO(vp, grp, 0, 0.004, 0, len * 1.04, width * 1.25);
  grp.position.y = yBot;
  root.add(grp);
  return grp;
}

/** Precision wheeled laboratory dynamics cart with 4 spoked wheels, machined chassis & brass bumpers */
function makeLabCart(vp, bodyHex = 0x2563eb, len = 1.05, h = 0.26, d = 0.62, wheelR = 0.13) {
  const THREE = vp.THREE;
  const grp = new THREE.Group();
  const bodyMat = customMat(vp, { color: bodyHex, roughness: 0.28, metalness: 0.36 });

  const chassis = new THREE.Mesh(vp.track(new THREE.BoxGeometry(len, h * 0.45, d)), pbrMat(vp, 'darkSteel'));
  chassis.position.y = wheelR + h * 0.18;
  chassis.castShadow = true;

  const upperBody = new THREE.Mesh(vp.track(new THREE.BoxGeometry(len * 0.88, h * 0.68, d * 0.86)), bodyMat);
  upperBody.position.y = wheelR + h * 0.58;
  upperBody.castShadow = true;
  upperBody.receiveShadow = true;

  const deck = new THREE.Mesh(vp.track(new THREE.BoxGeometry(len * 0.72, 0.035, d * 0.72)), pbrMat(vp, 'steel'));
  deck.position.y = wheelR + h * 0.94;

  const bumpGeo = vp.track(new THREE.CylinderGeometry(0.042, 0.042, 0.07, 14));
  bumpGeo.rotateZ(Math.PI / 2);
  [-1, 1].forEach((dir) => {
    const b = new THREE.Mesh(bumpGeo, pbrMat(vp, 'brass'));
    b.position.set(dir * (len * 0.5 + 0.03), wheelR + h * 0.22, 0);
    grp.add(b);
  });

  const wheels = [];
  const wx = len * 0.32;
  const wz = d * 0.5 + 0.025;
  [-wx, wx].forEach((x) => {
    [-wz, wz].forEach((z) => {
      const w = makeWheel3D(vp, wheelR, 0.07, 0xd4a44c);
      w.position.set(x, wheelR, z);
      grp.add(w);
      wheels.push(w);
    });
  });

  addContactAO(vp, grp, 0, 0.005, 0, len * 1.25, d * 1.35);
  grp.add(chassis, upperBody, deck);
  return { group: grp, bodyMat, wheels, wheelR };
}

/** Graduated laboratory glass thermometer on cast-iron / brass mounting collar */
function makeThermometerStem(vp, root, x, yBot, z, height = 1.65) {
  const THREE = vp.THREE;
  const grp = new THREE.Group();
  const base = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.11, 0.14, 0.06, 18)), pbrMat(vp, 'castIron'));
  base.position.y = 0.03;
  const bulb = new THREE.Mesh(vp.track(new THREE.SphereGeometry(0.095, 16, 14)), customMat(vp, { color: 0xdc2626, roughness: 0.22 }));
  bulb.position.y = 0.13;
  const scaleBack = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.18, height, 0.03)), pbrMat(vp, 'ruler'));
  scaleBack.position.set(0, 0.18 + height * 0.5, -0.04);
  const jacket = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.062, 0.062, height, 16)), pbrMat(vp, 'glass'));
  jacket.position.y = 0.18 + height * 0.5;
  const collar = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.08, 0.08, 0.06, 16)), pbrMat(vp, 'brass'));
  collar.position.y = 0.20;
  const mercury = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.032, 0.032, 1, 12)), customMat(vp, { color: 0xef4444, emissive: 0x991b1b, emissiveIntensity: 0.25, roughness: 0.2 }));
  mercury.position.y = 0.22;
  grp.add(base, bulb, scaleBack, jacket, collar);
  grp.position.set(x, yBot, z);
  root.add(grp);
  mercury.position.set(x, yBot + 0.5, z);
  root.add(mercury);
  return { group: grp, mercury };
}

export function createGrade9Rig3D(sim) {
  const code = sim?.code || '';

  // ── FİZ.9.1.1: Fizik Biliminin Doğası (0: Güneşten Harekete, 1: Yıldırım & Gök Gürültüsü, 2: Sıcak Hava Balonu) ──
  if (code === 'FİZ.9.1.1') {
    return {
      setup3D(vp) {
        const THREE = vp.THREE;
        if (!THREE) return {};
        vp.setCamera([4.4, 3.2, 6.2], [0, 1.35, 0]);
        addBench(vp, 6.4, 2.8, 0);
        const root = new THREE.Group();
        vp.simRoot.add(root);

        // Scene 0: Solar Panel -> Copper Cable -> Electric Motor Turbine (matches 2D Scene 0)
        const g0 = new THREE.Group();
        const mastBase = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.28, 0.34, 0.12, 24)), pbrMat(vp, 'castIron'));
        mastBase.position.set(1.25, 0.06, 0);
        mastBase.castShadow = true;
        addContactAO(vp, g0, 1.25, 0.004, 0, 0.85, 0.85);
        const mast = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.075, 0.12, 1.95, 20)), pbrMat(vp, 'steel'));
        mast.position.set(1.25, 1.05, 0);
        mast.castShadow = true;
        const nacelle = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.14, 0.14, 0.42, 18)), pbrMat(vp, 'darkSteel'));
        nacelle.rotation.x = Math.PI / 2;
        nacelle.position.set(1.25, 2.02, -0.05);
        const hub = new THREE.Group();
        hub.position.set(1.25, 2.02, 0.19);
        const noseCone = new THREE.Mesh(vp.track(new THREE.ConeGeometry(0.12, 0.22, 18)), pbrMat(vp, 'brass'));
        noseCone.rotation.x = Math.PI / 2;
        noseCone.position.z = 0.09;
        hub.add(noseCone);
        const bladeGeo = vp.track(new THREE.BoxGeometry(0.12, 0.95, 0.028));
        const bladeMat = pbrMat(vp, 'steel', 0xf8fafc);
        for (let i = 0; i < 3; i++) {
          const b = new THREE.Mesh(bladeGeo, bladeMat);
          b.rotation.z = (i * Math.PI * 2) / 3;
          b.position.set(-Math.sin(b.rotation.z) * 0.48, Math.cos(b.rotation.z) * 0.48, 0);
          b.castShadow = true;
          hub.add(b);
        }

        const solarBase = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.24, 0.30, 0.10, 20)), pbrMat(vp, 'castIron'));
        solarBase.position.set(-1.35, 0.05, 0);
        const solarPost = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.06, 0.07, 0.32, 16)), pbrMat(vp, 'brass'));
        solarPost.position.set(-1.35, 0.24, 0);
        addContactAO(vp, g0, -1.35, 0.004, 0, 1.35, 1.15);
        const solarMount = new THREE.Group();
        solarMount.position.set(-1.35, 0.42, 0);
        solarMount.rotation.z = -0.32;
        const solarFrame = new THREE.Mesh(vp.track(new THREE.BoxGeometry(1.66, 0.07, 1.16)), pbrMat(vp, 'darkSteel'));
        const solarMat = customMat(vp, { color: 0x1d4ed8, emissive: 0x2563eb, emissiveIntensity: 0.4, roughness: 0.18, metalness: 0.55 });
        const solar = new THREE.Mesh(vp.track(new THREE.BoxGeometry(1.56, 0.04, 1.06)), solarMat);
        solar.position.y = 0.025;
        const solarGlass = new THREE.Mesh(vp.track(new THREE.BoxGeometry(1.58, 0.015, 1.08)), pbrMat(vp, 'glass'));
        solarGlass.position.y = 0.05;
        solarMount.add(solarFrame, solar, solarGlass);
        addJumperCable(vp, g0, [-0.75, 0.12, 0.18], [1.05, 0.12, 0.18], 0.16, 0xf59e0b);
        g0.add(mastBase, mast, nacelle, hub, solarBase, solarPost, solarMount);
        root.add(g0);

        // Scene 1: Lightning & Thunder Sound Wave Propagation (matches 2D Scene 1!)
        const g1 = new THREE.Group();
        const cloudGrp = new THREE.Group();
        cloudGrp.position.set(-2.0, 2.55, 0);
        const cloudMat = customMat(vp, { color: 0x334155, roughness: 0.85, metalness: 0.05 });
        [[-0.45, 0, 0, 0.42], [0, 0.14, 0, 0.52], [0.48, -0.02, 0, 0.40], [0.15, 0.05, 0.25, 0.36]].forEach(([cx, cy, cz, cr]) => {
          const puff = new THREE.Mesh(vp.track(new THREE.SphereGeometry(cr, 18, 14)), cloudMat);
          puff.position.set(cx, cy, cz);
          cloudGrp.add(puff);
        });
        const boltMat = customMat(vp, { color: 0xfef08a, emissive: 0xfacc15, emissiveIntensity: 2.2 });
        const boltSeg1 = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.04, 0.055, 1.25, 8)), boltMat);
        boltSeg1.position.set(-2.05, 1.78, 0);
        boltSeg1.rotation.z = 0.22;
        const boltSeg2 = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.035, 0.05, 1.25, 8)), boltMat);
        boltSeg2.position.set(-1.95, 0.68, 0);
        boltSeg2.rotation.z = -0.18;
        const boltGrp = new THREE.Group();
        boltGrp.add(boltSeg1, boltSeg2);

        const soundMat = customMat(vp, { color: 0x38bdf8, emissive: 0x38bdf8, emissiveIntensity: 0.9, transparent: true, opacity: 0.78 });
        const soundRing = new THREE.Mesh(vp.track(new THREE.TorusGeometry(0.5, 0.032, 10, 48)), soundMat);
        soundRing.rotation.x = Math.PI / 2;
        soundRing.position.set(-2.0, 0.45, 0);

        const obsGrp = new THREE.Group();
        const obsBase = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.22, 0.28, 0.10, 18)), pbrMat(vp, 'castIron'));
        obsBase.position.y = 0.05;
        const obsPost = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.06, 0.07, 0.78, 14)), pbrMat(vp, 'brass'));
        obsPost.position.y = 0.46;
        const obsSensor = new THREE.Mesh(vp.track(new THREE.SphereGeometry(0.14, 16, 14)), pbrMat(vp, 'glow', 0x10b981));
        obsSensor.position.y = 0.92;
        obsGrp.add(obsBase, obsPost, obsSensor);
        obsGrp.position.set(1.8, 0, 0);
        g1.add(cloudGrp, boltGrp, soundRing, obsGrp);
        root.add(g1);

        // Scene 2: Hot Air Balloon + Burner (matches 2D Scene 2!)
        const g2 = new THREE.Group();
        const burnerBase = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.52, 0.62, 0.14, 24)), pbrMat(vp, 'castIron'));
        burnerBase.position.set(0, 0.07, 0);
        const burner = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.32, 0.38, 0.22, 20)), pbrMat(vp, 'brass'));
        burner.position.set(0, 0.22, 0);
        addContactAO(vp, g2, 0, 0.004, 0, 1.4, 1.4);
        const flameMat = customMat(vp, { color: 0xf97316, emissive: 0xf59e0b, emissiveIntensity: 1.0 });
        const flame = new THREE.Mesh(vp.track(new THREE.ConeGeometry(0.20, 0.46, 16)), flameMat);
        flame.position.set(0, 0.52, 0);
        const balloonGrp = new THREE.Group();
        const envMat = customMat(vp, { color: 0xdc2626, roughness: 0.38, metalness: 0.08 });
        const env = new THREE.Mesh(vp.track(new THREE.SphereGeometry(0.75, 28, 22)), envMat);
        env.scale.set(0.95, 1.25, 0.95);
        env.position.y = 0.92;
        env.castShadow = true;
        const crownRing = new THREE.Mesh(vp.track(new THREE.TorusGeometry(0.42, 0.025, 8, 28)), pbrMat(vp, 'brass'));
        crownRing.rotation.x = Math.PI / 2;
        crownRing.position.y = 0.28;
        const basket = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.46, 0.34, 0.46)), pbrMat(vp, 'walnut'));
        basket.position.y = -0.05;
        const basketRim = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.50, 0.05, 0.50)), pbrMat(vp, 'brass'));
        basketRim.position.y = 0.12;
        const ropeGeo = vp.track(new THREE.CylinderGeometry(0.01, 0.01, 0.36, 8));
        const ropeMat = pbrMat(vp, 'steel');
        [[-0.2, -0.2], [0.2, -0.2], [-0.2, 0.2], [0.2, 0.2]].forEach(([rx, rz]) => {
          const r = new THREE.Mesh(ropeGeo, ropeMat);
          r.position.set(rx, 0.24, rz);
          balloonGrp.add(r);
        });
        balloonGrp.add(env, crownRing, basket, basketRim);
        g2.add(burnerBase, burner, flame, balloonGrp);
        root.add(g2);

        return { root, g0, g1, g2, hub, solarMat, boltGrp, boltMat, soundRing, soundMat, obsGrp, flame, balloonGrp };
      },
      update3D(vp, ctx, st) {
        if (!ctx?.g0) return;
        const sIdx = clamp(Math.round(Number(st.sceneIdx) || 0), 0, 2);
        const t = Number(st.t || 0);
        ctx.g0.visible = sIdx === 0;
        ctx.g1.visible = sIdx === 1;
        ctx.g2.visible = sIdx === 2;
        if (sIdx === 0) {
          ctx.hub.rotation.z = -(st.rotorAng || t * 3);
          ctx.solarMat.emissiveIntensity = clamp((st.intensity || 75) / 100, 0.15, 1.2);
        } else if (sIdx === 1) {
          const distKm = clamp(Number(st.distance || 3.0), 1.0, 6.0);
          const obsX = -2 + distKm * (4.4 / 6);
          ctx.obsGrp.position.x = obsX;
          const tSound = distKm * 1000 / CONST.c_sound_air;
          const u = clamp(t / Math.max(0.1, tSound), 0, 1);
          const span = obsX - (-2.0);
          ctx.boltGrp.visible = t < 0.38 || t === 0;
          ctx.boltMat.emissiveIntensity = t < 0.38 ? 2.4 * (1 - t / 0.42) : 0.2;
          const rad = Math.max(0.18, u * span);
          ctx.soundRing.scale.setScalar(rad / 0.5);
          ctx.soundMat.opacity = clamp(0.9 - u * 0.55, 0.25, 0.9);
        } else {
          const pFrac = clamp((st.intensity || 75) / 100, 0.2, 1);
          ctx.flame.scale.setScalar(0.6 + pFrac * 0.8);
          const by = lerp(0.55, 2.35, clamp(((st.balloonY ?? -0.5) + 1.5) / 3.5, 0, 1));
          ctx.balloonGrp.position.set(0, by, 0);
        }
      },
      render3D(vp, ctx, st) { return this.update3D(vp, ctx, st); }
    };
  }

  // ── FİZ.9.1.2: Fiziğin Alt Dalları (8 Alt Dal — Her Alt Dala Özgü 3B Düzenek) ──
  if (code === 'FİZ.9.1.2') {
    return {
      setup3D(vp) {
        const THREE = vp.THREE;
        if (!THREE) return {};
        vp.setCamera([4.6, 3.1, 5.9], [0, 1.05, 0]);
        addBench(vp, 6.4, 2.8, 0);
        const root = new THREE.Group();
        vp.simRoot.add(root);

        // 0: Mekanik — Asma Köprü + Araç
        const g0 = new THREE.Group();
        const bridgeDeck = new THREE.Mesh(vp.track(new THREE.BoxGeometry(5.0, 0.14, 0.92)), pbrMat(vp, 'darkSteel'));
        bridgeDeck.position.set(0, 0.42, 0);
        bridgeDeck.castShadow = true;
        g0.add(bridgeDeck);
        [-1.55, 1.55].forEach((tx) => {
          [-0.44, 0.44].forEach((tz) => {
            const tower = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.06, 0.075, 1.65, 14)), pbrMat(vp, 'steel'));
            tower.position.set(tx, 0.85, tz);
            tower.castShadow = true;
            g0.add(tower);
          });
          const crossBeam = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.16, 0.12, 1.02)), pbrMat(vp, 'brass'));
          crossBeam.position.set(tx, 1.62, 0);
          g0.add(crossBeam);
          addContactAO(vp, g0, tx, 0.004, 0, 0.55, 1.15);
        });
        // Suspension cables
        for (let i = -3; i <= 3; i++) {
          const hx = i * 0.44;
          const cableH = 0.65 + (Math.abs(i) / 3) * 0.52;
          const hanger = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.015, 0.015, cableH, 8)), pbrMat(vp, 'emerald'));
          hanger.position.set(hx, 0.49 + cableH * 0.5, 0.42);
          g0.add(hanger);
        }
        const bridgeCart = makeLabCart(vp, 0x10b981, 0.72, 0.22, 0.44, 0.10);
        g0.add(bridgeCart.group);

        // 1: Termodinamik — Vakumlu Termos + Isıl Parçacıklar
        const g1 = new THREE.Group();
        const thermosOuter = new THREE.Mesh(
          vp.track(new THREE.CylinderGeometry(0.76, 0.76, 2.05, 28, 1, false)),
          customMat(vp, { color: 0x94a3b8, metalness: 0.55, roughness: 0.25, transparent: true, opacity: 0.36 })
        );
        thermosOuter.position.set(0, 1.05, 0);
        const thermosCap = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.56, 0.62, 0.28, 24)), pbrMat(vp, 'castIron'));
        thermosCap.position.set(0, 2.18, 0);
        const thermosCoreMat = customMat(vp, { color: 0xf97316, emissive: 0xea580c, emissiveIntensity: 0.55, roughness: 0.25 });
        const thermosCore = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.54, 0.54, 1.56, 24)), thermosCoreMat);
        thermosCore.position.set(0, 0.88, 0);
        const heatParticles = [];
        for (let i = 0; i < 10; i++) {
          const hp = new THREE.Mesh(
            vp.track(new THREE.SphereGeometry(0.065, 10, 10)),
            customMat(vp, { color: 0xfef08a, emissive: 0xf59e0b, emissiveIntensity: 0.9 })
          );
          g1.add(hp);
          heatParticles.push(hp);
        }
        addContactAO(vp, g1, 0, 0.004, 0, 1.65, 1.65);
        g1.add(thermosOuter, thermosCap, thermosCore);

        // 2: Elektromanyetizma — Manyetik Tren (Maglev)
        const g2 = new THREE.Group();
        const magTrack = makeTrackRail(vp, g2, 5.2, 0.96, 0.32);
        void magTrack;
        for (let i = -5; i <= 5; i++) {
          const coil = new THREE.Mesh(
            vp.track(new THREE.BoxGeometry(0.28, 0.08, 0.52)),
            customMat(vp, { color: i % 2 === 0 ? 0x3b82f6 : 0x06b6d4, emissive: i % 2 === 0 ? 0x1d4ed8 : 0x0891b2, emissiveIntensity: 0.45 })
          );
          coil.position.set(i * 0.45, 0.36, 0);
          g2.add(coil);
        }
        const magTrain = new THREE.Group();
        const trainBody = new THREE.Mesh(
          vp.track(new THREE.BoxGeometry(1.45, 0.36, 0.54)),
          customMat(vp, { color: 0x38bdf8, metalness: 0.45, roughness: 0.22 })
        );
        const trainNose = new THREE.Mesh(
          vp.track(new THREE.ConeGeometry(0.26, 0.48, 16)),
          customMat(vp, { color: 0xe2e8f0, metalness: 0.35, roughness: 0.2 })
        );
        trainNose.rotation.z = -Math.PI / 2;
        trainNose.position.set(0.96, 0, 0);
        const levGlowMat = customMat(vp, { color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.9, transparent: true, opacity: 0.65 });
        const levGlow = new THREE.Mesh(vp.track(new THREE.BoxGeometry(1.38, 0.05, 0.44)), levGlowMat);
        levGlow.position.set(0, -0.22, 0);
        magTrain.add(trainBody, trainNose, levGlow);
        g2.add(magTrain);

        // 3: Optik — Fiber Optik Hat + Işık Paketleri
        const g3 = new THREE.Group();
        const fiberPts = [
          new THREE.Vector3(-2.3, 0.95, 0),
          new THREE.Vector3(-1.0, 1.55, 0.35),
          new THREE.Vector3(0.0, 0.85, -0.35),
          new THREE.Vector3(1.1, 1.52, 0.30),
          new THREE.Vector3(2.3, 0.95, 0)
        ];
        const fiberCurve = new THREE.CatmullRomCurve3(fiberPts);
        const fiberTube = new THREE.Mesh(
          vp.track(new THREE.TubeGeometry(fiberCurve, 44, 0.16, 14, false)),
          customMat(vp, { color: 0x06b6d4, transparent: true, opacity: 0.34, roughness: 0.12 })
        );
        const fiberSrc = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.26, 0.26, 0.45, 16)), pbrMat(vp, 'castIron'));
        fiberSrc.rotation.z = Math.PI / 2;
        fiberSrc.position.set(-2.45, 0.95, 0);
        const fiberDst = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.26, 0.26, 0.45, 16)), pbrMat(vp, 'castIron'));
        fiberDst.rotation.z = Math.PI / 2;
        fiberDst.position.set(2.45, 0.95, 0);
        const fiberPulses = [];
        for (let i = 0; i < 6; i++) {
          const pulse = new THREE.Mesh(
            vp.track(new THREE.SphereGeometry(0.10, 12, 12)),
            customMat(vp, { color: 0xfde047, emissive: 0xfacc15, emissiveIntensity: 1.2 })
          );
          g3.add(pulse);
          fiberPulses.push(pulse);
        }
        g3.add(fiberTube, fiberSrc, fiberDst);

        // 4: Katıhal Fiziği — Işık Diyodu (LED) ve Mikroçip
        const g4 = new THREE.Group();
        const pcb = new THREE.Mesh(vp.track(new THREE.BoxGeometry(2.8, 0.14, 1.8)), customMat(vp, { color: 0x065f46, roughness: 0.55 }));
        pcb.position.set(0, 0.08, 0);
        const chip = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.95, 0.18, 0.95)), pbrMat(vp, 'castIron'));
        chip.position.set(-0.7, 0.22, 0);
        const ledDomeMat = customMat(vp, { color: 0x818cf8, emissive: 0x6366f1, emissiveIntensity: 0.85, roughness: 0.15, transparent: true, opacity: 0.88 });
        const ledDome = new THREE.Mesh(vp.track(new THREE.SphereGeometry(0.46, 22, 18)), ledDomeMat);
        ledDome.position.set(0.65, 0.82, 0);
        const ledBase = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.46, 0.48, 0.45, 22)), pbrMat(vp, 'steel'));
        ledBase.position.set(0.65, 0.40, 0);
        g4.add(pcb, chip, ledBase, ledDome);

        // 5: Atom Fiziği — Lazer Işın Kaynağı
        const g5 = new THREE.Group();
        const laserHousing = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.32, 0.34, 1.55, 20)), pbrMat(vp, 'darkSteel'));
        laserHousing.rotation.z = Math.PI / 2;
        laserHousing.position.set(-1.65, 1.05, 0);
        const laserStand = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.10, 0.16, 1.02, 14)), pbrMat(vp, 'castIron'));
        laserStand.position.set(-1.65, 0.51, 0);
        const laserBeamMat = customMat(vp, { color: 0xc084fc, emissive: 0xa855f7, emissiveIntensity: 1.35, transparent: true, opacity: 0.9 });
        const laserBeam = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.055, 0.055, 3.1, 14)), laserBeamMat);
        laserBeam.rotation.z = Math.PI / 2;
        laserBeam.position.set(0.62, 1.05, 0);
        const laserTarget = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.22, 1.05, 1.05)), pbrMat(vp, 'slate'));
        laserTarget.position.set(2.25, 1.05, 0);
        const laserSpot = new THREE.Mesh(vp.track(new THREE.SphereGeometry(0.12, 14, 14)), laserBeamMat);
        laserSpot.position.set(2.12, 1.05, 0);
        g5.add(laserHousing, laserStand, laserBeam, laserTarget, laserSpot);

        // 6: Nükleer Fizik — Tıbbi Tarama Halkası (PET)
        const g6 = new THREE.Group();
        const petGantry = new THREE.Mesh(vp.track(new THREE.TorusGeometry(1.12, 0.24, 16, 40)), pbrMat(vp, 'ceramic'));
        petGantry.position.set(0, 1.24, 0);
        const petDetectorRing = new THREE.Mesh(
          vp.track(new THREE.TorusGeometry(0.86, 0.055, 12, 36)),
          customMat(vp, { color: 0xef4444, emissive: 0xdc2626, emissiveIntensity: 0.8 })
        );
        petDetectorRing.position.set(0, 1.24, 0);
        const petBed = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.75, 0.16, 2.6)), pbrMat(vp, 'steel'));
        petBed.position.set(0, 0.72, 0.35);
        const petCoreMat = customMat(vp, { color: 0xf87171, emissive: 0xef4444, emissiveIntensity: 1.0 });
        const petCore = new THREE.Mesh(vp.track(new THREE.SphereGeometry(0.18, 16, 16)), petCoreMat);
        petCore.position.set(0, 1.24, 0);
        g6.add(petGantry, petDetectorRing, petBed, petCore);

        // 7: Yüksek Enerji ve Plazma — Uzay İyon Motoru
        const g7 = new THREE.Group();
        const thrusterBody = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.58, 0.66, 1.45, 24)), pbrMat(vp, 'darkSteel'));
        thrusterBody.rotation.z = Math.PI / 2;
        thrusterBody.position.set(-1.35, 1.15, 0);
        const thrusterNozzle = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.68, 0.48, 0.55, 24, 1, true)), pbrMat(vp, 'brass'));
        thrusterNozzle.rotation.z = Math.PI / 2;
        thrusterNozzle.position.set(-0.42, 1.15, 0);
        const plasmaMat = customMat(vp, { color: 0x38bdf8, emissive: 0xf59e0b, emissiveIntensity: 1.1, transparent: true, opacity: 0.72 });
        const plasmaPlume = new THREE.Mesh(vp.track(new THREE.ConeGeometry(0.52, 2.2, 22, 1, true)), plasmaMat);
        plasmaPlume.rotation.z = -Math.PI / 2;
        plasmaPlume.position.set(0.95, 1.15, 0);
        g7.add(thrusterBody, thrusterNozzle, plasmaPlume);

        const groups = [g0, g1, g2, g3, g4, g5, g6, g7];
        groups.forEach((g) => root.add(g));

        return {
          root, groups,
          bridgeDeck, bridgeCart,
          thermosCoreMat, heatParticles,
          magTrain, levGlowMat,
          fiberCurve, fiberPulses,
          ledDome, ledDomeMat,
          laserBeam, laserBeamMat, laserSpot,
          petDetectorRing, petCoreMat,
          plasmaPlume, plasmaMat
        };
      },
      update3D(vp, ctx, st) {
        if (!ctx?.groups) return;
        const b = clamp(Math.round(Number(st.branch) || 0), 0, 7);
        const p = clamp((st.powerPct || 65) / 100, 0.15, 1.0);
        const t = Number(st.t || 0);
        ctx.groups.forEach((g, idx) => { g.visible = idx === b; });

        if (b === 0) {
          const sway = Math.sin(t * (2.0 + p * 3.0)) * (0.04 + p * 0.12);
          ctx.bridgeDeck.position.y = 0.42 + sway;
          const uCar = (t * 0.25) % 1;
          const cx = -2.0 + uCar * 4.0;
          ctx.bridgeCart.group.position.set(cx, 0.56 + sway * 0.85, 0);
          ctx.bridgeCart.wheels.forEach((w) => { w.rotation.z = -cx / (ctx.bridgeCart.wheelR || 0.10); });
        } else if (b === 1) {
          ctx.thermosCoreMat.emissiveIntensity = 0.22 + p * 0.95;
          ctx.heatParticles.forEach((hp, i) => {
            const spd = 1.6 + p * 4.0;
            const ang = t * spd + i * 1.3;
            const rad = 0.18 + (i % 3) * 0.11;
            hp.position.set(Math.cos(ang) * rad, 0.35 + ((Math.sin(t * spd * 0.7 + i * 1.9) + 1) * 0.5) * 1.05, Math.sin(ang) * rad);
          });
        } else if (b === 2) {
          const levH = 0.56 + p * 0.28 + Math.sin(t * 5) * 0.03;
          const tx = -1.9 + ((t * (0.9 + p * 2.6)) % 3.8);
          ctx.magTrain.position.set(tx, levH, 0);
          ctx.levGlowMat.emissiveIntensity = 0.4 + p * 1.1;
        } else if (b === 3) {
          ctx.fiberPulses.forEach((pulse, i) => {
            const u = (t * (0.45 + p * 1.1) + i / ctx.fiberPulses.length) % 1;
            pulse.position.copy(ctx.fiberCurve.getPoint(u));
          });
        } else if (b === 4) {
          ctx.ledDomeMat.emissiveIntensity = 0.25 + p * 1.65;
          const s = 0.95 + p * 0.18;
          ctx.ledDome.scale.set(s, s, s);
        } else if (b === 5) {
          ctx.laserBeamMat.emissiveIntensity = 0.45 + p * 1.55;
          const rScale = 0.7 + p * 0.8;
          ctx.laserBeam.scale.set(rScale, 1, rScale);
          ctx.laserSpot.scale.setScalar(0.75 + p * 0.65);
        } else if (b === 6) {
          ctx.petDetectorRing.rotation.z = t * (0.8 + p * 2.2);
          ctx.petCoreMat.emissiveIntensity = 0.35 + p * 1.25;
        } else {
          ctx.plasmaPlume.scale.set(0.7 + p * 0.55, 0.55 + p * 0.95, 0.7 + p * 0.55);
          ctx.plasmaPlume.position.x = -0.15 + (0.55 + p * 0.95) * 1.1;
          ctx.plasmaMat.emissiveIntensity = 0.45 + p * 1.35;
        }
      },
      render3D(vp, ctx, st) { return this.update3D(vp, ctx, st); }
    };
  }

  // ── FİZ.9.1.3: Bilime Yön Verenler (Galileo Rampası / İbn-i Heysem Kamera / Newton Prizma) ──
  if (code === 'FİZ.9.1.3') {
    return {
      setup3D(vp) {
        const THREE = vp.THREE;
        if (!THREE) return {};
        vp.setCamera([4.6, 3.2, 6.2], [0, 1.1, 0]);
        addBench(vp, 6.4, 2.8, 0);
        const root = new THREE.Group();
        vp.simRoot.add(root);

        // 0: Galileo Ramp + 4 Tuned Brass Bells + Brass Ball + Cast-Iron Pivot Stand
        const g0 = new THREE.Group();
        const fulcrum = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.45, 0.14, 0.96)), pbrMat(vp, 'castIron'));
        fulcrum.position.set(2.2, 0.07, 0);
        addContactAO(vp, g0, 2.2, 0.004, 0, 0.7, 1.2);
        const plankPivot = new THREE.Group();
        plankPivot.position.set(2.2, 0.16, 0);
        const plank = new THREE.Mesh(vp.track(new THREE.BoxGeometry(4.6, 0.1, 0.84)), pbrMat(vp, 'walnut'));
        plank.position.set(-2.3, 0, 0);
        plank.castShadow = true;
        plank.receiveShadow = true;
        const rampRail = new THREE.Mesh(vp.track(new THREE.BoxGeometry(4.5, 0.04, 0.05)), pbrMat(vp, 'steel'));
        rampRail.position.set(-2.3, 0.07, -0.36);
        const rampRuler = new THREE.Mesh(vp.track(new THREE.PlaneGeometry(4.4, 0.12)), pbrMat(vp, 'ruler'));
        rampRuler.rotation.x = -Math.PI / 2;
        rampRuler.position.set(-2.3, 0.052, 0.34);
        const ball = new THREE.Mesh(vp.track(new THREE.SphereGeometry(0.17, 22, 18)), pbrMat(vp, 'brass'));
        ball.castShadow = true;
        const bellGeo = vp.track(new THREE.ConeGeometry(0.10, 0.18, 14));
        const bellPostGeo = vp.track(new THREE.CylinderGeometry(0.015, 0.015, 0.36, 8));
        const bellMat = pbrMat(vp, 'brass', 0xfbbf24);
        [1 / 16, 4 / 16, 9 / 16, 16 / 16].forEach((u) => {
          const bx = -4.4 + u * 4.2;
          const post = new THREE.Mesh(bellPostGeo, pbrMat(vp, 'steel'));
          post.position.set(bx, 0.22, 0.30);
          const bell = new THREE.Mesh(bellGeo, bellMat);
          bell.position.set(bx, 0.27, 0.25);
          plankPivot.add(post, bell);
        });
        plankPivot.add(plank, rampRail, rampRuler, ball);
        g0.add(fulcrum, plankPivot);
        root.add(g0);

        // 1: El-Cezeri (1206) Mechanical Water Wheel + Water Trough + Crank-Rod (matches 2D Scientist 1!)
        const g1 = new THREE.Group();
        const troughBase = new THREE.Mesh(vp.track(new THREE.BoxGeometry(3.8, 0.28, 1.45)), pbrMat(vp, 'castIron'));
        troughBase.position.set(0, 0.14, 0);
        const waterBed = new THREE.Mesh(vp.track(new THREE.BoxGeometry(3.55, 0.14, 1.22)), customMat(vp, { color: 0x0ea5e9, transparent: true, opacity: 0.78, roughness: 0.15 }));
        waterBed.position.set(0, 0.28, 0);
        const wheelStandL = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.14, 1.28, 0.14)), pbrMat(vp, 'walnut'));
        wheelStandL.position.set(0, 0.88, -0.58);
        const wheelStandR = wheelStandL.clone();
        wheelStandR.position.z = 0.58;
        const wheelHub = new THREE.Group();
        wheelHub.position.set(0, 1.22, 0);
        const wheelAxle = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.06, 0.06, 1.32, 14)), pbrMat(vp, 'brass'));
        wheelAxle.rotation.x = Math.PI / 2;
        const wheelRim = new THREE.Mesh(vp.track(new THREE.TorusGeometry(0.86, 0.055, 10, 32)), pbrMat(vp, 'walnut'));
        wheelHub.add(wheelAxle, wheelRim);
        for (let i = 0; i < 8; i++) {
          const pa = (i * Math.PI * 2) / 8;
          const paddle = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.06, 0.92, 0.52)), pbrMat(vp, 'brass'));
          paddle.rotation.z = pa;
          paddle.position.set(Math.cos(pa) * 0.46, Math.sin(pa) * 0.46, 0);
          wheelHub.add(paddle);
        }
        const waterJet = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.09, 0.14, 1.35, 12)), customMat(vp, { color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.35, transparent: true, opacity: 0.82 }));
        waterJet.rotation.z = -0.35;
        waterJet.position.set(-1.15, 1.85, 0);
        g1.add(troughBase, waterBed, wheelStandL, wheelStandR, wheelHub, waterJet);
        root.add(g1);

        // 2: Newton Prism on Optical Post + Optical Collimator Lantern + Projection Screen
        const g2 = new THREE.Group();
        addOpticalPost(vp, g2, -2.35, 0, 0, 0.85);
        addContactAO(vp, g2, -2.35, 0.004, 0, 0.65, 0.65);
        addOpticalLantern(vp, g2, -2.35, 0.88, 0, 0xfef08a);

        addOpticalPost(vp, g2, 0, 0, 0, 0.48);
        addContactAO(vp, g2, 0, 0.004, 0, 0.72, 0.72);
        const prismTable = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.42, 0.44, 0.06, 24)), pbrMat(vp, 'brass'));
        prismTable.position.set(0, 0.48, 0);
        const prism = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.62, 0.62, 0.95, 3)), pbrMat(vp, 'glass'));
        prism.position.set(0, 0.98, 0);
        const prismCap = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.24, 0.24, 0.05, 18)), pbrMat(vp, 'brass'));
        prismCap.position.set(0, 1.48, 0);

        addOpticalPost(vp, g2, 2.25, 0, 0, 0.48);
        addContactAO(vp, g2, 2.25, 0.004, 0, 0.72, 0.72);
        const projScreen = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.08, 1.45, 1.15)), pbrMat(vp, 'ceramic'));
        projScreen.position.set(2.25, 1.05, 0);
        projScreen.castShadow = true;

        const inRay = vp.makeArrow3D(0xffffff, 0.024);
        inRay.set([-2.10, 0.88, 0], [1.75, 0, 0]);
        const specColors = [0xef4444, 0xf97316, 0x22c55e, 0x3b82f6, 0x8b5cf6];
        const outRays = specColors.map((c, idx) => {
          const a = vp.makeArrow3D(c, 0.02);
          a.set([0.38, 0.88, 0], [1.8, -0.15 - idx * 0.14, 0]);
          return a;
        });
        g2.add(prismTable, prism, prismCap, projScreen);
        root.add(g2);

        makeDragKnob(vp, root, {
          id: 'angleKnob', controlId: 'angleDeg', label: 'Düzenek Açısı', axis: 'y',
          x: -2.2, y: 1.5, z: 0.6,
          onDrag: (pt) => clamp(Math.round(10 + (pt.y - 0.3) * 18), 10, 55)
        });

        return { root, g0, g1, g2, plankPivot, ball, wheelHub, waterJet, inRay, outRays };
      },
      update3D(vp, ctx, st) {
        if (!ctx?.g0) return;
        const sc = clamp(Math.round(Number(st.scientist) || 0), 0, 2);
        const ang = deg2rad(clamp(st.angleDeg || 25, 10, 55));
        const t = Number(st.t || 0);
        ctx.g0.visible = sc === 0;
        ctx.g1.visible = sc === 1;
        ctx.g2.visible = sc === 2;
        ctx.inRay.group.visible = sc === 2;
        ctx.outRays.forEach((r) => { r.group.visible = sc === 2; });
        if (sc === 0) {
          ctx.plankPivot.rotation.z = -ang;
          const aRamp = (5 / 7) * 9.81 * Math.sin(ang);
          const L = 10.2;
          const tMax = Math.sqrt((2 * L) / Math.max(0.5, aRamp));
          const tLoc = Math.min(tMax, t);
          const frac = clamp((0.5 * aRamp * tLoc * tLoc) / L, 0, 1);
          ctx.ball.position.set(lerp(-4.4, -0.2, frac), 0.22, 0);
          ctx.ball.rotation.z = -frac * 18;
        } else if (sc === 1) {
          const flow = clamp((Number(st.driveLevel || 70)) / 100, 0.2, 1.0);
          if (ctx.wheelHub) ctx.wheelHub.rotation.z = -t * (1.2 + flow * 3.8);
          if (ctx.waterJet) ctx.waterJet.scale.set(0.6 + flow * 0.7, 1, 0.6 + flow * 0.7);
        } else if (sc === 2) {
          const sp = clamp((st.angleDeg - 10) / 45, 0.1, 1);
          ctx.outRays.forEach((a, idx) => a.set([0.38, 0.88, 0], [1.8, -0.06 - idx * (0.08 + sp * 0.12), 0]));
        }
      },
      render3D(vp, ctx, st) { return this.update3D(vp, ctx, st); }
    };
  }

  // ── FİZ.9.2.1: Temel ve Türetilmiş Nicelikler (7 Temel SI Alet Sütunu + Dinamik Ray / Piston / Vinç + Kadran) ──
  if (code === 'FİZ.9.2.1') {
    return {
      setup3D(vp) {
        const THREE = vp.THREE;
        if (!THREE) return {};
        vp.setCamera([4.4, 3.2, 6.2], [0, 1.05, 0]);
        addBench(vp, 7.2, 3.0, 0);
        const root = new THREE.Group();
        vp.simRoot.add(root);

        // Left: 7 Calibrated Fundamental SI Sensor Modules (K-I-S-A-M-U-Z)
        const siRack = new THREE.Mesh(vp.track(new THREE.BoxGeometry(1.15, 2.25, 0.42)), pbrMat(vp, 'castIron'));
        siRack.position.set(-2.65, 1.14, 0);
        siRack.castShadow = true;
        addContactAO(vp, root, -2.65, 0.004, 0, 1.35, 0.65);
        root.add(siRack);

        const siLeds = [];
        for (let i = 0; i < 7; i++) {
          const ly = 2.08 - i * 0.29;
          const slot = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.96, 0.20, 0.08)), pbrMat(vp, 'darkSteel'));
          slot.position.set(-2.65, ly, 0.22);
          const ledMat = customMat(vp, { color: 0x475569, emissive: 0x10b981, emissiveIntensity: 0.0, roughness: 0.25 });
          const led = new THREE.Mesh(vp.track(new THREE.SphereGeometry(0.055, 12, 10)), ledMat);
          led.position.set(-3.02, ly, 0.27);
          root.add(slot, led);
          siLeds.push(ledMat);
        }

        // Right Dial Gauge on pedestal
        const gaugePost = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.06, 0.09, 1.35, 14)), pbrMat(vp, 'darkSteel'));
        gaugePost.position.set(2.75, 0.68, 0);
        const gaugeObj = addDialGauge(vp, root, 2.75, 1.52, 0.08, 0.42, 0);
        root.add(gaugePost);

        // Group A (dIdx === 0 Kuvvet [N] & dIdx === 4 Sürat [m/s]): Optical Track + Cart + Mass Load
        const trackGrp = new THREE.Group();
        makeTrackRail(vp, trackGrp, 3.6, 0.82, 0);
        trackGrp.position.set(0.35, 0, 0);
        const cartObj = makeLabCart(vp, 0xef4444, 0.78, 0.22, 0.48, 0.10);
        const cartMass = addCalibratedMass(vp, cartObj.group, 0, 0.31, 0, 0.36, 0.24, 0.36, 0xd97706);
        trackGrp.add(cartObj.group);
        root.add(trackGrp);

        // Group B (dIdx === 1 Basınç [Pa]): Hydraulic Compression Cylinder + Piston
        const pressGrp = new THREE.Group();
        pressGrp.position.set(0.35, 0, 0);
        const cylBase = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.78, 0.84, 0.12, 28)), pbrMat(vp, 'castIron'));
        cylBase.position.y = 0.06;
        const cylFluid = new THREE.Mesh(
          vp.track(new THREE.CylinderGeometry(0.66, 0.66, 1.0, 26)),
          customMat(vp, { color: 0xf59e0b, emissive: 0xd97706, emissiveIntensity: 0.2, transparent: true, opacity: 0.55 })
        );
        const cylWall = new THREE.Mesh(
          vp.track(new THREE.CylinderGeometry(0.70, 0.70, 1.75, 28, 1, true)),
          pbrMat(vp, 'glass')
        );
        cylWall.position.y = 0.96;
        const pistonHead = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.65, 0.65, 0.14, 26)), pbrMat(vp, 'steel'));
        const pistonRod = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.08, 0.08, 0.85, 14)), pbrMat(vp, 'darkSteel'));
        pistonRod.position.y = 0.48;
        const pistonGrp = new THREE.Group();
        pistonGrp.add(pistonHead, pistonRod);
        pressGrp.add(cylBase, cylFluid, cylWall, pistonGrp);
        root.add(pressGrp);

        // Group C (dIdx === 2 Enerji [J] & dIdx === 3 Güç [W]): Overhead Motorized Winch Pulley + Lifting Mass
        const winchGrp = new THREE.Group();
        winchGrp.position.set(0.35, 0, 0);
        addRetortStand(vp, winchGrp, -0.85, 0, 0, 2.55, 1);
        const winchBeam = new THREE.Mesh(vp.track(new THREE.BoxGeometry(1.15, 0.08, 0.12)), pbrMat(vp, 'darkSteel'));
        winchBeam.position.set(-0.32, 2.45, 0);
        const winchPulley = makeWheel3D(vp, 0.24, 0.08, 0xd4a44c);
        winchPulley.position.set(0.15, 2.38, 0);
        const cable = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.016, 0.016, 1.0, 8)), pbrMat(vp, 'steel'));
        const liftMass = addCalibratedMass(vp, winchGrp, 0.15, 0.65, 0, 0.62, 0.52, 0.62, 0x10b981);
        winchGrp.add(winchBeam, winchPulley, cable);
        root.add(winchGrp);

        const fArrow = vp.makeArrow3D(0xef4444, 0.036);
        return {
          root, siLeds, gaugeNeedle: gaugeObj.needle,
          trackGrp, cartObj, cartMass: cartMass.group,
          pressGrp, cylFluid, pistonGrp,
          winchGrp, winchPulley, cable, liftBlock: liftMass.group,
          fArrow
        };
      },
      update3D(vp, ctx, st) {
        if (!ctx?.siLeds) return;
        const dIdx = clamp(Math.round(Number(st.derived) || 0), 0, 4);
        const exps = [
          [1, 1, -2], // 0: Kuvvet (N)
          [1, -1, -2], // 1: Basınç (Pa)
          [1, 2, -2], // 2: Enerji (J)
          [1, 2, -3], // 3: Güç (W)
          [0, 1, -1]  // 4: Sürat (m/s)
        ][dIdx];
        const mVal = Number(st.mVal || 5);
        const lVal = Number(st.lVal || 4);
        const tVal = Math.max(0.4, Number(st.tVal || 2.0));
        const val = Math.pow(mVal, exps[0]) * Math.pow(lVal, exps[1]) * Math.pow(tVal, exps[2]);
        const maxGauge = Math.max(20, Math.ceil(val * 1.25));
        const t = Number(st.t || 0);

        // Highlight active fundamental SI sensors (0: Kütle, 5: Uzunluk, 6: Zaman)
        const activeSet = new Set();
        if (exps[0] !== 0) activeSet.add(0);
        if (exps[1] !== 0) activeSet.add(5);
        if (exps[2] !== 0) activeSet.add(6);
        ctx.siLeds.forEach((mat, i) => {
          const on = activeSet.has(i);
          mat.color.setHex(on ? 0x10b981 : 0x475569);
          mat.emissiveIntensity = on ? 1.15 : 0.0;
        });

        if (ctx.gaugeNeedle) {
          const frac = clamp(val / maxGauge, 0, 1);
          ctx.gaugeNeedle.rotation.z = 1.15 - frac * 2.3;
        }

        ctx.trackGrp.visible = dIdx === 0 || dIdx === 4;
        ctx.pressGrp.visible = dIdx === 1;
        ctx.winchGrp.visible = dIdx === 2 || dIdx === 3;

        if (dIdx === 0 || dIdx === 4) {
          ctx.cartObj.bodyMat.color.setHex(dIdx === 0 ? 0xef4444 : 0x06b6d4);
          ctx.cartMass.visible = dIdx === 0;
          const mScale = 0.72 + clamp(mVal / 20, 0.05, 1) * 0.62;
          ctx.cartMass.scale.setScalar(mScale);
          const span = 0.7 + clamp(lVal / 10, 0.1, 1) * 1.75;
          const u = t > 0 ? ((t * clamp(1.2 / tVal, 0.4, 2.6)) % 1) : clamp(0.25 + (2.5 - tVal * 0.4) * 0.18, 0.15, 0.85);
          const prog = dIdx === 0 ? u * u : u;
          const cx = -1.25 + prog * span;
          ctx.cartObj.group.position.set(cx, 0.11, 0);
          ctx.cartObj.wheels.forEach((w) => { w.rotation.z = -cx / (ctx.cartObj.wheelR || 0.10); });
          const arrLen = clamp(dIdx === 0 ? val * 0.045 : val * 0.18, 0.35, 1.35);
          ctx.fArrow.set([0.35 + cx + 0.42, 0.36, 0], [arrLen, 0, 0]);
        } else if (dIdx === 1) {
          const pComp = clamp(val / 25, 0.12, 0.76);
          const fluidH = clamp(1.38 - pComp * 0.85, 0.38, 1.38);
          ctx.cylFluid.scale.set(0.85 + clamp(lVal / 10, 0.1, 1) * 0.22, fluidH, 0.85 + clamp(lVal / 10, 0.1, 1) * 0.22);
          ctx.cylFluid.position.y = 0.12 + fluidH * 0.5;
          ctx.pistonGrp.position.y = 0.12 + fluidH + 0.07;
          const fLen = clamp(0.45 + pComp * 0.85, 0.45, 1.25);
          ctx.fArrow.set([0.35, ctx.pistonGrp.position.y + 0.88 + fLen, 0], [0, -fLen, 0]);
        } else {
          const mScale = 0.72 + clamp(mVal / 20, 0.05, 1) * 0.55;
          ctx.liftBlock.scale.setScalar(mScale);
          const liftSpan = 0.45 + clamp(lVal / 10, 0.1, 1) * 1.1;
          const liftU = t > 0 ? (0.5 - 0.5 * Math.cos(t * clamp(3.0 / tVal, 0.8, 4.0))) : clamp(0.2 + (lVal / 10) * 0.55 + (1 / tVal) * 0.12, 0.18, 0.92);
          const blockY = 0.15 + liftU * liftSpan;
          ctx.liftBlock.position.set(0.15, blockY, 0);
          ctx.winchPulley.rotation.z = -liftU * Math.PI * 2;
          const topY = 2.38;
          const blockTop = blockY + 0.52 * mScale;
          const cabLen = Math.max(0.22, topY - blockTop);
          ctx.cable.scale.set(1, cabLen, 1);
          ctx.cable.position.set(0.15, topY - cabLen * 0.5, 0);
          const fLen = clamp(0.38 + (val / maxGauge) * 0.9, 0.38, 1.25);
          ctx.fArrow.set([0.35 + 0.62, blockY + 0.25, 0], [0, fLen, 0]);
        }
      },
      render3D(vp, ctx, st) { return this.update3D(vp, ctx, st); }
    };
  }

  // ── FİZ.9.2.2: Skaler ve Vektörel Büyüklükler (Dijital Üst Kefeli Kütle Terazisi + Kuvvet Vektör Masası) ──
  if (code === 'FİZ.9.2.2') {
    return {
      setup3D(vp) {
        const THREE = vp.THREE;
        if (!THREE) return {};
        vp.setCamera([4.8, 4.3, 6.5], [0, 0.7, 0]);
        addBench(vp, 7.0, 3.4, 0);
        const root = new THREE.Group();
        vp.simRoot.add(root);

        // Left: Top-Loading Digital Scalar Mass Balance (m_top = m1 + m2 on single pan!)
        const sx = -1.85;
        const scaleBody = new THREE.Mesh(vp.track(new THREE.BoxGeometry(2.15, 0.42, 1.55)), pbrMat(vp, 'darkSteel'));
        scaleBody.position.set(sx, 0.22, 0);
        scaleBody.castShadow = true;
        addContactAO(vp, root, sx, 0.004, 0, 2.35, 1.75);
        const lcdPanel = new THREE.Mesh(
          vp.track(new THREE.BoxGeometry(1.35, 0.18, 0.06)),
          customMat(vp, { color: 0x064e3b, emissive: 0x10b981, emissiveIntensity: 0.45, roughness: 0.25 })
        );
        lcdPanel.position.set(sx, 0.22, 0.78);
        const lcdBar = new THREE.Mesh(
          vp.track(new THREE.BoxGeometry(1.2, 0.07, 0.08)),
          customMat(vp, { color: 0x34d399, emissive: 0x10b981, emissiveIntensity: 0.95 })
        );
        lcdBar.position.set(sx, 0.22, 0.79);

        const panGroup = new THREE.Group();
        panGroup.position.set(sx, 0.56, 0);
        const stem = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.14, 0.16, 0.22, 18)), pbrMat(vp, 'steel'));
        stem.position.y = -0.08;
        const panPlate = new THREE.Mesh(vp.track(new THREE.BoxGeometry(1.95, 0.06, 1.25)), pbrMat(vp, 'steel'));
        panPlate.castShadow = true;
        panGroup.add(stem, panPlate);
        const w1Obj = addCalibratedMass(vp, panGroup, -0.46, 0.03, 0, 0.62, 0.52, 0.62, 0xf59e0b);
        const w2Obj = addCalibratedMass(vp, panGroup, 0.46, 0.03, 0, 0.62, 0.52, 0.62, 0xf97316);
        root.add(scaleBody, lcdPanel, lcdBar, panGroup);

        // Right: Precision Force Vector Table + Rim Pulleys + Cords + Parallelogram Guides
        const ox = 1.55;
        const tblFoot = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.45, 0.55, 0.10, 24)), pbrMat(vp, 'castIron'));
        tblFoot.position.set(ox, 0.05, 0);
        addContactAO(vp, root, ox, 0.004, 0, 3.1, 3.1);
        const table = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(1.48, 1.48, 0.10, 40)), pbrMat(vp, 'darkSteel'));
        table.position.set(ox, 0.14, 0);
        table.receiveShadow = true;
        const brassRim = new THREE.Mesh(vp.track(new THREE.TorusGeometry(1.49, 0.035, 12, 48)), pbrMat(vp, 'brass'));
        brassRim.rotation.x = Math.PI / 2;
        brassRim.position.set(ox, 0.18, 0);
        const forceRing = new THREE.Mesh(vp.track(new THREE.TorusGeometry(0.11, 0.022, 10, 24)), pbrMat(vp, 'brass'));
        forceRing.rotation.x = Math.PI / 2;
        forceRing.position.set(ox, 0.22, 0);

        const pul1 = makeWheel3D(vp, 0.12, 0.05, 0xd4a44c);
        const pul2 = makeWheel3D(vp, 0.12, 0.05, 0xd4a44c);
        root.add(tblFoot, table, brassRim, forceRing, pul1, pul2);

        const guidePos = new Float32Array(8 * 3);
        const guideGeo = vp.track(new THREE.BufferGeometry());
        guideGeo.setAttribute('position', new THREE.BufferAttribute(guidePos, 3));
        const guideLines = new THREE.LineSegments(
          guideGeo,
          vp.track(new THREE.LineBasicMaterial({ color: 0x94a3b8, transparent: true, opacity: 0.72 }))
        );
        root.add(guideLines);

        const arrF1 = vp.makeArrow3D(0xef4444, 0.036);
        const arrF2 = vp.makeArrow3D(0x3b82f6, 0.036);
        const arrR = vp.makeArrow3D(0x10b981, 0.045);

        return { root, sx, ox, panGroup, lcdBar, w1: w1Obj.group, w2: w2Obj.group, pul1, pul2, guideGeo, guidePos, arrF1, arrF2, arrR };
      },
      update3D(vp, ctx, st) {
        if (!ctx?.panGroup) return;
        const m1 = Number(st.m1 || 4);
        const m2 = Number(st.m2 || 3);
        const mTot = m1 + m2;
        ctx.w1.scale.set(0.85, clamp(0.65 + m1 * 0.11, 0.65, 1.85), 0.85);
        ctx.w2.scale.set(0.85, clamp(0.65 + m2 * 0.11, 0.65, 1.85), 0.85);
        // Pan settles slightly under total scalar load m1 + m2
        ctx.panGroup.position.y = 0.58 - clamp(mTot / 20, 0.05, 1) * 0.07;
        ctx.lcdBar.scale.x = clamp(mTot / 20, 0.1, 1.0);

        const ox = ctx.ox, oy = 0.24;
        const sc = 0.115;
        const th = deg2rad(st.theta ?? 90);
        const f1x = (st.F1 || 6) * sc;
        const f2x = (st.F2 || 8) * Math.cos(th) * sc;
        const f2z = -(st.F2 || 8) * Math.sin(th) * sc;
        const rx = f1x + f2x;
        const rz = f2z;

        // Rim pulleys at 0° and theta
        const rimR = 1.56;
        ctx.pul1.position.set(ox + rimR, 0.24, 0);
        ctx.pul1.rotation.y = Math.PI / 2;
        const p2x = ox + rimR * Math.cos(th);
        const p2z = -rimR * Math.sin(th);
        ctx.pul2.position.set(p2x, 0.24, p2z);
        ctx.pul2.rotation.y = th + Math.PI / 2;

        ctx.arrF1.set([ox, oy, 0], [f1x, 0, 0]);
        ctx.arrF2.set([ox, oy, 0], [f2x, 0, f2z]);
        ctx.arrR.set([ox, oy + 0.03, 0], Math.hypot(rx, rz) > 0.02 ? [rx, 0, rz] : [0, 0, 0]);

        // Cords + Parallelogram construction lines
        const p = ctx.guidePos;
        // Cord 1 & Cord 2
        p[0] = ox; p[1] = 0.22; p[2] = 0; p[3] = ox + rimR; p[4] = 0.22; p[5] = 0;
        p[6] = ox; p[7] = 0.22; p[8] = 0; p[9] = p2x; p[10] = 0.22; p[11] = p2z;
        // Parallelogram dashed guides
        p[12] = ox + f1x; p[13] = oy; p[14] = 0; p[15] = ox + rx; p[16] = oy; p[17] = rz;
        p[18] = ox + f2x; p[19] = oy; p[20] = f2z; p[21] = ox + rx; p[22] = oy; p[23] = rz;
        ctx.guideGeo.attributes.position.needsUpdate = true;
      },
      render3D(vp, ctx, st) { return this.update3D(vp, ctx, st); }
    };
  }

  // ── FİZ.9.2.3: Aynı Doğrultulu Vektörler (Dinamik Rayı, Kütle Yükü & Net Kuvvet/Dengeleyici) ──
  if (code === 'FİZ.9.2.3') {
    return {
      setup3D(vp) {
        const THREE = vp.THREE;
        if (!THREE) return {};
        vp.setCamera([0, 3.4, 6.8], [0, 0.65, 0]);
        addBench(vp, 7.6, 2.4, 0);
        const root = new THREE.Group();
        vp.simRoot.add(root);

        makeTrackRail(vp, root, 6.8, 0.96, 0);
        const cartObj = makeLabCart(vp, 0x2563eb, 1.08, 0.28, 0.62, 0.14);
        const massLoad = addCalibratedMass(vp, cartObj.group, 0, 0.40, 0, 0.48, 0.28, 0.44, 0xd97706);
        root.add(cartObj.group);

        const arrRef = vp.makeArrow3D(0x94a3b8, 0.024);
        const arrKF1 = vp.makeArrow3D(0xef4444, 0.032);
        const arrF2 = vp.makeArrow3D(0x3b82f6, 0.032);
        const arrR = vp.makeArrow3D(0x10b981, 0.04);
        const arrEq = vp.makeArrow3D(0x8b5cf6, 0.04);
        return {
          root, cart: cartObj.group, cartWheels: cartObj.wheels, wheelR: cartObj.wheelR,
          massLoad: massLoad.group, arrRef, arrKF1, arrF2, arrR, arrEq
        };
      },
      update3D(vp, ctx, st) {
        if (!ctx?.cart) return;
        // Exact mapping: 2D bumper limit ±7.2 m maps to 3D bumper contact ±2.64
        const x3 = clamp((st.x || 0) * (2.64 / 7.2), -2.64, 2.64);
        ctx.cart.position.set(x3, 0.11, 0);
        if (ctx.cartWheels) {
          ctx.cartWheels.forEach((w) => { w.rotation.z = -x3 / (ctx.wheelR || 0.14); });
        }
        const mScale = clamp(0.65 + (Number(st.mass || 2) / 10) * 0.75, 0.65, 1.4);
        ctx.massLoad.scale.set(1, mScale, 1);

        const f1 = Number(st.F1 ?? 6);
        const kf1 = Number(st.k ?? 1.5) * f1;
        const f2 = Number(st.F2 ?? -4);
        const R = kf1 + f2;
        const sc = 0.085;
        ctx.arrRef.set([-2.8, 1.35, -0.55], [f1 * sc, 0, 0]);
        ctx.arrKF1.set([x3, 0.78, 0.18], Math.abs(kf1) > 0.05 ? [clamp(kf1 * sc, -2.3, 2.3), 0, 0] : [0, 0, 0]);
        ctx.arrF2.set([x3, 0.78, -0.18], Math.abs(f2) > 0.05 ? [clamp(f2 * sc, -2.3, 2.3), 0, 0] : [0, 0, 0]);
        ctx.arrR.set([x3, 1.12, 0], Math.abs(R) > 0.05 ? [clamp(R * sc, -2.3, 2.3), 0, 0] : [0, 0, 0]);
        ctx.arrEq.set([x3, 1.12, 0], (st.equilibrant === 'on' && Math.abs(R) > 0.05) ? [clamp(-R * sc, -2.3, 2.3), 0, 0] : [0, 0, 0]);
      },
      render3D(vp, ctx, st) { return this.update3D(vp, ctx, st); }
    };
  }

  // ── FİZ.9.2.5: Doğadaki Dört Temel Kuvvet (4 Kuvvet Sütunu + Çekirdek / Atom / Gezegen Ölçek Sahnesi) ──
  if (code === 'FİZ.9.2.5') {
    return {
      setup3D(vp) {
        const THREE = vp.THREE;
        if (!THREE) return {};
        vp.setCamera([4.6, 3.4, 6.0], [0, 1.1, 0]);
        addBench(vp, 6.6, 3.0, 0);
        const root = new THREE.Group();
        vp.simRoot.add(root);

        const plinth = new THREE.Mesh(vp.track(new THREE.BoxGeometry(3.8, 0.12, 1.05)), pbrMat(vp, 'castIron'));
        plinth.position.set(-1.15, 0.06, 0);
        addContactAO(vp, root, -1.15, 0.004, 0, 4.1, 1.3);
        root.add(plinth);

        // Exact 2D & Legend order: Güçlü (Red), Elektromanyetik (Blue), Zayıf (Violet), Kütle Çekim (Amber)
        const colors = [0xef4444, 0x3b82f6, 0x8b5cf6, 0xf59e0b];
        const bars = colors.map((col, idx) => {
          const x = -2.5 + idx * 0.9;
          const collar = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.30, 0.34, 0.10, 22)), pbrMat(vp, 'brass'));
          collar.position.set(x, 0.16, 0);
          root.add(collar);
          const m = new THREE.Mesh(
            vp.track(new THREE.CylinderGeometry(0.24, 0.24, 1, 22)),
            customMat(vp, { color: col, emissive: col, emissiveIntensity: 0.34, roughness: 0.24, metalness: 0.2 })
          );
          m.position.set(x, 0.5, 0);
          m.castShadow = true;
          root.add(m);
          return m;
        });

        // Right Observation Pedestal with 3 Scale Regimes (Nucleus / Atom / Planetary Orbit)
        const sx = 1.85;
        addInsulatedPedestal(vp, root, sx, 0, 0, 0.65);

        // Regime 0: Strong Nuclear (Nucleon cluster)
        const nucRegime = new THREE.Group();
        nucRegime.position.set(sx, 1.22, 0);
        addNucleonCluster(vp, nucRegime, 14, 0.34, 0, 0, 0);
        const gluonHalo = new THREE.Mesh(vp.track(new THREE.TorusGeometry(0.56, 0.025, 10, 40)), pbrMat(vp, 'brass'));
        nucRegime.add(gluonHalo);

        // Regime 1: Electromagnetic (Atom nucleus + orbiting electron)
        const atomRegime = new THREE.Group();
        atomRegime.position.set(sx, 1.22, 0);
        const atomCore = new THREE.Mesh(
          vp.track(new THREE.SphereGeometry(0.18, 18, 16)),
          customMat(vp, { color: 0xef4444, emissive: 0xb91c1c, emissiveIntensity: 0.6 })
        );
        const atomOrbit = new THREE.Mesh(
          vp.track(new THREE.TorusGeometry(0.78, 0.02, 10, 48)),
          customMat(vp, { color: 0x3b82f6, emissive: 0x2563eb, emissiveIntensity: 0.6 })
        );
        atomOrbit.rotation.x = Math.PI / 2.6;
        const electron = new THREE.Mesh(
          vp.track(new THREE.SphereGeometry(0.09, 14, 14)),
          customMat(vp, { color: 0x38bdf8, emissive: 0x06b6d4, emissiveIntensity: 1.1 })
        );
        atomRegime.add(atomCore, atomOrbit, electron);

        // Regime 2: Gravity (Sun + Orbiting Earth)
        const gravRegime = new THREE.Group();
        gravRegime.position.set(sx, 1.22, 0);
        const sun = new THREE.Mesh(
          vp.track(new THREE.SphereGeometry(0.28, 22, 18)),
          customMat(vp, { color: 0xfde047, emissive: 0xf59e0b, emissiveIntensity: 1.0 })
        );
        const planetOrbit = new THREE.Mesh(
          vp.track(new THREE.TorusGeometry(0.86, 0.018, 10, 52)),
          customMat(vp, { color: 0xf59e0b, emissive: 0xd97706, emissiveIntensity: 0.45 })
        );
        planetOrbit.rotation.x = Math.PI / 2.2;
        const planet = new THREE.Mesh(
          vp.track(new THREE.SphereGeometry(0.11, 16, 14)),
          customMat(vp, { color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.5 })
        );
        gravRegime.add(sun, planetOrbit, planet);

        root.add(nucRegime, atomRegime, gravRegime);
        return { root, bars, nucRegime, gluonHalo, atomRegime, electron, gravRegime, planet };
      },
      update3D(vp, ctx, st) {
        if (!ctx?.bars) return;
        const logR = Number(st.logR ?? -15);
        const r = Math.pow(10, logR);
        const sLog = logR <= -15 ? 0 : Math.max(-45, -(r / 1.4e-15 - 1) * 0.4343);
        const eLog = logR > -5 ? Math.max(-42, -2.14 - (logR + 5) * 4.2) : -2.14;
        const wLog = logR <= -17.5 ? -6 : Math.max(-45, -6 - Math.pow(10, logR + 17.5) * 0.25);
        const gLog = -38.2 + (logR > -5 ? Math.min(42, (logR + 5) * 3.5) : 0);

        [sLog, eLog, wLog, gLog].forEach((lv, i) => {
          const h = clamp(((lv + 45) / 50) * 2.35, 0.08, 2.40);
          ctx.bars[i].scale.y = h;
          ctx.bars[i].position.y = 0.21 + h * 0.5;
        });

        const t = Number(st.phase ?? st.t ?? 0);
        const isNuc = logR <= -14.2;
        const isAtom = logR > -14.2 && logR < 2.5;
        const isGrav = logR >= 2.5;
        ctx.nucRegime.visible = isNuc;
        ctx.atomRegime.visible = isAtom;
        ctx.gravRegime.visible = isGrav;

        if (isNuc) {
          ctx.gluonHalo.rotation.y = t * 1.6;
          ctx.gluonHalo.rotation.x = 0.6 + (logR + 16) * 0.25;
        } else if (isAtom) {
          const orbR = 0.62 + clamp((logR + 14.2) / 16.7, 0, 1) * 0.28;
          ctx.electron.position.set(Math.cos(t * 2.5) * orbR, Math.sin(t * 2.5) * 0.28, Math.sin(t * 2.5) * orbR * 0.92);
        } else {
          const orbR = 0.78 + clamp((logR - 2.5) / 4.5, 0, 1) * 0.18;
          ctx.planet.position.set(Math.cos(t * 1.2) * orbR, Math.sin(t * 1.2) * 0.18, Math.sin(t * 1.2) * orbR * 0.98);
        }
      },
      render3D(vp, ctx, st) { return this.update3D(vp, ctx, st); }
    };
  }

  // ── FİZ.9.2.6: Yol, Yer Değiştirme ve Hız (Dairesel Pist + Konum Vektörleri r₁,r₂ + Yay s + Yer Değiştirme Δx) ──
  if (code === 'FİZ.9.2.6') {
    return {
      setup3D(vp) {
        const THREE = vp.THREE;
        if (!THREE) return {};
        vp.setCamera([0, 5.3, 5.5], [0, 0.25, 0]);
        addBench(vp, 6.4, 5.6, 0);
        const root = new THREE.Group();
        vp.simRoot.add(root);

        const trackRing = new THREE.Group();
        const bed = new THREE.Mesh(vp.track(new THREE.TorusGeometry(1.0, 0.11, 12, 64)), pbrMat(vp, 'castIron'));
        bed.rotation.x = Math.PI / 2;
        bed.position.y = 0.07;
        const rail = new THREE.Mesh(vp.track(new THREE.TorusGeometry(1.0, 0.025, 10, 64)), pbrMat(vp, 'brass'));
        rail.rotation.x = Math.PI / 2;
        rail.position.y = 0.14;
        trackRing.add(bed, rail);
        addContactAO(vp, root, 0, 0.004, 0, 4.8, 4.8);

        // Origin O marker
        const originPin = new THREE.Mesh(vp.track(new THREE.SphereGeometry(0.09, 16, 14)), pbrMat(vp, 'brass'));
        originPin.position.set(0, 0.14, 0);

        // Dynamic cyan traveled arc s (73 points)
        const arcPts = new Float32Array(73 * 3);
        const arcGeo = vp.track(new THREE.BufferGeometry());
        arcGeo.setAttribute('position', new THREE.BufferAttribute(arcPts, 3));
        const arcLine = new THREE.Line(
          arcGeo,
          vp.track(new THREE.LineBasicMaterial({ color: 0x06b6d4 }))
        );
        root.add(arcLine);

        const startDot = new THREE.Group();
        const startPylon = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.11, 0.15, 0.14, 16)), pbrMat(vp, 'brass'));
        const startBeacon = new THREE.Mesh(vp.track(new THREE.SphereGeometry(0.10, 16, 12)), pbrMat(vp, 'glow', 0xf59e0b));
        startBeacon.position.y = 0.12;
        startDot.add(startPylon, startBeacon);

        // Directional lab rover vehicle at P2
        const runner = new THREE.Group();
        const chassis = new THREE.Mesh(
          vp.track(new THREE.BoxGeometry(0.36, 0.12, 0.22)),
          customMat(vp, { color: 0xef4444, roughness: 0.28, metalness: 0.35 })
        );
        chassis.position.y = 0.10;
        const canopy = new THREE.Mesh(
          vp.track(new THREE.BoxGeometry(0.16, 0.07, 0.18)),
          customMat(vp, { color: 0xbae6fd, roughness: 0.15 })
        );
        canopy.position.set(0.05, 0.17, 0);
        runner.add(chassis, canopy);

        const arrR1 = vp.makeArrow3D(0x94a3b8, 0.022);
        const arrR2 = vp.makeArrow3D(0x6366f1, 0.025);
        const dispArrow = vp.makeArrow3D(0x10b981, 0.038);
        const speedArrow = vp.makeArrow3D(0x06b6d4, 0.026);
        root.add(trackRing, originPin, startDot, runner);
        return { root, trackRing, arcGeo, arcPts, startDot, runner, arrR1, arrR2, dispArrow, speedArrow };
      },
      update3D(vp, ctx, st) {
        if (!ctx?.runner) return;
        const rawR = Number(st.radius || 4);
        const R = clamp(rawR * 0.38, 0.76, 2.28);
        const phi = deg2rad(clamp(Number(st.angleDeg || 120), 5, 360));
        const dur = Math.max(1, Number(st.duration || 10));

        ctx.trackRing.scale.set(R, 1, R);
        ctx.startDot.position.set(R, 0.16, 0);
        const rx = R * Math.cos(phi);
        const rz = -R * Math.sin(phi);
        ctx.runner.position.set(rx, 0.14, rz);
        ctx.runner.rotation.y = phi + Math.PI / 2;

        // Update cyan traveled arc s along track
        const pts = ctx.arcPts;
        for (let i = 0; i <= 72; i++) {
          const a = (i / 72) * phi;
          pts[i * 3] = R * Math.cos(a);
          pts[i * 3 + 1] = 0.175;
          pts[i * 3 + 2] = -R * Math.sin(a);
        }
        ctx.arcGeo.attributes.position.needsUpdate = true;

        // Position vectors r1, r2 from O and Displacement Δx from P1 to P2
        ctx.arrR1.set([0, 0.14, 0], [R, 0, 0]);
        ctx.arrR2.set([0, 0.15, 0], [rx, 0, rz]);
        const dx = rx - R;
        const dz = rz;
        ctx.dispArrow.set([R, 0.24, 0], Math.hypot(dx, dz) > 0.05 ? [dx, 0, dz] : [0, 0, 0]);

        // Tangent speed indicator arrow scaled by average speed s / duration
        const sMeters = rawR * phi;
        const vSpeed = sMeters / dur;
        const vLen = clamp(vSpeed * 0.22, 0.22, 1.15);
        const tx = -Math.sin(phi) * vLen;
        const tz = -Math.cos(phi) * vLen;
        ctx.speedArrow.set([rx, 0.30, rz], [tx, 0, tz]);
      },
      render3D(vp, ctx, st) { return this.update3D(vp, ctx, st); }
    };
  }

  // ── FİZ.9.2.7: Hareket Türleri ve Yuvarlanma (Öteleme + Titreşim Sarkaç + Sikloid Tekerlek) ──
  if (code === 'FİZ.9.2.7') {
    return {
      setup3D(vp) {
        const THREE = vp.THREE;
        if (!THREE) return {};
        vp.setCamera([0, 3.6, 6.8], [0, 0.95, 0]);
        addBench(vp, 7.6, 3.2, 0);
        const root = new THREE.Group();
        vp.simRoot.add(root);

        // Foreground: 3. Rolling Wheel + Red Rim Reflector P + Cycloid Arch Trail
        const frontTrack = makeTrackRail(vp, root, 7.0, 0.78, 0);
        frontTrack.position.z = 0.55;
        const wheel = makeWheel3D(vp, 0.50, 0.15, 0xd4a44c);
        const wheelAO = addContactAO(vp, root, -2.85, 0.112, 0.55, 0.85, 0.45);
        const rimDot = new THREE.Mesh(
          vp.track(new THREE.SphereGeometry(0.085, 16, 14)),
          customMat(vp, { color: 0xef4444, emissive: 0xef4444, emissiveIntensity: 1.2 })
        );
        const cycPts = new Float32Array(121 * 3);
        const cycGeo = vp.track(new THREE.BufferGeometry());
        cycGeo.setAttribute('position', new THREE.BufferAttribute(cycPts, 3));
        const cycLine = new THREE.Line(
          cycGeo,
          vp.track(new THREE.LineBasicMaterial({ color: 0xef4444 }))
        );
        root.add(wheel, rimDot, cycLine);

        // Back-Left: 1. Pure Linear Translation Cart
        const backRail = makeTrackRail(vp, root, 3.1, 0.58, 0);
        backRail.position.set(-1.75, 0, -0.78);
        const transCart = makeLabCart(vp, 0x3b82f6, 0.62, 0.18, 0.36, 0.08);
        root.add(transCart.group);

        // Back-Right: 2. Harmonic Vibration Pendulum
        addRetortStand(vp, root, 1.45, 0, -0.82, 2.25, 1);
        const pendPivot = new THREE.Group();
        pendPivot.position.set(2.05, 2.15, -0.82);
        const pendArm = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.72, 0.06, 0.08)), pbrMat(vp, 'darkSteel'));
        pendArm.position.set(1.75, 2.15, -0.82);
        const pendRod = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.016, 0.016, 1.15, 10)), pbrMat(vp, 'steel'));
        pendRod.position.y = -0.575;
        const pendBob = new THREE.Mesh(
          vp.track(new THREE.SphereGeometry(0.14, 18, 16)),
          customMat(vp, { color: 0x6366f1, emissive: 0x4f46e5, emissiveIntensity: 0.35, roughness: 0.25 })
        );
        pendBob.position.y = -1.15;
        pendPivot.add(pendRod, pendBob);
        root.add(pendArm, pendPivot);

        const arrCm = vp.makeArrow3D(0x10b981, 0.028);
        const arrRim = vp.makeArrow3D(0xef4444, 0.028);
        return { root, wheel, wheelAO, rimDot, cycGeo, cycPts, transCart, pendPivot, arrCm, arrRim };
      },
      update3D(vp, ctx, st) {
        if (!ctx?.wheel) return;
        const rawR = Number(st.radius || 1.0);
        const w = Number(st.omega || 1.5);
        const t = Number(st.rollT || 0);
        const phi = w * t;
        // Exact non-slipping 2D->3D scale: 12.0 m 2D span -> 5.70 units 3D span
        const scale2Dto3D = 5.70 / 12.0;
        const R3 = rawR * scale2Dto3D;
        const xStart = -2.85;
        const yGround = 0.11;
        const cx = clamp(xStart + R3 * phi, -2.85, 2.85);
        const cy = yGround + R3;

        ctx.wheel.scale.setScalar(R3 / 0.50);
        ctx.wheel.position.set(cx, cy, 0.55);
        ctx.wheel.rotation.z = -phi;
        if (ctx.wheelAO) ctx.wheelAO.position.x = cx;

        // Rim reflector P (starts at bottom at phi = 0, exact cycloid kinematics)
        const px = xStart + R3 * (phi - Math.sin(phi));
        const py = yGround + R3 * (1 - Math.cos(phi));
        ctx.rimDot.position.set(px, py, 0.64);

        // Update 3D cycloid trail
        const pts = ctx.cycPts;
        for (let i = 0; i <= 120; i++) {
          const a = (i / 120) * phi;
          pts[i * 3] = xStart + R3 * (a - Math.sin(a));
          pts[i * 3 + 1] = yGround + R3 * (1 - Math.cos(a));
          pts[i * 3 + 2] = 0.64;
        }
        ctx.cycGeo.attributes.position.needsUpdate = true;

        // Velocity vectors: v_km (emerald) and v_P (red)
        const vSc = 0.24;
        const vCm = rawR * w;
        const vPx = rawR * w * (1 - Math.cos(phi));
        const vPy = rawR * w * Math.sin(phi);
        ctx.arrCm.set([cx, cy, 0.66], [vCm * vSc, 0, 0]);
        ctx.arrRim.set([px, py, 0.68], Math.hypot(vPx, vPy) > 0.08 ? [vPx * vSc, vPy * vSc, 0] : [0, 0, 0]);

        // Back-Left: Pure Translation Cart (wheels locked = pure translation, matching 2D wheelAngle: 0)
        const cartU = ((vCm * t) % 4.0) / 4.0;
        ctx.transCart.group.position.set(-2.85 + cartU * 2.2, 0.11, -0.78);

        // Back-Right: Harmonic Pendulum
        ctx.pendPivot.rotation.z = 0.44 * Math.cos(Math.sqrt(9.80665 / 1.5) * t);
      },
      render3D(vp, ctx, st) { return this.update3D(vp, ctx, st); }
    };
  }

  // ── FİZ.9.3.1: Katı Basıncı ve Zemin Çökmesi ──
  if (code === 'FİZ.9.3.1') {
    return {
      setup3D(vp) {
        const THREE = vp.THREE;
        if (!THREE) return {};
        vp.setCamera([4.2, 3.0, 5.6], [0, 0.9, 0]);
        addBench(vp, 6.4, 2.8, 0);
        const root = new THREE.Group();
        vp.simRoot.add(root);

        const ramp = new THREE.Group();
        const plank = new THREE.Mesh(vp.track(new THREE.BoxGeometry(4.8, 0.12, 1.85)), pbrMat(vp, 'walnut'));
        plank.castShadow = true;
        plank.receiveShadow = true;
        const rail = new THREE.Mesh(vp.track(new THREE.BoxGeometry(4.6, 0.06, 0.14)), pbrMat(vp, 'ruler'));
        rail.position.set(0, 0.09, 0.84);

        const cradle = new THREE.Mesh(vp.track(new THREE.BoxGeometry(3.48, 0.14, 1.52)), pbrMat(vp, 'castIron'));
        cradle.position.set(0, 0.08, 0);
        cradle.castShadow = true;
        cradle.receiveShadow = true;
        addContactAO(vp, ramp, 0, 0.065, 0, 3.85, 1.75);

        [-1.65, 1.65].forEach((ax) => {
          const anvil = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.18, 0.34, 1.52)), pbrMat(vp, 'castIron'));
          anvil.position.set(ax, 0.25, 0);
          anvil.castShadow = true;
          ramp.add(anvil);
        });

        const foam = new THREE.Mesh(vp.track(new THREE.BoxGeometry(3.2, 0.56, 1.38)), pbrMat(vp, 'foam'));
        foam.position.set(0, 0.34, 0);
        foam.castShadow = true;
        foam.receiveShadow = true;

        const massObj = addCalibratedMass(vp, ramp, 0, 0.62, 0, 1.0, 0.72, 0.95, 0xd97706);

        // Dial gauge on cast-iron pedestal stem
        const gFoot = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.20, 0.25, 0.08, 20)), pbrMat(vp, 'castIron'));
        gFoot.position.set(-1.95, 0.10, 0.44);
        const gStem = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.032, 0.036, 0.58, 14)), pbrMat(vp, 'steel'));
        gStem.position.set(-1.95, 0.42, 0.44);
        const gCollar = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.06, 0.06, 0.07, 16)), pbrMat(vp, 'brass'));
        gCollar.position.set(-1.95, 0.48, 0.44);
        addContactAO(vp, ramp, -1.95, 0.065, 0.44, 0.58, 0.58);
        const gauge = addDialGauge(vp, ramp, -1.95, 0.80, 0.48, 0.34, 0);

        ramp.add(plank, rail, cradle, foam, gFoot, gStem, gCollar);
        root.add(ramp);

        vp.registerDragHandle3D?.(massObj.group, {
          id: 'massDrag', controlId: 'mass', label: 'Blok Kütlesi', unit: 'kg', axis: 'y',
          min: 5, max: 60, step: 1,
          onDrag: (_pt, _vp, proj, startVal) => clamp(Math.round(startVal + proj * 35), 5, 60)
        });

        const arrG = vp.makeArrow3D(0xf59e0b, 0.032);
        const arrN = vp.makeArrow3D(0x10b981, 0.032);
        return { root, ramp, foam, block: massObj.group, gaugeNeedle: gauge.needle, arrG, arrN };
      },
      update3D(vp, ctx, st) {
        if (!ctx?.block) return;
        const rad = deg2rad(st.inclineDeg || 0);
        ctx.ramp.rotation.z = rad;
        ctx.ramp.position.set(0, 0.08 + Math.sin(rad) * 2.2, 0);
        const G = (st.mass || 20) * 9.81;
        const N = G * Math.cos(rad);
        const P = N / Math.max(0.05, st.area || 0.2);
        const sink = clamp((P / 12000) * 0.28, 0.02, 0.36);
        const foamH = Math.max(0.18, 0.56 - sink);
        ctx.foam.scale.y = foamH / 0.56;
        ctx.foam.position.y = 0.08 + foamH * 0.5;
        const wB = clamp(0.65 + (st.area || 0.2) * 3.8, 0.7, 2.5);
        const hB = clamp(0.45 + (st.mass || 20) * 0.014, 0.45, 1.05);
        ctx.block.scale.set(wB, hB / 0.72, 1.0);
        ctx.block.position.set(0, 0.08 + foamH, 0);
        if (ctx.gaugeNeedle) ctx.gaugeNeedle.rotation.z = clamp(1.1 - (P / 12000) * 2.2, -1.25, 1.25);
        const yMid = 0.08 + foamH + hB * 0.5;
        const by = ctx.ramp.position.y + yMid * Math.cos(rad);
        const bx = -yMid * Math.sin(rad);
        ctx.arrG.set([bx - wB * 0.62, by + hB * 0.35, 0], [0, -clamp(G * 0.0028, 0.45, 1.2), 0]);
        ctx.arrN.set([bx + wB * 0.62, by - hB * 0.35, 0], [-Math.sin(rad) * clamp(N * 0.0028, 0.45, 1.2), Math.cos(rad) * clamp(N * 0.0028, 0.45, 1.2), 0]);
      },
      render3D(vp, ctx, st) { return this.update3D(vp, ctx, st); }
    };
  }

  // ── FİZ.9.3.2: Sıvı Basıncı ve Bileşik Kaplar (4 Farklı Şekilli Birleşik Kol + Sonda) ──
  if (code === 'FİZ.9.3.2') {
    return {
      setup3D(vp) {
        const THREE = vp.THREE;
        if (!THREE) return {};
        vp.setCamera([0, 2.8, 6.2], [0, 1.1, 0]);
        addBench(vp, 6.2, 2.6, 0);
        const root = new THREE.Group();
        vp.simRoot.add(root);

        const cradle = new THREE.Mesh(vp.track(new THREE.BoxGeometry(4.65, 0.08, 0.75)), pbrMat(vp, 'castIron'));
        cradle.position.set(0, 0.04, 0);
        addContactAO(vp, root, 0, 0.004, 0, 4.9, 1.0);
        const manifold = new THREE.Mesh(vp.track(new THREE.BoxGeometry(4.4, 0.24, 0.45)), pbrMat(vp, 'glass'));
        manifold.position.set(0, 0.18, 0);
        const manLiquid = new THREE.Mesh(vp.track(new THREE.BoxGeometry(4.32, 0.18, 0.38)), customMat(vp, { color: 0x06b6d4, transparent: true, opacity: 0.72, roughness: 0.08 }));
        manLiquid.position.set(0, 0.18, 0);
        root.add(cradle, manifold, manLiquid);

        const specs = [
          { x: -1.65, rTop: 0.36, rBot: 0.36, tilt: 0 },
          { x: -0.55, rTop: 0.52, rBot: 0.22, tilt: 0 },
          { x: 0.55, rTop: 0.2, rBot: 0.2, tilt: 0.28 },
          { x: 1.65, rTop: 0.14, rBot: 0.14, tilt: 0 }
        ];
        const liqs = [];
        specs.forEach((sp) => {
          const collar = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(sp.rBot * 1.12, sp.rBot * 1.18, 0.10, 20)), pbrMat(vp, 'brass'));
          collar.position.set(sp.x, 0.28, 0);
          const glass = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(sp.rTop, sp.rBot, 2.1, 20, 1, true)), pbrMat(vp, 'glass'));
          glass.position.set(sp.x, 1.30, 0);
          glass.rotation.z = sp.tilt;
          const liq = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(sp.rTop * 0.9, sp.rBot * 0.9, 1.7, 18)), manLiquid.material);
          liq.position.set(sp.x, 1.10, 0);
          liq.rotation.z = sp.tilt;
          root.add(collar, glass, liq);
          liqs.push(liq);
        });

        addRetortStand(vp, root, -2.55, 0, -0.35, 2.4, 1);
        addDialGauge(vp, root, -2.55, 2.15, -0.22, 0.26, 0);

        const probe = new THREE.Mesh(vp.track(new THREE.SphereGeometry(0.12, 16, 14)), pbrMat(vp, 'glow', 0xef4444));
        root.add(probe);
        makeDragKnob(vp, root, {
          id: 'depthKnob', controlId: 'depth', label: 'Sonda Derinliği (h)', axis: 'y',
          x: -1.65, y: 1.0, z: 0.45,
          onDrag: (pt) => {
            const val = clamp(Math.round(((1.9 - pt.y) / 1.55) * 1.9 * 20 + 0.1) / 20, 0.1, 2.0);
            return val;
          }
        });
        return { root, manLiquid, probe };
      },
      update3D(vp, ctx, st) {
        if (!ctx?.probe) return;
        const d = st.density || 1000;
        const g = Number(st.gravity || 9.81);
        const hex = d >= 10000 ? 0x94a3b8 : d >= 1200 ? 0xf59e0b : d <= 850 ? 0xfacc15 : 0x0ea5e9;
        ctx.manLiquid.material.color.setHex(hex);
        const pNorm = clamp(((st.depth || 1.2) * d * g) / 60000, 0.15, 1.4);
        ctx.manLiquid.scale.y = pNorm;
        const yProbe = 1.9 - clamp(((st.depth || 1.2) - 0.1) / 1.9, 0, 1) * 1.55;
        ctx.probe.position.set(clamp((st.probeX ?? -4.2) * 0.35, -1.7, 1.7), yProbe, 0);
      },
      render3D(vp, ctx, st) { return this.update3D(vp, ctx, st); }
    };
  }

  // ── FİZ.9.3.3: Pascal İlkesi ve Hidrolik Pres ──
  if (code === 'FİZ.9.3.3') {
    return {
      setup3D(vp) {
        const THREE = vp.THREE;
        if (!THREE) return {};
        vp.setCamera([0.70, 3.34, 6.64], [0, 1.39, 0]);
        addBench(vp, 6.4, 2.6, 0);
        const root = new THREE.Group();
        vp.simRoot.add(root);

        const pressFrame = new THREE.Mesh(vp.track(new THREE.BoxGeometry(4.2, 0.10, 1.35)), pbrMat(vp, 'castIron'));
        pressFrame.position.y = 0.05;
        addContactAO(vp, root, 0, 0.004, 0, 4.5, 1.6);

        const pipeGlass = customMat(vp, {
          color: 0x90c1d9, transparent: true, opacity: 0.21, roughness: 0.16, depthWrite: false, side: THREE.DoubleSide
        });
        const basePipe = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.168, 0.168, 2.65, 24)), pipeGlass);
        basePipe.rotation.z = Math.PI / 2;
        basePipe.position.set(-0.05, 0.25, 0);
        basePipe.renderOrder = 4;
        const liqMat = customMat(vp, { color: 0x06b6d4, transparent: true, opacity: 0.72, roughness: 0.08 });
        const baseLiq = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.14, 0.14, 2.60, 24)), liqMat);
        baseLiq.rotation.z = Math.PI / 2;
        baseLiq.position.copy(basePipe.position);
        baseLiq.renderOrder = 3;

        const flangeL = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.52, 0.54, 0.08, 24)), pbrMat(vp, 'brass'));
        flangeL.position.set(-1.3, 0.28, 0);
        const flangeR = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(1.04, 1.06, 0.08, 28)), pbrMat(vp, 'brass'));
        flangeR.position.set(1.2, 0.28, 0);

        const cL = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.45, 0.45, 1.9, 24, 1, true)), pipeGlass);
        cL.position.set(-1.3, 1.18, 0);
        const cR = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.95, 0.95, 1.9, 28, 1, true)), pipeGlass);
        cR.position.set(1.2, 1.18, 0);
        cL.renderOrder = cR.renderOrder = 4;
        const machined = pbrMat(vp, 'steel');
        const brass = pbrMat(vp, 'brass');
        const wheelMat = pbrMat(vp, 'darkSteel');
        const caps = [
          { x: -1.3, radius: 0.45, tank: cL, base: flangeL },
          { x: 1.2, radius: 0.95, tank: cR, base: flangeR }
        ].map(({ x, radius, tank, base }) => {
          const rim = new THREE.Mesh(vp.track(new THREE.TorusGeometry(radius, 0.037, 10, 36)), brass);
          rim.rotation.x = Math.PI / 2;
          rim.position.set(x, 2.13, 0);
          const foot = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(radius * 1.1, radius * 1.16, 0.16, 24)), wheelMat);
          foot.position.set(x, 0.17, 0);
          const marks = [];
          for (let i = 0; i < 5; i++) {
            const mark = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.09, 0.012, 0.026)), machined);
            mark.position.set(x, 0.54 + i * 0.30, radius);
            root.add(mark);
            marks.push(mark);
          }
          root.add(rim, foot);
          return { rim, foot, x, radius, marks, tank, base };
        });
        const plunger = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.058, 0.058, 0.68, 16)), machined);
        const lever = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.12, 0.12, 0.29, 18)), brass);
        lever.rotation.x = Math.PI / 2;
        root.add(plunger, lever);
        const liqL = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.41, 0.41, 1, 20)), liqMat);
        const liqR = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.91, 0.91, 1, 24)), liqMat);
        const pistL = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.42, 0.42, 0.14, 20)), pbrMat(vp, 'steel'));
        const pistR = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.92, 0.92, 0.16, 24)), pbrMat(vp, 'steel'));
        const loadCartObj = makeLabCart(vp, 0x2563eb, 0.96, 0.26, 0.62, 0.11);
        const meter = addDialGauge(vp, root, -0.05, 0.68, 0.42, 0.26, 0);
        const display = addInstrumentDisplay(vp, root, [-0.36, 2.60, -0.59], 3.26, 0.73);

        root.add(pressFrame, basePipe, baseLiq, flangeL, flangeR, cL, cR, liqL, liqR, pistL, pistR, loadCartObj.group);

        if (typeof vp.registerDragHandle3D === 'function') {
          vp.registerDragHandle3D(pistL, {
            id: 'pascalH1',
            controlId: 'h1',
            label: 'Küçük Piston İnişi (h₁)',
            unit: 'm',
            axis: 'y',
            min: 0.05,
            max: 0.5,
            step: 0.05,
            onDrag: (pt) => clamp(Math.round((1.75 - pt.y) / 1.55 * 20) / 20, 0.05, 0.5)
          });
        }

        const arrF1 = vp.makeArrow3D(0xef4444, 0.036);
        const arrF2 = vp.makeArrow3D(0x10b981, 0.044);
        return { root, caps, meter, display, plunger, lever, liqL, liqR, pistL, pistR, loadCar: loadCartObj.group, arrF1, arrF2 };
      },
      update3D(vp, ctx, st) {
        if (!ctx?.pistL) return;
        const gain = st.a2 / st.a1;
        const yL = 1.75 - st.h1 * 1.55;
        const rise = st.h1 / gain;
        const yR = 0.82 + rise * 1.55;
        const pressure = st.f1 / st.a1;
        const output = pressure * st.a2;
        const side = [[st.a1, yL, ctx.liqL, ctx.pistL], [st.a2, yR, ctx.liqR, ctx.pistR]];
        ctx.caps.forEach(({ rim, foot, x, radius, marks, tank, base }, i) => {
          const [area, y, liquid, piston] = side[i];
          const scale = 1.23 * Math.sqrt(area) / radius;
          for (const part of [rim, foot, tank, base, piston, liquid]) {
            part.scale.x = scale;
            part.scale.z = scale;
          }
          liquid.scale.y = y - 0.32;
          liquid.position.set(x, (0.32 + y) * 0.5, 0);
          piston.position.set(x, y, 0);
          marks.forEach(mark => { mark.position.z = radius * scale + 0.013; });
        });
        const smallX = ctx.caps[0].x;
        const largeX = ctx.caps[1].x;
        ctx.plunger.position.set(smallX, yL + 0.4, 0);
        ctx.lever.position.set(smallX, yL + 0.76, 0);
        ctx.loadCar.position.set(largeX, yR + 0.08, 0);
        ctx.meter.needle.rotation.z = lerp(-Math.PI * 0.64, Math.PI * 0.64, clamp(pressure / 120000, 0, 1));
        const fScale = clamp((st.f1 || 200) / 500, 0.14, 1.4);
        const vectors = vp.showVectors !== false;
        ctx.arrF1.set([smallX, yL + 1.22, 0], [0, vectors ? -Math.min(0.69, 0.40 * fScale) : 0, 0]);
        ctx.arrF2.set([largeX, yR + 0.60, 0], [0, vectors ? clamp(Math.log10(1 + output) * 0.25, 0.28, 1.03) : 0, 0]);
        const reading = `P = ${fmt(pressure / 1000, 1)} kPa   ·   F₂ = ${fmt(output, 0)} N`;
        const travel = `h₂ = ${fmt(rise * 100, 2)} cm   ·   A₂/A₁ = ${fmt(gain, 1)}`;
        ctx.display.paint(`${reading}|${travel}`, g => {
          g.textAlign = 'center';
          g.fillStyle = '#e9fbff';
          g.font = '600 32px system-ui';
          g.fillText(reading, 256, 41);
          g.fillStyle = '#acd9e9';
          g.font = '500 27px system-ui';
          g.fillText(travel, 256, 83);
        });
      },
      render3D(vp, ctx, st) { return this.update3D(vp, ctx, st); }
    };
  }

  // ── FİZ.9.3.4: Açık Hava Basıncı ve Torricelli Barometresi ──
  if (code === 'FİZ.9.3.4') {
    return {
      setup3D(vp) {
        const THREE = vp.THREE;
        if (!THREE) return {};
        vp.setCamera([0, 2.8, 5.6], [0, 1.35, 0]);
        addBench(vp, 5.4, 2.6, 0);
        const root = new THREE.Group();
        vp.simRoot.add(root);

        const tray = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(1.42, 1.48, 0.08, 32)), pbrMat(vp, 'castIron'));
        tray.position.set(0, 0.04, 0);
        addContactAO(vp, root, 0, 0.004, 0, 3.1, 3.1);
        const poolMat = customMat(vp, { color: 0x94a3b8, metalness: 0.78, roughness: 0.18 });
        const basin = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(1.3, 1.3, 0.45, 28, 1, true)), pbrMat(vp, 'glass'));
        basin.position.set(0, 0.29, 0);
        const basinRim = new THREE.Mesh(vp.track(new THREE.TorusGeometry(1.3, 0.028, 10, 36)), pbrMat(vp, 'brass'));
        basinRim.rotation.x = Math.PI / 2;
        basinRim.position.set(0, 0.51, 0);
        const pool = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(1.24, 1.24, 0.32, 26)), poolMat);
        pool.position.set(0, 0.22, 0);

        addRetortStand(vp, root, -1.65, 0, -0.3, 2.45, 1);

        const pivot = new THREE.Group();
        pivot.position.set(0, 0.32, 0);
        const tube = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.14, 0.14, 2.5, 22, 1, true)), pbrMat(vp, 'glass'));
        tube.position.y = 1.25;
        const tubeCap = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.15, 0.15, 0.06, 20)), pbrMat(vp, 'brass'));
        tubeCap.position.y = 2.51;
        const scaleStrip = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.14, 2.35, 0.02)), pbrMat(vp, 'ruler'));
        scaleStrip.position.set(-0.24, 1.22, 0);
        const col = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.11, 0.11, 1, 18)), poolMat);
        pivot.add(tube, tubeCap, scaleStrip, col);
        root.add(tray, basin, basinRim, pool, pivot);
        const readout = addInstrumentDisplay(vp, root, [1.57, 1.43, 0.2], 1.52);
        return { root, poolMat, pivot, col, readout };
      },
      update3D(vp, ctx, st) {
        if (!ctx?.pivot) return;
        const isWater = Number(st.fluidRho) === 1000;
        ctx.poolMat.color.setHex(isWater ? 0x06b6d4 : 0xcbd5e1);
        ctx.poolMat.metalness = isWater ? 0.15 : 0.85;
        const { pressure, height, length } = barometerColumn(st);
        // Scale the tube to its own fluid so both fluid columns remain readable.
        const referenceHeight = CONST.P_atm / (st.fluidRho * CONST.g);
        ctx.pivot.rotation.z = -deg2rad(st.tiltDeg);
        const columnLength = 1.65 * length / referenceHeight;
        ctx.col.scale.y = columnLength;
        ctx.col.position.y = columnLength * 0.5;
        const label = `${fmt(height, 2)} m • ${fmt(pressure / 1000, 1)} kPa`;
        ctx.readout?.paint(label, canvas => {
          canvas.textAlign = 'center';
          canvas.fillStyle = '#b6c7df';
          canvas.font = '600 30px system-ui';
          canvas.fillText(isWater ? 'Su · dikey yükseklik' : 'Cıva · dikey yükseklik', 256, 80);
          canvas.fillStyle = '#f8fafc';
          canvas.font = '600 42px system-ui';
          canvas.fillText(label, 256, 150);
        });
      },
      render3D(vp, ctx, st) { return this.update3D(vp, ctx, st); }
    };
  }

  // ── FİZ.9.3.6: Kaldırma Kuvvetinin Kökeni (Üst/Alt Hidrostatik Basınç Farkı) ──
  if (code === 'FİZ.9.3.6') {
    return {
      setup3D(vp) {
        const THREE = vp.THREE;
        if (!THREE) return {};
        vp.setCamera([4.2, 3.0, 5.4], [0, 1.2, 0]);
        addBench(vp, 5.6, 2.6, 0);
        const root = new THREE.Group();
        vp.simRoot.add(root);

        const tankBase = new THREE.Mesh(vp.track(new THREE.BoxGeometry(3.56, 0.10, 2.36)), pbrMat(vp, 'castIron'));
        tankBase.position.y = 0.05;
        addContactAO(vp, root, 0, 0.004, 0, 3.85, 2.6);
        const postGeo = vp.track(new THREE.BoxGeometry(0.08, 2.65, 0.08));
        [[-1.72, -1.12], [1.72, -1.12], [-1.72, 1.12], [1.72, 1.12]].forEach(([px, pz]) => {
          const p = new THREE.Mesh(postGeo, pbrMat(vp, 'darkSteel'));
          p.position.set(px, 1.35, pz);
          root.add(p);
        });
        const tank = new THREE.Mesh(vp.track(new THREE.BoxGeometry(3.4, 2.6, 2.2)), pbrMat(vp, 'glass'));
        tank.position.y = 1.35;
        const liq = new THREE.Mesh(vp.track(new THREE.BoxGeometry(3.32, 2.3, 2.12)), customMat(vp, { color: 0x0ea5e9, transparent: true, opacity: 0.32, depthWrite: false }));
        liq.position.y = 1.20;

        const block = new THREE.Group();
        const blkBody = new THREE.Mesh(vp.track(new THREE.BoxGeometry(1.1, 1, 1.1)), pbrMat(vp, 'brass', 0xf59e0b));
        const blkBand = new THREE.Mesh(vp.track(new THREE.BoxGeometry(1.13, 0.14, 1.13)), pbrMat(vp, 'darkSteel'));
        const eyeRing = new THREE.Mesh(vp.track(new THREE.TorusGeometry(0.11, 0.022, 8, 20)), pbrMat(vp, 'steel'));
        eyeRing.position.y = 0.56;
        block.add(blkBody, blkBand, eyeRing);

        root.add(tankBase, tank, liq, block);
        if (typeof vp.registerDragHandle3D === 'function') {
          vp.registerDragHandle3D(block, {
            id: 'buoyancyDepth',
            controlId: 'depth',
            label: 'Üst Yüzey Derinliği (h₁)',
            unit: 'm',
            axis: 'y',
            min: 0.2,
            max: 2.2,
            step: 0.1,
            onDrag: (pt) => clamp(Math.round(((1.63 - pt.y) / 0.65) * 10) / 10, 0.2, 2.2)
          });
        }
        const arrTop = vp.makeArrow3D(0xef4444, 0.036);
        const arrBot = vp.makeArrow3D(0x10b981, 0.044);
        const arrL = vp.makeArrow3D(0x38bdf8, 0.025);
        const arrR = vp.makeArrow3D(0x38bdf8, 0.025);
        return { root, block, arrTop, arrBot, arrL, arrR };
      },
      update3D(vp, ctx, st) {
        if (!ctx?.block) return;
        const hBlock = clamp((st.blockH || 0.8) * 0.8, 0.35, 1.1);
        const wBlock = clamp(0.75 + (st.area || 0.4) * 1.1, 0.7, 1.5);
        ctx.block.scale.set(wBlock, hBlock, wBlock);
        const cy = clamp(1.95 - (st.depth || 0.8) * 0.65 - hBlock * 0.5, 0.65, 1.75);
        ctx.block.position.set(0, cy, 0);
        const densityScale = (st.rhoL ?? 1000) / 1000;
        const fTopLen = (st.depth ?? 0.8) * 0.35 * densityScale;
        const fBotLen = fTopLen + (st.blockH ?? 0.8) * 0.35 * densityScale;
        ctx.arrTop.set([0, cy + hBlock * 0.5 + fTopLen, 0], [0, -fTopLen, 0]);
        ctx.arrBot.set([0, cy - hBlock * 0.5 - fBotLen, 0], [0, fBotLen, 0]);
        const lat = (fTopLen + fBotLen) * 0.35;
        ctx.arrL.set([-wBlock * 0.5 - lat, cy, 0], [lat, 0, 0]);
        ctx.arrR.set([wBlock * 0.5 + lat, cy, 0], [-lat, 0, 0]);
      },
      render3D(vp, ctx, st) { return this.update3D(vp, ctx, st); }
    };
  }

  // ── FİZ.9.4.1 / 9.4.2 / 9.4.3 / 9.4.4 / 9.4.5: Isı ve Sıcaklık Deney Setleri ──
  if (code === 'FİZ.9.4.1' || code === 'FİZ.9.4.4') {
    const isDual = code === 'FİZ.9.4.1';
    return {
      setup3D(vp) {
        const THREE = vp.THREE;
        if (!THREE) return {};
        vp.setCamera([3.8, 3.0, 5.4], [0, 1.0, 0]);
        addBench(vp, 6.2, 2.8, 0);
        const root = new THREE.Group();
        vp.simRoot.add(root);

        if (isDual) {
          [-1.35, 1.35].forEach((bx) => {
            const plate = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.84, 0.90, 0.14, 24)), pbrMat(vp, 'castIron'));
            plate.position.set(bx, 0.07, 0);
            const trim = new THREE.Mesh(vp.track(new THREE.TorusGeometry(0.82, 0.025, 10, 30)), pbrMat(vp, 'brass'));
            trim.rotation.x = Math.PI / 2;
            trim.position.set(bx, 0.14, 0);
            addContactAO(vp, root, bx, 0.004, 0, 2.0, 2.0);
            root.add(plate, trim);
          });
          const bA = addBeakerWithFluid(vp, root, -1.35, 0.16, 0, 0.72, 1.5, 0x0ea5e9);
          const bB = addBeakerWithFluid(vp, root, 1.35, 0.16, 0, 0.72, 1.5, 0x0ea5e9);
          addRetortStand(vp, root, -2.55, 0, 0, 2.15, 1);
          addRetortStand(vp, root, 2.55, 0, 0, 2.15, -1);
          const thA = makeThermometerStem(vp, root, -2.28, 0.06, 0.18, 1.55);
          const thB = makeThermometerStem(vp, root, 2.28, 0.06, 0.18, 1.55);
          return { root, bA, bB, mercA: thA.mercury, mercB: thB.mercury };
        }
        const calBase = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(1.24, 1.32, 0.12, 28)), pbrMat(vp, 'castIron'));
        calBase.position.set(0, 0.06, 0);
        addContactAO(vp, root, 0, 0.004, 0, 2.8, 2.8);
        const outer = new THREE.Mesh(
          vp.track(new THREE.CylinderGeometry(1.15, 1.15, 1.7, 28, 1, true)),
          customMat(vp, { color: 0x94a3b8, transparent: true, opacity: 0.35, roughness: 0.25 })
        );
        outer.position.set(0, 0.95, 0);
        const lidRing = new THREE.Mesh(vp.track(new THREE.TorusGeometry(1.15, 0.045, 10, 36)), pbrMat(vp, 'brass'));
        lidRing.rotation.x = Math.PI / 2;
        lidRing.position.set(0, 1.80, 0);
        const b = addBeakerWithFluid(vp, root, 0, 0.12, 0, 0.98, 1.65, 0x3b82f6);
        const hotBlkMat = customMat(vp, { color: 0xef4444, emissive: 0xef4444, emissiveIntensity: 0.4, roughness: 0.28, metalness: 0.35 });
        const hotBlk = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.65, 0.55, 0.65)), hotBlkMat);
        hotBlk.position.set(0, 0.5, 0);
        addRetortStand(vp, root, -1.75, 0, 0, 2.2, 1);
        addDialGauge(vp, root, -1.75, 1.98, 0.12, 0.26, 0);
        root.add(calBase, outer, lidRing, hotBlk);
        return { root, b, hotBlkMat };
      },
      update3D(vp, ctx, st) {
        if (isDual) {
          const { tA, tB } = liquidHeating(st);
          const hA = clamp((tA - 20) / 140, 0.1, 1) * 1.45;
          const hB = clamp((tB - 20) / 140, 0.1, 1) * 1.45;
          ctx.mercA.scale.y = hA;
          ctx.mercA.position.y = 0.25 + hA * 0.5;
          ctx.mercB.scale.y = hB;
          ctx.mercB.position.y = 0.25 + hB * 0.5;
          ctx.bA.fluidMat.color.setHSL(lerp(0.55, 0.04, clamp((tA - 20) / 100, 0, 1)), 0.85, 0.52);
          ctx.bB.fluidMat.color.setHSL(lerp(0.55, 0.04, clamp((tB - 20) / 100, 0, 1)), 0.85, 0.52);
        } else {
          const { curT1, curT2 } = calorimeter(st);
          ctx.hotBlkMat.color.setHSL(lerp(0.6, 0.02, clamp((curT1 - 15) / 80, 0, 1)), 0.85, 0.52);
          ctx.hotBlkMat.emissive.setHSL(lerp(0.6, 0.02, clamp((curT1 - 15) / 80, 0, 1)), 0.85, 0.35);
          ctx.b.fluidMat.color.setHSL(lerp(0.6, 0.06, clamp((curT2 - 15) / 80, 0, 1)), 0.82, 0.52);
        }
      },
      render3D(vp, ctx, st) { return this.update3D(vp, ctx, st); }
    };
  }

  if (code === 'FİZ.9.4.2') {
    return {
      setup3D(vp) {
        const THREE = vp.THREE;
        if (!THREE) return {};
        vp.setCamera([0.2, 3.2, 6.4], [0, 1.0, 0]);
        addBench(vp, 7.6, 2.8, 0);
        const root = new THREE.Group();
        vp.simRoot.add(root);

        addLabPowerSupply(vp, root, -3.1, 0, 0.52, 0.32);
        addRetortStand(vp, root, -2.75, 0, -0.52, 2.25, 1);
        const railBar = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.022, 0.022, 5.2, 12)), pbrMat(vp, 'steel'));
        railBar.rotation.z = Math.PI / 2;
        railBar.position.set(0.1, 1.98, -0.45);
        root.add(railBar);

        const specs = [
          { x: -1.65, col: 0x06b6d4, c: 4184 },
          { x: -0.45, col: 0x94a3b8, c: 900 },
          { x: 0.75, col: 0x6366f1, c: 450 },
          { x: 1.95, col: 0xf97316, c: 385 }
        ];
        const items = specs.map((sp) => {
          const base = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.98, 0.12, 0.98)), pbrMat(vp, 'castIron'));
          base.position.set(sp.x, 0.06, 0);
          addContactAO(vp, root, sp.x, 0.004, 0, 1.2, 1.2);
          const ceramicPad = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.38, 0.40, 0.05, 22)), pbrMat(vp, 'ceramic'));
          ceramicPad.position.set(sp.x, 0.14, 0);
          const coilRing = new THREE.Mesh(vp.track(new THREE.TorusGeometry(0.28, 0.025, 8, 24)), pbrMat(vp, 'glow', 0xf97316));
          coilRing.rotation.x = Math.PI / 2;
          coilRing.position.set(sp.x, 0.17, 0);

          const blk = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.34, 0.36, 0.65, 22)), customMat(vp, { color: sp.col, roughness: 0.30, metalness: 0.35 }));
          blk.position.set(sp.x, 0.50, 0);
          blk.castShadow = true;
          const collar = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.36, 0.36, 0.08, 22)), pbrMat(vp, 'brass'));
          collar.position.set(sp.x, 0.45, 0);

          const therm = makeThermometerStem(vp, root, sp.x, 0.12, -0.45, 1.75);
          const clampRing = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.14, 0.09, 0.14)), pbrMat(vp, 'brass'));
          clampRing.position.set(sp.x, 1.98, -0.45);
          root.add(base, ceramicPad, coilRing, blk, collar, clampRing);
          return { bar: therm.mercury, c: sp.c };
        });

        addBindingPostPair(vp, root, -2.0, -1.75, 0.12, 0.42);
        addJumperCable(vp, root, [-3.35, 0.14, 0.85], [-2.0, 0.24, 0.42], 0.18, 0xef4444);
        addJumperCable(vp, root, [-3.18, 0.14, 0.85], [-1.75, 0.24, 0.42], 0.22, 0x1e293b);
        return { root, items };
      },
      update3D(vp, ctx, st) {
        if (!ctx?.items) return;
        const Q = (st.power ?? 400) * (st.timeS ?? 0);
        ctx.items.forEach((it) => {
          const T = 20 + Q / (Math.max(0.2, st.mass || 1) * it.c);
          const h = clamp(T / 350, 0.12, 1.85);
          it.bar.scale.y = h;
          it.bar.position.y = 0.45 + h * 0.5;
        });
      },
      render3D(vp, ctx, st) { return this.update3D(vp, ctx, st); }
    };
  }

  if (code === 'FİZ.9.4.3') {
    return {
      setup3D(vp) {
        const THREE = vp.THREE;
        if (!THREE) return {};
        vp.setCamera([3.6, 2.8, 5.2], [0, 1.0, 0]);
        addBench(vp, 5.4, 2.6, 0);
        const root = new THREE.Group();
        vp.simRoot.add(root);

        const burnerBase = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.45, 0.55, 0.14, 24)), pbrMat(vp, 'castIron'));
        burnerBase.position.y = 0.07;
        addContactAO(vp, root, 0, 0.004, 0, 1.4, 1.4);
        const nozzle = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.12, 0.15, 0.32, 18)), pbrMat(vp, 'brass'));
        nozzle.position.y = 0.24;
        const flame = new THREE.Mesh(vp.track(new THREE.ConeGeometry(0.22, 0.36, 16)), pbrMat(vp, 'glow', 0xf97316));
        flame.position.y = 0.52;
        const ring = new THREE.Mesh(vp.track(new THREE.TorusGeometry(0.92, 0.04, 10, 28)), pbrMat(vp, 'darkSteel'));
        ring.rotation.x = Math.PI / 2;
        ring.position.y = 0.62;
        const gauze = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.90, 0.90, 0.02, 24)), pbrMat(vp, 'steel'));
        gauze.position.y = 0.62;
        addRetortStand(vp, root, -1.65, 0, 0, 2.55, 1);
        const b = addBeakerWithFluid(vp, root, 0, 0.64, 0, 0.85, 1.75, 0x06b6d4);
        const ice = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.75, 0.65, 0.75)), pbrMat(vp, 'glass', 0xe0f2fe));
        ice.position.y = 1.25;
        const steamDots = Array.from({ length: 10 }, () => {
          const s = new THREE.Mesh(vp.track(new THREE.SphereGeometry(0.06, 10, 8)), customMat(vp, { color: 0xe2e8f0, transparent: true, opacity: 0.7 }));
          root.add(s);
          return s;
        });
        root.add(burnerBase, nozzle, flame, ring, gauze, ice);
        return { root, b, ice, steamDots, flame };
      },
      update3D(vp, ctx, st) {
        if (!ctx?.ice) return;
        const { fIce, fWater, fSteam } = solveWaterPhase(st.mass, st.qKJ);
        ctx.ice.visible = fIce > 0.02;
        ctx.ice.scale.setScalar(Math.cbrt(fIce));
        ctx.b.fluid.visible = fWater > 0.01;
        ctx.b.fluid.scale.y = 1.25 * fWater;
        ctx.b.fluid.position.y = 0.68 + ctx.b.fluid.scale.y * 0.5;
        const t = Number(st.t || 0);
        if (ctx.flame) ctx.flame.scale.set(1, 0.9 + Math.sin(t * 14) * 0.14, 1);
        ctx.steamDots.forEach((d, idx) => {
          d.visible = fSteam > 0.01;
          const u = (t * 0.65 + idx * 0.1) % 1;
          d.position.set(Math.sin(idx * 2.1 + u * 4) * 0.45, 1.45 + u * 1.4, Math.cos(idx * 1.7) * 0.35);
        });
      },
      render3D(vp, ctx, st) { return this.update3D(vp, ctx, st); }
    };
  }

  // ── FİZ.9.4.5: Isı Aktarım Yolları (0: İletim Çubuğu, 1: Konveksiyon Tankı, 2: Işıma Fanusu) ──
  return {
    setup3D(vp) {
      const THREE = vp.THREE;
      if (!THREE) return {};
      vp.setCamera([0, 3.0, 5.8], [0, 1.0, 0]);
      addBench(vp, 6.4, 2.8, 0);
      const root = new THREE.Group();
      vp.simRoot.add(root);

      const g0 = new THREE.Group();
      addLabPowerSupply(vp, g0, -2.55, 0, 0.78, 0.42);
      const hotStand = new THREE.Mesh(vp.track(new THREE.BoxGeometry(1.05, 0.10, 1.05)), pbrMat(vp, 'castIron'));
      hotStand.position.set(-1.95, 0.05, -0.15);
      const hotBlk = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.86, 1.15, 0.86)), pbrMat(vp, 'glow', 0xef4444));
      hotBlk.position.set(-1.95, 0.68, -0.15);
      const coldStand = new THREE.Mesh(vp.track(new THREE.BoxGeometry(1.05, 0.10, 1.05)), pbrMat(vp, 'castIron'));
      coldStand.position.set(2.05, 0.05, -0.15);
      const coldBlk = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.86, 1.15, 0.86)), customMat(vp, { color: 0x3b82f6, roughness: 0.28, metalness: 0.25 }));
      coldBlk.position.set(2.05, 0.68, -0.15);
      addContactAO(vp, g0, -1.95, 0.004, -0.15, 1.3, 1.3);
      addContactAO(vp, g0, 2.05, 0.004, -0.15, 1.3, 1.3);

      const rod = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.15, 0.15, 3.3, 20)), pbrMat(vp, 'copper'));
      rod.rotation.z = Math.PI / 2;
      rod.position.set(0.05, 0.68, -0.15);
      [-1.1, 0.05, 1.2].forEach((cx) => {
        const collar = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.20, 0.20, 0.08, 18)), pbrMat(vp, 'brass'));
        collar.rotation.z = Math.PI / 2;
        collar.position.set(cx, 0.68, -0.15);
        const post = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.03, 0.04, 0.62, 12)), pbrMat(vp, 'castIron'));
        post.position.set(cx, 0.34, -0.15);
        const miniGauge = addDialGauge(vp, g0, cx, 1.08, -0.15, 0.17, 0);
        void miniGauge;
        g0.add(collar, post);
      });
      addJumperCable(vp, g0, [-2.75, 0.14, 1.15], [-2.15, 0.22, 0.28], 0.16, 0xef4444);
      addJumperCable(vp, g0, [-2.55, 0.14, 1.15], [-1.75, 0.22, 0.28], 0.20, 0x1e293b);
      g0.add(hotStand, hotBlk, coldStand, coldBlk, rod);

      const g1 = new THREE.Group();
      const convPad = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(1.32, 1.38, 0.12, 28)), pbrMat(vp, 'castIron'));
      convPad.position.set(0, 0.06, 0);
      addContactAO(vp, g1, 0, 0.004, 0, 2.9, 2.9);
      const tank = addBeakerWithFluid(vp, g1, 0, 0.14, 0, 1.2, 1.75, 0x06b6d4);
      addRetortStand(vp, g1, -1.85, 0, 0, 2.25, 1);
      const convBeads = Array.from({ length: 12 }, (_, idx) => {
        const s = new THREE.Mesh(vp.track(new THREE.SphereGeometry(0.08, 10, 8)), pbrMat(vp, 'glow', idx % 2 === 0 ? 0xef4444 : 0x38bdf8));
        g1.add(s);
        return s;
      });
      g1.add(convPad);
      void tank;

      const g2 = new THREE.Group();
      const domePlate = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(1.56, 1.62, 0.10, 32)), pbrMat(vp, 'castIron'));
      domePlate.position.y = 0.05;
      const sealRing = new THREE.Mesh(vp.track(new THREE.TorusGeometry(1.45, 0.032, 10, 42)), pbrMat(vp, 'brass'));
      sealRing.rotation.x = Math.PI / 2;
      sealRing.position.y = 0.10;
      addContactAO(vp, g2, 0, 0.004, 0, 3.4, 3.4);
      const dome = new THREE.Mesh(vp.track(new THREE.SphereGeometry(1.45, 28, 20, 0, Math.PI * 2, 0, Math.PI * 0.5)), pbrMat(vp, 'glass'));
      dome.position.y = 0.10;
      addOpticalPost(vp, g2, -0.7, 0.10, 0, 0.55);
      const irBulb = new THREE.Mesh(vp.track(new THREE.SphereGeometry(0.26, 20, 16)), pbrMat(vp, 'glow', 0xf97316));
      irBulb.position.set(-0.7, 0.68, 0);
      addOpticalPost(vp, g2, 0.75, 0.10, 0, 0.52);
      const targetPl = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.14, 0.75, 0.75)), pbrMat(vp, 'darkSteel'));
      targetPl.position.set(0.75, 0.68, 0);
      addDialGauge(vp, g2, 0.92, 0.68, 0, 0.22, Math.PI / 2);
      g2.add(domePlate, sealRing, dome, irBulb, targetPl);

      root.add(g0, g1, g2);
      return { root, g0, g1, g2, hotBlk, rod, convBeads, irBulb };
    },
    update3D(vp, ctx, st) {
      if (!ctx?.g0) return;
      const mode = clamp(Math.round(Number(st.modeIdx) || 0), 0, 2);
      const t = Number(st.t || 0);
      const hotFrac = clamp(((Number(st.tHot || 600)) - 340) / 760, 0, 1);
      ctx.g0.visible = mode === 0;
      ctx.g1.visible = mode === 1;
      ctx.g2.visible = mode === 2;
      if (mode === 0) {
        ctx.rod.scale.y = clamp(0.6 + (st.length || 0.5) * 0.75, 0.6, 1.2);
        ctx.rod.material.color.setHex((st.kMat || 401) > 300 ? 0xc86e44 : (st.kMat || 401) > 100 ? 0xd8dfe8 : 0x64748b);
        if (ctx.hotBlk?.material) ctx.hotBlk.material.emissiveIntensity = 0.25 + hotFrac * 1.55;
      } else if (mode === 1) {
        const cSpd = 0.8 + hotFrac * 2.4;
        ctx.convBeads.forEach((b, i) => {
          const side = i < 6 ? -1 : 1;
          const ang = (t * cSpd + i * 0.9) % (Math.PI * 2);
          b.position.set(side * (0.48 - 0.34 * Math.cos(ang)), 0.92 + 0.55 * Math.sin(ang), 0);
        });
      } else {
        ctx.irBulb.material.emissiveIntensity = 0.4 + hotFrac * 1.4;
      }
    },
    render3D(vp, ctx, st) { return this.update3D(vp, ctx, st); }
  };
}
