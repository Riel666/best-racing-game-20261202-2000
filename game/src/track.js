// Ember Ridge GP — the track: a closed Catmull-Rom loop sampled into a polyline,
// with helpers to find a car's progress along it and the road direction there.
import { TRACK } from './config.js';

/** Catmull-Rom interpolation between p1 and p2, with p0/p3 as neighbours. */
function catmullRom(p0, p1, p2, p3, t) {
  const t2 = t * t;
  const t3 = t2 * t;
  return [
    0.5 * (2 * p1[0] + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
    0.5 * (2 * p1[1] + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3),
  ];
}

/** Sample the closed loop into evenly indexed points with cumulative lengths. */
function buildSamples() {
  const pts = TRACK.points;
  const n = pts.length;
  const raw = [];
  const per = Math.max(4, Math.floor(TRACK.samples / n));
  for (let i = 0; i < n; i += 1) {
    for (let j = 0; j < per; j += 1) {
      raw.push(catmullRom(pts[(i - 1 + n) % n], pts[i], pts[(i + 1) % n], pts[(i + 2) % n], j / per));
    }
  }
  const cum = [0];
  for (let i = 1; i <= raw.length; i += 1) {
    const a = raw[i - 1];
    const b = raw[i % raw.length];
    cum.push(cum[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1]));
  }
  return { points: raw, cum, length: cum[raw.length] };
}

export const SAMPLES = buildSamples();
export const TRACK_LENGTH = SAMPLES.length;

/** Distance from a point to the centre line, and the closest sample index. */
export function nearestSample(x, y, hint) {
  const pts = SAMPLES.points;
  const count = pts.length;
  let best = hint ?? 0;
  let bestD = Infinity;
  // Search a window around the hint: cars move a little per step, so the
  // closest sample is always near the last one. Fall back to a full scan
  // only if the hint is stale (a teleport, a reset).
  const window = 60;
  const scan = (from, to) => {
    for (let k = from; k < to; k += 1) {
      const i = ((k % count) + count) % count;
      const dx = pts[i][0] - x;
      const dy = pts[i][1] - y;
      const d = dx * dx + dy * dy;
      if (d < bestD) { bestD = d; best = i; }
    }
  };
  scan(best - window, best + window);
  if (bestD > TRACK.width * TRACK.width) {
    bestD = Infinity;
    scan(0, count);
  }
  return { index: best, dist: Math.sqrt(bestD) };
}

/** Road direction (radians) at a sample index. */
export function directionAt(index) {
  const pts = SAMPLES.points;
  const count = pts.length;
  const a = pts[((index - 2) % count + count) % count];
  const b = pts[(index + 2) % count];
  return Math.atan2(b[1] - a[1], b[0] - a[0]);
}

/** Curvature ahead: how sharply the road turns over the next `ahead` units. */
export function curvatureAhead(index, ahead) {
  const now = directionAt(index);
  const step = Math.max(1, Math.round((ahead / TRACK_LENGTH) * SAMPLES.points.length));
  const later = directionAt((index + step) % SAMPLES.points.length);
  let d = later - now;
  while (d > Math.PI) d -= 2 * Math.PI;
  while (d < -Math.PI) d += 2 * Math.PI;
  return d;
}

/** Point on the centre line `dist` units ahead of a sample index. */
export function pointAhead(index, dist) {
  const pts = SAMPLES.points;
  const count = pts.length;
  const step = Math.max(1, Math.round((dist / TRACK_LENGTH) * count));
  return pts[(index + step) % count];
}

/** Bounding box of the whole loop, for the minimap. */
export function trackBounds() {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const [x, y] of SAMPLES.points) {
    if (x < minX) minX = x;
    if (y < minY) minY = y;
    if (x > maxX) maxX = x;
    if (y > maxY) maxY = y;
  }
  return { minX, minY, maxX, maxY };
}
