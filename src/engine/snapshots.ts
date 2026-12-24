import type { CatalogFocus, BodyClass, EngineSettings, GalaxyView, ScenePresetId } from '../types.ts';
import { LAST_DAY, MIN_DAY, ONE_YEAR, REAL_TIME, DEEP_RATES, type PlanetCalendar } from './calendar.ts';
import { packSnapshot, packView, unpackSnapshot, unpackView } from './snapshotLink.ts';
import { DAYS_PER_UNIT } from './solar.ts';
import { isEngulfed, solarEnd } from './liveSun.ts';
import { decodeGalaxyState } from './galaxy.ts';
import type { Mission } from './orbitChallenge.ts';

type Point = [number, number, number];
type Vector = { x: number; y: number; z: number };

interface BodyState {
  id: number;
  solarIndex?: number;
  galaxyIndex?: 0 | 1;
  name: string;
  bodyClass: BodyClass;
  color: string;
  mass: number;
  radius: number;
  pos: Point;
  vel: Point;
  age: number;
  spinSpeed: number;
  rotation: number;
  isComet?: boolean;
  starVariant?: number;
  paletteIdx?: number;
  hasRings?: boolean;
}

export interface Snapshot {
  version: 2;
  preset: ScenePresetId;
  reference?: boolean;
  catalog?: CatalogFocus;
  galaxyState?: string;
  galaxyView?: GalaxyView;
  settings: EngineSettings;
  simTime: number;
  mergers: number;
  nextId: number;
  nameCounter: number;
  selectedBodyId: number | null;
  mission?: Mission;
  position: Point;
  target: Point;
  bodies: BodyState[];
}

interface LiveState extends Omit<Snapshot, 'version' | 'bodies' | 'position' | 'target'> {
  position: Vector;
  target: Vector;
  bodies: (Omit<BodyState, 'pos' | 'vel' | 'rotation'> & {
    pos: Vector;
    vel: Vector;
    coreMesh?: { rotation: { y: number } };
  })[];
}

const point = ({ x, y, z }: Vector): Point => [x, y, z];

// Older encounters already use starlight. Keep their saves and links unchanged.
function galaxyFields(galaxyState?: string, galaxyView?: GalaxyView) {
  if (!galaxyState || !galaxyView || galaxyView === 'starlight') return { galaxyState };
  return { galaxyState, galaxyView };
}

// The renderer, trail buffers, visual effects and cached accelerations are transient.
// Explicitly copy vectors so even in-memory checkpoints survive later integration.
export function captureSnapshot(state: LiveState): Snapshot {
  return {
    version: 2,
    preset: state.preset,
    reference: state.reference,
    ...galaxyFields(state.preset === 'galaxy' ? state.galaxyState : undefined, state.galaxyView),
    catalog: state.catalog && { name: undefined, wide: undefined, closeUp: undefined, ...state.catalog },
    settings: {
      ...state.settings,
      watchSun: state.settings.watchSun ?? false,
      trueSize: state.settings.trueSize ?? false,
      mainBelt: state.settings.mainBelt ?? true,
      kuiperBelt: state.settings.kuiperBelt ?? true,
      showMoons: state.settings.showMoons ?? true,
    },
    simTime: state.simTime,
    mergers: state.mergers,
    nextId: state.nextId,
    nameCounter: state.nameCounter,
    selectedBodyId: state.selectedBodyId,
    mission: state.mission && { ...state.mission },
    position: point(state.position),
    target: point(state.target),
    bodies: state.bodies.map((b) => ({
      id: b.id,
      solarIndex: b.solarIndex,
      galaxyIndex: state.preset === 'galaxy' && b.bodyClass === 'star' ? b.galaxyIndex : undefined,
      name: b.name,
      bodyClass: b.bodyClass,
      color: b.color,
      mass: b.mass,
      radius: b.radius,
      pos: point(b.pos),
      vel: point(b.vel),
      age: b.age,
      spinSpeed: b.spinSpeed,
      rotation: b.coreMesh?.rotation.y ?? 0,
      isComet: b.isComet,
      hasRings: b.hasRings,
      starVariant: b.starVariant,
      paletteIdx: b.paletteIdx,
    })),
  };
}

