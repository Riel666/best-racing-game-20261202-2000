// Ember Ridge GP — race state: car physics, AI drivers, laps and positions.
// One fixed step (STEP) advances the world; rendering only reads it.
import { AI, CAR, PLAYER, RACE, TRACK } from './config.js';
import { SAMPLES, TRACK_LENGTH, curvatureAhead, directionAt, nearestSample, pointAhead } from './track.js';

export const STEP = 1 / 60;
export const SCREEN_TITLE = 'title';
export const SCREEN_COUNTDOWN = 'countdown';
export const SCREEN_PLAY = 'play';
export const SCREEN_DONE = 'done';

function normAngle(a) {
  while (a > Math.PI) a -= 2 * Math.PI;
  while (a < -Math.PI) a += 2 * Math.PI;
  return a;
}

function makeCar(name, color, isPlayer, ai) {
  return {
    name, color, isPlayer, ai: ai || null,
    x: 0, y: 0, angle: 0, speed: 0,
    vx: 0, vy: 0,
    sample: 0, offTrack: false,
    lap: 1, progress: 0, totalProgress: 0,
    finished: false, finishTime: 0,
    lapTimes: [], lapStart: 0,
    passedHalf: false,
    steer: 0, throttle: 0, brake: false,
  };
}

export function createWorld() {
  const world = {
    time: 0,
    screen: SCREEN_TITLE,
    countdown: RACE.countdownSeconds,
    cars: [],
    best: 0,
    raceOver: false,
    winner: null,
    skid: [],
    message: '',
    messageUntil: 0,
  };
  world.cars.push(makeCar(PLAYER.name, PLAYER.color, true, null));
  for (const a of AI.cars) world.cars.push(makeCar(a.name, a.color, false, a));
  resetGrid(world);
  return world;
}

/** Line the cars up behind the start line, player at the back. */
export function resetGrid(world) {
  const start = SAMPLES.points[0];
  const dir = directionAt(0);
  const px = Math.cos(dir + Math.PI / 2);
  const py = Math.sin(dir + Math.PI / 2);
  world.cars.forEach((car, i) => {
    const row = Math.floor(i / 2);
    const side = i % 2 === 0 ? -1 : 1;
    const back = (row + 1) * (CAR.length + 26) + (car.isPlayer ? 10 : 0);
    car.x = start[0] - Math.cos(dir) * back + px * side * 30;
    car.y = start[1] - Math.sin(dir) * back + py * side * 30;
    car.angle = dir;
    car.speed = 0;
    car.vx = 0;
    car.vy = 0;
    car.sample = 0;
    car.lap = 1;
    car.progress = 0;
    car.totalProgress = -back;
    car.finished = false;
    car.finishTime = 0;
    car.lapTimes = [];
    car.lapStart = 0;
    car.passedHalf = false;
  });
  world.time = 0;
  world.countdown = RACE.countdownSeconds;
  world.raceOver = false;
  world.winner = null;
  world.skid = [];
}

/** One AI steering decision: chase a point ahead on the racing line. */
function aiDrive(car, dt) {
  const ai = car.ai;
  const curve = curvatureAhead(car.sample, 260);
  // Brake early for corners: the sharper the turn ahead, the lower the target.
  const cornerSlow = Math.min(1, Math.abs(curve) * 2.2);
  let target = ai.speed * (1 - 0.55 * cornerSlow);
  const aim = pointAhead(car.sample, 130);
  const dx = aim[0] - car.x;
  const dy = aim[1] - car.y;
  const want = Math.atan2(dy, dx);
  const diff = normAngle(want - car.angle);
  car.steer = Math.max(-1, Math.min(1, diff * 2.4));
  const dist = Math.hypot(dx, dy);
  car.throttle = car.speed < target && Math.abs(diff) < 1.1 ? 1 : 0;
  car.brake = car.speed > target + 40 || (Math.abs(diff) > 1.2 && car.speed > 200);
  // A little wobble so the three AI cars do not drive in perfect formation.
  car._wob = (car._wob || 0) + dt;
  car.steer += Math.sin(car._wob * 1.7 + car.name.length) * 0.03 * (1 - cornerSlow);
  void dist;
}

