/**
 * Shared Museum-Grade 3D Apparatus Building Blocks & Raycast Drag Utilities
 */

export function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}

export function deg2rad(d) {
  return (d * Math.PI) / 180;
}

export function getSliderControls(sim) {
  return (sim?.controls || []).filter((c) => c && c.type !== 'select' && typeof c.min === 'number' && typeof c.max === 'number');
}

export function readParam(sim, state, idx = 0, keywords = null, fallbackFrac = 0.5, excludeIds = []) {
  const sliders = getSliderControls(sim);
  let ctrl = null;
  if (keywords && keywords.length) {
    ctrl = sliders.find((c) => {
      if (excludeIds.includes(c.id)) return false;
      const hay = `${c.id} ${c.label}`.toLocaleLowerCase('tr-TR');
      return keywords.some((kw) => hay.includes(kw));
    });
  }
  if (!ctrl) {
    ctrl = sliders.find((c, i) => i >= idx && !excludeIds.includes(c.id))
      || sliders.find((c) => !excludeIds.includes(c.id))
      || sliders[idx]
      || null;
  }
  if (!ctrl) return { id: null, frac: fallbackFrac, val: fallbackFrac };
  const raw = Number(state?.[ctrl.id]);
  const val = Number.isFinite(raw) ? raw : Number(ctrl.default ?? ctrl.min);
  const span = Math.max(1e-6, ctrl.max - ctrl.min);
  return { id: ctrl.id, frac: clamp((val - ctrl.min) / span, 0, 1), val };
}

export function pbrMat(vp, kind, colorOverride) {
  if (typeof vp.pbr === 'function') return vp.pbr(kind, colorOverride);
  const THREE = vp.THREE;
  return vp.track(new THREE.MeshStandardMaterial({ color: colorOverride || 0x94a3b8, roughness: 0.4, metalness: 0.4 }));
}

export function customMat(vp, opts) {
  const THREE = vp.THREE;
  return vp.track(new THREE.MeshStandardMaterial(opts));
}

export function addBench(vp, w = 6.2, d = 2.8, yTop = 0) {
  if (typeof vp.makeStudioBench === 'function') return vp.makeStudioBench(w, d, yTop);
  return null;
}

const _tmpV = { v: null, up: null };
export function orientCylinderSegment(THREE, mesh, x1, y1, z1, x2, y2, z2, baseLen = 1) {
  if (!THREE || !mesh) return;
  if (!_tmpV.v) {
    _tmpV.v = new THREE.Vector3();
    _tmpV.up = new THREE.Vector3(0, 1, 0);
  }
  const dx = x2 - x1;
  const dy = y2 - y1;
  const dz = z2 - z1;
  const len = Math.max(0.02, Math.hypot(dx, dy, dz));
  mesh.position.set((x1 + x2) * 0.5, (y1 + y2) * 0.5, (z1 + z2) * 0.5);
  mesh.scale.set(1, len / baseLen, 1);
  _tmpV.v.set(dx / len, dy / len, dz / len);
  mesh.quaternion.setFromUnitVectors(_tmpV.up, _tmpV.v);
}

/** Creates a true 3D helical wire spring along +Y (unit height 1.0, centered at origin) */
export function makeHelixSpring(vp, coils = 8, radius = 0.22, tubeR = 0.024, colorHex = 0x94a3b8) {
  const THREE = vp.THREE;
  const pts = [];
  const steps = coils * 16;
  for (let i = 0; i <= steps; i++) {
    const u = i / steps;
    const ang = u * coils * Math.PI * 2;
    pts.push(new THREE.Vector3(Math.cos(ang) * radius, u - 0.5, Math.sin(ang) * radius));
  }
  const curve = new THREE.CatmullRomCurve3(pts);
  const geo = vp.track(new THREE.TubeGeometry(curve, steps, tubeR, 8, false));
  const mat = pbrMat(vp, 'steel', colorHex);
  return new THREE.Mesh(geo, mat);
}