// Action labels belong to this session only. Saves and shared snapshots
// never carry the history of the scene that produced them.
export interface Checkpoint {
  readonly state: Snapshot;
  readonly action?: string;
}

export class RewindBuffer {
  private readonly states: Checkpoint[] = [];

  get length() {
    return this.states.length;
  }

  get checkpoints(): readonly Checkpoint[] {
    return this.states.slice();
  }

  record(state: Snapshot, action?: string) {
    this.states.push({ state, action });
    if (this.length > 60) this.states.shift();
  }

  rewindTo(checkpoint: Checkpoint) {
    // An expired selection must never restore a different checkpoint
    // that has since taken its place in the buffer.
    const index = this.states.indexOf(checkpoint);
    return index < 0 ? null : this.rewind(this.length - index);
  }

  rewind(steps = 1): Snapshot | null {
    if (!this.length || !Number.isInteger(steps) || steps < 1) return null;
    const index = Math.max(0, this.length - steps);
    const { state } = this.states[index];
    this.states.length = index;
    return state;
  }

  clear() {
    this.states.length = 0;
  }
}

const classes = ['asteroid', 'moon', 'planet', 'giant', 'star', 'blackhole'] as const;
const presets = [
  'solar',
  'orrery',
  'binary',
  'blackhole',
  'figure8',
  'trojans',
  'galaxy',
  'challenge',
] as const;

function check(value: unknown): asserts value {
  if (!value) throw new Error('Invalid or incompatible simulation.');
}

function object(value: unknown): Record<string, unknown> {
  check(value && typeof value === 'object' && !Array.isArray(value));
  return value as Record<string, unknown>;
}

function scalar(value: unknown, min = -1e10, max = 1e10) {
  check(typeof value === 'number' && value >= min && value <= max);
  return value;
}

function integer(value: unknown, min = 0, max = 1e10) {
  check(Number.isInteger(value));
  return scalar(value, min, max);
}

function choice<const T>(value: unknown, options: readonly T[]): T {
  check(options.includes(value as T));
  return value as T;
}

function flag(value: unknown) {
  check(typeof value === 'boolean');
  return value;
}

function label(value: unknown, max: number) {
  check(typeof value === 'string' && value.length <= max);
  return value;
}

function vector(value: unknown): Point {
  check(Array.isArray(value) && value.length === 3);
  return [scalar(value[0]), scalar(value[1]), scalar(value[2])];
}

function parseSettings(value: unknown): EngineSettings {
  const s = object(value);
  return {
    tool: choice(s.tool, ['launch', 'orbit', 'focus', 'well', 'belt', 'nova']),
    bodyClass: choice(s.bodyClass, classes),
    gravityG: scalar(s.gravityG, 0, 3),
    timeScale: scalar(s.timeScale, REAL_TIME, ONE_YEAR * Math.max(...DEEP_RATES)),
    watchSun: s.watchSun === undefined ? false : flag(s.watchSun),
    paused: flag(s.paused),
    collisionMode: choice(s.collisionMode, ['merge', 'shatter', 'bounce']),
    showTrails: flag(s.showTrails),
    showGrid: flag(s.showGrid),
    showVectors: flag(s.showVectors),
    showLabels: flag(s.showLabels),
    reverse: s.reverse === undefined ? false : flag(s.reverse),
    mainBelt: s.mainBelt === undefined ? true : flag(s.mainBelt),
    kuiperBelt: s.kuiperBelt === undefined ? true : flag(s.kuiperBelt),
    showMoons: s.showMoons === undefined ? true : flag(s.showMoons),
    trueSize: s.trueSize === undefined ? false : flag(s.trueSize),
    showOrbits: flag(s.showOrbits),
    trailLength: integer(s.trailLength, 20, 260),
    soundEnabled: flag(s.soundEnabled),
    soundPatch: choice(s.soundPatch, ['crystal', 'harp', 'synth', 'pulsar']),
    customMass: s.customMass === null ? null : scalar(s.customMass, 0.001, 1600),
    customRadius: s.customRadius === null ? null : scalar(s.customRadius, 0.1, 5),
    customName: label(s.customName, 32),
  };
}

