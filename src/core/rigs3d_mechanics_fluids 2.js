/**
 * Museum-Grade 3D Apparatus Rigs — Science Nature, Mechanics/Vectors, Fluids/Pressure, Thermal & Springs/Energy
 * Uses LabViewport3D helpers (vp.pbr, vp.makeStudioBench, vp.makeArrow3D, vp.track).
 */

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

function getSliderControls(sim) {
  return (sim?.controls || []).filter((c) => c && c.type !== 'select' && typeof c.min === 'number' && typeof c.max === 'number');
}

/**
 * Returns normalized 0..1 fraction for slider `idx` (or matching keywords) in `sim`, plus raw numeric value.
 */
function readParam(sim, state, idx = 0, keywords = null, fallbackFrac = 0.5, excludeIds = null) {
  const sliders = getSliderControls(sim);
  let ctrl = null;
  if (keywords && keywords.length) {
    ctrl = sliders.find((c) => {
      if (excludeIds && excludeIds.has(c.id)) return false;
      const hay = `${c.id} ${c.label}`.toLocaleLowerCase('tr-TR');
      return keywords.some((kw) => hay.includes(kw));
    });
  }
  if (!ctrl) {
    ctrl = sliders.find((c, i) => i >= idx && (!excludeIds || !excludeIds.has(c.id)))
      || sliders.find((c) => !excludeIds || !excludeIds.has(c.id))
      || null;
  }
  if (!ctrl) return { id: null, frac: fallbackFrac, val: fallbackFrac };
  const raw = Number(state?.[ctrl.id]);
  const val = Number.isFinite(raw) ? raw : Number(ctrl.default ?? ctrl.min);
  const span = Math.max(1e-6, ctrl.max - ctrl.min);
  return { id: ctrl.id, frac: clamp((val - ctrl.min) / span, 0, 1), val };
}

function pbrMat(vp, kind, colorOverride) {
  if (typeof vp.pbr === 'function') return vp.pbr(kind, colorOverride);
  const THREE = vp.THREE;
  return vp.track(new THREE.MeshStandardMaterial({ color: colorOverride || 0x94a3b8, roughness: 0.4, metalness: 0.4 }));
}

function addBench(vp, w = 6.2, d = 2.6, y = 0) {
  if (typeof vp.makeStudioBench === 'function') return vp.makeStudioBench(w, d, y);
  const THREE = vp.THREE;
  const grp = new THREE.Group();
  const slab = new THREE.Mesh(
    vp.track(new THREE.BoxGeometry(w, 0.1, d)),
    vp.track(new THREE.MeshStandardMaterial({ color: 0x4b3324, roughness: 0.6 }))
  );
  slab.position.y = y - 0.05;
  grp.add(slab);
  vp.simRoot.add(grp);
  return grp;
}

