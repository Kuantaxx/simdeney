/**
 * Ekin & FİZ — Fizik Stüdyo Canlı Laboratuvar Rehberi
 * Ekin (ana karakter · lise fizik rehberi) ve FİZ (deney robotu)
 * hem 3B anasayfa kürsüsünde hem de 110 deneyin tamamında etkileşimli destek sunar.
 */

const EKIN_SVG = `
<svg viewBox="0 0 64 64" width="36" height="36" fill="none" aria-hidden="true">
  <!-- Sıcak editorial zemin -->
  <rect width="64" height="64" rx="14" fill="#ebe4d6"/>
  <circle cx="32" cy="30" r="22" fill="#f4efe4"/>

  <!-- Arka saç katmanı (omuz hizasında doğal dalgalı koyu kahverengi saç) -->
  <path d="M16.5 31c-.8-10.8 5.6-19 15.5-19s16.3 8.2 15.5 19c-.4 5.5 1.8 10.2 1.2 15.2-.5 4-3.4 6.8-6.9 7.6H22.2c-3.5-.8-6.4-3.6-6.9-7.6-.6-5 1.6-9.7 1.2-15.2z" fill="#2d1f18"/>
  <path d="M17.5 38.5c-1 4.2-.8 8.6 1.5 12.2 1.2 1.8 3.2 2.9 5.5 3.1h15c2.3-.2 4.3-1.3 5.5-3.1 2.3-3.6 2.5-8 1.5-12.2-1.8 5.6-5.2 9.4-14.5 9.4s-12.7-3.8-14.5-9.4z" fill="#211611"/>

  <!-- Omuzlar ve çam yeşili laboratuvar kazağı -->
  <path d="M11 64c1.6-10.2 7.8-15.4 21-15.4S51.4 53.8 53 64H11z" fill="#0f6b63"/>
  <path d="M11 64c1.2-6.8 4.6-11.2 10.6-13.5-2.6 3.5-3.9 8-4.4 13.5H11zm42 0c-1.2-6.8-4.6-11.2-10.6-13.5 2.6 3.5 3.9 8 4.4 13.5H53z" fill="#0b564f" opacity="0.55"/>

  <!-- Beyaz yakalı gömlek detayı -->
  <path d="M25.5 48.2L32 55.6l6.5-7.4-2.2-1.4-4.3 4.8-4.3-4.8-2.2 1.4z" fill="#fcfaf5"/>
  <path d="M25.5 48.2l3.8 5.4-5.2-1.7 1.4-3.7zm13 0l-3.8 5.4 5.2-1.7-1.4-3.7z" fill="#fcfaf5" stroke="#ded7c8" stroke-width="0.7" stroke-linejoin="round"/>
  <path d="M32 55.4V64" stroke="#0b564f" stroke-width="1" opacity="0.45"/>
  <!-- Minimal pirinç yaka rozeti -->
  <circle cx="40.5" cy="57.2" r="1.5" fill="#c59a4a"/>

  <!-- Boyun ve çene gölgesi -->
  <path d="M28 40.5h8v8.2c0 2.1-1.8 3.6-4 3.6s-4-1.5-4-3.6v-8.2z" fill="#e6b898"/>
  <path d="M28 41.2c1.2 1.7 2.5 2.5 4 2.5s2.8-.8 4-2.5v2.4c-1.2 1.1-2.5 1.7-4 1.7s-2.8-.6-4-1.7v-2.4z" fill="#d39e7c"/>

  <!-- Kulaklar ve zarif nokta küpeler -->
  <ellipse cx="21" cy="31.5" rx="1.9" ry="2.8" fill="#ebbda0"/>
  <ellipse cx="43" cy="31.5" rx="1.9" ry="2.8" fill="#ebbda0"/>
  <circle cx="21" cy="34.2" r="0.95" fill="#c59a4a"/>
  <circle cx="43" cy="34.2" r="0.95" fill="#c59a4a"/>

  <!-- Yüz formu -->
  <path d="M21.4 29.2c0-7.8 4.4-12.7 10.6-12.7s10.6 4.9 10.6 12.7c0 6.9-4.5 13-10.6 13s-10.6-6.1-10.6-13z" fill="#f3ccb0"/>
  <!-- Yumuşak yanak tonu -->
  <ellipse cx="25.2" cy="33.2" rx="2.7" ry="1.4" fill="#e39a82" opacity="0.32"/>
  <ellipse cx="38.8" cy="33.2" rx="2.7" ry="1.4" fill="#e39a82" opacity="0.32"/>

  <!-- İnce kaşlar -->
  <path d="M24.2 26.2c1.5-.9 3.4-1 4.9-.3" stroke="#3a2820" stroke-width="1.25" stroke-linecap="round"/>
  <path d="M34.9 25.9c1.5-.7 3.4-.6 4.9.3" stroke="#3a2820" stroke-width="1.25" stroke-linecap="round"/>

  <!-- Gözler (zarif badem kirpik hattı ve canlı bakış) -->
  <path d="M24.4 29.6c1.2-1.1 3.3-1.1 4.6 0" stroke="#241812" stroke-width="1.25" stroke-linecap="round"/>
  <circle cx="26.8" cy="30.2" r="1.55" fill="#2b1e17"/>
  <circle cx="27.3" cy="29.6" r="0.5" fill="#ffffff"/>

  <path d="M35 29.6c1.3-1.1 3.4-1.1 4.6 0" stroke="#241812" stroke-width="1.25" stroke-linecap="round"/>
  <circle cx="37.2" cy="30.2" r="1.55" fill="#2b1e17"/>
  <circle cx="37.7" cy="29.6" r="0.5" fill="#ffffff"/>

  <!-- Zarif burun ve sıcak gülümseme -->
  <path d="M32 30.8c-.2 1.6-.1 2.7.5 3.2" stroke="#cf9a7a" stroke-width="1.1" stroke-linecap="round"/>
  <path d="M28.6 36.6c1.9 1.7 4.9 1.7 6.8 0" stroke="#9e5a47" stroke-width="1.45" stroke-linecap="round"/>
  <path d="M30.4 38.5c1 .4 2.2.4 3.2 0" stroke="#d88f79" stroke-width="1" stroke-linecap="round" opacity="0.6"/>

  <!-- Ön saç katmanı (asimetrik perçem ve yanakları çerçeveleyen dalgalı tutamlar) -->
  <path d="M18.2 28.5c-.2-9.2 5.4-15.6 13.8-15.6 8.3 0 13.8 6.1 13.8 15.2-1.1-4.8-3.8-8.1-7.4-9.8-3.5 3.6-9.5 4.9-14.6 3.5-2.6 1.8-4.5 4-5.6 6.7z" fill="#3a2820"/>
  <!-- Sol ve sağ yüz çerçeveleyen akışkan tutamlar -->
  <path d="M20.2 23.8c-2.6 4.2-3.4 11.4-2.1 18.6.7 3.7 2.4 6.5 4.4 8.2-1.1-3.4-1.4-7.4-.9-11.6.5-4.4 1.3-8.5 1.4-12.5-1-.9-1.9-1.8-2.8-2.7z" fill="#36241c"/>
  <path d="M43.8 23.4c2.5 4.5 3.2 11.8 1.9 19-.7 3.7-2.4 6.5-4.4 8.2 1.1-3.4 1.4-7.4.9-11.6-.5-4.4-1.3-8.5-1.3-12.6 1-.9 2-1.9 2.9-3z" fill="#36241c"/>
  <!-- Saç parlaklık çizgileri -->
  <path d="M23.5 18.6c2.6-2.4 6.2-3.3 9.8-2.8" stroke="#624637" stroke-width="1.2" stroke-linecap="round" opacity="0.55"/>
  <path d="M37.8 17.5c2.2 1.2 3.8 3.2 4.6 5.6" stroke="#624637" stroke-width="1.1" stroke-linecap="round" opacity="0.45"/>
</svg>`;

const FIZ_SVG = `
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
    .ef-toggle-ico svg { width: 24px; height: 24px; border-radius: 6px; }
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
    .ef-avatar { flex-shrink: 0; }
    .ef-avatar svg { width: 36px; height: 36px; display: block; border-radius: 8px; }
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
    .ef-home-avatars svg { width: 42px; height: 42px; border-radius: 10px; }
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