// Rebuild only known fields. Never spread untrusted link data into engine settings.
function parseSnapshot(value: unknown): Snapshot {
  const s = object(value);
  check((s.version === 1 || s.version === 2) && Array.isArray(s.bodies) && s.bodies.length <= 185);
  // Older Solar System saves used a compressed orrery with different physics.
  const preset = s.version === 1 && s.preset === 'solar' ? 'orrery' : choice(s.preset, presets);
  const galaxyState = s.galaxyState;
  if (galaxyState !== undefined) {
    check(preset === 'galaxy' && typeof galaxyState === 'string');
    decodeGalaxyState(galaxyState);
  }
  let galaxyView: GalaxyView | undefined;
  if (s.galaxyView !== undefined) {
    check(galaxyState !== undefined);
    galaxyView = choice(s.galaxyView, ['starlight', 'origins', 'a', 'b']);
  }
  const nextId = integer(s.nextId, 1);
  const ids = new Set<number>();
  const cores = new Set<number>();
  const bodies = s.bodies.map((item): BodyState => {
    const b = object(item);
    const id = integer(b.id, 1, nextId - 1);
    check(!ids.has(id));
    ids.add(id);
    const color = label(b.color, 7);
    check(/^#[\da-f]{6}$/i.test(color));
    const galaxyIndex = b.galaxyIndex === undefined ? undefined : choice(b.galaxyIndex, [0, 1]);
    if (galaxyIndex !== undefined) {
      check(preset === 'galaxy' && b.bodyClass === 'star' && !cores.has(galaxyIndex));
      cores.add(galaxyIndex);
    }
    return {
      id,
      solarIndex: preset === 'solar' && b.solarIndex !== undefined ? integer(b.solarIndex, 0, 9) : undefined,
      galaxyIndex,
      color,
      name: label(b.name, 64),
      bodyClass: choice(b.bodyClass, classes),
      mass: scalar(b.mass, 1e-9, 1e8),
      radius: scalar(b.radius, 1e-6, 100),
      pos: vector(b.pos),
      vel: vector(b.vel),
      age: scalar(b.age, 0, preset === 'solar' ? LAST_DAY / DAYS_PER_UNIT : 1e10),
      spinSpeed: scalar(b.spinSpeed, -100, 100),
      rotation: scalar(b.rotation),
      isComet: b.isComet === undefined ? undefined : flag(b.isComet),
      hasRings: b.hasRings === undefined ? undefined : flag(b.hasRings),
      starVariant: b.starVariant === undefined ? undefined : integer(b.starVariant),
      paletteIdx: b.paletteIdx === undefined ? undefined : integer(b.paletteIdx),
    };
  });
  const selectedBodyId = s.selectedBodyId === null ? null : integer(s.selectedBodyId, 1);
  check(selectedBodyId === null || ids.has(selectedBodyId));
  let mission: Snapshot['mission'];
  if (s.mission !== undefined) {
    const m = object(s.mission);
    mission = {
      angle: scalar(m.angle),
      previousAngle: m.previousAngle === null ? null : scalar(m.previousAngle),
      // A collision may already have removed the mission's target.
      target: m.target === null ? null : integer(m.target, 1, nextId - 1),
    };
    if (m.duration !== undefined) mission.duration = scalar(m.duration, 0);
  }
  const settings = parseSettings(s.settings);
  const reference = preset === 'solar' && s.reference !== undefined ? flag(s.reference) : undefined;
  const simTime = scalar(
    s.simTime,
    preset === 'solar' ? MIN_DAY / DAYS_PER_UNIT : 0,
    preset === 'solar' ? LAST_DAY / DAYS_PER_UNIT : 1e10,
  );
  if (reference) {
    check(settings.gravityG === 1 && bodies.length === 10);
    if (settings.watchSun) check(simTime >= 0 && simTime <= solarEnd / DAYS_PER_UNIT);
    check(bodies.every((b, i) => b.solarIndex === i));
  } else
    check(!settings.watchSun && settings.timeScale <= 5 && (preset === 'solar' || settings.timeScale >= 0.1));
  let catalog: CatalogFocus | undefined;
  if (s.catalog !== undefined && preset === 'solar') {
    check(selectedBodyId === null);
    const item = object(s.catalog);
    if (item.system !== undefined)
      check(flag(item.system) && item.group === 'kuiper' && item.name !== undefined);
    if (item.satellite !== undefined) check(item.system === true);
    if (item.center !== undefined) check(flag(item.center) && typeof item.group === 'number');
    if (item.group === 0 || item.group === 3) check(item.center === true && item.name === undefined);
    if (item.group === 0) check(item.wide === undefined && item.closeUp === undefined);
    if (item.sunYears !== undefined) check(item.group === 0);
    if (item.center) check(!item.system && !(item.wide && item.name !== undefined));
    catalog = {
      ...(item.system ? { system: true } : {}),
      ...(item.center ? { center: true } : {}),
      ...(item.satellite !== undefined ? { satellite: label(item.satellite, 80) } : {}),
      ...(item.sunYears !== undefined ? { sunYears: choice(item.sunYears, [10, 30, 60]) } : {}),
      group: choice(item.group, ['main', 'kuiper', 0, 3, 4, 5, 6, 7, 8]),
      name: item.name === undefined ? undefined : label(item.name, 80),
      wide: item.wide === undefined ? undefined : flag(item.wide),
      closeUp: item.closeUp === undefined ? undefined : flag(item.closeUp),
    };
  }
  return {
    version: 2,
    preset,
    reference,
    catalog,
    ...galaxyFields(galaxyState, galaxyView),
    settings,
    simTime,
    mergers: integer(s.mergers),
    nameCounter: integer(s.nameCounter),
    nextId,
    selectedBodyId,
    mission,
    bodies,
    position: vector(s.position),
    target: vector(s.target),
  };
}

export interface SaveEntry {
  id: string;
  name: string;
  savedAt: number;
  preset: ScenePresetId;
  bodies: number;
}

const storageKey = 'orbitona:save:';
const legacyKey = 'orbita:save:';
const maxBytes = 256 * 1024;

function bodyCount(snapshot: Snapshot) {
  if (!snapshot.reference) return snapshot.bodies.length;
  const day = snapshot.simTime * DAYS_PER_UNIT;
  return snapshot.bodies.filter((b) => !isEngulfed(b.solarIndex!, day)).length;
}

function readSave(id: string) {
  const raw = localStorage.getItem(storageKey + id) ?? localStorage.getItem(legacyKey + id);
  check(raw && raw.length <= maxBytes);
  const entry = object(JSON.parse(raw));
  const name = label(entry.name, 64);
  const savedAt = integer(entry.savedAt, 0, 8.64e15);
  const snapshot = parseSnapshot(entry.snapshot);
  return { entry: { id, name, savedAt, preset: snapshot.preset, bodies: bodyCount(snapshot) }, snapshot };
}

export function listSaves(): SaveEntry[] {
  const entries: SaveEntry[] = [];
  try {
    // Leave old saves in place, even if there is no space to copy them.
    const ids = new Set<string>();
    for (const key of Object.keys(localStorage)) {
      if (key.startsWith(storageKey)) ids.add(key.slice(storageKey.length));
      if (key.startsWith(legacyKey)) ids.add(key.slice(legacyKey.length));
    }
    for (const id of ids) {
      try {
        entries.push(readSave(id).entry);
      } catch {
        /* One damaged save must not hide the rest of the library. */
      }
    }
  } catch {
    /* Private browsing may block local storage. Saving reports this explicitly. */
  }
  return entries.sort((a, b) => b.savedAt - a.savedAt);
}

export function saveSnapshot(name: string, state: Snapshot): SaveEntry {
  name = name.trim();
  if (!name || name.length > 64) throw new Error('Give this save a name of up to 64 characters.');
  const snapshot = parseSnapshot(state);
  const id = crypto.getRandomValues(new Uint32Array(4)).join('-');
  const savedAt = Date.now();
  try {
    localStorage.setItem(storageKey + id, JSON.stringify({ name, savedAt, snapshot }));
  } catch {
    throw new Error('Browser storage is full or disabled. You can still share a link.');
  }
  return { id, name, savedAt, preset: snapshot.preset, bodies: bodyCount(snapshot) };
}

export function loadSnapshot(id: string): Snapshot {
  try {
    return readSave(id).snapshot;
  } catch {
    throw new Error('This save is missing or incompatible.');
  }
}

export function deleteSnapshot(id: string) {
  try {
    const current = localStorage.getItem(storageKey + id);
    if (current === null || current === localStorage.getItem(legacyKey + id))
      localStorage.removeItem(legacyKey + id);
    if (current !== null) localStorage.removeItem(storageKey + id);
  } catch {
    throw new Error('This browser blocked access to your saves.');
  }
}

// Fragments stay in the browser. Keep small links uncompressed and use
// gzip only when supported and shorter. Both formats also work offline.
const prefix = '#orbitona=';
const legacyPrefix = '#orbita=';
const viewPrefix = '#v1';

function linkBase() {
  // Never share a local path or accidentally reopen a postcard route.
  if (location.protocol === 'file:') return '';
  return location.origin + (location.pathname.startsWith('/p/') ? '/' : location.pathname);
}

function encode(bytes: Uint8Array) {
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function decode(token: string) {
  return Uint8Array.from(atob(token.replace(/-/g, '+').replace(/_/g, '/')), (char) => char.charCodeAt(0));
}

export function viewUrl(state: Snapshot, calendar: PlanetCalendar, centered: boolean): string | null {
  if (!calendar || state.preset !== 'solar' || !state.reference) return null;
  const bytes = packView(parseSnapshot(state), centered);
  return bytes ? linkBase() + viewPrefix + encode(bytes) : null;
}

export async function shareUrl(state: Snapshot, calendar?: PlanetCalendar): Promise<string> {
  const plain = packSnapshot(parseSnapshot(state), calendar);
  check(plain.length <= maxBytes);
  let bytes = plain;
  if (plain.length > 64 && typeof CompressionStream !== 'undefined') {
    const stream = new Blob([plain]).stream().pipeThrough(new CompressionStream('gzip'));
    const compressed = new Uint8Array(await new Response(stream).arrayBuffer());
    if (compressed.length < plain.length) bytes = compressed;
  }
  return linkBase() + prefix + (bytes === plain ? 'b' : 'z') + encode(bytes);
}

export async function readSharedSnapshot(
  input = location.hash, calendar?: PlanetCalendar,
): Promise<(Snapshot & { centered?: true }) | null> {
  // Pasted links and standalone codes use the same fragment decoder.
  const start = input.indexOf('#');
  if (start === -1) return null;
  const hash = input.slice(start).trimEnd();
  const marker = hash.startsWith(legacyPrefix) ? legacyPrefix : prefix;
  if (!hash.startsWith(marker) && !hash.startsWith(viewPrefix)) return null;
  try {
    if (hash.startsWith(viewPrefix)) {
      check(calendar && hash.length <= 768);
      const token = hash.slice(viewPrefix.length);
      const bytes = decode(token);
      check(encode(bytes) === token);
      const { snapshot, centered } = unpackView(bytes, calendar);
      const state = parseSnapshot(snapshot);
      return centered ? { ...state, centered: true } : state;
    }
    check(hash.length <= maxBytes * 1.4);
    const mode = hash[marker.length];
    check(mode === 'g' || mode === 'j' || mode === 'b' || mode === 'z');
    let bytes = decode(hash.slice(marker.length + 1));
    if (mode === 'g' || mode === 'z') {
      const reader = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip')).getReader();
      // Bound expansion even for a tiny malicious compressed input.
      const buffer = new Uint8Array(maxBytes);
      let length = 0;
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        if (length + value.length > maxBytes) {
          await reader.cancel();
          throw new Error('Oversized simulation.');
        }
        buffer.set(value, length);
        length += value.length;
      }
      bytes = buffer.subarray(0, length);
    }
    check(bytes.length <= maxBytes);
    return parseSnapshot(mode === 'b' || mode === 'z'
      ? unpackSnapshot(bytes, calendar)
      : JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes)));
  } catch {
    throw new Error('This simulation link is incomplete or incompatible.');
  }
}
