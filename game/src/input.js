// Keyboard and mouse, read the same frame they change: held keys, one-shot presses, and a mouse
// target the moth flies toward while the left button is held.

const held = new Set();
const pressed = new Set();
const mouse = { x: 0, y: 0, down: false, right: false, active: false };

const KEY_ALIASES = {
  ArrowLeft: 'left', KeyA: 'left',
  ArrowRight: 'right', KeyD: 'right',
  ArrowUp: 'up', KeyW: 'up',
  ArrowDown: 'down', KeyS: 'down',
  Space: 'fire', KeyZ: 'fire', KeyJ: 'fire',
  KeyX: 'burst', KeyK: 'burst',
  ShiftLeft: 'focus', ShiftRight: 'focus',
  Enter: 'start', NumpadEnter: 'start',
  KeyP: 'pause', Escape: 'pause',
  KeyM: 'mute',
};

/** Hooks the listeners; `toView` maps a client pixel to playfield coordinates. */
export function attachInput(canvas, toView) {
  window.addEventListener('keydown', (event) => {
    const action = KEY_ALIASES[event.code];
    if (!action) return;
    event.preventDefault();
    if (!held.has(action)) pressed.add(action);
    held.add(action);
  });
  window.addEventListener('keyup', (event) => {
    const action = KEY_ALIASES[event.code];
    if (action) held.delete(action);
  });
  window.addEventListener('blur', () => held.clear());
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());
  canvas.addEventListener('pointermove', (event) => {
    const p = toView(event.clientX, event.clientY);
    mouse.x = p.x;
    mouse.y = p.y;
  });
  canvas.addEventListener('pointerdown', (event) => {
    const p = toView(event.clientX, event.clientY);
    mouse.x = p.x;
    mouse.y = p.y;
    if (event.button === 2) {
      mouse.right = true;
      pressed.add('burst');
    } else {
      mouse.down = true;
      mouse.active = true;
      pressed.add('start');
    }
  });
  window.addEventListener('pointerup', (event) => {
    if (event.button === 2) mouse.right = false;
    else mouse.down = false;
  });
}

export const isHeld = (action) => held.has(action);

/** True once per key press; clears it. */
export function consumePress(action) {
  if (!pressed.has(action)) return false;
  pressed.delete(action);
  return true;
}

export function clearPresses() {
  pressed.clear();
}

export function readMouse() {
  return mouse;
}

/** When any movement key is used, keyboard steering takes over from the mouse again. */
export function keyboardSteering() {
  const moving = held.has('left') || held.has('right') || held.has('up') || held.has('down');
  if (moving) mouse.active = false;
  return moving;
}
