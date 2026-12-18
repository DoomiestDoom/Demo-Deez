import type { SoundPatch } from '../types';

// Ethereal Lydian/Pentatonic celestial scale across 3.5 octaves (C3 -> G6)
const CELESTIAL_NOTES: Array<{ name: string; freq: number }> = [
  { name: 'C3', freq: 130.81 },
  { name: 'D3', freq: 146.83 },
  { name: 'E3', freq: 164.81 },
  { name: 'F#3', freq: 185.0 },
  { name: 'G3', freq: 196.0 },
  { name: 'A3', freq: 220.0 },
  { name: 'B3', freq: 246.94 },
  { name: 'C4', freq: 261.63 },
  { name: 'D4', freq: 293.66 },
  { name: 'E4', freq: 329.63 },
  { name: 'F#4', freq: 369.99 },
  { name: 'G4', freq: 392.0 },
  { name: 'A4', freq: 440.0 },
  { name: 'B4', freq: 493.88 },
  { name: 'C5', freq: 523.25 },
  { name: 'D5', freq: 587.33 },
  { name: 'E5', freq: 659.25 },
  { name: 'G5', freq: 783.99 },
  { name: 'A5', freq: 880.0 },
  { name: 'B5', freq: 987.77 },
  { name: 'C6', freq: 1046.5 },
  { name: 'E6', freq: 1318.51 },
];

