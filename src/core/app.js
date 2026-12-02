/**
 * FİZİK STÜDYO v2 — Main Spatial Floating Studio Controller
 */
import { LabCanvas2D, parseRichMath } from './canvas2d.js';
import { LabViewport3D } from './engine3d.js';
import { drawOscilloscope, drawTimeSeriesOscilloscope } from './oscilloscope.js';
import {
  computeCurveFit,
  AnnotationLayer,
  PhysicsAudioEngine,
  encodeSimURL,
  decodeSimURL
} from './lab_tools.js';
import { MAX_QR_BYTES, renderQRCodeSVG } from './qr.js';
import {
  createMysteryChallenge,
  evaluateMysteryGuess,
  sampleGhostCurve,
  computeMetricDeltas,
  drawVirtualSensorProbe
} from './studio_features.js';
import {
  create3DProbeController,
  createExperimentReportController
} from './advanced_features.js';
import { Lab3DHomeController } from './lab3d_home.js';
import { createLabAudioEngine } from './audio_fx.js';
import { createSandboxLabController } from './sandbox_lab.js';
import { createSocraticMissionsController } from './socratic_missions.js';
import { createEkinFizCompanion, EKIN_SVG, FIZ_SVG } from './companion_ekin_fiz.js';
import { createHomeHeroSim } from './home_hero_sim.js';
import {
  announceA11y,
  createVoiceNarrator,
  initUnitConverterDrawer,
  initOfflinePwaSupport,
  exportLessonPackageJSON
} from './extra_lab_tools.js';
import { ALL_SIMS, LEGACY_SIM_CODES } from '../sims/index.js';

if (typeof window !== 'undefined') {
  window.__ALL_SIMS__ = ALL_SIMS;
}

function loadLessonPlan() {
  try {
    const current = localStorage.getItem('tymm_lesson_plan_v2');
    const raw = current ?? localStorage.getItem('tymm_lesson_plan');
    const parsed = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(parsed)) return [];
    return [...new Set(parsed.filter(c => typeof c === 'string').map(c => current === null ? LEGACY_SIM_CODES.get(c) ?? c : c))];
  } catch (_) {
    return [];
  }
}

function saveLessonPlan(list) {
  try {
    localStorage.setItem('tymm_lesson_plan_v2', JSON.stringify(list));
  } catch (_) {}
}

function loadVisitedSims() {
  try {
    const current = localStorage.getItem('tymm_visited_sims_v2');
    const raw = current ?? localStorage.getItem('tymm_visited_sims');
    const parsed = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(parsed)) return [];
    return [...new Set(parsed.filter(c => typeof c === 'string').map(c => current === null ? LEGACY_SIM_CODES.get(c) ?? c : c))];
  } catch (_) {
    return [];
  }
}

function getLastVisitedSimCode() {
  try {
    const current = localStorage.getItem('tymm_last_sim_v2');
    const previous = localStorage.getItem('tymm_last_sim') || '';
    return current ?? (LEGACY_SIM_CODES.get(previous) ?? previous);
  } catch (_) {
    return '';
  }
}

function recordVisitedSimulation(simOrCode) {
  const code = typeof simOrCode === 'string' ? simOrCode.trim() : simOrCode?.code;
  if (!code) return;
  try {
    const visited = loadVisitedSims();
    if (!visited.includes(code)) {
      visited.push(code);
      localStorage.setItem('tymm_visited_sims_v2', JSON.stringify(visited));
    }
    localStorage.setItem('tymm_last_sim_v2', code);
  } catch (_) {}
  syncLab3DResumePill();
  lab3DHomeCtrl?.refreshMasterySigns?.();
  enrichLab3DStationDrawer();
}

function escapeHTML(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function formatMathHTML(str) {
  return parseRichMath(str)
    .map((r) => {
      const safe = escapeHTML(r.text);
      if (r.kind === 'sub') return `<sub>${safe}</sub>`;
      if (r.kind === 'sup') return `<sup>${safe}</sup>`;
      return safe;
    })
    .join('');
}

const controlNumber = new Intl.NumberFormat('tr-TR', { maximumFractionDigits: 4, useGrouping: false });

function formatControlValue(value, unit) {
  return controlNumber.format(value) + (unit ? ' ' + formatMathHTML(unit) : '');
}

const SVG_PAUSE = '<svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/></svg>';
const SVG_PLAY = '<svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor"><polygon points="6 4 20 12 6 20 6 4"/></svg>';

const dom = {
  homeView: document.getElementById('homeView'),
  homeFeaturedSection: document.getElementById('homeFeaturedSection'),
  homeFeaturedGrid: document.getElementById('homeFeaturedGrid'),
  homeUnitPills: document.getElementById('homeUnitPills'),
  homeGrid: document.getElementById('homeGrid'),
  homeSearch: document.getElementById('homeSearch'),
  homeThemeFilter: document.getElementById('homeThemeFilter'),
  homePlanCount: document.getElementById('homePlanCount'),
  homePlanStrip: document.getElementById('homePlanStrip'),
  homeGradeBtns: Array.from(document.querySelectorAll('.home-grade-btn')),
  btnGoHome: document.getElementById('btnGoHome'),
  btnBookmarkSim: document.getElementById('btnBookmarkSim'),
  simGuideModal: document.getElementById('simGuideModal'),
  qrShareModal: document.getElementById('qrShareModal'),
  qrSimCode: document.getElementById('qrSimCode'),
  qrSvgWrap: document.getElementById('qrSvgWrap'),
  qrUrlInput: document.getElementById('qrUrlInput'),
  btnCloseQrModal: document.getElementById('btnCloseQrModal'),
  btnCopyQrUrl: document.getElementById('btnCopyQrUrl'),
  guideCode: document.getElementById('guideCode'),
  guideTheme: document.getElementById('guideTheme'),
  guideTitle: document.getElementById('guideTitle'),
  guideOutcome: document.getElementById('guideOutcome'),
  guideContext: document.getElementById('guideContext'),
  guideScenarioBox: document.getElementById('guideScenarioBox'),
  guideMisconception: document.getElementById('guideMisconception'),
  guideMisconceptionBox: document.getElementById('guideMisconceptionBox'),
  guideGravityBox: document.getElementById('guideGravityBox'),
  guideGravityText: document.getElementById('guideGravityText'),
  guideSteps: document.getElementById('guideSteps'),
  chkMuteGuide: document.getElementById('chkMuteGuide'),
  btnCloseGuide: document.getElementById('btnCloseGuide'),
  btnGuideEnter: document.getElementById('btnGuideEnter'),
  btnGuideStart: document.getElementById('btnGuideStart'),
  btnOpenGuide: document.getElementById('btnOpenGuide'),
  simScreenTabs: document.getElementById('simScreenTabs'),
  guideScreenChooser: document.getElementById('guideScreenChooser'),
  guideScreenCards: document.getElementById('guideScreenCards'),
  ghostCanvas: document.getElementById('ghostCanvas'),
  canvas2D: document.getElementById('canvas2D'),
  viewport3D: document.getElementById('viewport3D'),
  drawCanvas: document.getElementById('drawCanvas'),
  activeCodePill: document.getElementById('activeCodePill'),
  activeTitlePill: document.getElementById('activeTitlePill'),
  viewModeSwitch: document.getElementById('viewModeSwitch'),
  viewModeBtns: Array.from(document.querySelectorAll('.view-mode-btn')),
  btnOpenCatalog: document.getElementById('btnOpenCatalog'),
  btnCloseCatalog: document.getElementById('btnCloseCatalog'),
  catalogBackdrop: document.getElementById('catalogBackdrop'),
  catalogDrawer: document.getElementById('catalogDrawer'),
  catalogSearch: document.getElementById('catalogSearch'),
  catalogThemeFilter: document.getElementById('catalogThemeFilter'),
  catalogList: document.getElementById('catalogList'),
  btnPrevSim: document.getElementById('btnPrevSim'),
  btnNextSim: document.getElementById('btnNextSim'),
  gradePills: Array.from(document.querySelectorAll('.grade-pill')),
  btnToggleVectors: document.getElementById('btnToggleVectors'),
  btnToggleFBD: document.getElementById('btnToggleFBD'),
  btnToggleLabels: document.getElementById('btnToggleLabels'),
  btnToggleGrid: document.getElementById('btnToggleGrid'),
  btnToggleRuler: document.getElementById('btnToggleRuler'),
  btnToggleProtractor: document.getElementById('btnToggleProtractor'),
  btnToggleStopwatch: document.getElementById('btnToggleStopwatch'),
  btnGhostTrace: document.getElementById('btnGhostTrace'),
  btnStrobeTrace: document.getElementById('btnStrobeTrace'),
  btnToggleDraw: document.getElementById('btnToggleDraw'),
  btnToggleAudio: document.getElementById('btnToggleAudio'),
  btnShareLink: document.getElementById('btnShareLink'),
  fitModeSelect: document.getElementById('fitModeSelect'),
  stopwatchHud: document.getElementById('stopwatchHud'),
  stopwatchDisplay: document.getElementById('stopwatchDisplay'),
  stopwatchLap: document.getElementById('stopwatchLap'),
  btnSwStartStop: document.getElementById('btnSwStartStop'),
  btnSwLap: document.getElementById('btnSwLap'),
  btnSwReset: document.getElementById('btnSwReset'),
  drawToolbar: document.getElementById('drawToolbar'),
  penSwatches: Array.from(document.querySelectorAll('.pen-swatch')),
  btnDrawUndo: document.getElementById('btnDrawUndo'),
  btnDrawClear: document.getElementById('btnDrawClear'),
  btnDrawClose: document.getElementById('btnDrawClose'),
  toastNotice: document.getElementById('toastNotice'),
  gmodeBtns: Array.from(document.querySelectorAll('.gmode-btn')),
  regressionSummary: document.getElementById('regressionSummary'),
  btnZoomIn: document.getElementById('btnZoomIn'),
  btnResetZoom: document.getElementById('btnResetZoom'),
  btnZoomOut: document.getElementById('btnZoomOut'),
  btnSnapshot: document.getElementById('btnSnapshot'),
  themeSelect: document.getElementById('themeSelect'),
  btnFocusMode: document.getElementById('btnFocusMode'),
  legendDock: document.getElementById('legendDock'),
  stageTouchControls: document.getElementById('stageTouchControls'),
  telemetryHud: document.getElementById('telemetryHud'),
  btnToggleTelemetry: document.getElementById('btnToggleTelemetry'),
  controlCard: document.getElementById('controlCard'),
  btnToggleControls: document.getElementById('btnToggleControls'),
  btnReopenControls: document.getElementById('btnReopenControls'),
  skillBadge: document.getElementById('skillBadge'),
  controlsList: document.getElementById('controlsList'),
  presetsRow: document.getElementById('presetsRow'),
  metricsGrid: document.getElementById('metricsGrid'),
  scopeCanvas: document.getElementById('scopeCanvas'),
  graphEmpty: document.getElementById('simGraphEmpty'),
  btnPlayPause: document.getElementById('btnPlayPause'),
  playPauseIcon: document.getElementById('playPauseIcon'),
  playPauseLabel: document.getElementById('playPauseLabel'),
  btnStep: document.getElementById('btnStep'),
  btnReset: document.getElementById('btnReset'),
  splitSpeedSelect: document.getElementById('splitSpeedSelect'),
  btnRecordPoint: document.getElementById('btnRecordPoint'),
  recordCountBadge: document.getElementById('recordCountBadge'),
  btnOpenInquiry: document.getElementById('btnOpenInquiry'),
  btnCloseInquiry: document.getElementById('btnCloseInquiry'),
  inquiryModal: document.getElementById('inquiryModal'),
  modalCode: document.getElementById('modalCode'),
  modalTitle: document.getElementById('modalTitle'),
  modalOutcome: document.getElementById('modalOutcome'),
  modalContext: document.getElementById('modalContext'),
  modalMisconception: document.getElementById('modalMisconception'),
  modalSteps: document.getElementById('modalSteps'),
  modalBoundary: document.getElementById('modalBoundary'),
  modalTabs: Array.from(document.querySelectorAll('.m-tab')),
  modalPanes: Array.from(document.querySelectorAll('.m-pane')),
  dataTableHead: document.getElementById('dataTableHead'),
  dataTableBody: document.getElementById('dataTableBody'),
  dataEmptyState: document.getElementById('dataEmptyState'),
  btnModalAutoSweep: document.getElementById('btnModalAutoSweep'),
  btnExportCSV: document.getElementById('btnExportCSV'),
  btnClearData: document.getElementById('btnClearData'),
  probeQuestion: document.getElementById('probeQuestion'),
  probeOptions: document.getElementById('probeOptions'),
  probeFeedback: document.getElementById('probeFeedback'),
  btnSmartboardMode: document.getElementById('btnSmartboardMode'),
  btnToggleSensorProbe: document.getElementById('btnToggleSensorProbe'),
  mysteryCard: document.getElementById('mysteryCard'),
  btnToggleMystery: document.getElementById('btnToggleMystery'),
  mysteryBody: document.getElementById('mysteryBody'),
  mysteryPrompt: document.getElementById('mysteryPrompt'),
  mysteryInputWrap: document.getElementById('mysteryInputWrap'),
  btnCheckMystery: document.getElementById('btnCheckMystery'),
  btnNewMystery: document.getElementById('btnNewMystery'),
  mysteryFeedback: document.getElementById('mysteryFeedback'),
  modelDiscoveryStrip: document.getElementById('modelDiscoveryStrip'),
  btnPoeCompare: document.getElementById('btnPoeCompare'),
  guidePoeBox: document.getElementById('guidePoeBox'),
  guidePoeQuestion: document.getElementById('guidePoeQuestion'),
  guidePoeOptions: document.getElementById('guidePoeOptions'),
  qrOptParams: document.getElementById('qrOptParams'),
  qrOptPoe: document.getElementById('qrOptPoe')
};

const lab2D = new LabCanvas2D(dom.canvas2D);
const vp3D = new LabViewport3D(dom.viewport3D);
const annotationLayer = new AnnotationLayer(dom.drawCanvas);
const audioEngine = new PhysicsAudioEngine();
const labAudioFx = createLabAudioEngine();
let sandboxLabCtrl = null;
let socraticMissionsCtrl = null;
let ekinFizCompanion = null;
let homeHeroSim = null;
let steppingPhysics = false;
let handlingStageInput = false;
let rigState = null;
let steppedFrameDuration = 0;

const appState = {
  gradeFilter: 'all',
  themeFilter: 'all',
  searchQuery: '',
  homeGrade: '9',
  homeTheme: 'all',
  homeSearch: '',
  muteGuidePopup: false,
  activeSim: null,
  simState: {},
  ctx3D: null,
  viewMode: '2d',
  playing: false,
  speed: 1,
  theme: 'okul-lab',
  _themeTokens: { accent: '#38bdf8', textMuted: '#94a3b8', textPrimary: '#f8fafc' },
  renderDirtyFrames: 2,
  _loopRunning: false,
  _catalogRendered: false,
  graphMode: 'model',
  fitMode: 'auto',
  timeSeries: [],
  visibleMetrics: [],
  ghostActive: false,
  ghostCurve: null,
  ghostMetrics: null,
  sensorProbe: { active: false, wx: 1.5, wy: 0.8 },
  mystery: null,
  poePredictions: {},
  smartboardMode: false,
  strobeActive: false,
  strobeLastT: -999,
  strobeCount: 0,
  lessonPlan: loadLessonPlan(),
  swRunning: false,
  swElapsed: 0,
  swLastLap: 0,
  toastTimer: null,
  measurementGroups: new Map(),
  measurementKey: '',
  recordedRows: [],
  recordedPlotPts: [],
  recordedFit: null,
  telemetrySchemaKey: '',
  telemetryNodes: [],
  lastFrameTime: 0
};

function showToast(msg) {
  if (!dom.toastNotice) return;
  dom.toastNotice.textContent = msg;
  dom.toastNotice.classList.remove('hidden');
  if (appState.toastTimer) clearTimeout(appState.toastTimer);
  appState.toastTimer = setTimeout(() => {
    dom.toastNotice.classList.add('hidden');
  }, 2400);
}

ALL_SIMS.forEach((s) => {
  s._searchHay = `${s.code} ${s.outcomeCode || ''} ${s.title} ${s.theme} ${s.outcome || ''}`.toLocaleLowerCase('tr-TR');
});

function debounce(fn, wait = 120) {
  let timer = 0;
  return (...args) => {
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => { timer = 0; fn(...args); }, wait);
  };
}

function filteredSims() {
  const q = appState.searchQuery.trim().toLocaleLowerCase('tr-TR');
  return ALL_SIMS.filter((s) => {
    if (appState.gradeFilter !== 'all' && String(s.grade) !== String(appState.gradeFilter)) return false;
    if (appState.themeFilter !== 'all' && s.theme !== appState.themeFilter) return false;
    if (q && !s._searchHay.includes(q)) return false;
    return true;
  });
}

function updateThemeDropdown() {
  const themes = new Set();
  ALL_SIMS.forEach((s) => {
    if (appState.gradeFilter === 'all' || String(s.grade) === String(appState.gradeFilter)) {
      themes.add(s.theme);
    }
  });
  const cur = appState.themeFilter;
  dom.catalogThemeFilter.innerHTML = '<option value="all">Tüm Üniteler</option>';
  Array.from(themes).forEach((th) => {
    const opt = document.createElement('option');
    opt.value = th;
    opt.textContent = th;
    dom.catalogThemeFilter.appendChild(opt);
  });
  dom.catalogThemeFilter.value = themes.has(cur) ? cur : 'all';
  appState.themeFilter = dom.catalogThemeFilter.value;
}

function renderCatalog() {
  const list = filteredSims();
  const covBadge = document.getElementById('catalogCoverageBadge');
  if (covBadge) {
    covBadge.textContent = `${list.length} / ${ALL_SIMS.length} DENEY`;
  }
  dom.catalogList.innerHTML = '';

  if (list.length === 0) {
    const empty = document.createElement('div');
    empty.className = 'empty-state';
    empty.setAttribute('role', 'status');
    empty.innerHTML = `
      <p>Aramanızla eşleşen deney bulunamadı.</p>
      <button type="button" class="t-btn" style="margin-top:10px;" id="btnResetCatalogFilter">Filtreleri Temizle</button>
    `;
    dom.catalogList.appendChild(empty);
    const resetBtn = empty.querySelector('#btnResetCatalogFilter');
    if (resetBtn) {
      resetBtn.addEventListener('click', () => {
        appState.searchQuery = '';
        appState.themeFilter = 'all';
        dom.catalogSearch.value = '';
        dom.catalogThemeFilter.value = 'all';
        renderCatalog();
      });
    }
    return;
  }

  let lastGroup = '';

  list.forEach((sim) => {
    const grp = `${sim.grade}. Sınıf • ${sim.theme}`;
    if (grp !== lastGroup) {
      const h = document.createElement('div');
      h.className = 'cat-group-title';
      h.textContent = grp;
      dom.catalogList.appendChild(h);
      lastGroup = grp;
    }

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.setAttribute('role', 'listitem');
    btn.className = `cat-item${appState.activeSim && appState.activeSim.code === sim.code ? ' active' : ''}`;
    const badgeText = sim.enrichmentBadge || '';
    const extraBadge = badgeText
      ? ` <span class="skill-tag enrichment-tag">${escapeHTML(badgeText)}</span>`
      : '';
    btn.innerHTML = `
      <span class="code-badge">${sim.outcomeCode || sim.code}</span>
      <div>
        <div class="cat-item-title">${formatMathHTML(sim.title)}</div>
        <div class="cat-item-sub">${escapeHTML(sim.skill || 'TYMM')} • ${sim.mode === '3d' ? '3B Görünüm' : '2B Görünüm'}${extraBadge}</div>
      </div>
    `;
    btn.addEventListener('click', () => {
      closeCatalog();
      selectSimulation(sim);
    });
    dom.catalogList.appendChild(btn);
  });
}

let pendingSimToLoad = null;
let pendingSharedExperiment = null;
let resumeGuidedExperiment = false;

function refreshThemeTokensCache() {
  if (typeof getComputedStyle !== 'function') return;
  const styles = getComputedStyle(document.documentElement);
  appState._themeTokens = {
    accent: styles.getPropertyValue('--accent').trim() || '#38bdf8',
    textMuted: styles.getPropertyValue('--text-muted').trim() || '#94a3b8',
    textPrimary: styles.getPropertyValue('--text-primary').trim() || '#f8fafc'
  };
}

function requestRender(frames = 2) {
  appState.renderDirtyFrames = Math.max(appState.renderDirtyFrames || 0, frames);
  if (dom.homeView && !dom.homeView.classList.contains('hidden')) return;
  if (!appState._loopRunning) {
    appState._loopRunning = true;
    appState.lastFrameTime = 0;
    requestAnimationFrame(animationLoop);
  }
}

vp3D.onControlsChange = () => requestRender(18);
lab2D.onMaterialReady = () => requestRender(2);
if (dom.canvas2D) {
  dom.canvas2D.addEventListener('pointerdown', () => requestRender(4), { passive: true });
  dom.canvas2D.addEventListener('pointermove', (e) => {
    if (e.buttons || lab2D._hoverHandle) requestRender(2);
  }, { passive: true });
  dom.canvas2D.addEventListener('wheel', () => requestRender(3), { passive: true });
}

function setPlayState(playing, refreshMeasurements = true) {
  const wasPlaying = appState.playing;
  appState.playing = Boolean(playing);
  if (refreshMeasurements && wasPlaying && !appState.playing) refreshFrameMeasurements();
  if (dom.playPauseIcon && dom.playPauseLabel) {
    dom.playPauseIcon.innerHTML = appState.playing ? SVG_PAUSE : SVG_PLAY;
    const label = appState.playing ? 'Duraklat' : 'Başlat';
    dom.playPauseLabel.textContent = label;
    dom.btnPlayPause.setAttribute('aria-label', label);
  }
  requestRender(2);
}

function syncBookmarkUI() {
  if (dom.homePlanCount) {
    dom.homePlanCount.textContent = String(appState.lessonPlan.length);
  }
  if (dom.btnBookmarkSim && appState.activeSim) {
    const inPlan = appState.lessonPlan.includes(appState.activeSim.code);
    dom.btnBookmarkSim.classList.toggle('bookmarked', inPlan);
    dom.btnBookmarkSim.setAttribute('aria-pressed', String(inPlan));
  }
  renderHomePlanStrip();
}

function toggleLessonPlan(code) {
  if (!code) return;
  const idx = appState.lessonPlan.indexOf(code);
  if (idx >= 0) {
    appState.lessonPlan.splice(idx, 1);
    showToast(`${code} ders planından çıkarıldı`);
  } else {
    appState.lessonPlan.push(code);
    showToast(`${code} ders planına eklendi`);
  }
  saveLessonPlan(appState.lessonPlan);
  syncBookmarkUI();
  enrichLab3DStationDrawer();
  renderLab3DTeacherPlanBody();
  if (dom.homeView && !dom.homeView.classList.contains('hidden') && !dom.homeView.classList.contains('lab3d-mode')) {
    renderHomeGrid();
  }
}

