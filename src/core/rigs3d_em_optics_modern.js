/**
 * Museum-Grade 3D Apparatus Rigs — Circuits/EM, Waves/Interference, Optics Bench & Modern/Quantum
 * Uses LabViewport3D helpers (vp.pbr, vp.makeStudioBench, vp.makeArrow3D, vp.track).
 */

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

function getSliderControls(sim) {
  return (sim?.controls || []).filter((c) => c && c.type !== 'select' && typeof c.min === 'number' && typeof c.max === 'number');
}

function readParam(sim, state, idx = 0, keywords = null, fallbackFrac = 0.5, excludeIds = []) {
  const sliders = getSliderControls(sim);
  let ctrl = null;
  if (keywords && keywords.length) {
    ctrl = sliders.find((c) => {
      if (excludeIds.includes(c.id)) return false;
      const hay = `${c.id} ${c.label}`.toLocaleLowerCase('tr-TR');
      return keywords.some((kw) => hay.includes(kw));
    });
  }
  if (!ctrl) ctrl = sliders.find((c, i) => i >= idx && !excludeIds.includes(c.id)) || sliders.find((c) => !excludeIds.includes(c.id)) || sliders[idx] || null;
  if (!ctrl) return { id: null, frac: fallbackFrac, val: fallbackFrac };
  const raw = Number(state?.[ctrl.id]);
  const val = Number.isFinite(raw) ? raw : Number(ctrl.default ?? ctrl.min);
  const span = Math.max(1e-6, ctrl.max - ctrl.min);
  return { id: ctrl.id, frac: clamp((val - ctrl.min) / span, 0, 1), val };
}

