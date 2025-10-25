import { enemyTypes, waves, explosionImg } from './models.js';

let lastWidth = window.innerWidth;
let lastHeight = window.innerHeight;
let imageProjectile = "/assets/entities/projectiles/laser.svg"

// ======= GAME STATE VARIABLES =======
let gamePaused = true;
let gameStarted = false;
let currentWave = 0;
let score = 0;
let lives = 3;
let matchSeconds = 0;
let timerInterval = null;
let gameScale = 1.5;

// ======= GAME AREA =======
const gameArea = document.getElementById('gameArea');
gameArea.style.position = 'relative';
gameArea.style.width = '100%';
gameArea.style.height = '100%';
gameArea.style.overflow = 'hidden';
gameArea.style.zIndex = '0';

// ======= TOP BAR =======
const topBar = document.createElement('div');
topBar.style.position = 'fixed';
topBar.style.top = '0';
topBar.style.left = '0';
topBar.style.width = '100%';
topBar.style.height = '50px'; // set a fixed height
topBar.style.zIndex = '2';
topBar.style.backgroundColor = '#222';
topBar.style.display = 'flex';
topBar.style.justifyContent = 'space-around';
topBar.style.alignItems = 'center';
topBar.style.boxSizing = 'border-box';
document.body.appendChild(topBar); // append to body

const scoreEl = document.createElement('div');
scoreEl.style.color = 'white';
scoreEl.style.fontFamily = 'monospace';
scoreEl.textContent = `Score: ${score}`;
topBar.appendChild(scoreEl);

// ======= HEART LIVES =======
const livesContainer = document.createElement('div');
livesContainer.style.display = 'flex';
livesContainer.style.gap = '5px';
topBar.appendChild(livesContainer);

const heartImages = [];
for (let i = 0; i < lives; i++) {
    const heart = document.createElement('img');
    heart.src = '/assets/elements/heart.svg';
    heart.style.width = `${scaleValue(24)}px`;
    heart.style.height = `${scaleValue(24)}px`;
    heart.style.zIndex = '2';
    livesContainer.appendChild(heart);
    heartImages.push(heart);
}

// Update hearts function
function updateHearts() {
    for (let i = 0; i < heartImages.length; i++) {
        if (i < lives) heartImages[i].src = '/assets/elements/heart.svg';
        else heartImages[i].src = '/assets/elements/heart-dmg.svg';
    }
}
updateHearts();

// ======= TIME & FPS =======
const timeEl = document.createElement('div');
timeEl.style.color = 'white';
timeEl.style.fontFamily = 'monospace';
timeEl.textContent = 'Time: 0:00';
topBar.appendChild(timeEl);

const fpsEl = document.createElement('div');
fpsEl.style.color = 'white';
fpsEl.style.fontFamily = 'monospace';
fpsEl.textContent = 'FPS: 0';
topBar.appendChild(fpsEl);

function resizeTopBar() {
    const height = window.innerHeight * 0.06 * gameScale;
    topBar.style.height = `${height}px`;
    topBar.style.fontSize = `${height * 0.4}px`;

    const heartSize = height * 0.8;
    heartImages.forEach(heart => {
        heart.style.width = `${heartSize}px`;
        heart.style.height = `${heartSize}px`;
    });
}
// ======= ADJUST GAME AREA HEIGHT =======
function resizeGameArea() {
    const topBarHeight = topBar.offsetHeight;
    gameArea.style.width = `${window.innerWidth}px`;
    gameArea.style.height = `${window.innerHeight - topBarHeight}px`;
    gameArea.style.marginTop = `${topBarHeight}px`;
}
window.addEventListener('resize', resizeGameArea);
resizeTopBar();
resizeGameArea();

// ======= COUNTDOWN =======
const countdownEl = document.createElement('div');
countdownEl.style.position = 'absolute';
countdownEl.style.top = '50%';
countdownEl.style.left = '50%';
countdownEl.style.transform = 'translate(-50%, -50%)';
countdownEl.style.fontFamily = 'monospace';
countdownEl.style.fontWeight = 'bold';
countdownEl.style.fontSize = `${window.innerHeight * 0.1}px`;
countdownEl.style.zIndex = '2';
countdownEl.style.textAlign = 'center';
gameArea.appendChild(countdownEl);