export function makeWheel3D(vp, radius = 0.52, thickness = 0.14, rimColor = 0xd97706) {
  const THREE = vp.THREE;
  const grp = new THREE.Group();
  const tire = new THREE.Mesh(vp.track(new THREE.TorusGeometry(radius, thickness * 0.42, 12, 32)), pbrMat(vp, 'darkSteel', 0x1e293b));
  const hub = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(radius * 0.22, radius * 0.22, thickness, 16)), pbrMat(vp, 'brass', rimColor));
  hub.rotation.x = Math.PI / 2;
  grp.add(tire, hub);
  const spokeGeo = vp.track(new THREE.BoxGeometry(radius * 1.9, 0.045, thickness * 0.45));
  const spokeMat = pbrMat(vp, 'steel', 0xcbd5e1);
  for (let i = 0; i < 3; i++) {
    const sp = new THREE.Mesh(spokeGeo, spokeMat);
    sp.rotation.z = (i * Math.PI) / 3;
    grp.add(sp);
  }
  return grp;
}

export function makeBarMagnet(vp, len = 1.4, h = 0.38, d = 0.46) {
  const THREE = vp.THREE;
  const grp = new THREE.Group();
  const nMesh = new THREE.Mesh(
    vp.track(new THREE.BoxGeometry(len * 0.44, h, d)),
    customMat(vp, { color: 0xdc2626, roughness: 0.28, metalness: 0.28 })
  );
  nMesh.position.x = -len * 0.28;
  nMesh.castShadow = true;
  const midMesh = new THREE.Mesh(
    vp.track(new THREE.BoxGeometry(len * 0.12, h * 1.01, d * 1.01)),
    pbrMat(vp, 'steel')
  );
  const sMesh = new THREE.Mesh(
    vp.track(new THREE.BoxGeometry(len * 0.44, h, d)),
    customMat(vp, { color: 0x2563eb, roughness: 0.28, metalness: 0.28 })
  );
  sMesh.position.x = len * 0.28;
  sMesh.castShadow = true;
  grp.add(nMesh, midMesh, sMesh);
  return grp;
}

export function addBeakerWithFluid(vp, root, x, yBot, z, r = 0.72, h = 1.65, fluidHex = 0x0ea5e9) {
  const THREE = vp.THREE;
  const glassMat = pbrMat(vp, 'glass');
  const wallProfile = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(r * 0.96, 0),
    new THREE.Vector2(r * 1.03, 0.045),
    new THREE.Vector2(r, 0.10),
    new THREE.Vector2(r, h - 0.06),
    new THREE.Vector2(r * 1.08, h),
    new THREE.Vector2(r * 1.05, h + 0.015),
    new THREE.Vector2(r * 0.96, h - 0.05),
    new THREE.Vector2(r * 0.96, 0.06),
    new THREE.Vector2(0, 0.06)
  ];
  const wallGeo = THREE.LatheGeometry
    ? vp.track(new THREE.LatheGeometry(wallProfile, 36))
    : vp.track(new THREE.CylinderGeometry(r, r, h, 32, 1, true));
  const wall = new THREE.Mesh(wallGeo, glassMat);
  wall.position.set(x, yBot, z);
  const ticks = new THREE.Mesh(
    vp.track(new THREE.CylinderGeometry(r * 1.008, r * 1.008, h * 0.86, 32, 1, true)),
    pbrMat(vp, 'beakerTicks')
  );
  ticks.position.set(x, yBot + h * 0.46, z);
  const fluidMat = customMat(vp, { color: fluidHex, transparent: true, opacity: 0.66, roughness: 0.07, metalness: 0.08 });
  const fluid = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(r * 0.94, r * 0.94, 1, 28)), fluidMat);
  fluid.position.set(x, yBot + h * 0.38, z);
  const ao = addContactAO(vp, root, x, yBot + 0.004, z, r * 2.5, r * 2.5);
  root.add(wall, ticks, fluid);
  return { base: wall, wall, fluid, fluidMat, ao };
}