function renderHomePlanStrip() {
  if (!dom.homePlanStrip) return;
  const planSims = appState.lessonPlan
    .map((code) => ALL_SIMS.find((s) => s.code === code))
    .filter(Boolean);
  if (!planSims.length) {
    dom.homePlanStrip.classList.add('hidden');
    dom.homePlanStrip.innerHTML = '';
    return;
  }
  dom.homePlanStrip.classList.remove('hidden');
  dom.homePlanStrip.innerHTML = '<span class="home-plan-label">Ders planı akışı</span>';
  planSims.forEach((sim, i) => {
    const chip = document.createElement('button');
    chip.type = 'button';
    chip.className = 'plan-chip';
    chip.innerHTML = `<span>${i + 1}. ${escapeHTML(sim.code)}</span>`;
    chip.title = sim.title;
    chip.addEventListener('click', () => selectSimulation(sim));
    dom.homePlanStrip.appendChild(chip);
  });
}

function updateHomeThemeDropdown() {
  if (!dom.homeThemeFilter) return;
  const themes = new Set();
  ALL_SIMS.forEach((s) => {
    if (
      appState.homeGrade === 'all' ||
      (appState.homeGrade === 'plan' && appState.lessonPlan.includes(s.code)) ||
      String(s.grade) === String(appState.homeGrade)
    ) {
      themes.add(s.theme);
    }
  });
  const cur = appState.homeTheme;
  dom.homeThemeFilter.innerHTML = '<option value="all">Tüm Üniteler</option>';
  Array.from(themes).forEach((th) => {
    const opt = document.createElement('option');
    opt.value = th;
    opt.textContent = th;
    dom.homeThemeFilter.appendChild(opt);
  });
  dom.homeThemeFilter.value = themes.has(cur) ? cur : 'all';
  appState.homeTheme = dom.homeThemeFilter.value;
}

const FEATURED_SIM_CODES = ['FİZ.11.3.2', 'FİZ.12.2.5', 'FİZ.10.3.3', 'FİZ.9.3.5'];

function getTopicCategory(sim) {
  const code = String(sim.code || '');
  const text = `${sim.theme || ''} ${sim.title || ''}`.toLowerCase();
  if (code === 'FİZ.9.1.1') return 'thermo';
  if (code === 'FİZ.9.1.2') return 'electricity';
  if (code === 'FİZ.9.1.3') return 'optics';
  if (code === 'FİZ.9.1.4') return 'modern';
  if (text.includes('optik') || text.includes('ayna') || text.includes('mercek') || text.includes('ışık') || text.includes('kırılma') || text.includes('prizma') || text.includes('renk')) {
    return 'optics';
  }
  if (text.includes('manyet') || text.includes('indüksiyon') || text.includes('bobin') || text.includes('pusula')) {
    return 'magnetism';
  }
  if (text.includes('elektrik') || text.includes('devre') || text.includes('direnç') || text.includes('ohm') || text.includes('sığa') || text.includes('akım')) {
    return 'electricity';
  }
  if (text.includes('dalga') || text.includes('ses') || text.includes('harmonik') || text.includes('girişim') || text.includes('kırınım')) {
    return 'waves';
  }
  if (text.includes('akışkan') || text.includes('basınç') || text.includes('kaldırma') || text.includes('arşimet') || text.includes('bernoulli')) {
    return 'fluids';
  }
  if (text.includes('ısı') || text.includes('sıcaklık') || text.includes('termo') || text.includes('genleşme')) {
    return 'thermo';
  }
  if (text.includes('kepler') || text.includes('yörünge') || text.includes('atom') || text.includes('modern') || text.includes('kuantum') || text.includes('fotoelektrik') || text.includes('radyoaktif')) {
    return 'modern';
  }
  return 'mechanics';
}

const CARD_BANNER_SVGS = {
  optics: `<svg viewBox="0 0 280 84" fill="none" aria-hidden="true">
    <defs>
      <linearGradient id="optPrismG" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#38bdf8" stop-opacity="0.45"/><stop offset="100%" stop-color="#0ea5e9" stop-opacity="0.08"/></linearGradient>
      <radialGradient id="optGlowG" cx="50%" cy="50%" r="50%"><stop offset="0%" stop-color="#fbbf24" stop-opacity="0.35"/><stop offset="100%" stop-color="#fbbf24" stop-opacity="0"/></radialGradient>
    </defs>
    <circle cx="140" cy="42" r="46" fill="url(#optGlowG)"/>
    <line x1="16" y1="48" x2="115" y2="39" stroke="#f8fafc" stroke-width="3" stroke-linecap="round"/>
    <line x1="16" y1="48" x2="115" y2="39" stroke="#38bdf8" stroke-width="6" stroke-opacity="0.24" stroke-linecap="round"/>
    <polygon points="140 10 105 68 175 68" fill="url(#optPrismG)" stroke="#7dd3fc" stroke-width="2" stroke-linejoin="round"/>
    <line x1="128" y1="22" x2="114" y2="54" stroke="#ffffff" stroke-opacity="0.4" stroke-width="1.5" stroke-linecap="round"/>
    <line x1="154" y1="35" x2="264" y2="16" stroke="#ef4444" stroke-width="2.4" stroke-linecap="round"/>
    <line x1="156" y1="39" x2="266" y2="31" stroke="#f59e0b" stroke-width="2.4" stroke-linecap="round"/>
    <line x1="158" y1="43" x2="266" y2="47" stroke="#22c55e" stroke-width="2.4" stroke-linecap="round"/>
    <line x1="159" y1="47" x2="262" y2="62" stroke="#3b82f6" stroke-width="2.4" stroke-linecap="round"/>
    <line x1="160" y1="51" x2="256" y2="74" stroke="#a855f7" stroke-width="2.2" stroke-linecap="round"/>
  </svg>`,
  electricity: `<svg viewBox="0 0 280 84" fill="none" aria-hidden="true">
    <defs>
      <radialGradient id="bulbGlowG" cx="50%" cy="45%" r="50%"><stop offset="0%" stop-color="#fbbf24" stop-opacity="0.65"/><stop offset="55%" stop-color="#f59e0b" stop-opacity="0.22"/><stop offset="100%" stop-color="#f59e0b" stop-opacity="0"/></radialGradient>
      <linearGradient id="wireCopper" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stop-color="#d97706"/><stop offset="50%" stop-color="#fde68a"/><stop offset="100%" stop-color="#b45309"/></linearGradient>
    </defs>
    <rect x="44" y="22" width="192" height="44" rx="10" stroke="currentColor" stroke-opacity="0.45" stroke-width="2.2"/>
    <line x1="44" y1="34" x2="44" y2="54" stroke="#38bdf8" stroke-width="5" stroke-linecap="round"/>
    <line x1="36" y1="39" x2="36" y2="49" stroke="#f43f5e" stroke-width="3" stroke-linecap="round"/>
    <circle cx="140" cy="22" r="26" fill="url(#bulbGlowG)"/>
    <circle cx="140" cy="22" r="13" fill="#fef08a" fill-opacity="0.22" stroke="#fde047" stroke-width="2"/>
    <path d="M134 23 Q140 12 146 23" stroke="#fef9c3" stroke-width="2" stroke-linecap="round"/>
    <path d="M104 66 L112 58 L120 74 L128 58 L136 74 L144 58 L152 74 L160 58 L168 66" stroke="url(#wireCopper)" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
    <circle cx="76" cy="44" r="3.5" fill="#34d399"/>
    <circle cx="204" cy="44" r="3.5" fill="#34d399"/>
  </svg>`,
  magnetism: `<svg viewBox="0 0 280 84" fill="none" aria-hidden="true">
    <defs>
      <linearGradient id="magN" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stop-color="#ef4444"/><stop offset="100%" stop-color="#dc2626"/></linearGradient>
      <linearGradient id="magS" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stop-color="#3b82f6"/><stop offset="100%" stop-color="#1d4ed8"/></linearGradient>
    </defs>
    <ellipse cx="140" cy="42" rx="92" ry="33" stroke="#34d399" stroke-opacity="0.25" stroke-width="1.5" stroke-dasharray="5 4"/>
    <ellipse cx="140" cy="42" rx="66" ry="24" stroke="#34d399" stroke-opacity="0.45" stroke-width="1.6" stroke-dasharray="5 3"/>
    <ellipse cx="140" cy="42" rx="42" ry="15" stroke="#34d399" stroke-opacity="0.65" stroke-width="1.6"/>
    <rect x="86" y="31" width="54" height="22" rx="4" fill="url(#magN)"/>
    <rect x="140" y="31" width="54" height="22" rx="4" fill="url(#magS)"/>
    <line x1="88" y1="34" x2="192" y2="34" stroke="#ffffff" stroke-opacity="0.3" stroke-width="1.5"/>
  </svg>`,
  waves: `<svg viewBox="0 0 280 84" fill="none" aria-hidden="true">
    <defs>
      <linearGradient id="waveGrad" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stop-color="#38bdf8"/><stop offset="50%" stop-color="#818cf8"/><stop offset="100%" stop-color="#34d399"/></linearGradient>
    </defs>
    <line x1="18" y1="42" x2="262" y2="42" stroke="currentColor" stroke-opacity="0.2" stroke-width="1.4" stroke-dasharray="4 4"/>
    <path d="M18 42 Q42 8 66 42 T114 42 T162 42 T210 42 T258 42" stroke="url(#waveGrad)" stroke-width="5" stroke-opacity="0.24" stroke-linecap="round"/>
    <path d="M18 42 Q42 8 66 42 T114 42 T162 42 T210 42 T258 42" stroke="url(#waveGrad)" stroke-width="2.6" stroke-linecap="round"/>
    <path d="M18 42 Q42 76 66 42 T114 42 T162 42 T210 42 T258 42" stroke="currentColor" stroke-opacity="0.38" stroke-width="1.6" stroke-dasharray="4 4"/>
    <circle cx="66" cy="42" r="4" fill="#38bdf8"/>
    <circle cx="162" cy="42" r="4" fill="#818cf8"/>
    <circle cx="258" cy="42" r="4" fill="#34d399"/>
  </svg>`,
  fluids: `<svg viewBox="0 0 280 84" fill="none" aria-hidden="true">
    <defs>
      <linearGradient id="liqGrad" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#38bdf8" stop-opacity="0.52"/><stop offset="100%" stop-color="#0284c7" stop-opacity="0.24"/></linearGradient>
      <linearGradient id="blkGrad" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#fbbf24"/><stop offset="100%" stop-color="#b45309"/></linearGradient>
    </defs>
    <path d="M84 36 Q112 29 140 36 T196 36 V66 a6 6 0 0 1-6 6 H90 a6 6 0 0 1-6-6 Z" fill="url(#liqGrad)"/>
    <path d="M84 36 Q112 29 140 36 T196 36" stroke="#7dd3fc" stroke-width="2"/>
    <path d="M82 14 v52 a7 7 0 0 0 7 7 h102 a7 7 0 0 0 7-7 V14" stroke="#cbd5e1" stroke-opacity="0.6" stroke-width="2.2" stroke-linecap="round"/>
    <rect x="122" y="29" width="36" height="26" rx="4" fill="url(#blkGrad)" stroke="#fde68a" stroke-width="1.4"/>
    <line x1="140" y1="26" x2="140" y2="8" stroke="#34d399" stroke-width="2.6" stroke-linecap="round"/>
    <polyline points="134 14 140 8 146 14" stroke="#34d399" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>
  </svg>`,
  thermo: `<svg viewBox="0 0 280 84" fill="none" aria-hidden="true">
    <defs>
      <linearGradient id="heatBar" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stop-color="#ef4444"/><stop offset="50%" stop-color="#f59e0b"/><stop offset="100%" stop-color="#38bdf8"/></linearGradient>
      <radialGradient id="flameG" cx="50%" cy="50%" r="50%"><stop offset="0%" stop-color="#f97316" stop-opacity="0.65"/><stop offset="100%" stop-color="#f97316" stop-opacity="0"/></radialGradient>
    </defs>
    <circle cx="80" cy="42" r="28" fill="url(#flameG)"/>
    <rect x="64" y="30" width="152" height="24" rx="12" fill="url(#heatBar)" fill-opacity="0.82" stroke="#ffffff" stroke-opacity="0.35" stroke-width="1.6"/>
    <circle cx="88" cy="42" r="4" fill="#fef08a"/>
    <circle cx="114" cy="39" r="3" fill="#fde68a"/>
    <circle cx="144" cy="44" r="3.5" fill="#e0f2fe"/>
    <circle cx="182" cy="41" r="3" fill="#bae6fd"/>
  </svg>`,
  modern: `<svg viewBox="0 0 280 84" fill="none" aria-hidden="true">
    <defs>
      <radialGradient id="nucGlow" cx="50%" cy="50%" r="50%"><stop offset="0%" stop-color="#c084fc" stop-opacity="0.8"/><stop offset="55%" stop-color="#818cf8" stop-opacity="0.28"/><stop offset="100%" stop-color="#818cf8" stop-opacity="0"/></radialGradient>
    </defs>
    <circle cx="140" cy="42" r="30" fill="url(#nucGlow)"/>
    <ellipse cx="140" cy="42" rx="54" ry="17" transform="rotate(24 140 42)" stroke="#a78bfa" stroke-width="1.8"/>
    <ellipse cx="140" cy="42" rx="54" ry="17" transform="rotate(-24 140 42)" stroke="#38bdf8" stroke-width="1.8"/>
    <ellipse cx="140" cy="42" rx="54" ry="17" transform="rotate(90 140 42)" stroke="#c084fc" stroke-opacity="0.45" stroke-width="1.4"/>
    <circle cx="140" cy="42" r="7" fill="#f5d0fe" stroke="#a855f7" stroke-width="2"/>
    <circle cx="188" cy="52" r="4" fill="#38bdf8"/>
    <circle cx="94" cy="30" r="3.5" fill="#fde047"/>
  </svg>`,
  mechanics: `<svg viewBox="0 0 280 84" fill="none" aria-hidden="true">
    <defs>
      <linearGradient id="rampG" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#475569" stop-opacity="0.6"/><stop offset="100%" stop-color="#1e293b" stop-opacity="0.85"/></linearGradient>
      <linearGradient id="brassBlk" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#fbbf24"/><stop offset="100%" stop-color="#b45309"/></linearGradient>
    </defs>
    <line x1="28" y1="68" x2="252" y2="68" stroke="currentColor" stroke-opacity="0.32" stroke-width="2" stroke-linecap="round"/>
    <path d="M48 68 L178 20 L178 68 Z" fill="url(#rampG)" stroke="#94a3b8" stroke-opacity="0.55" stroke-width="1.8" stroke-linejoin="round"/>
    <g transform="rotate(-20 120 41)">
      <rect x="104" y="21" width="30" height="20" rx="4" fill="url(#brassBlk)" stroke="#fde68a" stroke-width="1.5"/>
      <line x1="134" y1="31" x2="176" y2="31" stroke="#38bdf8" stroke-width="2.6" stroke-linecap="round"/>
      <polyline points="170 26 177 31 170 36" stroke="#38bdf8" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>
    </g>
    <path d="M196 66 Q218 14 244 66" stroke="#34d399" stroke-width="2" stroke-dasharray="4 3"/>
    <circle cx="220" cy="40" r="5" fill="#34d399"/>
  </svg>`
};

function getCardVisualBannerSVG(topic) {
  return CARD_BANNER_SVGS[topic] || CARD_BANNER_SVGS.mechanics;
}

function syncActiveTextbookUI(grade) {
  dom.homeGradeBtns.forEach((b) => {
    const act = b.dataset.homeGrade === String(grade);
    b.classList.toggle('active', act);
    b.setAttribute('aria-selected', String(act));
    b.setAttribute('aria-pressed', String(act));
  });
}

function renderFeaturedExperiments() {
  if (!dom.homeFeaturedSection || !dom.homeFeaturedGrid) return;
  const isSearching = appState.homeSearch.trim().length > 0;
  const hideFeatured = isSearching || appState.homeGrade === 'plan';
  dom.homeFeaturedSection.classList.toggle('hidden', hideFeatured);
  if (hideFeatured) return;

  const featuredSims = FEATURED_SIM_CODES
    .map((code) => ALL_SIMS.find((s) => s.code === code))
    .filter(Boolean);

  dom.homeFeaturedGrid.innerHTML = '';
  featuredSims.forEach((sim) => {
    const has3D = sim.mode === '3d' || sim.supports3D || typeof sim.setup3D === 'function';
    const card = document.createElement('button');
    card.type = 'button';
    card.className = 'featured-card';
    card.innerHTML = `
      <div class="featured-card-visual">
        <div class="featured-card-icon">${getCardVisualBannerSVG(getTopicCategory(sim))}</div>
        <div class="featured-card-meta">
          <span class="featured-grade-tag">${sim.grade}. Sınıf</span>
          ${has3D ? '<span class="home-3d-badge">3B</span>' : ''}
        </div>
      </div>
      <div class="featured-card-body">
        <span class="code-badge">${sim.outcomeCode || sim.code}</span>
        <div class="featured-card-title">${formatMathHTML(sim.title)}</div>
        <div class="featured-card-desc">${escapeHTML(sim.context || sim.outcome || sim.theme)}</div>
      </div>
      <div class="featured-card-foot">
        <span>${escapeHTML(sim.theme)}</span>
        <span class="featured-card-cta">Deneyi Başlat &rarr;</span>
      </div>
    `;
    card.addEventListener('click', () => selectSimulation(sim));
    dom.homeFeaturedGrid.appendChild(card);
  });
}

function renderHomeUnitPills() {
  if (!dom.homeUnitPills) return;
  const isSearching = appState.homeSearch.trim().length > 0;
  if (isSearching || appState.homeGrade === 'plan') {
    dom.homeUnitPills.classList.add('hidden');
    dom.homeUnitPills.innerHTML = '';
    return;
  }

  const themes = [];
  const seen = new Set();
  ALL_SIMS.forEach((s) => {
    if (appState.homeGrade === 'all' || String(s.grade) === String(appState.homeGrade)) {
      if (!seen.has(s.theme)) {
        seen.add(s.theme);
        themes.push(s.theme);
      }
    }
  });

  dom.homeUnitPills.classList.remove('hidden');
  dom.homeUnitPills.innerHTML = '';

  const allPill = document.createElement('button');
  allPill.type = 'button';
  allPill.className = `unit-pill${appState.homeTheme === 'all' ? ' active' : ''}`;
  allPill.textContent = 'Tüm Üniteler';
  allPill.addEventListener('click', () => {
    appState.homeTheme = 'all';
    if (dom.homeThemeFilter) dom.homeThemeFilter.value = 'all';
    renderHomeGrid();
  });
  dom.homeUnitPills.appendChild(allPill);

  themes.forEach((th) => {
    const pill = document.createElement('button');
    pill.type = 'button';
    pill.className = `unit-pill${appState.homeTheme === th ? ' active' : ''}`;
    pill.textContent = th;
    pill.addEventListener('click', () => {
      appState.homeTheme = th;
      if (dom.homeThemeFilter) dom.homeThemeFilter.value = th;
      renderHomeGrid();
    });
    dom.homeUnitPills.appendChild(pill);
  });
}

function filteredHomeSims() {
  const q = appState.homeSearch.trim().toLowerCase();
  if (q) {
    return ALL_SIMS.filter((s) => {
      if (appState.homeTheme !== 'all' && s.theme !== appState.homeTheme) return false;
      const hay = `${s.code} ${s.title} ${s.theme} ${s.outcome || ''} ${s.skill || ''}`.toLowerCase();
      return hay.includes(q);
    });
  }
  const base = appState.homeGrade === 'plan'
    ? appState.lessonPlan.map((c) => ALL_SIMS.find((s) => s.code === c)).filter(Boolean)
    : ALL_SIMS;
  return base.filter((s) => {
    if (appState.homeGrade !== 'all' && appState.homeGrade !== 'plan' && String(s.grade) !== String(appState.homeGrade)) return false;
    if (appState.homeTheme !== 'all' && s.theme !== appState.homeTheme) return false;
    return true;
  });
}

function renderHomeGrid() {
  if (!dom.homeGrid) return;
  syncBookmarkUI();
  syncActiveTextbookUI(appState.homeGrade);
  renderFeaturedExperiments();
  renderHomeUnitPills();

  const q = appState.homeSearch.trim();
  const list = filteredHomeSims();
  dom.homeGrid.innerHTML = '';

  if (q) {
    const banner = document.createElement('div');
    banner.className = 'home-search-banner';
    banner.innerHTML = `
      <span><strong>"${escapeHTML(q)}"</strong> için <strong>${list.length}</strong> deney bulundu</span>
      <button type="button" class="unit-pill" id="btnClearHomeSearch">Aramayı Temizle</button>
    `;
    const clrBtn = banner.querySelector('#btnClearHomeSearch');
    if (clrBtn) {
      clrBtn.addEventListener('click', () => {
        appState.homeSearch = '';
        if (dom.homeSearch) dom.homeSearch.value = '';
        renderHomeGrid();
      });
    }
    dom.homeGrid.appendChild(banner);
  }

  if (list.length === 0) {
    const empty = document.createElement('div');
    empty.className = 'empty-state';
    empty.setAttribute('role', 'status');
    empty.innerHTML = appState.homeGrade === 'plan' && !q
      ? `<p>Ders planınızda henüz deney yok. Kartların sağ üstündeki yıldız simgesine tıklayarak ders akışınızı oluşturabilirsiniz.</p>`
      : `<p>Aramanızla eşleşen deney bulunamadı.</p>
         <button type="button" class="t-btn" style="margin-top:10px;" id="btnResetHomeFilter">Filtreleri Temizle</button>`;
    dom.homeGrid.appendChild(empty);
    const rBtn = empty.querySelector('#btnResetHomeFilter');
    if (rBtn) {
      rBtn.addEventListener('click', () => {
        appState.homeSearch = '';
        appState.homeTheme = 'all';
        if (dom.homeSearch) dom.homeSearch.value = '';
        updateHomeThemeDropdown();
        renderHomeGrid();
      });
    }
    return;
  }

  const groups = new Map();
  list.forEach((sim) => {
    const key = appState.homeGrade === 'plan' && !q
      ? 'Ders Planım'
      : q
        ? `${sim.grade}. Sınıf • ${sim.theme}`
        : sim.theme;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(sim);
  });

  groups.forEach((simsInGroup, groupTitle) => {
    const block = document.createElement('section');
    block.className = 'home-unit-block';

    const head = document.createElement('div');
    head.className = 'home-unit-head';
    head.innerHTML = `
      <span class="home-unit-title">${escapeHTML(groupTitle)}</span>
      <span class="home-unit-count">${simsInGroup.length} Deney</span>
    `;
    block.appendChild(head);

    const cardsContainer = document.createElement('div');
    cardsContainer.className = 'home-cards';

    simsInGroup.forEach((sim) => {
      const inPlan = appState.lessonPlan.includes(sim.code);
      const hasScreens = sim.screens && sim.screens.length > 0;
      const has3D = sim.mode === '3d' || sim.supports3D || typeof sim.setup3D === 'function';
      const topic = getTopicCategory(sim);
      const card = document.createElement('div');
      card.className = 'home-card';
      card.dataset.topic = topic;
      card.setAttribute('role', 'listitem');
      card.tabIndex = 0;
      card.innerHTML = `
        <div class="card-visual-banner">${getCardVisualBannerSVG(topic)}</div>
        <div class="home-card-body">
          <div class="home-card-top">
            <span class="code-badge">${sim.outcomeCode || sim.code}</span>
            <div class="home-card-actions">
              ${hasScreens ? '<span class="home-phet-badge">Çoklu Ekran</span>' : ''}
              ${has3D ? '<span class="home-3d-badge">3B</span>' : ''}
              <button type="button" class="home-card-star${inPlan ? ' active' : ''}" title="${inPlan ? 'Ders planından çıkar' : 'Ders planına ekle'}" aria-label="${inPlan ? 'Ders planından çıkar' : 'Ders planına ekle'}" aria-pressed="${inPlan}">
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>
              </button>
            </div>
          </div>
          <div class="home-card-title">${formatMathHTML(sim.title)}</div>
          <div class="home-card-desc">${escapeHTML(sim.context || sim.outcome || sim.theme)}</div>
        </div>
      `;
      const starBtn = card.querySelector('.home-card-star');
      if (starBtn) {
        starBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          toggleLessonPlan(sim.code);
        });
      }
      card.addEventListener('click', () => selectSimulation(sim));
      card.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          selectSimulation(sim);
        }
      });
      cardsContainer.appendChild(card);
    });

    block.appendChild(cardsContainer);
    dom.homeGrid.appendChild(block);
  });
}