function resizeCountdown() {
    countdownEl.style.fontSize = `${window.innerHeight * 0.1}px`;
}

// ======= FPS CALCULATION =======
let frameCount = 0;
setInterval(() => {
    fpsEl.textContent = `FPS: ${frameCount}`;
    frameCount = 0;
}, 1000);

// ======= UTILS =======
function isColliding(a, b) {
    const ar = a.getBoundingClientRect();
    const br = b.getBoundingClientRect();
    return !(ar.right < br.left || ar.left > br.right || ar.bottom < br.top || ar.top > br.bottom);
}

function createExplosion(x, y, size = 64) {
    const explosion = document.createElement('img');
    explosion.src = explosionImg;
    explosion.style.position = 'absolute';
    explosion.style.left = `${x - size / 2}px`;
    explosion.style.top = `${y - size / 2}px`;
    explosion.style.width = `${size}px`;
    explosion.style.height = `${size}px`;
    explosion.style.pointerEvents = 'none';
    explosion.style.zIndex = '2';
    gameArea.appendChild(explosion);

    // Remove after GIF finishes (e.g. 700ms)
    setTimeout(() => explosion.remove(), 700);
}

function gameOver(win = false) {
    gamePaused = true;
    const msg = win ? `You Won! Score: ${score}` : `Game Over! Score: ${score}`;
    const endScreen = document.createElement('img');
    endScreen.src = win ? '/assets/elements/stay-hard.jpg' : '/assets/elements/gameover.png';
    endScreen.style.position = 'absolute';
    endScreen.style.top = '50%';
    endScreen.style.left = '50%';
    endScreen.style.transform = 'translate(-50%, -50%)';
    endScreen.style.width = `${window.innerWidth * 0.5}px`;
    endScreen.style.height = 'auto';
    endScreen.style.zIndex = '2';
    gameArea.appendChild(endScreen);

    function restartListener(e) {
        if (e.key === ' ') location.reload();
    }
    window.addEventListener('keydown', restartListener);
}

// ======= SCALE FUNCTION =======
function scaleValue(val) {
    return val * gameScale;
}

// ======= PLAYER CLASS =======
class Player {
    constructor(imagePowered, imageNoPower) {
        this.width = scaleValue(50);
        this.height = scaleValue(50);
        this.position = { x: window.innerWidth / 2 - this.width / 2, y: window.innerHeight - scaleValue(120) };
        this.velocity = { x: 0, y: 0 };
        this.rotation = 0;
        this.shootCooldown = false;
        this.isDashing = false;
        this.dashCooldown = false;
        this.dashPower = scaleValue(15);
        this.dashDuration = 150;
        this.dashCooldownTime = 1500;

        this.imagePowered = imagePowered;
        this.imageNoPower = imageNoPower;

        this.noPowerEl = document.createElement('img');
        this.noPowerEl.src = this.imageNoPower;
        this.noPowerEl.style.position = 'absolute';
        this.noPowerEl.style.width = `${this.width}px`;
        this.noPowerEl.style.height = `${this.height}px`;
        this.noPowerEl.style.zIndex = '2';
        gameArea.appendChild(this.noPowerEl);

        this.element = document.createElement('img');
        this.element.src = this.imagePowered;
        this.element.style.position = 'absolute';
        this.element.style.width = `${this.width}px`;
        this.element.style.height = `${this.height}px`;
        this.element.style.transition = 'opacity 0.3s ease';
        this.element.style.zIndex = '2';
        gameArea.appendChild(this.element);
    }

