// scripts/game.js
import { playerModels, enemyTypes, waves, explosionImg } from "./models.js";
import { setTransform, aabb, createFpsCounter, getFpsCap, SpatialGrid, distanceSquared } from "./utils.js"; // ← no debounce import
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

// ======= Small local debounce (avoids import crash) =======
function debounce(fn, wait = 150) {
  let t = null;
  return (...args) => {
    clearTimeout(t);
    t = setTimeout(() => fn(...args), wait);
  };
}

// Build a fresh game instance each time.
export function createGame({
  root = document.getElementById("gameArea"),
} = {}) {
  // ─────────────────────────────────────────────────────────
  // Instance state / utilities
  // ─────────────────────────────────────────────────────────
  let rafId = null;
  let timers = []; // { kind: 'to'|'iv', id }
  const listeners = []; // { target, type, fn, opts }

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

  // ─────────────────────────────────────────────────────────
  // Input bootstrap per instance
  // ─────────────────────────────────────────────────────────
  setupInput(); // Arrow↔WASD, prevent scroll on arrows/space

  // ─────────────────────────────────────────────────────────
  // STATE (instance-scoped)
  // ─────────────────────────────────────────────────────────
  let lastWidth = window.innerWidth;
  let lastHeight = window.innerHeight;

  let gamePaused = true; // internal pause until countdown finishes
  let gameStarted = false;
  let currentWave = 0;
  let score = 0;
  let lives = 6;
  let matchSeconds = 0;
  let timerInterval = null;
  let gameScale = 1.5;

  let flashTimeout = null;

  let allWavesSpawned = false;
  let isSpawningNextWave = false;
  const WAVE_DELAY_MS = 2000;
  let waveDelayRemainingMs = 0;

  const enemies = [];
  const playerBullets = [];
  const enemyBullets = [];

  // ─────────────────────────────────────────────────────────
  // SPATIAL GRID for optimized collision detection
  // ─────────────────────────────────────────────────────────
  let spatialGrid = new SpatialGrid(window.innerWidth, window.innerHeight, 150);

  // ─────────────────────────────────────────────────────────
  // OBJECT POOLS to reduce GC pressure
  // ─────────────────────────────────────────────────────────
  const bulletPool = [];
  const explosionPool = [];
  const MAX_POOL_SIZE = 100;

  function getBulletFromPool() {
    return bulletPool.pop() || null;
  }

  function returnBulletToPool(bullet) {
    if (bulletPool.length < MAX_POOL_SIZE) {
      bullet.el.style.display = 'none';
      bulletPool.push(bullet);
    } else {
      bullet.el.remove();
    }
  }

  function getExplosionFromPool() {
    return explosionPool.pop() || null;
  }

  function returnExplosionToPool(explosion) {
    if (explosionPool.length < MAX_POOL_SIZE) {
      explosion.style.display = 'none';
      explosionPool.push(explosion);
    } else {
      explosion.remove();
    }
  }

  // ─────────────────────────────────────────────────────────
  // ROOT / LAYOUT
  // ─────────────────────────────────────────────────────────
  root.replaceChildren(); // start clean
  root.style.position = "relative";
  root.style.width = "100%";
  root.style.height = "100%";
  root.style.overflow = "hidden";
  root.style.zIndex = "0";

  // ======= TOP BAR =======
  const topBar = document.createElement("div");
  topBar.style.position = "fixed";
  topBar.style.top = "0";
  topBar.style.left = "0";
  topBar.style.width = "100%";
  topBar.style.height = "50px";
  topBar.style.zIndex = "2";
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

  // ======= HEART LIVES =======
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
    heart.style.zIndex = "2";
    livesContainer.appendChild(heart);
    heartImages.push(heart);
  }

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

  // SIZING HELPERS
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

  // ======= COUNTDOWN =======
  const countdownEl = document.createElement("div");
  countdownEl.style.position = "absolute";
  countdownEl.style.top = "50%";
  countdownEl.style.left = "50%";
  countdownEl.style.transform = "translate(-50%, -50%)";
  countdownEl.style.fontFamily = "monospace";
  countdownEl.style.fontWeight = "bold";
  countdownEl.style.fontSize = `${window.innerHeight * 0.1}px`;
  countdownEl.style.zIndex = "2";
  countdownEl.style.textAlign = "center";
  root.appendChild(countdownEl);

  function resizeCountdown() {
    countdownEl.style.fontSize = `${window.innerHeight * 0.1}px`;
  }

  // ======= EXPLOSION (transform) with object pooling =======
  function createExplosion(x, y, size = 64) {
    let explosion = getExplosionFromPool();
    
    if (!explosion) {
      explosion = document.createElement("img");
      explosion.src = explosionImg;
      explosion.style.position = "absolute";
      explosion.style.pointerEvents = "none";
      explosion.style.zIndex = "2";
      explosion.style.willChange = "transform";
      root.appendChild(explosion);
    }
    
    explosion.style.display = "block";
    explosion.style.width = `${size}px`;
    explosion.style.height = `${size}px`;
    setTransform(explosion, x - size / 2, y - size / 2);
    
    setT(() => returnExplosionToPool(explosion), 700);
  }

  // ======= GAME OVER / DEATH HELPERS =======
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

  function gameOver(win = false) {
    gamePaused = true;
    pauseMatchTimer();
    stopBGM();

    // Dynamically import the endGameMenu and show it
    import("./endGameMenu.js").then((mod) => {
      mod.createEndGameMenu({
        score,
        win,
        onReturnToMenu: () => {
          // Remove game area, show main menu
          document.getElementById("gameArea")?.replaceChildren();
          // Show main menu (assume showMenu is globally available or reload)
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

  // ======= PLAYER =======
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
      this.noPowerEl.style.zIndex = "2";
      this.noPowerEl.style.position = "absolute";
      this.noPowerEl.style.willChange = "transform";
      root.appendChild(this.noPowerEl);

      this.el = document.createElement("img");
      this.el.src = imagePowered;
      this.el.className = "player entity";
      this.el.style.width = `${this.w}px`;
      this.el.style.height = `${this.h}px`;
      this.el.style.transition = "opacity 0.3s ease";
      this.el.style.zIndex = "3";
      this.el.style.position = "absolute";
      this.el.style.willChange = "transform";
      root.appendChild(this.el);

      this.alive = true;

      // hide until countdown finishes
      this.el.style.display = "none";
      this.noPowerEl.style.display = "none";
    }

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

    shoot() {
      if (this.shootCooldown || !this.alive) return;
      this.shootCooldown = true;
      setT(() => (this.shootCooldown = false), 100);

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

    // NOTE: accepts scale (multiplier compared to 60fps baseline)
    update(scale = 1) {
      if (!this.alive) return;
      // apply velocity scaled so movement is frame-rate independent
      this.x += this.vx * scale;
      this.y += this.vy * scale;
      this.wrap();
    }

    render() {
      if (!this.alive) return;
      this.el.style.transform = `translate3d(${this.x}px, ${this.y}px, 0) rotate(${this.rot}deg)`;
      this.noPowerEl.style.transform = `translate3d(${this.x}px, ${this.y}px, 0) rotate(${this.rot}deg)`;
    }

    wrap() {
      const w = window.innerWidth;
      const h = window.innerHeight;
      if (this.x > w) this.x = -this.w;
      if (this.x + this.w < 0) this.x = w;
      if (this.y > h) this.y = -this.h;
      if (this.y + this.h < 0) this.y = h;
    }
  }

  // ======= ENTITIES ARRAYS / PLAYER INSTANCE =======
  const selectedName = localStorage.getItem("playerSelectedShip") || "Nova";
  const model = playerModels.find((m) => m.name === selectedName);

  const player = new Player(
    model.poweredImg,
    model.noPowerImg,
    model.projectile
  );

  // -------- Factories: numeric models from the start --------
  function createEnemy(type) {
    const w = scaleValue(type.width);
    const h = scaleValue(type.height);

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
    el.style.zIndex = "1";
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
      // NOTE: update accepts (nowMs, scale) where scale is multiplier vs 60fps baseline
      update(nowMs, scale = 1) {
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

        // apply velocities using the same scale multiplier as player
        this.x += this.vx * scale;
        this.y += this.vy * scale;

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

        // X-axis wrap
        if (this.x > w) {
          this.x = -this.w;
          wrapped = true;
        } else if (this.x + this.w < 0) {
          this.x = w;
          wrapped = true;
        }

        // Y-axis wrap
        if (this.y > h) {
          this.y = -this.h;
          wrapped = true;
        } else if (this.y + this.h < 0) {
          this.y = h;
          wrapped = true;
        }

        // Only count a wrap if a boundary was actually crossed
        if (wrapped) {
          this.wrapCounter++;
        }
      },
    };

    enemy.render?.();
    return enemy;
  }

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

    let b = getBulletFromPool();
    
    if (b) {
      // Reuse pooled bullet
      b.el.style.display = "block";
      b.el.src = projectileImage;
      b.x = originX - bw / 2;
      b.y = originY - bh / 2;
      b.w = bw;
      b.h = bh;
      b.vx = Math.cos(angleRad) * speed;
      b.vy = Math.sin(angleRad) * speed;
      b.rot = rotDeg;
    } else {
      // Create new bullet
      const el = document.createElement("img");
      el.src = projectileImage;
      el.className = "bullet entity";
      el.style.position = "absolute";
      el.style.width = `${bw}px`;
      el.style.height = `${bh}px`;
      el.style.zIndex = "1";
      el.style.willChange = "transform";
      root.appendChild(el);

      b = {
        el,
        x: originX - bw / 2,
        y: originY - bh / 2,
        w: bw,
        h: bh,
        vx: Math.cos(angleRad) * speed,
        vy: Math.sin(angleRad) * speed,
        rot: rotDeg,
      };
    }

    b.el.style.transform = `translate3d(${b.x}px, ${b.y}px, 0) rotate(${b.rot}deg)`;
    playerBullets.push(b);
    return b;
  }

  // Rate-limiting for enemy shooting sound (shared state for rate limiting)
  let lastEnemyShootSoundTime = 0;
  const ENEMY_SHOOT_SOUND_RATE_LIMIT = 50;

  function createEnemyBullet(originX, originY, angleRad) {
    const bw = scaleValue(12),
      bh = scaleValue(12);
    const speed = scaleValue(5);

    const rotDeg = angleRad * (180 / Math.PI) + 90;

    let b = getBulletFromPool();
    
    if (b) {
      // Reuse pooled bullet
      b.el.style.display = "block";
      b.el.src = "./assets/entities/projectiles/pellet.png";
      b.x = originX - bw / 2;
      b.y = originY - bh / 2;
      b.w = bw;
      b.h = bh;
      b.vx = Math.cos(angleRad) * speed;
      b.vy = Math.sin(angleRad) * speed;
      b.rot = rotDeg;
    } else {
      // Create new bullet
      const el = document.createElement("img");
      el.src = "./assets/entities/projectiles/pellet.png";
      el.className = "bullet entity";
      el.style.position = "absolute";
      el.style.width = `${bw}px`;
      el.style.height = `${bh}px`;
      el.style.zIndex = "0";
      el.style.willChange = "transform";
      root.appendChild(el);

      b = {
        el,
        x: originX - bw / 2,
        y: originY - bh / 2,
        w: bw,
        h: bh,
        vx: Math.cos(angleRad) * speed,
        vy: Math.sin(angleRad) * speed,
        rot: rotDeg,
      };
    }

    b.el.style.transform = `translate3d(${b.x}px, ${b.y}px, 0) rotate(${b.rot}deg)`;
    enemyBullets.push(b);

    const now = performance.now();
    if (now - lastEnemyShootSoundTime > ENEMY_SHOOT_SOUND_RATE_LIMIT) {
      playSound("enemyShoot", 0.1);
      lastEnemyShootSoundTime = now;
    }

    return b;
  }

  // ======= WAVES  =======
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

  function checkAndSpawnNextWave() {
    if (enemies.length > 0) return;
    if (currentWave >= waves.length) return;

    if (!isSpawningNextWave) {
      isSpawningNextWave = true;
      // START the delay by setting the full time required
      waveDelayRemainingMs = WAVE_DELAY_MS;
    }
  }

  // ======= MATCH TIMER (pause-aware) =======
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

  // ======= PAUSE OVERLAY INTEGRATION =======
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

  // ======= MAIN LOOP =======
  let fpsCap = getFpsCap();
  const allowedFps = [60, 75, 120, 144, 165, 240, 300, 360];
  if (!allowedFps.includes(fpsCap)) {
    // fallback to 60
    fpsCap = 60;
    localStorage.setItem('fpsCap', fpsCap);
  }
  // uncomment if realtime fps update is needed
  // window.addEventListener('settings:fpsCap', e => {
  //   fpsCap = e.detail.fps;
  // });

  // We'll treat the existing velocity numbers as "per 60fps-frame" units to preserve
  // behavior at the 60fps baseline. Then we compute a scale factor so movement is
  // independent of the actual framerate.
  const BASE_FRAME_MS = 1000 / 60; // baseline frame duration (60 fps)
  let lastFrameTime = performance.now();
  let accumulatedTime = 0;

  function animate(now = performance.now()) {
    rafId = requestAnimationFrame(animate);

    const overlayPaused = window.cosmo?.isPaused?.() === true;
    const delta = now - lastFrameTime;

    if (overlayPaused) {
      lastFrameTime = now;
      return;
    }

    if (gamePaused) {
      if (countdownLastTick !== 0 && countdownStep < 4) {
        // If countdown is active, update it
        updateCountdown(now, delta);
      }
      // Whether countdown ran or not, we skip the main game simulation
      lastFrameTime = now;
      return;
    }

    if (isSpawningNextWave) {
      // Only advance the timer if the game is NOT paused
      waveDelayRemainingMs -= delta;

      if (waveDelayRemainingMs <= 0) {
        // Delay is over, spawn the next wave
        spawnWave(currentWave++);
        isSpawningNextWave = false; // Reset flag
        waveDelayRemainingMs = 0;
      }
    }

    // accumulate time since last RAF
    lastFrameTime = now;
    accumulatedTime += delta;

    // desired per-step frame duration (based on fpsCap)
    const frameDuration = 1000 / fpsCap;

    // if not enough accumulated time to run a simulation step, bail out (we skip updates & render)
    if (accumulatedTime < frameDuration) {
      // We still want a regular fps tick only when we actually render. Because we are skipping,
      // do not tick fps here to avoid misleading low counts.
      return;
    }

    // Convert frameDuration into a scale relative to the 60fps baseline.
    // Example: if frameDuration = 16.666 -> scale = 1 (60fps baseline)
    // If frameDuration = 33.333 (30fps cap) -> scale = 2 (positions move twice per simulation step)
    const frameScale = frameDuration / BASE_FRAME_MS;

    // run fixed-step updates for each accumulated frame. This allows simulation to catch up
    // if extra time has passed (we also cap dt per-step via the frameDuration logic).
    while (accumulatedTime >= frameDuration) {
      // ----- INPUT -----
      // keep exactly as before — input fires every simulation tick
      player.setDirection({
        w: isUp(),
        a: isLeft(),
        s: isDown(),
        d: isRight(),
      });
      if (isFire()) player.shoot();
      if (isBoost()) player.dash();

      // ----- UPDATE -----
      // player.update now takes (scale) to move in a framerate-independent way
      player.update(frameScale);

      // enemies: pass now and scale (optimized loop)
      const MAX_WRAPS = 5; // Define the limit
      const enemyCount = enemies.length;
      for (let i = enemyCount - 1; i >= 0; i--) {
        const e = enemies[i];
        e.update(now, frameScale);
        e.wrap();
        if (e.wrapCounter >= MAX_WRAPS) {
          e.removeSelf();
        }
      }

      // bullets: apply scaled movement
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
          returnBulletToPool(b);
          playerBullets.splice(i, 1);
        }
      }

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
          returnBulletToPool(b);
          enemyBullets.splice(i, 1);
        }
      }

      // ----- COLLISIONS (Optimized with Spatial Grid) -----
      const hitFlash = () => {
        if (!player.alive) return;
        player.el.style.opacity = "0.4";
        if (flashTimeout) clearTimeout(flashTimeout);
        flashTimeout = setT(() => {
          player.el.style.opacity = "1";
          flashTimeout = null;
        }, 200);
      };

      // Build spatial grid for this frame
      spatialGrid.clear();
      for (const e of enemies) {
        spatialGrid.insert(e);
      }

      // Player ↔ Enemies (use spatial grid)
      if (player.alive) {
        const nearbyEnemies = spatialGrid.query(player);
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
          }
        }
      }

      // PlayerBullets ↔ Enemies (use spatial grid)
      for (let j = playerBullets.length - 1; j >= 0; j--) {
        const b = playerBullets[j];
        const nearbyEnemies = spatialGrid.query(b);
        
        for (let i = nearbyEnemies.length - 1; i >= 0; i--) {
          const e = nearbyEnemies[i];
          if (aabb(b, e)) {
            createExplosion(e.x + e.w / 2, e.y + e.h / 2, scaleValue(64));
            e.removeSelf();
            returnBulletToPool(b);
            playerBullets.splice(j, 1);
            score += 10;
            scoreEl.textContent = `Score: ${score}`;
            playSound("enemyDeath", 0.5);
            break;
          }
        }
      }

      // EnemyBullets ↔ Player (direct check, only one player)
      if (player.alive) {
        for (let i = enemyBullets.length - 1; i >= 0; i--) {
          const b = enemyBullets[i];
          if (aabb(b, player)) {
            returnBulletToPool(b);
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
          }
        }
      }

      checkAndSpawnNextWave();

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

    // ----- RENDER (Batched for better performance) -----
    // Batch all transform updates together to minimize layout thrashing
    player.render();
    
    // Render enemies
    const enemyCount = enemies.length;
    for (let i = 0; i < enemyCount; i++) {
      enemies[i].render();
    }
    
    // Render player bullets
    const playerBulletCount = playerBullets.length;
    for (let i = 0; i < playerBulletCount; i++) {
      const b = playerBullets[i];
      b.el.style.transform = `translate3d(${b.x}px, ${b.y}px, 0) rotate(${b.rot}deg)`;
    }
    
    // Render enemy bullets
    const enemyBulletCount = enemyBullets.length;
    for (let i = 0; i < enemyBulletCount; i++) {
      const b = enemyBullets[i];
      b.el.style.transform = `translate3d(${b.x}px, ${b.y}px, 0) rotate(${b.rot}deg)`;
    }

    // ----- FPS DISPLAY -----
    // we tick fps when we render (so displayed FPS corresponds to actual renders)
    fps.frame(now, {
      onLabel: (val) => {
        fpsEl.textContent = `FPS: ${val}`;
      },
    });
  }

  // ======= COUNTDOWN =======

  let countdownStep = 0;
  let countdownRemainingMs = 1000;
  let countdownLastTick = 0;

  function startCountdown() {
    // Only run if not already started
    if (countdownLastTick !== 0) return;

    // Reset state for the start
    countdownStep = 0;
    countdownRemainingMs = 1000;
    countdownEl.style.opacity = "1";

    const colors = ["red", "yellow", "green", "white"];
    countdownEl.textContent = (3 - countdownStep).toString();
    countdownEl.style.color = colors[countdownStep];

    // Set the first tick time to kick off the rAF logic
    countdownLastTick = performance.now();

    playSound("numberTick1", 0.3);
  }

  function updateCountdown(now, delta) {
    if (countdownStep >= 4) return; // Already finished

    // Use delta time to make the countdown smooth and pause-aware
    countdownRemainingMs -= delta;

    if (countdownRemainingMs <= 0) {
      countdownStep++;

      const colors = ["red", "yellow", "green", "white"];

      if (countdownStep < 3) {
        // COUNTDOWN: 3, 2, 1
        countdownEl.textContent = (3 - countdownStep).toString();
        countdownEl.style.color = colors[countdownStep];
        countdownRemainingMs = 1000; // Reset for the next 1 second interval
        playSound("numberTick1", 0.5);
      } else if (countdownStep === 3) {
        // GO! (Duration: 800ms fade)
        countdownEl.textContent = "GO!";
        countdownEl.style.color = colors[3];
        countdownEl.style.transition = "opacity 0.8s";
        countdownEl.style.opacity = "0";
        countdownRemainingMs = 800; // Duration of the 'GO!' fade
        playSound("numberTick2", 0.3);
        playSound("bgmMain", 0.1, true);
      } else if (countdownStep === 4) {
        // START GAME (After GO! fade is complete)

        // Clean up countdown element
        countdownEl.style.display = "none";

        // Reset player position and display
        player.x = window.innerWidth / 2 - player.w / 2;
        player.y = window.innerHeight - scaleValue(120);
        player.el.style.display = "block";
        player.noPowerEl.style.display = "block";
        player.alive = true;

        // START THE GAME!
        gamePaused = false;
        resumeMatchTimer();
        checkAndSpawnNextWave();

        // Signal that the countdown is finished
        countdownLastTick = 0;
      }
    }
  }

  startCountdown();
  gameStarted = true;

  // ======= RESIZE (debounced) =======
  const handleResize = () => {
    const newWidth = window.innerWidth;
    const newHeight = window.innerHeight;

    if (lastWidth > 0 && lastHeight > 0) {
      player.x = (player.x / lastWidth) * newWidth;
      player.y = (player.y / lastHeight) * newHeight;
    }

    lastWidth = newWidth;
    lastHeight = newHeight;

    // Recreate spatial grid with new dimensions
    spatialGrid = new SpatialGrid(newWidth, newHeight, 150);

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
  const onResize = debounce(handleResize, 150);
  addListener(window, "resize", onResize);

  // ======= BOOT LOOP =======
  rafId = requestAnimationFrame(animate);

  // ======= PUBLIC TEARDOWN =======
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
      } catch {}
    });
    listeners.length = 0;

    // Cancel stray timeouts
    if (flashTimeout) {
      clearTimeout(flashTimeout);
      flashTimeout = null;
    }

    // Clear wave + match timers
    pauseMatchTimer();

    // Remove DOM
    try {
      root.replaceChildren();
    } catch {}
    try {
      topBar.remove();
    } catch {}

    // Clear object pools
    bulletPool.splice(0).forEach((b) => {
      try {
        b.el.remove();
      } catch {}
    });
    explosionPool.splice(0).forEach((exp) => {
      try {
        exp.remove();
      } catch {}
    });

    // Remove entities safely
    enemies.splice(0).forEach((e) => {
      try {
        e.el.remove();
      } catch {}
    });
    playerBullets.splice(0).forEach((b) => {
      try {
        b.el.remove();
      } catch {}
    });
    enemyBullets.splice(0).forEach((b) => {
      try {
        b.el.remove();
      } catch {}
    });

    // Clear spatial grid
    spatialGrid.clear();
  }

  return { teardown };
}
