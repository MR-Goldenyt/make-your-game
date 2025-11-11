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
let inputInitialized = false;

export function setupInput({ preventScroll = true } = {}) {
  // Prevent multiple initialization
  if (inputInitialized) return;
  inputInitialized = true;

  const blockKeys = new Set([' ', 'arrowleft', 'arrowright', 'arrowup', 'arrowdown']);

  window.addEventListener('keydown', (e) => {
    const k = e.key.toLowerCase();

    // Optional: stop page scrolling on gameplay keys
    if (preventScroll && blockKeys.has(k)) e.preventDefault();

    // Arrow → WASD aliases (optimized with switch for better branch prediction)
    switch (k) {
      case 'arrowleft':  keys.a = true; break;
      case 'arrowright': keys.d = true; break;
      case 'arrowup':    keys.w = true; break;
      case 'arrowdown':  keys.s = true; break;
      default:
        // Direct keys
        if (k in keys) keys[k] = true;
    }
  }, { passive: false });

  window.addEventListener('keyup', (e) => {
    const k = e.key.toLowerCase();

    if (preventScroll && blockKeys.has(k)) e.preventDefault();

    switch (k) {
      case 'arrowleft':  keys.a = false; break;
      case 'arrowright': keys.d = false; break;
      case 'arrowup':    keys.w = false; break;
      case 'arrowdown':  keys.s = false; break;
      default:
        if (k in keys) keys[k] = false;
    }
  }, { passive: false });
}
