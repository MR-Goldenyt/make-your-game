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
 * Lightweight FPS meter with short-window smoothing.
 * const fps = createFpsMeter(500); // sample every 500ms
 * fps.tick(); // call once per frame; returns smoothed FPS
 * fps.value(); // get last smoothed value
 */
export function createFpsMeter(sampleMs = 500) {
  let last = performance.now();
  let frames = 0;
  let smoothed = 60;

  return {
    tick() {
      frames++;
      const now = performance.now();
      const dt = now - last;
      if (dt >= sampleMs) {
        const inst = (frames * 1000) / dt;
        smoothed = smoothed * 0.6 + inst * 0.4; // EMA blend
        frames = 0;
        last = now;
      }
      return smoothed;
    },
    value() {
      return smoothed;
    },
  };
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