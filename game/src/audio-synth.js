// EMBERLINE sound: WebAudio synthesis only, no assets, mutable with M.
'use strict';
const SoundKit = {
  ctx: null, muted: false,
  ensure() {
    if (!this.ctx && typeof AudioContext !== 'undefined') {
      try { this.ctx = new AudioContext(); } catch (e) { this.ctx = null; }
    }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
  },
  tone(freq, dur, type, gain, slideTo) {
    if (this.muted) return;
    this.ensure();
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(gain || 0.08, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g).connect(this.ctx.destination);
    osc.start(t); osc.stop(t + dur + 0.02);
  },
  select() { this.tone(660, 0.07, 'triangle', 0.05); },
  step() { this.tone(180, 0.05, 'square', 0.02); },
  swing() { this.tone(900, 0.14, 'sawtooth', 0.04, 240); },
  hit() { this.tone(140, 0.18, 'square', 0.09, 70); },
  miss() { this.tone(1200, 0.12, 'sine', 0.04, 500); },
  heal() { this.tone(520, 0.25, 'sine', 0.06, 880); },
  nova() { this.tone(90, 0.45, 'sawtooth', 0.12, 40); },
  turn() { this.tone(440, 0.09, 'triangle', 0.05); },
  victory() { [523, 659, 784, 1046].forEach((f, i) =>
    setTimeout(() => this.tone(f, 0.35, 'triangle', 0.08), i * 140)); },
  defeat() { [392, 330, 262].forEach((f, i) =>
    setTimeout(() => this.tone(f, 0.4, 'triangle', 0.08), i * 180)); },
};