/** 1. Grade 9 Unit 1: FİZ.9.1.1 / FİZ.9.1.2 / FİZ.9.1.3 */
function buildScienceNatureRig(sim) {
  const code = sim?.code || '';
  return {
    setup3D(vp) {
      const THREE = vp.THREE;
      if (!THREE) return {};
      vp.setCamera([4.4, 3.3, 5.8], [0, 0.85, 0]);
      addBench(vp, 6.4, 2.7, 0);

      const root = new THREE.Group();
      vp.simRoot.add(root);

      // Variant A (9.1.1): Solar panel -> copper bus -> spinning 3-blade turbine + glowing sun + photons
      if (code === 'FİZ.9.1.1') {
        const sun = new THREE.Mesh(
          vp.track(new THREE.SphereGeometry(0.45, 24, 24)),
          pbrMat(vp, 'glow', 0xfacc15)
        );
        sun.position.set(-2.3, 2.55, -0.35);
        root.add(sun);

        const panelPivot = new THREE.Group();
        panelPivot.position.set(-1.35, 0.48, 0);
        panelPivot.rotation.z = -0.45;
        const frame = new THREE.Mesh(vp.track(new THREE.BoxGeometry(1.15, 0.08, 0.82)), pbrMat(vp, 'darkSteel'));
        const cells = new THREE.Mesh(vp.track(new THREE.BoxGeometry(1.06, 0.03, 0.72)), pbrMat(vp, 'glow', 0x1d4ed8));
        cells.position.y = 0.045;
        panelPivot.add(frame, cells);
        root.add(panelPivot);

        const stand = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.06, 0.12, 0.48, 16)), pbrMat(vp, 'brass'));
        stand.position.set(-1.35, 0.24, 0);
        root.add(stand);

        const conduit = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.03, 0.03, 2.8, 12)), pbrMat(vp, 'copper'));
        conduit.rotation.z = Math.PI / 2;
        conduit.position.set(0.05, 0.06, 0);
        root.add(conduit);

        const mast = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.055, 0.09, 1.55, 16)), pbrMat(vp, 'steel'));
        mast.position.set(1.5, 0.78, 0);
        root.add(mast);

        const rotor = new THREE.Group();
        rotor.position.set(1.5, 1.52, 0.1);
        const hub = new THREE.Mesh(vp.track(new THREE.SphereGeometry(0.11, 16, 16)), pbrMat(vp, 'brass'));
        rotor.add(hub);
        for (let i = 0; i < 3; i++) {
          const holder = new THREE.Group();
          holder.rotation.z = (i * Math.PI * 2) / 3;
          const blade = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.13, 0.72, 0.025)), pbrMat(vp, 'glow', 0x10b981));
          blade.position.y = 0.40;
          holder.add(blade);
          rotor.add(holder);
        }
        root.add(rotor);

        const photons = [];
        const pGeo = vp.track(new THREE.SphereGeometry(0.055, 12, 12));
        const pMat = pbrMat(vp, 'glow', 0xfef08a);
        for (let i = 0; i < 6; i++) {
          const ph = new THREE.Mesh(pGeo, pMat);
          root.add(ph);
          photons.push(ph);
        }
        return { root, mode: 'energy', rotor, photons, sun, time: 0 };
      }

      // Variant B (9.1.2): Magnetic Levitation Train + Pulsing Electromagnetic Coils
      if (code === 'FİZ.9.1.2') {
        const trackBase = new THREE.Mesh(vp.track(new THREE.BoxGeometry(5.2, 0.14, 0.9)), pbrMat(vp, 'darkSteel'));
        trackBase.position.set(0, 0.07, 0);
        root.add(trackBase);

        const coils = [];
        const coilGeo = vp.track(new THREE.BoxGeometry(0.28, 0.06, 0.56));
        for (let i = 0; i < 9; i++) {
          const m = pbrMat(vp, 'glow', i % 2 === 0 ? 0x38bdf8 : 0x3b82f6);
          const coil = new THREE.Mesh(coilGeo, m);
          coil.position.set(-2.1 + i * 0.525, 0.16, 0);
          root.add(coil);
          coils.push(coil);
        }

        const train = new THREE.Group();
        const body = new THREE.Mesh(vp.track(new THREE.BoxGeometry(1.45, 0.34, 0.46)), pbrMat(vp, 'steel', 0xe2e8f0));
        const nose = new THREE.Mesh(vp.track(new THREE.ConeGeometry(0.24, 0.42, 16)), pbrMat(vp, 'glow', 0x0ea5e9));
        nose.rotation.z = -Math.PI / 2;
        nose.position.set(0.92, -0.02, 0);
        const stripe = new THREE.Mesh(vp.track(new THREE.BoxGeometry(1.42, 0.06, 0.48)), pbrMat(vp, 'glow', 0x38bdf8));
        stripe.position.y = -0.04;
        train.add(body, nose, stripe);
        train.position.set(0, 0.45, 0);
        root.add(train);
        return { root, mode: 'maglev', train, coils, time: 0 };
      }

      // Variant C (9.1.3): Galileo Inclined Plane + 4 Brass Bells at 1-4-9-16 spacing
      const rampGroup = new THREE.Group();
      rampGroup.position.set(-2.2, 0.18, 0);
      const plank = new THREE.Mesh(vp.track(new THREE.BoxGeometry(4.6, 0.1, 0.55)), pbrMat(vp, 'walnut'));
      plank.position.set(2.3, 0, 0);
      rampGroup.add(plank);

      const bells = [];
      [0.0625, 0.25, 0.5625, 1.0].forEach((f) => {
        const bell = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.05, 0.11, 0.14, 16)), pbrMat(vp, 'brass'));
        bell.position.set(f * 4.2, 0.22, -0.22);
        rampGroup.add(bell);
        bells.push(bell);
      });

      const ball = new THREE.Mesh(vp.track(new THREE.SphereGeometry(0.14, 24, 24)), pbrMat(vp, 'brass'));
      ball.position.set(0.15, 0.19, 0);
      rampGroup.add(ball);
      root.add(rampGroup);

      return { root, mode: 'galileo', rampGroup, ball, bells, time: 0 };
    },
    update3D(vp, ctx, state) {
      if (!ctx || !ctx.root) return;
      const t = Number(state?.t ?? 0);
      const p1 = readParam(sim, state, 0, ['güç', 'hız', 'açı', 'şiddet', 'param'], 0.6).frac;
      if (ctx.mode === 'energy') {
        const speed = 1.2 + p1 * 5.2;
        ctx.rotor.rotation.z = -t * speed;
        ctx.photons.forEach((ph, i) => {
          const u = ((t * (0.65 + p1 * 0.6) + i / ctx.photons.length) % 1);
          ph.position.set(-2.25 + u * 0.9, 2.5 - u * 1.95, -0.35 + u * 0.35);
        });
      } else if (ctx.mode === 'maglev') {
        const xPos = Math.sin(t * (1.1 + p1 * 1.8)) * 1.65;
        ctx.train.position.x = xPos;
        ctx.train.position.y = 0.36 + p1 * 0.16 + Math.sin(t * 4) * 0.02;
      } else if (ctx.mode === 'galileo') {
        const tilt = 0.16 + p1 * 0.32;
        ctx.rampGroup.position.y = 0.12 + 4.4 * Math.sin(tilt);
        ctx.rampGroup.rotation.z = -tilt;
        const u = (t * (0.45 + p1 * 0.35)) % 1;
        const s = u * u * 4.2;
        ctx.ball.position.x = 0.15 + s;
        ctx.ball.rotation.z = -s / 0.14;
      }
    },
    render3D(vp, ctx, state, dt) {
      return this.update3D(vp, ctx, state, dt);
    }
  };
}