let lab3DHomeCtrl = null;
let lab3DButtonsBound = false;
let lab3DDrawerObserver = null;
let lab3DEnrichingDrawer = false;

function syncLab3DResumePill() {
  const bottomHud = document.querySelector('#homeLab3DStage .lab3d-bottom-hud');
  if (!bottomHud) return;
  let pill = document.getElementById('btnLab3DResumeSim');
  if (!pill) {
    pill = document.createElement('button');
    pill.type = 'button';
    pill.id = 'btnLab3DResumeSim';
    pill.className = 'lab3d-resume-pill hidden';
    pill.addEventListener('click', () => {
      const code = getLastVisitedSimCode();
      if (!code) return;
      const norm = (c) => String(c || '').replace(/İ/g, 'I').toUpperCase();
      const target = ALL_SIMS.find((s) => s.code === code || norm(s.code) === norm(code));
      if (target) {
        lab3DHomeCtrl?.setDrawerOffset?.(0);
        selectSimulation(target);
      }
    });
    bottomHud.insertBefore(pill, bottomHud.firstChild);
  }

  const lastCode = getLastVisitedSimCode();
  const norm = (c) => String(c || '').replace(/İ/g, 'I').toUpperCase();
  const lastSim = lastCode
    ? ALL_SIMS.find((s) => s.code === lastCode || norm(s.code) === norm(lastCode))
    : null;
  if (!lastSim) {
    pill.classList.add('hidden');
    pill.innerHTML = '';
    return;
  }

  pill.classList.remove('hidden');
  pill.title = `${lastSim.code} — ${lastSim.title} deneyine devam et`;
  pill.setAttribute('aria-label', `Son deney ${lastSim.code} ${lastSim.title} devam et`);
  pill.innerHTML = `
    <span class="lab3d-resume-dot" aria-hidden="true"></span>
    <span class="lab3d-resume-lbl">Son Deney:</span>
    <strong class="lab3d-resume-code">${escapeHTML(lastSim.code)}</strong>
    <span class="lab3d-resume-arrow" aria-hidden="true">&#9656;</span>
  `;
}

function enrichLab3DStationDrawer() {
  if (lab3DEnrichingDrawer) return;
  const drawerEl = document.getElementById('lab3DStationDrawer');
  if (!drawerEl || drawerEl.classList.contains('hidden')) return;

  const cards = drawerEl.querySelectorAll('.lab3d-sim-card[data-code]');
  if (!cards.length) return;

  lab3DEnrichingDrawer = true;
  try {
    const visitedSet = new Set(loadVisitedSims());
    cards.forEach((card) => {
      const code = card.dataset.code || '';
      const sim = ALL_SIMS.find((s) => s.code === code);
      if (!sim) return;
      const isVisited = visitedSet.has(sim.code);
      const inPlan = appState.lessonPlan.includes(sim.code);
      card.classList.toggle('is-visited', isVisited);

      if (card.dataset.enriched !== '1') {
        card.dataset.enriched = '1';
        const topRow = card.querySelector('.lab3d-sim-card-top');
        if (topRow) {
          const existing3DTag = topRow.querySelector('.lab3d-3d-tag');
          const badgesWrap = document.createElement('span');
          badgesWrap.className = 'lab3d-sim-card-badges';

          const visitedBadge = document.createElement('span');
          visitedBadge.className = `lab3d-visited-badge${isVisited ? '' : ' hidden'}`;
          visitedBadge.textContent = '✓ Denendi';
          visitedBadge.title = 'Bu deney tamamlandı / incelendi';
          badgesWrap.appendChild(visitedBadge);

          if (existing3DTag) {
            badgesWrap.appendChild(existing3DTag);
          } else if (sim.mode === '3d' || sim.supports3D || typeof sim.setup3D === 'function') {
            const tag3D = document.createElement('span');
            tag3D.className = 'lab3d-3d-tag';
            tag3D.textContent = '3B';
            badgesWrap.appendChild(tag3D);
          }

          const starEl = document.createElement('span');
          starEl.setAttribute('role', 'button');
          starEl.tabIndex = 0;
          starEl.className = `lab3d-drawer-star${inPlan ? ' active' : ''}`;
          starEl.textContent = inPlan ? '★' : '☆';
          starEl.title = inPlan ? 'Ders planından çıkar' : 'Ders planına ekle';
          starEl.setAttribute('aria-label', `${sim.code} ${inPlan ? 'ders planından çıkar' : 'ders planına ekle'}`);
          starEl.setAttribute('aria-pressed', String(inPlan));

          const onToggleStar = (e) => {
            e.preventDefault();
            e.stopPropagation();
            toggleLessonPlan(sim.code);
          };
          starEl.addEventListener('pointerdown', (e) => e.stopPropagation());
          starEl.addEventListener('click', onToggleStar);
          starEl.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' || e.key === ' ') onToggleStar(e);
          });

          badgesWrap.appendChild(starEl);
          topRow.appendChild(badgesWrap);
        }

        const titleEl = card.querySelector('.lab3d-sim-title');
        if (titleEl) {
          titleEl.innerHTML = formatMathHTML(sim.title);
        }

        const outcomeText = String(sim.outcome || sim.skill || '').trim();
        if (outcomeText && !card.querySelector('.lab3d-sim-outcome')) {
          const outcomeEl = document.createElement('div');
          outcomeEl.className = 'lab3d-sim-outcome';
          outcomeEl.title = outcomeText;
          outcomeEl.textContent = outcomeText;
          const themeEl = card.querySelector('.lab3d-sim-theme');
          if (themeEl) {
            card.insertBefore(outcomeEl, themeEl);
          } else {
            card.appendChild(outcomeEl);
          }
        }
      } else {
        const visitedBadge = card.querySelector('.lab3d-visited-badge');
        if (visitedBadge) visitedBadge.classList.toggle('hidden', !isVisited);
        const starEl = card.querySelector('.lab3d-drawer-star');
        if (starEl) {
          starEl.classList.toggle('active', inPlan);
          starEl.textContent = inPlan ? '★' : '☆';
          starEl.title = inPlan ? 'Ders planından çıkar' : 'Ders planına ekle';
          starEl.setAttribute('aria-label', `${sim.code} ${inPlan ? 'ders planından çıkar' : 'ders planına ekle'}`);
          starEl.setAttribute('aria-pressed', String(inPlan));
        }
      }
    });
  } finally {
    lab3DEnrichingDrawer = false;
  }
}

function renderLab3DTeacherPlanBody() {
  const host = document.getElementById('lab3DTeacherPlanList');
  if (!host) return;
  const countBadge = document.getElementById('lab3DTeacherPlanCount');
  const planSims = appState.lessonPlan
    .map((code) => ALL_SIMS.find((s) => s.code === code))
    .filter(Boolean);
  if (countBadge) countBadge.textContent = `${planSims.length} Deney`;

  if (!planSims.length) {
    host.innerHTML = `
      <div class="lab3d-teacher-empty">
        Ders planınızda henüz deney yok. İstasyon çekmecelerindeki <strong>☆</strong> yıldız simgesine tıklayarak ders akışınızı oluşturabilirsiniz.
      </div>
    `;
    return;
  }

  host.innerHTML = '';
  planSims.forEach((sim, idx) => {
    const row = document.createElement('div');
    row.className = 'lab3d-teacher-plan-row';
    row.innerHTML = `
      <button type="button" class="lab3d-teacher-plan-open">
        <span class="code-badge">${idx + 1}. ${escapeHTML(sim.code)}</span>
        <span class="lab3d-teacher-plan-title">${formatMathHTML(sim.title)}</span>
      </button>
      <button type="button" class="tb-icon-btn lab3d-teacher-plan-rm" title="Ders planından çıkar" aria-label="${escapeHTML(sim.code)} ders planından çıkar">&times;</button>
    `;
    row.querySelector('.lab3d-teacher-plan-open')?.addEventListener('click', () => {
      document.getElementById('lab3DTeacherModal')?.classList.add('hidden');
      lab3DHomeCtrl?.setDrawerOffset?.(0);
      selectSimulation(sim);
    });
    row.querySelector('.lab3d-teacher-plan-rm')?.addEventListener('click', () => {
      toggleLessonPlan(sim.code);
    });
    host.appendChild(row);
  });
}

function openLab3DTeacherConsoleModal() {
  let modal = document.getElementById('lab3DTeacherModal');
  if (!modal) {
    modal = document.createElement('div');
    modal.id = 'lab3DTeacherModal';
    modal.className = 'modal-overlay hidden';
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    modal.setAttribute('aria-labelledby', 'lab3DTeacherModalTitle');
    modal.innerHTML = `
      <div class="qr-sheet lab3d-scene-modal-sheet">
        <div class="guide-head">
          <div class="guide-head-meta">
            <span class="code-badge">ÖĞRETMEN MASASI</span>
            <span id="lab3DTeacherPlanCount" class="skill-tag">0 Deney</span>
          </div>
          <button type="button" id="btnCloseLab3DTeacherModal" class="tb-icon-btn" aria-label="Öğretmen Masasını Kapat">&times;</button>
        </div>
        <h2 id="lab3DTeacherModalTitle" class="guide-title">Ders Planım ve Sınıf Araçları</h2>
        <p class="guide-outcome">Seçili ders akışınızı başlatın, akıllı tahta oturumu açın veya karekodla sınıfla paylaşın.</p>
        <div id="lab3DTeacherPlanList" class="lab3d-teacher-plan-list"></div>
        <div class="lab3d-teacher-actions">
          <button type="button" id="btnLab3DTeacherQr" class="t-btn primary">Karekodla Paylaş</button>
          <button type="button" id="btnLab3DTeacherPkg" class="t-btn">Ders Paketi (.json)</button>
          <button type="button" id="btnLab3DTeacherClassicPlan" class="t-btn">Tam Liste Görünümü</button>
        </div>
      </div>
    `;
    document.body.appendChild(modal);

    const closeModal = () => modal.classList.add('hidden');
    modal.querySelector('#btnCloseLab3DTeacherModal')?.addEventListener('click', closeModal);
    modal.addEventListener('click', (e) => {
      if (e.target === modal) closeModal();
    });

    modal.querySelector('#btnLab3DTeacherQr')?.addEventListener('click', () => {
      closeModal();
      const lastCode = getLastVisitedSimCode();
      const targetSim = ALL_SIMS.find((s) => s.code === lastCode)
        || (appState.lessonPlan.length ? ALL_SIMS.find((s) => s.code === appState.lessonPlan[0]) : null)
        || appState.activeSim
        || ALL_SIMS[0];
      openShareDialog(targetSim);
    });

    modal.querySelector('#btnLab3DTeacherPkg')?.addEventListener('click', () => {
      exportLessonPackageJSON(appState.lessonPlan, appState.activeSim?.code, appState.simState);
      showToast('Sınıf ders paketi indirildi (.json)');
    });

    modal.querySelector('#btnLab3DTeacherClassicPlan')?.addEventListener('click', () => {
      closeModal();
      appState.homeGrade = 'plan';
      appState.homeTheme = 'all';
      appState.homeSearch = '';
      if (dom.homeSearch) dom.homeSearch.value = '';
      document.getElementById('btnSwitchToClassicHome')?.click();
    });
  }

  renderLab3DTeacherPlanBody();
  modal.classList.remove('hidden');
  showToast('Öğretmen Masası: Ders Planım ve Sınıf Araçları açıldı');
}

function openLab3DSafetyModal() {
  let modal = document.getElementById('lab3DSafetyModal');
  if (!modal) {
    modal = document.createElement('div');
    modal.id = 'lab3DSafetyModal';
    modal.className = 'modal-overlay hidden';
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    modal.setAttribute('aria-labelledby', 'lab3DSafetyModalTitle');
    modal.innerHTML = `
      <div class="qr-sheet lab3d-scene-modal-sheet">
        <div class="guide-head">
          <div class="guide-head-meta">
            <span class="code-badge">İŞ GÜVENLİĞİ • İSG</span>
            <span class="skill-tag">MEB TYMM Fizik Laboratuvarı</span>
          </div>
          <button type="button" id="btnCloseLab3DSafetyModal" class="tb-icon-btn" aria-label="Güvenlik Rehberini Kapat">&times;</button>
        </div>
        <h2 id="lab3DSafetyModalTitle" class="guide-title">Fizik Laboratuvarı Güvenlik Protokolü</h2>
        <p class="guide-outcome">Gerçek laboratuvar uygulamalarında optik, elektrik, mekanik ve ısıl düzenekler için temel güvenlik kuralları:</p>
        <div class="lab3d-safety-grid">
          <div class="lab3d-safety-item">
            <div class="lab3d-safety-kicker">1. OPTİK VE LAZER GÜVENLİĞİ</div>
            <p>Sınıf II/IIIa deney lazerlerini doğrudan göze veya ayna/prizma üzerinden göz hizasına yöneltmeyin; ışın yolunu mat ekranla sınırlayın.</p>
          </div>
          <div class="lab3d-safety-item">
            <div class="lab3d-safety-kicker">2. ELEKTRİK VE DEVRE EMNİYETİ</div>
            <p>Devre bağlantılarını güç kaynağı kapalıyken kurun. Kısa devre, aşırı ısınan direnç ve ıslak zemin temasından kaçının; sığaçları deşarj edin.</p>
          </div>
          <div class="lab3d-safety-item">
            <div class="lab3d-safety-kicker">3. MEKANİK, YAY VE ATIŞ DÜZENEKLERİ</div>
            <p>Fırlatma rampası, gerilmiş yay ve dönen disk düzlemlerinin karşısında durmayın; koruyucu gözlük kullanın ve kütleleri sabitleyin.</p>
          </div>
          <div class="lab3d-safety-item">
            <div class="lab3d-safety-kicker">4. ISI, CAM VE ACİL DURUM İSTASYONU</div>
            <p>Isıtılan cam kapları maşa ile tutun; kırık camları el ile toplamayın. Göz duşu, ilk yardım dolabı ve acil elektrik kesme butonunun yerini öğrenin.</p>
          </div>
        </div>
        <div class="lab3d-teacher-actions" style="justify-content:flex-end;">
          <button type="button" id="btnAckLab3DSafety" class="t-btn primary">Anlaşıldı, Laboratuvara Dön</button>
        </div>
      </div>
    `;
    document.body.appendChild(modal);

    const closeModal = () => modal.classList.add('hidden');
    modal.querySelector('#btnCloseLab3DSafetyModal')?.addEventListener('click', closeModal);
    modal.querySelector('#btnAckLab3DSafety')?.addEventListener('click', closeModal);
    modal.addEventListener('click', (e) => {
      if (e.target === modal) closeModal();
    });
  }

  modal.classList.remove('hidden');
  showToast('TYMM Fizik Laboratuvarı Güvenlik Protokolü açıldı');
}

function handleLab3DSceneAction(actionId) {
  if (!actionId) return;
  if (actionId === 'fizCompanion') {
    ekinFizCompanion?.openHomeGuide();
    return;
  }
  if (actionId === 'smartboard') {
    if (!ALL_SIMS.length) return;
    const now = new Date();
    const dayIndex = Math.floor(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 86400000);
    const sim = ALL_SIMS[Math.abs(dayIndex) % ALL_SIMS.length];
    if (sim) {
      showToast(`Günün Deneyi başlatılıyor: ${sim.code} — ${sim.title}`);
      openGuideModal(sim);
    }
    return;
  }
  if (actionId === 'teacherConsole') {
    openLab3DTeacherConsoleModal();
    return;
  }
  if (actionId === 'cabinetRight') {
    const btnUnit = document.getElementById('btnOpenUnitTool');
    if (btnUnit) {
      btnUnit.click();
    } else {
      document.getElementById('unitToolModal')?.classList.remove('hidden');
    }
    showToast('SI Birim Çevirici ve Boyut Analizi açıldı');
    return;
  }
  if (actionId === 'safetyStation') {
    openLab3DSafetyModal();
  }
}

function ensureLab3DHome() {
  const drawerEl = document.getElementById('lab3DStationDrawer');
  if (!lab3DHomeCtrl) {
    const viewportEl = document.getElementById('lab3DHomeViewport');
    if (viewportEl) {
      lab3DHomeCtrl = new Lab3DHomeController({
        viewportEl,
        minimapEl: document.getElementById('lab3DMinimap'),
        drawerEl,
        hudDockEl: document.getElementById('lab3DHudDock'),
        sims: ALL_SIMS,
        onLaunchSim: (sim) => {
          lab3DHomeCtrl?.setDrawerOffset?.(0);
          selectSimulation(sim);
        },
        onLaunchSimByCode: (code) => {
          const raw = String(code || '').trim();
          const normalize = (c) => c.replace(/İ/g, 'I').toUpperCase();
          const sim = ALL_SIMS.find((s) => s.code === raw || normalize(s.code) === normalize(raw));
          if (sim) {
            lab3DHomeCtrl?.setDrawerOffset?.(0);
            selectSimulation(sim);
          }
        },
        onStationChange: (grade) => {
          if (grade !== null && grade !== undefined) {
            lab3DHomeCtrl?.setDrawerOffset?.(392);
            enrichLab3DStationDrawer();
          } else {
            lab3DHomeCtrl?.setDrawerOffset?.(0);
          }
        },
        onSceneAction: (actionId) => {
          handleLab3DSceneAction(actionId);
        }
      });
    }
  }

  if (drawerEl && !lab3DDrawerObserver && typeof MutationObserver !== 'undefined') {
    lab3DDrawerObserver = new MutationObserver((mutations) => {
      let classChanged = false;
      let childrenChanged = false;
      for (const m of mutations) {
        if (m.type === 'attributes' && m.attributeName === 'class') classChanged = true;
        if (m.type === 'childList') childrenChanged = true;
      }
      if (classChanged) {
        const isHidden = drawerEl.classList.contains('hidden');
        lab3DHomeCtrl?.setDrawerOffset?.(isHidden ? 0 : 392);
      }
      if ((childrenChanged || classChanged) && !drawerEl.classList.contains('hidden')) {
        enrichLab3DStationDrawer();
      }
    });
    lab3DDrawerObserver.observe(drawerEl, {
      childList: true,
      attributes: true,
      attributeFilter: ['class']
    });
  }

  syncLab3DResumePill();
  if (!lab3DButtonsBound) {
    lab3DButtonsBound = true;
    document.getElementById('btnSwitchToClassicHome')?.addEventListener('click', () => {
      if (dom.homeView) dom.homeView.classList.remove('lab3d-mode');
      lab3DHomeCtrl?.stop();
      syncActiveTextbookUI(appState.homeGrade);
      updateHomeThemeDropdown();
      renderHomeGrid();
      homeHeroSim?.start?.();
    });

    // Search the full simulation catalog
    const searchInput = document.getElementById('lab3DGlobalSearch');
    const resultsBox = document.getElementById('lab3DQuickResults');
    const searchWrap = searchInput?.closest('.lab3d-search-wrap');
    const GRADE_COLORS = { 9: '#10b981', 10: '#38bdf8', 11: '#f59e0b', 12: '#a855f7' };
    let quickMatches = [];
    let quickActiveIdx = -1;

    const closeQuickResults = () => {
      if (!resultsBox) return;
      resultsBox.classList.add('hidden');
      searchInput?.setAttribute('aria-expanded', 'false');
      quickActiveIdx = -1;
      lab3DHomeCtrl?.highlightGrades?.(null);
    };

    const syncQuickActive = () => {
      if (!resultsBox) return;
      const rows = resultsBox.querySelectorAll('.lab3d-quick-row');
      rows.forEach((row, idx) => {
        const active = idx === quickActiveIdx;
        row.classList.toggle('is-active', active);
        row.setAttribute('aria-selected', String(active));
        if (active) row.scrollIntoView({ block: 'nearest' });
      });
    };

    const renderQuickResults = (rawQuery) => {
      if (!resultsBox || !searchInput) return;
      const q = (rawQuery || '').trim().toLocaleLowerCase('tr');
      if (!q) {
        quickMatches = [];
        closeQuickResults();
        return;
      }

      const allMatches = ALL_SIMS.filter((s) => {
        const hay = s._searchHay || `${s.code} ${s.title} ${s.theme} ${s.grade}. sınıf`.toLocaleLowerCase('tr');
        return hay.includes(q);
      });
      const matchedGrades = new Set(allMatches.map((s) => Number(s.grade)).filter(Boolean));
      lab3DHomeCtrl?.highlightGrades?.(matchedGrades.size ? [...matchedGrades] : null);

      quickMatches = allMatches.slice(0, 10);
      quickActiveIdx = quickMatches.length > 0 ? 0 : -1;

      resultsBox.innerHTML = '';
      if (quickMatches.length === 0) {
        const empty = document.createElement('div');
        empty.className = 'lab3d-quick-empty';
        empty.setAttribute('role', 'status');
        empty.textContent = `"${rawQuery.trim()}" için eşleşen deney bulunamadı.`;
        resultsBox.appendChild(empty);
      } else {
        const meta = document.createElement('div');
        meta.className = 'lab3d-quick-meta';
        meta.innerHTML = `<span>${allMatches.length} DENEY</span><span>GİRİŞ: AÇ • SINIF: İSTASYON</span>`;
        resultsBox.appendChild(meta);

        quickMatches.forEach((sim, idx) => {
          const row = document.createElement('div');
          row.className = `lab3d-quick-row${idx === quickActiveIdx ? ' is-active' : ''}`;
          row.setAttribute('role', 'option');
          row.setAttribute('aria-selected', String(idx === quickActiveIdx));
          row.tabIndex = -1;

          const main = document.createElement('div');
          main.className = 'lab3d-quick-main';

          const titleLine = document.createElement('div');
          titleLine.className = 'lab3d-quick-title-line';

          const codeEl = document.createElement('span');
          codeEl.className = 'lab3d-quick-code';
          codeEl.textContent = sim.outcomeCode || sim.code;

          const titleEl = document.createElement('span');
          titleEl.className = 'lab3d-quick-title';
          titleEl.textContent = sim.title;

          titleLine.append(codeEl, titleEl);

          const unitEl = document.createElement('div');
          unitEl.className = 'lab3d-quick-unit';
          unitEl.textContent = sim.theme || '';

          main.append(titleLine, unitEl);

          const gradeBtn = document.createElement('button');
          gradeBtn.type = 'button';
          gradeBtn.className = 'lab3d-quick-grade-btn';
          gradeBtn.title = `${sim.grade}. Sınıf istasyonuna git`;

          const dot = document.createElement('span');
          dot.className = 'lab3d-quick-grade-dot';
          dot.style.background = GRADE_COLORS[sim.grade] || '#10b981';

          const gradeLabel = document.createElement('span');
          gradeLabel.textContent = `${sim.grade}. Sınıf`;

          gradeBtn.append(dot, gradeLabel);
          gradeBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            closeQuickResults();
            searchInput.blur();
            lab3DHomeCtrl?.focusStation?.(sim.grade);
          });

          row.addEventListener('mouseenter', () => {
            quickActiveIdx = idx;
            syncQuickActive();
          });
          row.addEventListener('click', () => {
            closeQuickResults();
            searchInput.value = '';
            selectSimulation(sim);
          });

          row.append(main, gradeBtn);
          resultsBox.appendChild(row);
        });
      }

      resultsBox.classList.remove('hidden');
      searchInput.setAttribute('aria-expanded', 'true');
    };

    if (searchInput && resultsBox) {
      let lab3DSearchTimer = null;
      searchInput.addEventListener('input', (e) => {
        const val = e.target.value;
        clearTimeout(lab3DSearchTimer);
        if (!val.trim()) {
          quickMatches = [];
          closeQuickResults();
          return;
        }
        lab3DSearchTimer = setTimeout(() => renderQuickResults(val), 120);
      });
      searchInput.addEventListener('focus', () => {
        if (searchInput.value.trim()) renderQuickResults(searchInput.value);
      });
      searchInput.addEventListener('blur', () => {
        setTimeout(() => {
          if (document.activeElement !== searchInput) {
            lab3DHomeCtrl?.highlightGrades?.(null);
          }
        }, 140);
      });
      searchInput.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
          closeQuickResults();
          searchInput.blur();
          return;
        }
        if (quickMatches.length === 0) return;
        if (e.key === 'ArrowDown') {
          e.preventDefault();
          quickActiveIdx = (quickActiveIdx + 1) % quickMatches.length;
          syncQuickActive();
        } else if (e.key === 'ArrowUp') {
          e.preventDefault();
          quickActiveIdx = (quickActiveIdx - 1 + quickMatches.length) % quickMatches.length;
          syncQuickActive();
        } else if (e.key === 'Enter') {
          e.preventDefault();
          const chosen = quickMatches[Math.max(0, quickActiveIdx)];
          if (chosen) {
            closeQuickResults();
            searchInput.value = '';
            selectSimulation(chosen);
          }
        }
      });

      document.addEventListener('pointerdown', (e) => {
        if (searchWrap && !searchWrap.contains(e.target)) {
          closeQuickResults();
        }
      });

      window.addEventListener('keydown', (e) => {
        if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey) return;
        if (!dom.homeView || dom.homeView.classList.contains('hidden') || !dom.homeView.classList.contains('lab3d-mode')) return;
        const tag = (document.activeElement?.tagName || '').toLowerCase();
        if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
        e.preventDefault();
        searchInput.focus();
      });
    }
  }
  return lab3DHomeCtrl;
}

