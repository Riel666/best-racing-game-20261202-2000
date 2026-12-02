// Ember Ridge GP — canvas rendering: the track, the cars, the HUD and the screens.
// The camera follows the player car; the world is drawn in world coordinates.
import { FIELD, PALETTE, RACE, TRACK } from './config.js';
import { SAMPLES, directionAt, trackBounds } from './track.js';
import { SCREEN_COUNTDOWN, SCREEN_DONE, SCREEN_PLAY, SCREEN_TITLE, positions, playerCar, playerPosition } from './world.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/** Draw the ribbon of asphalt with kerbs and a dashed centre line. */
function drawTrack(ctx, cam) {
  const pts = SAMPLES.points;
  const n = pts.length;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  // Kerb: a wider ribbon underneath, striped red/white along its length.
  ctx.strokeStyle = PALETTE.kerbRed;
  ctx.lineWidth = TRACK.width + TRACK.edgeWidth * 2;
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i <= n; i += 1) ctx.lineTo(pts[i % n][0], pts[i % n][1]);
  ctx.closePath();
  ctx.stroke();
  ctx.strokeStyle = PALETTE.kerbWhite;
  ctx.setLineDash([46, 46]);
  ctx.lineDashOffset = -cam.x * 0.01;
  ctx.stroke();
  ctx.setLineDash([]);
  // Asphalt.
  ctx.strokeStyle = PALETTE.asphalt;
  ctx.lineWidth = TRACK.width;
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i <= n; i += 1) ctx.lineTo(pts[i % n][0], pts[i % n][1]);
  ctx.closePath();
  ctx.stroke();
  // Centre dashes.
  ctx.strokeStyle = PALETTE.line;
  ctx.lineWidth = 4;
  ctx.setLineDash([26, 34]);
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i <= n; i += 1) ctx.lineTo(pts[i % n][0], pts[i % n][1]);
  ctx.closePath();
  ctx.stroke();
  ctx.setLineDash([]);
  drawStartLine(ctx);
}

/** Chequered start/finish line across the road at sample 0. */
function drawStartLine(ctx) {
  const p = SAMPLES.points[0];
  const dir = directionAt(0);
  const px = Math.cos(dir + Math.PI / 2);
  const py = Math.sin(dir + Math.PI / 2);
  const ax = Math.cos(dir);
  const ay = Math.sin(dir);
  const half = TRACK.width / 2;
  const cell = 9;
  for (let r = -2; r < 2; r += 1) {
    for (let c = 0; c < Math.floor((half * 2) / cell); c += 1) {
      const across = -half + c * cell;
      const along = r * cell;
      ctx.fillStyle = (r + c) % 2 === 0 ? '#f5f2e6' : '#14181d';
      ctx.fillRect(p[0] + px * across + ax * along, p[1] + py * across + ay * along, cell + 0.5, cell + 0.5);
    }
  }
}

/** One car: body, nose stripe, windshield, number and headlights. */
function drawCar(ctx, car) {
  ctx.save();
  ctx.translate(car.x, car.y);
  ctx.rotate(car.angle);
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  roundRect(ctx, -21, -10, 46, 24, 7);
  ctx.fill();
  ctx.fillStyle = car.color;
  roundRect(ctx, -23, -12, 46, 24, 7);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.fillRect(-2, -11, 5, 22);
  ctx.fillStyle = '#1b2530';
  roundRect(ctx, -4, -9, 12, 18, 4);
  ctx.fill();
  ctx.fillStyle = '#ffe9a8';
  ctx.fillRect(21, -9, 3, 5);
  ctx.fillRect(21, 4, 3, 5);
  ctx.fillStyle = '#101820';
  ctx.font = 'bold 11px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(car.isPlayer ? '1' : String(car.ai ? car.name[0] : '?'), -14, 0);
  ctx.restore();
}

