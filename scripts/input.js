
export const keys = {
  w: false, a: false, s: false, d: false,
  ' ': false, // space
  shift: false,
};

export const isLeft   = () => keys.a;
export const isRight  = () => keys.d;
export const isUp     = () => keys.w;
export const isDown   = () => keys.s;
export const isFire   = () => keys[' '];
export const isBoost  = () => keys.shift;

export function setupInput({ preventScroll = true } = {}) {
  const blockKeys = new Set([' ', 'arrowleft', 'arrowright', 'arrowup', 'arrowdown']);

  window.addEventListener('keydown', (e) => {
    const k = e.key.toLowerCase();

    if (preventScroll && blockKeys.has(k)) e.preventDefault();

    if (k === 'arrowleft')  keys.a = true;
    else if (k === 'arrowright') keys.d = true;
    else if (k === 'arrowup')    keys.w = true;
    else if (k === 'arrowdown')  keys.s = true;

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
