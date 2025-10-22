const gameArea = document.getElementById('gameArea');

class Player {
  constructor(imagePowered, imageNoPower) {
    this.width = 50;
    this.height = 50;
    this.position = { x: window.innerWidth / 2 - 25, y: window.innerHeight / 2 - 25 };
    this.velocity = { x: 0, y: 0 };
    this.rotation = 0;
    this.shootCooldown = false;

    // Dash
    this.isDashing = false;
    this.dashCooldown = false;
    this.dashPower = 25;
    this.dashDuration = 150;
    this.dashCooldownTime = 1500;

    // Images
    this.imagePowered = imagePowered;
    this.imageNoPower = imageNoPower;

    // No power background (always opaque)
    this.noPowerEl = document.createElement('img');
    this.noPowerEl.src = this.imageNoPower;
    this.noPowerEl.style.position = 'absolute';
    this.noPowerEl.style.width = `${this.width}px`;
    this.noPowerEl.style.height = `${this.height}px`;
    this.noPowerEl.style.left = `${this.position.x}px`;
    this.noPowerEl.style.top = `${this.position.y}px`;
    this.noPowerEl.style.transformOrigin = 'center center';
    this.noPowerEl.style.zIndex = '1';
    gameArea.appendChild(this.noPowerEl);

    // Power overlay (fades in/out)
    this.element = document.createElement('img');
    this.element.src = this.imagePowered;
    this.element.style.position = 'absolute';
    this.element.style.width = `${this.width}px`;
    this.element.style.height = `${this.height}px`;
    this.element.style.left = `${this.position.x}px`;
    this.element.style.top = `${this.position.y}px`;
    this.element.style.transformOrigin = 'center center';
    this.element.style.transition = 'opacity 0.3s ease';
    this.element.style.zIndex = '2';
    this.element.style.opacity = '1'; // fade only this
    gameArea.appendChild(this.element);
  }

  dash() {
    if (this.dashCooldown || this.isDashing) return;

    this.isDashing = true;
    this.dashCooldown = true;

    const angle = (this.rotation - 90) * (Math.PI / 180);
    const dx = Math.cos(angle);
    const dy = Math.sin(angle);

    this.velocity.x = dx * this.dashPower;
    this.velocity.y = dy * this.dashPower;

    // fade out only power-on overlay
    this.element.style.opacity = '0.4';

    setTimeout(() => {
      this.velocity.x = 0;
      this.velocity.y = 0;
      this.isDashing = false;
    }, this.dashDuration);

    setTimeout(() => {
      this.dashCooldown = false;
      this.element.style.opacity = '1'; // restore power-on overlay
    }, this.dashCooldownTime);
  }

  update() {
    this.position.x += this.velocity.x;
    this.position.y += this.velocity.y;
    this.wrap();

    this.noPowerEl.style.left = `${this.position.x}px`;
    this.noPowerEl.style.top = `${this.position.y}px`;

    this.element.style.left = `${this.position.x}px`;
    this.element.style.top = `${this.position.y}px`;
    this.element.style.transform = `rotate(${this.rotation}deg)`;
    this.noPowerEl.style.transform = `rotate(${this.rotation}deg)`;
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
    if (this.isDashing) return; // ignore input while dashing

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

  dash() {
    if (this.dashCooldown || this.isDashing) return;

    this.isDashing = true;
    this.dashCooldown = true;

    // Calculate direction from rotation
    const angle = (this.rotation - 90) * (Math.PI / 180);
    const dx = Math.cos(angle);
    const dy = Math.sin(angle);

    // Apply burst of speed
    this.velocity.x = dx * this.dashPower;
    this.velocity.y = dy * this.dashPower;

    // Change image to "no power"
    this.element.src = this.imageNoPower;
    this.element.style.opacity = '0.6';

    // Stop dash after duration
    setTimeout(() => {
      this.velocity.x = 0;
      this.velocity.y = 0;
      this.isDashing = false;
    }, this.dashDuration);

    // Reset after cooldown
    setTimeout(() => {
      this.dashCooldown = false;
      this.element.src = this.imagePowered;
      this.element.style.opacity = '1';
    }, this.dashCooldownTime);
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

// Load both ship states
const player = new Player('./assets/entities/player_power.png', './assets/entities/player_nopower.png');
const keys = { w: false, a: false, s: false, d: false, space: false, shift: false };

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
  else if (key === 'shift') player.dash();
  else if (key in keys) keys[key] = true;
});

window.addEventListener('keyup', (e) => {
  const key = e.key.toLowerCase();
  if (key === ' ') keys.space = false;
  else if (key in keys) keys[key] = false;
});

