/**
 * Procedural Web Audio API sound & ambient BGM engine for magicyan418.
 * Zero external audio assets — warm celesta chimes, shimmer reverb & generative music-box pad.
 */

const BGM_CHORDS: number[][] = [
  [174.61, 220.00, 261.63, 329.63, 392.00], // Fmaj9
  [164.81, 196.00, 246.94, 293.66, 392.00], // Em7
  [146.83, 174.61, 220.00, 261.63, 329.63], // Dm9
  [130.81, 164.81, 196.00, 246.94, 293.66], // Cmaj9
];

const BGM_SPARKLE_NOTES = [523.25, 587.33, 659.25, 783.99, 880.0, 987.77, 1046.5, 1174.66];

class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private bgmGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private reverb: ConvolverNode | null = null;
  private bgmTimer: number | null = null;
  private sparkleTimer: number | null = null;
  private chordIndex = 0;
  private enabled = true;
  private bgmWanted = false;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      try {
        this.ctx = new AudioCtx();
      } catch {
        return null;
      }

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.enabled ? 0.9 : 0.0;
      this.masterGain.connect(this.ctx.destination);

      this.bgmGain = this.ctx.createGain();
      this.bgmGain.gain.value = 0.0;
      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = 0.55;

      // Build soft algorithmic shimmer reverb impulse (~2.2s tail)
      this.reverb = this.ctx.createConvolver();
      this.reverb.buffer = this.buildImpulse(this.ctx, 2.2, 2.8);

      const reverbWet = this.ctx.createGain();
      reverbWet.gain.value = 0.36;

      this.bgmGain.connect(this.masterGain);
      this.bgmGain.connect(this.reverb);
      this.sfxGain.connect(this.masterGain);
      this.sfxGain.connect(this.reverb);
      this.reverb.connect(reverbWet);
      reverbWet.connect(this.masterGain);
    }

    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private buildImpulse(ctx: AudioContext, duration: number, decay: number): AudioBuffer {
    const rate = ctx.sampleRate;
    const length = Math.floor(rate * duration);
    const buffer = ctx.createBuffer(2, length, rate);
    for (let ch = 0; ch < 2; ch++) {
      const data = buffer.getChannelData(ch);
      for (let i = 0; i < length; i++) {
        const env = Math.pow(1 - i / length, decay);
        data[i] = (Math.random() * 2 - 1) * env * 0.45;
      }
    }
    return buffer;
  }

  unlock() {
    const ctx = this.ensureContext();
    if (ctx && this.enabled && this.bgmWanted && this.bgmTimer === null) {
      this.startBgmLoop();
    }
  }

  setEnabled(on: boolean) {
    this.enabled = on;
    if (!this.ctx || !this.masterGain) {
      if (on && this.bgmWanted) this.unlock();
      return;
    }
    const now = this.ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setTargetAtTime(on ? 0.9 : 0.0, now, 0.14);
    if (on && this.bgmWanted) {
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
      this.startBgmLoop();
    } else if (!on) {
      this.stopBgmLoop();
    }
  }

  setBgmWanted(wanted: boolean) {
    this.bgmWanted = wanted;
    if (wanted && this.enabled) {
      this.startBgmLoop();
    } else {
      this.stopBgmLoop();
    }
  }

  private startBgmLoop() {
    if (!this.ctx || !this.bgmGain || this.bgmTimer !== null) return;
    if (this.ctx.state === 'suspended') return;

    const now = this.ctx.currentTime;
    this.bgmGain.gain.cancelScheduledValues(now);
    this.bgmGain.gain.setTargetAtTime(0.28, now, 0.9);

    const playPadChord = () => {
      if (!this.ctx || !this.bgmGain || !this.enabled || !this.bgmWanted) return;
      const t = this.ctx.currentTime;
      const notes = BGM_CHORDS[this.chordIndex % BGM_CHORDS.length];
      this.chordIndex += 1;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 640;
      filter.connect(this.bgmGain);

      notes.forEach((freq, idx) => {
        if (!this.ctx) return;
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = idx === 0 ? 'sine' : 'triangle';
        osc.frequency.value = freq;
        osc.detune.value = (idx % 2 === 0 ? -4 : 4);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(idx === 0 ? 0.14 : 0.065, t + 1.2);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 5.6);
        osc.connect(g);
        g.connect(filter);
        osc.start(t);
        osc.stop(t + 5.8);
      });
    };

    const playDroplet = () => {
      if (!this.ctx || !this.bgmGain || !this.enabled || !this.bgmWanted) return;
      const t = this.ctx.currentTime;
      const freq = BGM_SPARKLE_NOTES[Math.floor(Math.random() * BGM_SPARKLE_NOTES.length)];
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.06, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 2.2);
      osc.connect(g);
      g.connect(this.bgmGain);
      osc.start(t);
      osc.stop(t + 2.3);
      const nextMs = 1350 + Math.random() * 1450;
      this.sparkleTimer = window.setTimeout(playDroplet, nextMs);
    };

    playPadChord();
    this.bgmTimer = window.setInterval(playPadChord, 4800);
    this.sparkleTimer = window.setTimeout(playDroplet, 900);
  }

  private stopBgmLoop() {
    if (this.bgmTimer !== null) {
      window.clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
    if (this.sparkleTimer !== null) {
      window.clearTimeout(this.sparkleTimer);
      this.sparkleTimer = null;
    }
    if (this.ctx && this.bgmGain) {
      const now = this.ctx.currentTime;
      this.bgmGain.gain.cancelScheduledValues(now);
      this.bgmGain.gain.setTargetAtTime(0.0, now, 0.35);
    }
  }

  private chime(freq: number, volume = 0.22, duration = 0.85, type: OscillatorType = 'sine', delay = 0) {
    if (!this.enabled) return;
    const ctx = this.ctx;
    if (!ctx || !this.sfxGain || ctx.state !== 'running') return;
    const t = ctx.currentTime + delay;

    const osc = ctx.createOscillator();
    const over = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    over.type = 'sine';
    over.frequency.setValueAtTime(freq * 2, t);

    const overG = ctx.createGain();
    overG.gain.value = 0.22;

    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(volume, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + duration);

    osc.connect(g);
    over.connect(overG);
    overG.connect(g);
    g.connect(this.sfxGain);

    osc.start(t);
    over.start(t);
    osc.stop(t + duration + 0.05);
    over.stop(t + duration + 0.05);
  }

  playLetterSnap(index: number) {
    // Tactile magnetic metallic clack: tight low-mid thud + crisp brushed-steel transient!
    if (!this.enabled) return;
    const ctx = this.ctx;
    if (!ctx || !this.sfxGain || ctx.state !== 'running') return;
    const t = ctx.currentTime;

    // 1. Tight magnetic body thud
    const body = ctx.createOscillator();
    const bg = ctx.createGain();
    const baseFreq = 128 + index * 9;
    body.type = 'triangle';
    body.frequency.setValueAtTime(baseFreq * 1.9, t);
    body.frequency.exponentialRampToValueAtTime(baseFreq * 0.62, t + 0.065);
    bg.gain.setValueAtTime(0.0001, t);
    bg.gain.linearRampToValueAtTime(0.24, t + 0.003);
    bg.gain.exponentialRampToValueAtTime(0.0001, t + 0.09);
    body.connect(bg);
    bg.connect(this.sfxGain);
    body.start(t);
    body.stop(t + 0.11);

    // 2. Crisp short filtered metallic click burst
    const len = Math.floor(ctx.sampleRate * 0.022);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.2);
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buf;
    const hp = ctx.createBiquadFilter();
    hp.type = 'bandpass';
    hp.frequency.value = 1800 + index * 110;
    hp.Q.value = 2.6;
    const ng = ctx.createGain();
    ng.gain.value = 0.22;
    noise.connect(hp);
    hp.connect(ng);
    ng.connect(this.sfxGain);
    noise.start(t);
  }

  playWordmarkLock() {
    // Deep weighty magnetic lock + warm metallic shimmer resonance
    if (!this.enabled) return;
    const ctx = this.ctx;
    if (!ctx || !this.sfxGain || ctx.state !== 'running') return;
    const t = ctx.currentTime;

    const sub = ctx.createOscillator();
    const sg = ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(118, t);
    sub.frequency.exponentialRampToValueAtTime(46, t + 0.28);
    sg.gain.setValueAtTime(0.0001, t);
    sg.gain.linearRampToValueAtTime(0.32, t + 0.008);
    sg.gain.exponentialRampToValueAtTime(0.0001, t + 0.55);
    sub.connect(sg);
    sg.connect(this.sfxGain);
    sub.start(t);
    sub.stop(t + 0.6);

    [261.63, 392.0, 523.25, 659.25].forEach((f, i) => {
      this.chime(f, 0.095, 1.5, 'triangle', i * 0.03);
    });
  }

  playGrimoireBloom() {
    // Airy ascending sweep as boot opens seamlessly into the 3D Floating Grimoire
    [349.23, 440.0, 523.25, 659.25, 783.99].forEach((f, i) => {
      this.chime(f, 0.085, 1.35, 'sine', i * 0.07);
    });
  }

  playHoverTick() {
    this.chime(880, 0.055, 0.18, 'sine');
  }

  playStarSparkle() {
    [659.25, 783.99, 987.77, 1174.66, 1567.98].forEach((f, i) => {
      this.chime(f, 0.13, 1.15, 'sine', i * 0.065);
    });
  }

  playModeToggle(toCandlelight: boolean) {
    if (toCandlelight) {
      this.chime(659.25, 0.14, 0.7, 'sine', 0);
      this.chime(493.88, 0.14, 0.9, 'sine', 0.08);
    } else {
      this.chime(523.25, 0.14, 0.7, 'sine', 0);
      this.chime(783.99, 0.14, 0.9, 'sine', 0.08);
    }
  }

  playNavigate() {
    this.chime(587.33, 0.08, 0.32, 'triangle');
  }
}

export const soundEngine = new SoundEngine();
