/**
 * 12. Sınıf TYMM Fizik Simülasyon Havuzu
 */
import { GRADE12_MECHANICS } from './mechanics.js';
import { GRADE12_SHM } from './shm.js';
import { GRADE12_WAVES_EM } from './waves_em.js';
import { GRADE12_MODERN } from './modern.js';
import { GRADE12_EXTRA_TYMM } from './extra_tymm.js';

export const GRADE12_SIMS = [
  ...GRADE12_MECHANICS,
  ...GRADE12_SHM,
  ...GRADE12_WAVES_EM,
  ...GRADE12_MODERN,
  ...GRADE12_EXTRA_TYMM
];
