// scripts/mainMenu.js
// Retro (CRT) main menu. We never trap or preventDefault() Escape,
// so your existing ESC-to-pause continues to work.

export function createMainMenu(onStart, onOpenOptions = null, onOpenPlayerSelect = null) {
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
        <button class="btn8" id="btnPlayer" type="button">Player Select</button>
        <button class="btn8" id="btnOptions" type="button">Options</button>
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
  const btnOptions = root.querySelector('#btnOptions');
  const btnPlayer = root.querySelector('#btnPlayer');
  const panel = root.querySelector('#menuPanel');

  const setPanel = (title, text) => {
    panel.innerHTML = `<h2>${title}</h2><p>${text}</p>`;
  };

  // Hover/Focus context text (retro UX)
  btnStart.addEventListener('mouseenter', () => setPanel('Start Game', 'Begin your run. Countdown, then blast off.'));
  btnPlayer.addEventListener('mouseenter', () => setPanel('Player Select', 'Pick your ship/model before launching.'));
  btnOptions.addEventListener('mouseenter', () => setPanel('Options', 'Audio, difficulty, and accessibility settings.'));

  btnStart.addEventListener('focus', () => setPanel('Start Game', 'Begin your run. Countdown, then blast off.'));
  btnPlayer.addEventListener('focus', () => setPanel('Player Select', 'Pick your ship/model before launching.'));
  btnOptions.addEventListener('focus', () => setPanel('Options', 'Audio, difficulty, and accessibility settings.'));

  // Actions
  function closeMenu() {
    root.style.display = 'none';
    if (menuBg) menuBg.style.display = 'none';
  }

  btnStart.addEventListener('click', () => {
    closeMenu();
    if (typeof onStart === 'function') onStart();
  });

  btnOptions.addEventListener('click', () => {
    if (typeof onOpenOptions === 'function') {
      onOpenOptions();
    } else {
      console.log('[menu] Options menu hook not provided.');
    }
  });

  btnPlayer.addEventListener('click', () => {
    if (typeof onOpenPlayerSelect === 'function') {
      onOpenPlayerSelect();
    } else {
      console.log('[menu] Player Select hook not provided.');
    }
  });

  // Keyboard: Enter -> Start; Up/Down/Tab to cycle. We DO NOT trap Escape.
  const focusables = [btnStart, btnPlayer, btnOptions];
  let i = 0;
  function focusBtn(idx) {
    i = (idx + focusables.length) % focusables.length;
    focusables[i].focus();
  }
  root.addEventListener('keydown', (e) => {
    const k = e.key.toLowerCase();
    if (k === 'enter') {
      e.preventDefault();
      btnStart.click();
    } else if (k === 'arrowdown' || k === 'tab') {
      e.preventDefault();
      focusBtn(i + 1);
    } else if (k === 'arrowup') {
      e.preventDefault();
      focusBtn(i - 1);
    }
    // NOTE: we intentionally DO NOT preventDefault() on Escape
    // so your game-level ESC handler continues to work.
  });

  // Initial focus for keyboard users
  setTimeout(() => focusBtn(0), 0);

  return root;
}
