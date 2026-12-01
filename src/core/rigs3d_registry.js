/**
 * Attach the grade-specific 3D rig when an experiment does not provide its own.
 */
import { createGrade9Rig3D } from './rigs3d_g9.js';
import { createGrade10Rig3D } from './rigs3d_g10.js';
import { createGrade11Rig3D } from './rigs3d_g11.js';
import { createGrade12Rig3D } from './rigs3d_g12.js';

export function attachDefault3DRig(sim) {
  if (sim?.supports3D === false) return sim;
  if (!sim || typeof sim.setup3D === 'function' || typeof sim.render3D === 'function') {
    if (sim && (typeof sim.setup3D === 'function' || typeof sim.render3D === 'function')) {
      sim.supports3D = true;
    }
    return sim;
  }

  const g = Number(sim.grade);
  let rig;
  if (g === 9) rig = createGrade9Rig3D(sim);
  else if (g === 10 || sim.code === 'FİZ.11.1.5') rig = createGrade10Rig3D(sim);
  else if (g === 11) rig = createGrade11Rig3D(sim);
  else rig = createGrade12Rig3D(sim);

  sim.supports3D = true;
  sim.setup3D = (vp, state) => rig.setup3D(vp, state);
  sim.update3D = (vp, ctx, state, dt) => rig.update3D(vp, ctx, state, dt);
  sim.render3D = (vp, ctx, state, dt) => rig.render3D(vp, ctx, state, dt);
  return sim;
}
