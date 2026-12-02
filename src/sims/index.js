/**
 * TYMM Fizik Laboratuvarı v2 — Unified Modular Simulation Registry (Grades 9-12)
 * Sorted canonically by official MEB TYMM code: FİZ.<grade>.<unit>.<outcome>
 * Enforces official MEB TYMM 2024 unit themes and FBAB (Fizik Bilimi Alan Becerileri) tags.
 */
import { GRADE9_SIMS } from './grade9/index.js';
import { GRADE10_SIMS } from './grade10/index.js';
import { GRADE11_SIMS } from './grade11/index.js';
import { GRADE12_SIMS } from './grade12/index.js';
import { attachDefault3DRig } from '../core/rigs3d_registry.js';

// Codes saved by earlier versions of the studio.
export const LEGACY_SIM_CODES = new Map([
  ['FİZ.10.1.7', 'FİZ.10.1.5-düşey'],
  ['FİZ.10.1.8', 'FİZ.10.1.4-vakum'],
  ['FİZ.10.1.9', 'FİZ.10.1.6-eğik'],
  ['FİZ.10.1.10', 'FİZ.11.1.5'],
  ['FİZ.11.1.5', 'FİZ.11.1.6'],
  ['FİZ.11.1.6', 'FİZ.11.1.7'],
  ['FİZ.10.3.1', 'FİZ.10.3.3'],
  ['FİZ.10.3.3', 'FİZ.10.3.4-lamba'],
  ['FİZ.10.3.5', 'FİZ.10.3-joule'],
  ['FİZ.11.2.6', 'FİZ.11.2.8'],
  ['FİZ.11.2.7', 'FİZ.11.2.6'],
  ['FİZ.11.2.8', 'FİZ.11.2.9'],
  ['FİZ.11.2.9', 'FİZ.11.2.10'],
  ['FİZ.11.2.10', 'FİZ.11.2.11-faz'],
  ['FİZ.11.3.8', 'FİZ.11.3.8-tayf']
]);

// Modules not listed as compulsory outcomes in the 2024 TYMM PDF (marked as enrichment).
const ENRICHMENT_EXTRA_CODES = new Set(['FİZ.10.3-joule', 'FİZ.12.4.9']);

// Modules containing advanced mathematical models beyond grade-level TYMM restrictions.
const ENRICHMENT_ADVANCED_CODES = new Set([
  'FİZ.9.2.4', 'FİZ.9.2.6', 'FİZ.9.2.7', 'FİZ.9.3.7',
  'FİZ.10.4.1', 'FİZ.10.4.5',
  'FİZ.11.2.13', 'FİZ.11.3.6',
  'FİZ.12.1.6', 'FİZ.12.4.7'
]);

const OFFICIAL_TYMM_THEME = {
  '9.1': 'Fizik Bilimi ve Kariyer Keşfi',
  '9.2': 'Kuvvet ve Hareket',
  '9.3': 'Akışkanlar',
  '9.4': 'Enerji',
  '10.1': 'Kuvvet ve Hareket',
  '10.2': 'Enerji',
  '10.3': 'Elektrik',
  '10.4': 'Dalgalar',
  '11.1': 'Kuvvet ve Hareket',
  '11.2': 'Elektrik ve Manyetizma',
  '11.3': 'Optik',
  '12.1': 'Kuvvet ve Hareket',
  '12.2': 'Enerji',
  '12.3': 'Dalgalar',
  '12.4': 'Madde ve Doğası'
};

function parseTymmCode(code) {
  const m = String(code || '').match(/(\d+)\.(\d+)(?:\.(\d+))?/);
  if (!m) return [99, 99, 99];
  return [Number(m[1]), Number(m[2]), Number(m[3] || 99)];
}

function normalizeTymmMeta(sim) {
  const [g, u] = parseTymmCode(sim.outcomeCode || sim.code);
  const officialTheme = OFFICIAL_TYMM_THEME[`${g}.${u}`];
  if (officialTheme) sim.theme = officialTheme;
  if (ENRICHMENT_EXTRA_CODES.has(sim.code)) {
    sim.enrichment = true;
    sim.enrichmentBadge = 'Zenginleştirme / Ek';
  } else if (ENRICHMENT_ADVANCED_CODES.has(sim.code)) {
    sim.enrichment = true;
    sim.advancedModel = true;
    sim.enrichmentBadge = 'Zenginleştirme / İleri Model';
  }
  return attachDefault3DRig(sim);
}

// All curriculum simulations active across all 4 grades (9-12)
const NON_SIMULATABLE_OR_REDUNDANT = new Set([]);

export const ALL_SIMS = [
  ...GRADE9_SIMS,
  ...GRADE10_SIMS,
  ...GRADE11_SIMS,
  ...GRADE12_SIMS
]
  .filter((sim) => !NON_SIMULATABLE_OR_REDUNDANT.has(sim.code))
  .map(normalizeTymmMeta)
  .sort((a, b) => {
    const [ga, ta, oa] = parseTymmCode(a.outcomeCode || a.code);
    const [gb, tb, ob] = parseTymmCode(b.outcomeCode || b.code);
    return (ga - gb) || (ta - tb) || (oa - ob) || (Number(Boolean(a.outcomeCode)) - Number(Boolean(b.outcomeCode)));
  });
