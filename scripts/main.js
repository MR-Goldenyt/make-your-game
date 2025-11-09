import { createMainMenu } from './mainMenu.js';

// ------------------------------
// Pause controller (global)
// ------------------------------
(function initCosmoPause() {
  const po = () => document.getElementById('pauseOverlay');
  let paused = false;
  let gameCtl = null;
  let gameLoaded = false;

  function destroyGameIfAny() {
    try { gameCtl?.teardown?.(); } catch { }
    gameCtl = null;
    gameLoaded = false;
    document.getElementById('gameArea')?.replaceChildren();
  }

  async function hardRestart() {
    destroyGameIfAny();
    await startGame();
  }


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
    const menuBtn = document.getElementById('menuBtn');
    const pauseOverlay = document.getElementById('pauseOverlay');
    const pauseButtons = [resumeBtn, restartBtn, menuBtn];
    let pauseIdx = 0;

    // ✅ Continue: just unpause
    resumeBtn?.addEventListener('click', () => api.setPaused(false));

    // ✅ Restart: cleanly restart a fresh game instance
    restartBtn?.addEventListener('click', async () => {
      try {
        api.setPaused(false);
        await hardRestart();
      } catch (err) {
        console.error('[restart] failed; reloading:', err);
        location.reload();
      }
    });

    // ✅ Main Menu: stop the game and show menu
    menuBtn?.addEventListener('click', async () => {
      // try {
      //   api.setPaused(true);
      //   window.dispatchEvent(new CustomEvent('game:terminate'));
      //   destroyGameIfAny();
      //   document.getElementById('pauseOverlay')?.removeAttribute('data-show');
      //   showMenu();
      // } catch (err) {
      //   console.error('[menu] failed; reloading:', err);
      //   location.reload();
      // }

      location.reload();
    });

    function focusPauseBtn(target) {
      let idx;
      if (target instanceof HTMLElement) {
        idx = pauseButtons.indexOf(target);
        if (idx === -1) return;
      } else {
        idx = (target + pauseButtons.length) % pauseButtons.length;
      }
      pauseIdx = idx;
      pauseButtons[pauseIdx].focus();
    }

    pauseButtons.forEach(btn => {
      btn.addEventListener('mouseenter', () => {
        focusPauseBtn(btn);
      });
      btn.addEventListener('focus', () => {
        focusPauseBtn(btn);
      });
    });

    // Attach keydown to window for reliable event capture
    function pauseMenuKeyHandler(e) {
      if (!pauseOverlay || pauseOverlay.getAttribute('data-show') !== 'true') return;
      const k = e.key.toLowerCase();
      if (k === 'enter' || k === ' ') {
        e.preventDefault();
        pauseButtons[pauseIdx].click();
      } else if (k === 'arrowdown' || (k === 'tab' && !e.shiftKey)) {
        e.preventDefault();
        focusPauseBtn(pauseIdx + 1);
      } else if (k === 'arrowup' || (k === 'tab' && e.shiftKey)) {
        e.preventDefault();
        focusPauseBtn(pauseIdx - 1);
      }
    }
    window.addEventListener('keydown', pauseMenuKeyHandler);

    // Focus overlay and first button when shown
    function tryFocusPause() {
      if (pauseOverlay && pauseOverlay.getAttribute('data-show') === 'true') {
        setTimeout(() => {
          pauseOverlay.tabIndex = 0;
          pauseOverlay.focus();
          focusPauseBtn(0);
        }, 0);
      }
    }
    // Observe pauseOverlay visibility
    const observer = new MutationObserver(tryFocusPause);
    if (pauseOverlay) {
      observer.observe(pauseOverlay, { attributes: true, attributeFilter: ['data-show'] });
    }

    // Prevent tabbing out of overlay
    pauseButtons.forEach(btn => {
      btn.addEventListener('blur', () => {
        if (pauseOverlay && pauseOverlay.getAttribute('data-show') === 'true') {
          setTimeout(() => {
            if (!pauseButtons.some(b => b === document.activeElement)) {
              pauseOverlay.focus();
            }
          }, 0);
        }
      });
    });

    // Always refocus overlay if user tries to tab out
    pauseButtons.forEach(btn => {
      btn.addEventListener('blur', () => {
        if (pauseOverlay && pauseOverlay.getAttribute('data-show') === 'true') {
          setTimeout(() => {
            if (!pauseButtons.some(b => b === document.activeElement)) {
              enablePauseOverlayFocus();
            }
          }, 0);
        }
      });
    });

    // Refocus overlay on ESC pause
    window.addEventListener('keydown', (e) => {
      if (pauseOverlay && pauseOverlay.getAttribute('data-show') === 'true' && document.activeElement !== pauseOverlay) {
        enablePauseOverlayFocus();
      }
    });
  });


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
      // Dynamically import the optionsMenu module
      const mod = await import('./optionsMenu.js');
      hideMenu(); // hide main menu while options are open

      // Create the options menu and provide a callback when it closes
      mod.createOptionsMenu(() => {
        location.reload();
        // showMenu(); // show main menu again after closing options
      });

    } catch (err) {
      console.error('[main] Failed to open Options menu:', err);
    }
  }
  async function openPlayerSelect() {
    try {
      const mod = await import('./playerSelect.js');
      hideMenu()
      mod.createPlayerSelectMenu(
        (selected) => { console.log('[main] Selected:', selected); },
        () => { location.reload() }
      );
      console.log('[main] Player Select menu hook not implemented.');
    } catch (err) {
      showMenu()
      console.error('[main] Failed to open Player Select menu:', err);
    }
  }

  // ------------------------------
  // Game loading
  // ------------------------------

  async function startGame() {
    hideMenu();
    try {
      destroyGameIfAny(); // always clear before new start

      const { createGame } = await import('./game.js');
      const root = document.getElementById('gameArea');
      gameCtl = createGame({ root }); // fresh new instance

      gameLoaded = true;
      window.cosmo.setPaused(false);
    } catch (err) {
      console.error('[main] Failed to start game.js:', err);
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
    // // ENTER to start from menu (optional convenience)
    // if (e.key === 'Enter' && menuVisible()) {
    //   // Do not block ESC anywhere
    //   e.preventDefault();
    //   startGame();
    //   return;
    // }

    // ESC to toggle pause only when game is running and menu is hidden
    if (e.key === 'Escape') {
      // Prevent pause menu if end-game menu is visible
      const endGameMenu = document.getElementById('endGameMenuWrapper');
      if (endGameMenu) return;
      if (gameLoaded && !menuVisible()) {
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

})();