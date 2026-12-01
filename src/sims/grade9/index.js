/**
 * 9. Sınıf TYMM Fizik Simülasyon Havuzu
 */
import { GRADE9_VECTORS_MOTION } from './vectors_motion.js';
import { GRADE9_FLUIDS } from './fluids.js';
import { GRADE9_HEAT_SCIENCE } from './heat_science.js';
import { GRADE9_EXTRA_TYMM } from './extra_tymm.js';

export const GRADE9_SIMS = [
  ...GRADE9_VECTORS_MOTION,
  ...GRADE9_FLUIDS,
  ...GRADE9_HEAT_SCIENCE,
  ...GRADE9_EXTRA_TYMM
];