function openHomeView() {
  if (!dom.homeView) return;
  dom.homeView.classList.add('lab3d-mode');
  dom.homeView.classList.remove('hidden');
  document.body.classList.add('home-open');
  homeHeroSim?.stop?.();
  ensureLab3DHome();
  syncLab3DResumePill();
  lab3DHomeCtrl?.refreshMasterySigns?.();
  const drawer = document.getElementById('lab3DStationDrawer');
  const drawerOpen = Boolean(drawer && !drawer.classList.contains('hidden'));
  lab3DHomeCtrl?.setDrawerOffset?.(drawerOpen ? 392 : 0);
  if (drawerOpen) enrichLab3DStationDrawer();
  lab3DHomeCtrl?.start();
}

function closeHomeView() {
  lab3DHomeCtrl?.setDrawerOffset?.(0);
  lab3DHomeCtrl?.highlightGrades?.(null);
  lab3DHomeCtrl?.stop();
  homeHeroSim?.stop?.();
  if (dom.homeView) {
    dom.homeView.classList.add('hidden');
    document.body.classList.remove('home-open');
  }
  requestRender(2);
}

function openGuideModal(sim, shared = null, resume = false) {
  if (!dom.simGuideModal || !sim) return;
  pendingSimToLoad = sim;
  pendingSharedExperiment = shared;
  resumeGuidedExperiment = resume;
  if (dom.guideCode) dom.guideCode.textContent = sim.outcomeCode || sim.code;
  if (dom.guideTheme) dom.guideTheme.textContent = `${sim.grade}. Sınıf • ${sim.theme}`;
  const guideEnrich = document.getElementById('guideEnrichmentBadge');
  if (guideEnrich) {
    guideEnrich.textContent = sim.enrichmentBadge || '';
    guideEnrich.classList.toggle('hidden', !sim.enrichmentBadge);
  }
  if (dom.guideTitle) dom.guideTitle.innerHTML = formatMathHTML(sim.title);
  if (dom.guideOutcome) dom.guideOutcome.textContent = sim.outcome || '';

  if (dom.guideContext) {
    dom.guideContext.innerHTML = formatMathHTML(sim.context || 'Bu deneyde değişkenleri değiştirerek fiziksel yasaları ve korunum ilkelerini keşfedeceksiniz.');
  }

  if (dom.guideMisconception && dom.guideMisconceptionBox) {
    if (sim.misconception) {
      dom.guideMisconception.innerHTML = formatMathHTML(sim.misconception);
      dom.guideMisconceptionBox.classList.remove('hidden');
    } else {
      dom.guideMisconceptionBox.classList.add('hidden');
    }
  }

  if (dom.guideGravityBox && dom.guideGravityText) {
    const gCtrl = (sim.controls || []).find((c) => c.id === 'g' || c.id === 'gravity');
    const isGravityDropSim = /^FİZ\.10\.1\.[456]$/.test(sim.outcomeCode || sim.code) || sim.code === 'FİZ.11.1.5';
    if (gCtrl || isGravityDropSim) {
      const defG = gCtrl ? Number(gCtrl.default) : 9.81;
      const is10 = Math.abs(defG - 10) < 0.05;
      dom.guideGravityText.innerHTML = is10
        ? 'Bu deneyde varsayılan yerçekimi ivmesi <strong>g = 10 m/s²</strong> (ders/sınav kabulü) olarak alınır. Dünya yüzeyindeki gerçek standart değer <strong>g = 9,81 m/s²</strong> olup kontrollerden seçilebilir.'
        : 'Bu deneyde Dünya yüzeyi gerçek standart yerçekimi ivmesi <strong>g = 9,81 m/s²</strong> kullanılır (ders/sınav sorularında genellikle <strong>g = 10 m/s²</strong> kabul edilir).';
      dom.guideGravityBox.classList.remove('hidden');
    } else {
      dom.guideGravityBox.classList.add('hidden');
    }
  }

  if (dom.guideSteps) {
    dom.guideSteps.innerHTML = '';
    const rawSteps = (sim.steps && sim.steps.length)
      ? sim.steps
      : (sim.inquiry && sim.inquiry.steps && sim.inquiry.steps.length)
        ? sim.inquiry.steps
        : [
            'Sahne altından veya sağ panelden değişkenleri ayarlayın.',
            'Üstteki ölçüm kutularından ve grafikten anlık değişimleri izleyin.',
            '"Deneyi Başlat" ile çalıştırın, istediğiniz anda duraklatıp ölçüm alın.'
          ];
    rawSteps.slice(0, 4).forEach((st) => {
      const li = document.createElement('li');
      li.innerHTML = formatMathHTML(st);
      dom.guideSteps.appendChild(li);
    });
  }
  const sourceList = document.getElementById('guideSources');
  const sources = sim.sources || [];
  sourceList.replaceChildren(...sources.map(({ label, url }) => {
    const li = document.createElement('li');
    const link = document.createElement('a');
    link.href = url;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.textContent = label;
    li.append(link);
    return li;
  }));
  sourceList.classList.toggle('hidden', !sources.length);
  const related = document.getElementById('guideRelated');
  const outcome = sim.outcomeCode || sim.code;
  const variants = ALL_SIMS.filter(item => item !== sim
    && ((item.outcomeCode || item.code) === outcome || sim.relatedCodes?.includes(item.code)));
  related.replaceChildren(...variants.map(item => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 't-btn';
    button.textContent = item.title;
    button.addEventListener('click', () => openGuideModal(item));
    return button;
  }));
  related.classList.toggle('hidden', !variants.length);

  // PhET-Style Opening Screen Chooser
  if (dom.guideScreenChooser && dom.guideScreenCards) {
    if (sim.screens && sim.screens.length > 0) {
      dom.guideScreenChooser.classList.remove('hidden');
      dom.guideScreenCards.innerHTML = '';
      appState.pendingScreen = resume || shared
        ? appState.simState.activeScreen
        : sim.screens[0].id;

      sim.screens.forEach((scr) => {
        const card = document.createElement('div');
        card.className = `chooser-card ${scr.id === appState.pendingScreen ? 'selected' : ''}`;
        card.setAttribute('data-screen-id', scr.id);
        card.innerHTML = `
          <div class="chooser-card-head">
            <div class="chooser-card-title-wrap">
              <span class="chooser-card-icon">${scr.icon || '🔬'}</span>
              <span class="chooser-card-title">${escapeHTML(scr.label)}</span>
            </div>
            <span class="chooser-card-kicker">${escapeHTML(scr.kicker || '')}</span>
          </div>
          <div class="chooser-card-desc">${escapeHTML(scr.desc || '')}</div>
          <button type="button" class="chooser-card-btn" data-launch-screen="${scr.id}">
            <span>${escapeHTML(scr.label)} ile Başlat</span>
          </button>
        `;

        card.addEventListener('click', (ev) => {
          dom.guideScreenCards.querySelectorAll('.chooser-card').forEach((c) => c.classList.remove('selected'));
          card.classList.add('selected');
          appState.pendingScreen = scr.id;
          if (ev.target.closest('.chooser-card-btn')) {
            enterGuidedExperiment(true);
          }
        });
        dom.guideScreenCards.appendChild(card);
      });
    } else {
      dom.guideScreenChooser.classList.add('hidden');
      appState.pendingScreen = null;
    }
  }

  // POE (Tahmin Et -> Dene -> Açıkla) pre-experiment hypothesis picker
  if (dom.guidePoeBox && dom.guidePoeQuestion && dom.guidePoeOptions) {
    const p = sim.probe;
    if (p && p.question && Array.isArray(p.options) && p.options.length > 0) {
      dom.guidePoeBox.classList.remove('hidden');
      dom.guidePoeQuestion.innerHTML = formatMathHTML(p.question);
      dom.guidePoeOptions.innerHTML = '';
      const savedIdx = appState.poePredictions[sim.code];
      p.options.forEach((opt, idx) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = `poe-opt-btn${savedIdx === idx ? ' selected' : ''}`;
        b.setAttribute('aria-pressed', String(savedIdx === idx));
        b.innerHTML = `${String.fromCharCode(65 + idx)}) ${formatMathHTML(opt)}`;
        b.addEventListener('click', () => {
          appState.poePredictions[sim.code] = idx;
          dom.guidePoeOptions.querySelectorAll('.poe-opt-btn').forEach(option => {
            option.classList.toggle('selected', option === b);
            option.setAttribute('aria-pressed', String(option === b));
          });
          syncPoePill();
          showToast('Tahminin kaydedildi — şimdi deneyi çalıştırıp gözlemle!');
        });
        dom.guidePoeOptions.appendChild(b);
      });
    } else {
      dom.guidePoeBox.classList.add('hidden');
    }
  }

  showStudioDialog(dom.simGuideModal);
}

function closeGuideModal() {
  hideStudioDialog(dom.simGuideModal);
  pendingSimToLoad = null;
  pendingSharedExperiment = null;
  resumeGuidedExperiment = false;
  appState.pendingScreen = null;
}

function enterGuidedExperiment(playing) {
  const target = pendingSimToLoad;
  if (!target) return;
  const shared = pendingSharedExperiment;
  const selectedScreen = appState.pendingScreen;
  const resume = resumeGuidedExperiment;
  closeGuideModal();
  closeHomeView();
  if (!resume) {
    loadSimulation(target, { ...shared?.overrides, screen: selectedScreen }, shared?.viewMode);
    if (shared?.mystery) startMysteryMode();
  } else if (selectedScreen) {
    setSimScreen(target, selectedScreen);
  }
  setPlayState(playing);
}

function selectSimulation(sim) {
  if (!sim) return;
  if (typeof sim === 'string') {
    const raw = sim.trim();
    const normalize = (c) => c.replace(/İ/g, 'I').toUpperCase();
    sim = ALL_SIMS.find((s) => s.code === raw || normalize(s.code) === normalize(raw)) || sim;
  }
  if (!sim || typeof sim !== 'object') return;
  document.getElementById('catalogLinkNotice').hidden = true;
  if (appState.muteGuidePopup) {
    closeHomeView();
    loadSimulation(sim);
    setPlayState(false);
  } else {
    openGuideModal(sim);
  }
}

function applyControlValue(sim, c, newVal, reason = c.id) {
  if (sim !== appState.activeSim || Object.is(appState.simState[c.id], newVal)) return;
  appState.simState[c.id] = newVal;
  finishControlChange(sim, [reason]);
}

lab2D.onHandleInput = (applyInput) => {
  const sim = appState.activeSim;
  if (!sim) return;
  const st = appState.simState;
  const before = (sim.controls || []).map(({ id }) => [id, st[id]]);
  handlingStageInput = true;
  try {
    applyInput();
  } finally {
    handlingStageInput = false;
  }
  const changed = before.filter(([id, value]) => !Object.is(st[id], value)).map(([id]) => id);
  if (changed.length) finishControlChange(sim, changed);
  else syncControlsFromState();
};

function finishControlChange(sim, reasons) {
  const st = appState.simState;
  // Restart completed experiments with the newly selected parameters.
  const isFinished = Boolean(st.done || st.landed || st.collided || st.stopped || st.exploded || st.tripped || st.finished);
  if (isFinished && typeof sim.init === 'function') {
    const saved = {};
    (sim.controls || []).forEach((ctrl) => { saved[ctrl.id] = st[ctrl.id]; });
    st.t = 0;
    sim.init(st);
    Object.assign(st, saved);
  }
  if (typeof sim.onControlChange === 'function') {
    for (const reason of reasons) sim.onControlChange(st, reason, appState.playing);
  }
  syncControlsFromState();
}

function buildStageTouchControls(sim) {
  if (!dom.stageTouchControls) return;
  dom.stageTouchControls.innerHTML = '';
  const activeScr = appState.simState ? appState.simState.activeScreen : null;
  const ctrls = (sim.controls || []).filter((c) => {
    if (c.screen && activeScr && activeScr !== 'combined' && c.screen !== activeScr) return false;
    return true;
  }).slice(0, 5);

  ctrls.forEach((c) => {
    const chip = document.createElement('div');
    chip.className = 'touch-chip';
    chip.dataset.touchChip = c.id;
    if (typeof c.visibleWhen === 'function') {
      chip.hidden = !c.visibleWhen(appState.simState);
    }
    const shortLbl = c.shortLabel || c.label.replace(/\s*\([^)]*\)\s*/g, '').slice(0, 14).trim() || c.id;

    if (c.type === 'select') {
      const opts = c.options || [];
      const curOpt = opts.find((o) => String(o.value) === String(appState.simState[c.id])) || opts[0];
      chip.innerHTML = `
        <button type="button" class="touch-chip-body select-mode" data-touch-ctrl="${c.id}" title="Değiştirmek için dokunun">
          <span class="touch-chip-lbl">${formatMathHTML(shortLbl)}:</span>
          <span class="touch-chip-val" data-touch-val="${c.id}">${escapeHTML(curOpt ? curOpt.label : '')}</span>
        </button>
      `;
      const btn = chip.querySelector('button');
      btn.addEventListener('click', () => {
        if (!opts.length) return;
        const idx = opts.findIndex((o) => String(o.value) === String(appState.simState[c.id]));
        const nextOpt = opts[(idx + 1) % opts.length];
        applyControlValue(sim, c, nextOpt.value);
      });
    } else {
      const step = c.step || 1;
      const decimals = String(step).includes('.') ? String(step).split('.')[1].length : 0;
      const clampStep = (v) => {
        const clamped = Math.max(c.min, Math.min(c.max, v));
        const snapped = Math.round((clamped - c.min) / step) * step + c.min;
        return Number(Math.max(c.min, Math.min(c.max, snapped)).toFixed(decimals));
      };

      chip.innerHTML = `
        <button type="button" class="touch-step-btn" data-dir="-1" aria-label="${escapeHTML(c.label)} azalt">−</button>
        <div class="touch-chip-body" data-touch-ctrl="${c.id}" title="Sağa/sola sürükleyerek değiştirin (Çift tık: sıfırla)">
          <span class="touch-chip-lbl">⇄ ${formatMathHTML(shortLbl)}</span>
          <span class="touch-chip-val" data-touch-val="${c.id}">${formatControlValue(appState.simState[c.id], c.unit)}</span>
        </div>
        <button type="button" class="touch-step-btn" data-dir="1" aria-label="${escapeHTML(c.label)} artır">+</button>
      `;

      const [btnDec, body, btnInc] = [chip.children[0], chip.children[1], chip.children[2]];
      btnDec.addEventListener('click', () => applyControlValue(sim, c, clampStep(Number(appState.simState[c.id]) - step)));
      btnInc.addEventListener('click', () => applyControlValue(sim, c, clampStep(Number(appState.simState[c.id]) + step)));

      let dragStartX = 0;
      let dragStartVal = 0;
      let dragging = false;
      body.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        dragging = true;
        dragStartX = e.clientX;
        dragStartVal = Number(appState.simState[c.id]);
        chip.classList.add('scrubbing');
        body.setPointerCapture(e.pointerId);
      });
      body.addEventListener('pointermove', (e) => {
        if (!dragging) return;
        const dx = e.clientX - dragStartX;
        const range = Math.max(1e-6, c.max - c.min);
        const nextVal = clampStep(dragStartVal + (dx / 150) * range);
        if (nextVal !== appState.simState[c.id]) {
          applyControlValue(sim, c, nextVal);
        }
      });
      const stopDrag = () => {
        dragging = false;
        chip.classList.remove('scrubbing');
      };
      body.addEventListener('pointerup', stopDrag);
      body.addEventListener('pointercancel', stopDrag);
      body.addEventListener('dblclick', () => applyControlValue(sim, c, c.default));
    }
    dom.stageTouchControls.appendChild(chip);
  });
}

function buildControlsUI(sim) {
  dom.controlsList.innerHTML = '';
  const setSliderFill = (inp, val, min, max) => {
    const pct = max > min ? ((val - min) / (max - min)) * 100 : 0;
    inp.style.setProperty('--pct', `${Math.max(0, Math.min(100, pct))}%`);
  };

  const activeScr = appState.simState ? appState.simState.activeScreen : null;
  (sim.controls || []).forEach((c, idx) => {
    if (c.screen && activeScr && activeScr !== 'combined' && c.screen !== activeScr) {
      return;
    }
    const row = document.createElement('div');
    row.className = 'ctrl-row';
    row.dataset.ctrlRow = c.id;
    row.style.setProperty('--i', String(idx));
    if (typeof c.visibleWhen === 'function') {
      row.hidden = !c.visibleWhen(appState.simState);
    }

    if (c.type === 'select') {
      row.innerHTML = `
        <div class="ctrl-top"><span>${formatMathHTML(c.label)}</span></div>
        <select class="ctrl-select" data-ctrl-id="${c.id}" aria-label="${escapeHTML(c.label)}">
          ${(c.options || []).map((o) => `<option value="${o.value}" ${String(o.value) === String(appState.simState[c.id]) ? 'selected' : ''}>${escapeHTML(o.label)}</option>`).join('')}
        </select>
      `;
      const sel = row.querySelector('select');
      sel.addEventListener('change', () => {
        const option = c.options[sel.selectedIndex];
        if (option) applyControlValue(sim, c, option.value);
      });
    } else {
      const val = appState.simState[c.id];
      row.innerHTML = `
        <div class="ctrl-top">
          <span>${formatMathHTML(c.label)}</span>
          <span class="ctrl-val" data-val-for="${c.id}">${formatControlValue(val, c.unit)}</span>
        </div>
        <input type="range" class="ctrl-range" data-ctrl-id="${c.id}" aria-label="${escapeHTML(c.label)}" min="${c.min}" max="${c.max}" step="${c.step}" value="${val}" />
      `;
      const inp = row.querySelector('input');
      setSliderFill(inp, val, c.min, c.max);
      inp.addEventListener('input', () => {
        applyControlValue(sim, c, Number(inp.value));
      });
      inp.addEventListener('dblclick', () => {
        applyControlValue(sim, c, c.default);
      });
    }
    dom.controlsList.appendChild(row);
  });

  // Presets (always re-initialize cleanly with preset values so kinematic/collision sims immediately run!)
  dom.presetsRow.innerHTML = '';
  (sim.presets || []).forEach((pr) => {
    if (pr.screen && activeScr && activeScr !== 'combined' && pr.screen !== activeScr) {
      return;
    }
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'preset-chip';
    b.innerHTML = formatMathHTML(pr.label);
    b.addEventListener('click', () => {
      Object.assign(appState.simState, pr.values);
      appState.simState.t = 0;
      if (typeof sim.init === 'function') {
        sim.init(appState.simState);
        Object.assign(appState.simState, pr.values);
      }
      if (typeof sim.onControlChange === 'function') sim.onControlChange(appState.simState, 'preset');
      syncControlsFromState();
    });
    dom.presetsRow.appendChild(b);
  });

  buildStageTouchControls(sim);
}

