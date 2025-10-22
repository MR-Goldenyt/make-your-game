const gameArea = document.getElementById('gameArea');

class Player {
  constructor(imageSrc) {
    this.width = 50;
    this.height = 50;
    this.position = {
      x: window.innerWidth / 2 - this.width / 2,
      y: window.innerHeight / 2 - this.height / 2
    };
    this.velocity = { x: 0, y: 0 };
    this.rotation = 0;
    this.shootCooldown = false;

    this.element = document.createElement('img');
    this.element.src = imageSrc;
    this.element.style.position = 'absolute';
    this.element.style.zIndex = '2';
    this.element.style.width = `${this.width}px`;
    this.element.style.height = `${this.height}px`;
    this.element.style.left = `${this.position.x}px`;
    this.element.style.top = `${this.position.y}px`;
    this.element.style.transformOrigin = 'center center';

    gameArea.appendChild(this.element);
  }

  update() {
    this.position.x += this.velocity.x;
    this.position.y += this.velocity.y;
    this.wrap();
    this.element.style.left = `${this.position.x}px`;
    this.element.style.top = `${this.position.y}px`;
    this.element.style.transform = `rotate(${this.rotation}deg)`;
  }

  wrap() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    if (this.position.x > w) this.position.x = -this.width;
    if (this.position.x + this.width < 0) this.position.x = w;
    if (this.position.y > h) this.position.y = -this.height;
    if (this.position.y + this.height < 0) this.position.y = h;
  }

  setDirection(keys) {
    let dx = 0;
    let dy = 0;
    if (keys.w) dy -= 1;
    if (keys.s) dy += 1;
    if (keys.a) dx -= 1;
    if (keys.d) dx += 1;

    const speed = 5;
    const diagonal = Math.SQRT1_2;
    if (dx && dy) {
      this.velocity.x = dx * speed * diagonal;
      this.velocity.y = dy * speed * diagonal;
    } else {
      this.velocity.x = dx * speed;
      this.velocity.y = dy * speed;
    }

    if (dx || dy) {
      this.rotation = Math.atan2(dy, dx) * (180 / Math.PI) + 90;
    }
  }

  shoot() {
    if (this.shootCooldown) return;
    this.shootCooldown = true;
    setTimeout(() => (this.shootCooldown = false), 300);

    const bullet = document.createElement('img');
    bullet.src = './assets/entities/pellet.png';
    bullet.style.position = 'absolute';
    bullet.style.zIndex = '1';
    bullet.style.width = '16px';
    bullet.style.height = '16px';
    bullet.style.transformOrigin = 'center center';

    const angleRad = (this.rotation - 90) * (Math.PI / 180);
    const centerX = this.position.x + this.width / 2;
    const centerY = this.position.y + this.height / 2;

    bullet.style.left = `${centerX - 8}px`;
    bullet.style.top = `${centerY - 8}px`;
    bullet.style.transform = `rotate(${this.rotation}deg)`;

    gameArea.appendChild(bullet);

    const speed = 10;
    const vx = Math.cos(angleRad) * speed;
    const vy = Math.sin(angleRad) * speed;

    function moveBullet() {
      const x = parseFloat(bullet.style.left);
      const y = parseFloat(bullet.style.top);
      bullet.style.left = `${x + vx}px`;
      bullet.style.top = `${y + vy}px`;

      if (
        x < -20 || y < -20 ||
        x > window.innerWidth + 20 ||
        y > window.innerHeight + 20
      ) {
        bullet.remove();
        return;
      }

      requestAnimationFrame(moveBullet);
    }

    moveBullet();
  }
}

const player = new Player('./assets/entities/player.png');
const keys = { w: false, a: false, s: false, d: false, space: false };

function animate() {
  requestAnimationFrame(animate);
  player.setDirection(keys);
  player.update();

  if (keys.space) player.shoot();
}

animate();

window.addEventListener('resize', () => {
  gameArea.style.width = `${window.innerWidth}px`;
  gameArea.style.height = `${window.innerHeight}px`;
});

window.addEventListener('keydown', (e) => {
  const key = e.key.toLowerCase();
  if (key === ' ') keys.space = true;
  else if (key in keys) keys[key] = true;
});

window.addEventListener('keyup', (e) => {
  const key = e.key.toLowerCase();
  if (key === ' ') keys.space = false;
  else if (key in keys) keys[key] = false;
});

