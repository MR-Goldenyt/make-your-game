// scripts/endGameMenu.js
// End-game menu matching main menu style

export function createEndGameMenu({ score, win, onReturnToMenu }) {
  // Remove any existing end-game menu
  const prev = document.getElementById('endGameMenuWrapper');
  if (prev) prev.remove();

  // Show static menu background if present
  const menuBg = document.getElementById('menuBg');
  if (menuBg) menuBg.style.display = 'block';

  // Wrapper for centering and backdrop
  const wrapper = document.createElement('div');
  wrapper.id = 'endGameMenuWrapper';
  Object.assign(wrapper.style, {
    position: 'fixed',
    inset: '0',
    zIndex: '30',
    display: 'grid',
    placeItems: 'center',
    padding: '24px',
    background: 'rgba(0,0,0,.45)',
    backdropFilter: 'blur(3px)',
    webkitBackdropFilter: 'blur(3px)'
  });

  // CRT frame and menu content
  const root = document.createElement('div');
  root.id = 'endGameMenu';
  root.className = 'menu-crt';
  root.tabIndex = 0;
  root.innerHTML = `
    <div class="scan"></div>
    <div class="menu-inner" style="grid-template-columns: 1fr;">
      <h1 class="menu-title">${win ? 'CONGRATULATIONS!' : 'GAME OVER'}</h1>
      <div class="menu-panel" style="margin-top:18px;text-align:center;min-height:unset;">
        <h2 style="color:#a8ffbf;">Your score is: <span style="color:#fff;">${score}</span></h2>
        <p style="margin-top:18px;font-size:1.1em;">Press <b>ESC</b> to return to the main menu</p>
      </div>
    </div>
  `;

  wrapper.appendChild(root);
  document.body.appendChild(wrapper);
  root.focus();

  // Listen for ESC on window so it works even if menu loses focus
  function handleEsc(e) {
    if (
      e.key === 'Escape' &&
      document.getElementById('endGameMenuWrapper')
    ) {
      e.preventDefault();
      cleanup();
      if (typeof onReturnToMenu === 'function') onReturnToMenu();
    }
  }
  window.addEventListener('keydown', handleEsc);
  setTimeout(() => root.focus(), 0);
  // Remove listener on cleanup
  function cleanup() {
    // wrapper.remove();
    // if (menuBg) menuBg.style.display = 'none';
    // window.removeEventListener('keydown', handleEsc);
    location.reload(); // Simple way to reset state
  }

  return wrapper;
}