function syncControlsFromState(refreshMeasurements = true) {
  const sim = appState.activeSim;
  if (!sim) return;
  (sim.controls || []).forEach((c) => {
    const vis = typeof c.visibleWhen === 'function' ? Boolean(c.visibleWhen(appState.simState)) : true;
    const row = dom.controlsList.querySelector(`[data-ctrl-row="${c.id}"]`);
    if (row) row.hidden = !vis;
    const el = dom.controlsList.querySelector(`[data-ctrl-id="${c.id}"]`);
    if (el) {
      el.value = appState.simState[c.id];
      if (c.type !== 'select' && c.max > c.min) {
        const pct = ((Number(appState.simState[c.id]) - c.min) / (c.max - c.min)) * 100;
        el.style.setProperty('--pct', `${Math.max(0, Math.min(100, pct))}%`);
      }
    }
    const badge = dom.controlsList.querySelector(`[data-val-for="${c.id}"]`);
    if (badge) badge.innerHTML = formatControlValue(appState.simState[c.id], c.unit);

    if (dom.stageTouchControls) {
      const chip = dom.stageTouchControls.querySelector(`[data-touch-chip="${c.id}"]`);
      if (chip) chip.hidden = !vis;
      const tVal = dom.stageTouchControls.querySelector(`[data-touch-val="${c.id}"]`);
      if (tVal) {
        if (appState.mystery && !appState.mystery.solved && appState.mystery.controlId === c.id) {
          tVal.textContent = '???';
        } else if (c.type === 'select') {
          const opt = (c.options || []).find((o) => String(o.value) === String(appState.simState[c.id]));
          tVal.textContent = opt ? opt.label : String(appState.simState[c.id]);
        } else {
          tVal.innerHTML = formatControlValue(appState.simState[c.id], c.unit);
        }
      }
    }
  });
  if (appState.mystery && !appState.mystery.solved) {
    applyMysteryMask(appState.mystery.controlId);
  }
  if (refreshMeasurements) updateMetricsAndPlot();
}

function renderLegend(sim) {
  dom.legendDock.innerHTML = '';
  const activeScr = appState.simState ? appState.simState.activeScreen : null;
  const filtered = (sim.legend || []).filter((item) => {
    if (item.screen && activeScr && activeScr !== 'combined' && item.screen !== activeScr) {
      return false;
    }
    return true;
  });
  if (filtered.length === 0) {
    dom.legendDock.classList.add('hidden');
    return;
  }
  dom.legendDock.classList.remove('hidden');
  filtered.forEach((item) => {
    const pill = document.createElement('div');
    pill.className = 'legend-pill';
    pill.innerHTML = `<span class="legend-dot" style="background:${item.color};color:${item.color}"></span><span>${formatMathHTML(item.label)}</span>`;
    dom.legendDock.appendChild(pill);
  });
}

function renderInquiryModal(sim) {
  dom.modalCode.textContent = sim.outcomeCode || sim.code;
  document.getElementById('poeEvidence').classList.add('hidden');
  dom.modalTitle.innerHTML = formatMathHTML(sim.title);
  dom.modalOutcome.innerHTML = formatMathHTML(sim.outcome || '');
  dom.modalContext.innerHTML = formatMathHTML(sim.context || '');
  dom.modalMisconception.innerHTML = formatMathHTML(sim.misconception || '');
  dom.modalBoundary.innerHTML = formatMathHTML(sim.boundary || '');
  dom.modalSteps.innerHTML = (sim.steps || []).map((s) => `<li>${formatMathHTML(s)}</li>`).join('');

  // Probe
  const p = sim.probe;
  if (p) {
    dom.probeQuestion.innerHTML = formatMathHTML(p.question);
    dom.probeOptions.innerHTML = '';
    dom.probeFeedback.classList.add('hidden');
    (p.options || []).forEach((opt, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'probe-opt-btn';
      btn.innerHTML = `${String.fromCharCode(65 + idx)}) ${formatMathHTML(opt)}`;
      btn.addEventListener('click', () => {
        const allBtns = dom.probeOptions.querySelectorAll('.probe-opt-btn');
        allBtns.forEach((b, bi) => {
          b.classList.remove('correct', 'wrong');
          if (bi === p.correct) b.classList.add('correct');
          else if (bi === idx) b.classList.add('wrong');
        });
        dom.probeFeedback.classList.remove('hidden');
        dom.probeFeedback.innerHTML = (idx === p.correct ? '✓ Doğru! ' : '✕ Tekrar değerlendir: ') + formatMathHTML(p.explanation || '');
      });
      dom.probeOptions.appendChild(btn);
    });
  }
}

function measurementSchema(m) {
  return JSON.stringify([appState.activeSim.code, appState.simState.activeScreen,
    m.headers, m.plot?.title, m.plot?.xLabel, m.plot?.yLabel]);
}

function useMeasurementGroup(m) {
  const key = measurementSchema(m);
  if (appState.measurementKey === key) return false;
  if (!appState.measurementGroups.has(key)) {
    appState.measurementGroups.set(key, { rows: [], points: [] });
  }
  const group = appState.measurementGroups.get(key);
  appState.measurementKey = key;
  appState.recordedRows = group.rows;
  appState.recordedPlotPts = group.points;
  appState.timeSeries = [];
  return true;
}

function renderDataTable(m = appState.activeSim?.measure(appState.simState)) {
  if (!m) return;
  useMeasurementGroup(m);
  dom.dataTableHead.innerHTML = `<tr>${(m.headers || []).map((h) => `<th scope="col">${formatMathHTML(h)}</th>`).join('')}</tr>`;
  dom.dataTableBody.innerHTML = appState.recordedRows
    .map((r) => `<tr>${r.map((v) => `<td>${formatMathHTML(v)}</td>`).join('')}</tr>`)
    .join('');
  if (dom.dataEmptyState) {
    dom.dataEmptyState.classList.toggle('hidden', appState.recordedRows.length > 0);
  }
  const reg = computeCurveFit(appState.recordedPlotPts, appState.fitMode);
  appState.recordedFit = reg;
  if (dom.regressionSummary || dom.modelDiscoveryStrip) {
    if (reg) {
      const pct = Math.round(reg.r2 * 100);
      const pattern = reg.patternName || reg.label || 'Örüntü';
      if (dom.regressionSummary) {
        dom.regressionSummary.classList.remove('hidden');
        dom.regressionSummary.innerHTML = `
          <span>Veriye uydurulan model (n=${reg.n}):</span>
          <strong>${escapeHTML(pattern)}</strong>
          <span>Uyum: <strong>%${pct}</strong></span>
          <span class="muted-note">${escapeHTML(reg.hint || '')}</span>
        `;
      }
      if (dom.modelDiscoveryStrip) {
        dom.modelDiscoveryStrip.classList.remove('hidden');
        dom.modelDiscoveryStrip.innerHTML = `<strong>${escapeHTML(pattern)}</strong> (%${pct} uyum) — ${escapeHTML(reg.hint || '')}`;
      }
    } else {
      if (dom.regressionSummary) dom.regressionSummary.classList.add('hidden');
      if (dom.modelDiscoveryStrip) dom.modelDiscoveryStrip.classList.add('hidden');
    }
  }
  const rowCount = appState.recordedRows.length;
  dom.recordCountBadge.textContent = String(rowCount);
  dom.btnExportCSV.disabled = dom.btnClearData.disabled = rowCount === 0;
}

function appendMeasurement(m) {
  if (!Array.isArray(m.headers) || !m.headers.length || !Array.isArray(m.row) || m.row.length !== m.headers.length) return;
  appState.recordedRows.push(m.row.map(cell => String(cell ?? '—')));
  const point = m.plot?.point;
  if (point && Number.isFinite(point.x) && Number.isFinite(point.y)) {
    appState.recordedPlotPts.push({ x: point.x, y: point.y });
  }
}

function recordCurrentMeasurement() {
  const sim = appState.activeSim;
  if (!sim) return;
  const m = sim.measure(appState.simState);
  useMeasurementGroup(m);
  appendMeasurement(m);
  socraticMissionsCtrl?.checkMissionLive(m);
  renderDataTable(m);
  updateMetricsAndPlot(m);
  return m;
}

function autoSweepMeasurements() {
  const sim = appState.activeSim;
  if (!sim) return;
  const live = appState.simState;
  const baseline = sim.measure(live);
  const sliders = sim.controls.filter((c) => c.type !== 'select' &&
    (!c.screen || c.screen === live.activeScreen || live.activeScreen === 'combined') &&
    !(appState.mystery && !appState.mystery.solved && appState.mystery.controlId === c.id));
  if (!baseline.plot || !sliders.length) return;

  const schema = measurementSchema(baseline);
  const { syncUI, ...state } = live;
  const sample = (control, value) => {
    const copy = structuredClone(state);
    copy[control.id] = value;
    sim.onControlChange?.(copy, control.id);
    return sim.measure(copy);
  };
  for (const slider of sliders) {
    const steps = Math.floor((slider.max - slider.min) / slider.step + 1e-8);
    const values = [...new Set(Array.from({ length: 5 }, (_, index) =>
      Number((slider.min + Math.round(steps * index / 4) * slider.step).toPrecision(12))
    ))];
    const samples = values.map((value) => sample(slider, value)).filter((m) =>
      measurementSchema(m) === schema && Number.isFinite(m.plot?.point?.x) &&
      Number.isFinite(m.plot.point?.y)
    );
    if (new Set(samples.map((m) => m.plot.point.x)).size < 2) continue;
    useMeasurementGroup(baseline);
    samples.forEach(appendMeasurement);
    renderDataTable(baseline);
    updateMetricsAndPlot(baseline);
    showToast(`${samples.length} ölçüm kaydedildi · ${slider.label}`);
    return;
  }
  showToast('Bu grafiğin yatay ekseni sürgülerle değişmiyor. Deneyi çalıştırıp ölçüm alın.');
}

