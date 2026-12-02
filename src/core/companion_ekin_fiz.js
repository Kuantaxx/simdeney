/**
 * Ekin & FİZ — Fizik Stüdyo Canlı Laboratuvar Rehberi
 * Ekin (ana karakter · lise fizik rehberi) ve FİZ (deney robotu)
 * hem 3B anasayfa kürsüsünde hem de 110 deneyin tamamında etkileşimli destek sunar.
 */

import { EKIN_AVATAR_DATA_URI } from './ekin_portrait_data.js';

export const EKIN_SVG = `<img src="${EKIN_AVATAR_DATA_URI}" alt="Ekin" width="36" height="36" style="object-fit:cover;border-radius:inherit;display:block;" />`;

export const FIZ_SVG = `
<svg viewBox="0 0 48 48" width="36" height="36" fill="none" aria-hidden="true">
  <rect width="48" height="48" rx="12" fill="#e8e2d5"/>
  <!-- Pirinç anten -->
  <line x1="29" y1="12" x2="29" y2="7" stroke="#b88940" stroke-width="2" stroke-linecap="round"/>
  <circle cx="29" cy="6.5" r="2.2" fill="#0f766e"/>
  <!-- Alüminyum gövde & baş -->
  <rect x="11" y="13" width="26" height="20" rx="6" fill="#f4f1ea" stroke="#1f1b16" stroke-width="1.5"/>
  <path d="M13 13h22a4 4 0 0 1 4 4v1H9v-1a4 4 0 0 1 4-4z" fill="#0f766e"/>
  <!-- Osiloskop ekranı -->
  <rect x="14.5" y="18.5" width="19" height="11" rx="3" fill="#141918"/>
  <rect x="17.5" y="21" width="4" height="3.8" rx="1.2" fill="#2dd4bf"/>
  <rect x="26.5" y="21" width="4" height="3.8" rx="1.2" fill="#2dd4bf"/>
  <path d="M20.5 26.8c1.5 1.1 5.5 1.1 7 0" stroke="#2dd4bf" stroke-width="1.4" stroke-linecap="round"/>
  <!-- Alt kaide -->
  <rect x="18" y="34" width="12" height="5" rx="2" fill="#1f1b16"/>
  <path d="M15 39h18v3H15z" fill="#b88940"/>
</svg>`;

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function injectCompanionStyles() {
  if (document.getElementById('ekinFizStyles')) return;
  const style = document.createElement('style');
  style.id = 'ekinFizStyles';
  style.textContent = `
    .ef-dock {
      position: fixed;
      left: 12px;
      bottom: 12px;
      z-index: 36;
      display: flex;
      flex-direction: column;
      align-items: flex-start;
      gap: 8px;
      font-family: var(--font-sans, "Outfit", system-ui, sans-serif);
    }
    body.focus-mode .ef-dock,
    body.smartboard-mode .ef-dock,
    body.home-open .ef-dock {
      display: none !important;
    }
    .ef-toggle {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      height: 36px;
      padding: 0 12px 0 6px;
      border-radius: var(--r-md, 8px);
      border: 1px solid var(--border-subtle, rgba(31, 27, 22, 0.10));
      background: var(--bg-surface, #fdfbf7);
      color: var(--text-primary, #1f1b16);
      box-shadow: var(--glass-shadow, 0 2px 8px rgba(31, 27, 22, 0.06));
      font-size: 12.5px;
      font-weight: 500;
      cursor: pointer;
      transition: border-color 150ms var(--ease-out, cubic-bezier(0.22, 1, 0.36, 1)), background-color 150ms var(--ease-out, cubic-bezier(0.22, 1, 0.36, 1));
    }
    .ef-toggle:hover {
      border-color: var(--accent, #0f766e);
      background: var(--bg-elevated, #ede8dd);
    }
    .ef-toggle-ico {
      width: 24px;
      height: 24px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
    }
    .ef-toggle-ico svg,
    .ef-toggle-ico img { width: 24px; height: 24px; border-radius: 6px; object-fit: cover; }
    .ef-status-dot {
      width: 6px;
      height: 6px;
      border-radius: 50%;
      background: var(--accent, #0f766e);
    }
    .ef-card {
      width: min(296px, calc(100vw - 24px));
      max-height: calc(100dvh - 120px);
      border-radius: var(--r-lg, 12px);
      border: 1px solid var(--border-subtle, rgba(31, 27, 22, 0.10));
      background: var(--bg-surface, #fdfbf7);
      color: var(--text-primary, #1f1b16);
      box-shadow: 0 8px 24px rgba(15, 13, 10, 0.12);
      overflow-x: hidden;
      overflow-y: auto;
    }
    .ef-card.hidden { display: none; }
    .ef-card-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      padding: 8px 12px;
      border-bottom: 1px solid var(--border-subtle, rgba(31, 27, 22, 0.09));
      background: var(--bg-elevated, #ede8dd);
    }
    .ef-tabs {
      display: inline-flex;
      gap: 4px;
    }
    .ef-tab {
      height: 26px;
      padding: 0 10px;
      border-radius: var(--r-sm, 6px);
      border: 1px solid transparent;
      background: transparent;
      color: var(--text-secondary, #575046);
      font-size: 12px;
      font-weight: 500;
      cursor: pointer;
    }
    .ef-tab.active {
      background: var(--bg-surface, #fdfbf7);
      border-color: var(--border-subtle, rgba(31, 27, 22, 0.10));
      color: var(--text-primary, #1f1b16);
    }
    .ef-close {
      width: 26px;
      height: 26px;
      border-radius: var(--r-sm, 6px);
      border: none;
      background: transparent;
      color: var(--text-muted, #756c60);
      font-size: 16px;
      cursor: pointer;
      display: grid;
      place-items: center;
    }
    .ef-close:hover { background: var(--bg-hover, #e4ded0); color: var(--text-primary, #1f1b16); }
    .ef-body {
      padding: 12px;
      display: flex;
      gap: 10px;
      align-items: flex-start;
    }
    .ef-avatar { width: 36px; height: 36px; border-radius: 8px; overflow: hidden; flex-shrink: 0; }
    .ef-avatar svg,
    .ef-avatar img { width: 36px; height: 36px; display: block; border-radius: 8px; object-fit: cover; }
    .ef-text-col {
      display: flex;
      flex-direction: column;
      gap: 6px;
      min-width: 0;
      flex: 1;
    }
    .ef-speaker {
      font-size: 12px;
      font-weight: 500;
      color: var(--accent, #0f766e);
    }
    .ef-msg {
      margin: 0;
      font-size: 12.5px;
      line-height: 1.48;
      color: var(--text-primary, #1f1b16);
    }
    .ef-note {
      margin: 0;
      padding: 8px 10px;
      border-radius: var(--r-sm, 6px);
      background: var(--bg-elevated, #ede8dd);
      border-left: 2px solid var(--accent, #0f766e);
      font-size: 12px;
      line-height: 1.45;
      color: var(--text-secondary, #575046);
    }
    .ef-home-overlay {
      position: fixed;
      inset: 0;
      z-index: 88;
      background: rgba(15, 13, 10, 0.44);
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 16px;
    }
    .ef-home-overlay.hidden { display: none; }
    .ef-home-sheet {
      width: min(540px, 94vw);
      border-radius: var(--r-xl, 16px);
      background: var(--bg-surface, #fdfbf7);
      border: 1px solid var(--border-subtle, rgba(31, 27, 22, 0.10));
      box-shadow: 0 12px 32px rgba(0, 0, 0, 0.18);
      padding: 20px 24px;
      display: flex;
      flex-direction: column;
      gap: 16px;
      color: var(--text-primary, #1f1b16);
    }
    .ef-home-pair {
      display: flex;
      align-items: center;
      gap: 12px;
    }
    .ef-home-avatars {
      display: inline-flex;
      gap: 6px;
      flex-shrink: 0;
    }
    .ef-home-avatars svg,
    .ef-home-avatars img { width: 42px; height: 42px; border-radius: 10px; object-fit: cover; }
    .ef-home-grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 8px;
    }
    .ef-home-choice {
      text-align: left;
      padding: 10px 12px;
      border-radius: var(--r-md, 8px);
      border: 1px solid var(--border-subtle, rgba(31, 27, 22, 0.10));
      background: var(--bg-elevated, #ede8dd);
      color: var(--text-primary, #1f1b16);
      cursor: pointer;
      display: flex;
      flex-direction: column;
      gap: 2px;
      transition: border-color 150ms var(--ease-out, cubic-bezier(0.22, 1, 0.36, 1)), background-color 150ms var(--ease-out, cubic-bezier(0.22, 1, 0.36, 1));
    }
    .ef-home-choice:hover {
      border-color: var(--accent, #0f766e);
      background: var(--bg-hover, #e4ded0);
    }
    .ef-home-choice strong { font-size: 13px; font-weight: 500; }
    .ef-home-choice span { font-size: 12px; color: var(--text-secondary, #575046); }
    @media (max-width: 1100px) {
      .ef-dock {
        left: 12px;
        bottom: 108px;
      }
      .ef-card {
        max-height: calc(100dvh - 180px);
      }
    }
    @media (max-width: 900px) {
      .ef-dock { display: none; }
    }
  `;
  document.head.appendChild(style);
}