/** Speed lines at the screen edges when the player is flat out. */
function drawSpeedLines(ctx, speed) {
  if (speed < 380) return;
  const alpha = Math.min(0.5, (speed - 380) / 500);
  ctx.strokeStyle = `rgba(255,255,255,${alpha.toFixed(2)})`;
  ctx.lineWidth = 2;
  for (let i = 0; i < 10; i += 1) {
    const y = ((i * 173 + Math.floor(speed)) % FIELD.height);
    const len = 30 + ((i * 53) % 60);
    ctx.beginPath();
    ctx.moveTo(8, y);
    ctx.lineTo(8 + len, y);
    ctx.moveTo(FIELD.width - 8, (y + 311) % FIELD.height);
    ctx.lineTo(FIELD.width - 8 - len, (y + 311) % FIELD.height);
    ctx.stroke();
  }
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = PALETTE.hudPanel;
  roundRect(ctx, x, y, w, h, 10);
  ctx.fill();
}

function fmtTime(t) {
  if (!t || !isFinite(t)) return '--:--.-';
  const m = Math.floor(t / 60);
  const s = t - m * 60;
  return `${m}:${s.toFixed(1).padStart(4, '0')}`;
}

/** The HUD: lap, speed, position, timer, best lap and the minimap. */
function drawHud(ctx, world) {
  const player = playerCar(world);
  const pos = playerPosition(world);
  const kmh = Math.round(Math.abs(player.speed) * 0.42);
  ctx.textBaseline = 'alphabetic';
  // Lap + position, top left.
  panel(ctx, 16, 16, 250, 86);
  ctx.fillStyle = PALETTE.text;
  ctx.textAlign = 'left';
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.fillText(`LAP ${Math.min(player.lap, RACE.laps)}/${RACE.laps}`, 32, 52);
  ctx.font = '20px system-ui, sans-serif';
  ctx.fillStyle = PALETTE.accent;
  ctx.fillText(`${pos}${pos === 1 ? 'ST' : pos === 2 ? 'ND' : pos === 3 ? 'RD' : 'TH'}  •  ${fmtTime(world.time)}`, 32, 84);
  // Speed, bottom right — big, so it reads at a glance.
  panel(ctx, FIELD.width - 216, FIELD.height - 104, 200, 88);
  ctx.textAlign = 'right';
  ctx.fillStyle = PALETTE.text;
  ctx.font = 'bold 52px system-ui, sans-serif';
  ctx.fillText(String(kmh), FIELD.width - 52, FIELD.height - 44);
  ctx.font = '16px system-ui, sans-serif';
  ctx.fillStyle = PALETTE.accent;
  ctx.fillText('km/h', FIELD.width - 52, FIELD.height - 24);
  ctx.textAlign = 'left';
  // Best lap + message, top centre.
  if (world.best > 0) {
    ctx.fillStyle = PALETTE.text;
    ctx.font = '18px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`BEST LAP ${fmtTime(world.best)}`, FIELD.width / 2, 40);
  }
  if (world.message && world.time < world.messageUntil) {
    ctx.fillStyle = PALETTE.accent;
    ctx.font = 'bold 26px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(world.message, FIELD.width / 2, 78);
  }
  ctx.textAlign = 'left';
  drawMinimap(ctx, world);
}

