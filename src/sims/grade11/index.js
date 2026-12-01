/**
 * TYMM Fizik Laboratuvarı v2 — 11. Sınıf Simülasyon Havuzu (33 Simülasyon)
 */
import { TERMINAL_SPEED_SIM } from '../grade10/projectiles.js';
import { GRADE11_DYNAMICS } from './dynamics.js';
import { GRADE11_EM } from './electromagnetism.js';
import { GRADE11_OPTICS } from './optics.js';
import { GRADE11_EXTRA_A } from './extra_tymm_a.js';
import { GRADE11_EXTRA_B } from './extra_tymm_b.js';

export { GRADE11_EXTRA_A, GRADE11_EXTRA_B };

export const GRADE11_SIMS = [
  ...GRADE11_DYNAMICS,
  TERMINAL_SPEED_SIM,
  ...GRADE11_EM,
  ...GRADE11_OPTICS,
  ...GRADE11_EXTRA_A,
  ...GRADE11_EXTRA_B
];
