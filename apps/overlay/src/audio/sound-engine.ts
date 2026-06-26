/**
 * Procedural WebAudio sound engine — no external/copyrighted assets.
 *
 * Card sounds (deal/flip) are synthesized from short filtered noise bursts so
 * they feel like real cardstock — soft taps and riffles rather than beeps.
 * Outcome cues use gentle sine tones. Everything is intentionally soft and
 * unobtrusive for a small OBS overlay.
 */

export type SoundName =
  | 'deal'
  | 'flip'
  | 'voteResolve'
  | 'win'
  | 'lose'
  | 'draw'
  | 'bust'
  | 'blackjack'
  | 'click';

interface ToneOptions {
  freq: number;
  start: number;
  duration: number;
  type?: OscillatorType;
  peak?: number;
  endFreq?: number;
}

interface NoiseOptions {
  start: number;
  duration: number;
  filter?: BiquadFilterType;
  freq: number;
  endFreq?: number;
  q?: number;
  peak?: number;
}

class SoundEngine {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private muted = false;

  /** Lazily create the AudioContext; resume if the browser suspended it. */
  private ensure(): AudioContext | null {
    if (typeof window === 'undefined') return null;

    if (!this.ctx) {
      const Ctor =
        window.AudioContext ??
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctor) return null;
      this.ctx = new Ctor();
      this.master = this.ctx.createGain();
      // Soft overall level — these are background accents, not alerts.
      this.master.gain.value = 0.16;
      this.master.connect(this.ctx.destination);
    }

    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
  }

  isMuted(): boolean {
    return this.muted;
  }

  /** Allow a user gesture to unlock audio in strict autoplay browsers. */
  unlock(): void {
    this.ensure();
  }

  private getNoise(ctx: AudioContext): AudioBuffer {
    if (!this.noiseBuffer) {
      const length = Math.floor(ctx.sampleRate * 0.4);
      const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i += 1) {
        data[i] = Math.random() * 2 - 1;
      }
      this.noiseBuffer = buffer;
    }
    return this.noiseBuffer;
  }

  private tone(ctx: AudioContext, dest: AudioNode, opts: ToneOptions): void {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = opts.type ?? 'sine';
    osc.frequency.setValueAtTime(opts.freq, opts.start);
    if (opts.endFreq) {
      osc.frequency.exponentialRampToValueAtTime(
        Math.max(1, opts.endFreq),
        opts.start + opts.duration,
      );
    }

    const peak = opts.peak ?? 0.3;
    // Gentle, slightly rounded attack so nothing clicks harshly.
    gain.gain.setValueAtTime(0.0001, opts.start);
    gain.gain.linearRampToValueAtTime(peak, opts.start + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, opts.start + opts.duration);

    osc.connect(gain);
    gain.connect(dest);
    osc.start(opts.start);
    osc.stop(opts.start + opts.duration + 0.03);
  }

  /** Short band-limited noise — the basis for realistic card friction/taps. */
  private noise(ctx: AudioContext, dest: AudioNode, opts: NoiseOptions): void {
    const src = ctx.createBufferSource();
    src.buffer = this.getNoise(ctx);

    const filter = ctx.createBiquadFilter();
    filter.type = opts.filter ?? 'bandpass';
    filter.frequency.setValueAtTime(opts.freq, opts.start);
    if (opts.endFreq) {
      filter.frequency.exponentialRampToValueAtTime(
        Math.max(20, opts.endFreq),
        opts.start + opts.duration,
      );
    }
    if (opts.q != null) filter.Q.value = opts.q;

    const gain = ctx.createGain();
    const peak = opts.peak ?? 0.4;
    gain.gain.setValueAtTime(0.0001, opts.start);
    gain.gain.linearRampToValueAtTime(peak, opts.start + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.0001, opts.start + opts.duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(dest);
    src.start(opts.start);
    src.stop(opts.start + opts.duration + 0.03);
  }

  play(name: SoundName): void {
    if (this.muted) return;
    const ctx = this.ensure();
    if (!ctx || !this.master) return;

    const t = ctx.currentTime;
    const out = this.master;

    switch (name) {
      // Soft card placed on table: a quick paper tap + tiny low body.
      case 'deal':
        this.noise(ctx, out, { start: t, duration: 0.06, filter: 'bandpass', freq: 2400, q: 0.7, peak: 0.5 });
        this.tone(ctx, out, { start: t, duration: 0.05, freq: 170, type: 'sine', peak: 0.12 });
        break;
      // Card turning over: a soft riffle that darkens as it settles.
      case 'flip':
        this.noise(ctx, out, { start: t, duration: 0.16, filter: 'lowpass', freq: 5200, endFreq: 1500, peak: 0.42 });
        break;
      // Light fingertip tap.
      case 'click':
        this.noise(ctx, out, { start: t, duration: 0.035, filter: 'bandpass', freq: 3000, q: 1, peak: 0.3 });
        break;
      // Gentle confirming two-note.
      case 'voteResolve':
        this.tone(ctx, out, { start: t, duration: 0.13, freq: 523, type: 'sine', peak: 0.26 });
        this.tone(ctx, out, { start: t + 0.11, duration: 0.16, freq: 698, type: 'sine', peak: 0.26 });
        break;
      // Warm rising arpeggio.
      case 'win':
        this.tone(ctx, out, { start: t, duration: 0.16, freq: 523, type: 'sine', peak: 0.26 });
        this.tone(ctx, out, { start: t + 0.13, duration: 0.16, freq: 659, type: 'sine', peak: 0.26 });
        this.tone(ctx, out, { start: t + 0.26, duration: 0.28, freq: 784, type: 'sine', peak: 0.26 });
        break;
      // Brighter little sparkle.
      case 'blackjack':
        this.tone(ctx, out, { start: t, duration: 0.12, freq: 659, type: 'sine', peak: 0.24 });
        this.tone(ctx, out, { start: t + 0.1, duration: 0.12, freq: 880, type: 'sine', peak: 0.24 });
        this.tone(ctx, out, { start: t + 0.2, duration: 0.12, freq: 1047, type: 'sine', peak: 0.24 });
        this.tone(ctx, out, { start: t + 0.3, duration: 0.3, freq: 1319, type: 'sine', peak: 0.24 });
        break;
      // Mellow falling two-note (no buzz).
      case 'lose':
        this.tone(ctx, out, { start: t, duration: 0.2, freq: 392, type: 'sine', peak: 0.26 });
        this.tone(ctx, out, { start: t + 0.16, duration: 0.34, freq: 294, type: 'sine', peak: 0.26 });
        break;
      // Neutral single tone.
      case 'draw':
        this.tone(ctx, out, { start: t, duration: 0.26, freq: 440, type: 'sine', peak: 0.24 });
        break;
      // Soft low thud, not a harsh saw drop.
      case 'bust':
        this.tone(ctx, out, { start: t, duration: 0.34, freq: 200, endFreq: 80, type: 'sine', peak: 0.32 });
        this.noise(ctx, out, { start: t, duration: 0.18, filter: 'lowpass', freq: 600, endFreq: 160, peak: 0.28 });
        break;
    }
  }
}

export const soundEngine = new SoundEngine();
