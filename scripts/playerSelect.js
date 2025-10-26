const playerMenu_KEY = 'playerSelectLastFocus';

export function createPlayerSelectMenu(onSelect, onBack) {
    const menuBg = document.getElementById('menuBg');
    if (menuBg) menuBg.style.display = 'block';

    const prev = document.getElementById('playerSelectWrapper');
    if (prev) prev.remove();

    const wrapper = document.createElement('div');
    wrapper.id = 'playerSelectWrapper';
    wrapper.style.position = 'fixed';
    wrapper.style.inset = '0';
    wrapper.style.zIndex = '3';
    wrapper.style.display = 'grid';
    wrapper.style.placeItems = 'center';
    wrapper.style.padding = '24px';
    wrapper.style.background = 'rgba(0,0,0,.45)';
    wrapper.style.backdropFilter = 'blur(3px)';
    wrapper.style.webkitBackdropFilter = 'blur(3px)';

    const root = document.createElement('div');
    root.id = 'playerSelectMenu';
    root.className = 'menu-crt';
    root.innerHTML = `
      <div class="scan"></div>
      <div class="menu-inner">
        <h1 class="menu-title">PLAYER SELECT</h1>
        <div class="menu-buttons">
          <button class="btn8 primary" id="btnCosmo" data-player="Cosmo">Cosmo</button>
          <button class="btn8" id="btnNova" data-player="Nova">Nova</button>
          <button class="btn8" id="btnZynx" data-player="Zynx">Zynx</button>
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

    const btnCosmo = root.querySelector('#btnCosmo');
    const btnNova = root.querySelector('#btnNova');
    const btnZynx = root.querySelector('#btnZynx');
    const btnBack = root.querySelector('#btnBack');
    const info = root.querySelector('#playerInfo');

    const playerButtons = [btnCosmo, btnNova, btnZynx]; // exclude Back for localStorage
    const allButtons = [...playerButtons, btnBack];

    const descriptions = {
        Cosmo: 'Balanced ship for all-around performance.',
        Nova: 'Fast but lightly armored — perfect for skilled pilots.',
        Zynx: 'Heavy cannon and thick armor, slower movement.'
    };

    // Hover/focus updates
    playerButtons.forEach(btn => {
        btn.addEventListener('mouseenter', () => {
            const name = btn.dataset.player;
            info.innerHTML = `<h2>${name}</h2><p>${descriptions[name]}</p>`;
        });
        btn.addEventListener('focus', () => {
            const name = btn.dataset.player;
            info.innerHTML = `<h2>${name}</h2><p>${descriptions[name]}</p>`;
        });
    });

    // Restore last focused player button
    let lastFocusedIndex = parseInt(localStorage.getItem(playerMenu_KEY)) || 0;

    // Click actions
    playerButtons.forEach((btn, idx) => {
        btn.addEventListener('click', () => {
            lastFocusedIndex = idx;
            localStorage.setItem(playerMenu_KEY, lastFocusedIndex);
            onSelect?.(btn.dataset.player);
            wrapper.remove();
        });
    });

    btnBack.addEventListener('click', () => {
        wrapper.remove();
        onBack?.();
    });

    // Keyboard navigation
    let i = lastFocusedIndex;
    function focusBtn(idx) {
        i = (idx + allButtons.length) % allButtons.length;
        allButtons[i].focus();
    }

    wrapper.addEventListener('keydown', (e) => {
        const k = e.key.toLowerCase();
        if (k === 'enter') {
            e.preventDefault();
            allButtons[i].click();
        } else if (k === 'arrowdown' || k === 'tab') {
            e.preventDefault();
            focusBtn(i + 1);
        } else if (k === 'arrowup') {
            e.preventDefault();
            focusBtn(i - 1);
        }
    });

    // Initial focus
    setTimeout(() => focusBtn(lastFocusedIndex), 0);
}