function exportCSV() {
  const sim = appState.activeSim;
  if (!sim) return;
  const m = sim.measure(appState.simState);
  useMeasurementGroup(m);
  if (!appState.recordedRows.length) return;
  const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const lines = [
    (m.headers || []).map(esc).join(','),
    ...appState.recordedRows.map((r) => r.map(esc).join(','))
  ];
  const blob = new Blob(['\uFEFF' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  const screen = appState.simState.activeScreen;
  a.download = `${sim.code}${screen ? '_' + screen : ''}_veriler.csv`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

function syncPoePill() {
  if (!dom.btnPoeCompare) return;
  const sim = appState.activeSim;
  const hasPred = Boolean(sim && appState.poePredictions[sim.code] !== undefined);
  dom.btnPoeCompare.classList.toggle('hidden', !hasPred);
}

function applyMysteryMask(controlId) {
  if (dom.controlsList) {
    dom.controlsList.querySelectorAll('.ctrl-row').forEach((row) => {
      const inp = row.querySelector('[data-ctrl-id]');
      const isTarget = Boolean(controlId && inp && inp.dataset.ctrlId === controlId);
      row.classList.toggle('control-masked', isTarget);
      if (isTarget) {
        const valEl = row.querySelector('[data-val-for]');
        if (valEl) valEl.textContent = '??? (Gizli X)';
      }
    });
  }
  if (dom.stageTouchControls) {
    dom.stageTouchControls.querySelectorAll('.touch-chip').forEach((chip) => {
      const btn = chip.querySelector('[data-touch-ctrl]');
      const isTarget = Boolean(controlId && btn && btn.dataset.touchCtrl === controlId);
      chip.style.opacity = isTarget ? '0.45' : '';
      chip.style.pointerEvents = isTarget ? 'none' : '';
    });
  }
}

function stopMysteryMode() {
  appState.mystery = null;
  applyMysteryMask(null);
  if (dom.mysteryBody) dom.mysteryBody.classList.add('hidden');
  if (dom.mysteryFeedback) dom.mysteryFeedback.classList.add('hidden');
  if (dom.btnToggleMystery) {
    dom.btnToggleMystery.textContent = 'Başlat';
    dom.btnToggleMystery.setAttribute('aria-pressed', 'false');
    dom.btnToggleMystery.classList.remove('active');
  }
}

function startMysteryMode() {
  const sim = appState.activeSim;
  if (!sim) return;
  const challenge = createMysteryChallenge(sim, appState.simState);
  if (!challenge) {
    showToast('Bu deneyde gizlenebilir parametre yok');
    return;
  }
  appState.mystery = challenge;
  if (typeof sim.onControlChange === 'function') {
    sim.onControlChange(appState.simState, challenge.controlId);
  }
  if (dom.mysteryPrompt) dom.mysteryPrompt.textContent = challenge.prompt;
  if (dom.mysteryInputWrap) {
    if (challenge.isSelect) {
      dom.mysteryInputWrap.innerHTML = `<select aria-label="Gizli numune tahmini">${challenge.options.map((o) => `<option value="${escapeHTML(o.value)}">${escapeHTML(o.label)}</option>`).join('')}</select>`;
    } else {
      dom.mysteryInputWrap.innerHTML = `<input type="number" step="any" placeholder="Tahminin (${challenge.min}–${challenge.max})" aria-label="Gizli değer tahmini" />${challenge.unit ? `<span class="mystery-unit-tag">${escapeHTML(challenge.unit)}</span>` : ''}`;
    }
  }
  if (dom.mysteryBody) dom.mysteryBody.classList.remove('hidden');
  if (dom.mysteryFeedback) dom.mysteryFeedback.classList.add('hidden');
  if (dom.btnToggleMystery) {
    dom.btnToggleMystery.textContent = 'Bitir';
    dom.btnToggleMystery.setAttribute('aria-pressed', 'true');
    dom.btnToggleMystery.classList.add('active');
  }
  syncControlsFromState();
  applyMysteryMask(challenge.controlId);
  updateMetricsAndPlot();
  showToast(`Gizli Madde X aktif — "${challenge.label}" değerini ölçümlerden bul!`);
}

function clearGhostOverlay() {
  appState.ghostActive = false;
  appState.ghostCurve = null;
  appState.ghostMetrics = null;
  appState.strobeActive = false;
  appState.strobeLastT = -999;
  appState.strobeCount = 0;
  if (dom.ghostCanvas) {
    dom.ghostCanvas.classList.add('hidden');
    const gctx = dom.ghostCanvas.getContext('2d');
    if (gctx) gctx.clearRect(0, 0, dom.ghostCanvas.width, dom.ghostCanvas.height);
  }
  if (dom.btnGhostTrace) {
    dom.btnGhostTrace.classList.remove('active');
    dom.btnGhostTrace.setAttribute('aria-pressed', 'false');
  }
  if (dom.btnStrobeTrace) {
    dom.btnStrobeTrace.classList.remove('active');
    dom.btnStrobeTrace.setAttribute('aria-pressed', 'false');
  }
}

function captureStrobeFrame() {
  if (!appState.strobeActive || !dom.ghostCanvas || !dom.canvas2D) return;
  const tNow = appState.simState.t || 0;
  if (tNow < appState.strobeLastT) {
    // Simulation reset -> clear strobe buffer
    appState.strobeLastT = -999;
    appState.strobeCount = 0;
    const gctx = dom.ghostCanvas.getContext('2d');
    if (gctx) gctx.clearRect(0, 0, dom.ghostCanvas.width, dom.ghostCanvas.height);
  }
  if (tNow - appState.strobeLastT < 0.20) return;
  if (dom.ghostCanvas.width !== dom.canvas2D.width || dom.ghostCanvas.height !== dom.canvas2D.height) {
    dom.ghostCanvas.width = dom.canvas2D.width;
    dom.ghostCanvas.height = dom.canvas2D.height;
  }
  const gctx = dom.ghostCanvas.getContext('2d');
  if (!gctx) return;
  if (appState.strobeCount >= 12) {
    gctx.clearRect(0, 0, dom.ghostCanvas.width, dom.ghostCanvas.height);
    appState.strobeCount = 0;
  }
  gctx.save();
  gctx.globalAlpha = 0.24;
  gctx.drawImage(dom.canvas2D, 0, 0);
  gctx.restore();
  dom.ghostCanvas.classList.remove('hidden');
  appState.strobeLastT = tNow;
  appState.strobeCount++;
}

function buildScreenTabsUI(sim) {
  if (!dom.simScreenTabs) return;
  document.body.classList.toggle('has-screen-tabs', Boolean(sim?.screens?.length));
  if (!sim?.screens?.length) {
    dom.simScreenTabs.classList.add('hidden');
    dom.simScreenTabs.innerHTML = '';
    return;
  }
  dom.simScreenTabs.classList.remove('hidden');
  dom.simScreenTabs.innerHTML = '';
  const currentScreen = appState.simState ? (appState.simState.activeScreen || sim.screens[0].id) : sim.screens[0].id;

  sim.screens.forEach((scr, idx) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `screen-tab-btn ${scr.id === currentScreen ? 'active' : ''}`;
    btn.setAttribute('data-screen-id', scr.id);
    btn.setAttribute('role', 'tab');
    btn.setAttribute('aria-selected', String(scr.id === currentScreen));
    btn.setAttribute('title', `${scr.label} [${idx + 1}]`);
    btn.innerHTML = `<span class="screen-tab-icon">${scr.icon || '🔬'}</span> <span>${escapeHTML(scr.label)}</span>`;
    btn.addEventListener('click', () => {
      setSimScreen(sim, scr.id);
    });
    dom.simScreenTabs.appendChild(btn);
  });
}

function setSimScreen(sim, screenId) {
  if (appState.activeSim !== sim || !sim.screens?.some(({ id }) => id === screenId)) return;
  if (appState.simState.activeScreen === screenId) return;
  appState.simState.activeScreen = screenId;
  clearGhostOverlay();
  if (dom.simScreenTabs) {
    dom.simScreenTabs.querySelectorAll('.screen-tab-btn').forEach((b) => {
      const isAct = b.getAttribute('data-screen-id') === screenId;
      b.classList.toggle('active', isAct);
      b.setAttribute('aria-selected', String(isAct));
    });
  }
  buildControlsUI(sim);
  renderLegend(sim);
  appState.timeSeries = [];
  updateMetricsAndPlot();
  handleResize();
}

function loadSimulation(sim, urlOverrides = null, viewMode = null) {
  if (!sim) return;
  if (!dom.homeView || dom.homeView.classList.contains('hidden')) {
    recordVisitedSimulation(sim.code);
  }
  setPlayState(false, false);
  steppedFrameDuration = 0;
  appState.activeSim = sim;
  ekinFizCompanion?.setSimulation(sim);
  appState.measurementKey = '';
  appState.recordedRows = [];
  appState.recordedPlotPts = [];
  appState.timeSeries = [];
  appState.telemetrySchemaKey = '';
  appState.telemetryNodes = [];
  clearGhostOverlay();
  lab2D.resetView();

  const st = {
    t: 0,
    syncUI: () => {
      if (!handlingStageInput) syncControlsFromState(!steppingPhysics);
    }
  };
  if (sim.screens && sim.screens.length > 0) {
    const screen = urlOverrides?.screen || urlOverrides?.activeScreen;
    st.activeScreen = sim.screens.find((item) => item.id === screen)?.id || sim.screens[0].id;
  }
  (sim.controls || []).forEach((c) => {
    let val = c.default;
    const override = urlOverrides?.[c.id];
    if (override !== undefined && String(override).trim() !== '') {
      if (c.type === 'select') {
        val = c.options.find((option) => String(option.value) === String(override))?.value ?? c.default;
      } else if (Number.isFinite(Number(override))) {
        val = Math.min(c.max, Math.max(c.min, Number(override)));
      }
    }
    st[c.id] = val;
  });
  if (typeof sim.init === 'function') sim.init(st);
  appState.simState = st;

  dom.activeCodePill.textContent = sim.outcomeCode || sim.code;
  dom.activeTitlePill.innerHTML = formatMathHTML(sim.title);
  dom.btnOpenCatalog.setAttribute('aria-label', `Deney listesi. Seçili deney: ${sim.title}`);
  if (dom.skillBadge) {
    dom.skillBadge.textContent = sim.skill || sim.theme || '';
    dom.skillBadge.title = sim.theme ? `${sim.theme}${sim.skill ? ' · ' + sim.skill : ''}` : '';
  }
  const enrichEl = document.getElementById('enrichmentBadge');
  if (enrichEl) {
    enrichEl.textContent = sim.enrichmentBadge || '';
    enrichEl.classList.toggle('hidden', !sim.enrichmentBadge);
  }
  voiceNarrator?.stop?.();
  announceA11y(`${sim.code} ${sim.title} yüklendi`);

  const has2D = typeof sim.render2D === 'function';
  const has3D = Boolean(vp3D.simRoot) && (typeof sim.setup3D === 'function' || typeof sim.render3D === 'function');
  const defaultMode = (sim.mode === '3d' && has3D) ? '3d' : (has2D ? '2d' : '3d');

  if (dom.viewModeSwitch) {
    dom.viewModeSwitch.classList.toggle('hidden', !(has2D && has3D));
  }
  applyViewMode(sim, viewMode || defaultMode);

  buildScreenTabsUI(sim);
  buildControlsUI(sim);
  stopMysteryMode();
  syncPoePill();
  renderLegend(sim);
  renderInquiryModal(sim);
  renderDataTable();
  appState._catalogRendered = false;
  syncBookmarkUI();
  updateMetricsAndPlot();
  handleResize();
}

function applyViewMode(sim, mode) {
  if (!sim) return;
  const has2D = typeof sim.render2D === 'function';
  const has3D = Boolean(vp3D.simRoot) && (typeof sim.setup3D === 'function' || typeof sim.render3D === 'function');
  let targetMode = '2d';
  if (mode === 'split' && has2D && has3D) targetMode = 'split';
  else if (mode === '3d' && has3D) targetMode = '3d';
  else if (!has2D && has3D) targetMode = '3d';
  appState.viewMode = targetMode;
  document.body.dataset.viewMode = targetMode;
  const zoomTitle = {
    '2d': 'Yakınlaştırmayı sıfırla',
    '3d': '3B kamera açısını sıfırla',
    split: '2B ve 3B görünümünü sıfırla'
  }[targetMode];
  dom.btnResetZoom.textContent = targetMode === '2d' ? `${Math.round(lab2D.zoom * 100)}%` : '↺';
  dom.btnResetZoom.title = zoomTitle;
  dom.btnResetZoom.setAttribute('aria-label', zoomTitle);

  const is2DVisible = targetMode === '2d' || targetMode === 'split';
  if (!is2DVisible) dom.ghostCanvas.classList.add('hidden');
  const is3DVisible = targetMode === '3d' || targetMode === 'split';
  const stageRoot = document.getElementById('stageRoot');
  if (stageRoot) stageRoot.classList.toggle('split-view', targetMode === 'split');

  dom.canvas2D.classList.toggle('active', is2DVisible);
  dom.viewport3D.classList.toggle('active', is3DVisible);

  if (dom.viewModeBtns) {
    dom.viewModeBtns.forEach((btn) => {
      const act = btn.dataset.view === targetMode;
      btn.classList.toggle('active', act);
      btn.setAttribute('aria-pressed', String(act));
    });
  }

  if (!is3DVisible) vp3D.onHandleHover?.(null);
  if (rigState && rigState !== appState.simState) {
    vp3D.clear();
    appState.ctx3D = null;
    rigState = null;
  }
  if (is3DVisible && vp3D.simRoot && !rigState) {
    appState.ctx3D = sim.setup3D?.(vp3D, appState.simState) || {};
    vp3D.mountBenchControls3D?.(sim, appState.simState);
    rigState = appState.simState;
  }
  probe3DCtrl?.refresh?.();
  handleResize();
  requestRender(2);
}

function normalizeMetricItems(m) {
  if (Array.isArray(m.metrics) && m.metrics.length > 0) {
    return m.metrics.map((it) => ({
      label: String(it.label ?? ''),
      value: String(it.value ?? '—'),
      unit: String(it.unit ?? '')
    }));
  }
  if (Array.isArray(m.headers) && Array.isArray(m.row) && m.headers.length > 0) {
    return m.headers.map((h, i) => ({
      label: String(h ?? ''),
      value: String(m.row[i] ?? '—'),
      unit: ''
    }));
  }
  return [];
}

function getVisibleMetricItems(m) {
  let items = normalizeMetricItems(m);
  if (appState.mystery && !appState.mystery.solved && items.length > 0) {
    const mys = appState.mystery;
    const keyWord = String(mys.label || '').replace(/\([^)]*\)/g, '').trim().split(/\s+/)[0].toLocaleLowerCase('tr-TR');
    const secretMap = {
      'yay': ['yay sabiti', 'seçili yay'],
      'R': ['direnç'],
      'mass': ['kütle'],
      'rhoObj': ['özkütle', 'cisim özkütlesi'],
      'muS': ['statik sürtünme', 'statik eşik'],
      'Ns': ['ikincil sarım', 'sekonder'],
      'n2': ['kırılma indisi', 'ortam 2'],
      'metal': ['eşik', 'w₀', 'w0', 'metal']
    };
    const needles = secretMap[mys.controlId] || (keyWord.length >= 3 ? [keyWord] : []);
    items = items.map((it) => {
      const lbl = String(it.label || '').toLocaleLowerCase('tr-TR');
      if (needles.some((n) => lbl.includes(n))) {
        return { ...it, value: '??? (Gizli)', unit: '' };
      }
      return it;
    });
  }

  return items;
}

function updateMetricsAndPlot(m, forceTimeSample = false) {
  const sim = appState.activeSim;
  if (!sim || typeof sim.measure !== 'function') return;
  m ??= sim.measure(appState.simState);
  if (useMeasurementGroup(m)) {
    if (appState.ghostActive) clearGhostOverlay();
    renderDataTable(m);
  }
  const items = getVisibleMetricItems(m);
  appState.visibleMetrics = items;
  probe3DCtrl?.refresh?.();

  // Retain measurement elements when their labels are unchanged.
  const schemaKey = `${sim.code}::${items.map((it) => it.label).join('|')}`;
  if (schemaKey !== appState.telemetrySchemaKey) {
    dom.metricsGrid.innerHTML = '';
    appState.telemetryNodes = items.map((it) => {
      const box = document.createElement('div');
      box.className = 'metric-box';

      const lbl = document.createElement('span');
      lbl.className = 'metric-lbl';
      lbl.innerHTML = formatMathHTML(it.label);

      const val = document.createElement('strong');
      val.className = 'metric-val';

      box.appendChild(lbl);
      box.appendChild(val);
      dom.metricsGrid.appendChild(box);
      return { valEl: val, lastKey: null };
    });
    appState.telemetrySchemaKey = schemaKey;
  }

  const deltas = appState.ghostActive ? computeMetricDeltas(items, appState.ghostMetrics) : null;
  for (let i = 0; i < items.length; i++) {
    const it = items[i];
    const node = appState.telemetryNodes[i];
    if (!node) continue;
    const dObj = deltas ? deltas[i] : null;
    const deltaHTML = dObj ? `<span class="metric-delta ${dObj.sign > 0 ? 'pos' : (dObj.sign < 0 ? 'neg' : '')}">${escapeHTML(dObj.text)}</span>` : '';
    const valKey = `${it.value}\u0000${it.unit}\u0000${dObj ? dObj.text : ''}`;
    if (valKey !== node.lastKey) {
      node.valEl.innerHTML = `${formatMathHTML(it.value)}${it.unit ? ` <span class="metric-unit">${formatMathHTML(it.unit)}</span>` : ''}${deltaHTML}`;
      node.lastKey = valKey;
    }
  }

  const hasPlot = Boolean(m.plot);
  if (dom.graphEmpty.hidden !== hasPlot) {
    dom.graphEmpty.hidden = hasPlot;
    dom.scopeCanvas.closest('.graph-frame').hidden = !hasPlot;
    const modeSelector = dom.graphEmpty.parentElement.querySelector('.graph-mode-seg');
    modeSelector.hidden = !hasPlot;
    document.getElementById('simGraphHeading').textContent = hasPlot ? 'Canlı grafik' : 'Veri tablosu';
    document.getElementById('graphButtonLabel').textContent = hasPlot ? 'Grafik' : 'Veriler';
  }
  if (m.plot) {
    const y = Number.isFinite(m.plot.point?.y) ? m.plot.point.y : NaN;
    const tNow = appState.simState.t || 0;
    let last = appState.timeSeries.at(-1);
    if (last && tNow < last.t) {
      appState.timeSeries = [];
      last = null;
    }
    const shouldSample = !last || (tNow === last.t
      ? !Object.is(last.y, y)
      : forceTimeSample || !appState.playing || tNow - last.t >= 0.04 ||
        Number.isFinite(y) !== Number.isFinite(last.y));
    if (shouldSample) {
      appState.timeSeries.push({ t: tNow, y });
      if (appState.timeSeries.length > 260) appState.timeSeries.shift();
    }
    renderMeasurementGraph(dom.scopeCanvas, m.plot, appState.theme);
  } else if (dom.scopeCanvas) {
    dom.scopeCanvas.getContext('2d').clearRect(0, 0, dom.scopeCanvas.width, dom.scopeCanvas.height);
  }
  requestRender(1);
  audioEngine.update(sim, appState.simState, m, appState.playing);
  labAudioFx.syncSimulationAudio(sim, appState.simState, appState.playing);
  return m;
}

function renderMeasurementGraph(canvas, plot, theme, dimensions = {}) {
  if (appState.graphMode === 'time') {
    drawTimeSeriesOscilloscope(canvas, appState.timeSeries, plot.timeLabel || plot.yLabel || 'Değişken', theme, dimensions);
  } else {
    drawOscilloscope(canvas, plot, theme, appState.recordedPlotPts, {
      ...dimensions,
      fit: appState.recordedFit,
      ghostCurve: appState.ghostActive ? appState.ghostCurve : null
    });
  }
}

function getExperimentReportData() {
  const { activeSim: sim, simState: state, viewMode } = appState;
  if (!sim) return null;
  const measurement = updateMetricsAndPlot(undefined, true);
  if (!measurement) return null;
  const stageImg = captureStageDataUrl();
  let scopeImg = '';
  if (measurement.plot) {
    const graph = document.createElement('canvas');
    renderMeasurementGraph(graph, measurement.plot, 'daylight', { width: 640, height: 352, dpr: 2 });
    scopeImg = graph.toDataURL('image/png');
  }
  return {
    sim, stageImg, scopeImg,
    modeLabel: { '2d': '2B', '3d': '3B', split: '2B+3B' }[viewMode],
    screenLabel: sim.screens?.find(screen => screen.id === state.activeScreen)?.label,
    time: state.t,
    graphLabel: appState.graphMode === 'time' ? 'Zaman grafiği' : 'Model grafiği',
    graphTitle: appState.graphMode === 'time' ? (measurement.plot?.timeLabel || measurement.plot?.yLabel) : measurement.plot?.title,
    metrics: appState.visibleMetrics,
    headers: measurement.headers || [],
    rows: appState.recordedRows
  };
}

function stepPhysics(dt) {
  const sim = appState.activeSim;
  if (!sim) return;
  const effDt = Math.min(0.05, dt) * appState.speed;
  if (appState.swRunning) appState.swElapsed += effDt;
  const steps = Math.max(1, Math.ceil(effDt * 60));
  const subDt = effDt / steps;
  steppingPhysics = true;
  try {
    for (let i = 0; i < steps; i++) {
      appState.simState.t += subDt;
      sim.update?.(appState.simState, subDt);
      if (appState.simState.finished) break;
    }
  } finally {
    steppingPhysics = false;
  }
  if (appState.simState.finished && appState.playing) {
    setPlayState(false, false);
  }
  return effDt;
}

function animationLoop(ts) {
  const dt = appState.lastFrameTime ? (ts - appState.lastFrameTime) / 1000 : 0.016;
  appState.lastFrameTime = ts;

  const homeOpen = dom.homeView && !dom.homeView.classList.contains('hidden');
  const sim = appState.activeSim;
  if (!sim || homeOpen || (!appState.playing && appState.renderDirtyFrames <= 0)) {
    appState._loopRunning = false;
    return;
  }

  if (appState.renderDirtyFrames > 0) {
    appState.renderDirtyFrames -= 1;
  }

  const frameDuration = steppedFrameDuration + (appState.playing ? stepPhysics(dt) : 0);
  steppedFrameDuration = 0;
  renderExperimentFrame(sim, frameDuration);
  if (appState.playing && appState.strobeActive && appState.viewMode !== '3d') captureStrobeFrame();

  // Throttle DOM telemetry, stopwatch & oscilloscope updates to ~14Hz (70ms) during playback.
  if (appState.playing && (!appState._lastScopeTs || ts - appState._lastScopeTs >= 70)) {
    appState._lastScopeTs = ts;
    refreshFrameMeasurements();
  }

  if (appState.playing || appState.renderDirtyFrames > 0) {
    requestAnimationFrame(animationLoop);
  } else {
    appState._loopRunning = false;
  }
}

function refreshFrameMeasurements() {
  if (appState.swRunning && dom.stopwatchDisplay) {
    dom.stopwatchDisplay.textContent = `${appState.swElapsed.toFixed(2).padStart(5, '0')} s`;
  }
  updateMetricsAndPlot(undefined, !appState.playing);
}

function renderExperimentFrame(sim, dt = 0) {
  const show2D = appState.viewMode === '2d' || appState.viewMode === 'split';
  const show3D = appState.viewMode === '3d' || appState.viewMode === 'split';

  if (show3D && vp3D.simRoot) {
    if (typeof sim.update3D === 'function') {
      sim.update3D(vp3D, appState.ctx3D, appState.simState, dt);
    } else if (typeof sim.render3D === 'function') {
      sim.render3D(vp3D, appState.simState, appState.ctx3D, dt);
    }
    vp3D.syncBenchControls3D?.(appState.simState);
    vp3D.render();
  }
  if (show2D) {
    lab2D.beginFrame();
    if (typeof sim.render2D === 'function') {
      sim.render2D(lab2D, appState.simState);
    }
    if (appState.sensorProbe.active) {
      drawVirtualSensorProbe(lab2D, appState.sensorProbe, appState.visibleMetrics?.[0]);
    }
    lab2D.endFrame();
  }
}

function captureStageDataUrl() {
  const sim = appState.activeSim;
  if (!sim) return '';
  try {
    renderExperimentFrame(sim, steppedFrameDuration);
    steppedFrameDuration = 0;
    const canvas2D = dom.canvas2D;
    const canvas3D = vp3D.renderer?.domElement;
    if (appState.viewMode === '3d') return canvas3D?.toDataURL('image/png') || '';
    if (appState.viewMode !== 'split' || !canvas3D) return canvas2D.toDataURL('image/png');

    const rect2D = canvas2D.getBoundingClientRect();
    const rect3D = dom.viewport3D.getBoundingClientRect();
    const ratio = canvas2D.width / rect2D.width;
    const x3D = Math.round((rect3D.left - rect2D.left) * ratio);
    const y3D = Math.round((rect3D.top - rect2D.top) * ratio);
    const width3D = Math.round(rect3D.width * ratio);
    const height3D = Math.round(rect3D.height * ratio);
    const out = document.createElement('canvas');
    out.width = Math.max(canvas2D.width, x3D + width3D);
    out.height = Math.max(canvas2D.height, y3D + height3D);
    const ctx = out.getContext('2d');
    ctx.fillStyle = getComputedStyle(document.documentElement).getPropertyValue('--bg-canvas').trim() || '#090d16';
    ctx.fillRect(0, 0, out.width, out.height);
    ctx.drawImage(canvas2D, 0, 0);
    ctx.drawImage(canvas3D, x3D, y3D, width3D, height3D);
    return out.toDataURL('image/png');
  } catch (_) {
    return '';
  }
}

const stageBottomBars = [
  document.querySelector('.transport-bar'),
  dom.stageTouchControls,
  document.getElementById('stopwatchHud')
];
let usingCompactViewport = null;
let usingShortViewport = false;
let geometryKey = '';

function setInspectorGraphOnly(on) {
  dom.controlCard.classList.toggle('graph-only', on);
  document.getElementById('btnGraphParameters').hidden = !on;
  const label = on ? 'Parametreleri göster' : 'Kontrolleri aç veya kapat';
  dom.btnReopenControls.setAttribute('aria-label', label);
  dom.btnReopenControls.title = label;
}

function setInspectorOpen(open) {
  dom.controlCard.classList.toggle('collapsed', !open);
  dom.controlCard.inert = !open;
  dom.btnReopenControls.classList.toggle('active', open);
  dom.btnReopenControls.setAttribute('aria-expanded', String(open));
}

function handleResize() {
  const stage = document.getElementById('stageRoot');
  const w = stage.clientWidth || window.innerWidth;
  const h = stage.clientHeight || window.innerHeight;
  const compact = w <= 900;
  const bottomInspector = compact && h > 520;
  if (usingCompactViewport !== compact) {
    setInspectorGraphOnly(false);
    setInspectorOpen(!compact);
    usingCompactViewport = compact;
  }
  if (h <= 520 && !usingShortViewport) {
    dom.telemetryHud.classList.add('collapsed');
    dom.btnToggleTelemetry.setAttribute('aria-expanded', 'false');
  }
  usingShortViewport = h <= 520;

  const focus = document.body.classList.contains('focus-mode');
  const inspectorOpen = !focus && !dom.controlCard.classList.contains('collapsed');
  const ctrlCount = appState.activeSim?.controls?.length || 0;
  document.body.classList.toggle('inspector-closed', !inspectorOpen);
  document.body.classList.toggle('compact-inspector', h <= 820 || ctrlCount >= 5 || compact);

  const visibleBox = (el) => el?.offsetHeight ? el.getBoundingClientRect() : null;
  const topbar = visibleBox(document.querySelector('.app-topbar'));
  const tabs = visibleBox(dom.simScreenTabs);
  const top = Math.ceil(Math.max(
    topbar?.bottom || 0,
    tabs?.bottom || 0,
    focus ? 0 : visibleBox(dom.telemetryHud)?.bottom || 0,
    focus ? 0 : visibleBox(dom.legendDock)?.bottom || 0
  ) + 8);
  const barsTop = stageBottomBars.reduce((topmost, el) => {
    if (focus && el === dom.stageTouchControls) return topmost;
    return Math.min(topmost, visibleBox(el)?.top ?? h);
  }, h);
  const inspector = visibleBox(dom.controlCard);
  const bottom = Math.ceil(h - Math.min(barsTop, inspectorOpen && bottomInspector && inspector
    ? h - (dom.controlCard.offsetHeight + parseFloat(getComputedStyle(dom.controlCard).bottom))
    : h) + 8);
  const left = focus ? 16 : (w <= 768 ? 54 : 64);
  const right = inspectorOpen && !bottomInspector ? dom.controlCard.offsetWidth + 12 : 12;
  const split = appState.viewMode === 'split';
  let pane2D = { x: 0, y: 0, width: w, height: h };
  let pane3D = pane2D;
  let insets = { top, bottom, left, right };
  if (split) {
    const stacked = w <= 640 && h > w;
    const gap = 8;
    const width = Math.max(2, w - left - right);
    const height = Math.max(2, h - top - bottom);
    const firstWidth = stacked ? width : Math.max(1, Math.floor((width - gap) / 2));
    const firstHeight = stacked ? Math.max(1, Math.floor((height - gap) / 2)) : height;
    pane2D = { x: left, y: top, width: firstWidth, height: firstHeight };
    pane3D = {
      x: left + (stacked ? 0 : firstWidth + gap),
      y: top + (stacked ? firstHeight + gap : 0),
      width: stacked ? width : Math.max(1, width - firstWidth - gap),
      height: stacked ? Math.max(1, height - firstHeight - gap) : height
    };
    insets = { top: 27, bottom: 6, left: 6, right: 6 };
  }
  const nextKey = [w, h, split, ...Object.values(pane2D), ...Object.values(pane3D),
    top, bottom, left, right, window.devicePixelRatio].join('|');

  if (nextKey !== geometryKey) {
    geometryKey = nextKey;
    if (split) {
      for (const [name, pane] of [['2d', pane2D], ['3d', pane3D]]) {
        for (const [key, value] of Object.entries(pane)) {
          stage.style.setProperty(`--pane-${name}-${key}`, `${value}px`);
        }
      }
      const probe = document.getElementById('probe3DHud');
      probe.style.setProperty('--probe-left', `${pane3D.x + 8}px`);
      probe.style.setProperty('--probe-bottom', `${h - pane3D.y - pane3D.height + 8}px`);
      probe.style.setProperty('--probe-width', `${Math.max(1, pane3D.width - 16)}px`);
    }
    const bufferChanged = lab2D.resize(pane2D.width, pane2D.height);
    lab2D.insets = insets;
    if (bufferChanged) {
      dom.ghostCanvas.classList.add('hidden');
      dom.ghostCanvas.width = dom.canvas2D.width;
      dom.ghostCanvas.height = dom.canvas2D.height;
      appState.strobeCount = 0;
    }
    if (w !== annotationLayer.width || h !== annotationLayer.height) annotationLayer.resize(w, h);
    requestRender(2);
  }
  if (appState.viewMode !== '2d' && vp3D.resize(pane3D.width, pane3D.height, insets)) requestRender(2);
}

const dialogOpeners = new Map();

function dialogControls(dialog) {
  return [...dialog.querySelectorAll('button, input, select, textarea, a[href], summary, [tabindex]')]
    .filter(element => element.tabIndex >= 0 && !element.disabled && element.getClientRects().length > 0
      && getComputedStyle(element).visibility === 'visible');
}

function showStudioDialog(dialog, preferredFocus) {
  if (!dialogOpeners.has(dialog)) {
    const opener = document.activeElement;
    dialogOpeners.set(dialog, opener?.closest('details.sim-menu')?.querySelector('summary') ?? opener);
  }
  dialog.classList.remove('hidden');
  (preferredFocus ?? dialogControls(dialog)[0])?.focus();
}

function hideStudioDialog(dialog) {
  const opener = dialogOpeners.get(dialog);
  dialogOpeners.delete(dialog);
  dialog.classList.add('hidden');
  if (opener?.getClientRects().length) opener.focus();
}

function activateInquiryTab(tab) {
  dom.modalTabs.forEach(item => {
    const active = tab === item.dataset.tab;
    item.classList.toggle('active', active);
    item.setAttribute('aria-selected', String(active));
    item.tabIndex = active ? 0 : -1;
  });
  dom.modalPanes.forEach(pane => pane.classList.toggle('active', pane.id === `tab-${tab}`));
}

function openInquiryModal(tab) {
  if (tab) activateInquiryTab(tab);
  showStudioDialog(dom.inquiryModal);
}

let sharedDialogSim = null;

function closeQrModal() {
  hideStudioDialog(dom.qrShareModal);
  sharedDialogSim = null;
}

function refreshQrModal() {
  const sim = sharedDialogSim;
  if (!sim) return;
  const active = sim === appState.activeSim;
  const url = encodeSimURL(sim, active ? appState.simState : {}, {
    includeParams: active && dom.qrOptParams.checked,
    viewMode: active ? appState.viewMode : undefined,
    poe: dom.qrOptPoe.checked
  });
  const reachable = /^https?:$/.test(location.protocol)
    && !['localhost', '127.0.0.1', '[::1]'].includes(location.hostname);
  const fits = new TextEncoder().encode(url).length <= MAX_QR_BYTES;
  const hint = document.getElementById('qrShareHint');
  if (!reachable) {
    hint.textContent = 'Bu oturum yalnız bu cihazdan açılır. Sınıf bağlantısı için Fizik-Stüdyo.command dosyasını --lan seçeneğiyle başlatın.';
  } else if (!fits) {
    hint.textContent = 'Bağlantı karekod için uzun. Ayarları kaldırın veya bağlantıyı kopyalayın.';
  } else {
    hint.textContent = 'Aynı bağlantıya erişebilen öğrenciler karekodu okutarak deneyi açabilir.';
  }
  dom.qrSimCode.textContent = sim.outcomeCode || sim.code;
  dom.qrSvgWrap.innerHTML = reachable && fits ? renderQRCodeSVG(url) : '';
  dom.qrUrlInput.value = url;
}

function openShareDialog(sim) {
  if (!sim) return;
  sharedDialogSim = sim;
  dom.qrOptParams.disabled = sim !== appState.activeSim;
  refreshQrModal();
  showStudioDialog(dom.qrShareModal);
}

function openCatalog() {
  if (!appState._catalogRendered) {
    renderCatalog();
    appState._catalogRendered = true;
  }
  dom.catalogBackdrop.classList.remove('hidden');
  dom.btnOpenCatalog.setAttribute('aria-expanded', 'true');
  showStudioDialog(dom.catalogDrawer, dom.catalogSearch);
}

function closeCatalog() {
  hideStudioDialog(dom.catalogDrawer);
  dom.catalogBackdrop.classList.add('hidden');
  dom.btnOpenCatalog.setAttribute('aria-expanded', 'false');
}

function navigateSim(delta) {
  const list = filteredSims();
  if (!list.length) return;
  const idx = list.findIndex((s) => s.code === (appState.activeSim && appState.activeSim.code));
  const next = list[(idx + delta + list.length) % list.length];
  loadSimulation(next);
}

function bindEvents() {
  let _resizeRaf = 0;
  const scheduleLayout = () => {
    if (_resizeRaf) return;
    _resizeRaf = requestAnimationFrame(() => {
      _resizeRaf = 0;
      handleResize();
      updateMetricsAndPlot();
    });
  };
  window.addEventListener('resize', scheduleLayout);
  if (typeof ResizeObserver === 'function') {
    const resizeObserver = new ResizeObserver(scheduleLayout);
    [dom.telemetryHud, dom.simScreenTabs, dom.legendDock, dom.controlCard,
      dom.scopeCanvas, ...stageBottomBars].filter(Boolean).forEach((el) => resizeObserver.observe(el));
  }

  if (dom.btnGoHome) {
    dom.btnGoHome.addEventListener('click', () => {
      setPlayState(false);
      labAudioFx.stopAll();
      openHomeView();
    });
  }

  if (dom.btnOpenGuide) {
    dom.btnOpenGuide.addEventListener('click', () => {
      if (appState.activeSim) openGuideModal(appState.activeSim, null, true);
    });
  }

  if (dom.viewModeBtns) {
    dom.viewModeBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        if (appState.activeSim) {
          applyViewMode(appState.activeSim, btn.dataset.view);
        }
      });
    });
  }

  dom.homeGradeBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      appState.homeGrade = btn.dataset.homeGrade;
      appState.homeTheme = 'all';
      if (appState.homeSearch) {
        appState.homeSearch = '';
        if (dom.homeSearch) dom.homeSearch.value = '';
      }
      syncActiveTextbookUI(appState.homeGrade);
      updateHomeThemeDropdown();
      renderHomeGrid();
    });
  });

  if (dom.homeSearch) {
    const onHomeSearch = debounce(() => {
      appState.homeSearch = dom.homeSearch.value;
      renderHomeGrid();
    }, 120);
    dom.homeSearch.addEventListener('input', onHomeSearch);
  }

  if (dom.homeThemeFilter) {
    dom.homeThemeFilter.addEventListener('change', () => {
      appState.homeTheme = dom.homeThemeFilter.value;
      renderHomeGrid();
    });
  }

  if (dom.btnCloseGuide) {
    dom.btnCloseGuide.addEventListener('click', closeGuideModal);
  }
  if (dom.simGuideModal) {
    dom.simGuideModal.addEventListener('click', (e) => {
      if (e.target === dom.simGuideModal) closeGuideModal();
    });
  }
  if (dom.chkMuteGuide) {
    dom.chkMuteGuide.addEventListener('change', () => {
      appState.muteGuidePopup = dom.chkMuteGuide.checked;
    });
  }
  dom.btnGuideEnter?.addEventListener('click', () => enterGuidedExperiment(false));
  dom.btnGuideStart?.addEventListener('click', () => enterGuidedExperiment(true));

  dom.btnOpenCatalog.addEventListener('click', openCatalog);
  dom.btnCloseCatalog.addEventListener('click', closeCatalog);
  dom.catalogBackdrop.addEventListener('click', closeCatalog);

  const onCatSearch = debounce(() => {
    appState.searchQuery = dom.catalogSearch.value;
    renderCatalog();
  }, 120);
  dom.catalogSearch.addEventListener('input', onCatSearch);
  dom.catalogThemeFilter.addEventListener('change', () => {
    appState.themeFilter = dom.catalogThemeFilter.value;
    renderCatalog();
  });

  dom.gradePills.forEach((btn) => {
    btn.addEventListener('click', () => {
      dom.gradePills.forEach((b) => {
        b.classList.remove('active');
        b.setAttribute('aria-pressed', 'false');
      });
      btn.classList.add('active');
      btn.setAttribute('aria-pressed', 'true');
      appState.gradeFilter = btn.dataset.grade;
      appState.themeFilter = 'all';
      updateThemeDropdown();
      renderCatalog();
      const list = filteredSims();
      if (list.length && (!appState.activeSim || (appState.gradeFilter !== 'all' && String(appState.activeSim.grade) !== appState.gradeFilter))) {
        loadSimulation(list[0]);
      }
    });
  });

  dom.btnPrevSim.addEventListener('click', () => navigateSim(-1));
  dom.btnNextSim.addEventListener('click', () => navigateSim(1));

  dom.btnToggleVectors.addEventListener('click', () => {
    lab2D.showVectors = !lab2D.showVectors;
    dom.btnToggleVectors.classList.toggle('active', lab2D.showVectors);
    dom.btnToggleVectors.setAttribute('aria-pressed', String(lab2D.showVectors));
    requestRender(2);
  });
  dom.btnToggleLabels.addEventListener('click', () => {
    lab2D.showLabels = !lab2D.showLabels;
    dom.btnToggleLabels.classList.toggle('active', lab2D.showLabels);
    dom.btnToggleLabels.setAttribute('aria-pressed', String(lab2D.showLabels));
    requestRender(2);
  });
  dom.btnToggleGrid.addEventListener('click', () => {
    lab2D.showGrid = !lab2D.showGrid;
    dom.btnToggleGrid.classList.toggle('active', lab2D.showGrid);
    dom.btnToggleGrid.setAttribute('aria-pressed', String(lab2D.showGrid));
    requestRender(2);
  });
  dom.btnToggleRuler.addEventListener('click', () => {
    lab2D.showRuler = !lab2D.showRuler;
    dom.btnToggleRuler.classList.toggle('active', lab2D.showRuler);
    dom.btnToggleRuler.setAttribute('aria-pressed', String(lab2D.showRuler));
    requestRender(2);
  });
  dom.btnToggleProtractor.addEventListener('click', () => {
    lab2D.showProtractor = !lab2D.showProtractor;
    dom.btnToggleProtractor.classList.toggle('active', lab2D.showProtractor);
    dom.btnToggleProtractor.setAttribute('aria-pressed', String(lab2D.showProtractor));
    requestRender(2);
  });
  lab2D.onZoomChange = (z) => {
    if (appState.viewMode === '2d') dom.btnResetZoom.textContent = `${Math.round(z * 100)}%`;
    requestRender(2);
  };
  const applyStageZoom = (factor) => {
    if (appState.viewMode !== '2d') vp3D.zoomBy(factor);
    if (appState.viewMode !== '3d') lab2D.zoomBy(factor);
    requestRender(3);
  };
  dom.btnZoomIn?.addEventListener('click', () => applyStageZoom(1.18));
  dom.btnZoomOut?.addEventListener('click', () => applyStageZoom(1 / 1.18));
  dom.btnResetZoom.addEventListener('click', () => {
    if (appState.viewMode !== '2d') vp3D.resetCamera();
    if (appState.viewMode !== '3d') lab2D.resetView();
    requestRender(3);
  });
  dom.btnSnapshot.addEventListener('click', () => {
    const sim = appState.activeSim;
    const dataUrl = captureStageDataUrl();
    if (dataUrl) {
      const a = document.createElement('a');
      a.href = dataUrl;
      a.download = `${(sim ? sim.code : 'fizik_lab').replace(/[^a-zA-Z0-9._-]/g, '_')}.png`;
      a.click();
    }
  });

  const SUPPORTED_THEMES = ['okul-lab', 'projector', 'daylight', 'nordic', 'sepia', 'chalkboard', 'blueprint', 'midnight', 'amber-solar'];
  const applyTheme = (val) => {
    const t = SUPPORTED_THEMES.includes(val) ? val : 'okul-lab';
    appState.theme = t;
    document.documentElement.classList.add('theme-switching');
    document.documentElement.setAttribute('data-theme', t);
    void document.documentElement.offsetHeight;
    lab2D.theme = t;
    vp3D.setTheme(t);
    refreshThemeTokensCache();
    requestAnimationFrame(() => document.documentElement.classList.remove('theme-switching'));
    if (dom.themeSelect && dom.themeSelect.value !== t) dom.themeSelect.value = t;
    try { localStorage.setItem('tymm_theme', t); } catch (_) {}
    updateMetricsAndPlot();
    requestRender(2);
  };

  if (dom.themeSelect) {
    dom.themeSelect.addEventListener('change', () => applyTheme(dom.themeSelect.value));
  }
  try {
    const savedTheme = localStorage.getItem('tymm_theme');
    if (savedTheme) applyTheme(savedTheme);
  } catch (_) {}

  dom.btnFocusMode.addEventListener('click', () => {
    const on = document.body.classList.toggle('focus-mode');
    dom.btnFocusMode.classList.toggle('active', on);
    dom.btnFocusMode.setAttribute('aria-pressed', String(on));
    handleResize();
  });

  if (dom.btnToggleTelemetry && dom.telemetryHud) {
    dom.btnToggleTelemetry.addEventListener('click', () => {
      const collapsed = dom.telemetryHud.classList.toggle('collapsed');
      dom.btnToggleTelemetry.setAttribute('aria-expanded', String(!collapsed));
      handleResize();
    });
  }

  document.getElementById('btnGraphParameters').addEventListener('click', () => {
    setInspectorGraphOnly(false);
    dom.controlCard.querySelector('.inspector-scroll').scrollTop = 0;
    dom.btnReopenControls.focus();
    handleResize();
  });
  dom.btnToggleControls.addEventListener('click', () => {
    setInspectorGraphOnly(false);
    setInspectorOpen(false);
    dom.btnReopenControls.focus();
    handleResize();
  });
  dom.btnReopenControls.addEventListener('click', () => {
    const showParameters = dom.controlCard.classList.contains('graph-only') || dom.controlCard.classList.contains('collapsed');
    setInspectorGraphOnly(false);
    setInspectorOpen(showParameters);
    handleResize();
  });

  dom.btnPlayPause.addEventListener('click', () => {
    if (!appState.playing && appState.simState?.finished && appState.activeSim) {
      const sim = appState.activeSim;
      const saved = {};
      (sim.controls || []).forEach((c) => { saved[c.id] = appState.simState[c.id]; });
      appState.simState.t = 0;
      appState.simState.finished = false;
      if (typeof sim.init === 'function') {
        sim.init(appState.simState);
        Object.assign(appState.simState, saved);
      }
      if (typeof sim.onControlChange === 'function') sim.onControlChange(appState.simState, 'replay');
      syncControlsFromState();
    }
    setPlayState(!appState.playing);
  });
  dom.btnStep.addEventListener('click', () => {
    setPlayState(false, false);
    steppedFrameDuration += stepPhysics(1 / 30) || 0;
    refreshFrameMeasurements();
  });
  dom.btnReset.addEventListener('click', () => {
    if (appState.activeSim) {
      const { activeScreen } = appState.simState;
      loadSimulation(appState.activeSim, { activeScreen }, appState.viewMode);
    }
  });

  const btnSlowMo = document.getElementById('btnSlowMo');
  const slowMoLabel = document.getElementById('slowMoLabel');
  const syncSpeedUI = () => {
    if (dom.splitSpeedSelect) dom.splitSpeedSelect.value = String(appState.speed);
    if (btnSlowMo) {
      const isSlow = appState.speed < 1;
      btnSlowMo.classList.toggle('active', isSlow);
      btnSlowMo.setAttribute('aria-pressed', String(isSlow));
      if (slowMoLabel) slowMoLabel.textContent = isSlow ? `${String(appState.speed).replace('.', ',')}×` : '0,25×';
    }
  };
  syncSpeedUI();
  if (dom.splitSpeedSelect) {
    dom.splitSpeedSelect.addEventListener('change', () => {
      appState.speed = Number(dom.splitSpeedSelect.value);
      syncSpeedUI();
    });
  }
  if (btnSlowMo) {
    btnSlowMo.addEventListener('click', () => {
      appState.speed = appState.speed < 1 ? 1 : 0.25;
      syncSpeedUI();
      ekinFizCompanion?.react(appState.speed < 1
        ? '0,25× ağır çekim açık. Hareketin ve vektörlerin değişimini adım adım izleyebilirsin.'
        : 'Normal hıza (1×) dönüldü.');
    });
  }

  const openMeasurementTable = () => openInquiryModal('data');
  document.getElementById('btnOpenMeasurementTable').addEventListener('click', openMeasurementTable);
  document.getElementById('btnOpenGraph').addEventListener('click', () => {
    if (!dom.graphEmpty.hidden) {
      openMeasurementTable();
      return;
    }
    if (document.body.classList.contains('focus-mode')) dom.btnFocusMode.click();
    const graphOnly = window.matchMedia('(max-width: 900px)').matches;
    setInspectorGraphOnly(graphOnly);
    setInspectorOpen(true);
    handleResize();
    updateMetricsAndPlot();
    const heading = document.getElementById('simGraphHeading');
    const scroll = dom.controlCard.querySelector('.inspector-scroll');
    requestAnimationFrame(() => {
      const offset = heading.getBoundingClientRect().top - scroll.getBoundingClientRect().top;
      scroll.scrollTop = graphOnly ? 0 : scroll.scrollTop + offset - 8;
      heading.focus({preventScroll:true});
    });
  });

  const simMenus = [...document.querySelectorAll('.sim-menu')];
  for (const menu of simMenus) {
    const summary = menu.querySelector('summary');
    summary.addEventListener('click', () => {
      for (const other of simMenus) {
        if (other !== menu) other.open = false;
      }
    });
    menu.addEventListener('click', event => {
      if (!event.target.closest('.sim-menu-panel button')) return;
      const hadFocus = menu.contains(document.activeElement);
      menu.open = false;
      if (hadFocus) summary.focus();
    });
  }
  document.addEventListener('pointerdown', event => {
    for (const menu of simMenus) {
      if (!menu.contains(event.target)) menu.open = false;
    }
  });
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return;
    const menu = simMenus.find(item => item.open);
    if (!menu) return;
    event.preventDefault();
    event.stopPropagation();
    menu.open = false;
    menu.querySelector('summary').focus();
  });

  dom.btnRecordPoint.addEventListener('click', recordCurrentMeasurement);
  dom.btnModalAutoSweep.addEventListener('click', autoSweepMeasurements);
  dom.btnExportCSV.addEventListener('click', exportCSV);
  dom.btnClearData.addEventListener('click', () => {
    const m = appState.activeSim?.measure(appState.simState);
    if (!m) return;
    useMeasurementGroup(m);
    appState.recordedRows.length = 0;
    appState.recordedPlotPts.length = 0;
    renderDataTable(m);
    updateMetricsAndPlot(m);
  });

  dom.btnOpenInquiry.addEventListener('click', () => openInquiryModal());
  dom.btnCloseInquiry.addEventListener('click', () => hideStudioDialog(dom.inquiryModal));
  dom.inquiryModal.addEventListener('click', e => {
    if (e.target === dom.inquiryModal) hideStudioDialog(dom.inquiryModal);
  });

  [...dom.modalTabs].forEach((tab, index, tabs) => {
    tab.addEventListener('click', () => activateInquiryTab(tab.dataset.tab));
    tab.addEventListener('keydown', e => {
      const next = {
        ArrowRight: (index + 1) % tabs.length,
        ArrowLeft: (index + tabs.length - 1) % tabs.length,
        Home: 0,
        End: tabs.length - 1
      }[e.key];
      if (next === undefined) return;
      e.preventDefault();
      activateInquiryTab(tabs[next].dataset.tab);
      tabs[next].focus();
    });
  });

  // Category B: Graph Mode Switcher (Model vs Rolling Time-Series)
  dom.gmodeBtns.forEach((b) => {
    b.addEventListener('click', () => {
      dom.gmodeBtns.forEach((x) => {
        x.classList.remove('active');
        x.setAttribute('aria-pressed', 'false');
      });
      b.classList.add('active');
      b.setAttribute('aria-pressed', 'true');
      appState.graphMode = b.dataset.gmode || 'model';
      updateMetricsAndPlot();
    });
  });

  // Category B: Interactive Simulation-Synced Stopwatch
  if (dom.btnToggleStopwatch && dom.stopwatchHud) {
    dom.btnToggleStopwatch.addEventListener('click', () => {
      const hidden = dom.stopwatchHud.classList.toggle('hidden');
      dom.btnToggleStopwatch.classList.toggle('active', !hidden);
      dom.btnToggleStopwatch.setAttribute('aria-pressed', String(!hidden));
    });
  }
  if (dom.btnSwStartStop) {
    dom.btnSwStartStop.addEventListener('click', () => {
      appState.swRunning = !appState.swRunning;
      dom.btnSwStartStop.textContent = appState.swRunning ? 'Durdur' : 'Başlat';
    });
  }
  if (dom.btnSwLap) {
    dom.btnSwLap.addEventListener('click', () => {
      const dtLap = Math.max(0, appState.swElapsed - appState.swLastLap);
      appState.swLastLap = appState.swElapsed;
      if (dom.stopwatchLap) dom.stopwatchLap.textContent = `Δt = ${dtLap.toFixed(2)} s`;
    });
  }
  if (dom.btnSwReset) {
    dom.btnSwReset.addEventListener('click', () => {
      appState.swRunning = false;
      appState.swElapsed = 0;
      appState.swLastLap = 0;
      if (dom.btnSwStartStop) dom.btnSwStartStop.textContent = 'Başlat';
      if (dom.stopwatchDisplay) dom.stopwatchDisplay.textContent = '00.00 s';
      if (dom.stopwatchLap) dom.stopwatchLap.textContent = '';
    });
  }

  // Category B: A/B Ghost Trace Overlay Capture & Clear
  if (dom.btnGhostTrace && dom.ghostCanvas) {
    dom.btnGhostTrace.addEventListener('click', () => {
      if (appState.ghostActive) {
        clearGhostOverlay();
        showToast('Hayalet karşılaştırma temizlendi');
        return;
      }
      const sim = appState.activeSim;
      if (!sim || appState.viewMode === '3d') {
        showToast('Hayalet katmanı 2B deneylerde aktiftir');
        return;
      }
      dom.ghostCanvas.width = dom.canvas2D.width;
      dom.ghostCanvas.height = dom.canvas2D.height;
      const gctx = dom.ghostCanvas.getContext('2d');
      gctx.clearRect(0, 0, dom.ghostCanvas.width, dom.ghostCanvas.height);
      gctx.drawImage(dom.canvas2D, 0, 0);
      dom.ghostCanvas.classList.remove('hidden');
      const mSnap = typeof sim.measure === 'function' ? sim.measure(appState.simState) : null;
      appState.ghostCurve = mSnap?.plot ? sampleGhostCurve(mSnap.plot) : null;
      appState.ghostMetrics = mSnap ? normalizeMetricItems(mSnap) : null;
      appState.ghostActive = true;
      dom.btnGhostTrace.classList.add('active');
      dom.btnGhostTrace.setAttribute('aria-pressed', 'true');
      updateMetricsAndPlot();
      showToast('A durumu donduruldu — değişkenleri değiştirip kıyasla');
    });
  }

  // Category C: Smartboard Freehand Annotation Pen
  const setDrawMode = (on) => {
    annotationLayer.setActive(on);
    if (dom.drawToolbar) dom.drawToolbar.classList.toggle('hidden', !on);
    if (dom.btnToggleDraw) {
      dom.btnToggleDraw.classList.toggle('active', on);
      dom.btnToggleDraw.setAttribute('aria-pressed', String(on));
    }
  };
  if (dom.btnToggleDraw) {
    dom.btnToggleDraw.addEventListener('click', () => setDrawMode(!annotationLayer.active));
  }
  if (dom.btnDrawClose) {
    dom.btnDrawClose.addEventListener('click', () => setDrawMode(false));
  }
  if (dom.btnDrawUndo) {
    dom.btnDrawUndo.addEventListener('click', () => annotationLayer.undo());
  }
  if (dom.btnDrawClear) {
    dom.btnDrawClear.addEventListener('click', () => annotationLayer.clear());
  }
  dom.penSwatches.forEach((sw) => {
    sw.addEventListener('click', () => {
      dom.penSwatches.forEach((x) => x.classList.remove('active'));
      sw.classList.add('active');
      annotationLayer.color = sw.dataset.color || '#10b981';
    });
  });

  // Category C: Web Audio API Physics Sonifier & Procedural Lab Foley
  if (dom.btnToggleAudio) {
    const initAudioOn = labAudioFx.isEnabled();
    if (initAudioOn) {
      audioEngine.setEnabled(true);
      dom.btnToggleAudio.classList.add('active');
      dom.btnToggleAudio.setAttribute('aria-pressed', 'true');
    }
    dom.btnToggleAudio.addEventListener('click', () => {
      const next = !audioEngine.enabled;
      audioEngine.setEnabled(next);
      labAudioFx.setEnabled(next);
      if (next) labAudioFx.playClick();
      dom.btnToggleAudio.classList.toggle('active', next);
      dom.btnToggleAudio.setAttribute('aria-pressed', String(next));
      showToast(next ? 'Fizik ses sentezi açıldı' : 'Ses kapatıldı');
    });
  }

  // Lesson Plan / Favorites Bookmark Button in Topbar
  if (dom.btnBookmarkSim) {
    dom.btnBookmarkSim.addEventListener('click', () => {
      if (appState.activeSim) toggleLessonPlan(appState.activeSim.code);
    });
  }

  // FBD Vector Components (Fx/Fy & Live Angle)
  if (dom.btnToggleFBD) {
    dom.btnToggleFBD.addEventListener('click', () => {
      lab2D.showFBD = !lab2D.showFBD;
      if (lab2D.showFBD && !lab2D.showVectors) {
        lab2D.showVectors = true;
        dom.btnToggleVectors.classList.add('active');
        dom.btnToggleVectors.setAttribute('aria-pressed', 'true');
      }
      dom.btnToggleFBD.classList.toggle('active', lab2D.showFBD);
      dom.btnToggleFBD.setAttribute('aria-pressed', String(lab2D.showFBD));
      requestRender(2);
      showToast(lab2D.showFBD ? 'Kuvvet Şeması açıldı' : 'Kuvvet Şeması kapatıldı');
    });
  }

  // Stroboscopic Multi-Position Trail
  if (dom.btnStrobeTrace && dom.ghostCanvas) {
    dom.btnStrobeTrace.addEventListener('click', () => {
      const sim = appState.activeSim;
      if (!sim || appState.viewMode === '3d') {
        showToast('Hareket izi 2B deneylerde aktiftir');
        return;
      }
      if (appState.strobeActive) {
        clearGhostOverlay();
        showToast('Hareket izi temizlendi');
        return;
      }
      clearGhostOverlay();
      appState.strobeActive = true;
      appState.strobeLastT = -999;
      appState.strobeCount = 0;
      dom.btnStrobeTrace.classList.add('active');
      dom.btnStrobeTrace.setAttribute('aria-pressed', 'true');
      showToast('Hareket izi açık — deneyi başlatınca iz bırakılır');
    });
  }

  // Nonlinear Curve Fitting (Linear / Quadratic / Exponential) & Error Bars
  if (dom.fitModeSelect) {
    dom.fitModeSelect.addEventListener('change', () => {
      appState.fitMode = dom.fitModeSelect.value || 'linear';
      renderDataTable();
      updateMetricsAndPlot();
    });
  }

  // Classroom Instant QR Code & URL Share Modal (with Teacher Mission Flags)
  /* Share dialog events */
  if (dom.btnShareLink) {
    dom.btnShareLink.addEventListener('click', () => {
      if (!appState.activeSim) return;
      openShareDialog(appState.activeSim);
    });
  }
  [dom.qrOptParams, dom.qrOptPoe].forEach((chk) => {
    if (chk) chk.addEventListener('change', refreshQrModal);
  });

  // Teacher Smartboard Presentation Mode (High-visibility classroom display)
  if (dom.btnSmartboardMode) {
    dom.btnSmartboardMode.addEventListener('click', () => {
      appState.smartboardMode = !appState.smartboardMode;
      document.body.classList.toggle('smartboard-mode', appState.smartboardMode);
      dom.btnSmartboardMode.classList.toggle('active', appState.smartboardMode);
      dom.btnSmartboardMode.setAttribute('aria-pressed', String(appState.smartboardMode));
      handleResize();
      showToast(appState.smartboardMode ? 'Akıllı Tahta Modu açıldı' : 'Standart görünüm');
    });
  }

  // Draggable Virtual Sensor Probe [Q] (Works in both 2B & 3B)
  if (dom.btnToggleSensorProbe) {
    dom.btnToggleSensorProbe.addEventListener('click', () => {
      const sim = appState.activeSim;
      if (!sim) return;
      appState.sensorProbe.active = !appState.sensorProbe.active;
      dom.btnToggleSensorProbe.classList.toggle('active', appState.sensorProbe.active);
      dom.btnToggleSensorProbe.setAttribute('aria-pressed', String(appState.sensorProbe.active));
      probe3DCtrl?.refresh?.();
      requestRender(2);
      if (!appState.sensorProbe.active) showToast('Ölçüm göstergesi kapatıldı');
      else if (appState.viewMode !== '2d') showToast('Ölçümü görmek için 3B düzenekte bir parçaya dokunun');
      else showToast('Ölçüm göstergesi açıldı');
    });
  }

  // Kara Kutu / Bilinmeyen Numune X Controls
  if (dom.btnToggleMystery) {
    dom.btnToggleMystery.addEventListener('click', () => {
      if (appState.mystery) {
        stopMysteryMode();
        showToast('Gizli Madde X kapatıldı');
      } else {
        startMysteryMode();
      }
    });
  }
  if (dom.btnNewMystery) {
    dom.btnNewMystery.addEventListener('click', () => startMysteryMode());
  }
  if (dom.btnCheckMystery) {
    dom.btnCheckMystery.addEventListener('click', () => {
      if (!appState.mystery || !dom.mysteryInputWrap) return;
      const inp = dom.mysteryInputWrap.querySelector('input, select');
      if (!inp) return;
      const res = evaluateMysteryGuess(appState.mystery, inp.value);
      if (res && dom.mysteryFeedback) {
        dom.mysteryFeedback.classList.remove('hidden', 'ok', 'err');
        dom.mysteryFeedback.classList.add(res.passed ? 'ok' : 'err');
        dom.mysteryFeedback.textContent = res.message;
        if (res.passed) {
          applyMysteryMask(null);
          syncControlsFromState();
          showToast('Tebrikler! Gizli numune keşfedildi');
        }
      }
    });
  }

  // POE Hypothesis Comparison Pill -> Opens Probe tab pre-highlighted with student's prediction!
  if (dom.btnPoeCompare) {
    dom.btnPoeCompare.addEventListener('click', () => {
      const sim = appState.activeSim;
      if (!sim) return;
      const predIdx = appState.poePredictions[sim.code];
      if (predIdx === undefined) return;
      const measurement = recordCurrentMeasurement();
      const evidence = document.getElementById('poeEvidence');
      const values = (measurement?.metrics || []).map(({ label, value, unit }) =>
        `${label} ${value}${unit ? ' ' + unit : ''}`).join(' · ');
      evidence.textContent = `İlk tahminin: ${sim.probe.options[predIdx]}. Gözlemin: ${values}. Ölçümü kullanarak yeniden yanıtla ve gerekçeni açıkla.`;
      evidence.classList.remove('hidden');
      openInquiryModal('probe');
    });
  }
  if (dom.btnCloseQrModal) {
    dom.btnCloseQrModal.addEventListener('click', closeQrModal);
  }
  if (dom.qrShareModal) {
    dom.qrShareModal.addEventListener('click', (e) => {
      if (e.target === dom.qrShareModal) closeQrModal();
    });
  }
  if (dom.btnCopyQrUrl && dom.qrUrlInput) {
    dom.btnCopyQrUrl.addEventListener('click', () => {
      const url = dom.qrUrlInput.value;
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(url).then(() => {
          showToast('Deney bağlantısı panoya kopyalandı');
        }).catch(() => {
          dom.qrUrlInput.select();
          showToast('Bağlantı seçildi — kopyalayabilirsiniz');
        });
      } else {
        dom.qrUrlInput.select();
        showToast('Bağlantı seçildi — kopyalayabilirsiniz');
      }
    });
  }

  document.addEventListener('keydown', e => {
    const panel = [...dialogOpeners.keys()].at(-1);
    if (!panel) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      if (panel === dom.catalogDrawer) closeCatalog();
      else if (panel === dom.simGuideModal) closeGuideModal();
      else if (panel === dom.qrShareModal) closeQrModal();
      else hideStudioDialog(panel);
    } else if (e.key === 'Tab') {
      const controls = dialogControls(panel);
      if (!controls.length) return;
      const index = controls.indexOf(document.activeElement);
      if (index < 0 || (e.shiftKey ? index === 0 : index === controls.length - 1)) {
        e.preventDefault();
        controls[e.shiftKey ? controls.length - 1 : 0].focus();
      }
    }
  }, true);

  // Keyboard shortcuts
  window.addEventListener('keydown', (e) => {
    if (e.defaultPrevented) return;
    if (e.key === 'Escape') {
      closeGuideModal();
      closeQrModal();
      document.getElementById('unitToolModal')?.classList.add('hidden');
      document.getElementById('lab3DTeacherModal')?.classList.add('hidden');
      document.getElementById('lab3DSafetyModal')?.classList.add('hidden');
    }
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key !== 'Escape' && (
      e.target.closest?.('input, select, textarea, [contenteditable="true"]') ||
      (e.code === 'Space' && e.target.closest?.('button, a, [role="button"], [role="tab"]')) ||
      document.querySelector('.modal-overlay:not(.hidden)')
    )) return;
    if (dom.homeView && !dom.homeView.classList.contains('hidden')) return;
    if (e.code === 'Space') { e.preventDefault(); dom.btnPlayPause.click(); }
    else if (e.key === 'r' || e.key === 'R') dom.btnReset.click();
    else if (e.key === 'v' || e.key === 'V') dom.btnToggleVectors.click();
    else if (e.key === 'f' || e.key === 'F') { if (dom.btnToggleFBD) dom.btnToggleFBD.click(); }
    else if (e.key === 'k' || e.key === 'K') { if (dom.btnStrobeTrace) dom.btnStrobeTrace.click(); }
    else if (e.key === 'l' || e.key === 'L') dom.btnToggleLabels.click();
    else if (e.key === 'g' || e.key === 'G') dom.btnToggleGrid.click();
    else if (e.key === 'm' || e.key === 'M') dom.btnToggleRuler.click();
    else if (e.key === 'p' || e.key === 'P') dom.btnToggleProtractor.click();
    else if (e.key === 'w' || e.key === 'W') { if (dom.btnToggleStopwatch) dom.btnToggleStopwatch.click(); }
    else if (e.key === 'q' || e.key === 'Q') { if (dom.btnToggleSensorProbe) dom.btnToggleSensorProbe.click(); }
    else if (e.key === 'h' || e.key === 'H') { if (dom.btnGhostTrace) dom.btnGhostTrace.click(); }
    else if (e.key === 'd' || e.key === 'D') { if (dom.btnToggleDraw) dom.btnToggleDraw.click(); }
    else if (e.key === 's' || e.key === 'S') { if (dom.btnToggleAudio) dom.btnToggleAudio.click(); }
    else if (e.key === 't' || e.key === 'T') { if (dom.btnToggleTelemetry) dom.btnToggleTelemetry.click(); }
    else if (e.key === 'z' || e.key === 'Z') dom.btnFocusMode.click();
    else if (e.key === 'u' || e.key === 'U') { if (dom.btnOpenGuide) dom.btnOpenGuide.click(); }
    else if (e.key === '+' || e.key === '=') { e.preventDefault(); dom.btnZoomIn?.click(); }
    else if (e.key === '-' || e.key === '_') { e.preventDefault(); dom.btnZoomOut?.click(); }
    else if (e.key === '0' && !e.metaKey && !e.ctrlKey) { e.preventDefault(); dom.btnResetZoom?.click(); }
    else if (['1', '2', '3'].includes(e.key) && appState.activeSim && appState.activeSim.screens) {
      const idx = Number(e.key) - 1;
      if (appState.activeSim.screens[idx]) {
        setSimScreen(appState.activeSim, appState.activeSim.screens[idx].id);
      }
    }
    else if (e.key === 'Escape') { closeCatalog(); closeGuideModal(); closeQrModal(); hideStudioDialog(dom.inquiryModal); setDrawMode(false); }
  });
}