/** 2. Mechanics, Vectors, Kinematics, Friction, Collisions, Torque */
function buildVectorsForcesRig(sim) {
  const hay = `${sim?.code || ''} ${sim?.title || ''}`.toLocaleLowerCase('tr-TR');
  const isCircularOrTorque = hay.includes('tork') || hay.includes('viraj') || hay.includes('yuvarlan') || hay.includes('denge') || hay.includes('merkez');
  const isDrop = hay.includes('düş') || hay.includes('vakum') || hay.includes('limit') || hay.includes('atış');

  return {
    setup3D(vp) {
      const THREE = vp.THREE;
      if (!THREE) return {};
      vp.setCamera([4.6, 3.6, 6.0], [0, 0.7, 0]);
      addBench(vp, 6.4, 2.8, 0);

      const root = new THREE.Group();
      vp.simRoot.add(root);

      const vArrow1 = vp.makeArrow3D(0x38bdf8, 0.036);
      const vArrow2 = vp.makeArrow3D(0xef4444, 0.036);
      const vArrowRes = vp.makeArrow3D(0x10b981, 0.044);

      if (isDrop) {
        // Free fall / Vacuum / Wind tunnel precision drop tower
        const tower = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.45, 0.48, 2.9, 28)), pbrMat(vp, 'glass'));
        tower.position.set(0, 1.48, 0);
        const capTop = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.50, 0.50, 0.1, 28)), pbrMat(vp, 'brass'));
        capTop.position.set(0, 2.95, 0);
        const capBot = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.52, 0.56, 0.12, 28)), pbrMat(vp, 'darkSteel'));
        capBot.position.set(0, 0.06, 0);
        const sphere = new THREE.Mesh(vp.track(new THREE.SphereGeometry(0.18, 24, 24)), pbrMat(vp, 'brass'));
        sphere.position.set(0, 2.5, 0);
        const feather = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.28, 0.04, 0.12)), pbrMat(vp, 'glow', 0xf8fafc));
        feather.position.set(0.2, 2.5, 0);
        root.add(tower, capTop, capBot, sphere, feather);
        return { root, kind: 'drop', sphere, feather, vArrow1, vArrow2, vArrowRes, time: 0 };
      }

      if (isCircularOrTorque) {
        // Precision elevated fulcrum balance / torque stand (zero bench clipping)
        const table = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(1.75, 1.82, 0.12, 48)), pbrMat(vp, 'darkSteel'));
        table.position.y = 0.14;
        const rim = new THREE.Mesh(vp.track(new THREE.TorusGeometry(1.78, 0.04, 12, 48)), pbrMat(vp, 'brass'));
        rim.rotation.x = Math.PI / 2;
        rim.position.y = 0.2;
        const pillar = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.08, 0.12, 0.85, 20)), pbrMat(vp, 'darkSteel'));
        pillar.position.y = 0.62;
        const arm = new THREE.Mesh(vp.track(new THREE.BoxGeometry(3.1, 0.08, 0.24)), pbrMat(vp, 'steel'));
        arm.position.y = 1.05;
        const massA = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.22, 0.22, 0.26, 20)), pbrMat(vp, 'brass'));
        massA.position.set(-1.05, 1.22, 0);
        const massB = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.22, 0.22, 0.26, 20)), pbrMat(vp, 'copper'));
        massB.position.set(1.05, 1.22, 0);
        root.add(table, rim, pillar, arm, massA, massB);
        return { root, kind: 'rotary', arm, massA, massB, vArrow1, vArrow2, vArrowRes };
      }

      // Default precision air-track / force bench + sliding brass block(s)
      const trackGroup = new THREE.Group();
      const rail = new THREE.Mesh(vp.track(new THREE.BoxGeometry(5.0, 0.12, 0.72)), pbrMat(vp, 'steel'));
      rail.position.y = 0.14;
      const glider = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.56, 0.34, 0.48)), pbrMat(vp, 'brass'));
      glider.position.set(-1.1, 0.38, 0);
      const glider2 = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.46, 0.30, 0.44)), pbrMat(vp, 'copper'));
      glider2.position.set(1.0, 0.36, 0);
      trackGroup.add(rail, glider, glider2);
      root.add(trackGroup);
      return { root, kind: 'track', trackGroup, glider, glider2, vArrow1, vArrow2, vArrowRes };
    },
    update3D(vp, ctx, state) {
      if (!ctx || !ctx.root) return;
      const t = Number(state?.t ?? 0);
      const used = new Set();
      const r0 = readParam(sim, state, 0, ['kuvvet', 'hız', 'kütle', 'ivme', 'f1'], 0.55, used);
      if (r0.id) used.add(r0.id);
      const r1 = readParam(sim, state, 1, ['sürtünme', 'kütle', 'mesafe', 'f2', 'hız'], 0.45, used);
      const p0 = r0.frac;
      const p1 = r1.frac;
      const pAng = readParam(sim, state, 0, ['açı', 'eğim', 'theta'], 0.3).frac;

      if (ctx.kind === 'drop') {
        const gScale = 0.75 + p0 * 1.1;
        const period = 1.65;
        const u = ((t * gScale) % period) / period;
        const ySphere = clamp(2.6 - u * u * 2.25, 0.32, 2.65);
        const isVacuum = state?.vacuum === 'vacuum' || state?.air === 'vacuum';
        const hasAir = !isVacuum && (state?.vacuum === 'air' || getSliderControls(sim).length > 1 ? p1 > 0.3 : false);
        const dragSlow = hasAir ? Math.pow(u, 1.15) : u * u;
        const yFeather = clamp(2.6 - dragSlow * 2.25, 0.32, 2.65);
        ctx.sphere.position.y = ySphere;
        ctx.feather.position.y = yFeather;
        const len1 = clamp(0.2 + u * 0.8, 0.1, Math.max(0.1, ySphere - 0.12));
        const len2 = clamp(0.15 + dragSlow * 0.55, 0.1, Math.max(0.1, yFeather - 0.12));
        ctx.vArrow1.set([0, ySphere, 0], [0, -len1, 0]);
        ctx.vArrow2.set([0.2, yFeather, 0], [0, -len2, 0]);
        ctx.vArrowRes.set([0, 0, 0], [0, 0, 0]);
        return;
      }

      if (ctx.kind === 'rotary') {
        const ang = (p0 - 0.5) * 0.5 + Math.sin(t * 1.4) * 0.1;
        ctx.arm.rotation.z = ang;
        const rA = 0.55 + p0 * 0.85;
        const rB = 0.55 + p1 * 0.85;
        ctx.massA.position.set(-rA * Math.cos(ang), 1.22 - rA * Math.sin(ang), 0);
        ctx.massA.rotation.z = ang;
        ctx.massB.position.set(rB * Math.cos(ang), 1.22 + rB * Math.sin(ang), 0);
        ctx.massB.rotation.z = ang;
        ctx.vArrow1.set([ctx.massA.position.x, ctx.massA.position.y + 0.18, 0], [0, -(0.35 + p0 * 0.55), 0]);
        ctx.vArrow2.set([ctx.massB.position.x, ctx.massB.position.y + 0.18, 0], [0, -(0.35 + p1 * 0.55), 0]);
        ctx.vArrowRes.set([0, 1.15, 0], [0, 0.65, 0]);
        return;
      }

      const tilt = hay.includes('eğik') || hay.includes('rampa') ? (0.12 + pAng * 0.34) : 0;
      ctx.trackGroup.position.y = Math.sin(tilt) * 2.5;
      ctx.trackGroup.rotation.z = tilt;
      let xSlide = Math.sin(t * (0.9 + p0 * 1.6)) * 1.35;
      let xSlide2 = clamp(xSlide + 0.72, -1.8, 1.9);
      if (Number.isFinite(state?.x1)) xSlide = clamp(state.x1 * 0.45, -2.0, 2.0);
      if (Number.isFinite(state?.x2)) xSlide2 = clamp(state.x2 * 0.45, -2.0, 2.0);
      ctx.glider.position.x = xSlide;
      ctx.glider2.position.x = xSlide2;
      const aAngle = pAng * Math.PI;
      const l1 = 0.55 + p0 * 1.1;
      const l2 = 0.55 + p1 * 1.1;
      ctx.vArrow1.set([xSlide, ctx.trackGroup.position.y + 0.6, 0], [Math.cos(aAngle) * l1, Math.sin(aAngle) * l1 * 0.35, 0]);
      ctx.vArrow2.set([xSlide, ctx.trackGroup.position.y + 0.6, 0], [-l2 * 0.7, 0, Math.sin(aAngle) * 0.5]);
      ctx.vArrowRes.set(
        [xSlide, ctx.trackGroup.position.y + 0.6, 0],
        [Math.cos(aAngle) * l1 - l2 * 0.7, Math.sin(aAngle) * l1 * 0.35 + 0.1, Math.sin(aAngle) * 0.5]
      );
    },
    render3D(vp, ctx, state, dt) {
      return this.update3D(vp, ctx, state, dt);
    }
  };
}

