import { createButton, clearContainer } from './mainMenu.js'

// ======= PLAYER SELECT MENU =======
export function createPlayerSelectMenu(container, onConfirm, onBack) {
    const menu = document.createElement('div');
    menu.style.display = 'flex';
    menu.style.flexDirection = 'column';
    menu.style.alignItems = 'center';
    menu.style.gap = '15px';
    menu.style.width = '100%';
    menu.style.height = '100%';
    menu.style.color = 'white';
    menu.style.fontFamily = 'monospace';

    const title = document.createElement('h2');
    title.textContent = 'Select Your Player';
    menu.appendChild(title);

    const players = ['Player 1', 'Player 2', 'Player 3'];
    let selectedPlayer = players[0];

    players.forEach(name => {
        const btn = createButton(name, {
            onClick: () => selectedPlayer = name,
            bgColor: '#333',
            hoverColor: '#555'
        });
        menu.appendChild(btn);
    });

    const confirmBtn = createButton('Confirm', {
        onClick: () => {
            clearContainer(container);
            onConfirm(selectedPlayer);
        },
        bgColor: '#0a0',
        hoverColor: '#0f0'
    });

    const backBtn = createButton('Back', {
        onClick: () => {
            clearContainer(container);
            onBack();
        },
        bgColor: '#a00',
        hoverColor: '#f00'
    });

    menu.append(confirmBtn, backBtn);

    container.innerHTML = '';
    container.appendChild(menu);
    return menu;
}