/** Baked soft radial contact AO shadow decal eliminating floating-object look */
export function addContactAO(vp, root, x = 0, y = 0.004, z = 0, w = 0.8, d = 0.8) {
  const THREE = vp.THREE;
  if (!THREE || !root) return null;
  const ao = new THREE.Mesh(vp.track(new THREE.PlaneGeometry(w, d)), pbrMat(vp, 'contactAO'));
  ao.rotation.x = -Math.PI / 2;
  ao.position.set(x, y, z);
  root.add(ao);
  return ao;
}

/** Cast-iron lab retort stand with beveled foot, stainless rod & dual-thumbscrew brass clamp */
export function addRetortStand(vp, root, x = -2.0, yBot = 0, z = 0, height = 2.6, armDir = 1) {
  const THREE = vp.THREE;
  const grp = new THREE.Group();
  const baseMat = pbrMat(vp, 'castIron');
  const steelMat = pbrMat(vp, 'steel');
  const brassMat = pbrMat(vp, 'brass');

  const foot = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.95, 0.075, 0.64)), baseMat);
  foot.position.set(0, 0.0375, 0);
  foot.castShadow = true;
  foot.receiveShadow = true;

  const boss = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.11, 0.145, 0.095, 20)), brassMat);
  boss.position.set(-armDir * 0.24, 0.10, 0);

  const rod = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.036, 0.036, height, 18)), steelMat);
  rod.position.set(-armDir * 0.24, height * 0.5 + 0.05, 0);
  rod.castShadow = true;

  const clampY = height * 0.9;
  const clampCollar = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.16, 0.14, 0.14)), brassMat);
  clampCollar.position.set(-armDir * 0.24, clampY, 0);
  const thumb = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.02, 0.02, 0.14, 10)), brassMat);
  thumb.rotation.x = Math.PI / 2;
  thumb.position.set(-armDir * 0.24, clampY, 0.08);

  const armLen = 0.78;
  const arm = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.025, 0.025, armLen, 14)), steelMat);
  arm.rotation.z = Math.PI / 2;
  arm.position.set(-armDir * 0.24 + armDir * (armLen * 0.5), clampY, 0);

  grp.add(foot, boss, rod, clampCollar, thumb, arm);
  addContactAO(vp, grp, 0, 0.004, 0, 1.15, 0.84);
  grp.position.set(x, yBot, z);
  root.add(grp);
  return grp;
}

/** Precision black-anodized optical bench rider post + locking brass thumbscrew collar */
export function addOpticalPost(vp, root, x, yBot, z, height = 1.0) {
  const THREE = vp.THREE;
  const grp = new THREE.Group();
  const base = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.42, 0.08, 0.44)), pbrMat(vp, 'castIron'));
  base.position.y = 0.04;
  base.castShadow = true;
  const sleeve = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.10, 0.12, 0.18, 20)), pbrMat(vp, 'darkSteel'));
  sleeve.position.y = 0.16;
  const collar = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.088, 0.088, 0.07, 18)), pbrMat(vp, 'brass'));
  collar.position.y = 0.28;
  const knob = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.028, 0.028, 0.08, 12)), pbrMat(vp, 'brass'));
  knob.rotation.x = Math.PI / 2;
  knob.position.set(0, 0.28, 0.10);
  const shaft = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.042, 0.042, Math.max(0.15, height - 0.14), 16)), pbrMat(vp, 'steel'));
  shaft.position.y = 0.14 + (height - 0.14) * 0.5;
  shaft.castShadow = true;
  grp.add(base, sleeve, collar, knob, shaft);
  grp.position.set(x, yBot, z);
  root.add(grp);
  return grp;
}