let probe3DCtrl = null;
let reportCtrl = null;
let voiceNarrator = null;

function initAdvancedStudioFeatures() {
  document.getElementById('homeExperimentCount').textContent = `${ALL_SIMS.length} etkileşimli deney`;
  probe3DCtrl = create3DProbeController({
    viewportEl: dom.viewport3D,
    hudEl: document.getElementById('probe3DHud'),
    getVp3D: () => vp3D,
    getSim: () => appState.activeSim,
    getState: () => appState.simState,
    getViewMode: () => appState.viewMode,
    isProbeActive: () => Boolean(appState.sensorProbe?.active),
    getPrimaryMetric: () => appState.visibleMetrics?.[0],
    onAdjustParam: (ctrl, dir) => {
      const sim = appState.activeSim;
      if (!sim || !ctrl) return;
      const step = ctrl.step || ((ctrl.max - ctrl.min) / 20);
      const cur = Number(appState.simState[ctrl.id] ?? ctrl.default);
      const next = Math.max(ctrl.min, Math.min(ctrl.max, cur + dir * step));
      applyControlValue(sim, ctrl, next);
    }
  });



  sandboxLabCtrl = createSandboxLabController({ showToast });
  const updateBadgeDot = () => {
    const dot = document.getElementById('socraticBadgeCount');
    if (!dot || !socraticMissionsCtrl) return;
    const cnt = socraticMissionsCtrl.getBadgeCount();
    dot.textContent = String(cnt);
    dot.classList.toggle('hidden', cnt <= 0);
  };
  ekinFizCompanion = createEkinFizCompanion({
    onPickGrade: (grade) => {
      if (lab3DHomeCtrl?.focusStation) lab3DHomeCtrl.focusStation(grade);
      else {
        const gBtn = document.querySelector(`.home-grade-btn[data-home-grade="${grade}"]`);
        if (gBtn) gBtn.click();
      }
    },
    onOpenRandomSim: () => {
      if (!ALL_SIMS.length) return;
      const sim = ALL_SIMS[Math.floor(Math.random() * ALL_SIMS.length)];
      if (sim) openGuideModal(sim);
    },
    onOpenSandbox: () => {
      sandboxLabCtrl?.open?.();
    }
  });
  const btnLab3DCompanion = document.getElementById('btnLab3DCompanion');
  if (btnLab3DCompanion) {
    btnLab3DCompanion.addEventListener('click', () => ekinFizCompanion?.openHomeGuide());
  }
  document.getElementById('btnSwitchTo3DLabHome')?.addEventListener('click', () => {
    homeHeroSim?.stop?.();
    if (dom.homeView) dom.homeView.classList.add('lab3d-mode');
    ensureLab3DHome();
    lab3DHomeCtrl?.startFizIntro?.();
    lab3DHomeCtrl?.start();
    const intro = document.getElementById('fizCinematicIntro');
    if (intro) {
      intro.classList.remove('hidden');
      document.body.classList.add('fiz-intro-active');
    }
  });
  document.getElementById('btnHomeMissions')?.addEventListener('click', () => {
    socraticMissionsCtrl?.open?.('missions');
  });
  document.getElementById('btnHeroDailySim')?.addEventListener('click', () => {
    handleLab3DSceneAction('smartboard');
  });
  document.getElementById('btnHeroSandbox')?.addEventListener('click', () => {
    sandboxLabCtrl?.open?.();
  });
  document.getElementById('btnHeroCompanion')?.addEventListener('click', () => {
    ekinFizCompanion?.openHomeGuide();
  });

  homeHeroSim = createHomeHeroSim({
    canvas: document.getElementById('heroSimCanvas'),
    tabsWrap: document.getElementById('heroModeTabs'),
    sliderEl: document.getElementById('heroParamSlider'),
    paramNameEl: document.getElementById('heroParamName'),
    paramValEl: document.getElementById('heroParamVal'),
    readoutEl: document.getElementById('heroReadout'),
    openFullBtn: document.getElementById('btnHeroOpenFull'),
    onOpenSimCode: (code) => {
      const normalize = (c) => String(c || '').replace(/İ/g, 'I').toUpperCase();
      const sim = ALL_SIMS.find((s) => s.code === code || normalize(s.code) === normalize(code));
      if (sim) openGuideModal(sim);
    }
  });
  // Cinematic Ekin & FİZ Opening Dialogue on initial 3D Lab entry
  const fizIntroEl = document.getElementById('fizCinematicIntro');
  const fizCineAvatars = document.getElementById('fizCineAvatars');
  const fizCineSpeaker = document.getElementById('fizCineSpeaker');
  const fizCineText = document.getElementById('fizCineText');
  const btnFizCineEnter = document.getElementById('btnFizCineEnter');
  if (fizCineAvatars) fizCineAvatars.innerHTML = `${EKIN_SVG}${FIZ_SVG}`;

  const finishFizIntro = (targetGrade = null) => {
    if (fizIntroEl) fizIntroEl.classList.add('hidden');
    document.body.classList.remove('fiz-intro-active');
    lab3DHomeCtrl?.exitFizIntro?.(targetGrade);
  };

  if (btnFizCineEnter) {
    btnFizCineEnter.addEventListener('click', () => {
      finishFizIntro(null);
    });
  }
  document.getElementById('btnFizCineSkip')?.addEventListener('click', () => finishFizIntro(null));
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && document.body.classList.contains('fiz-intro-active')) {
      finishFizIntro(null);
    }
  });
  document.querySelectorAll('[data-cine-grade]').forEach((btn) => {
    btn.addEventListener('click', () => finishFizIntro(Number(btn.dataset.cineGrade)));
  });

  if (dom.homeView && !dom.homeView.classList.contains('hidden')) {
    document.body.classList.add('home-open');
    if (dom.homeView.classList.contains('lab3d-mode')) {
      ensureLab3DHome();
      lab3DHomeCtrl?.startFizIntro?.();
      lab3DHomeCtrl?.start?.();
      if (fizIntroEl) {
        fizIntroEl.classList.remove('hidden');
        document.body.classList.add('fiz-intro-active');
      }
    } else {
      homeHeroSim?.start?.();
    }
  }
  socraticMissionsCtrl = createSocraticMissionsController({
    getActiveSim: () => appState.activeSim,
    getSimState: () => appState.simState,
    getAllSims: () => ALL_SIMS,
    selectSimByCode: (code) => {
      const sim = ALL_SIMS.find((s) => s.code === code);
      if (sim) selectSimulation(sim);
    },
    showToast,
    onBadgeEarned: () => updateBadgeDot(),
    audioFx: labAudioFx
  });
  updateBadgeDot();

  for (const id of ['btnOpenSandbox', 'btnLab3DSandbox', 'btnHomeOpenSandbox']) {
    document.getElementById(id)?.addEventListener('click', () => {
      labAudioFx.playClick();
      sandboxLabCtrl?.open('circuit');
    });
  }
  document.getElementById('btnOpenSocratic')?.addEventListener('click', () => {
    labAudioFx.playClick();
    socraticMissionsCtrl?.open('socratic');
  });
  document.getElementById('btnLab3DMissions')?.addEventListener('click', () => {
    labAudioFx.playClick();
    socraticMissionsCtrl?.open('missions');
  });

  // Okabe-Ito Colorblind-Safe Accessibility Palette toggle
  const btnCb = document.getElementById('btnToggleColorblind');
  const applyColorblind = (enabled, notify = false) => {
    if (enabled) {
      document.documentElement.dataset.a11yPalette = 'cb';
    } else {
      delete document.documentElement.dataset.a11yPalette;
    }
    try { localStorage.setItem('tymm_cb_palette', enabled ? '1' : '0'); } catch (_) {}
    if (btnCb) {
      btnCb.classList.toggle('active', enabled);
      btnCb.setAttribute('aria-pressed', String(enabled));
    }
    refreshThemeTokensCache();
    requestRender(3);
    if (notify) showToast(enabled ? 'Renk körü dostu yüksek kontrast palet açıldı' : 'Standart renk paletine dönüldü');
  };
  try {
    if (localStorage.getItem('tymm_cb_palette') === '1') applyColorblind(true, false);
  } catch (_) {}
  btnCb?.addEventListener('click', () => {
    labAudioFx.playClick();
    applyColorblind(document.documentElement.dataset.a11yPalette !== 'cb', true);
  });

  reportCtrl = createExperimentReportController({
    modalEl: document.getElementById('reportModal'),
    closeBtn: document.getElementById('btnCloseReportModal'),
    bodyEl: document.getElementById('reportModalBody'),
    getReportData: getExperimentReportData,
    onToast: showToast
  });

  document.getElementById('btnExportReport')?.addEventListener('click', () => reportCtrl?.open());
  document.getElementById('btnExportLessonPkg')?.addEventListener('click', () => {
    exportLessonPackageJSON(appState.lessonPlan, appState.activeSim?.code, appState.simState);
    showToast('Sınıf ders paketi indirildi (.json)');
  });

  voiceNarrator = createVoiceNarrator(() => appState.activeSim, showToast);
  initUnitConverterDrawer(() => appState.activeSim);
  initOfflinePwaSupport(showToast);

  vp3D.getControlValue = (controlId) => {
    const sim = appState.activeSim;
    const ctrl = (sim?.controls || []).find((c) => c.id === controlId);
    const v = Number(appState.simState?.[controlId] ?? ctrl?.default ?? ctrl?.min ?? 0);
    return Number.isFinite(v) ? v : 0;
  };
  vp3D.onHandleDrag = (controlId, newVal, label) => {
    const sim = appState.activeSim;
    if (!sim || !controlId || newVal === undefined) return;
    const ctrl = (sim.controls || []).find((c) => c.id === controlId);
    if (!ctrl) return;
    applyControlValue(sim, ctrl, newVal);
    announceA11y(`${label || ctrl.label}: ${appState.simState[controlId]} ${ctrl.unit || ''}`);
  };

  let hoverPill3D = null;
  vp3D.onHandleHover = (text, clientX, clientY) => {
    if (!hoverPill3D && text && dom.viewport3D) {
      hoverPill3D = document.createElement('div');
      hoverPill3D.id = 'hoverPill3D';
      hoverPill3D.style.cssText = 'position:fixed;z-index:80;pointer-events:none;padding:5px 10px;border-radius:999px;background:rgba(15,23,42,0.88);color:#f8fafc;border:1px solid rgba(16,185,129,0.55);font:600 11.5px/1.2 system-ui,sans-serif;box-shadow:0 6px 18px rgba(0,0,0,0.32);backdrop-filter:blur(6px);display:none;';
      document.body.appendChild(hoverPill3D);
    }
    if (!hoverPill3D) return;
    if (!text) {
      hoverPill3D.style.display = 'none';
      return;
    }
    hoverPill3D.textContent = text;
    hoverPill3D.style.display = 'block';
    const { offsetWidth, offsetHeight } = hoverPill3D;
    const left = Math.max(6, Math.min(clientX + 14, window.innerWidth - offsetWidth - 6));
    const top = Math.max(6, Math.min(clientY - 12, window.innerHeight - offsetHeight - 6));
    hoverPill3D.style.left = `${Math.round(left)}px`;
    hoverPill3D.style.top = `${Math.round(top)}px`;
  };
}