const _tmpDir = { v: null, up: null };
function orientCylinderSegment(THREE, mesh, x1, y1, z1, x2, y2, z2, baseLen = 1) {
  if (!_tmpDir.v) {
    _tmpDir.v = new THREE.Vector3();
    _tmpDir.up = new THREE.Vector3(0, 1, 0);
  }
  const dx = x2 - x1;
  const dy = y2 - y1;
  const dz = z2 - z1;
  const len = Math.max(0.05, Math.hypot(dx, dy, dz));
  mesh.position.set((x1 + x2) * 0.5, (y1 + y2) * 0.5, (z1 + z2) * 0.5);
  mesh.scale.set(1, len / baseLen, 1);
  _tmpDir.v.set(dx / len, dy / len, dz / len);
  mesh.quaternion.setFromUnitVectors(_tmpDir.up, _tmpDir.v);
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

/** 1. Circuits, Ohm's Law, Electrostatics, Faraday Cage, Magnetism & Induction */
function buildCircuitsEmRig(sim) {
  const hay = `${sim?.code || ''} ${sim?.title || ''}`.toLowerCase();
  const isMagnetOrFaraday = hay.includes('mıknatıs') || hay.includes('indük') || hay.includes('kafes') || hay.includes('alan') || hay.includes('coulomb');

  return {
    setup3D(vp) {
      const THREE = vp.THREE;
      if (!THREE) return {};
      vp.setCamera([4.4, 3.5, 5.8], [0, 0.75, 0]);
      addBench(vp, 6.2, 2.8, 0);

      const root = new THREE.Group();
      vp.simRoot.add(root);

      if (isMagnetOrFaraday) {
        // Magnetic / Electrostatic dipole field + copper solenoid coil + 3D field arrows
        const poleN = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.95, 0.45, 0.52)), pbrMat(vp, 'glow', 0xef4444));
        poleN.position.set(-1.35, 0.42, 0);
        const poleS = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.95, 0.45, 0.52)), pbrMat(vp, 'glow', 0x3b82f6));
        poleS.position.set(1.35, 0.42, 0);
        root.add(poleN, poleS);

        // Central copper Faraday induction coil
        const coilGroup = new THREE.Group();
        coilGroup.position.set(0, 0.65, 0);
        for (let i = 0; i < 6; i++) {
          const loop = new THREE.Mesh(vp.track(new THREE.TorusGeometry(0.38, 0.032, 12, 28)), pbrMat(vp, 'copper'));
          loop.rotation.y = Math.PI / 2;
          loop.position.x = (i - 2.5) * 0.14;
          coilGroup.add(loop);
        }
        root.add(coilGroup);

        const fieldRings = [];
        for (let i = 0; i < 3; i++) {
          const ring = new THREE.Mesh(
            vp.track(new THREE.TorusGeometry(0.58 + i * 0.25, 0.014, 8, 48)),
            vp.track(new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.55 }))
          );
          ring.position.set(0, 0.65, 0);
          root.add(ring);
          fieldRings.push(ring);
        }

        const fArrow = vp.makeArrow3D(0x10b981, 0.04);
        return { root, kind: 'em', poleN, poleS, coilGroup, fieldRings, fArrow, time: 0 };
      }

      // Laboratory Circuit Board: Power Supply + Copper Bus Loop + Glowing Filament Bulb + Resistor + Electron Flow
      const psu = new THREE.Mesh(vp.track(new THREE.BoxGeometry(1.1, 0.72, 0.78)), pbrMat(vp, 'darkSteel'));
      psu.position.set(-1.75, 0.36, 0);
      const psuDial = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.14, 0.14, 0.06, 16)), pbrMat(vp, 'brass'));
      psuDial.rotation.x = Math.PI / 2;
      psuDial.position.set(-1.75, 0.42, 0.41);
      root.add(psu, psuDial);

      // Rectangular copper conductor rails
      const railGeoLong = vp.track(new THREE.CylinderGeometry(0.032, 0.032, 3.8, 12));
      const railTop = new THREE.Mesh(railGeoLong, pbrMat(vp, 'copper'));
      railTop.rotation.z = Math.PI / 2;
      railTop.position.set(0.15, 0.12, -0.75);
      const railBot = new THREE.Mesh(railGeoLong, pbrMat(vp, 'copper'));
      railBot.rotation.z = Math.PI / 2;
      railBot.position.set(0.15, 0.12, 0.75);

      const railGeoSide = vp.track(new THREE.CylinderGeometry(0.032, 0.032, 1.5, 12));
      const railRight = new THREE.Mesh(railGeoSide, pbrMat(vp, 'copper'));
      railRight.rotation.x = Math.PI / 2;
      railRight.position.set(2.05, 0.12, 0);
      root.add(railTop, railBot, railRight);

      // Ceramic resistor on front rail
      const resistor = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.14, 0.14, 0.72, 16)), pbrMat(vp, 'walnut', 0xd6bfa0));
      resistor.rotation.z = Math.PI / 2;
      resistor.position.set(0.25, 0.22, 0.75);
      root.add(resistor);

      // Filament lamp assembly on back rail
      const bulbBase = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.22, 0.26, 0.22, 20)), pbrMat(vp, 'brass'));
      bulbBase.position.set(0.25, 0.16, -0.75);
      const filament = new THREE.Mesh(
        vp.track(new THREE.SphereGeometry(0.16, 16, 16)),
        vp.track(new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xf59e0b, emissiveIntensity: 0.9 }))
      );
      filament.position.set(0.25, 0.56, -0.75);
      const bulbGlass = new THREE.Mesh(vp.track(new THREE.SphereGeometry(0.32, 24, 24)), pbrMat(vp, 'glass'));
      bulbGlass.position.set(0.25, 0.58, -0.75);
      root.add(bulbBase, filament, bulbGlass);

      // 14 luminous charge carriers circling the copper circuit loop
      const electrons = [];
      const eGeo = vp.track(new THREE.SphereGeometry(0.055, 10, 10));
      const eMat = pbrMat(vp, 'glow', 0x38bdf8);
      for (let i = 0; i < 14; i++) {
        const el = new THREE.Mesh(eGeo, eMat);
        root.add(el);
        electrons.push(el);
      }

      return { root, kind: 'circuit', filament, electrons, time: 0 };
    },
    update3D(vp, ctx, state) {
      if (!ctx || !ctx.root) return;
      const t = Number(state?.t ?? 0);
      const p0Res = readParam(sim, state, 0, ['gerilim', 'volt', 'q1', 'q2', 'yük', 'akım', 'güç'], 0.6);
      const p1Res = readParam(sim, state, 1, ['direnç', 'mesafe', 'alan', 'sarı', 'r_body', 'n2'], 0.4, p0Res.id ? [p0Res.id] : []);
      const p0 = p0Res.frac;
      const p1 = p1Res.frac;

      if (ctx.kind === 'em') {
        const sep = 0.85 + p1 * 1.15;
        ctx.poleN.position.x = -sep;
        ctx.poleS.position.x = sep;
        ctx.coilGroup.position.x = Math.sin(t * (1.2 + p0 * 2.0)) * 0.45;
        ctx.fieldRings.forEach((r, idx) => {
          r.rotation.y = t * (0.6 + idx * 0.35);
          r.rotation.x = Math.sin(t + idx) * 0.35;
        });
        ctx.fArrow.set([0, 1.1, 0], [0, 0.45 + p0 * 0.85, 0]);
        return;
      }

      const isBodyR0 = sim?.code === 'FİZ.10.3.7' || (p0Res.id && /rbody|r_body/i.test(p0Res.id));
      const currentFrac = isBodyR0
        ? clamp((0.35 + p1 * 0.8) / Math.max(0.25, p0 + 0.35), 0.15, 1.5)
        : clamp(p0 / Math.max(0.25, 0.35 + p1), 0.15, 1.5);
      if (ctx.filament?.material) {
        ctx.filament.material.emissiveIntensity = 0.25 + currentFrac * 1.25;
      }

      // Parametric rectangular circuit loop [-1.6..2.05] x [-0.75..0.75]
      const speed = 0.35 + currentFrac * 0.95;
      ctx.electrons.forEach((el, idx) => {
        const u = ((t * speed * 0.22 + idx / ctx.electrons.length) % 1);
        const perim = u * 4;
        let x = 0, z = 0;
        if (perim < 1) {
          x = -1.6 + perim * 3.65;
          z = -0.75;
        } else if (perim < 2) {
          x = 2.05;
          z = -0.75 + (perim - 1) * 1.5;
        } else if (perim < 3) {
          x = 2.05 - (perim - 2) * 3.65;
          z = 0.75;
        } else {
          x = -1.6;
          z = 0.75 - (perim - 3) * 1.5;
        }
        el.position.set(x, 0.15, z);
      });
    },
    render3D(vp, ctx, state, dt) {
      return this.update3D(vp, ctx, state, dt);
    }
  };
}

