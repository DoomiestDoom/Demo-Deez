import type { SoundPatch } from '../types';

// Joyful C-major pentatonic frequencies across 3 octaves (C3 -> E6)
const PENTATONIC_NOTES: Array<{ name: string; freq: number }> = [
  { name: 'C3', freq: 130.81 },
  { name: 'D3', freq: 146.83 },
  { name: 'E3', freq: 164.81 },
  { name: 'G3', freq: 196.0 },
  { name: 'A3', freq: 220.0 },
  { name: 'C4', freq: 261.63 },
  { name: 'D4', freq: 293.66 },
  { name: 'E4', freq: 329.63 },
  { name: 'G4', freq: 392.0 },
  { name: 'A4', freq: 440.0 },
  { name: 'C5', freq: 523.25 },
  { name: 'D5', freq: 587.33 },
  { name: 'E5', freq: 659.25 },
  { name: 'G5', freq: 783.99 },
  { name: 'A5', freq: 880.0 },
  { name: 'C6', freq: 1046.5 },
  { name: 'D6', freq: 1174.66 },
  { name: 'E6', freq: 1318.51 },
];

export class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private enabled = true;
  private patch: SoundPatch = 'marimba';
  private lastGlobalNoteAt = 0;
  private activeVoices = 0;

  public unlock() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.42;

      // Soft dynamics compressor so massive toy cascades never clip
      const comp = this.ctx.createDynamicsCompressor();
      comp.threshold.value = -14;
      comp.knee.value = 18;
      comp.ratio.value = 6;
      comp.attack.value = 0.004;
      comp.release.value = 0.12;

      this.masterGain.connect(comp);
      comp.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  public setEnabled(enabled: boolean) {
    this.enabled = enabled;
  }

  public setPatch(patch: SoundPatch) {
    this.patch = patch;
  }

  /** Play a harmonious collision note mapped from object size & impact velocity */
  public playImpact(velocity: number, sizeNorm: number, pitchOffset = 0): string | null {
    if (!this.enabled || velocity < 1.1) return null;
    this.unlock();
    if (!this.ctx || !this.masterGain || this.ctx.state !== 'running') return null;

    const now = performance.now();
    if (now - this.lastGlobalNoteAt < 22 || this.activeVoices > 16) return null;
    this.lastGlobalNoteAt = now;

    // Smaller objects -> higher notes, heavier/larger objects -> deeper warm notes
    const clampedSize = Math.max(0, Math.min(1, sizeNorm));
    const baseIdx = Math.round((1 - clampedSize) * 12) + 2 + pitchOffset;
    const jitter = Math.floor(Math.random() * 3) - 1;
    const idx = Math.max(0, Math.min(PENTATONIC_NOTES.length - 1, baseIdx + jitter));
    const note = PENTATONIC_NOTES[idx];

    const gainLevel = Math.min(0.45, Math.max(0.05, (velocity - 0.8) / 18));
    this.triggerVoice(note.freq, gainLevel);
    return note.name;
  }

  private triggerVoice(freq: number, gainLevel: number) {
    if (!this.ctx || !this.masterGain) return;
    const t = this.ctx.currentTime;
    this.activeVoices++;

    const env = this.ctx.createGain();
    env.connect(this.masterGain);

    if (this.patch === 'marimba') {
      const osc = this.ctx.createOscillator();
      const overtone = this.ctx.createOscillator();
      const overGain = this.ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);

      overtone.type = 'triangle';
      overtone.frequency.setValueAtTime(freq * 4, t);
      overGain.gain.setValueAtTime(0.16, t);
      overGain.gain.exponentialRampToValueAtTime(0.001, t + 0.045);

      env.gain.setValueAtTime(0.001, t);
      env.gain.linearRampToValueAtTime(gainLevel, t + 0.006);
      env.gain.exponentialRampToValueAtTime(0.0008, t + 0.34);

      osc.connect(env);
      overtone.connect(overGain);
      overGain.connect(env);

      osc.start(t);
      overtone.start(t);
      osc.stop(t + 0.36);
      overtone.stop(t + 0.06);
      osc.onended = () => {
        this.activeVoices = Math.max(0, this.activeVoices - 1);
        env.disconnect();
      };
    } else if (this.patch === 'toypiano') {
      const osc1 = this.ctx.createOscillator();
      const osc2 = this.ctx.createOscillator();
      osc1.type = 'triangle';
      osc2.type = 'sine';
      osc1.frequency.setValueAtTime(freq * 1.5, t);
      osc2.frequency.setValueAtTime(freq * 3.01, t);

      const g2 = this.ctx.createGain();
      g2.gain.setValueAtTime(0.28, t);
      g2.gain.exponentialRampToValueAtTime(0.001, t + 0.2);

      env.gain.setValueAtTime(0.001, t);
      env.gain.linearRampToValueAtTime(gainLevel * 0.85, t + 0.003);
      env.gain.exponentialRampToValueAtTime(0.0008, t + 0.48);

      osc1.connect(env);
      osc2.connect(g2);
      g2.connect(env);

      osc1.start(t);
      osc2.start(t);
      osc1.stop(t + 0.5);
      osc2.stop(t + 0.22);
      osc1.onended = () => {
        this.activeVoices = Math.max(0, this.activeVoices - 1);
        env.disconnect();
      };
    } else if (this.patch === 'chiptune') {
      const osc = this.ctx.createOscillator();
      osc.type = 'square';
      osc.frequency.setValueAtTime(freq, t);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.08, t + 0.04);

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(2200, t);

      env.gain.setValueAtTime(0.001, t);
      env.gain.linearRampToValueAtTime(gainLevel * 0.42, t + 0.004);
      env.gain.exponentialRampToValueAtTime(0.0008, t + 0.16);

      osc.connect(filter);
      filter.connect(env);
      osc.start(t);
      osc.stop(t + 0.18);
      osc.onended = () => {
        this.activeVoices = Math.max(0, this.activeVoices - 1);
        env.disconnect();
      };
    } else {
      // bubble
      const osc = this.ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq * 0.72, t);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.45, t + 0.085);

      env.gain.setValueAtTime(0.001, t);
      env.gain.linearRampToValueAtTime(gainLevel * 0.9, t + 0.01);
      env.gain.exponentialRampToValueAtTime(0.0008, t + 0.13);

      osc.connect(env);
      osc.start(t);
      osc.stop(t + 0.15);
      osc.onended = () => {
        this.activeVoices = Math.max(0, this.activeVoices - 1);
        env.disconnect();
      };
    }
  }

  public playBumperBoing(): string {
    const pick = PENTATONIC_NOTES[10 + Math.floor(Math.random() * 5)];
    if (!this.enabled) return pick.name;
    this.unlock();
    if (!this.ctx || !this.masterGain || this.ctx.state !== 'running') return pick.name;

    const t = this.ctx.currentTime;
    // Sparkling 2-note chord + spring pitch bend
    [pick.freq, pick.freq * 1.5].forEach((f, i) => {
      const osc = this.ctx!.createOscillator();
      const env = this.ctx!.createGain();
      osc.type = i === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(f * 0.75, t);
      osc.frequency.exponentialRampToValueAtTime(f * 1.15, t + 0.06);
      osc.frequency.exponentialRampToValueAtTime(f, t + 0.18);

      env.gain.setValueAtTime(0.001, t);
      env.gain.linearRampToValueAtTime(0.28 / (i + 1), t + 0.006);
      env.gain.exponentialRampToValueAtTime(0.001, t + 0.36);

      osc.connect(env);
      env.connect(this.masterGain!);
      osc.start(t);
      osc.stop(t + 0.38);
    });
    return pick.name;
  }

  public playLaunch(charge = 0) {
    if (!this.enabled) return;
    this.unlock();
    if (!this.ctx || !this.masterGain || this.ctx.state !== 'running') return;

    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const env = this.ctx.createGain();
    osc.type = 'sine';
    const base = 180 + charge * 180;
    osc.frequency.setValueAtTime(base, t);
    osc.frequency.exponentialRampToValueAtTime(base * 2.4, t + 0.09);

    env.gain.setValueAtTime(0.001, t);
    env.gain.linearRampToValueAtTime(0.26 + charge * 0.15, t + 0.008);
    env.gain.exponentialRampToValueAtTime(0.001, t + 0.14);

    osc.connect(env);
    env.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + 0.16);
  }

  public playPop() {
    if (!this.enabled) return;
    this.unlock();
    if (!this.ctx || !this.masterGain || this.ctx.state !== 'running') return;

    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const env = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(280, t);
    osc.frequency.exponentialRampToValueAtTime(920, t + 0.07);

    env.gain.setValueAtTime(0.001, t);
    env.gain.linearRampToValueAtTime(0.32, t + 0.006);
    env.gain.exponentialRampToValueAtTime(0.001, t + 0.09);

    osc.connect(env);
    env.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + 0.1);
  }

  public playBlast() {
    if (!this.enabled) return;
    this.unlock();
    if (!this.ctx || !this.masterGain || this.ctx.state !== 'running') return;

    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const env = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(160, t);
    osc.frequency.exponentialRampToValueAtTime(42, t + 0.28);

    env.gain.setValueAtTime(0.001, t);
    env.gain.linearRampToValueAtTime(0.45, t + 0.01);
    env.gain.exponentialRampToValueAtTime(0.001, t + 0.3);

    osc.connect(env);
    env.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + 0.32);
  }

  public playUiClick(pitch = 1) {
    if (!this.enabled) return;
    this.unlock();
    if (!this.ctx || !this.masterGain || this.ctx.state !== 'running') return;

    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const env = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(520 * pitch, t);
    osc.frequency.exponentialRampToValueAtTime(240 * pitch, t + 0.028);

    env.gain.setValueAtTime(0.001, t);
    env.gain.linearRampToValueAtTime(0.16, t + 0.003);
    env.gain.exponentialRampToValueAtTime(0.001, t + 0.032);

    osc.connect(env);
    env.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + 0.04);
  }

  public playPresetChime() {
    if (!this.enabled) return;
    this.unlock();
    if (!this.ctx || !this.masterGain || this.ctx.state !== 'running') return;

    const notes = [523.25, 659.25, 783.99, 1046.5];
    const t0 = this.ctx.currentTime;
    notes.forEach((freq, i) => {
      const t = t0 + i * 0.055;
      const osc = this.ctx!.createOscillator();
      const env = this.ctx!.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);

      env.gain.setValueAtTime(0.001, t);
      env.gain.linearRampToValueAtTime(0.16, t + 0.006);
      env.gain.exponentialRampToValueAtTime(0.001, t + 0.24);

      osc.connect(env);
      env.connect(this.masterGain!);
      osc.start(t);
      osc.stop(t + 0.26);
    });
  }
}