/** Lathe-turned ribbed HV ceramic/borosilicate insulator bushing on cast-iron foot */
export function addInsulatedPedestal(vp, root, x, yBot, z, topY) {
  const THREE = vp.THREE;
  const grp = new THREE.Group();
  const h = Math.max(0.28, topY - yBot);
  const foot = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.24, 0.29, 0.08, 24)), pbrMat(vp, 'castIron'));
  foot.position.y = 0.04;
  foot.castShadow = true;

  const core = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.055, 0.068, h - 0.12, 20)), pbrMat(vp, 'ceramic'));
  core.position.y = 0.08 + (h - 0.12) * 0.5;
  core.castShadow = true;

  const sheds = 4;
  for (let i = 0; i < sheds; i++) {
    const sy = 0.18 + ((h - 0.28) * i) / Math.max(1, sheds - 1);
    const shed = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.09, 0.135, 0.055, 22)), pbrMat(vp, 'glass'));
    shed.position.y = sy;
    grp.add(shed);
  }
  const cap = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.10, 0.075, 0.07, 20)), pbrMat(vp, 'brass'));
  cap.position.y = h - 0.025;
  grp.add(foot, core, cap);
  addContactAO(vp, grp, 0, 0.004, 0, 0.72, 0.72);
  grp.position.set(x, yBot, z);
  root.add(grp);
  return grp;
}

/** Architectural glazed curtain-wall building model for resonance & earthquake rigs */
export function addResonanceBuilding(vp, root, x, yBot, z, height = 2.0, w = 0.72, d = 0.72, accentHex = 0x38bdf8) {
  const THREE = vp.THREE;
  const grp = new THREE.Group();
  const rubber = new THREE.Mesh(vp.track(new THREE.BoxGeometry(w * 1.12, 0.06, d * 1.12)), pbrMat(vp, 'darkSteel', 0x1e293b));
  rubber.position.y = 0.03;
  const facadeMat = pbrMat(vp, 'facade');
  facadeMat.map = vp._getBuildingFacadeTexture ? vp._getBuildingFacadeTexture() : facadeMat.map;
  const tower = new THREE.Mesh(vp.track(new THREE.BoxGeometry(w, height, d)), facadeMat);
  tower.position.y = 0.06 + height * 0.5;
  tower.castShadow = true;
  tower.receiveShadow = true;
  const parapet = new THREE.Mesh(vp.track(new THREE.BoxGeometry(w * 1.06, 0.07, d * 1.06)), customMat(vp, { color: accentHex, roughness: 0.35, metalness: 0.45 }));
  parapet.position.y = 0.06 + height + 0.035;
  const damper = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(w * 0.22, w * 0.25, 0.14, 18)), pbrMat(vp, 'brass'));
  damper.position.y = 0.06 + height + 0.12;
  grp.add(rubber, tower, parapet, damper);
  grp.position.set(x, yBot, z);
  root.add(grp);
  return grp;
}

/** Packed 3D nucleon cluster (crimson protons + slate neutrons) */
export function addNucleonCluster(vp, root, count = 18, clusterR = 0.36, x = 0, y = 0, z = 0, protonCount) {
  const THREE = vp.THREE;
  const grp = new THREE.Group();
  const pMat = customMat(vp, { color: 0xef4444, emissive: 0x7f1d1d, emissiveIntensity: 0.35, roughness: 0.24, metalness: 0.28 });
  const nMat = customMat(vp, { color: 0x64748b, roughness: 0.30, metalness: 0.44 });
  const sphereR = Math.max(0.065, clusterR * 0.34);
  const sGeo = vp.track(new THREE.SphereGeometry(sphereR, 16, 14));
  const golden = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < count; i++) {
    const t = count <= 1 ? 0 : i / (count - 1);
    const yy = 1 - 2 * t;
    const radAtY = Math.sqrt(Math.max(0, 1 - yy * yy));
    const theta = golden * i;
    const shell = (i % 3 === 0 ? 0.38 : 0.78) * clusterR;
    const isProton = protonCount === undefined ? i % 2 === 0 : Math.floor((i + 1) * protonCount / count) > Math.floor(i * protonCount / count);
    const m = new THREE.Mesh(sGeo, isProton ? pMat : nMat);
    m.position.set(Math.cos(theta) * radAtY * shell, yy * shell, Math.sin(theta) * radAtY * shell);
    m.castShadow = true;
    grp.add(m);
  }
  grp.position.set(x, y, z);
  root.add(grp);
  return grp;
}

