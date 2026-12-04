// audio.js — synthesized WebAudio blips; no audio files are loaded.
export class SynthAudio {
  constructor() {
    this.ctx = null;
  }
  ensure() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) this.ctx = new AC();
    }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
  }
  tone(freq, seconds, type = 'sine', gain = 0.06) {
    this.ensure();
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const amp = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    amp.gain.setValueAtTime(gain, t);
    amp.gain.exponentialRampToValueAtTime(0.0001, t + seconds);
    osc.connect(amp).connect(this.ctx.destination);
    osc.start(t); osc.stop(t + seconds);
  }
  scan() { this.tone(880, 0.28, 'sine', 0.05); this.tone(1320, 0.2, 'sine', 0.03); }
  discovery() { this.tone(523, 0.16, 'triangle', 0.07); this.tone(784, 0.22, 'triangle', 0.07); }
  hit() { this.tone(110, 0.18, 'sawtooth', 0.08); }
  dock() { this.tone(392, 0.2, 'triangle', 0.06); }
}
