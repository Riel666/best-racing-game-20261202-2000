// Ember Ridge GP — staged screenshot scenes behind ?shot=start|play|end.
// Each scene plays the real rules forward from a fresh grid for a fixed
// number of steps, steered by an autopilot that chases the racing line, so
// every frame is what a short race really looks like. The same seed always
// gives the same frame.
import { STEP, SCREEN_DONE, SCREEN_PLAY, SCREEN_TITLE, resetGrid, stepWorld } from './world.js';
import { curvatureAhead, pointAhead } from './track.js';

const START_SECONDS = 2;
const PLAY_SECONDS = 8;
const END_LIMIT_SECONDS = 420;

function normAngle(a) {
  while (a > Math.PI) a -= 2 * Math.PI;
  while (a < -Math.PI) a += 2 * Math.PI;
  return a;
}

/** Steer toward a point on the centre line ahead; brake for sharp corners. */
function autopilot(car) {
  const curve = curvatureAhead(car.sample, 240);
  const target = 540 * (1 - 0.5 * Math.min(1, Math.abs(curve) * 2.2));
  const aim = pointAhead(car.sample, 150);
  const dx = aim[0] - car.x;
  const dy = aim[1] - car.y;
  const want = Math.atan2(dy, dx);
  const diff = normAngle(want - car.angle);
  return {
    up: car.speed < target && Math.abs(diff) < 1.1,
    down: car.speed > target + 60,
    left: diff < -0.05,
    right: diff > 0.05,
  };
}

/**
 * Set `world` to the named scene and return the screen to draw over it.
 * start: the title screen over the grid. play: mid-race, lap 1, chasing the
 * pack. end: the results screen after the player finishes all 3 laps.
 */
export function stageShot(name, world) {
  resetGrid(world);
  if (name !== 'play' && name !== 'end') {
    for (let i = 0; i < START_SECONDS / STEP; i += 1) stepWorld(world, { up: false, down: false, left: false, right: false }, STEP);
    world.screen = SCREEN_TITLE;
    return { screen: SCREEN_TITLE };
  }
  const limit = name === 'end' ? END_LIMIT_SECONDS : PLAY_SECONDS;
  world.screen = SCREEN_PLAY;
  for (let i = 0; i < limit / STEP; i += 1) {
    const input = autopilot(world.cars[0]);
    stepWorld(world, input, STEP);
    if (world.screen === SCREEN_DONE) break;
  }
  return { screen: world.screen === SCREEN_DONE ? SCREEN_DONE : SCREEN_PLAY };
}
