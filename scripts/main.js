// scripts/main.js
// Boots the retro main menu and loads the game. Includes a robust ESC pause toggle.
// Works with game.js that listens to the 'game:pause' event and checks window.cosmo.isPaused().

import { createMainMenu } from './mainMenu.js';

// ------------------------------
// Pause controller (global)
// ------------------------------
(function initCosmoPause() {
  const po = () => document.getElementById('pauseOverlay');
  let paused = false;

  function renderOverlay() {
    const el = po();
    if (!el) return;
    if (paused) el.setAttribute('data-show', 'true');
    else el.removeAttribute('data-show');
  }

  // expose a small API
  const api = {
    isPaused: () => paused,
    setPaused: (next) => {
      if (paused === next) return;
      paused = !!next;
      renderOverlay();
      // Tell the game loop about the change
      window.dispatchEvent(new CustomEvent('game:pause', { detail: { paused } }));
    },
    toggle: () => api.setPaused(!paused),
  };

  // create / merge into window.cosmo
  window.cosmo = Object.assign(window.cosmo || {}, api);

  // wire overlay buttons if present
  window.addEventListener('DOMContentLoaded', () => {
    const resumeBtn = document.getElementById('resumeBtn');
    const restartBtn = document.getElementById('restartBtn');
    resumeBtn?.addEventListener('click', () => api.setPaused(false));
    restartBtn?.addEventListener('click', () => location.reload());
  });
})();

// ------------------------------
// Menu helpers
// ------------------------------
function menuVisible() {
  const el = document.getElementById('mainMenu');
  return !!el && el.style.display !== 'none';
}
function showMenu() {
  const mm = document.getElementById('mainMenu');
  const bg = document.getElementById('menuBg');
  if (mm) mm.style.display = 'grid';
  if (bg) bg.style.display = 'block';
}
function hideMenu() {
  const mm = document.getElementById('mainMenu');
  const bg = document.getElementById('menuBg');
  if (mm) mm.style.display = 'none';
  if (bg) bg.style.display = 'none';
}

// ------------------------------
// Optional submenus (hooks)
// ------------------------------
async function openOptions() {
  try {
    // const mod = await import('./optionsMenu.js');
    // mod.createOptionsMenu(() => showMenu());
    console.log('[main] Options menu hook not implemented.');
  } catch (err) {
    console.error('[main] Failed to open Options menu:', err);
  }
}
async function openPlayerSelect() {
  try {
    // const mod = await import('./playerSelectMenu.js');
    // mod.createPlayerSelectMenu(
    //   (selected) => { console.log('[main] Selected:', selected); startGame(); },
    //   () => showMenu()
    // );
    console.log('[main] Player Select menu hook not implemented.');
  } catch (err) {
    console.error('[main] Failed to open Player Select menu:', err);
  }
}

// ------------------------------
// Game loading
// ------------------------------
let gameLoaded = false;

async function startGame() {
  try {
    hideMenu();
    const gameModule = await import('./game.js');
    console.log('[main] Game loaded:', gameModule);
    gameLoaded = true;
    // make sure we start unpaused
    window.cosmo.setPaused(false);
  } catch (err) {
    console.error('[main] Failed to load game.js:', err);
    showMenu();
  }
}

// ------------------------------
// Build retro menu on load
// ------------------------------
try {
  const menuEl = createMainMenu(startGame, openOptions, openPlayerSelect);
  if (!menuEl) {
    console.error('[main] createMainMenu() returned nothing — check export/import.');
  } else {
    showMenu();
    console.log('[main] Retro main menu created.');
  }
} catch (err) {
  console.error('[main] Failed to create main menu:', err);
  showMenu();
}

// ------------------------------
// Keyboard: Enter starts if menu visible; ESC toggles pause if game loaded
// ------------------------------
window.addEventListener('keydown', (e) => {
  // ENTER to start from menu (optional convenience)
  if (e.key === 'Enter' && menuVisible()) {
    // Do not block ESC anywhere
    e.preventDefault();
    startGame();
    return;
  }

  // ESC to toggle pause only when game is running and menu is hidden
  if (e.key === 'Escape') {
    if (gameLoaded && !menuVisible()) {
      // We do not preventDefault here — just toggle pause state
      window.cosmo.toggle();
    }
  }
});

// ------------------------------
// Sanity check for script path
// ------------------------------
(function pathCheck() {
  const ok = document.querySelector('script[type="module"][src="./scripts/main.js"]');
  if (!ok) console.warn('[main] index.html should load ./scripts/main.js with a relative path.');
})();
