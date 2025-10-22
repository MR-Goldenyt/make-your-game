const canvas = document.getElementById('gameArea');
const context = canvas.getContext('2d');

canvas.width = window.innerWidth;
canvas.height = window.innerHeight;

class Player {
  constructor() {
    this.width = 100;
    this.height = 100;

    this.position = {
      x: canvas.width / 2 - this.width / 2,
      y: canvas.height / 2 - this.height / 2
    };

    this.velocity = {
      x: 0,
      y: 0
    };

  }

  draw() {
    context.fillStyle = "red";
    context.fillRect(this.position.x, this.position.y, this.width, this.height)
  }

  update() {
    this.draw();
    this.position.x += this.velocity.x;
    this.position.y += this.velocity.y;
  }

}

const player = new Player()
const keys = {
  a: {
    pressed: false
  },
  d: {
    pressed: false
  },
  w: {
    pressed: false
  },
  s: {
    pressed: false
  },
  space: {
    pressed: false
  }
}
player.draw()

function animate() {
  requestAnimationFrame(animate)
  context.fillStyle = "black"
  context.fillRect(0, 0, canvas.width, canvas.height)
  player.update()

  // handle horizontal wrap
  if (player.position.x > canvas.width) {
    player.position.x = -player.width + 1;
  } else if (player.position.x + player.width < 0) {
    player.position.x = canvas.width - 1;
  }

  // handle vertical wrap
  if (player.position.y > canvas.height) {
    player.position.y = -player.height + 1;
  } else if (player.position.y + player.height < 0) {
    player.position.y = canvas.height - 1;
  }

  // handle horizontal player movement
  if (keys.a.pressed) {
    player.velocity.x = -5
  } else if (keys.d.pressed) {
    player.velocity.x = 5
  } else { player.velocity.x = 0 }

  // handle vertical player movement
  if (keys.w.pressed) {
    player.velocity.y = -5
  } else if (keys.s.pressed) {
    player.velocity.y = 5
  } else { player.velocity.y = 0 }


}

window.onresize = () => {
  canvas.height = window.innerHeight;
  canvas.width = window.innerWidth;
  console.log('window resized');

}

animate()

addEventListener('keydown', ({ key }) => {
  switch (key) {
    case 'a':
      console.log('a')
      keys.a.pressed = true
      break;
    case 'd':
      console.log('d')
      keys.d.pressed = true
      break;
    case 'w':
      console.log('w')
      keys.w.pressed = true
      break;
    case 's':
      console.log('s')
      keys.s.pressed = true
      break;
    case 'space':
      console.log('space')
      keys.space.pressed = true;
    default:
      console.log('no keybind')
  }
});

addEventListener('keyup', ({ key }) => {
  switch (key) {
    case 'a':
      console.log('a')
      keys.a.pressed = false;
      break;
    case 'd':
      console.log('d')
      keys.d.pressed = false;
      break;
    case 'w':
      console.log('w')
      keys.w.pressed = false;
      break;
    case 's':
      console.log('s')
      keys.s.pressed = false;
      break;
    case 'space':
      console.log('space')
      keys.space.pressed = false;
    default:
      console.log('no keybind')
  }
});