function drawMinimap(ctx, world) {
  const b = trackBounds();
  const w = 190;
  const h = 130;
  const x0 = FIELD.width - w - 16;
  const y0 = 16;
  panel(ctx, x0, y0, w, h);
  const sx = (w - 16) / (b.maxX - b.minX);
  const sy = (h - 16) / (b.maxY - b.minY);
  const s = Math.min(sx, sy);
  const ox = x0 + 8 + ((w - 16) - (b.maxX - b.minX) * s) / 2;
  const oy = y0 + 8 + ((h - 16) - (b.maxY - b.minY) * s) / 2;
  ctx.strokeStyle = '#d8d4c2';
  ctx.lineWidth = 3;
  ctx.beginPath();
  for (let i = 0; i <= SAMPLES.points.length; i += 1) {
    const p = SAMPLES.points[i % SAMPLES.points.length];
    const x = ox + (p[0] - b.minX) * s;
    const y = oy + (p[1] - b.minY) * s;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.stroke();
  for (const car of world.cars) {
    ctx.fillStyle = car.color;
    ctx.beginPath();
    ctx.arc(ox + (car.x - b.minX) * s, oy + (car.y - b.minY) * s, car.isPlayer ? 5 : 4, 0, Math.PI * 2);
    ctx.fill();
  }
}

function overlay(ctx, title, lines, accent) {
  ctx.fillStyle = 'rgba(8,14,26,0.55)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  panel(ctx, FIELD.width / 2 - 360, 130, 720, 380);
  ctx.textAlign = 'center';
  ctx.fillStyle = accent || PALETTE.text;
  ctx.font = 'bold 46px system-ui, sans-serif';
  ctx.fillText(title, FIELD.width / 2, 200);
  ctx.fillStyle = PALETTE.text;
  ctx.font = '21px system-ui, sans-serif';
  lines.forEach((line, i) => ctx.fillText(line, FIELD.width / 2, 250 + i * 34));
  ctx.textAlign = 'left';
}

function drawTitle(ctx, world) {
  overlay(ctx, 'EMBER RIDGE GP', [
    'A 3-lap sprint around the ridge circuit. Beat three rivals.',
    'Corners reward braking early — the hairpin and the chicane bite.',
    '',
    '↑ / W  accelerate      ↓ / S  brake & reverse',
    '← → / A D  steer          R  restart          Enter  race',
    '',
    'First across the line after 3 laps wins. Watch the minimap.',
  ], PALETTE.accent);
}

function drawCountdown(ctx, world) {
  const n = Math.ceil(world.countdown);
  overlay(ctx, n > 0 ? String(n) : 'GO!', [
    '3 laps — first to the line wins.',
    'Brake before the hairpin. The kerbs are not your friends.',
  ], PALETTE.accent);
}

function drawDone(ctx, world) {
  const rows = positions(world).map((car, i) => {
    const t = car.finished ? fmtTime(car.finishTime) : `LAP ${Math.min(car.lap, RACE.laps)}`;
    return `${i + 1}.  ${car.name.padEnd(7, ' ')}   ${t}`;
  });
  overlay(ctx, world.winner === world.cars[0] ? 'YOU WIN THE RIDGE!' : `${world.winner.name} WINS`, [
    'Final standings — 3 laps of Ember Ridge:',
    ...rows,
    '',
    `Best lap: ${fmtTime(world.best)}      Press R to race again.`,
  ], world.winner === world.cars[0] ? '#7ee081' : PALETTE.accent);
}

/** Draw one frame. `cam` is the camera centre in world coordinates. */
export function draw(ctx, world, cam) {
  // Grass.
  ctx.fillStyle = PALETTE.grassA;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.save();
  ctx.translate(-cam.x + FIELD.width / 2, -cam.y + FIELD.height / 2);
  // Grass speckle, deterministic by world position.
  ctx.fillStyle = PALETTE.grassB;
  const gx0 = Math.floor((cam.x - FIELD.width / 2) / 90) * 90;
  const gy0 = Math.floor((cam.y - FIELD.height / 2) / 90) * 90;
  for (let gx = gx0; gx < cam.x + FIELD.width / 2 + 90; gx += 90) {
    for (let gy = gy0; gy < cam.y + FIELD.height / 2 + 90; gy += 90) {
      const h = (Math.abs(Math.sin(gx * 12.9898 + gy * 78.233)) * 43758.5453) % 1;
      ctx.fillRect(gx + h * 60, gy + ((h * 7) % 1) * 60, 26, 18);
    }
  }
  drawTrack(ctx, cam);
  // Skid marks.
  ctx.strokeStyle = 'rgba(20,20,20,0.5)';
  ctx.lineWidth = 5;
  for (const s of world.skid) {
    ctx.globalAlpha = Math.max(0, s.life) * 0.8;
    ctx.beginPath();
    ctx.moveTo(s.x - Math.cos(s.a) * 12, s.y - Math.sin(s.a) * 12);
    ctx.lineTo(s.x + Math.cos(s.a) * 12, s.y + Math.sin(s.a) * 12);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  // Cars, back markers first so the leader draws on top.
  for (const car of positions(world).slice().reverse()) drawCar(ctx, car);
  ctx.restore();
  drawSpeedLines(ctx, Math.abs(playerCar(world).speed));
  if (world.screen === SCREEN_PLAY || world.screen === SCREEN_COUNTDOWN) drawHud(ctx, world);
  if (world.screen === SCREEN_TITLE) drawTitle(ctx, world);
  if (world.screen === SCREEN_COUNTDOWN) drawCountdown(ctx, world);
  if (world.screen === SCREEN_DONE) drawDone(ctx, world);
}
