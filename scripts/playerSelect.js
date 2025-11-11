const playerMenu_KEY = 'playerSelectLastFocus';
const SELECTED_PLAYER_KEY = 'playerSelectedShip';

export function createPlayerSelectMenu(onSelect, onBack) {
    const menuBg = document.getElementById('menuBg');
    if (menuBg) menuBg.style.display = 'block';

    const prev = document.getElementById('playerSelectWrapper');
    if (prev) prev.remove();

    const wrapper = document.createElement('div');
    wrapper.id = 'playerSelectWrapper';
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
    root.id = 'playerSelectMenu';
    root.className = 'menu-crt';
    root.innerHTML = `
      <div class="scan"></div>
      <div class="menu-inner">
        <h1 class="menu-title">PLAYER SELECT</h1>
        <div class="menu-buttons">
          <button class="btn8 primary" id="btnNova" data-player="Nova">Nova</button>
          <button class="btn8 primary" id="btnBlaze" data-player="Blaze">Blaze</button>
          <button class="btn8 primary" id="btnBlink" data-player="Blink">Blink</button>
          <button class="btn8" id="btnBack">Back</button>
        </div>
        <div class="menu-panel" id="playerInfo">
          <h2>Select Your Ship</h2>
          <p>Each ship has unique traits — speed, power, and durability.</p>
        </div>
      </div>
    `;

    wrapper.appendChild(root);
    document.body.appendChild(wrapper);

    const btnNova = root.querySelector('#btnNova');
    const btnBlaze = root.querySelector('#btnBlaze');
    const btnBlink = root.querySelector('#btnBlink');
    const btnBack = root.querySelector('#btnBack');
    const info = root.querySelector('#playerInfo');

    const shipButtons = [btnNova, btnBlaze, btnBlink]; // Only ships track last focus
    const allButtons = [...shipButtons, btnBack];

    const descriptions = {
        Nova: 'Fast but lightly armored — perfect for skilled pilots.',
        Blaze: 'Balanced ship for all-around performance.',
        Blink: 'Heavy cannon and thick armor, slower movement.'
    };

    // --- Selection & asterisk ---
    function updateAsterisk(selected) {
        shipButtons.forEach(btn => {
            const name = btn.dataset.player;
            btn.textContent = name;
            if (name === selected) btn.textContent = `* ${name}`;
        });
    }

    let selectedPlayer = localStorage.getItem(SELECTED_PLAYER_KEY) || shipButtons[0].dataset.player;
    localStorage.setItem(SELECTED_PLAYER_KEY, selectedPlayer);
    updateAsterisk(selectedPlayer);

    // --- Hover/focus info panel (optimized) ---
    function updateInfo(btn) {
        const name = btn.dataset.player;
        const desc = descriptions[name];
        // Use textContent for better performance when possible
        info.innerHTML = `<h2>${name}</h2><p>${desc}</p>`;
        updateAsterisk(selectedPlayer);
    }

    shipButtons.forEach(btn => {
        const updateHandler = () => updateInfo(btn);
        btn.addEventListener('mouseenter', updateHandler, { passive: true });
        btn.addEventListener('focus', updateHandler, { passive: true });
    });

    // --- Handle selection for mouse & keyboard ---
    function selectShip(btn) {
        const name = btn.dataset.player;
        selectedPlayer = name;
        localStorage.setItem(SELECTED_PLAYER_KEY, name);
        updateAsterisk(name);

        // Update last-focused index only for ship buttons
        const idx = shipButtons.indexOf(btn);
        if (idx !== -1) localStorage.setItem(playerMenu_KEY, idx);

        // Apply focus after current stack to ensure it sticks
        setTimeout(() => {
            btn.focus();
            updateInfo(btn);
        }, 0);

        onSelect?.(name);
    }

    shipButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            selectShip(btn)
        });
    });

    // --- Back button ---
    btnBack.addEventListener('click', () => {
        wrapper.remove();
        onBack?.();
    });

    // --- Keyboard navigation with Shift+Tab ---
    let i = parseInt(localStorage.getItem(playerMenu_KEY)) || 0;

    function focusBtn(idx) {
        idx = (idx + allButtons.length) % allButtons.length;
        allButtons[idx].focus();
        return idx;
    }

    wrapper.addEventListener('keydown', (e) => {
        const k = e.key.toLowerCase();

        if (k === 'enter') {
            e.preventDefault();
            document.activeElement.click(); // Will call selectShip for ships
        } else if (k === 'arrowdown' || (k === 'tab' && !e.shiftKey)) {
            e.preventDefault();
            i = focusBtn(i + 1);
        } else if (k === 'arrowup' || (k === 'tab' && e.shiftKey)) {
            e.preventDefault();
            i = focusBtn(i - 1);
        }
    });

    // Initial focus on last-focused ship or default 0
    setTimeout(() => focusBtn(i), 0);
}