// Bootstrap Studio (supports ?sim=CODE&param=val deep links)
const reducedMotionMQ = typeof window !== 'undefined' ? window.matchMedia?.('(prefers-reduced-motion: reduce)') : null;
const applyReducedMotionPref = (matches) => {
  const reduced = Boolean(matches);
  appState.reducedMotion = reduced;
  lab2D.reducedMotion = reduced;
  vp3D.reducedMotion = reduced;
  if (typeof document !== 'undefined') document.documentElement.dataset.reducedMotion = reduced ? '1' : '0';
  if (reduced && vp3D.controls) vp3D.controls.enableDamping = false;
};
applyReducedMotionPref(reducedMotionMQ?.matches);
reducedMotionMQ?.addEventListener?.('change', (ev) => applyReducedMotionPref(ev.matches));

lab2D.theme = appState.theme;
vp3D.setTheme(appState.theme);
initAdvancedStudioFeatures();
bindEvents();
updateThemeDropdown();
updateHomeThemeDropdown();

if (ALL_SIMS.length > 0) {
  const shared = decodeSimURL();
  const code = shared?.code?.trim().toLocaleUpperCase('tr-TR').replaceAll('I', 'İ');
  const normalized = code && !code.startsWith('FİZ.') ? `FİZ.${code}` : code;
  const legacy = LEGACY_SIM_CODES.get(normalized);
  const direct = ALL_SIMS.find(sim => sim.code.toLocaleUpperCase('tr-TR') === normalized);
  const previous = ALL_SIMS.find(sim => sim.code === legacy);
  const matchesOnlyPrevious = previous?.controls.some(control =>
    Object.hasOwn(shared.overrides, control.id) && !direct?.controls.some(item => item.id === control.id));
  const targetSim = (matchesOnlyPrevious ? previous : direct) ?? previous;
  if (targetSim) {
    const requestedScreen = shared.overrides.screen || shared.overrides.activeScreen;
    closeHomeView();
    loadSimulation(targetSim, shared.overrides, shared.viewMode);
    setPlayState(false);
    if (shared.poe || (targetSim.screens && !targetSim.screens.some(({ id }) => id === requestedScreen))) {
      openGuideModal(targetSim, shared);
    } else if (shared.mystery) {
      startMysteryMode();
    }
  } else {
    loadSimulation(ALL_SIMS[0]);
    setPlayState(false);
    openHomeView();
    if (shared?.code) {
      const notice = document.getElementById('catalogLinkNotice');
      notice.textContent = `Deney bulunamadı: ${shared.code}. Katalogdan bir deney seçin.`;
      notice.hidden = false;
    }
  }
}

// Expose core references for diagnostics, test automation & educational tooling
if (typeof window !== 'undefined') {
  refreshThemeTokensCache();
  window.__appState__ = appState;
  window.__ALL_SIMS__ = ALL_SIMS;
  window.__selectSimulation__ = selectSimulation;
  window.__loadSimulation__ = loadSimulation;
  window.__openGuideModal__ = openGuideModal;
  window.__closeGuideModal__ = closeGuideModal;
  window.__lab2D__ = lab2D;
  window.__requestRender__ = requestRender;
}
