import { Vector3 } from 'three';
import { MAX_DAY, MIN_DAY, REAL_TIME, type PlanetCalendar } from './calendar.ts';
import { DAYS_PER_UNIT, solarBodies } from './solar.ts';
import { alignSolarFrame } from './solarCenter.ts';
import { solarFrame, solarSpin } from './solarRotation.ts';
import type { Snapshot } from './snapshots.ts';
import type { EngineSettings } from '../types.ts';

// Link format b (z when gzipped). Key order and defaults are part of the
// format, independent of the user's preferences or future app defaults.
const header = {
  preset: 'solar', reference: true, simTime: 0, mergers: 0, nextId: 11, nameCounter: 0,
  selectedBodyId: null, mission: undefined, catalog: undefined, galaxyState: undefined,
  position: [0, 0, 0], target: [0, 0, 0],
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
  function check(ok: unknown): asserts ok {
    if (!ok) throw new Error('Invalid simulation data.');
  }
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