    update() {
        if (!gamePaused) {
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
        if (this.isDashing || gamePaused) return;

        let dx = 0, dy = 0;
        if (keys.w) dy -= 1;
        if (keys.s) dy += 1;
        if (keys.a) dx -= 1;
        if (keys.d) dx += 1;

        const speed = scaleValue(5);
        const diag = Math.SQRT1_2;
        this.velocity.x = dx && dy ? dx * speed * diag : dx * speed;
        this.velocity.y = dx && dy ? dy * speed * diag : dy * speed;

        if (dx || dy) this.rotation = Math.atan2(dy, dx) * (180 / Math.PI) + 90;
    }

    dash() {
        if (this.dashCooldown || this.isDashing || gamePaused) return;
        this.isDashing = true;
        this.dashCooldown = true;

        const angle = (this.rotation - 90) * Math.PI / 180;
        this.velocity.x = Math.cos(angle) * this.dashPower;
        this.velocity.y = Math.sin(angle) * this.dashPower;
        this.element.style.opacity = '0';

        setTimeout(() => { this.velocity.x = 0; this.velocity.y = 0; this.isDashing = false; }, this.dashDuration);
        setTimeout(() => { this.dashCooldown = false; this.element.style.opacity = '1'; }, this.dashCooldownTime);
    }

    shoot(imageProjectile) {
        if (this.shootCooldown || gamePaused) return;
        this.shootCooldown = true;
        setTimeout(() => this.shootCooldown = false, 300);

        const bullet = document.createElement('img');
        bullet.src = imageProjectile;
        bullet.style.position = 'absolute';
        bullet.style.width = `${scaleValue(16)}px`;
        bullet.style.height = `${scaleValue(16)}px`;
        bullet.style.zIndex = '1';
        const centerX = this.position.x + this.width / 2;
        const centerY = this.position.y + this.height / 2;
        bullet.style.left = `${centerX - scaleValue(8)}px`;
        bullet.style.top = `${centerY - scaleValue(8)}px`;
        bullet.style.transform = `rotate(${this.rotation}deg)`;
        gameArea.appendChild(bullet);

        const angleRad = (this.rotation - 90) * Math.PI / 180;
        const speed = scaleValue(10);

        function moveBullet() {
            bullet.style.left = parseFloat(bullet.style.left) + Math.cos(angleRad) * speed + 'px';
            bullet.style.top = parseFloat(bullet.style.top) + Math.sin(angleRad) * speed + 'px';

            if (parseFloat(bullet.style.left) < -20 || parseFloat(bullet.style.top) < -20 ||
                parseFloat(bullet.style.left) > window.innerWidth + 20 || parseFloat(bullet.style.top) > window.innerHeight + 20) {
                bullet.remove();
                return;
            }

            enemies.forEach((enemy, index) => {
                if (isColliding(bullet, enemy.element)) {
                    const rect = enemy.element.getBoundingClientRect();
                    const gameRect = gameArea.getBoundingClientRect();
                    const centerX = rect.left - gameRect.left + rect.width / 2;
                    const centerY = rect.top - gameRect.top + rect.height / 2;

                    bullet.remove();
                    enemy.element.remove();
                    enemies.splice(index, 1);

                    createExplosion(centerX, centerY, scaleValue(64));

                    score += 10;
                    scoreEl.textContent = `Score: ${score}`;
                }
            });

            requestAnimationFrame(moveBullet);
        }
        moveBullet();
    }
}

// ======= ENEMY CLASS =======
class Enemy {
    constructor(type) {
        this.type = type;
        this.width = scaleValue(type.width);
        this.height = scaleValue(type.height);

        const side = Math.floor(Math.random() * 4);
        switch (side) {
            case 0: this.position = { x: Math.random() * window.innerWidth, y: -this.height }; break;
            case 1: this.position = { x: Math.random() * window.innerWidth, y: window.innerHeight + this.height }; break;
            case 2: this.position = { x: -this.width, y: Math.random() * window.innerHeight }; break;
            case 3: this.position = { x: window.innerWidth + this.width, y: Math.random() * window.innerHeight }; break;
        }

        this.velocity = { x: 0, y: 0 };
        this.zigzagCounter = 0;
        this.lastShot = 0;

        this.element = document.createElement('img');
        this.element.src = this.type.img;
        this.element.alt = this.type.name;
        this.element.style.position = 'absolute';
        this.element.style.width = `${this.width}px`;
        this.element.style.height = `${this.height}px`;
        this.element.style.zIndex = '1';
        gameArea.appendChild(this.element);
    }

