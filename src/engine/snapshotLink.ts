import { Vector3 } from 'three';
import { MAX_DAY, MIN_DAY, ONE_HOUR, ONE_YEAR, REAL_TIME, type PlanetCalendar } from './calendar.ts';
import { catalogEntries } from './catalog.ts';
import { DAYS_PER_UNIT, solarBodies } from './solar.ts';
import { alignSolarFrame } from './solarCenter.ts';
import { solarFrame, solarSpin } from './solarRotation.ts';
import { hasPath, systemFor } from './tnoSystems.ts';
import type { Snapshot } from './snapshots.ts';
import type { CatalogFocus, EngineSettings } from '../types.ts';

function check(ok: unknown): asserts ok {
  if (!ok) throw new Error('Invalid simulation data.');
}

// Link format b (z when gzipped). Key order and defaults are part of the
// format, independent of the user's preferences or future app defaults.
const header = {
  preset: 'solar', reference: true, simTime: 0, mergers: 0, nextId: 11, nameCounter: 0,
  selectedBodyId: null, mission: undefined, catalog: undefined, galaxyState: undefined,
  position: [0, 0, 0], target: [0, 0, 0], galaxyView: undefined,
} satisfies Omit<Snapshot, 'settings' | 'bodies' | 'version'>;

const settings: EngineSettings = {
  tool: 'focus', bodyClass: 'planet', gravityG: 1, timeScale: REAL_TIME, watchSun: false,
  paused: true, reverse: false, collisionMode: 'merge', showTrails: true, showGrid: false,
  showVectors: false, showLabels: true, mainBelt: true, kuiperBelt: true, showMoons: true,
  trueSize: false, showOrbits: true, trailLength: 120, soundEnabled: true, soundPatch: 'crystal',
  customMass: null, customRadius: null, customName: '',
};

type Body = Snapshot['bodies'][number];
const blank: Body = {
  id: 0, solarIndex: undefined, galaxyIndex: undefined, color: '', name: '', bodyClass: 'planet',
  mass: 0, radius: 0, pos: [0, 0, 0], vel: [0, 0, 0], age: 0, spinSpeed: 0, rotation: 0,
  isComet: undefined, hasRings: undefined, starVariant: undefined, paletteIdx: undefined,
};

// Recreate only the unedited reference preset. PlanetCalendar.set reads
// the ephemeris into private particles, never into the running simulation.
function solarTemplate(time: number, calendar?: PlanetCalendar): Body[] {
  // A date jump starts at midnight before the engine converts days to
  // simulation units. The reverse conversion can be one ULP from midnight.
  const clock = time * DAYS_PER_UNIT;
  const midnight = Math.round(clock);
  const day = midnight / DAYS_PER_UNIT === time ? midnight : clock;
  const particles = solarBodies().map((body) => ({ ...body, acc: new Vector3() }));
  calendar?.set(particles, day);
  alignSolarFrame(particles, clock);
  const colors = [
    '#ffa83f', '#d2c5af', '#ffe9bf', '#61beff', '#ff9266',
    '#efb78e', '#ffdda2', '#86e1ea', '#84c4eb', '#cad0df',
  ];
  return particles.map(({ name, mass, radius, pos, vel }, i) => ({
    ...blank, id: i + 1, solarIndex: i, name, mass, radius, color: colors[i],
    bodyClass: i === 0 ? 'star' : i <= 4 ? 'planet' : i === 9 ? 'moon' : 'giant',
    paletteIdx: [0, 3, 5, 0, 1, 0, 1, 4, 2, 6][i], starVariant: 0, hasRings: i === 6,
    pos: pos.toArray(), vel: vel.toArray(), spinSpeed: solarSpin(i),
    rotation: (solarFrame(i).meridian + (solarSpin(i) * day) % (2 * Math.PI)) % (2 * Math.PI),
  }));
}

const same = (a: number[], b: number[]) => a.every((v, i) => Object.is(v, b[i]));

