// Create the end game screen showing victory or defeat
export function createEndGameMenu({ score, win, timeInSeconds, onReturnToMenu }) {
  const prev = document.getElementById('endGameMenuWrapper');
  if (prev) prev.remove();

  const menuBg = document.getElementById('menuBg');
  if (menuBg) menuBg.style.display = 'block';

  const wrapper = document.createElement('div');
  wrapper.id = 'endGameMenuWrapper';
  Object.assign(wrapper.style, {
    position: 'fixed',
    inset: '0',
    zIndex: '4', // z-overlay layer (highest)
    display: 'grid',
    placeItems: 'center',
    padding: '24px',
    background: 'rgba(0,0,0,.45)',
    backdropFilter: 'blur(3px)',
    webkitBackdropFilter: 'blur(3px)'
  });

  // Special message for winning in 5+ minutes
  const showHardMessage = win;
  const extraMessage = showHardMessage 
    ? '<p style="margin-top:12px;font-size:1.2em;color:#ffd700;font-weight:bold;">When in doubt, stay HARD!</p>' 
    : '';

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
        ${extraMessage}
        <p style="margin-top:18px;font-size:1.1em;">Press <b>ESC</b> to return to the main menu</p>
      </div>
    </div>
  `;

  wrapper.appendChild(root);
  document.body.appendChild(wrapper);
  root.focus();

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
  function cleanup() {
    location.reload(); // Simple way to reset state
  }

  return wrapper;
}