/** 2. Waves, Ripple Tank, Interference, Double Slit, Earthquakes & Resonance */
function buildWavesInterferenceRig(sim) {
  return {
    setup3D(vp) {
      const THREE = vp.THREE;
      if (!THREE) return {};
      vp.setCamera([4.2, 3.8, 5.2], [0, 0.4, 0]);
      addBench(vp, 6.2, 3.0, 0);

      const root = new THREE.Group();
      vp.simRoot.add(root);

      // Acrylic ripple tank rim
      const wallMat = pbrMat(vp, 'glass');
      const tankW = 5.2, tankD = 2.4;
      const wallF = new THREE.Mesh(vp.track(new THREE.BoxGeometry(tankW, 0.55, 0.06)), wallMat);
      wallF.position.set(0, 0.28, tankD * 0.5);
      const wallB = new THREE.Mesh(vp.track(new THREE.BoxGeometry(tankW, 0.55, 0.06)), wallMat);
      wallB.position.set(0, 0.28, -tankD * 0.5);
      const wallL = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.06, 0.55, tankD)), wallMat);
      wallL.position.set(-tankW * 0.5, 0.28, 0);
      const wallR = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.06, 0.55, tankD)), wallMat);
      wallR.position.set(tankW * 0.5, 0.28, 0);
      root.add(wallF, wallB, wallL, wallR);

      // Live vertex-animated 3D water surface mesh
      const segX = 40, segZ = 20;
      const waveGeo = vp.track(new THREE.PlaneGeometry(tankW - 0.1, tankD - 0.1, segX, segZ));
      waveGeo.rotateX(-Math.PI / 2);
      const waveMat = vp.track(new THREE.MeshStandardMaterial({
        color: 0x0ea5e9,
        emissive: 0x0369a1,
        emissiveIntensity: 0.25,
        roughness: 0.12,
        metalness: 0.25,
        transparent: true,
        opacity: 0.86,
        side: THREE.DoubleSide
      }));
      const waveMesh = new THREE.Mesh(waveGeo, waveMat);
      waveMesh.position.y = 0.34;
      root.add(waveMesh);

      // Dual phase-matched brass wave dippers
      const dipperA = new THREE.Mesh(vp.track(new THREE.SphereGeometry(0.11, 16, 16)), pbrMat(vp, 'brass'));
      const dipperB = new THREE.Mesh(vp.track(new THREE.SphereGeometry(0.11, 16, 16)), pbrMat(vp, 'brass'));
      root.add(dipperA, dipperB);

      return { root, waveGeo, dipperA, dipperB, time: 0 };
    },
    update3D(vp, ctx, state) {
      if (!ctx || !ctx.waveGeo) return;
      const t = Number(state?.t ?? 0);
      const pWaveRes = readParam(sim, state, 0, ['frekans', 'dalga boyu', 'lambda', 'hız', 'şiddet', 'dalga'], 0.55);
      const pSepRes = readParam(sim, state, 1, ['yarık', 'genlik', 'mesafe', 'derin'], 0.45, pWaveRes.id ? [pWaveRes.id] : []);
      const isLambda = /lambda|dalga boyu|periyot/i.test(`${pWaveRes.id || ''}`);
      const pFreq = isLambda ? (1 - pWaveRes.frac) : pWaveRes.frac;
      const pSep = pSepRes.frac;

      const freq = 2.6 + pFreq * 4.2;
      const k = 2.8 + pFreq * 3.5;
      const amp = 0.08 + pSep * 0.12;
      const sepZ = 0.32 + pSep * 0.55;

      const cacheKey = `${t.toFixed(4)}|${freq.toFixed(3)}|${k.toFixed(3)}|${sepZ.toFixed(3)}|${amp.toFixed(3)}`;
      if (ctx.lastWaveKey === cacheKey) return;
      ctx.lastWaveKey = cacheKey;

      const posAttr = ctx.waveGeo.attributes.position;
      for (let i = 0; i < posAttr.count; i++) {
        const x = posAttr.getX(i);
        const z = posAttr.getZ(i);
        const r1 = Math.hypot(x + 1.85, z - sepZ);
        const r2 = Math.hypot(x + 1.85, z + sepZ);
        const y = amp * (Math.sin(k * r1 - freq * t) / (1 + 0.32 * r1) +
                         Math.sin(k * r2 - freq * t) / (1 + 0.32 * r2));
        posAttr.setY(i, y);
      }
      posAttr.needsUpdate = true;
      ctx.waveGeo.computeVertexNormals();

      const dipY = 0.42 + Math.sin(-freq * t) * 0.08;
      ctx.dipperA.position.set(-1.85, dipY, sepZ);
      ctx.dipperB.position.set(-1.85, dipY, -sepZ);
    },
    render3D(vp, ctx, state, dt) {
      return this.update3D(vp, ctx, state, dt);
    }
  };
}