/** Advance one car one step. Returns true when it crosses the finish line. */
function stepCar(world, car, dt) {
  const onGrass = car.offTrack;
  const maxSpeed = onGrass ? CAR.offTrackMax : CAR.maxSpeed;
  if (car.throttle > 0) car.speed += CAR.accel * car.throttle * dt * (onGrass ? 0.55 : 1);
  if (car.brake) car.speed -= CAR.brake * dt;
  if (car.throttle <= 0 && !car.brake) car.speed -= 60 * dt;
  if (car.throttle < 0) car.speed += CAR.reverseAccel * car.throttle * dt;
  if (car.speed > maxSpeed) car.speed = Math.max(maxSpeed, car.speed - 500 * dt);
  if (car.speed < -CAR.maxReverse) car.speed = -CAR.maxReverse;
  if (Math.abs(car.speed) < 4 && car.throttle === 0) car.speed = 0;

  const speedFactor = Math.min(1, Math.abs(car.speed) / 220);
  car.angle += car.steer * CAR.steerRate * speedFactor * dt * (car.speed < 0 ? -1 : 1);

  // Velocity blends toward the heading: grip 1 is glued to the road, lower
  // grip slides — that slide is the drift, and it leaves skid marks.
  const hx = Math.cos(car.angle);
  const hy = Math.sin(car.angle);
  const grip = onGrass ? CAR.offTrackGrip : CAR.grip;
  const nx = hx * car.speed;
  const ny = hy * car.speed;
  car.vx = car.vx + (nx - car.vx) * grip;
  car.vy = car.vy + (ny - car.vy) * grip;
  const sliding = Math.hypot(car.vx - nx, car.vy - ny);
  if (sliding > 90 && Math.abs(car.speed) > 200) {
    world.skid.push({ x: car.x, y: car.y, a: car.angle, life: 1 });
    if (world.skid.length > 220) world.skid.shift();
  }
  car.x += car.vx * dt;
  car.y += car.vy * dt;

  const near = nearestSample(car.x, car.y, car.sample);
  car.sample = near.index;
  car.offTrack = near.dist > TRACK.width / 2 + 4;

  // Progress along the loop, in units, relative to the start line.
  const raw = SAMPLES.cum[near.index];
  const prev = car.progress;
  car.progress = raw;
  let delta = raw - prev;
  if (delta < -TRACK_LENGTH / 2) delta += TRACK_LENGTH;
  if (delta > TRACK_LENGTH / 2) delta -= TRACK_LENGTH;
  car.totalProgress += delta;
  if (!car.passedHalf && car.totalProgress > TRACK_LENGTH / 2) car.passedHalf = true;

  // Lap: crossing the start line after the halfway checkpoint.
  if (car.passedHalf && prev > TRACK_LENGTH * 0.75 && raw < TRACK_LENGTH * 0.25) {
    car.passedHalf = false;
    const lapTime = world.time - car.lapStart;
    car.lapTimes.push(lapTime);
    car.lapStart = world.time;
    car.lap += 1;
    if (car.isPlayer) {
      world.message = `LAP ${Math.min(car.lap, RACE.laps)} — ${lapTime.toFixed(1)}s`;
      world.messageUntil = world.time + 2.2;
    }
    if (car.lap > RACE.laps) {
      car.finished = true;
      car.finishTime = world.time;
      return true;
    }
  }
  return false;
}

/** Race positions, best first, by total progress (finished cars first). */
export function positions(world) {
  return [...world.cars].sort((a, b) => {
    if (a.finished !== b.finished) return a.finished ? -1 : 1;
    if (a.finished && b.finished) return a.finishTime - b.finishTime;
    return b.totalProgress - a.totalProgress;
  });
}

export function playerCar(world) {
  return world.cars[0];
}

export function playerPosition(world) {
  return positions(world).indexOf(world.cars[0]) + 1;
}

/** Advance the world one fixed step. `input` is {up, down, left, right}. */
export function stepWorld(world, input, dt) {
  world.time += dt;
  for (const s of world.skid) s.life -= dt * 0.25;
  world.skid = world.skid.filter((s) => s.life > 0);

  if (world.screen === SCREEN_COUNTDOWN) {
    world.countdown -= dt;
    if (world.countdown <= 0) {
      world.screen = SCREEN_PLAY;
      for (const car of world.cars) car.lapStart = world.time;
    }
    return;
  }
  if (world.screen !== SCREEN_PLAY) return;

  const player = world.cars[0];
  player.steer = (input.left ? -1 : 0) + (input.right ? 1 : 0);
  player.throttle = input.up ? 1 : input.down ? -1 : 0;
  player.brake = input.down && player.speed > 20;

  for (const car of world.cars) {
    if (car.finished) continue;
    if (!car.isPlayer) aiDrive(car, dt);
    stepCar(world, car, dt);
  }
  // The race ends when every car has finished; the results screen then
  // shows final times for the whole field, not just the winner.
  if (!world.raceOver && world.cars.every((c) => c.finished)) {
    world.raceOver = true;
    world.winner = positions(world)[0];
    world.screen = SCREEN_DONE;
  }
  const best = player.lapTimes.length ? Math.min(...player.lapTimes) : 0;
  if (best > 0) world.best = best;
}
