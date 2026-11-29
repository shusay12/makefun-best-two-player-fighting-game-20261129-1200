// Keyboard and mouse input for both fighters on one keyboard, plus on-screen
// touch pads so the mouse can fight too. Held keys steer and block; attack
// keys are one-shot presses, queued as flags and taken once by the loop, so a
// press between two frames is never lost and never counted twice.
import { FIELD } from './config.js';

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;

const P1_KEYS = {
  left: new Set(['KeyA']),
  right: new Set(['KeyD']),
  jump: new Set(['KeyW']),
  block: new Set(['KeyS']),
  jab: new Set(['KeyF']),
  heavy: new Set(['KeyG']),
  special: new Set(['KeyH']),
};
const P2_KEYS = {
  left: new Set(['ArrowLeft']),
  right: new Set(['ArrowRight']),
  jump: new Set(['ArrowUp']),
  block: new Set(['ArrowDown']),
  jab: new Set(['Comma']),
  heavy: new Set(['Period']),
  special: new Set(['Slash']),
};
const CONFIRM = new Set(['Space', 'Enter']);
const PAUSE = new Set(['KeyP', 'Escape']);

/** A blank per-frame input: held directions plus one-shot presses. */
export function blankInput() {
  return { left: false, right: false, jump: false, block: false, jab: false, heavy: false, special: false };
}

/**
 * The on-screen pads, in logical 1280x720 coordinates: three round buttons
 * per fighter along the bottom edge (jab, heavy, special). The renderer draws
 * them; a pointer down inside one queues that move for its fighter.
 */
export function padButtons() {
  const buttons = [];
  const moves = ['jab', 'heavy', 'special'];
  for (let i = 0; i < 3; i += 1) {
    buttons.push({ player: 0, move: moves[i], x: 36 + i * 62, y: FIELD.height - 66, r: 26 });
    buttons.push({ player: 1, move: moves[i], x: FIELD.width - 36 - (2 - i) * 62, y: FIELD.height - 66, r: 26 });
  }
  return buttons;
}

export function createInput(canvas) {
  const held = [new Set(), new Set()];
  const pressed = [new Set(), new Set()];
  let actions = 0;
  let pointer = { x: -1, y: -1, down: false };

  function keyPlayer(code) {
    for (let p = 0; p < 2; p += 1) {
      const map = p === 0 ? P1_KEYS : P2_KEYS;
      for (const [name, set] of Object.entries(map)) {
        if (set.has(code)) return { player: p, name };
      }
    }
    return null;
  }

  window.addEventListener('keydown', (event) => {
    if (CONFIRM.has(event.code)) {
      if (!event.repeat) actions |= ACTION_CONFIRM;
      event.preventDefault();
      return;
    }
    if (PAUSE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_PAUSE;
      event.preventDefault();
      return;
    }
    const hit = keyPlayer(event.code);
    if (!hit) return;
    event.preventDefault();
    if (hit.name === 'jab' || hit.name === 'heavy' || hit.name === 'special' || hit.name === 'jump') {
      if (!event.repeat) pressed[hit.player].add(hit.name);
    } else {
      held[hit.player].add(hit.name);
    }
  });
  window.addEventListener('keyup', (event) => {
    const hit = keyPlayer(event.code);
    if (hit) held[hit.player].delete(hit.name);
  });
  window.addEventListener('blur', () => {
    held[0].clear();
    held[1].clear();
  });

  function canvasPoint(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * FIELD.width,
      y: ((event.clientY - rect.top) / rect.height) * FIELD.height,
    };
  }

  canvas.addEventListener('pointerdown', (event) => {
    const point = canvasPoint(event);
    pointer = { x: point.x, y: point.y, down: true };
    for (const button of padButtons()) {
      const dx = point.x - button.x;
      const dy = point.y - button.y;
      if (dx * dx + dy * dy <= button.r * button.r) {
        pressed[button.player].add(button.move);
        return;
      }
    }
    actions |= ACTION_CONFIRM;
  });
  canvas.addEventListener('pointerup', () => {
    pointer.down = false;
  });

  function read(player) {
    const input = blankInput();
    input.left = held[player].has('left');
    input.right = held[player].has('right');
    input.block = held[player].has('block');
    for (const name of pressed[player]) input[name] = true;
    pressed[player].clear();
    return input;
  }

  return {
    readPlayer(player) {
      return read(player);
    },
    pointer() {
      return pointer;
    },
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
  };
}