/** 3. Optics Bench (Mirrors, Lenses, Refraction, Illumination, Color Dispersion) */
function buildOpticsBenchRig(sim) {
  const hay = `${sim?.code || ''} ${sim?.title || ''}`.toLocaleLowerCase('tr-TR');
  const isPrismOrColor = hay.includes('renk') || hay.includes('prizma') || hay.includes('tayf');
  const isMirror = /\bayna/.test(hay) || hay.includes('yansıma');

  return {
    setup3D(vp) {
      const THREE = vp.THREE;
      if (!THREE) return {};
      vp.setCamera([3.8, 2.8, 5.2], [0, 0.85, 0]);
      addBench(vp, 6.4, 2.5, 0);

      const root = new THREE.Group();
      vp.simRoot.add(root);

      // Precision anodized optical rail
      const rail = new THREE.Mesh(vp.track(new THREE.BoxGeometry(5.2, 0.10, 0.36)), pbrMat(vp, 'darkSteel'));
      rail.position.y = 0.05;
      root.add(rail);

      // Brass laser emitter housing on left
      const emitterMount = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.05, 0.07, 0.75, 16)), pbrMat(vp, 'darkSteel'));
      emitterMount.position.set(-2.15, 0.42, 0);
      const laserBarrel = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.12, 0.14, 0.65, 20)), pbrMat(vp, 'brass'));
      laserBarrel.rotation.z = Math.PI / 2;
      laserBarrel.position.set(-2.05, 0.82, 0);
      root.add(emitterMount, laserBarrel);

      // Center Optical Element (Prism, Mirror, or Lens)
      let opticObj;
      if (isPrismOrColor) {
        opticObj = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.55, 0.55, 0.85, 3)), pbrMat(vp, 'glass'));
        opticObj.position.set(0, 0.82, 0);
      } else if (isMirror) {
        opticObj = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.08, 1.05, 0.95)), pbrMat(vp, 'steel', 0xe2e8f0));
        opticObj.position.set(0, 0.82, 0);
      } else {
        // Convex glass lens on brass ring mount
        opticObj = new THREE.Group();
        const lens = new THREE.Mesh(vp.track(new THREE.SphereGeometry(0.52, 24, 24)), pbrMat(vp, 'glass'));
        lens.scale.set(0.24, 1.0, 1.0);
        const rim = new THREE.Mesh(vp.track(new THREE.TorusGeometry(0.54, 0.03, 12, 32)), pbrMat(vp, 'brass'));
        rim.rotation.y = Math.PI / 2;
        opticObj.add(lens, rim);
        opticObj.position.set(0, 0.82, 0);
      }
      root.add(opticObj);

      // Frosted projection screen on right
      const screen = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.08, 1.25, 1.15)), pbrMat(vp, 'steel', 0xf1f5f9));
      screen.position.set(2.15, 0.78, 0);
      root.add(screen);

      // Incident beam & 3 dynamic outgoing beams
      const rayIn = new THREE.Mesh(
        vp.track(new THREE.CylinderGeometry(0.024, 0.024, 1.85, 10)),
        pbrMat(vp, 'glow', 0xffffff)
      );
      rayIn.rotation.z = Math.PI / 2;
      rayIn.position.set(-1.02, 0.82, 0);
      root.add(rayIn);

      const rayColors = isPrismOrColor ? [0xef4444, 0x22c55e, 0x3b82f6] : [0xf59e0b, 0x38bdf8, 0xf59e0b];
      const outRays = rayColors.map((col, idx) => {
        const r = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.02, 0.02, 2.15, 10)), pbrMat(vp, 'glow', col));
        r.rotation.z = Math.PI / 2;
        r.position.set(1.08, 0.82 + (idx - 1) * 0.14, 0);
        root.add(r);
        return r;
      });

      return { root, opticObj, screen, rayIn, outRays };
    },
    update3D(vp, ctx, state) {
      if (!ctx || !ctx.root) return;
      const THREE = vp.THREE;
      const p0Res = readParam(sim, state, 0, ['açı', 'odak', 'uzak', 'cisim', 'kırıl', 'şiddet'], 0.5);
      const p1Res = readParam(sim, state, 1, ['indis', 'mesafe', 'yük', 'açı'], 0.5, p0Res.id ? [p0Res.id] : []);
      const p0 = p0Res.frac;
      const p1 = p1Res.frac;

      if (ctx.screen) ctx.screen.visible = !isMirror;

      if (isMirror) {
        const rotY = sim?.code === 'FİZ.11.3.3' ? 0 : (p0 - 0.5) * 0.78;
        ctx.opticObj.position.set(0, 0.82, 0);
        ctx.opticObj.rotation.y = rotY;
        if (ctx.rayIn && THREE) {
          orientCylinderSegment(THREE, ctx.rayIn, -1.75, 0.82, 0, 0, 0.82, 0, 1.85);
        }
        const az = 2 * rotY;
        const rx = -Math.cos(az);
        const rz = Math.sin(az);
        const rayLen = 2.05;
        ctx.outRays.forEach((r, idx) => {
          const zStart = (idx - 1) * 0.08;
          const yStart = 0.82 + (idx - 1) * 0.04;
          if (THREE) {
            orientCylinderSegment(
              THREE,
              r,
              0,
              yStart,
              zStart,
              rx * rayLen,
              yStart,
              zStart + rz * rayLen,
              2.15
            );
          }
        });
      } else {
        const ox = (p0 - 0.5) * 1.1;
        ctx.opticObj.position.x = ox;
        if (ctx.rayIn && THREE) {
          orientCylinderSegment(THREE, ctx.rayIn, -1.75, 0.82, 0, ox, 0.82, 0, 1.85);
        }
        const isDiverging = state?.lensType === 'diverging';
        const spread = isPrismOrColor
          ? (0.14 + p1 * 0.34)
          : isDiverging
            ? (0.20 + p1 * 0.28)
            : -(0.12 + p1 * 0.24);
        ctx.outRays.forEach((r, idx) => {
          const z0 = (idx - 1) * 0.06;
          const y0 = 0.82 + (idx - 1) * 0.14;
          const y1 = isPrismOrColor
            ? 0.82 - idx * (0.12 + spread * 0.55)
            : 0.82 + (idx - 1) * (isDiverging ? (0.18 + spread) : Math.max(-0.22, 0.14 + spread * 1.6));
          if (THREE) {
            orientCylinderSegment(THREE, r, ox, y0, z0, 2.12, y1, z0, 2.15);
          }
        });
      }
    },
    render3D(vp, ctx, state, dt) {
      return this.update3D(vp, ctx, state, dt);
    }
  };
}