/** Analog circular dial gauge with lathe brass bezel, clearcoat glass cover & pointer needle */
export function addDialGauge(vp, root, x, y, z, radius = 0.38, rotY = 0) {
  const THREE = vp.THREE;
  const grp = new THREE.Group();
  const bezel = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(radius * 1.10, radius * 1.12, 0.11, 32)), pbrMat(vp, 'brass'));
  bezel.rotation.x = Math.PI / 2;
  bezel.castShadow = true;
  const lip = new THREE.Mesh(vp.track(new THREE.TorusGeometry(radius * 1.02, 0.025, 10, 32)), pbrMat(vp, 'brass'));
  lip.position.z = 0.056;
  const face = new THREE.Mesh(vp.track(new THREE.CircleGeometry(radius * 0.96, 32)), pbrMat(vp, 'dialFace'));
  face.position.z = 0.054;
  const glassCover = new THREE.Mesh(vp.track(new THREE.CircleGeometry(radius * 0.98, 28)), pbrMat(vp, 'glass'));
  glassCover.position.z = 0.072;
  const needle = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.025, radius * 0.72, 0.015)), customMat(vp, { color: 0xdc2626, roughness: 0.25 }));
  needle.geometry.translate(0, radius * 0.32, 0);
  needle.position.z = 0.062;
  const cap = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(radius * 0.1, radius * 0.1, 0.032, 16)), pbrMat(vp, 'darkSteel'));
  cap.rotation.x = Math.PI / 2;
  cap.position.z = 0.064;
  grp.add(bezel, lip, face, needle, cap, glassCover);
  grp.position.set(x, y, z);
  grp.rotation.y = rotY;
  root.add(grp);
  return { group: grp, needle };
}

/** Lathe-turned machined brass laboratory mass weight + knurled knob + contact AO */
export function addCalibratedMass(vp, root, x, yBot, z, w = 0.6, h = 0.45, d = 0.5, colorHex = 0xd97706) {
  const THREE = vp.THREE;
  const grp = new THREE.Group();
  const baseMat = pbrMat(vp, 'brass', colorHex);
  let body;
  if (THREE.LatheGeometry) {
    const r = Math.min(w, d) * 0.52;
    const pts = [
      new THREE.Vector2(0, 0),
      new THREE.Vector2(r * 1.02, 0),
      new THREE.Vector2(r * 1.05, h * 0.08),
      new THREE.Vector2(r * 0.96, h * 0.15),
      new THREE.Vector2(r * 0.96, h * 0.85),
      new THREE.Vector2(r * 1.03, h * 0.92),
      new THREE.Vector2(r * 0.72, h),
      new THREE.Vector2(r * 0.22, h),
      new THREE.Vector2(r * 0.18, h + 0.06),
      new THREE.Vector2(r * 0.28, h + 0.11),
      new THREE.Vector2(r * 0.20, h + 0.15),
      new THREE.Vector2(0, h + 0.15)
    ];
    body = new THREE.Mesh(vp.track(new THREE.LatheGeometry(pts, 28)), baseMat);
  } else {
    body = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(w * 0.45, w * 0.48, h, 24)), baseMat);
    body.position.y = h * 0.5;
  }
  body.castShadow = true;
  body.receiveShadow = true;
  const stripe = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(Math.min(w, d) * 0.51, Math.min(w, d) * 0.51, h * 0.12, 24)), pbrMat(vp, 'darkSteel'));
  stripe.position.y = h * 0.52;
  grp.add(body, stripe);
  addContactAO(vp, grp, 0, 0.003, 0, w * 1.35, d * 1.35);
  grp.position.set(x, yBot, z);
  root.add(grp);
  return { group: grp, body };
}

