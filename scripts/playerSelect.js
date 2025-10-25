const mainMenu = document.getElementById('mainMenu');
const playerSelectMenu = document.getElementById('playerSelectMenu');
const playerOptionsDiv = document.getElementById('playerOptions');
const playerSelectBtn = document.getElementById('playerSelectBtn');
const playerSelectConfirm = document.getElementById('playerSelectConfirm');

let selectedModelIndex = 0;

playerSelectBtn.onclick = () => {
    mainMenu.style.display = 'none';
    playerSelectMenu.style.display = 'flex';
    renderPlayerOptions();
};

playerSelectConfirm.onclick = () => {
    playerSelectMenu.style.display = 'none';
    startGame();
};

function renderPlayerOptions() {
    playerOptionsDiv.innerHTML = '';
    playerModels.forEach((p, i) => {
        const btn = document.createElement('button');
        btn.textContent = p.name;
        btn.onclick = () => { selectedModelIndex = i; highlightSelected(i); };
        playerOptionsDiv.appendChild(btn);
    });
    highlightSelected(selectedModelIndex);
}

function highlightSelected(index) {
    Array.from(playerOptionsDiv.children).forEach((btn, i) => {
        btn.style.border = i === index ? '2px solid yellow' : 'none';
    });
}