/** 3. Grade 9 Unit 3: Fluids, Pressure, Pascal Hydraulic Lift, Barometer, Archimedes */
function buildFluidsPressureRig(sim) {
  return {
    setup3D(vp) {
      const THREE = vp.THREE;
      if (!THREE) return {};
      vp.setCamera([4.2, 3.1, 5.5], [0, 0.9, 0]);
      addBench(vp, 6.2, 2.6, 0);

      const root = new THREE.Group();
      vp.simRoot.add(root);

      // Left & Right graduated glass cylinders connected by a brass base manifold
      const manifold = new THREE.Mesh(vp.track(new THREE.BoxGeometry(3.2, 0.18, 0.62)), pbrMat(vp, 'brass'));
      manifold.position.set(0, 0.09, 0);
      root.add(manifold);

      const leftGlass = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.62, 0.62, 1.95, 28, 1, true)), pbrMat(vp, 'glass'));
      leftGlass.position.set(-1.1, 1.15, 0);
      const leftWater = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.58, 0.58, 1.0, 28)), pbrMat(vp, 'water'));
      leftWater.position.set(-1.1, 0.72, 0);

      const rightGlass = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.95, 0.95, 1.95, 32, 1, true)), pbrMat(vp, 'glass'));
      rightGlass.position.set(1.05, 1.15, 0);
      const rightWater = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.91, 0.91, 1.0, 32)), pbrMat(vp, 'water'));
      rightWater.position.set(1.05, 0.72, 0);

      // Piston & weight block on right / floating probe cube on left
      const piston = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.54, 0.54, 0.14, 24)), pbrMat(vp, 'brass'));
      piston.position.set(-1.1, 1.25, 0);
      const weight = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.58, 0.52, 0.58)), pbrMat(vp, 'copper'));
      weight.position.set(1.05, 1.42, 0);

      root.add(leftGlass, leftWater, rightGlass, rightWater, piston, weight);
      const forceArrow = vp.makeArrow3D(0x10b981, 0.04);
      return { root, leftWater, rightWater, piston, weight, forceArrow, time: 0 };
    },
    update3D(vp, ctx, state) {
      if (!ctx || !ctx.root) return;
      const t = Number(state?.t ?? 0);
      const p0 = readParam(sim, state, 0, ['derin', 'kuvvet', 'basınç', 'ağırlık', 'hacim', 'yoğun'], 0.55).frac;
      const p1 = readParam(sim, state, 1, ['yoğun', 'alan', 'sıvı', 'yüksek'], 0.45).frac;

      const hL = clamp(0.55 + (1 - p0) * 0.90, 0.4, 1.55);
      const hR = clamp(0.55 + p0 * 0.75 + p1 * 0.18, 0.4, 1.55);
      ctx.leftWater.scale.y = hL;
      ctx.leftWater.position.y = 0.18 + hL * 0.5;
      ctx.rightWater.scale.y = hR;
      ctx.rightWater.position.y = 0.18 + hR * 0.5;

      ctx.piston.position.y = 0.18 + hL + 0.07;
      ctx.weight.position.y = 0.18 + hR + 0.26 + Math.sin(t * 2.4) * 0.02;
      ctx.forceArrow.set([1.05, ctx.weight.position.y + 0.26, 0], [0, 0.45 + p0 * 0.65, 0]);
    },
    render3D(vp, ctx, state, dt) {
      return this.update3D(vp, ctx, state, dt);
    }
  };
}

