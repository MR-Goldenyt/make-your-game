import { playerModels, enemyTypes, waves, explosionImg } from "./models.js";
import { setTransform, aabb, createFpsCounter, getFpsCap, getStringEnum } from "./utils.js";
import {
  setupInput,
  isLeft,
  isRight,
  isUp,
  isDown,
  isFire,
  isBoost,
} from "./input.js";
import {
  playSound,
  pauseAllSounds,
  resumeAllSounds,
  stopBGM,
} from "./audio.js";

// Debounce utility for resize handling
function debounce(fn, wait = 150) {
  let t = null;
  return (...args) => {
    clearTimeout(t);
    t = setTimeout(() => fn(...args), wait);
  };
}

// Main game creation function - initializes and manages the game loop
export function createGame({
  root = document.getElementById("gameArea"),
} = {}) {
  let rafId = null;
  let timers = [];
  const listeners = [];

  // Helper functions to track event listeners and timers for proper cleanup
  const addListener = (target, type, fn, opts) => {
    target.addEventListener(type, fn, opts);
    listeners.push({ target, type, fn, opts });
  };
  const setT = (fn, ms) => {
    const id = setTimeout(fn, ms);
    timers.push({ kind: "to", id });
    return id;
  };
  const setI = (fn, ms) => {
    const id = setInterval(fn, ms);
    timers.push({ kind: "iv", id });
    return id;
  };

  setupInput();

  // Track window size for responsive scaling
  let lastWidth = window.innerWidth;
  let lastHeight = window.innerHeight;

  // Game state variables
  let gamePaused = true;
  let gameStarted = false;
  let currentWave = 0;
  let score = 0;
  let lives = 3;
  const maxLives = lives; // Store initial lives as max for power-up checks
  let matchSeconds = 0;
  let timerInterval = null;
  let gameScale = 1.5;

  let flashTimeout = null;

  // Wave management
  let allWavesSpawned = false;
  let isSpawningNextWave = false;
  const WAVE_DELAY_MS = 2000;
  let waveDelayRemainingMs = 0;

  // Entity arrays
  const enemies = [];
  const playerBullets = [];
  const enemyBullets = [];
  const powerUps = [];

  // Power-up system configuration
  let powerBoostActive = false;
  let powerBoostTimeout = null;
  const NORMAL_SHOOT_COOLDOWN = 200;
  const BOOSTED_SHOOT_COOLDOWN = 40; // 5x faster
  const POWER_BOOST_DURATION = 10000; // 10 seconds
  const POWERUP_SPAWN_MIN_INTERVAL = 20000; // Minimum 20 seconds between spawns
  const POWERUP_SPAWN_MAX_INTERVAL = 40000; // Maximum 40 seconds between spawns
  let powerUpAccumulatedTime = 0; // Track elapsed game time for power-up spawning
  let nextPowerUpSpawnDelay = 0; // Time until next spawn (in ms)

  // ======= PERFORMANCE OPTIMIZATIONS =======
  const MAX_TIMESTEP_ITERATIONS = 5; // Prevent spiral of death (frame rate instability)
  const MAX_DELTA_MS = 250; // Cap max delta to prevent huge jumps after tab switches
  
  // Object pooling for bullets (reduce GC pressure)
  const bulletPool = [];
  const POOL_SIZE = 50;
  
  // Dirty flags for render batching (optimization for future use)
  let playerDirty = true;
  const dirtyEnemies = new Set();
  const dirtyPlayerBullets = new Set();
  const dirtyEnemyBullets = new Set();
  const dirtyPowerUps = new Set();
  
  // Spatial grid for collision optimization (divide screen into cells for broad-phase collision)
  const GRID_CELL_SIZE = 150;
  let spatialGrid = null;
  
  // Initialize spatial grid for optimized collision detection
  function initSpatialGrid() {
    const cols = Math.ceil(window.innerWidth / GRID_CELL_SIZE);
    const rows = Math.ceil(window.innerHeight / GRID_CELL_SIZE);
    spatialGrid = { cols, rows, cells: new Map() };
  }
  
  // Calculate which grid cell contains a given position
  function getCellKey(x, y) {
    const col = Math.floor(x / GRID_CELL_SIZE);
    const row = Math.floor(y / GRID_CELL_SIZE);
    return `${col},${row}`;
  }
  
  // Add an entity to the spatial grid
  function addToGrid(entity, key) {
    if (!spatialGrid.cells.has(key)) {
      spatialGrid.cells.set(key, []);
    }
    spatialGrid.cells.get(key).push(entity);
  }
  
  // Get all entities in grid cells that overlap with the given bounding box
  function getNearbyEntities(x, y, w, h) {
    const nearby = [];
    const minCol = Math.floor(x / GRID_CELL_SIZE);
    const maxCol = Math.floor((x + w) / GRID_CELL_SIZE);
    const minRow = Math.floor(y / GRID_CELL_SIZE);
    const maxRow = Math.floor((y + h) / GRID_CELL_SIZE);
    
    for (let col = minCol; col <= maxCol; col++) {
      for (let row = minRow; row <= maxRow; row++) {
        const key = `${col},${row}`;
        const cell = spatialGrid.cells.get(key);
        if (cell) nearby.push(...cell);
      }
    }
    return nearby;
  }
  
  initSpatialGrid();

  // Set up game area container
  root.replaceChildren();
  root.style.position = "relative";
  root.style.width = "100%";
  root.style.height = "100%";
  root.style.overflow = "hidden";
  root.style.zIndex = "1"; // z-game layer

  // ======= TOP BAR (HUD) =======
  const topBar = document.createElement("div");
  topBar.style.position = "fixed";
  topBar.style.top = "0";
  topBar.style.left = "0";
  topBar.style.width = "100%";
  topBar.style.height = "50px";
  topBar.style.zIndex = "3"; // z-ui layer
  topBar.style.backgroundColor = "#222";
  topBar.style.display = "flex";
  topBar.style.justifyContent = "space-around";
  topBar.style.alignItems = "center";
  topBar.style.boxSizing = "border-box";
  topBar.style.fontFamily = "var(--font-main)";
  document.body.appendChild(topBar);

  const scoreEl = document.createElement("div");
  scoreEl.style.color = "white";
  scoreEl.textContent = `Score: ${score}`;
  topBar.appendChild(scoreEl);

  // ======= HEART LIVES DISPLAY =======
  const livesContainer = document.createElement("div");
  livesContainer.style.display = "flex";
  livesContainer.style.gap = "5px";
  topBar.appendChild(livesContainer);

  const heartImages = [];
  function scaleValue(val) {
    return val * gameScale;
  }

  for (let i = 0; i < lives; i++) {
    const heart = document.createElement("img");
    heart.src = "./assets/elements/heart.svg";
    heart.style.width = `${scaleValue(24)}px`;
    heart.style.height = `${scaleValue(24)}px`;
    heart.style.zIndex = "3"; // z-ui layer
    livesContainer.appendChild(heart);
    heartImages.push(heart);
  }

  // Update heart display to reflect current lives
  function updateHearts() {
    for (let i = 0; i < heartImages.length; i++) {
      heartImages[i].src =
        i < lives
          ? "./assets/elements/heart.svg"
          : "./assets/elements/heart-dmg.svg";
    }
  }
  updateHearts();

  // ======= TIME & FPS =======
  const timeEl = document.createElement("div");
  timeEl.style.color = "white";
  timeEl.style.fontFamily = "var(--font-main)";
  timeEl.textContent = "Time: 0:00";
  topBar.appendChild(timeEl);

  const fpsEl = document.createElement("div");
  fpsEl.style.color = "white";
  fpsEl.style.fontFamily = "var(--font-main)";
  fpsEl.textContent = "FPS: 0";
  topBar.appendChild(fpsEl);

  const fps = createFpsCounter({
    windowMs: 1000,
    updateMs: 250,
    snapTo: [60, 75, 120, 144, 165],
    snapTolerance: 1,
  });

  // Responsive resize handlers for UI elements
  function resizeTopBar() {
    const height = window.innerHeight * 0.06 * gameScale;
    topBar.style.height = `${height}px`;
    topBar.style.fontSize = `${height * 0.4}px`;
    const heartSize = height * 0.8;
    heartImages.forEach((heart) => {
      heart.style.width = `${heartSize}px`;
      heart.style.height = `${heartSize}px`;
    });
  }

  function resizeGameArea() {
    const topBarHeight = topBar.offsetHeight;
    root.style.width = `${window.innerWidth}px`;
    root.style.height = `${window.innerHeight - topBarHeight}px`;
    root.style.marginTop = `${topBarHeight}px`;
  }

  resizeTopBar();
  resizeGameArea();

  // ======= COUNTDOWN OVERLAY (3-2-1-GO) =======
  const countdownEl = document.createElement("div");
  countdownEl.style.position = "absolute";
  countdownEl.style.top = "50%";
  countdownEl.style.left = "50%";
  countdownEl.style.transform = "translate(-50%, -50%)";
  countdownEl.style.fontFamily = "monospace";
  countdownEl.style.fontWeight = "bold";
  countdownEl.style.fontSize = `${window.innerHeight * 0.1}px`;
  countdownEl.style.zIndex = "3"; // z-ui layer
  countdownEl.style.textAlign = "center";
  root.appendChild(countdownEl);

  function resizeCountdown() {
    countdownEl.style.fontSize = `${window.innerHeight * 0.1}px`;
  }

  // ======= VISUAL EFFECTS =======
  
  // Create explosion animation at specified position
  function createExplosion(x, y, size = 64) {
    const explosion = document.createElement("img");
    explosion.src = explosionImg;
    explosion.style.position = "absolute";
    explosion.style.width = `${size}px`;
    explosion.style.height = `${size}px`;
    explosion.style.pointerEvents = "none";
    explosion.style.zIndex = "2"; // z-player layer (explosions with player)
    explosion.style.willChange = "transform";
    root.appendChild(explosion);
    setTransform(explosion, x - size / 2, y - size / 2);
    setT(() => explosion.remove(), 700);
  }

  // ======= GAME OVER AND PLAYER DEATH =======
  
  function pauseMatchTimer() {
    if (timerInterval) {
      clearInterval(timerInterval);
      timerInterval = null;
    }
  }

  function killPlayer() {
    if (flashTimeout) {
      clearTimeout(flashTimeout);
      flashTimeout = null;
    }
    player.el.style.display = "none";
    player.noPowerEl.style.display = "none";
    player.alive = false;
  }

  // End the game and show the results screen
  function gameOver(win = false) {
    gamePaused = true;
    pauseMatchTimer();
    stopBGM();

    import("./endGameMenu.js").then((mod) => {
      mod.createEndGameMenu({
        score,
        win,
        timeInSeconds: matchSeconds,
        onReturnToMenu: () => {
          document.getElementById("gameArea")?.replaceChildren();
          if (window.location && typeof window.location.reload === "function") {
            window.location.reload();
          }
        },
      });
    });

    if (!win) {
      playSound("gameOver", 0.3);
    } else if (win) {
      playSound("victory", 0.6);
    }
  }

  // ======= PLAYER CLASS =======
  
  class Player {
    constructor(imagePowered, imageNoPower, imageProjectile) {
      this.w = scaleValue(50);
      this.h = scaleValue(50);
      this.x = window.innerWidth / 2 - this.w / 2;
      this.y = window.innerHeight - scaleValue(120);
      this.vx = 0;
      this.vy = 0;
      this.rot = 0;

      this.shootCooldown = false;
      this.isDashing = false;
      this.dashCooldown = false;
      this.dashPower = scaleValue(15);
      this.dashDuration = 150;
      this.dashCooldownTime = 1500;

      this.projectileImage = imageProjectile;

      this.noPowerEl = document.createElement("img");
      this.noPowerEl.src = imageNoPower;
      this.noPowerEl.className = "player entity";
      this.noPowerEl.style.width = `${this.w}px`;
      this.noPowerEl.style.height = `${this.h}px`;
      this.noPowerEl.style.zIndex = "2"; // z-player layer
      this.noPowerEl.style.position = "absolute";
      this.noPowerEl.style.willChange = "transform";
      root.appendChild(this.noPowerEl);

      this.el = document.createElement("img");
      this.el.src = imagePowered;
      this.el.className = "player entity";
      this.el.style.width = `${this.w}px`;
      this.el.style.height = `${this.h}px`;
      this.el.style.transition = "opacity 0.3s ease";
      this.el.style.zIndex = "2"; // z-player layer
      this.el.style.position = "absolute";
      this.el.style.willChange = "transform";
      root.appendChild(this.el);

      this.alive = true;

      // Hide until countdown finishes
      this.el.style.display = "none";
      this.noPowerEl.style.display = "none";
    }

    // Set player movement direction based on input keys
    setDirection(k) {
      if (this.isDashing || !this.alive) return;

      let dx = 0,
        dy = 0;
      if (k.w) dy -= 1;
      if (k.s) dy += 1;
      if (k.a) dx -= 1;
      if (k.d) dx += 1;

      const speed = scaleValue(5);
      const diag = Math.SQRT1_2;
      this.vx = dx && dy ? dx * speed * diag : dx * speed;
      this.vy = dx && dy ? dy * speed * diag : dy * speed;

      if (dx || dy) this.rot = Math.atan2(dy, dx) * (180 / Math.PI) + 90;
    }

    // Perform dash ability with cooldown
    dash() {
      if (this.dashCooldown || this.isDashing || !this.alive) return;
      this.isDashing = true;
      this.dashCooldown = true;

      const angle = ((this.rot - 90) * Math.PI) / 180;
      this.vx = Math.cos(angle) * this.dashPower;
      this.vy = Math.sin(angle) * this.dashPower;
      this.el.style.opacity = "0";
      playSound("playerDash", 0.2);

      setT(() => {
        this.vx = 0;
        this.vy = 0;
        this.isDashing = false;
      }, this.dashDuration);
      setT(() => {
        this.dashCooldown = false;
        this.el.style.opacity = "1";
      }, this.dashCooldownTime);
    }

    // Fire a projectile with cooldown (affected by power-ups)
    shoot() {
      if (this.shootCooldown || !this.alive) return;
      this.shootCooldown = true;
      const cooldown = powerBoostActive ? BOOSTED_SHOOT_COOLDOWN : NORMAL_SHOOT_COOLDOWN;
      setT(() => (this.shootCooldown = false), cooldown);

      const centerX = this.x + this.w / 2;
      const centerY = this.y + this.h / 2;
      const angleRad = ((this.rot - 90) * Math.PI) / 180;

      createPlayerBullet(
        centerX,
        centerY,
        angleRad,
        this.rot,
        this.projectileImage
      );
      playSound("playerShoot", 0.2);
    }

    // Update player position based on velocity
    update(scale = 1) {
      if (!this.alive) return;
      this.x += this.vx * scale;
      this.y += this.vy * scale;
      this.wrap();
    }

    render() {
      if (!this.alive) return;
      this.el.style.transform = `translate3d(${this.x}px, ${this.y}px, 0) rotate(${this.rot}deg)`;
      this.noPowerEl.style.transform = `translate3d(${this.x}px, ${this.y}px, 0) rotate(${this.rot}deg)`;
    }

    // Wrap player position around screen edges
    wrap() {
      const w = window.innerWidth;
      const h = window.innerHeight;
      if (this.x > w) this.x = -this.w;
      if (this.x + this.w < 0) this.x = w;
      if (this.y > h) this.y = -this.h;
      if (this.y + this.h < 0) this.y = h;
    }
  }

  // Create player instance with selected ship model
  const allowed = playerModels.map(m => m.name);
  const selectedName = getStringEnum('playerSelectedShip', allowed, 'Nova');
  const model = playerModels.find((m) => m.name === selectedName);

  const player = new Player(
    model.poweredImg,
    model.noPowerImg,
    model.projectile
  );

  // ======= ENEMY CREATION =======
  
  // Create an enemy of the given type at a random screen edge
  function createEnemy(type) {
    const w = scaleValue(type.width);
    const h = scaleValue(type.height);

    // Spawn enemy at random edge of screen
    let x, y;
    const side = Math.floor(Math.random() * 4);
    switch (side) {
      case 0:
        x = Math.random() * window.innerWidth;
        y = -h;
        break;
      case 1:
        x = Math.random() * window.innerWidth;
        y = window.innerHeight + h;
        break;
      case 2:
        x = -w;
        y = Math.random() * window.innerHeight;
        break;
      case 3:
        x = window.innerWidth + w;
        y = Math.random() * window.innerHeight;
        break;
    }

    const el = document.createElement("img");
    el.src = type.img;
    el.alt = type.name;
    el.className = "enemy entity";
    el.style.position = "absolute";
    el.style.width = `${w}px`;
    el.style.height = `${h}px`;
    el.style.zIndex = "1"; // z-game layer (enemies)
    el.style.willChange = "transform";
    root.appendChild(el);

    const enemy = {
      type,
      el,
      x,
      y,
      w,
      h,
      vx: 0,
      vy: 0,
      rot: 0,
      zigzagCounter: 0,
      lastShot: 0,
      wrapCounter: 0,
      // Update enemy position and behavior
      update(nowMs, scale = 1) {
        // Apply behavior-specific movement
        switch (this.type.behavior) {
          case "straight":
            if (!this.vx && !this.vy) {
              const angle = Math.random() * 2 * Math.PI;
              this.vx = Math.cos(angle) * this.type.speed;
              this.vy = Math.sin(angle) * this.type.speed;
            }
            break;
          case "zigzag":
            this.zigzagCounter++;
            this.vx = this.type.speed;
            this.vy = Math.sin(this.zigzagCounter * 0.1) * 5 * this.type.speed;
            break;
          case "chase": {
            const dx = player.x - this.x;
            const dy = player.y - this.y;
            const dist = Math.hypot(dx, dy) || 1;
            this.vx = (dx / dist) * this.type.speed;
            this.vy = (dy / dist) * this.type.speed;
            break;
          }
        }

        this.x += this.vx * scale;
        this.y += this.vy * scale;

        // Handle shooting ability for shooter-type enemies
        if (this.type.ability === "shoot") {
          if (nowMs - this.lastShot > this.type.shootCooldown) {
            const centerX = this.x + this.w / 2;
            const centerY = this.y + this.h / 2;
            const dx = player.x + player.w / 2 - centerX;
            const dy = player.y + player.h / 2 - centerY;
            const angleRad = Math.atan2(dy, dx);
            createEnemyBullet(centerX, centerY, angleRad);
            this.lastShot = nowMs;
          }
        }
      },
      render() {
        el.style.transform = `translate3d(${this.x}px, ${this.y}px, 0)`;
      },
      isOutOfBounds() {
        return (
          this.x < -100 ||
          this.x > window.innerWidth + 100 ||
          this.y < -100 ||
          this.y > window.innerHeight + 100
        );
      },
      removeSelf() {
        this.el.remove();
        const idx = enemies.indexOf(this);
        if (idx >= 0) enemies.splice(idx, 1);
      },
      wrap() {
        const w = window.innerWidth;
        const h = window.innerHeight;
        let wrapped = false;

        if (this.x > w) {
          this.x = -this.w;
          wrapped = true;
        } else if (this.x + this.w < 0) {
          this.x = w;
          wrapped = true;
        }

        if (this.y > h) {
          this.y = -this.h;
          wrapped = true;
        } else if (this.y + this.h < 0) {
          this.y = h;
          wrapped = true;
        }

        if (wrapped) {
          this.wrapCounter++;
        }
      },
    };

    enemy.render?.();
    return enemy;
  }

  // ======= BULLET CREATION =======
  
  // Create a player bullet at the specified position and angle
  function createPlayerBullet(
    originX,
    originY,
    angleRad,
    rotDeg,
    projectileImage
  ) {
    const bw = scaleValue(16),
      bh = scaleValue(16);
    const speed = scaleValue(10);

    const el = document.createElement("img");
    el.src = projectileImage;
    el.className = "bullet entity";
    el.style.position = "absolute";
    el.style.width = `${bw}px`;
    el.style.height = `${bh}px`;
    el.style.zIndex = "1"; // z-game layer (player bullets)
    el.style.willChange = "transform";
    root.appendChild(el);

    const b = {
      el,
      x: originX - bw / 2,
      y: originY - bh / 2,
      w: bw,
      h: bh,
      vx: Math.cos(angleRad) * speed,
      vy: Math.sin(angleRad) * speed,
      rot: rotDeg,
    };

    el.style.transform = `translate3d(${b.x}px, ${b.y}px, 0) rotate(${b.rot}deg)`;
    playerBullets.push(b);
    return b;
  }

  // Rate limit enemy shooting sounds to avoid audio spam
  let lastEnemyShootSoundTime = 0;
  const ENEMY_SHOOT_SOUND_RATE_LIMIT = 50;

  // Create an enemy bullet aimed at the specified angle
  function createEnemyBullet(originX, originY, angleRad) {
    const bw = scaleValue(12),
      bh = scaleValue(12);
    const speed = scaleValue(5);

    const el = document.createElement("img");
    el.src = "./assets/entities/projectiles/pellet.png";
    el.className = "bullet entity";
    el.style.position = "absolute";
    el.style.width = `${bw}px`;
    el.style.height = `${bh}px`;
    el.style.zIndex = "1"; // z-game layer (enemy bullets)
    el.style.willChange = "transform";
    root.appendChild(el);

    const rotDeg = angleRad * (180 / Math.PI) + 90;

    const b = {
      el,
      x: originX - bw / 2,
      y: originY - bh / 2,
      w: bw,
      h: bh,
      vx: Math.cos(angleRad) * speed,
      vy: Math.sin(angleRad) * speed,
      rot: rotDeg,
    };

    el.style.transform = `translate3d(${b.x}px, ${b.y}px, 0) rotate(${b.rot}deg)`;
    enemyBullets.push(b);

    const now = performance.now();
    if (now - lastEnemyShootSoundTime > ENEMY_SHOOT_SOUND_RATE_LIMIT) {
      playSound("enemyShoot", 0.1);
      lastEnemyShootSoundTime = now;
    }

    return b;
  }

  // ======= POWER-UP SYSTEM =======
  
  // Create a power-up collectible at the specified position
  function createPowerUp(type, x, y) {
    const size = scaleValue(40);
    const el = document.createElement("img");
    el.src = type === "life"
      ? "./assets/elements/Heart.gif"
      : "./assets/elements/power.gif";
    el.className = "powerup entity";
    el.style.position = "absolute";
    el.style.width = `${size}px`;
    el.style.height = `${size}px`;
    el.style.zIndex = "1"; // z-game layer
    el.style.willChange = "transform";
    el.style.pointerEvents = "none";
    root.appendChild(el);

    const powerUp = {
      el,
      type,
      x,
      y,
      w: size,
      h: size,
      lifetime: 0,
      maxLifetime: 8000, // Disappear after 8 seconds
    };

    setTransform(el, x, y);
    powerUps.push(powerUp);
    return powerUp;
  }

  // Randomly spawn power-ups at intervals during gameplay
  function trySpawnPowerUp(delta) {
    // Initialize next spawn delay on first call
    if (nextPowerUpSpawnDelay === 0) {
      nextPowerUpSpawnDelay = POWERUP_SPAWN_MIN_INTERVAL +
        Math.random() * (POWERUP_SPAWN_MAX_INTERVAL - POWERUP_SPAWN_MIN_INTERVAL);
      return;
    }

    // Accumulate time only when game is running (not paused)
    powerUpAccumulatedTime += delta;

    // Check if enough time has passed for next spawn
    if (powerUpAccumulatedTime < nextPowerUpSpawnDelay) return;

    // Determine power-up type: only spawn life if player is damaged
    let type;
    if (lives < maxLives && Math.random() < 0.4) {
      type = "life"; // 40% chance for life, but only if player is damaged
    } else {
      type = "power"; // Otherwise always spawn power
    }

    const x = Math.random() * (window.innerWidth - 80) + 40;
    const y = Math.random() * (window.innerHeight - 150) + 100;

    createPowerUp(type, x, y);

    // Reset accumulated time and schedule next spawn
    powerUpAccumulatedTime = 0;
    nextPowerUpSpawnDelay = POWERUP_SPAWN_MIN_INTERVAL +
      Math.random() * (POWERUP_SPAWN_MAX_INTERVAL - POWERUP_SPAWN_MIN_INTERVAL);
  }

  // Activate power boost (increases fire rate)
  function activatePowerBoost() {
    powerBoostActive = true;
    if (powerBoostTimeout) clearTimeout(powerBoostTimeout);

    powerBoostTimeout = setT(() => {
      powerBoostActive = false;
      powerBoostTimeout = null;
    }, POWER_BOOST_DURATION);
  }

  // ======= WAVE MANAGEMENT =======
  
  // Spawn a wave of enemies based on wave configuration
  function spawnWave(waveIndex) {
    const wave = waves[waveIndex];
    for (let i = 0; i < wave.enemyCount; i++) {
      const typeName =
        wave.types[Math.floor(Math.random() * wave.types.length)];
      const type = enemyTypes.find((t) => t.name === typeName);
      enemies.push(
        createEnemy({ ...type, speed: type.speed * wave.speedMultiplier })
      );
    }
  }

  // Check if wave is cleared and trigger next wave spawn
  function checkAndSpawnNextWave() {
    if (enemies.length > 0) return;
    if (currentWave >= waves.length) return;

    if (!isSpawningNextWave) {
      isSpawningNextWave = true;
      waveDelayRemainingMs = WAVE_DELAY_MS;
    }
  }

  // ======= MATCH TIMER (ELAPSED TIME) =======
  
  function startMatchTimer() {
    if (timerInterval) return;
    timerInterval = setI(() => {
      matchSeconds++;
      const minutes = Math.floor(matchSeconds / 60);
      const seconds = matchSeconds % 60;
      timeEl.textContent = `Time: ${minutes}:${seconds
        .toString()
        .padStart(2, "0")}`;
    }, 1000);
  }
  function resumeMatchTimer() {
    startMatchTimer();
  }

  // ======= PAUSE/RESUME INTEGRATION =======
  
  // Handle pause events from the overlay menu
  addListener(window, "game:pause", (e) => {
    const paused = !!e.detail?.paused;
    if (paused) {
      pauseMatchTimer();
      pauseAllSounds();
    } else {
      if (!gamePaused) {
        resumeMatchTimer();
      }
      resumeAllSounds();
    }
  });

  // ======= MAIN GAME LOOP =======
  
  // Get FPS cap from settings
  let fpsCap = getFpsCap();
  const allowedFps = [60, 75, 120, 144, 165, 240, 300, 360];
  if (!allowedFps.includes(fpsCap)) {
    fpsCap = 60;
    localStorage.setItem('fpsCap', fpsCap);
  }

  const BASE_FRAME_MS = 1000 / 60;
  let lastFrameTime = performance.now();
  let accumulatedTime = 0;
  let lastPausedState = false;

  // Main animation loop with fixed timestep and FPS limiting
  function animate(now = performance.now()) {
    rafId = requestAnimationFrame(animate);

    const overlayPaused = window.cosmo?.isPaused?.() === true;
    let delta = now - lastFrameTime;
    
    // Cap delta to prevent huge timestep jumps after stalls/tab switches
    delta = Math.min(delta, MAX_DELTA_MS);

    const isPaused = overlayPaused || gamePaused;
    
    // Only update FPS text when pause state changes
    if (isPaused !== lastPausedState) {
      fpsEl.textContent = isPaused ? "FPS: PAUSED" : "FPS: --";
      lastPausedState = isPaused;
    }

    if (overlayPaused) {
      lastFrameTime = now;
      return;
    }

    if (gamePaused) {
      if (countdownLastTick !== 0 && countdownStep < 4) {
        updateCountdown(now, delta);
      }
      lastFrameTime = now;
      return;
    }

    // Use clamped delta for time-based logic
    const clampedDelta = Math.min(delta, 100); // Prevent spawn logic jumps
    
    if (isSpawningNextWave) {
      waveDelayRemainingMs -= clampedDelta;

      if (waveDelayRemainingMs <= 0) {
        spawnWave(currentWave++);
        isSpawningNextWave = false;
        waveDelayRemainingMs = 0;
      }
    }

    lastFrameTime = now;
    accumulatedTime += delta;

    const frameDuration = 1000 / fpsCap;

    // Skip frame if not enough time has passed (FPS limiting)
    if (accumulatedTime < frameDuration) {
      return;
    }

    const frameScale = frameDuration / BASE_FRAME_MS;

    // Try to spawn power-ups with clamped delta (prevents jumps after stalls)
    if (gameStarted && !gamePaused) {
      trySpawnPowerUp(clampedDelta);
    }

    // Fixed timestep loop - process physics in consistent steps
    // Cap iterations to prevent spiral of death on slow machines
    let iterations = 0;
    while (accumulatedTime >= frameDuration && iterations < MAX_TIMESTEP_ITERATIONS) {
      iterations++;
      // Process player input
      player.setDirection({
        w: isUp(),
        a: isLeft(),
        s: isDown(),
        d: isRight(),
      });
      if (isFire()) player.shoot();
      if (isBoost()) player.dash();

      player.update(frameScale);

      // Remove enemies that wrap too many times (stuck entities)
      const MAX_WRAPS = 5;
      for (let i = enemies.length - 1; i >= 0; i--) {
        const e = enemies[i];
        e.update(now, frameScale);
        e.wrap();
        if (e.wrapCounter >= MAX_WRAPS) {
          e.removeSelf();
          continue;
        }
      }

      // Update and cleanup player bullets
      for (let i = playerBullets.length - 1; i >= 0; i--) {
        const b = playerBullets[i];
        b.x += b.vx * frameScale;
        b.y += b.vy * frameScale;
        if (
          b.x < -20 ||
          b.y < -20 ||
          b.x > window.innerWidth + 20 ||
          b.y > window.innerHeight + 20
        ) {
          b.el.remove();
          playerBullets.splice(i, 1);
        }
      }

      // Update and cleanup enemy bullets
      for (let i = enemyBullets.length - 1; i >= 0; i--) {
        const b = enemyBullets[i];
        b.x += b.vx * frameScale;
        b.y += b.vy * frameScale;
        if (
          b.x < -20 ||
          b.y < -20 ||
          b.x > window.innerWidth + 20 ||
          b.y > window.innerHeight + 20
        ) {
          b.el.remove();
          enemyBullets.splice(i, 1);
        }
      }

      // Update power-ups and remove expired ones
      for (let i = powerUps.length - 1; i >= 0; i--) {
        const p = powerUps[i];
        p.lifetime += delta;
        if (p.lifetime >= p.maxLifetime) {
          p.el.remove();
          powerUps.splice(i, 1);
        }
      }

      const hitFlash = () => {
        if (!player.alive) return;
        player.el.style.opacity = "0.4";
        if (flashTimeout) clearTimeout(flashTimeout);
        flashTimeout = setT(() => {
          player.el.style.opacity = "1";
          flashTimeout = null;
        }, 200);
      };

      // ======= COLLISION DETECTION =======
      
      // Build spatial grid once per physics step for optimized collision checks
      spatialGrid.cells.clear();
      for (const e of enemies) {
        const key = getCellKey(e.x + e.w / 2, e.y + e.h / 2);
        addToGrid(e, key);
      }
      
      // Check collision between player and enemies (using spatial grid)
      if (player.alive) {
        const nearbyEnemies = getNearbyEntities(player.x, player.y, player.w, player.h);
        for (let i = nearbyEnemies.length - 1; i >= 0; i--) {
          const e = nearbyEnemies[i];
          if (aabb(player, e)) {
            e.removeSelf();
            lives--;
            updateHearts();
            playSound("playerHit", 0.5);
            if (lives <= 0) {
              createExplosion(
                player.x + player.w / 2,
                player.y + player.h / 2,
                100
              );
              killPlayer();
              gameOver();
              return;
            } else hitFlash();
            break; // Only one collision per frame
          }
        }
      }

      // Check collision between player and power-ups
      if (player.alive) {
        for (let i = powerUps.length - 1; i >= 0; i--) {
          const p = powerUps[i];
          if (aabb(player, p)) {
            p.el.remove();
            powerUps.splice(i, 1);

            if (p.type === "life") {
              if (lives < maxLives) {
                lives++;
                updateHearts();
                playSound("playerHit", 0.3);
              }
            } else if (p.type === "power") {
              activatePowerBoost();
              playSound("playerHit", 0.4);
            }
            break; // Only one pickup per frame
          }
        }
      }

      // Check collision between player bullets and enemies (using spatial grid)
      for (let j = playerBullets.length - 1; j >= 0; j--) {
        const b = playerBullets[j];
        const nearbyEnemies = getNearbyEntities(b.x, b.y, b.w, b.h);
        
        let hit = false;
        for (let i = nearbyEnemies.length - 1; i >= 0; i--) {
          const e = nearbyEnemies[i];
          if (aabb(b, e)) {
            createExplosion(e.x + e.w / 2, e.y + e.h / 2, scaleValue(64));
            e.removeSelf();
            b.el.remove();
            playerBullets.splice(j, 1);
            score += 10;
            scoreEl.textContent = `Score: ${score}`;
            playSound("enemyDeath", 0.5);
            hit = true;
            break;
          }
        }
        if (hit) continue;
      }

      // Check collision between enemy bullets and player
      if (player.alive) {
        for (let i = enemyBullets.length - 1; i >= 0; i--) {
          const b = enemyBullets[i];
          if (aabb(b, player)) {
            b.el.remove();
            enemyBullets.splice(i, 1);
            lives--;
            updateHearts();
            playSound("playerHit", 0.5);
            if (lives <= 0) {
              createExplosion(
                player.x + player.w / 2,
                player.y + player.h / 2,
                100
              );
              killPlayer();
              gameOver();
              return;
            } else hitFlash();
            break; // Only one hit per frame
          }
        }
      }

      checkAndSpawnNextWave();

      // Check for victory condition (all waves completed)
      if (
        currentWave >= waves.length &&
        enemies.length === 0 &&
        !allWavesSpawned
      ) {
        allWavesSpawned = true;
        gameOver(true);
        return;
      }

      accumulatedTime -= frameDuration;
    }
    
    // If we hit the iteration cap, discard remaining time to prevent accumulation
    if (iterations >= MAX_TIMESTEP_ITERATIONS) {
      accumulatedTime = 0;
    }

    // ======= RENDERING =======
    
    // Batch all DOM transform updates for optimal performance
    // Using requestAnimationFrame ensures these happen in the same frame
    player.render();
    for (const e of enemies) e.render();
    
    // Batch bullet transforms
    for (const b of playerBullets) {
      b.el.style.transform = `translate3d(${b.x}px, ${b.y}px, 0) rotate(${b.rot}deg)`;
    }
    for (const b of enemyBullets) {
      b.el.style.transform = `translate3d(${b.x}px, ${b.y}px, 0) rotate(${b.rot}deg)`;
    }
    for (const p of powerUps) {
      p.el.style.transform = `translate3d(${p.x}px, ${p.y}px, 0)`;
    }

    // Update FPS counter and performance metrics
    fps.frame(now, {
      onLabel: (val) => {
        fpsEl.textContent = `FPS: ${val}`;
        
        // Add performance metrics (visible in console via window.gamePerf)
        if (window.gamePerf?.enabled) {
          window.gamePerf.lastIterations = iterations;
          window.gamePerf.entityCount = enemies.length + playerBullets.length + enemyBullets.length;
          window.gamePerf.accumulatedTime = accumulatedTime.toFixed(2);
        }
      },
    });
  }
  
  // ======= PERFORMANCE DEBUGGING API (accessible via console) =======
  window.gamePerf = {
    enabled: false,
    lastIterations: 0,
    entityCount: 0,
    accumulatedTime: 0,
    toggleDebug() {
      this.enabled = !this.enabled;
      console.log(`Performance debug: ${this.enabled ? 'ON' : 'OFF'}`);
    },
    getStats() {
      return {
        iterations: this.lastIterations,
        entities: this.entityCount,
        accumulated: this.accumulatedTime,
        maxIterations: MAX_TIMESTEP_ITERATIONS,
        enemies: enemies.length,
        playerBullets: playerBullets.length,
        enemyBullets: enemyBullets.length,
        powerUps: powerUps.length,
      };
    }
  };

  // ======= COUNTDOWN SYSTEM (3-2-1-GO) =======
  let countdownStep = 0;
  let countdownRemainingMs = 1000;
  let countdownLastTick = 0;

  function startCountdown() {
    if (countdownLastTick !== 0) return;

    countdownStep = 0;
    countdownRemainingMs = 1000;
    countdownEl.style.opacity = "1";

    const colors = ["red", "yellow", "green", "white"];
    countdownEl.textContent = (3 - countdownStep).toString();
    countdownEl.style.color = colors[countdownStep];

    countdownLastTick = performance.now();

    playSound("numberTick1", 0.3);
  }

  // Update countdown display and progress through countdown stages
  function updateCountdown(now, delta) {
    if (countdownStep >= 4) return;

    countdownRemainingMs -= delta;

    if (countdownRemainingMs <= 0) {
      countdownStep++;

      const colors = ["red", "yellow", "green", "white"];

      if (countdownStep < 3) {
        countdownEl.textContent = (3 - countdownStep).toString();
        countdownEl.style.color = colors[countdownStep];
        countdownRemainingMs = 1000;
        playSound("numberTick1", 0.5);
      } else if (countdownStep === 3) {
        countdownEl.textContent = "GO!";
        countdownEl.style.color = colors[3];
        countdownEl.style.transition = "opacity 0.8s";
        countdownEl.style.opacity = "0";
        countdownRemainingMs = 800; // Duration of the 'GO!' fade
        playSound("numberTick2", 0.3);
        playSound("bgmMain", 0.1, true);
      } else if (countdownStep === 4) {

        countdownEl.style.display = "none";
        
        // Reset player position and make visible
        player.x = window.innerWidth / 2 - player.w / 2;
        player.y = window.innerHeight - scaleValue(120);
        player.el.style.display = "block";
        player.noPowerEl.style.display = "block";
        player.alive = true;

        gamePaused = false;
        resumeMatchTimer();
        checkAndSpawnNextWave();

        countdownLastTick = 0;
      }
    }
  }

  startCountdown();
  gameStarted = true;

  // ======= WINDOW RESIZE HANDLING =======
  
  // Handle window resize and adjust entity positions proportionally
  const handleResize = () => {
    const newWidth = window.innerWidth;
    const newHeight = window.innerHeight;

    if (lastWidth > 0 && lastHeight > 0) {
      player.x = (player.x / lastWidth) * newWidth;
      player.y = (player.y / lastHeight) * newHeight;
    }

    lastWidth = newWidth;
    lastHeight = newHeight;

    resizeTopBar();
    resizeGameArea();
    resizeCountdown();

    player.w = scaleValue(50);
    player.h = scaleValue(50);
    player.el.style.width = `${player.w}px`;
    player.el.style.height = `${player.h}px`;
    player.noPowerEl.style.width = `${player.w}px`;
    player.noPowerEl.style.height = `${player.h}px`;

    enemies.forEach((enemy) => {
      enemy.w = scaleValue(enemy.type.width);
      enemy.h = scaleValue(enemy.type.height);
      enemy.el.style.width = `${enemy.w}px`;
      enemy.el.style.height = `${enemy.h}px`;
    });

    const heartSize = window.innerHeight * 0.04 * gameScale * 0.8;
    heartImages.forEach((heart) => {
      heart.style.width = `${heartSize}px`;
      heart.style.height = `${heartSize}px`;
    });

    player.render();
    for (const e of enemies) e.render();
    for (const b of playerBullets) {
      b.el.style.transform = `translate3d(${b.x}px, ${b.y}px, 0) rotate(${b.rot}deg)`;
    }
    for (const b of enemyBullets) {
      b.el.style.transform = `translate3d(${b.x}px, ${b.y}px, 0) rotate(${b.rot}deg)`;
    }
  };
  const onResize = debounce(() => {
    handleResize();
    initSpatialGrid(); // Rebuild spatial grid on resize
  }, 150);
  addListener(window, "resize", onResize);

  // ======= START THE GAME LOOP =======
  rafId = requestAnimationFrame(animate);

  // ======= CLEANUP FUNCTION =======
  
  // Clean up all game resources when tearing down
  function teardown() {
    if (rafId) cancelAnimationFrame(rafId);
    rafId = null;

    timers.forEach((t) =>
      t.kind === "iv" ? clearInterval(t.id) : clearTimeout(t.id)
    );
    timers = [];

    listeners.forEach(({ target, type, fn, opts }) => {
      try {
        target.removeEventListener(type, fn, opts);
      } catch (err) {
        console.warn('[teardown] Failed to remove listener:', err);
      }
    });
    listeners.length = 0;

    // Cancel stray timeouts
    if (flashTimeout) {
      clearTimeout(flashTimeout);
      flashTimeout = null;
    }
    if (powerBoostTimeout) {
      clearTimeout(powerBoostTimeout);
      powerBoostTimeout = null;
    }

    pauseMatchTimer();

    try {
      root.replaceChildren();
    } catch (err) {
      console.warn('[teardown] Failed to clear root:', err);
    }
    try {
      topBar.remove();
    } catch (err) {
      console.error('[restart] failed; reloading:', err);
      location.reload();
    }

    enemies.splice(0).forEach((e) => {
      try {
        e.el.remove();
      } catch (err) {
        console.error('[restart] failed; reloading:', err);
        location.reload();
      }
    });
    playerBullets.splice(0).forEach((b) => {
      try {
        b.el.remove();
      } catch (err) {
        console.error('[restart] failed; reloading:', err);
        location.reload();
      }
    });
    enemyBullets.splice(0).forEach((b) => {
      try {
        b.el.remove();
      } catch (err) {
        console.error('[restart] failed; reloading:', err);
        location.reload();
      }
    });
  }

  return { teardown };
}
