import type { AudioMood, Rarity, WeatherId } from '../types';

const SCALES: Record<AudioMood, number[]> = {
  // C major pentatonic (warm sunset)
  warm: [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51, 1567.98],
  // D minor pentatonic (gentle rain)
  rain: [587.33, 698.46, 783.99, 880.0, 1046.5, 1174.66, 1396.91, 1567.98],
  // Japanese Hirajoshi (sakura blossoms)
  sakura: [523.25, 587.33, 622.25, 783.99, 830.61, 1046.5, 1174.66, 1244.51],
  // Airy Lydian pentatonic (nebula cosmos)
  cosmic: [523.25, 659.25, 739.99, 783.99, 987.77, 1046.5, 1318.51, 1479.98],
};

export class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private ambientGain: GainNode | null = null;
  private windGain: GainNode | null = null;
  private windFilter: BiquadFilterNode | null = null;
  private padFilter: BiquadFilterNode | null = null;
  private muted: boolean;
  private initialized = false;
  private mood: AudioMood = 'warm';
  private weather: WeatherId = 'clear';

  constructor(initialMuted: boolean) {
    this.muted = initialMuted;
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setAudioMood(mood: AudioMood, weather: WeatherId): void {
    this.mood = mood;
    this.weather = weather;
    if (!this.ctx || !this.windGain) return;
    const isRainy = mood === 'rain' || weather === 'drizzle';
    this.windGain.gain.setTargetAtTime(isRainy ? 0.34 : 0.2, this.ctx.currentTime, 0.3);
  }

  public unlock(): void {
    try {
      if (!this.initialized) {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (!AudioCtx) return;
        const ctx = new AudioCtx();
        this.ctx = ctx;

        const master = ctx.createGain();
        master.gain.value = this.muted ? 0 : 0.72;
        master.connect(ctx.destination);
        this.masterGain = master;

        this.setupAmbient(ctx, master);
        this.initialized = true;
      }

      if (this.ctx && this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
    } catch {
      // Ignore audio initialization failures
    }
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setTargetAtTime(muted ? 0 : 0.72, now, 0.08);
  }

  public updateDepth(depthMeters: number): void {
    if (!this.ctx || !this.windFilter || !this.padFilter) return;
    const t = Math.max(0, Math.min(1, depthMeters / 360));
    const now = this.ctx.currentTime;
    const baseWind = this.mood === 'rain' || this.weather === 'drizzle' ? 1280 : 920;
    const windCutoff = baseWind - t * 650;
    const padCutoff = 540 - t * 240;
    this.windFilter.frequency.setTargetAtTime(windCutoff, now, 0.18);
    this.padFilter.frequency.setTargetAtTime(padCutoff, now, 0.18);
  }

  private setupAmbient(ctx: AudioContext, master: GainNode): void {
    const ambientGain = ctx.createGain();
    ambientGain.gain.value = 0.28;
    ambientGain.connect(master);
    this.ambientGain = ambientGain;

    const sampleRate = ctx.sampleRate;
    const length = sampleRate * 3;
    const buffer = ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      data[i] = (lastOut + 0.028 * white) / 1.028;
      lastOut = data[i];
      data[i] *= 2.4;
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    noise.loop = true;

    const windFilter = ctx.createBiquadFilter();
    windFilter.type = 'lowpass';
    windFilter.frequency.value = 920;
    windFilter.Q.value = 0.7;
    this.windFilter = windFilter;

    const windGain = ctx.createGain();
    windGain.gain.value = this.mood === 'rain' || this.weather === 'drizzle' ? 0.34 : 0.2;
    this.windGain = windGain;

    noise.connect(windFilter);
    windFilter.connect(windGain);
    windGain.connect(ambientGain);
    noise.start();

    const padFilter = ctx.createBiquadFilter();
    padFilter.type = 'lowpass';
    padFilter.frequency.value = 540;
    this.padFilter = padFilter;

    const padGain = ctx.createGain();
    padGain.gain.value = 0.09;
    padFilter.connect(padGain);
    padGain.connect(ambientGain);

    const freqs = [130.81, 196.0, 261.63];
    for (let i = 0; i < freqs.length; i++) {
      const osc = ctx.createOscillator();
      osc.type = i === 2 ? 'triangle' : 'sine';
      osc.frequency.value = freqs[i];

      const oscGain = ctx.createGain();
      oscGain.gain.value = i === 2 ? 0.16 : 0.35;

      osc.connect(oscGain);
      oscGain.connect(padFilter);
      osc.start();
    }

    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.frequency.value = 0.11;
    lfoGain.gain.value = 0.03;
    lfo.connect(lfoGain);
    lfoGain.connect(this.ambientGain.gain);
    lfo.start();
  }

  private playTone(
    freq: number,
    duration: number,
    volume: number,
    type: OscillatorType = 'sine',
    delay = 0,
    slideTo?: number,
  ): void {
    if (this.muted || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(slideTo, now + duration);
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + duration + 0.04);
  }

  public playCast(): void {
    this.unlock();
    this.playTone(392, 0.45, 0.12, 'sine', 0, 261.63);
    this.playTone(587.33, 0.35, 0.06, 'triangle', 0.06, 440);
  }

  public playStarRing(): void {
    this.playTone(783.99, 0.55, 0.11, 'sine', 0);
    this.playTone(1046.5, 0.7, 0.08, 'triangle', 0.06);
  }

  public playCloudPuff(): void {
    this.playTone(220, 0.34, 0.09, 'sine', 0, 145);
  }

  public playCloudShield(): void {
    this.playTone(659.25, 0.45, 0.09, 'triangle', 0);
    this.playTone(987.77, 0.5, 0.07, 'sine', 0.05);
  }

  public playTurnaround(): void {
    this.playTone(392, 1.35, 0.13, 'sine', 0);
    this.playTone(587.33, 1.15, 0.07, 'sine', 0.03);
    this.playTone(783.99, 0.9, 0.04, 'triangle', 0.08);
  }

  public playSpecialAppear(): void {
    const scale = SCALES[this.mood];
    this.playTone(scale[0], 1.2, 0.11, 'sine', 0);
    this.playTone(scale[2], 1.1, 0.1, 'triangle', 0.1);
    this.playTone(scale[4], 1.3, 0.1, 'sine', 0.2);
    this.playTone(scale[5], 1.4, 0.09, 'triangle', 0.32);
  }

  public playWeatherChime(): void {
    this.unlock();
    this.playTone(880, 0.55, 0.08, 'sine', 0);
    this.playTone(1174.66, 0.7, 0.07, 'triangle', 0.08);
    this.playTone(1318.51, 0.8, 0.06, 'sine', 0.16);
  }

  public playCatch(comboIndex: number, rarity: Rarity, isShiny = false): void {
    const scale = SCALES[this.mood];
    const idx = comboIndex % scale.length;
    const freq = scale[idx];
    this.playTone(freq, 0.72, 0.15, 'sine', 0);
    this.playTone(freq * 2, 0.32, 0.045, 'triangle', 0.008);

    if (rarity === 'rare') {
      const next = scale[(idx + 2) % scale.length];
      this.playTone(next, 0.85, 0.1, 'sine', 0.07);
    } else if (rarity === 'legendary' || rarity === 'special') {
      this.playTone(freq * 1.25, 1.1, 0.11, 'sine', 0.08);
      this.playTone(freq * 1.5, 1.25, 0.09, 'triangle', 0.16);
    }

    if (isShiny) {
      this.playTone(freq * 2, 0.65, 0.075, 'sine', 0.12);
      this.playTone(freq * 2.5, 0.7, 0.055, 'triangle', 0.2);
    }
  }

  public playDiscovery(): void {
    const scale = SCALES[this.mood];
    this.playTone(scale[1], 0.65, 0.09, 'sine', 0.04);
    this.playTone(scale[3], 0.75, 0.09, 'sine', 0.14);
    this.playTone(scale[5], 1.0, 0.1, 'triangle', 0.24);
  }

  public playUpgrade(): void {
    this.unlock();
    this.playTone(523.25, 0.45, 0.11, 'sine', 0);
    this.playTone(659.25, 0.5, 0.11, 'sine', 0.08);
    this.playTone(783.99, 0.65, 0.11, 'triangle', 0.16);
  }

  public playSummary(): void {
    this.playTone(523.25, 0.8, 0.08, 'sine', 0);
    this.playTone(659.25, 0.9, 0.08, 'sine', 0.12);
    this.playTone(1046.5, 1.1, 0.08, 'sine', 0.24);
  }
}