// A row is zero for an exact match, or [changed-field mask, ...values].
// Store changed vectors separately as IEEE 754 doubles. This keeps all
// bits, including live integration drift, without decimal string overhead.
export function packSnapshot(s: Snapshot, calendar?: PlanetCalendar) {
  const numbers: number[] = [];
  function row(value: object, base: object) {
    let mask = 0;
    const fields: unknown[] = [];
    Object.entries(base).forEach(([key, initial], i) => {
      const next = Reflect.get(value, key);
      if (Array.isArray(initial)) {
        if (same(initial, next)) return;
        numbers.push(...next);
      } else {
        if (Object.is(initial, next)) return;
        fields.push(next === undefined ? [] : next);
      }
      mask |= 1 << i;
    });
    return mask ? [mask, ...fields] : 0;
  }

  const day = s.simTime * DAYS_PER_UNIT;
  let dated = false;
  let base: Body[] = [];
  if (s.reference) {
    if (calendar && day !== 0 && day >= MIN_DAY && day <= MAX_DAY) {
      base = solarTemplate(s.simTime, calendar);
      dated = base.every((b, i) => same(b.pos, s.bodies[i].pos) && same(b.vel, s.bodies[i].vel));
    }
    // A live scene may have taken hundreds of small steps since its last
    // anchor. Save those actual vectors instead of snapping back to a date.
    if (!dated) base = solarTemplate(0);
  }
  const data = [Number(dated), row(s, header), row(s.settings, settings)];
  const bodies = s.bodies.map((b, i) => row(b, base[i] ?? blank));
  if (!s.reference || bodies.some(Boolean)) data.push(...bodies);
  const json = new TextEncoder().encode(JSON.stringify(data));
  const bytes = new Uint8Array(json.length + 1 + numbers.length * 8);
  bytes.set(json);
  const floats = new DataView(bytes.buffer, json.length + 1);
  numbers.forEach((v, i) => floats.setFloat64(i * 8, v, true));
  return bytes;
}

// Only fixed template keys can be populated. The caller passes this
// result through the same full validation as local saves and legacy links.
export function unpackSnapshot(bytes: Uint8Array, calendar?: PlanetCalendar): unknown {
  const end = bytes.indexOf(0);
  check(end > 0);
  const data = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes.subarray(0, end)));
  check(Array.isArray(data) && data.length >= 3 && data.length <= 188);
  const [dated, meta, options, ...bodies] = data;
  const floats = new DataView(bytes.buffer, bytes.byteOffset + end + 1, bytes.length - end - 1);
  let offset = 0;
  function row(input: unknown, base: object) {
    const result: Record<string, unknown> = {};
    const keys = Object.keys(base);
    const fields = input === 0 ? [0] : input;
    check(Array.isArray(fields));
    const mask = fields[0];
    check(Number.isInteger(mask) && mask >= 0 && mask < 2 ** keys.length);
    let index = 1;
    for (const [i, key] of keys.entries()) {
      const initial = Reflect.get(base, key);
      if (!(mask & (1 << i))) result[key] = initial;
      else if (Array.isArray(initial)) {
        result[key] = initial.map(() => {
          const value = floats.getFloat64(offset, true);
          offset += 8;
          return value;
        });
      } else {
        const field = fields[index++];
        if (Array.isArray(field)) check(field.length === 0);
        result[key] = Array.isArray(field) ? undefined : field;
      }
    }
    check(index === fields.length);
    return result;
  }
  const state = row(meta, header);
  check(dated === 0 || (dated === 1 && calendar && state.reference === true));
  check(typeof state.simTime === 'number');
  const time = dated ? state.simTime : 0;
  check(time * DAYS_PER_UNIT >= MIN_DAY && time * DAYS_PER_UNIT <= MAX_DAY);
  const base = state.reference === true ? solarTemplate(time, dated ? calendar : undefined) : [];
  const decoded = bodies.length ? bodies.map((b, i) => row(b, base[i] ?? blank)) : base;
  check(offset === floats.byteLength);
  return { ...state, version: 2, settings: row(options, settings), bodies: decoded };
}

