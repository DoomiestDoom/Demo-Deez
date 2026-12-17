export type ToolId = 'launch' | 'grab' | 'spawn' | 'vortex' | 'bumper' | 'pop';

export type ToyKind = 'mix' | 'ball' | 'block' | 'capsule' | 'gem' | 'mega';

export type ScenePresetId = 'castle' | 'dominoes' | 'plinko' | 'bowling' | 'zerog';

export type SoundPatch = 'marimba' | 'toypiano' | 'chiptune' | 'bubble';

export type CameraPreset = 'iso' | 'low' | 'top';

export interface EngineStats {
  bodies: number;
  bumpers: number;
  fps: number;
  lastNote: string | null;
  noteSeq: number;
  combo: number;
  isCharging: boolean;
  chargeLevel: number;
}

export interface EngineSettings {
  tool: ToolId;
  toyKind: ToyKind;
  gravity: number;
  bounciness: number;
  timeScale: number;
  paused: boolean;
  wallsEnabled: boolean;
  fountainEnabled: boolean;
  soundEnabled: boolean;
  soundPatch: SoundPatch;
}
