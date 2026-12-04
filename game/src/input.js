// input.js — one job: read the keyboard and the mouse.
// Holds key state, mouse position in canvas pixels, click edges and the
// just-pressed keys the game loop consumes once per frame.

const THRUST_KEYS = {
  KeyW: [0, -1], ArrowUp: [0, -1],
  KeyS: [0, 1], ArrowDown: [0, 1],
  KeyA: [-1, 0], ArrowLeft: [-1, 0],
  KeyD: [1, 0], ArrowRight: [1, 0],
};

export function createInput(canvas) {
  const input = {
    keys: new Set(),
    pressed: new Set(), // keys pressed since the last consume
    mouseX: 0,
    mouseY: 0,
    mouseDown: false,
    clicked: null, // {x, y} of the last click, consumed by the game
    canvas,
  };

  window.addEventListener('keydown', (event) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) {
      event.preventDefault();
    }
    if (!event.repeat) input.pressed.add(event.code);
    input.keys.add(event.code);
  });
  window.addEventListener('keyup', (event) => input.keys.delete(event.code));
  window.addEventListener('blur', () => {
    input.keys.clear();
    input.mouseDown = false;
  });

  canvas.addEventListener('mousemove', (event) => {
    const rect = canvas.getBoundingClientRect();
    input.mouseX = ((event.clientX - rect.left) / rect.width) * canvas.width;
    input.mouseY = ((event.clientY - rect.top) / rect.height) * canvas.height;
  });
  canvas.addEventListener('mousedown', (event) => {
    input.mouseDown = true;
    const rect = canvas.getBoundingClientRect();
    input.clicked = {
      x: ((event.clientX - rect.left) / rect.width) * canvas.width,
      y: ((event.clientY - rect.top) / rect.height) * canvas.height,
    };
  });
  window.addEventListener('mouseup', () => { input.mouseDown = false; });

  return input;
}

/** Thrust vector from the held keys, each component in [-1, 1]. */
export function thrustVector(input) {
  let x = 0;
  let y = 0;
  for (const code of input.keys) {
    const v = THRUST_KEYS[code];
    if (v) {
      x += v[0];
      y += v[1];
    }
  }
  return { x, y };
}

/** True once for a key pressed since the last frame; consumes it. */
export function consumeKey(input, code) {
  if (input.pressed.has(code)) {
    input.pressed.delete(code);
    return true;
  }
  return false;
}

/** The last click position, or null; consumes it. */
export function consumeClick(input) {
  const click = input.clicked;
  input.clicked = null;
  return click;
}

/** Clear the per-frame edges at the end of a frame. */
export function endFrame(input) {
  input.pressed.clear();
}