// #v1 is a Solar System view, independent of the integration steps taken
// before sharing. Keep these IDs stable when adding controls or rates.
const groups: CatalogFocus['group'][] = [0, 3, 4, 5, 6, 7, 8, 'main', 'kuiper'];
const years = [undefined, 10, 30, 60] as const;
const flags = [
  'showTrails', 'showGrid', 'showVectors', 'showLabels', 'showOrbits', 'trueSize',
  'showMoons', 'mainBelt', 'kuiperBelt', 'reverse', 'paused', 'soundEnabled',
] as const;
const rates = [
  REAL_TIME, ONE_HOUR, 0.1, 0.25, 0.5, 1, 2, 3, 5,
  ONE_YEAR, ONE_YEAR * 10, ONE_YEAR * 100, ONE_YEAR * 1000, ONE_YEAR * 10000,
];
const customSpeed = 15;
const options = [undefined, false, true] as const;

function knownFocus(focus: CatalogFocus) {
  if (focus.name !== undefined && !catalogEntries(focus.group).some((item) => item.name === focus.name)) return false;
  if (!focus.system) return focus.satellite === undefined;
  const system = systemFor(focus.name);
  if (!system?.moons.some(hasPath)) return false;
  const active = focus.satellite === undefined ? system.primary :
    system.moons.find((m) => m.name === focus.satellite && hasPath(m));
  return active && (!focus.closeUp || !!active.radiusKm);
}

// CRC-16/XMODEM catches accidental changes to a short copy/pasted token.
function checksum(bytes: Uint8Array) {
  let crc = 0;
  for (const byte of bytes) {
    crc ^= byte << 8;
    for (let i = 0; i < 8; i++) crc = ((crc << 1) ^ (crc & 0x8000 ? 0x1021 : 0)) & 0xffff;
  }
  return crc;
}

export function packView(s: Snapshot, centered: boolean): Uint8Array | null {
  const day = s.simTime * DAYS_PER_UNIT;
  if (!s.reference || s.settings.watchSun || day < MIN_DAY || day > MAX_DAY ||
      s.nextId !== 11 || s.nameCounter || s.mergers || s.mission) return null;
  // A reference flag on an imported save does not prove its bodies are
  // original. Never discard a custom identity, mass, radius or appearance.
  const preset = solarTemplate(0);
  for (const [i, body] of s.bodies.entries()) {
    for (const key of Object.keys(preset[i]) as (keyof Body)[]) {
      if (key === 'pos' || key === 'vel' || key === 'age' || key === 'rotation') continue;
      if (body[key] !== preset[i][key]) return null;
    }
  }
  const c = s.catalog;
  if (c && !knownFocus(c)) return null;
  const focus = c ? 11 + groups.indexOf(c.group) : s.selectedBodyId ?? 0;
  const relative = centered && focus !== 0;
  const panned = !relative && s.target.some((x) => x !== 0);
  // An offset stays precise even metres above a moon billions of km from
  // the origin. Rounding two absolute camera points could collapse them.
  const offset = s.position.map((x, i) => Math.fround(x - s.target[i]));
  if (!offset.some((x) => x !== 0)) return null;
  const speed = rates.indexOf(s.settings.timeScale);
  const layers = flags.reduce((mask, key, i) => mask | (Number(s.settings[key]) << i), 0);
  const text = new TextEncoder();
  const name = text.encode(c?.name ?? '');
  const satellite = text.encode(c?.satellite ?? '');
  // 24-byte fixed part, optional fields, then a two-byte checksum.
  const bytes = new Uint8Array(26 + (speed < 0 ? 8 : 0) + (panned ? 24 : 0)
    + (c ? 3 + name.length + satellite.length : 0));
  const view = new DataView(bytes.buffer);
  bytes[0] = focus | (relative ? 32 : 0) | (panned ? 64 : 0);
  bytes[1] = s.settings.trailLength - 20;
  view.setUint16(2, layers | ((speed < 0 ? customSpeed : speed) << 12), true);
  view.setFloat64(4, s.simTime, true);
  offset.forEach((x, i) => view.setFloat32(12 + i * 4, x, true));
  let cursor = 24;
  if (speed < 0) {
    view.setFloat64(cursor, s.settings.timeScale, true);
    cursor += 8;
  }
  if (panned) {
    for (const x of s.target) {
      view.setFloat64(cursor, x, true);
      cursor += 8;
    }
  }
  if (c) {
    bytes[cursor++] = options.indexOf(c.wide) | (options.indexOf(c.closeUp) << 2) |
      (c.center ? 16 : 0) | (c.system ? 32 : 0) | (years.indexOf(c.sunYears) << 6);
    bytes[cursor++] = name.length;
    bytes[cursor++] = satellite.length;
    bytes.set(name, cursor);
    bytes.set(satellite, cursor + name.length);
  }
  view.setUint16(bytes.length - 2, checksum(bytes.subarray(0, -2)), true);
  return bytes;
}