/** 4. Grade 9 Unit 4: Thermal, Heat, Specific Heat, Phase Change, Conduction */
function buildThermalHeatRig(sim) {
  return {
    setup3D(vp) {
      const THREE = vp.THREE;
      if (!THREE) return {};
      vp.setCamera([4.2, 3.2, 5.4], [0, 0.85, 0]);
      addBench(vp, 6.2, 2.6, 0);

      const root = new THREE.Group();
      vp.simRoot.add(root);

      // Dual lab calorimeters + glowing thermal conduction bar across bridge
      const heaterL = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.65, 0.70, 0.22, 24)), pbrMat(vp, 'glow', 0xf97316));
      heaterL.position.set(-1.35, 0.11, 0);
      const beakerL = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.62, 0.62, 1.35, 24)), pbrMat(vp, 'glass'));
      beakerL.position.set(-1.35, 0.92, 0);

      const heaterR = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.65, 0.70, 0.22, 24)), pbrMat(vp, 'darkSteel'));
      heaterR.position.set(1.35, 0.11, 0);
      const beakerR = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.62, 0.62, 1.35, 24)), pbrMat(vp, 'water'));
      beakerR.position.set(1.35, 0.92, 0);

      // 5-segment glowing conduction rod bridging the two chambers
      const rodSegs = [];
      for (let i = 0; i < 5; i++) {
        const seg = new THREE.Mesh(
          vp.track(new THREE.CylinderGeometry(0.08, 0.08, 0.56, 16)),
          vp.track(new THREE.MeshStandardMaterial({ color: 0xf97316, emissive: 0xea580c, emissiveIntensity: 0.4, roughness: 0.3, metalness: 0.6 }))
        );
        seg.rotation.z = Math.PI / 2;
        seg.position.set(-1.12 + i * 0.56, 1.35, 0);
        root.add(seg);
        rodSegs.push(seg);
      }

      // Precision glass thermometer mercury column
      const thermBack = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.22, 1.65, 0.06)), pbrMat(vp, 'steel'));
      thermBack.position.set(0, 0.9, -0.65);
      const mercury = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.04, 0.04, 1.0, 12)), pbrMat(vp, 'glow', 0xef4444));
      mercury.position.set(0, 0.65, -0.61);

      root.add(heaterL, beakerL, heaterR, beakerR, thermBack, mercury);
      return { root, heaterL, rodSegs, mercury, time: 0 };
    },
    update3D(vp, ctx, state) {
      if (!ctx || !ctx.root) return;
      const t = Number(state?.t ?? 0);
      const pHeat = readParam(sim, state, 0, ['verilen ısı', 'ısı', 'güç', 'sıcak', 'enerji'], 0.65).frac;
      const pulse = 0.6 + 0.4 * Math.sin(t * 3.5);
      if (ctx.heaterL.material) {
        ctx.heaterL.material.emissiveIntensity = 0.25 + pHeat * 1.15 * pulse;
      }
      ctx.rodSegs.forEach((seg, idx) => {
        const tempFrac = clamp(pHeat * (1 - idx * 0.16), 0.05, 1);
        seg.material.color.setHSL(0.08 * (1 - tempFrac) + (1 - tempFrac) * 0.55, 0.85, 0.52);
        seg.material.emissive.setHSL(0.08 * (1 - tempFrac) + (1 - tempFrac) * 0.55, 0.85, 0.35);
        seg.material.emissiveIntensity = 0.2 + tempFrac * 0.7;
      });
      const colH = 0.25 + pHeat * 1.15;
      ctx.mercury.scale.y = colH;
      ctx.mercury.position.y = 0.15 + colH * 0.5;
    },
    render3D(vp, ctx, state, dt) {
      return this.update3D(vp, ctx, state, dt);
    }
  };
}

