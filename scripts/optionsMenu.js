// scripts/optionsMenu.js
const optionsMenu_KEY = 'optionsMenuLastFocus';

export function createOptionsMenu(onBack) {
  const menuBg = document.getElementById('menuBg');
  if (menuBg) menuBg.style.display = 'block';

  const prev = document.getElementById('optionsWrapper');
  if (prev) prev.remove();

  const wrapper = document.createElement('div');
  wrapper.id = 'optionsWrapper';
  Object.assign(wrapper.style, {
    position: 'fixed',
    inset: '0',
    zIndex: '3',
    display: 'grid',
    placeItems: 'center',
    padding: '24px',
    background: 'rgba(0,0,0,.45)',
    backdropFilter: 'blur(3px)',
    webkitBackdropFilter: 'blur(3px)'
  });

  const root = document.createElement('div');
  root.id = 'optionsMenu';
  root.className = 'menu-crt';
  root.innerHTML = `
      <div class="scan"></div>
      <div class="menu-inner">
        <h1 class="menu-title">OPTIONS</h1>
        <div class="menu-buttons" style="display:flex;flex-direction:column;gap:12px;">
          <div class="option-row" id="rowGeneral" style="display:flex;flex-direction:column;align-items:center;gap:8px;">
            <label for="generalVolume">Master Volume</label>
            <input type="range" id="generalVolume" min="0" max="100">
          </div>
          <div class="option-row" id="rowEffects" style="display:flex;flex-direction:column;align-items:center;gap:8px;">
            <label for="effectsVolume">Effects Volume</label>
            <input type="range" id="effectsVolume" min="0" max="100">
          </div>
          <div class="option-row" id="rowBGM" style="display:flex;flex-direction:column;align-items:center;gap:8px;">
            <label for="bgmVolume">BGM Volume</label>
            <input type="range" id="bgmVolume" min="0" max="100">
          </div>
          <div class="option-row" id="rowGUIScale" style="display:flex;flex-direction:column;align-items:center;gap:8px;">
            <label for="guiScale">GUI Scale</label>
            <input type="range" id="guiScale" min="20" max="100">
          </div>
          <div class="option-row" id="fpsOption" style="display:flex;align-items:center;justify-content:center;gap:8px;padding:4px 0;">
            <span style="color:#fff;">FPS Cap</span>
            <button id="fpsLeft" style="width:24px;height:24px;">◀</button>
            <span id="fpsValue" style="color:#00ff00;min-width:40px;text-align:center;font-weight:bold;"></span>
            <button id="fpsRight" style="width:24px;height:24px;">▶</button>
          </div>
          <button class="btn8" id="btnBack">Back</button>
        </div>
        <div class="menu-panel" id="optionsInfo" style="margin-top:16px;">
          <h2>Settings</h2>
          <p>Hover or focus on an option to see details here.</p>
        </div>
      </div>
  `;

  wrapper.appendChild(root);
  document.body.appendChild(wrapper);
  const info = root.querySelector('#optionsInfo');

  // --- SLIDERS ---
  const sliders = [
    { id: 'generalVolume', key: 'volumeGeneral', rowId: 'rowGeneral', label: 'Master Volume', description: 'Controls the overall game volume for music, sound effects, and UI audio.' },
    { id: 'effectsVolume', key: 'volumeEffects', rowId: 'rowEffects', label: 'Effects Volume', description: 'Adjust the volume of sound effects like explosions, lasers, and UI clicks.' },
    { id: 'bgmVolume', key: 'volumeBGM', rowId: 'rowBGM', label: 'BGM Volume', description: 'Controls the volume of background music only.' },
    { id: 'guiScale', key: 'guiScale', rowId: 'rowGUIScale', label: 'GUI Scale', description: 'Adjust the size of the user interface.' }
  ];

  sliders.forEach(({ id, key, rowId, label, description }) => {
    const slider = root.querySelector(`#${id}`);
    const row = root.querySelector(`#${rowId}`);
    slider.value = parseInt(localStorage.getItem(key) ?? 100);

    slider.addEventListener('input', () => {
      localStorage.setItem(key, slider.value);
      window.dispatchEvent(new CustomEvent(`settings:${key}`, { detail: { value: slider.value } }));
    });

    const fullDesc = `<h2>${label}</h2><p>${description}</p><p style="margin-top:4px;font-size:0.85em;color:#aaa;">Right-click or press "R" to reset</p>`;
    row.addEventListener('mouseenter', () => info.innerHTML = fullDesc);
    row.addEventListener('focus', () => info.innerHTML = fullDesc);
    row.addEventListener('contextmenu', (e) => { e.preventDefault(); slider.value = 100; slider.dispatchEvent(new Event('input')); });
    row.addEventListener('keydown', (e) => { if (e.key.toLowerCase() === 'r') { slider.value = 100; slider.dispatchEvent(new Event('input')); e.preventDefault(); } });
    row.tabIndex = 0;
  });

  // --- FPS CAP ---
  // Available FPS options
  const fpsValues = [60, 75, 120, 144, 165, 240, 300, 360];
  let monitorRefreshRate = 60; // fallback
  let frames = 0;
  let lastTime = performance.now();

  // Elements
  const fpsRow = root.querySelector('#fpsOption');
  const fpsValueEl = root.querySelector('#fpsValue');
  const fpsLeft = root.querySelector('#fpsLeft');
  const fpsRight = root.querySelector('#fpsRight');

  // Read saved FPS once
  let savedFps = parseInt(localStorage.getItem('fpsCap')) || 60;

  fpsValueEl.textContent = savedFps; // Always display immediately

  // Current allowed FPS (initial assumption)
  let currentFpsValues = fpsValues.filter(fps => fps <= monitorRefreshRate);
  let currentFpsIndex = currentFpsValues.includes(savedFps)
    ? currentFpsValues.indexOf(savedFps)
    : currentFpsValues.length - 1;

  // Save + update UI
  function updateFpsDisplay() {
    const fps = currentFpsValues[currentFpsIndex];
    fpsValueEl.textContent = fps;
    localStorage.setItem('fpsCap', fps);
    savedFps = fps; // keep cache in sync
    window.dispatchEvent(new CustomEvent('settings:fpsCap', { detail: { fps } }));
  }

  // Change FPS with buttons/keys
  function changeFps(delta) {
    currentFpsIndex = (currentFpsIndex + delta + currentFpsValues.length) % currentFpsValues.length;
    updateFpsDisplay();
  }

  // Refresh‑rate detection loop (safe version)
  function detectRefreshRate() {
    // Skip when hidden (e.g., alt‑tab)
    if (document.visibilityState === 'visible') {
      frames++;
      const now = performance.now();
      const elapsed = now - lastTime;

      if (elapsed >= 1000) {
        const measured = Math.round(frames / (elapsed / 1000));

        // Only update if value is sane (between 30–1000 Hz)
        if (measured >= 30 && measured <= 1000) {
          monitorRefreshRate = measured;
          const allowed = fpsValues.filter(fps => fps <= monitorRefreshRate);

          // If saved FPS is invalid, reset to 60 or closest allowed
          if (!allowed.includes(savedFps)) {
            savedFps = 60; // default fallback
            if (!allowed.includes(savedFps)) {
              // pick the highest allowed FPS ≤ monitor refresh
              savedFps = allowed[allowed.length - 1];
            }
            currentFpsValues = allowed;
            currentFpsIndex = currentFpsValues.indexOf(savedFps);
            updateFpsDisplay();
          } else {
            currentFpsValues = allowed;
          }
        }

        frames = 0;
        lastTime = now;
      }
    }
    requestAnimationFrame(detectRefreshRate);
  }
  requestAnimationFrame(detectRefreshRate);


  // Attach button/key events
  fpsLeft.addEventListener('click', () => changeFps(-1));
  fpsRight.addEventListener('click', () => changeFps(1));
  fpsRow.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') { changeFps(-1); e.preventDefault(); }
    else if (e.key === 'ArrowRight') { changeFps(1); e.preventDefault(); }
  });

  // Hover info
  fpsRow.addEventListener('mouseenter', () => info.innerHTML = `<h2>FPS Cap</h2><p>Limits the maximum frames per second. Choose higher for smoother gameplay or lower to save performance.</p><p style="margin-top:4px;font-size:0.85em;color:#aaa;">Only FPS <= your monitor's refresh rate are shown</p>`);
  fpsRow.addEventListener('focus', () => info.innerHTML = `<h2>FPS Cap</h2><p>Limits the maximum frames per second. Choose higher for smoother gameplay or lower to save performance.</p><p style="margin-top:4px;font-size:0.85em;color:#aaa;">Only FPS <= your monitor's refresh rate are shown</p>`);

  fpsRow.tabIndex = 0;
  fpsLeft.tabIndex = -1;
  fpsRight.tabIndex = -1;

  // --- BACK BUTTON ---
  const btnBack = root.querySelector('#btnBack');
  btnBack.addEventListener('click', () => { wrapper.remove(); onBack?.(); });

  // --- FOCUS AND HOVER LOGIC ---
  const focusableOptions = sliders.map(s => root.querySelector(`#${s.rowId}`)).concat([fpsRow]);
  const allFocusables = focusableOptions.concat([btnBack]);
  let keyboardIdx = parseInt(localStorage.getItem(optionsMenu_KEY)) ?? 0;

  allFocusables.forEach((el, i) => {
    if (!el.hasAttribute('tabindex')) el.tabIndex = 0;

    el.addEventListener('mouseenter', () => focusOption(i));
    el.addEventListener('focus', () => el.classList.add('active'));
    el.addEventListener('blur', () => el.classList.remove('active'));
    el.addEventListener('mousedown', () => el.classList.add('active'));
    el.addEventListener('mouseup', () => el.classList.remove('active'));
  });

  btnBack.addEventListener('mouseenter', () => { btnBack.classList.add('active'); btnBack.focus(); });
  btnBack.addEventListener('mouseleave', () => btnBack.classList.remove('active'));

  function focusOption(next) {
    // Remove active from all
    allFocusables.forEach(f => f.classList.remove('active'));

    // Wrap around all focusables
    if (next < 0) next = allFocusables.length - 1;
    else if (next >= allFocusables.length) next = 0;

    const el = allFocusables[next];
    el.classList.add('active');
    el.focus();

    // Update keyboardIdx only for sliders + FPS
    if (focusableOptions.includes(el)) {
      keyboardIdx = focusableOptions.indexOf(el);
      localStorage.setItem(optionsMenu_KEY, keyboardIdx);
    }
  }

  wrapper.addEventListener('keydown', (e) => {
    const key = e.key.toLowerCase();

    if (key === 'arrowdown' || (key === 'tab' && !e.shiftKey)) {
      e.preventDefault();
      const current = allFocusables.indexOf(document.activeElement);
      focusOption(current + 1);
    } else if (key === 'arrowup' || (key === 'tab' && e.shiftKey)) {
      e.preventDefault();
      const current = allFocusables.indexOf(document.activeElement);
      focusOption(current - 1);
    } else if (key === 'enter') {
      e.preventDefault();
      const activeEl = document.activeElement;
      if (activeEl === btnBack) btnBack.click();
    }
  });

  setTimeout(() => focusOption(keyboardIdx), 0);
  return wrapper;
}