/** 4. Grade 12 Unit 4: Modern Physics, Photoelectric, LED, Standard Model, Nuclear & Hubble */
function buildModernQuantumRig(sim) {
  return {
    setup3D(vp) {
      const THREE = vp.THREE;
      if (!THREE) return {};
      vp.setCamera([4.0, 3.0, 5.2], [0, 1.05, 0]);
      addBench(vp, 5.8, 2.6, 0);

      const root = new THREE.Group();
      vp.simRoot.add(root);

      const plinth = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(1.45, 1.58, 0.16, 36)), pbrMat(vp, 'darkSteel'));
      plinth.position.y = 0.08;
      const dome = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(1.32, 1.32, 1.95, 32, 1, true)), pbrMat(vp, 'glass'));
      dome.position.y = 1.12;
      const topCap = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(1.35, 1.35, 0.12, 32)), pbrMat(vp, 'brass'));
      topCap.position.y = 2.12;

      const core = new THREE.Mesh(
        vp.track(new THREE.SphereGeometry(0.36, 24, 24)),
        vp.track(new THREE.MeshStandardMaterial({ color: 0xa855f7, emissive: 0x8b5cf6, emissiveIntensity: 0.9, roughness: 0.2 }))
      );
      core.position.y = 1.12;

      const particles = [];
      const pGeo = vp.track(new THREE.SphereGeometry(0.075, 12, 12));
      for (let i = 0; i < 10; i++) {
        const pt = new THREE.Mesh(pGeo, pbrMat(vp, 'glow', i % 2 === 0 ? 0x38bdf8 : 0xf59e0b));
        root.add(pt);
        particles.push(pt);
      }

      root.add(plinth, dome, topCap, core);
      return { root, core, particles, time: 0 };
    },
    update3D(vp, ctx, state) {
      if (!ctx || !ctx.core) return;
      const t = Number(state?.t ?? 0);
      const p0Res = readParam(sim, state, 0, ['frekans', 'enerji', 'gerilim', 'hız', 'sıcak', 'lambda', 'dalga', 'mesafe', 'uzak'], 0.6);
      let p0 = p0Res.frac;
      if (sim?.code === 'FİZ.12.4.2' || (p0Res.id && /lambda/i.test(p0Res.id))) {
        p0 = 1 - p0;
      }

      // Hubble redshift (farther galaxy -> redder); otherwise higher energy -> violet/cyan
      const hue = sim?.code === 'FİZ.12.4.9'
        ? clamp(0.58 - p0Res.frac * 0.56, 0, 0.72)
        : clamp(0.05 + p0 * 0.68, 0, 0.8);
      ctx.core.material.color.setHSL(hue, 0.9, 0.56);
      ctx.core.material.emissive.setHSL(hue, 0.9, 0.42);
      ctx.core.material.emissiveIntensity = 0.5 + p0 * 1.1;

      const speed = 1.2 + p0 * 3.4;
      ctx.particles.forEach((pt, idx) => {
        const ang = t * speed + (idx * Math.PI * 2) / ctx.particles.length;
        const r = 0.68 + 0.34 * Math.sin(t * 1.5 + idx);
        const y = 1.12 + Math.sin(ang * 1.5 + idx) * 0.52;
        pt.position.set(Math.cos(ang) * r, y, Math.sin(ang) * r);
      });
    },
    render3D(vp, ctx, state, dt) {
      return this.update3D(vp, ctx, state, dt);
    }
  };
}

export function createEmOpticsModernRig3D(sim, family) {
  if (family === 'circuits_em') return buildCircuitsEmRig(sim);
  if (family === 'waves_interference') return buildWavesInterferenceRig(sim);
  if (family === 'optics_bench') return buildOpticsBenchRig(sim);
  return buildModernQuantumRig(sim);
}
