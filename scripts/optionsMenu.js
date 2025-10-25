import { createButton, clearContainer } from './mainMenu.js'

// ======= OPTIONS MENU =======
export function createOptionsMenu(container, onBack) {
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
  title.textContent = 'Options';
  menu.appendChild(title);

  // Volume
  const volumeLabel = document.createElement('label');
  volumeLabel.textContent = 'Volume: ';
  volumeLabel.style.display = 'flex';
  volumeLabel.style.alignItems = 'center';

  const volumeInput = document.createElement('input');
  volumeInput.type = 'range';
  volumeInput.min = 0;
  volumeInput.max = 100;
  volumeInput.value = 50;
  volumeInput.style.marginLeft = '10px';
  volumeInput.addEventListener('contextmenu', e => {
    e.preventDefault();
    volumeInput.value = 50; // reset
  });

  volumeLabel.appendChild(volumeInput);
  menu.appendChild(volumeLabel);

  const backBtn = createButton('Back', {
    onClick: () => {
      clearContainer(container);
      onBack();
    },
    bgColor: '#a00',
    hoverColor: '#f00'
  });

  menu.appendChild(backBtn);

  container.innerHTML = '';
  container.appendChild(menu);

  return menu;
}