/** Benchtop DC Power Supply / Digital Telemetry Instrument with OLED screen & banana jacks */
export function addLabPowerSupply(vp, root, x, yBot, z, rotY = 0) {
  const THREE = vp.THREE;
  const grp = new THREE.Group();
  const housing = new THREE.Mesh(vp.track(new THREE.BoxGeometry(1.12, 0.62, 0.72)), pbrMat(vp, 'castIron'));
  housing.position.y = 0.31;
  housing.castShadow = true;
  housing.receiveShadow = true;
  const bezel = new THREE.Mesh(vp.track(new THREE.BoxGeometry(1.06, 0.56, 0.03)), pbrMat(vp, 'darkSteel'));
  bezel.position.set(0, 0.31, 0.36);
  const screen = new THREE.Mesh(vp.track(new THREE.PlaneGeometry(0.68, 0.36)), pbrMat(vp, 'labScreen'));
  screen.position.set(-0.14, 0.35, 0.378);
  const knob1 = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.06, 0.065, 0.06, 18)), pbrMat(vp, 'brass'));
  knob1.rotation.x = Math.PI / 2;
  knob1.position.set(0.35, 0.39, 0.38);
  const knob2 = knob1.clone();
  knob2.position.set(0.35, 0.22, 0.38);
  const jackR = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.032, 0.032, 0.05, 12)), customMat(vp, { color: 0xdc2626, roughness: 0.3 }));
  jackR.rotation.x = Math.PI / 2;
  jackR.position.set(-0.34, 0.11, 0.38);
  const jackB = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.032, 0.032, 0.05, 12)), pbrMat(vp, 'darkSteel'));
  jackB.rotation.x = Math.PI / 2;
  jackB.position.set(-0.18, 0.11, 0.38);
  grp.add(housing, bezel, screen, knob1, knob2, jackR, jackB);
  addContactAO(vp, grp, 0, 0.004, 0, 1.32, 0.92);
  grp.position.set(x, yBot, z);
  grp.rotation.y = rotY;
  root.add(grp);
  return grp;
}

/** Gravity-draped curved silicone test lead cable (TubeGeometry) with brass banana terminals */
export function addJumperCable(vp, root, p1, p2, sag = 0.22, colorHex = 0xef4444) {
  const THREE = vp.THREE;
  const v1 = new THREE.Vector3(p1[0], p1[1], p1[2]);
  const v2 = new THREE.Vector3(p2[0], p2[1], p2[2]);
  const mid = v1.clone().add(v2).multiplyScalar(0.5);
  mid.y = Math.max(0.03, mid.y - sag);
  mid.z += sag * 0.45;
  const curve = new THREE.CatmullRomCurve3([v1, mid, v2]);
  const geo = vp.track(new THREE.TubeGeometry(curve, 24, 0.022, 10, false));
  const mesh = new THREE.Mesh(geo, customMat(vp, { color: colorHex, roughness: 0.48, metalness: 0.08 }));
  mesh.castShadow = true;
  root.add(mesh);
  return mesh;
}

