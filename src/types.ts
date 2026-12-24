export type ToolId = 'launch' | 'orbit' | 'focus' | 'well' | 'belt' | 'nova';

export type BodyClass = 'asteroid' | 'moon' | 'planet' | 'giant' | 'star' | 'blackhole';

export type ScenePresetId =
  'solar' | 'orrery' | 'binary' | 'blackhole' | 'figure8' | 'trojans' | 'galaxy' | 'challenge';

export type CollisionMode = 'merge' | 'shatter' | 'bounce';

export type SoundPatch = 'crystal' | 'harp' | 'synth' | 'pulsar';

export type CameraPreset = 'angled' | 'top' | 'ecliptic';
export type GalaxyView = 'starlight' | 'origins' | 'a' | 'b';

export type MoonPlanet = 3 | 4 | 5 | 6 | 7 | 8;
export type CatalogGroup = 'main' | 'kuiper' | 0 | MoonPlanet;
export type SunYears = 10 | 30 | 60;
export interface SunStats {
  offsetKm: number;
  radiusKm: number;
  speedMps: number;
  reference: boolean;
}
export interface CenterStats {
  offsetKm: number;
  moonOffsetKm?: number;
  separationKm?: number;
  magnification: number;
  periodDays: number;
}
export interface CatalogFocus {
  group: CatalogGroup;
  name?: string;
  wide?: boolean;
  closeUp?: boolean;
  system?: boolean;
  center?: boolean;
  sunYears?: SunYears;
  satellite?: string;
}

export interface SelectedBodyInfo {
  galactic?: { separation: number; radialSpeed: number } | null;
  id: number;
  name: string;
  bodyClass: BodyClass;
  color: string;
  solar?: {
    index?: number;
    periodDays: number | null;
    inclination: number | null;
    preview: ReturnType<typeof import('./engine/inspector').speedPreview>;
  };
  mass: number;
  radius: number;
  speed: number;
  distFromPrimary: number | null;
  primaryName: string | null;
  eccentricity: number | null;
  orbitState: 'Primary' | 'Circular' | 'Elliptical' | 'Hyperbolic' | 'Free';
}

export interface SolarReading {
  id: number;
  name: string;
  index: number;
  position: [number, number, number];
  earthKm?: number;
}

export interface LaunchPreview {
  state: 'circular' | 'elliptical' | 'escape' | 'impact' | 'free';
  speed: number;
  relativeTo?: string;
  reference?: { circularSpeed: number; escapeSpeed: number };
}

export type DropPreview = { state: 'drop' } & (
  | { kind: 'orbit'; anchor: string; reverse: boolean; distance: number; speed: number; period: number }
  | { kind: 'contact' | 'drift' | 'recycled'; anchor: string }
  | { kind: 'empty' }
);

export interface WellPreview {
  state: 'well';
  reverse: boolean;
  active: boolean;
  peak?: { name: string; distance: number; acceleration: number };
}

export interface BeltPreview {
  state: 'belt';
  anchor?: string;
  inner: number;
  outer: number;
  reverse: boolean;
  count: number;
  replaced: number;
}

export interface EngineStats {
  bodies: number;
  historyLength: number;
  disks?: { view: GalaxyView; distant: [number, number] | null };
  solarView?: {
    inner: boolean;
    closeUp: boolean;
    reference: boolean;
    focus: CatalogFocus | null;
    center?: CenterStats;
    sun?: SunStats;
    moon?: import('./engine/moonPhase').MoonPhase;
    bodies: SolarReading[];
  };
  preset: ScenePresetId;
  mission: import('./engine/orbitChallenge').MissionReading | null;
  fps: number;
  simTime: number;
  mergers: number;
  lastNote: string | null;
  eventBanner: string | null;
  eventSeq: number;
  aim: LaunchPreview | DropPreview | BeltPreview | WellPreview | null;
  selected: SelectedBodyInfo | null;
}

export interface EngineSettings {
  tool: ToolId;
  bodyClass: BodyClass;
  gravityG: number;
  timeScale: number;
  watchSun: boolean;
  paused: boolean;
  collisionMode: CollisionMode;
  reverse: boolean;
  mainBelt: boolean;
  kuiperBelt: boolean;
  showMoons: boolean;
  trueSize: boolean;
  showOrbits: boolean;
  showLabels: boolean;
  customMass: number | null;
  customRadius: number | null;
  customName: string;
  showTrails: boolean;
  showGrid: boolean;
  showVectors: boolean;
  trailLength: number;
  soundEnabled: boolean;
  soundPatch: SoundPatch;
}

export const defaults: EngineSettings = {
  tool: 'focus',
  bodyClass: 'planet',
  gravityG: 1,
  timeScale: 1,
  watchSun: false,
  paused: false,
  reverse: false,
  collisionMode: 'merge',
  showTrails: true,
  showGrid: false,
  showVectors: false,
  showLabels: true,
  mainBelt: true,
  kuiperBelt: true,
  showMoons: true,
  trueSize: false,
  showOrbits: true,
  trailLength: 120,
  soundEnabled: true,
  soundPatch: 'crystal',
  customMass: null,
  customRadius: null,
  customName: '',
};
