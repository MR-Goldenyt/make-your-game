import { createOptionsMenu } from './optionsMenu.js';
import { createPlayerSelectMenu } from './playerSelectMenu.js';

// ======= MAIN MENU =======
export function createMainMenu(onStart) {
    const mainMenu = document.createElement('div');
    mainMenu.id = 'mainMenu';
    mainMenu.style.display = 'flex';
    mainMenu.style.width = '100%';
    mainMenu.style.height = '100%';

    const leftPanel = document.createElement('div');
    leftPanel.className = 'menu-buttons';
    leftPanel.style.display = 'flex';
    leftPanel.style.flexDirection = 'column';
    leftPanel.style.alignItems = 'flex-start';
    leftPanel.style.padding = '20px';
    leftPanel.style.gap = '15px';
    leftPanel.style.flex = '1';

    const rightPanel = document.createElement('div');
    rightPanel.className = 'menu-content';
    rightPanel.style.flex = '2';
    rightPanel.style.display = 'flex';
    rightPanel.style.justifyContent = 'center';
    rightPanel.style.alignItems = 'center';
    rightPanel.textContent = 'Welcome! Choose an option to begin.';

    // Title
    const title = document.createElement('h1');
    title.textContent = 'MY GAME';
    title.style.color = 'white';
    leftPanel.appendChild(title);

    // Buttons
    const startBtn = createButton('Start Game', {
        onClick: () => {
            mainMenu.style.display = 'none';
            onStart();
        },
        bgColor: '#333',
        hoverColor: '#982a2a',
        activeColor: '#000'
    });

    const selectPlayerBtn = createButton('Select Player', {
        onClick: () => createPlayerSelectMenu(rightPanel, (player) => console.log('Selected player:', player), () => clearContainer(rightPanel)),
        bgColor: '#333',
        hoverColor: '#555'
    });

    const optionsBtn = createButton('Options', {
        onClick: () => createOptionsMenu(rightPanel, () => clearContainer(rightPanel)),
        bgColor: '#333',
        hoverColor: '#555'
    });

    leftPanel.append(startBtn, selectPlayerBtn, optionsBtn);
    mainMenu.append(leftPanel, rightPanel);
    document.body.appendChild(mainMenu);

    return mainMenu;
}


export function createButton(text, options = {}) {
    const { onClick, bgColor = '#333', hoverColor = '#555', activeColor, width } = options;
    const btn = document.createElement('button');
    btn.textContent = text;
    btn.style.padding = '12px 25px';
    btn.style.fontSize = '1.1rem';
    btn.style.cursor = 'pointer';
    btn.style.border = 'none';
    btn.style.borderRadius = '6px';
    btn.style.backgroundColor = bgColor;
    btn.style.color = 'white';
    if (width) btn.style.width = width;

    btn.addEventListener('click', onClick);
    btn.addEventListener('mouseover', () => btn.style.backgroundColor = hoverColor);
    btn.addEventListener('mouseout', () => btn.style.backgroundColor = bgColor);
    if (activeColor) {
        btn.addEventListener('mousedown', () => btn.style.backgroundColor = activeColor);
        btn.addEventListener('mouseup', () => btn.style.backgroundColor = hoverColor);
    }

    return btn;
}

export function clearContainer(container, defaultText = 'Welcome! Choose an option to begin.') {
    container.innerHTML = defaultText;
}