/** Finned aluminum optical condenser illuminator lantern on rider stand */
export function addOpticalLantern(vp, root, x, yAxis, z = 0, colorHex = 0xfbbf24) {
  const THREE = vp.THREE;
  const grp = new THREE.Group();
  const barrel = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.16, 0.18, 0.48, 22)), pbrMat(vp, 'castIron'));
  barrel.rotation.z = Math.PI / 2;
  barrel.castShadow = true;
  grp.add(barrel);
  for (let i = -2; i <= 1; i++) {
    const fin = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.21, 0.21, 0.025, 22)), pbrMat(vp, 'darkSteel'));
    fin.rotation.z = Math.PI / 2;
    fin.position.x = i * 0.08;
    grp.add(fin);
  }
  const brassRing = new THREE.Mesh(vp.track(new THREE.TorusGeometry(0.16, 0.022, 10, 24)), pbrMat(vp, 'brass'));
  brassRing.rotation.y = Math.PI / 2;
  brassRing.position.x = 0.24;
  const emitter = new THREE.Mesh(vp.track(new THREE.SphereGeometry(0.13, 18, 16)), pbrMat(vp, 'glow', colorHex));
  emitter.scale.set(0.35, 1, 1);
  emitter.position.x = 0.25;
  grp.add(brassRing, emitter);
  grp.position.set(x, yAxis, z);
  root.add(grp);
  return { group: grp, emitter };
}

/** True LatheGeometry biconvex / biconcave clearcoat glass lens inside knurled brass bezel */
export function addOpticsLens(vp, root, isConvex = true, r = 0.86, axY = 1.15) {
  const THREE = vp.THREE;
  const grp = new THREE.Group();
  const ring = new THREE.Mesh(vp.track(new THREE.TorusGeometry(r, 0.045, 12, 36)), pbrMat(vp, 'brass'));
  ring.rotation.y = Math.PI / 2;
  let lens;
  if (THREE.LatheGeometry) {
    const pts = [];
    const segs = 14;
    for (let i = 0; i <= segs; i++) {
      const rr = (i / segs) * r;
      const u = rr / r;
      const halfT = isConvex ? 0.03 + 0.14 * (1 - u * u) : 0.02 + 0.11 * (u * u);
      pts.push(new THREE.Vector2(rr, halfT));
    }
    for (let i = segs; i >= 0; i--) {
      const rr = (i / segs) * r;
      const u = rr / r;
      const halfT = isConvex ? -(0.03 + 0.14 * (1 - u * u)) : -(0.02 + 0.11 * (u * u));
      pts.push(new THREE.Vector2(rr, halfT));
    }
    const geo = vp.track(new THREE.LatheGeometry(pts, 32));
    geo.rotateZ(Math.PI / 2);
    lens = new THREE.Mesh(geo, pbrMat(vp, 'glass'));
  } else {
    lens = new THREE.Mesh(vp.track(new THREE.SphereGeometry(r, 24, 20)), pbrMat(vp, 'glass'));
    lens.scale.set(0.22, 1, 1);
  }
  const screwTop = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.035, 0.035, 0.11, 14)), pbrMat(vp, 'brass'));
  screwTop.position.y = r + 0.07;
  grp.add(ring, lens, screwTop);
  grp.position.set(0, axY, 0);
  root.add(grp);
  return grp;
}

/** Red (+) and black (-) laboratory banana-jack binding post pair */
export function addBindingPostPair(vp, root, x1, x2, yBot, z) {
  const THREE = vp.THREE;
  const mk = (x, col) => {
    const base = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.065, 0.075, 0.08, 16)), customMat(vp, { color: col, roughness: 0.35 }));
    base.position.set(x, yBot + 0.04, z);
    const pin = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.028, 0.028, 0.09, 14)), pbrMat(vp, 'brass'));
    pin.position.set(x, yBot + 0.10, z);
    root.add(base, pin);
  };
  mk(x1, 0xdc2626);
  mk(x2, 0x1e293b);
}

