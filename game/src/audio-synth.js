// audio-synth.js — tiny WebAudio synth: no audio assets, every sound is an oscillator
// envelope. Move blips, bow twang, sword clang, ember nova boom, heal chime, victory
// arpeggio. Created lazily on first user gesture; M mutes.

let ctx = null;
let muted = false;

export function setMuted(value) { muted = value; }
export function isMuted() { return muted; }

function ensureCtx() {
  if (!ctx) {
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); }
    catch { ctx = null; }
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type = 'sine', gain = 0.12, slideTo = null, delay = 0) {
  if (muted || !ensureCtx()) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
  amp.gain.setValueAtTime(gain, t0);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(amp).connect(ctx.destination);
  osc.start(t0); osc.stop(t0 + dur + 0.02);
}

export const sfx = {
  select: () => tone(660, 0.07, 'triangle', 0.06),
  move:   () => tone(330, 0.12, 'triangle', 0.07, 440),
  shoot:  () => tone(900, 0.16, 'sawtooth', 0.05, 240),
  clang:  () => { tone(1560, 0.14, 'square', 0.05); tone(2100, 0.1, 'square', 0.035, null, 0.02); },
  boom:   () => tone(160, 0.45, 'sine', 0.22, 45),
  heal:   () => { tone(784, 0.16, 'sine', 0.09); tone(1175, 0.22, 'sine', 0.09, null, 0.1); },
  miss:   () => tone(500, 0.18, 'sine', 0.06, 220),
  death:  () => tone(220, 0.35, 'triangle', 0.12, 70),
  turn:   () => tone(523, 0.1, 'triangle', 0.07),
  victory:() => [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.28, 'triangle', 0.11, null, i * 0.14)),
  defeat: () => [392, 330, 262].forEach((f, i) => tone(f, 0.32, 'triangle', 0.11, null, i * 0.18)),
};