    update() {
        if (gamePaused) return;

        switch (this.type.behavior) {
            case 'straight':
                if (!this.velocity.x && !this.velocity.y) {
                    const angle = Math.random() * 2 * Math.PI;
                    this.velocity.x = Math.cos(angle) * this.type.speed;
                    this.velocity.y = Math.sin(angle) * this.type.speed;
                }
                break;
            case 'zigzag':
                this.zigzagCounter++;
                this.velocity.x = this.type.speed;
                this.velocity.y = Math.sin(this.zigzagCounter * 0.1) * 5 * this.type.speed;
                break;
            case 'chase':
                const dx = (player.position.x - this.position.x);
                const dy = (player.position.y - this.position.y);
                const dist = Math.sqrt(dx * dx + dy * dy);
                this.velocity.x = (dx / dist) * this.type.speed;
                this.velocity.y = (dy / dist) * this.type.speed;
                break;
        }

        this.position.x += this.velocity.x;
        this.position.y += this.velocity.y;

        if (this.type.ability === 'shoot') {
            const now = Date.now();
            if (now - this.lastShot > this.type.shootCooldown) {
                this.shootAtPlayer();
                this.lastShot = now;
            }
        }

        this.element.style.left = `${this.position.x}px`;
        this.element.style.top = `${this.position.y}px`;

        if (this.position.x < -100 || this.position.x > window.innerWidth + 100 ||
            this.position.y < -100 || this.position.y > window.innerHeight + 100) {
            this.element.remove();
            enemies.splice(enemies.indexOf(this), 1);
        }
    }

