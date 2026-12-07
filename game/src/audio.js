// Starward Survey — a tiny synthesized soundscape.
// No audio files: three small WebAudio voices (blip, chime, thud) built from
// oscillators, started lazily on the first user gesture.

export class SoundBox {
  constructor() {
    this.ctx = null;
    this.master = null;
  }

  unlock() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return;
    this.ctx = new AudioCtor();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.16;
    this.master.connect(this.ctx.destination);
  }

  tone(freq, seconds, type = 'sine', when = 0, slideTo = null) {
    if (!this.ctx) return;
    const t0 = this.ctx.currentTime + when;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + seconds);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(0.9, t0 + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + seconds);
    osc.connect(gain).connect(this.master);
    osc.start(t0);
    osc.stop(t0 + seconds + 0.05);
  }

  /** Short UI blip when a scan channel opens. */
  blip() {
    this.tone(660, 0.09, 'triangle', 0, 880);
  }

  /** Two-note chime when a discovery lands. */
  chime() {
    this.tone(523.25, 0.22, 'sine');
    this.tone(783.99, 0.34, 'sine', 0.09);
    this.tone(1046.5, 0.4, 'triangle', 0.18);
  }

  /** Low thud for hull scrapes and warnings. */
  thud() {
    this.tone(120, 0.18, 'square', 0, 60);
  }

  /** Rising sweep for the charter completed fanfare. */
  fanfare() {
    [392, 523.25, 659.25, 783.99].forEach((f, i) => this.tone(f, 0.3, 'triangle', i * 0.11));
  }
}
