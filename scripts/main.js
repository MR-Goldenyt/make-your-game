import { createMainMenu } from './mainMenu.js';

// Initialize the pause system and game lifecycle management
(function initCosmoPause() {
  const po = () => document.getElementById('pauseOverlay');
  let paused = false;
  let lastFocusedBeforeOverlay = null;
  let gameCtl = null;
  let gameLoaded = false;

  // Safely destroy the current game instance
  function destroyGameIfAny() {
    try { 
      gameCtl?.teardown?.(); 
    } catch (err) {
      console.warn('[restart] teardown error (continuing anyway):', err);
    }
    gameCtl = null;
    gameLoaded = false;
    document.getElementById('gameArea')?.replaceChildren();
  }

  // Completely restart the game from scratch
  async function hardRestart() {
    destroyGameIfAny();
    await startGame();
  }

  // Show or hide the pause overlay with proper focus management
  function renderOverlay() {
    const el = po();
    if (!el) return;
    if (paused) {
      el.setAttribute('data-show', 'true');
      // Make overlay visible to assistive tech when shown
      el.setAttribute('aria-hidden', 'false');
      // mark as a dialog for assistive tech and trap focus visually
      if (!el.hasAttribute('role')) el.setAttribute('role', 'dialog');
      el.setAttribute('aria-modal', 'true');
      // Attempt to set inert on the main game area so background isn't focusable
      const ga = document.getElementById('gameArea');
      try { if (ga && 'inert' in ga) ga.inert = true; } catch (e) { }
      // Focus the primary button if available
      const resume = document.getElementById('resumeBtn');
      if (resume) resume.focus();
    } else {
      // If the overlay (or a descendant) currently has focus, move focus away
      try {
        const active = document.activeElement;
        if (el.contains(active)) {
          // Blur the active element first to remove focus within the overlay
          try { active.blur(); } catch (e) { }
          // Try to restore the previously focused element (if valid and outside overlay)
          if (lastFocusedBeforeOverlay && !el.contains(lastFocusedBeforeOverlay) && typeof lastFocusedBeforeOverlay.focus === 'function') {
            try { lastFocusedBeforeOverlay.focus(); } catch (e) { document.body.focus(); }
          } else {
            // Fallback: focus the game area or body so no descendant remains focused when we hide
            const ga = document.getElementById('gameArea');
            try {
              if (ga && typeof ga.focus === 'function') ga.focus();
              else document.body.focus();
            } catch (e) { try { document.body.focus(); } catch (e) { } }
          }
        }
      } catch (e) { }

      el.removeAttribute('data-show');
      // Hide overlay from assistive tech when not shown — remove attribute instead of setting to true
      el.removeAttribute('aria-hidden');
      // remove dialog semantics
      if (el.getAttribute('role') === 'dialog') el.removeAttribute('role');
      el.removeAttribute('aria-modal');
      // remove inert from main game area
      const ga = document.getElementById('gameArea');
      try { if (ga && 'inert' in ga) ga.inert = false; } catch (e) { }
    }
  }

  const api = {
    isPaused: () => paused,
    setPaused: (next) => {
      if (paused === next) return;
      // Save focused element before showing overlay so we can restore it later
      if (next) {
        try { lastFocusedBeforeOverlay = document.activeElement; } catch (e) { lastFocusedBeforeOverlay = null; }
      } else {
        // Before hiding, if overlay contains focus we'll attempt to restore focus
        const el = po();
        try {
          const active = document.activeElement;
          if (el && el.contains(active)) {
            // attempt to focus previous target now (renderOverlay will also try)
            if (lastFocusedBeforeOverlay && typeof lastFocusedBeforeOverlay.focus === 'function') {
              try { lastFocusedBeforeOverlay.focus(); } catch (e) { document.body.focus(); }
            } else {
              const ga = document.getElementById('gameArea');
              if (ga && typeof ga.focus === 'function') ga.focus();
              else document.body.focus();
            }
          }
        } catch (e) { }
      }

      paused = !!next;
      renderOverlay();
      window.dispatchEvent(new CustomEvent('game:pause', { detail: { paused } }));
    },
    toggle: () => api.setPaused(!paused),
  };

  window.cosmo = Object.assign(window.cosmo || {}, api);

  window.addEventListener('DOMContentLoaded', () => {
    const resumeBtn = document.getElementById('resumeBtn');
    const restartBtn = document.getElementById('restartBtn');
    const menuBtn = document.getElementById('menuBtn');
    const pauseOverlay = document.getElementById('pauseOverlay');
    const pauseButtons = [resumeBtn, restartBtn, menuBtn];
    let pauseIdx = 0;

    resumeBtn?.addEventListener('click', () => api.setPaused(false));

    restartBtn?.addEventListener('click', async () => {
      try {
        api.setPaused(false);
        await hardRestart();
      } catch (err) {
        console.error('[restart] failed; reloading:', err);
        location.reload();
      }
    });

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

    function tryFocusPause() {
      if (pauseOverlay && pauseOverlay.getAttribute('data-show') === 'true') {
        setTimeout(() => {
          // make overlay programmatically focusable but keep it out of tab order
          pauseOverlay.tabIndex = -1;
          pauseOverlay.focus();
          focusPauseBtn(0);
        }, 0);
      }
    }
    const observer = new MutationObserver(tryFocusPause);
    if (pauseOverlay) {
      observer.observe(pauseOverlay, { attributes: true, attributeFilter: ['data-show'] });
    }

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
  });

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

  async function openOptions() {
    try {
      const mod = await import('./optionsMenu.js');
      hideMenu();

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

  async function startGame() {
    hideMenu();
    try {
      destroyGameIfAny();

      const { createGame } = await import('./game.js');
      const root = document.getElementById('gameArea');
      gameCtl = createGame({ root });
      gameLoaded = true;
      window.cosmo.setPaused(false);
    } catch (err) {
      console.error('[main] Failed to start game.js:', err);
      showMenu();
    }
  }

  try {
    const menuEl = createMainMenu(startGame, openOptions, openPlayerSelect);
    if (!menuEl) {
      console.error('[main] createMainMenu() returned nothing — check export/import.');
    } else {
      showMenu();
      //console.log('[main] Retro main menu created.');
    }
  } catch (err) {
    console.error('[main] Failed to create main menu:', err);
    showMenu();
  }

  window.addEventListener('keydown', (e) => {
    // // ENTER to start from menu (optional convenience)
    // if (e.key === 'Enter' && menuVisible()) {
    //   // Do not block ESC anywhere
    //   e.preventDefault();
    //   startGame();
    //   return;
    // }

    if (e.key === 'Escape') {
      // Prevent pause menu if end-game menu is visible
      const endGameMenu = document.getElementById('endGameMenuWrapper');
      if (endGameMenu) return;
      if (gameLoaded && !menuVisible()) {
        window.cosmo.toggle();
      }
    }
  });

  (function pathCheck() {
    const ok = document.querySelector('script[type="module"][src="./scripts/main.js"]');
    if (!ok) console.warn('[main] index.html should load ./scripts/main.js with a relative path.');
  })();

})();