export function createEkinFizCompanion({ onPickGrade, onOpenRandomSim, onOpenSandbox } = {}) {
  injectCompanionStyles();

  let activeSim = null;
  let activeSpeaker = 'ekin'; // 'ekin' | 'fiz'
  let isOpen = false;
  let fizMessage = 'Sürgüleri oynat veya deneyi başlat; ölçümleri birlikte izleyelim.';

  // 1) In-simulation collapsible corner dock
  const dock = document.createElement('section');
  dock.id = 'ekinFizDock';
  dock.className = 'ef-dock';
  dock.setAttribute('aria-label', 'Ekin ve FİZ Deney Yardımcısı');
  dock.innerHTML = `
    <div id="efCard" class="ef-card hidden" role="region" aria-live="polite">
      <div class="ef-card-head">
        <div class="ef-tabs" role="tablist">
          <button type="button" class="ef-tab active" data-ef-tab="ekin" role="tab" aria-selected="true">Ekin</button>
          <button type="button" class="ef-tab" data-ef-tab="fiz" role="tab" aria-selected="false">FİZ</button>
        </div>
        <button type="button" class="ef-close" id="efCloseBtn" aria-label="Yardımcıyı gizle">&times;</button>
      </div>
      <div class="ef-body" id="efBody"></div>
    </div>
    <button type="button" class="ef-toggle" id="efToggleBtn" aria-expanded="false" aria-controls="efCard" title="Ekin ve FİZ deney yardımcısını aç/kapat">
      <span class="ef-toggle-ico">${FIZ_SVG}</span>
      <span>Ekin &amp; FİZ</span>
      <span class="ef-status-dot" aria-hidden="true"></span>
    </button>
  `;
  document.body.appendChild(dock);

  const cardEl = dock.querySelector('#efCard');
  const bodyEl = dock.querySelector('#efBody');
  const toggleBtn = dock.querySelector('#efToggleBtn');
  const closeBtn = dock.querySelector('#efCloseBtn');

  function renderDock() {
    dock.querySelectorAll('.ef-tab').forEach((btn) => {
      const act = btn.dataset.efTab === activeSpeaker;
      btn.classList.toggle('active', act);
      btn.setAttribute('aria-selected', String(act));
    });

    if (activeSpeaker === 'ekin') {
      const ctx = activeSim?.context || activeSim?.outcome || 'Bu deneyde değişkenleri değiştirip sonucun grafikte nasıl davrandığını inceleyebilirsin.';
      const tip = activeSim?.misconception
        ? `Dikkat: ${activeSim.misconception}`
        : (activeSim?.steps?.[0] ? `İlk adım: ${activeSim.steps[0]}` : 'İlk ölçüm için alttaki Başlat düğmesine bas.');
      bodyEl.innerHTML = `
        <div class="ef-avatar">${EKIN_SVG}</div>
        <div class="ef-text-col">
          <span class="ef-speaker">Ekin · Fizik Rehberi</span>
          <p class="ef-msg">${escapeHtml(ctx)}</p>
          <p class="ef-note">${escapeHtml(tip)}</p>
        </div>
      `;
    } else {
      const stepHint = activeSim?.steps?.[0]
        ? `Öneri: ${activeSim.steps[0]}`
        : 'Ölçüm düğmesiyle birkaç nokta kaydedip eğriyi karşılaştır.';
      bodyEl.innerHTML = `
        <div class="ef-avatar">${FIZ_SVG}</div>
        <div class="ef-text-col">
          <span class="ef-speaker">FİZ · Deney Robotu</span>
          <p class="ef-msg">${escapeHtml(fizMessage)}</p>
          <p class="ef-note">${escapeHtml(stepHint)}</p>
        </div>
      `;
    }
  }

  const setOpen = (open) => {
    isOpen = !!open;
    cardEl.classList.toggle('hidden', !isOpen);
    toggleBtn.setAttribute('aria-expanded', String(isOpen));
    if (isOpen) renderDock();
  };

  toggleBtn.addEventListener('click', () => setOpen(!isOpen));
  closeBtn.addEventListener('click', () => setOpen(false));
  dock.querySelectorAll('.ef-tab').forEach((btn) => {
    btn.addEventListener('click', () => {
      activeSpeaker = btn.dataset.efTab;
      renderDock();
    });
  });

  // 2) 3D Home interactive guide modal (opens when clicking 3D FİZ on teacher desk)
  const homeOverlay = document.createElement('div');
  homeOverlay.id = 'ekinFizHomeModal';
  homeOverlay.className = 'ef-home-overlay hidden';
  homeOverlay.setAttribute('role', 'dialog');
  homeOverlay.setAttribute('aria-modal', 'true');
  homeOverlay.setAttribute('aria-label', 'Ekin ve FİZ Laboratuvar Rehberi');
  homeOverlay.innerHTML = `
    <div class="ef-home-sheet">
      <div class="ef-home-pair" style="justify-content:space-between;">
        <div class="ef-home-pair">
          <div class="ef-home-avatars">${EKIN_SVG}${FIZ_SVG}</div>
          <div>
            <div style="font-size:16px;font-weight:500;">Ekin &amp; FİZ</div>
            <div style="font-size:12.5px;color:var(--text-secondary);">Fizik Stüdyo · Deney Rehberi</div>
          </div>
        </div>
        <button type="button" class="ef-close" id="efHomeClose" aria-label="Rehberi kapat">&times;</button>
      </div>
      <p style="margin:0;font-size:13.5px;line-height:1.5;color:var(--text-secondary);">
        Merhaba. Ben <strong>Ekin</strong>, yanımdaki deney robotu <strong>FİZ</strong>. Hangi sınıfın laboratuvar masasına geçelim? Deney sırasında sol alttaki <strong>Ekin &amp; FİZ</strong> düğmesinden her an ipucu alabilirsin.
      </p>
      <div class="ef-home-grid">
        <button type="button" class="ef-home-choice" data-ef-grade="9">
          <strong>9. Sınıf Masası</strong>
          <span>Kuvvet, Arşimet ve ısı</span>
        </button>
        <button type="button" class="ef-home-choice" data-ef-grade="10">
          <strong>10. Sınıf Masası</strong>
          <span>Hareket, atışlar ve elektrik</span>
        </button>
        <button type="button" class="ef-home-choice" data-ef-grade="11">
          <strong>11. Sınıf Masası</strong>
          <span>Dinamik, optik ve manyetizma</span>
        </button>
        <button type="button" class="ef-home-choice" data-ef-grade="12">
          <strong>12. Sınıf Masası</strong>
          <span>Jiroskop, dalga ve modern fizik</span>
        </button>
      </div>
      <div style="display:flex;gap:8px;justify-content:flex-end;">
        <button type="button" class="t-btn" id="efHomeSandbox">Serbest Laboratuvar</button>
        <button type="button" class="t-btn primary" id="efHomeRandom">Önerilen Deneyi Aç</button>
      </div>
    </div>
  `;
  document.body.appendChild(homeOverlay);

  const closeHomeGuide = () => homeOverlay.classList.add('hidden');
  homeOverlay.querySelector('#efHomeClose').addEventListener('click', closeHomeGuide);
  homeOverlay.addEventListener('click', (e) => { if (e.target === homeOverlay) closeHomeGuide(); });
  homeOverlay.querySelectorAll('[data-ef-grade]').forEach((btn) => {
    btn.addEventListener('click', () => {
      closeHomeGuide();
      onPickGrade?.(Number(btn.dataset.efGrade));
    });
  });
  homeOverlay.querySelector('#efHomeSandbox').addEventListener('click', () => {
    closeHomeGuide();
    onOpenSandbox?.();
  });
  homeOverlay.querySelector('#efHomeRandom').addEventListener('click', () => {
    closeHomeGuide();
    onOpenRandomSim?.();
  });

  renderDock();

  return {
    setSimulation(sim) {
      activeSim = sim || null;
      fizMessage = sim
        ? `${sim.code} hazır. Parametreleri değiştirip sağdaki canlı grafiği gözlemle.`
        : 'Sürgüleri oynat veya deneyi başlat; ölçümleri birlikte izleyelim.';
      if (isOpen) renderDock();
    },
    react(message) {
      if (!message) return;
      fizMessage = message;
      activeSpeaker = 'fiz';
      if (isOpen) renderDock();
    },
    openHomeGuide() {
      homeOverlay.classList.remove('hidden');
    }
  };
}
