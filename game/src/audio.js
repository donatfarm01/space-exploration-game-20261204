// audio.js — one job: the game's sounds, synthesized with WebAudio.
// No audio files are shipped: every beep, chime and hum is an oscillator,
// so the game stays offline and the dossier stays small.

export function createSound() {
  const sound = {
    ctx: null,
    muted: false,
    thrustOsc: null,
    thrustGain: null,
  };
  return sound;
}

/** Build the AudioContext on the first user gesture; silent until then. */
function ensureContext(sound) {
  if (sound.ctx) return sound.ctx;
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return null;
    sound.ctx = new Ctx();
    return sound.ctx;
  } catch {
    return null;
  }
}

/** Unlock audio from a click or a key press (browsers require a gesture). */
export function unlockAudio(sound) {
  const ctx = ensureContext(sound);
  if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
}

/** One short tone: frequency, seconds, shape and volume. */
function tone(sound, freq, seconds, type, volume, when = 0) {
  const ctx = ensureContext(sound);
  if (!ctx || sound.muted) return;
  const t0 = ctx.currentTime + when;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  gain.gain.setValueAtTime(0, t0);
  gain.gain.linearRampToValueAtTime(volume, t0 + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + seconds);
  osc.connect(gain).connect(ctx.destination);
  osc.start(t0);
  osc.stop(t0 + seconds + 0.05);
}

/** The scan pulse's rising ping. */
export function playScan(sound) {
  tone(sound, 660, 0.35, 'sine', 0.12);
  tone(sound, 990, 0.4, 'sine', 0.08, 0.08);
}

/** A discovery lands: a warm two-note chime. */
export function playDiscovery(sound) {
  tone(sound, 523, 0.4, 'triangle', 0.14);
  tone(sound, 784, 0.55, 'triangle', 0.12, 0.1);
}

/** A rare find gets a third, higher note. */
export function playRareDiscovery(sound) {
  playDiscovery(sound);
  tone(sound, 1046, 0.7, 'triangle', 0.1, 0.2);
}

/** A hull hit: a dull thud. */
export function playHit(sound) {
  tone(sound, 110, 0.25, 'square', 0.12);
}

/** The empty-tank warning. */
export function playAlarm(sound) {
  tone(sound, 220, 0.18, 'sawtooth', 0.08);
  tone(sound, 220, 0.18, 'sawtooth', 0.08, 0.22);
}

/** The mission-complete fanfare. */
export function playComplete(sound) {
  [523, 659, 784, 1046].forEach((f, i) => tone(sound, f, 0.5, 'triangle', 0.12, i * 0.12));
}

/** A soft engine hum while thrusting; call every frame with true/false. */
export function setThrustHum(sound, on) {
  const ctx = ensureContext(sound);
  if (!ctx) return;
  if (on && !sound.thrustOsc) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(52, ctx.currentTime);
    gain.gain.setValueAtTime(0.035, ctx.currentTime);
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(220, ctx.currentTime);
    osc.connect(filter).connect(gain).connect(ctx.destination);
    osc.start();
    sound.thrustOsc = osc;
    sound.thrustGain = gain;
  } else if (!on && sound.thrustOsc) {
    try { sound.thrustOsc.stop(); } catch { /* already stopped */ }
    sound.thrustOsc = null;
    sound.thrustGain = null;
  }
}
