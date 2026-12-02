// Ember Ridge GP — tiny WebAudio sound: an engine hum that follows speed,
// a beep for the countdown and a chime for a finished lap. No audio files.
let ctx = null;
let osc = null;
let gain = null;

function ensure() {
  if (ctx) return true;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.value = 60;
    gain = ctx.createGain();
    gain.gain.value = 0;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 900;
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    return true;
  } catch {
    return false;
  }
}

/** Call from the first key press: browsers need a gesture to start audio. */
export function unlockAudio() {
  if (ensure() && ctx.state === 'suspended') ctx.resume().catch(() => {});
}

/** Engine hum follows the player's speed; silent on the title screen. */
export function engineSound(speed, racing) {
  if (!ensure()) return;
  const target = racing ? 0.045 + Math.min(0.05, Math.abs(speed) / 12000) : 0;
  gain.gain.setTargetAtTime(target, ctx.currentTime, 0.08);
  osc.frequency.setTargetAtTime(55 + Math.abs(speed) * 0.16, ctx.currentTime, 0.08);
}

export function beep(freq, seconds) {
  if (!ensure()) return;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = 'sine';
  o.frequency.value = freq;
  g.gain.setValueAtTime(0.18, ctx.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + seconds);
  o.connect(g);
  g.connect(ctx.destination);
  o.start();
  o.stop(ctx.currentTime + seconds);
}
