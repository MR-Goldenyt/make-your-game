// scripts/input.js

// Central key state (lowercase keys only)
export const keys = {
  w: false, a: false, s: false, d: false,
  ' ': false,           // space
  shift: false,
};

// Helpers so your game code reads nicely
export const isLeft   = () => keys.a;
export const isRight  = () => keys.d;
export const isUp     = () => keys.w;
export const isDown   = () => keys.s;
export const isFire   = () => keys[' '];
export const isBoost  = () => keys.shift;

/**
 * Attach listeners once. Call near game init.
 * Options:
 *  - preventScroll: prevent default browser scroll on arrows/space (default true)
 */
export function setupInput({ preventScroll = true } = {}) {
  const blockKeys = new Set([' ', 'arrowleft', 'arrowright', 'arrowup', 'arrowdown']);

  window.addEventListener('keydown', (e) => {
    const k = e.key.toLowerCase();

    // Optional: stop page scrolling on gameplay keys
    if (preventScroll && blockKeys.has(k)) e.preventDefault();

    // Arrow → WASD aliases
    if (k === 'arrowleft')  keys.a = true;
    else if (k === 'arrowright') keys.d = true;
    else if (k === 'arrowup')    keys.w = true;
    else if (k === 'arrowdown')  keys.s = true;

    // Direct keys
    if (k in keys) keys[k] = true;
  }, { passive: false });

  window.addEventListener('keyup', (e) => {
    const k = e.key.toLowerCase();

    if (preventScroll && blockKeys.has(k)) e.preventDefault();

    if (k === 'arrowleft')  keys.a = false;
    else if (k === 'arrowright') keys.d = false;
    else if (k === 'arrowup')    keys.w = false;
    else if (k === 'arrowdown')  keys.s = false;

    if (k in keys) keys[k] = false;
  }, { passive: false });
}