/** Creates an unmistakable glowing brass/amber 3D drag handle knob wired to LabViewport3D */
export function makeDragKnob(vp, root, opts) {
  const THREE = vp.THREE;
  const grp = new THREE.Group();
  const r = opts.radius || 0.085;
  const knob = new THREE.Mesh(
    vp.track(new THREE.CylinderGeometry(r, r * 1.08, r * 1.1, 18)),
    pbrMat(vp, 'brass')
  );
  const ring = new THREE.Mesh(
    vp.track(new THREE.TorusGeometry(r * 1.25, 0.012, 8, 22)),
    pbrMat(vp, 'glow', 0xf59e0b)
  );
  ring.rotation.x = Math.PI / 2;
  grp.add(knob, ring);
  grp.position.set(opts.x || 0, opts.y || 0.5, opts.z || 0);
  root.add(grp);
  if (typeof vp.registerDragHandle3D === 'function') {
    vp.registerDragHandle3D(grp, opts);
  }
  return grp;
}

export function wavelengthToHex(nm) {
  if (nm < 420) return 0x8b5cf6;
  if (nm < 490) return 0x3b82f6;
  if (nm < 540) return 0x10b981;
  if (nm < 585) return 0xfacc15;
  if (nm < 625) return 0xf97316;
  return 0xef4444;
}

export function addOpticalFringePlate(vp, group, width, height) {
  const THREE = vp.THREE;
  const canvas = document.createElement('canvas');
  canvas.width = 448;
  canvas.height = 224;
  const ctx = canvas.getContext('2d');
  const texture = vp.track(new THREE.CanvasTexture(canvas));
  texture.colorSpace = THREE.SRGBColorSpace;
  const front = new THREE.Mesh(
    vp.track(new THREE.PlaneGeometry(width, height)),
    vp.track(new THREE.MeshBasicMaterial({ map: texture, toneMapped: false }))
  );
  front.rotation.y = -Math.PI / 2;
  group.add(front);
  let prevKey;
  return {
    front,
    paint(key, { extentMm, intensityAt, color, markerMm }) {
      if (key === prevKey) return;
      prevKey = key;
      const w = canvas.width;
      const h = canvas.height;
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#101d24';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = color;
      for (let x = 0; x < w; x++) {
        const mm = (2 * (x + 0.5) / w - 1) * extentMm;
        ctx.globalAlpha = Math.pow(clamp(intensityAt(mm), 0, 1), 0.64) * 0.96;
        ctx.fillRect(x, h * 0.10, 1, h * 0.78);
      }
      ctx.globalAlpha = 0.82;
      ctx.strokeStyle = '#bcd9de';
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (const mm of [-markerMm, 0, markerMm]) {
        const x = (mm / extentMm + 1) * w / 2;
        ctx.moveTo(x, h * 0.90);
        ctx.lineTo(x, h * 0.97);
      }
      ctx.stroke();
      ctx.globalAlpha = 1;
      texture.needsUpdate = true;
    }
  };
}


// Camera-facing readout for instruments that can be examined from any angle.
export function addInstrumentDisplay(vp, group, position, width, height = width / 2) {
  const THREE = vp.THREE;
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = Math.round(512 * height / width);
  const g = canvas.getContext('2d');
  const texture = vp.track(new THREE.CanvasTexture(canvas));
  if (THREE.SRGBColorSpace) texture.colorSpace = THREE.SRGBColorSpace;
  const material = vp.track(new THREE.SpriteMaterial({ map: texture, transparent: true, depthWrite: false, toneMapped: false }));
  const sprite = new THREE.Sprite(material);
  sprite.position.fromArray(position);
  sprite.scale.set(width, height, 1);
  group.add(sprite);
  let previous;
  return {
    sprite,
    paint(key, draw) {
      if (previous === key) return;
      previous = key;
      g.clearRect(0, 0, canvas.width, canvas.height);
      g.fillStyle = '#0b1626';
      g.strokeStyle = '#637990';
      g.lineWidth = 3;
      g.beginPath();
      g.roundRect(3, 3, canvas.width - 6, canvas.height - 6, 13);
      g.fill();
      g.stroke();
      draw(g);
      texture.needsUpdate = true;
    }
  };
}