    shootAtPlayer() {
        const bullet = document.createElement('img');
        bullet.src = '/assets/entities/projectiles/pellet.png';
        bullet.style.position = 'absolute';
        bullet.style.width = `${scaleValue(12)}px`;
        bullet.style.height = `${scaleValue(12)}px`;
        bullet.style.zIndex = '0';
        const centerX = this.position.x + this.width / 2;
        const centerY = this.position.y + this.height / 2;
        bullet.style.left = `${centerX - scaleValue(6)}px`;
        bullet.style.top = `${centerY - scaleValue(6)}px`;
        gameArea.appendChild(bullet);

        const dx = player.position.x + player.width / 2 - centerX;
        const dy = player.position.y + player.height / 2 - centerY;
        const angleDeg = Math.atan2(dy, dx) * (180 / Math.PI);
        // bullet.style.transformOrigin = '50% 50%';
        bullet.style.transform = `rotate(${angleDeg + 90}deg)`;
        const dist = Math.sqrt(dx * dx + dy * dy);
        const speed = scaleValue(5);

        function moveBullet() {
            bullet.style.left = parseFloat(bullet.style.left) + (dx / dist) * speed + 'px';
            bullet.style.top = parseFloat(bullet.style.top) + (dy / dist) * speed + 'px';
            if (parseFloat(bullet.style.left) < -20 || parseFloat(bullet.style.top) < -20 ||
                parseFloat(bullet.style.left) > window.innerWidth + 20 || parseFloat(bullet.style.top) > window.innerHeight + 20) {
                bullet.remove();
                return;
            }
            if (isColliding(bullet, player.element)) {
                bullet.remove();
                lives--;
                updateHearts();
                player.element.style.opacity = '0.4';
                setTimeout(() => player.element.style.opacity = '1', 200);
                if (lives <= 0) {
                    createExplosion(
                        parseFloat(player.element.style.left) + player.element.offsetWidth / 2,
                        parseFloat(player.element.style.top) + player.element.offsetHeight / 2,
                        100 // size of explosion (optional)
                    );
                    gameOver();
                };
            } else requestAnimationFrame(moveBullet);
        }
        moveBullet();
    }
}

// ======= GAME LOOP =======
const player = new Player('/assets/entities/player_models/super_nova/power.svg', '/assets/entities/player_models/super_nova/nopower.svg', '/assets/entities/projectiles/laser.svg');
// hide player until level starts!
player.element.style.display = 'none';
player.noPowerEl.style.display = 'none';

const keys = { w: false, a: false, s: false, d: false, space: false, shift: false };
const enemies = [];

function spawnWave(waveIndex) {
    const wave = waves[waveIndex];
    for (let i = 0; i < wave.enemyCount; i++) {
        const typeName = wave.types[Math.floor(Math.random() * wave.types.length)];
        const type = enemyTypes.find(t => t.name === typeName);
        enemies.push(new Enemy({ ...type, speed: type.speed * wave.speedMultiplier }));
    }
}

function nextWave() {
    if (currentWave >= waves.length) return gameOver(true);
    spawnWave(currentWave);
    currentWave++;
    setTimeout(nextWave, 15000);
}

function animate() {
    requestAnimationFrame(animate);
    player.setDirection(keys);
    player.update();

    enemies.forEach((enemy, index) => {
        enemy.update();
        if (isColliding(player.element, enemy.element)) {
            enemy.element.remove();
            enemies.splice(index, 1);
            lives--;
            updateHearts();
            player.element.style.opacity = '0.4';
            setTimeout(() => player.element.style.opacity = '1', 200);
            if (lives <= 0) gameOver();
        }
    });

    if (keys.space) player.shoot(imageProjectile);
    frameCount++;
}

// ======= COUNTDOWN =======
function startCountdown() {
    const colors = ['red', 'yellow', 'green', 'white'];
    let step = 0;
    countdownEl.style.opacity = '1';
    function nextStep() {
        if (step < 3) {
            countdownEl.textContent = (3 - step).toString();
            countdownEl.style.color = colors[step++];
            setTimeout(nextStep, 1000);
        } else {
            countdownEl.textContent = 'GO!';
            countdownEl.style.color = colors[3];
            countdownEl.style.transition = 'opacity 0.8s';
            countdownEl.style.opacity = '0';
            setTimeout(() => {
                countdownEl.style.display = 'none';
                player.position = { x: window.innerWidth / 2 - player.width / 2, y: window.innerHeight - scaleValue(120) };
                player.element.style.display = 'block';
                player.noPowerEl.style.display = 'block';
                gamePaused = false;
                startMatchTimer();
                nextWave();
            }, 800);
        }
    }
    nextStep();
}

// ======= MATCH TIMER =======
function startMatchTimer() {
    timerInterval = setInterval(() => {
        matchSeconds++;
        const minutes = Math.floor(matchSeconds / 60);
        const seconds = matchSeconds % 60;
        timeEl.textContent = `Time: ${minutes}:${seconds.toString().padStart(2, '0')}`;
    }, 1000);
}

// ======= EVENT LISTENERS =======
window.addEventListener('keydown', e => {
    const key = e.key.toLowerCase();
    if (!gameStarted && ['w', 'a', 's', 'd', ' ', 'shift'].includes(key)) {
        startCountdown();
        gameStarted = true;
    }
    if (gamePaused) return;
    if (key === ' ') keys.space = true;
    else if (key === 'shift') player.dash();
    else if (key in keys) keys[key] = true;
});

window.addEventListener('keyup', e => {
    const key = e.key.toLowerCase();
    if (key === ' ') keys.space = false;
    else if (key in keys) keys[key] = false;
});

// ======= WINDOW RESIZE =======
window.addEventListener('resize', () => {
    const newWidth = window.innerWidth;
    const newHeight = window.innerHeight;

    // Scale player position proportionally
    player.position.x = (player.position.x / lastWidth) * newWidth;
    player.position.y = (player.position.y / lastHeight) * newHeight;

    lastWidth = newWidth;
    lastHeight = newHeight;

    gameArea.style.width = `${newWidth}px`;
    gameArea.style.height = `${newHeight}px`;
    resizeTopBar();
    resizeGameArea();
    resizeCountdown();

    // Update player/enemy sizes dynamically
    player.width = scaleValue(50);
    player.height = scaleValue(50);
    player.element.style.width = `${player.width}px`;
    player.element.style.height = `${player.height}px`;
    player.noPowerEl.style.width = `${player.width}px`;
    player.noPowerEl.style.height = `${player.height}px`;

    enemies.forEach(enemy => {
        enemy.width = scaleValue(enemy.type.width);
        enemy.height = scaleValue(enemy.type.height);
        enemy.element.style.width = `${enemy.width}px`;
        enemy.element.style.height = `${enemy.height}px`;
    });

    const heartSize = window.innerHeight * 0.04 * gameScale * 0.8;
    heartImages.forEach(heart => {
        heart.style.width = `${heartSize}px`;
        heart.style.height = `${heartSize}px`;
    });
});

animate();