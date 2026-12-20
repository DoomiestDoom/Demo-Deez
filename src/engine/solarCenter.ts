import { Vector3 } from 'three';
import { dayOf, LAST_DAY, MAX_DAY, MIN_DAY, yearAt } from './calendar.ts';
import { KM_PER_UNIT, SPEED_KMS } from './solar.ts';
import { futureState } from './solarFuture.ts';
import { sunState } from './sunEphemeris.ts';
import { SOLAR_DATA } from './solarData.ts';
import type { SunStats, SunYears } from '../types.ts';

type Body = { solarIndex?: number; mass: number; radius: number; pos: Vector3; vel: Vector3 };

export function massCenter(bodies: readonly Body[], key: 'pos' | 'vel' = 'pos') {
  const sum = new Vector3();
  let mass = 0;
  for (const body of bodies) {
    sum.addScaledVector(body[key], body.mass);
    mass += body.mass;
  }
  return mass > 0 ? sum.divideScalar(mass) : new Vector3();
}

// The ten simulated bodies omit some of the mass in JPL's reference frame.
// Apply one common translation and velocity correction. No pairwise separation,
// relative velocity or gravitational acceleration changes in this operation.
export function alignSolarFrame(bodies: readonly Body[], day: number) {
  const sun = bodies.find((body) => body.solarIndex === 0);
  if (!sun) return;
  // Future states already share their own barycentric frame.
  if (day > MAX_DAY) return;
  const state = sunState(Math.max(MIN_DAY, day));
  if (!state) return;
  const dp = state.pos.sub(sun.pos);
  const dv = state.vel.sub(sun.vel);
  for (const body of bodies) {
    body.pos.add(dp);
    body.vel.add(dv);
  }
}

export function solarCenter(bodies: readonly Body[], reference: boolean) {
  const sun = bodies.find((b) => b.solarIndex === 0);
  if (!sun) return null;
  const center = reference ? new Vector3() : massCenter(bodies);
  const velocity = reference ? new Vector3() : massCenter(bodies, 'vel');
  const offset = sun.pos.clone().sub(center);
  const stats: SunStats = {
    offsetKm: offset.length() * KM_PER_UNIT,
    radiusKm: sun.radius * KM_PER_UNIT,
    speedMps: sun.vel.distanceTo(velocity) * SPEED_KMS * 1000,
    reference,
  };
  return { center, offset, stats };
}

export type SolarCenter = NonNullable<ReturnType<typeof solarCenter>>;
export type SunPoint = { day: number; pos: Vector3; year?: number };

// The curve is open. Sample at intervals of about a month, with year markers
// at January 1 TDB. Only the drawn line uses interpolation between samples.
const samples = new Map<number, SunPoint[]>();
function sunPosition(day: number) {
  return day > MAX_DAY ? futureState(0, day).pos : sunState(day)!.pos;
}

function yearPoints(year: number) {
  let points = samples.get(year);
  if (!points) {
    const start = dayOf(year + '-01-01');
    const end = dayOf(year + 1 + '-01-01');
    const duration = Number.isFinite(end) ? end - start : LAST_DAY - start;
    const count = Math.min(12, duration);
    points = Array.from({ length: count }, (_, i) => {
      const day = start + (duration * i) / count;
      return { day, pos: sunPosition(day), year: i === 0 ? year : undefined };
    });
    // A 60-year trace needs at most 62 calendar years. Bound random jumps.
    if (samples.size >= 128) samples.delete(samples.keys().next().value!);
    samples.set(year, points);
  }
  return points;
}

export function sunArc(day: number, years: SunYears) {
  day = Math.max(MIN_DAY, Math.min(day, LAST_DAY));
  const span = years * 365.25;
  const start = Math.max(MIN_DAY, Math.min(day - span / 2, LAST_DAY - span));
  const end = start === LAST_DAY - span ? LAST_DAY : start + span;
  const first = yearAt(start);
  const last = yearAt(end);
  const past: SunPoint[] = [{ day: start, pos: sunPosition(start) }];
  const future: SunPoint[] = [];
  for (let y = first; y <= last; y++) {
    for (const p of yearPoints(y)) {
      if (p.day <= start || p.day >= end || p.day === day) continue;
      (p.day < day ? past : future).push(p);
    }
  }
  future.push({ day: end, pos: sunPosition(end) });
  return { past, future };
}

const tolerance = 1e-9; // TDB days, including clock conversions at exact events
let crossings: number[] | undefined;

// A crossing compares the full 3D distance with the nominal solar radius.
// Independent daily checks put the shortest interval above 530 days.
function crossingDays() {
  if (!crossings) {
    const radius = SOLAR_DATA[0].radiusKm / KM_PER_UNIT;
    const pos = new Vector3(),
      vel = new Vector3();
    const inside = (t: number) => sunState(t, pos, vel)!.pos.lengthSq() < radius * radius;
    crossings = [];
    for (let start = MIN_DAY; start < MAX_DAY; start += 16) {
      let lo = start,
        hi = Math.min(MAX_DAY, start + 16);
      const wasInside = inside(lo);
      if (inside(hi) === wasInside) continue;
      while (hi - lo > tolerance) {
        const middle = (lo + hi) / 2;
        if (inside(middle) === wasInside) lo = middle;
        else hi = middle;
      }
      crossings.push(hi);
    }
  }
  return crossings;
}

export function nextCrossing(day: number) {
  if (day >= MAX_DAY) return;
  return crossingDays().find((instant) => instant > day + tolerance);
}

export type SunPassage = { start: number; closest: number; end: number };
let passages: SunPassage[] | undefined;

// The squared distance has derivative 2 r·v. Each inside interval in
// DE440s has a single minimum, including the partial interval in 1850.
export function sunPassages(): readonly SunPassage[] {
  if (passages) return passages;
  const bounds = [MIN_DAY, ...crossingDays(), MAX_DAY];
  const pos = new Vector3(), vel = new Vector3();
  passages = [];
  for (let i = 1; i < bounds.length; i++) {
    const start = bounds[i - 1], end = bounds[i];
    sunState((start + end) / 2, pos, vel);
    if (pos.length() * KM_PER_UNIT >= SOLAR_DATA[0].radiusKm) continue;
    let lo = start, hi = end;
    while (hi - lo > tolerance) {
      const middle = (lo + hi) / 2;
      sunState(middle, pos, vel);
      if (pos.dot(vel) < 0) lo = middle;
      else hi = middle;
    }
    passages.push({ start, closest: (lo + hi) / 2, end });
  }
  return passages;
}

// Keep the exit visible when a jump lands on it. After the last exit
// there is still one passage to look back on, but no predicted next one.
export function passageIndex(day: number) {
  if (!(day >= MIN_DAY && day <= MAX_DAY)) return -1;
  const list = sunPassages();
  const index = list.findIndex(({ end }) => day <= end + tolerance);
  return index < 0 ? list.length - 1 : index;
}
