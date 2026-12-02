// Ember Ridge GP — entry point: the loop, the screens, the screenshot hook.
// A ?shot=start|play|end URL stages one honest scene and paints it once,
// then sets window.__shotReady so a headless browser can screenshot it.
import { FIELD } from './config.js';
import { createInput, consumeEdges } from './input.js';
import { beep, engineSound, unlockAudio } from './audio.js';
import { draw } from './render.js';
import { stageShot } from './shots.js';
import { SCREEN_COUNTDOWN, SCREEN_DONE, SCREEN_PLAY, SCREEN_TITLE, createWorld, playerCar, resetGrid, stepWorld } from './world.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = FIELD.width;
canvas.height = FIELD.height;

const world = createWorld();
const input = createInput();

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
if (shot) {
  const staged = stageShot(shot, world);
  world.screen = staged.screen;
  const player = playerCar(world);
  draw(ctx, world, { x: player.x, y: player.y });
  window.__shotReady = true;
} else {
  let last = performance.now();
  let acc = 0;
  let lastCount = Math.ceil(world.countdown);
  let goBeeped = false;
  const STEP = 1 / 60;
  function frame(now) {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    acc += dt;
    const edges = consumeEdges(input);
    if (edges.start) unlockAudio();
    if (edges.restart || (world.screen === SCREEN_DONE && edges.start)) {
      resetGrid(world);
      world.screen = SCREEN_TITLE;
    }
    if (world.screen === SCREEN_TITLE && edges.start) {
      world.screen = SCREEN_COUNTDOWN;
      lastCount = Math.ceil(world.countdown);
      beep(440, 0.15);
    }
    while (acc >= STEP) {
      stepWorld(world, input, STEP);
      acc -= STEP;
    }
    const count = Math.ceil(world.countdown);
    if (world.screen === SCREEN_COUNTDOWN && count !== lastCount && count > 0) beep(440, 0.15);
    if (world.screen === SCREEN_PLAY && !goBeeped) { beep(880, 0.3); goBeeped = true; }
    if (world.screen === SCREEN_TITLE) goBeeped = false;
    lastCount = count;
    engineSound(playerCar(world).speed, world.screen === SCREEN_PLAY);
    const player = playerCar(world);
    draw(ctx, world, { x: player.x, y: player.y });
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