export function unpackView(bytes: Uint8Array, calendar: PlanetCalendar) {
  check(bytes.length >= 26 && bytes.length <= 541);
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.length);
  check(checksum(bytes.subarray(0, -2)) === view.getUint16(bytes.length - 2, true));
  const focus = bytes[0] & 31;
  const centered = !!(bytes[0] & 32);
  const panned = !!(bytes[0] & 64);
  check(bytes[0] < 128 && focus < 11 + groups.length && (!centered || (focus && !panned)));
  const mask = view.getUint16(2, true);
  const speed = mask >>> 12;
  const simTime = view.getFloat64(4, true);
  check(simTime * DAYS_PER_UNIT >= MIN_DAY && simTime * DAYS_PER_UNIT <= MAX_DAY);
  let cursor = 24;
  function nextNumber() {
    const value = view.getFloat64(cursor, true);
    cursor += 8;
    return value;
  }
  const layers = { ...settings, trailLength: bytes[1] + 20, timeScale: speed === customSpeed ? nextNumber() : rates[speed] };
  flags.forEach((key, i) => { layers[key] = !!(mask & (1 << i)); });
  const target = panned ? [nextNumber(), nextNumber(), nextNumber()] : [0, 0, 0];
  const position = target.map((x, i) => x + view.getFloat32(12 + i * 4, true));
  check(!same(position, target));
  let catalog: CatalogFocus | undefined;
  if (focus >= 11) {
    const bits = bytes[cursor++];
    const n = bytes[cursor++];
    const m = bytes[cursor++];
    check((bits & 3) !== 3 && (bits & 12) !== 12 && cursor + n + m === bytes.length - 2);
    const decoder = new TextDecoder('utf-8', { fatal: true });
    catalog = {
      group: groups[focus - 11], wide: options[bits & 3], closeUp: options[(bits >> 2) & 3],
      center: bits & 16 ? true : undefined, system: bits & 32 ? true : undefined,
      sunYears: years[bits >> 6],
      name: n ? decoder.decode(bytes.subarray(cursor, cursor + n)) : undefined,
      satellite: m ? decoder.decode(bytes.subarray(cursor + n, cursor + n + m)) : undefined,
    };
    cursor += n + m;
    check(knownFocus(catalog));
  }
  check(cursor === bytes.length - 2);
  const snapshot = {
    ...header, version: 2, simTime, settings: layers, target, position, catalog,
    selectedBodyId: focus > 0 && focus <= 10 ? focus : null,
    bodies: solarTemplate(simTime, simTime ? calendar : undefined),
  };
  return { snapshot, centered };
}