/** 5. Grade 10 & 12 Unit 2: Work, Power, Springs, Hooke, Mechanical Energy */
function buildEnergySpringsRig(sim) {
  return {
    setup3D(vp) {
      const THREE = vp.THREE;
      if (!THREE) return {};
      vp.setCamera([4.4, 3.2, 5.6], [0, 1.05, 0]);
      addBench(vp, 6.2, 2.6, 0);

      const root = new THREE.Group();
      vp.simRoot.add(root);

      // Gantry frame
      const postL = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.055, 0.065, 2.75, 16)), pbrMat(vp, 'darkSteel'));
      postL.position.set(-0.95, 1.38, 0);
      const postR = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.055, 0.065, 2.75, 16)), pbrMat(vp, 'darkSteel'));
      postR.position.set(0.95, 1.38, 0);
      const crossBar = new THREE.Mesh(vp.track(new THREE.BoxGeometry(2.15, 0.12, 0.24)), pbrMat(vp, 'brass'));
      crossBar.position.set(0, 2.76, 0);
      root.add(postL, postR, crossBar);

      // True 3D Helical Coil Spring
      const pts = [];
      const turns = 9;
      for (let i = 0; i <= 90; i++) {
        const u = i / 90;
        const ang = u * turns * Math.PI * 2;
        pts.push(new THREE.Vector3(Math.cos(ang) * 0.26, -u * 1.0, Math.sin(ang) * 0.26));
      }
      const helix = new THREE.Mesh(
        vp.track(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 90, 0.032, 10, false)),
        pbrMat(vp, 'steel')
      );
      helix.position.set(0, 2.70, 0);
      root.add(helix);

      const massBlock = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.32, 0.34, 0.42, 24)), pbrMat(vp, 'brass'));
      massBlock.position.set(0, 1.15, 0);
      root.add(massBlock);

      // Live Kinetic & Potential Energy vertical bar pillars on the side
      const keBar = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.28, 1.0, 0.28)), pbrMat(vp, 'glow', 0x10b981));
      keBar.position.set(1.85, 0.5, 0);
      const peBar = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.28, 1.0, 0.28)), pbrMat(vp, 'glow', 0xf59e0b));
      peBar.position.set(2.3, 0.5, 0);
      root.add(keBar, peBar);

      return { root, helix, massBlock, keBar, peBar, time: 0 };
    },
    update3D(vp, ctx, state) {
      if (!ctx || !ctx.root) return;
      const t = Number(state?.t ?? 0);
      const p0 = readParam(sim, state, 0, ['kuvvet', 'yay', 'kütle', 'uzama', 'yük'], 0.5).frac;
      const amp = 0.22 + p0 * 0.35;
      const osc = Math.sin(t * (2.4 + p0 * 1.4));
      const len = clamp(1.15 + p0 * 0.45 + osc * amp, 0.55, 2.05);
      ctx.helix.scale.y = len;
      ctx.massBlock.position.y = 2.70 - len - 0.21;

      const ke = Math.max(0.08, (1 - osc * osc) * (0.6 + p0 * 0.8));
      const pe = Math.max(0.08, (osc * osc) * (0.6 + p0 * 0.8));
      ctx.keBar.scale.y = ke;
      ctx.keBar.position.y = ke * 0.5;
      ctx.peBar.scale.y = pe;
      ctx.peBar.position.y = pe * 0.5;
    },
    render3D(vp, ctx, state, dt) {
      return this.update3D(vp, ctx, state, dt);
    }
  };
}

export function createMechanicsFluidsRig3D(sim, family) {
  if (family === 'science_nature') return buildScienceNatureRig(sim);
  if (family === 'fluids_pressure') return buildFluidsPressureRig(sim);
  if (family === 'thermal_heat') return buildThermalHeatRig(sim);
  if (family === 'energy_springs') return buildEnergySpringsRig(sim);
  return buildVectorsForcesRig(sim);
}
