import { createMainMenu } from './mainMenu.js';
import { createPlayerSelectMenu } from './playerSelectMenu.js';
import { createOptionsMenu } from './optionsMenu.js';

let mainMenu, playerSelectMenu, optionsMenu;

// === Dynamically load and run the game ===
async function startGame() {
  try {
    // Hide all menus - ONLY if they exist
    if (mainMenu) mainMenu.style.display = 'none';
    if (playerSelectMenu) playerSelectMenu.style.display = 'none';
    if (optionsMenu) optionsMenu.style.display = 'none';

    // Dynamically import the game script
    const gameModule = await import('./game.js');
    console.log('Game loaded:', gameModule);
  } catch (err) {
    console.log('Failed to load game:', err);
  }
}

// === Create menus ===
mainMenu = createMainMenu(startGame/*, openOptions, openPlayerSelect*/);

playerSelectMenu = createPlayerSelectMenu(
  (selectedPlayer) => {
    console.log('Selected player:', selectedPlayer);
    startGame();
  },
  () => {
    mainMenu.style.display = 'flex';
  }
);

optionsMenu = createOptionsMenu(() => {
  mainMenu.style.display = 'flex';
});