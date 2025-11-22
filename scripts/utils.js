export function setTransform(el, x, y, rotDeg = 0) {
  el.style.transform = `translate3d(${x}px, ${y}px, 0) rotate(${rotDeg}deg)`;
}

export function renderEntity(ent) {
  ent.el.style.transform = `translate3d(${ent.x}px, ${ent.y}px, 0) rotate(${ent.rot || 0}deg)`;
}

export function aabb(a, b) {
  return !(
    a.x + a.w < b.x ||
    a.x > b.x + b.w ||
    a.y + a.h < b.y ||
    a.y > b.y + b.h
  );
}

export function createFpsCounter({
  windowMs = 1000,
  updateMs = 250,
  snapTo = [60, 75, 120, 144, 165],
  snapTolerance = 1,
} = {}) {
  const stamps = [];
  let lastLabelAt = 0;
  let lastValue = 0;

  function frame(nowMs, { onLabel } = {}) {
    stamps.push(nowMs);

    const cutoff = nowMs - windowMs;
    while (stamps.length && stamps[0] < cutoff) stamps.shift();

    const measured = stamps.length * (1000 / windowMs);
    let display = measured;
    for (const t of snapTo) {
      if (Math.abs(measured - t) <= snapTolerance) {
        display = t;
        break;
      }
    }

    if (nowMs - lastLabelAt >= updateMs) {
      lastLabelAt = nowMs;
      lastValue = display;
      onLabel?.(Math.round(display));
    }

    return measured;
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

// Safe localStorage helpers
export function getStringEnum(key, allowed, fallback) {
  try {
    const v = localStorage.getItem(key);
    if (typeof v !== 'string') return fallback;
    if (allowed.includes(v)) return v;
  } catch (e) { /* storage read failed */ }
  localStorage.setItem(key, fallback);
  return fallback;
}

export function getIntInRange(key, fallback, min = -Infinity, max = Infinity) {
  try {
    const raw = localStorage.getItem(key);
    if (raw === null) { localStorage.setItem(key, String(fallback)); return fallback; }
    const n = Number.parseInt(raw, 10);
    if (!Number.isFinite(n)) { localStorage.setItem(key, String(fallback)); return fallback; }
    const clamped = Math.min(max, Math.max(min, n));
    if (clamped !== n) localStorage.setItem(key, String(clamped));
    return clamped;
  } catch (e) { localStorage.setItem(key, String(fallback)); return fallback; }
}

export function getIndexSafe(key, length, fallback = 0) {
  const i = getIntInRange(key, fallback, 0, Math.max(0, length - 1));
  return i;
}