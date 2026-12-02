// Ember Ridge GP — keyboard input: arrows and WASD, R to restart.
const KEYS = {
  ArrowUp: 'up', KeyW: 'up',
  ArrowDown: 'down', KeyS: 'down',
  ArrowLeft: 'left', KeyA: 'left',
  ArrowRight: 'right', KeyD: 'right',
};

export function createInput() {
  const state = { up: false, down: false, left: false, right: false, restart: false, start: false };
  const down = (e) => {
    const k = KEYS[e.code];
    if (k) { state[k] = true; e.preventDefault(); }
    if (e.code === 'KeyR') state.restart = true;
    if (e.code === 'Enter' || e.code === 'Space') state.start = true;
  };
  const up = (e) => {
    const k = KEYS[e.code];
    if (k) { state[k] = false; e.preventDefault(); }
  };
  window.addEventListener('keydown', down);
  window.addEventListener('keyup', up);
  return state;
}

/** Edge-triggered flags: read once per frame, then cleared by main.js. */
export function consumeEdges(state) {
  const edges = { restart: state.restart, start: state.start };
  state.restart = false;
  state.start = false;
  return edges;
}
