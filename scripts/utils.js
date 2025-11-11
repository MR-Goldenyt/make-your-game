/**
 * GPU-friendly transform write (one composite op, no layout).
 * Usage: setTransform(el, x, y, rotDeg)
 */
export function setTransform(el, x, y, rotDeg = 0) {
  el.style.transform = `translate3d(${x}px, ${y}px, 0) rotate(${rotDeg}deg)`;
}

/**
 * Render a model object with numeric state.
 * Expects: ent = { el, x, y, w, h, rot? }
 */
export function renderEntity(ent) {
  ent.el.style.transform = `translate3d(${ent.x}px, ${ent.y}px, 0) rotate(${ent.rot || 0}deg)`;
}

/**
 * Axis-Aligned Bounding Box collision (numeric, no DOM reads).
 * a,b: {x, y, w, h}
 */
export function aabb(a, b) {
  return !(
    a.x + a.w < b.x ||
    a.x > b.x + b.w ||
    a.y + a.h < b.y ||
    a.y > b.y + b.h
  );
}

/**
 * Fast distance squared check (avoids sqrt for performance).
 * Use for proximity checks before doing expensive operations.
 */
export function distanceSquared(x1, y1, x2, y2) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  return dx * dx + dy * dy;
}

/**
 * Check if point/entity is within a radius (squared for performance).
 */
export function withinRadius(x1, y1, x2, y2, radiusSquared) {
  return distanceSquared(x1, y1, x2, y2) <= radiusSquared;
}

/**
 * Simple spatial grid for collision detection optimization.
 * Reduces collision checks from O(n²) to O(n) in most cases.
 */
export class SpatialGrid {
  constructor(width, height, cellSize = 100) {
    this.width = width;
    this.height = height;
    this.cellSize = cellSize;
    this.cols = Math.ceil(width / cellSize);
    this.rows = Math.ceil(height / cellSize);
    this.cells = new Map();
  }

  clear() {
    this.cells.clear();
  }

  _hash(col, row) {
    return row * this.cols + col;
  }

  insert(entity) {
    const minCol = Math.max(0, Math.floor(entity.x / this.cellSize));
    const maxCol = Math.min(this.cols - 1, Math.floor((entity.x + entity.w) / this.cellSize));
    const minRow = Math.max(0, Math.floor(entity.y / this.cellSize));
    const maxRow = Math.min(this.rows - 1, Math.floor((entity.y + entity.h) / this.cellSize));

    for (let row = minRow; row <= maxRow; row++) {
      for (let col = minCol; col <= maxCol; col++) {
        const hash = this._hash(col, row);
        if (!this.cells.has(hash)) {
          this.cells.set(hash, []);
        }
        this.cells.get(hash).push(entity);
      }
    }
  }

  query(entity) {
    const minCol = Math.max(0, Math.floor(entity.x / this.cellSize));
    const maxCol = Math.min(this.cols - 1, Math.floor((entity.x + entity.w) / this.cellSize));
    const minRow = Math.max(0, Math.floor(entity.y / this.cellSize));
    const maxRow = Math.min(this.rows - 1, Math.floor((entity.y + entity.h) / this.cellSize));

    const results = new Set();
    for (let row = minRow; row <= maxRow; row++) {
      for (let col = minCol; col <= maxCol; col++) {
        const hash = this._hash(col, row);
        const cell = this.cells.get(hash);
        if (cell) {
          for (const e of cell) {
            results.add(e);
          }
        }
      }
    }
    return Array.from(results);
  }
}

/**
 * Lightweight FPS meter with short-window smoothing.
 * const fps = createFpsMeter(500); // sample every 500ms
 * fps.tick(); // call once per frame; returns smoothed FPS
 * fps.value(); // get last smoothed value
 */
export function createFpsCounter({
  windowMs = 1000,   // rolling window length
  updateMs = 250,    // label update cadence
  snapTo = [60, 75, 120, 144, 165],
  snapTolerance = 1, // snap if within ±0.75 fps
} = {}) {
  const stamps = [];
  let lastLabelAt = 0;
  let lastValue = 0;

  function frame(nowMs, { onLabel } = {}) {
    // record this rendered frame time
    stamps.push(nowMs);

    // drop samples outside the rolling window
    const cutoff = nowMs - windowMs;
    while (stamps.length && stamps[0] < cutoff) stamps.shift();

    // frames per window → fps
    const measured = stamps.length * (1000 / windowMs);

    // optional snapping to common caps
    let display = measured;
    for (const t of snapTo) {
      if (Math.abs(measured - t) <= snapTolerance) {
        display = t;
        break;
      }
    }

    // throttle label updates
    if (nowMs - lastLabelAt >= updateMs) {
      lastLabelAt = nowMs;
      lastValue = display;
      onLabel?.(Math.round(display));
    }

    return measured; // raw value if you ever need it
  }

  function forceLabel({ onLabel } = {}) {
    onLabel?.(Math.round(lastValue));
  }

  return { frame, forceLabel };
}



/**
 * Debounce helper for resize/layout recalcs.
 * const onResize = debounce(() => { ... }, 150);
 * window.addEventListener('resize', onResize);
 */
export function debounce(fn, ms = 150) {
  let t;
  return (...args) => {
    clearTimeout(t);
    t = setTimeout(() => fn(...args), ms);
  };
}

/* ---- Optional small helpers (nice to have) ---- */

/** Clamp number to [min, max] */
export function clamp(v, min, max) {
  return v < min ? min : v > max ? max : v;
}

/** Linear interpolation */
export function lerp(a, b, t) {
  return a + (b - a) * t;
}

export function getFpsCap() {
  return parseInt(localStorage.getItem('fpsCap')) || 60;
}