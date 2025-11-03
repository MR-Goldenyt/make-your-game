// scripts/mainMenu.js
export function createMainMenu(onStart, onOpenOptions = null, onOpenPlayerSelect = null) {
  const MENU_KEY = 'mainMenuLastFocus';
  const prev = document.getElementById('mainMenu');
  if (prev) prev.remove();

  const root = document.createElement('div');
  root.id = 'mainMenu';

  // CRT frame
  const crt = document.createElement('div');
  crt.className = 'menu-crt';
  crt.innerHTML = `
    <div class="scan"></div>
    <div class="menu-inner">
      <h1 class="menu-title">COSMOBLAST</h1>
      <div class="menu-buttons">
        <button class="btn8 primary" id="btnStart" type="button">
          Start Game
          <span class="hint">Press Enter</span>
        </button>
        <button class="btn8 primary" id="btnPlayer" type="button">Player Select</button>
        <button class="btn8 primary" id="btnOptions" type="button">Options</button>
      </div>
      <div class="menu-panel" id="menuPanel">
        <h2>How to Play</h2>
        <p>Move with <strong>WASD</strong> or <strong>Arrows</strong>. Shoot with <strong>Space</strong>, dash with <strong>Shift</strong>.</p>
        <p>Waves intensify every 15s. Survive and chase the high score.</p>
      </div>
    </div>
  `;

  root.appendChild(crt);
  document.body.appendChild(root);

  // Ensure static background is visible while menu is open
  const menuBg = document.getElementById('menuBg');
  if (menuBg) menuBg.style.display = 'block';

  // Buttons
  const btnStart = root.querySelector('#btnStart');
  const btnPlayer = root.querySelector('#btnPlayer');
  const btnOptions = root.querySelector('#btnOptions');
  const panel = root.querySelector('#menuPanel');
  const focusables = [btnStart, btnPlayer, btnOptions];

  // Hint span
  const hintSpan = btnStart.querySelector('.hint');

  // Labels mapping to avoid span being included
  const labels = {
    btnStart: 'Start Game',
    btnPlayer: 'Player Select',
    btnOptions: 'Options'
  };

  const setPanel = (title, text) => {
    panel.innerHTML = `<h2>${title}</h2><p>${text}</p>`;
  };

  // Hover/Focus context text
  let hoveredButton = null;
  focusables.forEach(btn => {
    btn.addEventListener('mouseenter', () => {
      setPanel(labels[btn.id],
        btn.id === 'btnStart' ? 'Begin your run. Countdown, then blast off.'
          : btn.id === 'btnPlayer' ? 'Pick your ship/model before launching.'
            : 'Audio, difficulty, and accessibility settings.'
      );
      hoveredButton = btn;
      focusBtn(btn);
    });

    // Uncomment if you want hoveredButton to reset on mouse leave
    // btn.addEventListener('mouseleave', () => hoveredButton = null);

    btn.addEventListener('focus', () => {
      setPanel(labels[btn.id],
        btn.id === 'btnStart' ? 'Begin your run. Countdown, then blast off.'
          : btn.id === 'btnPlayer' ? 'Pick your ship/model before launching.'
            : 'Audio, difficulty, and accessibility settings.'
      );
      focusBtn(btn);
    });
  });

  // Actions
  function closeMenu() {
    root.style.display = 'none';
    if (menuBg) menuBg.style.display = 'none';
  }

  btnStart.addEventListener('click', () => {
    localStorage.setItem(MENU_KEY, 0);
    closeMenu();
    if (typeof onStart === 'function') onStart();
  });

  btnPlayer.addEventListener('click', () => {
    localStorage.setItem(MENU_KEY, 1);
    if (typeof onOpenPlayerSelect === 'function') onOpenPlayerSelect();
  });

  btnOptions.addEventListener('click', () => {
    localStorage.setItem(MENU_KEY, 2);
    if (typeof onOpenOptions === 'function') onOpenOptions();
  });

  // Keyboard navigation
  let i = parseInt(localStorage.getItem(MENU_KEY)) || 0;
  hoveredButton = null;

  function focusBtn(target) {
    let idx;

    if (target instanceof HTMLElement) {
      // If a button element is passed, find its index
      idx = focusables.indexOf(target);
      if (idx === -1) return; // Not in focusables, do nothing
    } else {
      // If an index is passed, wrap it
      idx = (target + focusables.length) % focusables.length;
    }

    i = idx;
    moveHint(focusables[i]);
  }

  function moveHint(btn) {
    if (!btn) return;
    if (hintSpan.parentElement) hintSpan.parentElement.removeChild(hintSpan);
    btn.appendChild(hintSpan);
    btn.focus()
  }

  root.addEventListener('keydown', (e) => {
    const k = e.key.toLowerCase();
    if (k === 'enter') {
      e.preventDefault();
      if (hoveredButton) hoveredButton.click();
      else focusables[i].click();
    } else if (k === 'arrowdown' || k === 'tab') {
      e.preventDefault();
      focusBtn(i + 1);
    } else if (k === 'arrowup') {
      e.preventDefault();
      focusBtn(i - 1);
    }
  });

  // Initial focus and hint
  setTimeout(() => focusBtn(i), 0);

  return root;
}