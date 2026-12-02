// Ember Ridge GP — track and race constants.
// A top-down arcade racer: one closed loop, 3 laps, 4 cars, keyboard driving.
// All distances are world units (1 unit ~ 1 pixel at zoom 1); speeds are units/second.
export const FIELD = { width: 1280, height: 800 };

export const RACE = {
  laps: 3,
  cars: 4,
  countdownSeconds: 3,
  playerStartOffset: -40,
};

export const CAR = {
  length: 46,
  width: 24,
  accel: 430,
  brake: 700,
  reverseAccel: 260,
  maxSpeed: 530,
  maxReverse: 140,
  steerRate: 2.9,
  grip: 0.94,
  offTrackGrip: 0.86,
  offTrackMax: 250,
};

export const TRACK = {
  width: 118,
  edgeWidth: 6,
  // Control points of the closed loop (Catmull-Rom). The shape is an original
  // ridge circuit: a long start straight, a hairpin, S-curves, a sweeping
  // downhill right-hander and a tight final chicane back onto the straight.
  points: [
    [640, 150], [980, 150], [1240, 210], [1390, 360], [1360, 560],
    [1180, 700], [960, 660], [860, 520], [700, 470], [560, 560],
    [420, 700], [220, 690], [120, 540], [150, 360], [300, 250], [450, 180],
  ],
  samples: 720,
};

export const AI = {
  // Per-car target speed (units/s) and lateral offset from the centre line.
  cars: [
    { name: 'VESPER', color: '#e8b13c', speed: 522, offset: -18, skill: 0.97 },
    { name: 'JUNO', color: '#3fa7e8', speed: 510, offset: 20, skill: 0.94 },
    { name: 'ORIN', color: '#c95bd6', speed: 498, offset: 0, skill: 0.91 },
  ],
};

export const PLAYER = { name: 'YOU', color: '#e8452c' };

export const PALETTE = {
  grassA: '#4d8a3f',
  grassB: '#457e39',
  dirt: '#8a6b45',
  asphalt: '#3a3d44',
  asphaltEdge: '#f2f2e8',
  kerbRed: '#d8402f',
  kerbWhite: '#f5f2e6',
  line: '#e8e4d2',
  hud: '#101820',
  hudPanel: 'rgba(10, 18, 28, 0.78)',
  text: '#f5f2e6',
  accent: '#ffb02e',
};