export class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private enabled = true;
  private patch: SoundPatch = 'crystal';
  private lastGlobalNoteAt = 0;
  private activeVoices = 0;

  public dispose() {
    this.ctx?.close().catch(() => {});
    this.ctx = this.masterGain = null;
  }

  public unlock() {
    if (!this.enabled) return;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.36;

      const comp = this.ctx.createDynamicsCompressor();
      comp.threshold.value = -16;
      comp.knee.value = 20;
      comp.ratio.value = 5;
      comp.attack.value = 0.005;
      comp.release.value = 0.16;

      this.masterGain.connect(comp);
      comp.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  public setEnabled(enabled: boolean) {
    this.enabled = enabled;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(enabled ? 0.36 : 0, this.ctx.currentTime, 0.01);
    }
  }

  public setPatch(patch: SoundPatch) {
    this.patch = patch;
  }

  /** Play a cosmic harmonic tone scaled by mass (larger mass -> deeper note) */
  public playCosmicNote(massNorm: number, intensity = 0.7): string | null {
    if (!this.enabled) return null;
    this.unlock();
    if (!this.ctx || !this.masterGain || this.ctx.state !== 'running') return null;

    const now = performance.now();
    if (now - this.lastGlobalNoteAt < 32 || this.activeVoices > 16) return null;
    this.lastGlobalNoteAt = now;

    const clamped = Math.max(0, Math.min(1, massNorm));
    const baseIdx = Math.round((1 - clamped) * 15) + 2;
    const jitter = Math.floor(Math.random() * 3) - 1;
    const idx = Math.max(0, Math.min(CELESTIAL_NOTES.length - 1, baseIdx + jitter));
    const note = CELESTIAL_NOTES[idx];

    const gainLevel = Math.min(0.38, Math.max(0.06, intensity * 0.32));
    this.triggerVoice(note.freq, gainLevel);
    return note.name;
  }

  private triggerVoice(freq: number, gainLevel: number) {
    if (!this.ctx || !this.masterGain) return;
    const t = this.ctx.currentTime;
    this.activeVoices++;

    const env = this.ctx.createGain();
    env.connect(this.masterGain);

    if (this.patch === 'crystal') {
      const osc1 = this.ctx.createOscillator();
      const osc2 = this.ctx.createOscillator();
      const g2 = this.ctx.createGain();

      osc1.type = 'sine';
      osc1.frequency.setValueAtTime(freq, t);

      osc2.type = 'triangle';
      osc2.frequency.setValueAtTime(freq * 2.003, t);
      g2.gain.setValueAtTime(0.22, t);
      g2.gain.exponentialRampToValueAtTime(0.001, t + 0.45);

      env.gain.setValueAtTime(0.001, t);
      env.gain.linearRampToValueAtTime(gainLevel, t + 0.015);
      env.gain.exponentialRampToValueAtTime(0.0008, t + 0.9);

      osc1.connect(env);
      osc2.connect(g2);
      g2.connect(env);

      osc1.start(t);
      osc2.start(t);
      osc1.stop(t + 0.92);
      osc2.stop(t + 0.48);
      osc1.onended = () => {
        this.activeVoices = Math.max(0, this.activeVoices - 1);
        env.disconnect();
      };
    } else if (this.patch === 'harp') {
      const osc = this.ctx.createOscillator();
      const harmonic = this.ctx.createOscillator();
      const hGain = this.ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);

      harmonic.type = 'sine';
      harmonic.frequency.setValueAtTime(freq * 3, t);
      hGain.gain.setValueAtTime(0.14, t);
      hGain.gain.exponentialRampToValueAtTime(0.001, t + 0.16);

      env.gain.setValueAtTime(0.001, t);
      env.gain.linearRampToValueAtTime(gainLevel * 0.95, t + 0.005);
      env.gain.exponentialRampToValueAtTime(0.0008, t + 0.72);

      osc.connect(env);
      harmonic.connect(hGain);
      hGain.connect(env);

      osc.start(t);
      harmonic.start(t);
      osc.stop(t + 0.75);
      harmonic.stop(t + 0.18);
      osc.onended = () => {
        this.activeVoices = Math.max(0, this.activeVoices - 1);
        env.disconnect();
      };
    } else if (this.patch === 'synth') {
      const osc1 = this.ctx.createOscillator();
      const osc2 = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();

      osc1.type = 'sawtooth';
      osc2.type = 'sawtooth';
      osc1.frequency.setValueAtTime(freq * 0.5, t);
      osc2.frequency.setValueAtTime(freq * 0.503, t);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(freq * 3.5, t);
      filter.frequency.exponentialRampToValueAtTime(Math.max(180, freq * 0.9), t + 0.65);

      env.gain.setValueAtTime(0.001, t);
      env.gain.linearRampToValueAtTime(gainLevel * 0.48, t + 0.04);
      env.gain.exponentialRampToValueAtTime(0.0008, t + 0.85);

      osc1.connect(filter);
      osc2.connect(filter);
      filter.connect(env);

      osc1.start(t);
      osc2.start(t);
      osc1.stop(t + 0.88);
      osc2.stop(t + 0.88);
      osc1.onended = () => {
        this.activeVoices = Math.max(0, this.activeVoices - 1);
        env.disconnect();
      };
    } else {
      // pulsar
      const osc = this.ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq * 1.15, t);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.85, t + 0.22);

      env.gain.setValueAtTime(0.001, t);
      env.gain.linearRampToValueAtTime(gainLevel * 0.85, t + 0.006);
      env.gain.exponentialRampToValueAtTime(0.0008, t + 0.28);

      osc.connect(env);
      osc.start(t);
      osc.stop(t + 0.3);
      osc.onended = () => {
        this.activeVoices = Math.max(0, this.activeVoices - 1);
        env.disconnect();
      };
    }
  }

  /** Resonant gravity merger chord */
  public playMerger(massNorm: number): string {
    const idx = Math.max(0, Math.min(CELESTIAL_NOTES.length - 5, Math.round((1 - massNorm) * 10) + 1));
    const base = CELESTIAL_NOTES[idx];
    if (!this.enabled) return base.name;
    this.unlock();
    if (!this.ctx || !this.masterGain || this.ctx.state !== 'running') return base.name;

    const t = this.ctx.currentTime;
    // Deep sub impact + shimmering 5th
    const sub = this.ctx.createOscillator();
    const subEnv = this.ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(Math.max(55, base.freq * 0.5), t);
    sub.frequency.exponentialRampToValueAtTime(36, t + 0.45);
    subEnv.gain.setValueAtTime(0.001, t);
    subEnv.gain.linearRampToValueAtTime(0.32, t + 0.012);
    subEnv.gain.exponentialRampToValueAtTime(0.001, t + 0.5);
    sub.connect(subEnv);
    subEnv.connect(this.masterGain);
    sub.start(t);
    sub.stop(t + 0.52);

    [base.freq, base.freq * 1.5].forEach((f, i) => {
      const osc = this.ctx!.createOscillator();
      const env = this.ctx!.createGain();
      osc.type = i === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(f, t);
      env.gain.setValueAtTime(0.001, t);
      env.gain.linearRampToValueAtTime(0.18 / (i + 1), t + 0.01);
      env.gain.exponentialRampToValueAtTime(0.001, t + 0.62);
      osc.connect(env);
      env.connect(this.masterGain!);
      osc.start(t);
      osc.stop(t + 0.65);
    });

    return base.name;
  }

  public playLaunch(speedNorm = 0.5) {
    if (!this.enabled) return;
    this.unlock();
    if (!this.ctx || !this.masterGain || this.ctx.state !== 'running') return;

    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const env = this.ctx.createGain();
    osc.type = 'sine';
    const base = 220 + speedNorm * 240;
    osc.frequency.setValueAtTime(base * 0.85, t);
    osc.frequency.exponentialRampToValueAtTime(base * 1.65, t + 0.14);

    env.gain.setValueAtTime(0.001, t);
    env.gain.linearRampToValueAtTime(0.22, t + 0.01);
    env.gain.exponentialRampToValueAtTime(0.001, t + 0.22);

    osc.connect(env);
    env.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + 0.24);
  }

  public playSupernova() {
    if (!this.enabled) return;
    this.unlock();
    if (!this.ctx || !this.masterGain || this.ctx.state !== 'running') return;

    const t = this.ctx.currentTime;
    // Deep shockwave boom
    const osc = this.ctx.createOscillator();
    const env = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(140, t);
    osc.frequency.exponentialRampToValueAtTime(28, t + 0.65);

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(900, t);
    filter.frequency.exponentialRampToValueAtTime(90, t + 0.65);

    env.gain.setValueAtTime(0.001, t);
    env.gain.linearRampToValueAtTime(0.36, t + 0.015);
    env.gain.exponentialRampToValueAtTime(0.001, t + 0.72);

    osc.connect(filter);
    filter.connect(env);
    env.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + 0.75);

    // Shimmering high burst
    [523.25, 783.99, 1046.5].forEach((f, i) => {
      const s = this.ctx!.createOscillator();
      const e = this.ctx!.createGain();
      s.type = 'sine';
      s.frequency.setValueAtTime(f, t + i * 0.025);
      e.gain.setValueAtTime(0.001, t + i * 0.025);
      e.gain.linearRampToValueAtTime(0.1, t + i * 0.025 + 0.01);
      e.gain.exponentialRampToValueAtTime(0.001, t + 0.65);
      s.connect(e);
      e.connect(this.masterGain!);
      s.start(t + i * 0.025);
      s.stop(t + 0.68);
    });
  }

  public playUiClick(pitch = 1) {
    if (!this.enabled) return;
    this.unlock();
    if (!this.ctx || !this.masterGain || this.ctx.state !== 'running') return;

    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const env = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(580 * pitch, t);
    osc.frequency.exponentialRampToValueAtTime(340 * pitch, t + 0.032);

    env.gain.setValueAtTime(0.001, t);
    env.gain.linearRampToValueAtTime(0.12, t + 0.004);
    env.gain.exponentialRampToValueAtTime(0.001, t + 0.04);

    osc.connect(env);
    env.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + 0.045);
  }

  public playPresetChime() {
    if (!this.enabled) return;
    this.unlock();
    if (!this.ctx || !this.masterGain || this.ctx.state !== 'running') return;

    const notes = [261.63, 329.63, 392.0, 493.88, 659.25];
    const t0 = this.ctx.currentTime;
    notes.forEach((freq, i) => {
      const t = t0 + i * 0.06;
      const osc = this.ctx!.createOscillator();
      const env = this.ctx!.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);

      env.gain.setValueAtTime(0.001, t);
      env.gain.linearRampToValueAtTime(0.13, t + 0.012);
      env.gain.exponentialRampToValueAtTime(0.001, t + 0.42);

      osc.connect(env);
      env.connect(this.masterGain!);
      osc.start(t);
      osc.stop(t + 0.45);
    });
  }
}
